const adminViews = {};

function registerAdminView(id, view) {
    adminViews[id] = view;
}

registerRenderer("admin", (view) => {
    const sub = activeSub("admin", ADMIN_SUB_TABS);
    const section = adminViews[sub];

    view.innerHTML = `
        ${pageHeader(
            "Admin",
            "Only you and managers can see this page.",
        )}
        ${subTabBar("admin", ADMIN_SUB_TABS, sub)}
        <div class="stack">
            ${section ? section.render() : ""}
        </div>
    `;

    wireSubTabs(view);
    if (section && section.wire) section.wire(view);
});

function storeChecks(person) {
    const stores = state.stores;
    if (!stores.length) {
        return `<span class="muted">
            Import data to add stores.
        </span>`;
    }
    return stores.map((store) => {
        const on = person.stores.includes(store.id)
            ? " checked"
            : "";
        const off = store.active ? "" : " is-off";
        return `<label class="store-check${off}">
            <input type="checkbox"
                data-person="${escapeHtml(person.id)}"
                value="${escapeHtml(store.id)}"${on}>
            <span>${escapeHtml(store.name)}</span>
        </label>`;
    }).join("");
}

function personCard(person) {
    const seen = person.lastSeen
        ? "Last in " + formatDateTime(person.lastSeen)
        : "Hasn't opened the site yet";
    return `
        <div class="person-card">
            <div class="person-head">
                <span class="avatar">
                    ${escapeHtml(initials(person.name))}
                </span>
                <span class="stacked">
                    <b>${escapeHtml(person.name)}</b>
                    <span class="muted small">
                        ${escapeHtml(person.email)}
                        · ${escapeHtml(seen)}
                    </span>
                </span>
                <span class="person-count">
                    ${plural(person.stores.length, "store")}
                </span>
                <button class="icon-btn"
                    data-remove="${escapeHtml(person.id)}"
                    aria-label="Remove ${escapeHtml(
                        person.name,
                    )}">
                    ${icon("trash")}
                </button>
            </div>
            <div class="store-checks">
                ${storeChecks(person)}
            </div>
        </div>
    `;
}

function accessHtml() {
    const people = state.people;
    if (people === null) {
        return panel({
            title: "Store access",
            body: emptyState("Loading..."),
        });
    }

    const staff = people.filter((p) => p.role === "staff");
    const team = people.filter((p) => p.role === "team");
    const cards = staff.length
        ? staff.map(personCard).join("")
        : emptyState("No employees yet. They show up "
            + "here after they open Cash Recon from "
            + "the hub, or add them below.");

    const managers = team.length
        ? team.map((p) => escapeHtml(p.name)).join(", ")
        : "None yet";

    return `
        ${panel({
            title: "Employees",
            note: "Tick the stores each employee can see. "
                + "Changes save right away.",
            body: `<div class="person-list">${cards}</div>`,
        })}
        ${panel({
            title: "Add an employee",
            note: "Set their stores before they open the "
                + "site. They still need Cash Recon "
                + "access in the hub.",
            body: `
                <form class="inline-form" id="person-form">
                    <label class="field">
                        <span>Name</span>
                        <input type="text" name="name"
                            maxlength="80" required>
                    </label>
                    <label class="field">
                        <span>Work email</span>
                        <input type="email" name="email"
                            maxlength="120" required
                            placeholder="name@${escapeHtml(
                                SETTINGS.allowedDomain,
                            )}">
                    </label>
                    <button class="btn" type="submit">
                        Add employee
                    </button>
                </form>
                <div class="form-errors"></div>
            `,
        })}
        ${panel({
            title: "Managers",
            note: "Managers in the hub see every store "
                + "and approve slips.",
            body: `<p class="page-note">${managers}</p>`,
        })}
    `;
}

function wireAccess(view) {
    view.querySelectorAll("[data-person]")
        .forEach((box) => {
            box.addEventListener("change", () => {
                saveAccess(view, box.dataset.person);
            });
        });

    view.querySelectorAll("[data-remove]")
        .forEach((button) => {
            button.addEventListener("click", () => {
                removePerson(button.dataset.remove);
            });
        });

    const form = view.querySelector("#person-form");
    if (form) {
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            addPerson(view, form);
        });
    }
}

async function saveAccess(view, personId) {
    const boxes = [...view.querySelectorAll(
        `[data-person="${personId}"]`,
    )];
    const stores = boxes.filter((box) => box.checked)
        .map((box) => box.value);
    boxes.forEach((box) => { box.disabled = true; });

    const response = await api("people/" + personId, {
        method: "PATCH",
        body: { stores: stores },
    });
    if (!response.ok) {
        showError(response, "Access not saved.");
    } else {
        state.people = response.body.people;
        showToast("good", "Access saved.", 1500);
    }
    renderActivePage();
}

async function addPerson(view, form) {
    const button = form.querySelector("[type=submit]");
    const response = await withBusy(button, () => {
        return api("people", {
            method: "POST",
            body: {
                name: form.elements.name.value,
                email: form.elements.email.value,
            },
        });
    });
    if (!response.ok) {
        view.querySelector(".form-errors").innerHTML =
            errorList([
                response.body.error || "Not added.",
            ]);
        return;
    }
    state.people = response.body.people;
    showToast("good", "Employee added. Tick their "
        + "stores above.");
    renderActivePage();
}

async function removePerson(personId) {
    const person = state.people.find((p) => {
        return p.id === personId;
    });
    if (!person) return;
    const yes = await askConfirm({
        title: "Remove " + person.name + "?",
        text: "They lose access to every store here and "
            + "are signed out. To stop them opening the "
            + "site at all, remove them in the hub too.",
        confirm: "Remove",
    });
    if (!yes) return;

    const response = await api("people/" + personId, {
        method: "DELETE",
    });
    if (!response.ok) {
        showError(response, "Not removed.");
        return;
    }
    state.people = response.body.people;
    showToast("good", person.name + " removed.");
    renderActivePage();
}

registerAdminView("access", {
    render: accessHtml,
    wire: wireAccess,
});

function storesHtml() {
    const table = listTable({
        columns: [
            {
                label: "Store",
                html: (row) => escapeHtml(row.name),
            },
            {
                label: "Store #",
                html: (row) => escapeHtml(
                    row.number || "—",
                ),
            },
            {
                label: "Status",
                html: (row) => row.active
                    ? badgeHtml("good", "Active")
                    : badgeHtml("", "Hidden"),
            },
            {
                label: "",
                className: "row-actions",
                html: (row) => `<button
                    class="btn-quiet btn-small"
                    data-toggle="${escapeHtml(row.id)}">
                    ${row.active ? "Hide" : "Show"}
                </button>`,
            },
        ],
        rows: state.stores,
        rowClass: (row) => row.active ? "" : "row-muted",
        empty: "No stores yet. Import the cash drawer "
            + "file to add them.",
    });

    return panel({
        title: "Stores",
        note: "Stores are added by the import, using the "
            + "tab names in the file. Hidden stores keep "
            + "their history but drop out of the pickers.",
        body: table,
    });
}

function wireStores(view) {
    view.querySelectorAll("[data-toggle]")
        .forEach((button) => {
            button.addEventListener("click", async () => {
                const store = state.stores.find((item) => {
                    return item.id === button.dataset.toggle;
                });
                const response = await withBusy(
                    button,
                    () => api("stores/" + store.id, {
                        method: "PATCH",
                        body: { active: !store.active },
                    }),
                );
                if (!response.ok) {
                    showError(response, "Not saved.");
                    return;
                }
                state.stores = response.body.stores;
                settleStore();
                emit("stores:changed");
                await Promise.all([
                    loadStoreData(),
                    loadOverview(),
                ]);
            });
        });
}

registerAdminView("stores", {
    render: storesHtml,
    wire: wireStores,
});
