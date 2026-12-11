let slipFiles = [];
let slipDraft = { store: "", note: "" };

function slipWhen(value) {
    if (!value) return "";
    const [day, time] = value.split("T");
    const [y, m, d] = day.split("-").map(Number);
    let [hour, minute] = time.split(":").map(Number);
    const half = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return m + "/" + d + "/" + y + ", " + hour + ":"
        + String(minute).padStart(2, "0") + " " + half;
}

function slipBadge(slip) {
    const info = SLIP_STATUS[slip.status];
    return badgeHtml(info.tone, info.label);
}

function filesHtml(slip) {
    return slip.files.map((file, index) => {
        const name = file.type === "application/pdf"
            ? "PDF"
            : "Photo";
        const count = slip.files.length > 1
            ? " " + (index + 1)
            : "";
        return `<a class="file-link"
            href="/api/files/${escapeHtml(file.id)}"
            target="_blank" rel="noopener"
            title="${escapeHtml(file.name)}">
            ${icon(name === "PDF" ? "file" : "photo")}
            ${name}${count}
        </a>`;
    }).join("");
}

function officeHtml(slip) {
    if (slip.status !== "approved") {
        return `<span class="muted">—</span>`;
    }
    if (!isTeam()) {
        return slip.backOffice
            ? badgeHtml("good", "Submitted")
            : `<span class="muted">Not yet</span>`;
    }
    const on = slip.backOffice ? " checked" : "";
    return `<label class="check-field small-check">
        <input type="checkbox" data-office="${slip.id}"
            ${on}>
        <span>${slip.backOffice ? "Submitted" : "Mark"}</span>
    </label>`;
}

function slipRows(slips) {
    return listTable({
        columns: [
            {
                label: "Uploaded",
                html: (row) => `<span class="stacked">
                    <b>${escapeHtml(
                        formatDateTime(row.at),
                    )}</b>
                    <span class="muted">
                        ${escapeHtml(row.by.name)}
                    </span>
                </span>`,
            },
            {
                label: "Store",
                html: (row) => escapeHtml(row.storeName),
            },
            {
                label: "Status",
                html: (row) => slipBadge(row)
                    + (row.reason
                        ? `<span class="reason">
                            ${escapeHtml(row.reason)}
                        </span>`
                        : ""),
            },
            {
                label: "Deposited",
                html: (row) => escapeHtml(
                    slipWhen(row.depositAt) || "—",
                ),
            },
            {
                label: "Amount",
                className: "num",
                html: (row) => row.amount
                    ? moneyCell(row.amount)
                    : `<span class="muted">—</span>`,
            },
            {
                label: "Back office",
                html: officeHtml,
            },
            {
                label: "Slip",
                html: filesHtml,
            },
            {
                label: "",
                className: "row-actions",
                html: (row) => isTeam()
                    ? `<button class="btn-quiet btn-small"
                        data-review="${row.id}">
                        ${row.status === "pending"
                            ? "Review"
                            : "Open"}
                    </button>`
                    : "",
            },
        ],
        rows: slips,
        empty: state.slips === null
            ? "Loading..."
            : "No deposit slips here yet.",
    });
}

function uploadPanel() {
    const stores = openStores();
    if (!stores.length) return "";

    const storeField = stores.length > 1
        ? `<label class="field">
            <span>Store</span>
            <select name="store" required>
                ${optionsHtml(
                    stores,
                    slipDraft.store || state.storeId,
                )}
            </select>
        </label>`
        : `<input type="hidden" name="store"
            value="${escapeHtml(stores[0].id)}">`;

    const picked = slipFiles.map((file, index) => {
        return `<li class="picked-file">
            ${icon(file.type === "application/pdf"
                ? "file"
                : "photo")}
            <span>${escapeHtml(file.name)}</span>
            <button type="button" class="icon-btn"
                data-unpick="${index}"
                aria-label="Remove">
                ${icon("close")}
            </button>
        </li>`;
    }).join("");

    return panel({
        title: "Upload a deposit slip",
        note: "Take a photo of the bank's deposit "
            + "slip. A manager will check it and "
            + "add the deposit details.",
        body: `
            <form id="slip-form" class="form">
                ${storeField}
                <label class="dropzone">
                    ${icon("upload")}
                    <span class="dropzone-title">
                        Add photos or a PDF
                    </span>
                    <span class="dropzone-note">
                        Up to ${SETTINGS.maxFiles} files,
                        ${SETTINGS.maxFileMb} MB each
                    </span>
                    <input type="file" name="file"
                        accept="image/*,application/pdf"
                        multiple>
                </label>
                <ul class="picked-files">${picked}</ul>
                <label class="field">
                    <span>Note
                        <span class="optional">
                            (optional)
                        </span>
                    </span>
                    <textarea name="note" rows="2"
                        maxlength="500">${escapeHtml(
                        slipDraft.note,
                    )}</textarea>
                </label>
                <div class="form-errors"></div>
                <div class="form-actions">
                    <button class="btn" type="submit">
                        ${icon("upload")}
                        Submit for approval
                    </button>
                </div>
            </form>
        `,
    });
}

function slipTab() {
    return activeSub("slips", SLIP_TABS);
}

function teamSlips() {
    const tab = slipTab();
    return (state.slips || []).filter((slip) => {
        if (state.slipStore
            && slip.storeId !== state.slipStore) {
            return false;
        }
        return tab === "all" || slip.status === tab;
    });
}

function slipCounts() {
    const pending = (state.slips || []).filter((slip) => {
        return slip.status === "pending";
    }).length;
    return { pending: pending };
}

function storeFilter() {
    return `<select data-slip-store
        aria-label="Store">
        ${optionsHtml(
            state.stores,
            state.slipStore,
            "All stores",
        )}
    </select>`;
}

function listPanel() {
    if (!isTeam()) {
        return panel({
            title: "Your stores' slips",
            note: "Newest first.",
            body: slipRows(state.slips || []),
        });
    }
    const tab = SLIP_TABS.find((item) => {
        return item.id === slipTab();
    });
    return `
        ${subTabBar(
            "slips",
            SLIP_TABS,
            slipTab(),
            slipCounts(),
        )}
        ${panel({
            title: tab.title + " slips",
            tools: storeFilter(),
            body: slipRows(teamSlips()),
        })}
    `;
}

registerRenderer("slips", (view) => {
    if (state.loaded && !state.stores.length) {
        view.innerHTML = pageHeader("Deposit Slips")
            + noStoresHtml();
        return;
    }

    view.innerHTML = `
        ${pageHeader(
            "Deposit Slips",
            "Upload the bank slip after each deposit.",
        )}
        <div class="stack">
            ${uploadPanel()}
            ${listPanel()}
        </div>
    `;

    wireSubTabs(view);
    wireUpload(view);
    wireSlipList(view);
});

function wireUpload(view) {
    const form = view.querySelector("#slip-form");
    if (!form) return;

    const keep = () => {
        slipDraft.store = form.elements.store.value;
        slipDraft.note = form.elements.note.value;
    };
    form.elements.note.addEventListener("input", keep);
    form.elements.store.addEventListener("change", keep);

    form.elements.file.addEventListener("change", () => {
        keep();
        const added = [...form.elements.file.files];
        slipFiles = slipFiles.concat(added)
            .slice(0, SETTINGS.maxFiles);
        renderActivePage();
    });

    form.querySelectorAll("[data-unpick]")
        .forEach((button) => {
            button.addEventListener("click", () => {
                slipFiles.splice(
                    Number(button.dataset.unpick),
                    1,
                );
                keep();
                renderActivePage();
            });
        });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        sendSlip(form);
    });
}

function slipProblems() {
    const problems = [];
    if (!slipFiles.length) {
        problems.push("Add a photo or PDF of the slip.");
    }
    for (const file of slipFiles) {
        if (!FILE_TYPES.includes(file.type)) {
            problems.push(file.name
                + " isn't a photo or PDF.");
        }
        if (file.size > SETTINGS.maxFileMb * 1048576) {
            problems.push(file.name + " is over "
                + SETTINGS.maxFileMb + " MB.");
        }
    }
    return problems;
}

async function sendSlip(form) {
    const errors = form.querySelector(".form-errors");
    const problems = slipProblems();
    if (problems.length) {
        errors.innerHTML = errorList(problems);
        return;
    }

    const data = new FormData();
    data.append("store", form.elements.store.value);
    data.append("note", form.elements.note.value);
    slipFiles.forEach((file) => data.append("file", file));

    const button = form.querySelector("[type=submit]");
    const response = await withBusy(button, () => {
        return api("slips", { method: "POST", form: data });
    });
    if (!response.ok) {
        errors.innerHTML = errorList([
            response.body.error || "Slip not sent.",
        ]);
        return;
    }

    slipFiles = [];
    slipDraft = { store: "", note: "" };
    showToast("good", "Slip sent for approval.");
    await loadSlips();
}

function wireSlipList(view) {
    const filter = view.querySelector("[data-slip-store]");
    if (filter) {
        filter.addEventListener("change", () => {
            state.slipStore = filter.value;
            renderActivePage();
        });
    }

    view.querySelectorAll("[data-review]")
        .forEach((button) => {
            button.addEventListener("click", () => {
                const slip = state.slips.find((item) => {
                    return item.id === button.dataset.review;
                });
                if (slip) openReview(slip);
            });
        });

    view.querySelectorAll("[data-office]")
        .forEach((box) => {
            box.addEventListener("change", async () => {
                box.disabled = true;
                const response = await api(
                    "slips/" + box.dataset.office,
                    {
                        method: "PATCH",
                        body: {
                            action: "backOffice",
                            backOffice: box.checked,
                        },
                    },
                );
                if (!response.ok) {
                    showError(response, "Not saved.");
                }
                await loadSlips();
            });
        });
}

function previewHtml(slip) {
    return slip.files.map((file) => {
        const href = "/api/files/" + escapeHtml(file.id);
        if (file.type === "application/pdf") {
            return `<a class="slip-doc" href="${href}"
                target="_blank" rel="noopener">
                ${icon("file")}
                <span>${escapeHtml(file.name)}</span>
            </a>`;
        }
        return `<a class="slip-photo" href="${href}"
            target="_blank" rel="noopener">
            <img src="${href}" alt="Deposit slip">
        </a>`;
    }).join("");
}

function reviewForm(slip) {
    const [day, time] = (slip.depositAt || "T").split("T");
    const amount = slip.amount
        ? centsToText(slip.amount)
        : "";
    const office = slip.backOffice ? " checked" : "";
    return `
        <form id="review-form" class="form">
            <div class="form-grid">
                <label class="field">
                    <span>Deposit date</span>
                    <input type="date" name="day"
                        value="${escapeHtml(day)}">
                </label>
                <label class="field">
                    <span>Deposit time</span>
                    <input type="time" name="time"
                        value="${escapeHtml(time)}">
                </label>
                <label class="field">
                    <span>Amount</span>
                    <input type="text" name="amount"
                        inputmode="decimal"
                        placeholder="0.00"
                        value="${escapeHtml(amount)}">
                </label>
            </div>
            <label class="check-field">
                <input type="checkbox" name="office"
                    ${office}>
                <span>Submitted to back office</span>
            </label>
            <div class="form-errors"></div>
        </form>
    `;
}

function reviewFacts(slip) {
    const reviewed = slip.reviewedBy
        ? `<dt>Reviewed</dt><dd>${escapeHtml(
            slip.reviewedBy.name,
        )} · ${escapeHtml(
            formatDateTime(slip.reviewedAt),
        )}</dd>`
        : "";
    return `
        <dl class="details">
            <dt>Store</dt>
            <dd>${escapeHtml(slip.storeName)}</dd>
            <dt>Uploaded</dt>
            <dd>${escapeHtml(slip.by.name)} ·
                ${escapeHtml(formatDateTime(slip.at))}</dd>
            ${slip.note
                ? `<dt>Note</dt>
                    <dd>${escapeHtml(slip.note)}</dd>`
                : ""}
            <dt>Status</dt><dd>${slipBadge(slip)}</dd>
            ${reviewed}
        </dl>
    `;
}

function openReview(slip) {
    const approved = slip.status === "approved";
    const box = openModal({
        title: "Deposit slip · " + slip.storeName,
        wide: true,
        body: `
            <div class="review-grid">
                <div class="slip-files">
                    ${previewHtml(slip)}
                </div>
                <div>
                    ${reviewFacts(slip)}
                    ${reviewForm(slip)}
                </div>
            </div>
        `,
        footer: `
            ${isOwner()
                ? `<button class="btn-quiet push-left"
                    data-delete>Delete</button>`
                : ""}
            <button class="btn-quiet" data-decline>
                Send back
            </button>
            <button class="btn" type="submit"
                form="review-form">
                ${approved ? "Save" : "Approve"}
            </button>
        `,
    });

    const form = box.querySelector("#review-form");
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        approveSlip(slip, form, box);
    });
    box.querySelector("[data-decline]")
        .addEventListener("click", () => declineSlip(slip));
    const remove = box.querySelector("[data-delete]");
    if (remove) {
        remove.addEventListener("click", () => {
            deleteSlip(slip);
        });
    }
}

async function approveSlip(slip, form, box) {
    const errors = form.querySelector(".form-errors");
    const day = form.elements.day.value;
    const time = form.elements.time.value;
    const amount = readDollars(form.elements.amount.value);

    const problems = [];
    if (!day || !time) {
        problems.push("Add the deposit date and time.");
    }
    if (!amount) problems.push("Add the deposit amount.");
    if (problems.length) {
        errors.innerHTML = errorList(problems);
        return;
    }

    const button = box.querySelector("[type=submit]");
    const response = await withBusy(button, () => {
        return api("slips/" + slip.id, {
            method: "PATCH",
            body: {
                action: "approve",
                depositAt: day + "T" + time,
                amount: amount,
                backOffice: form.elements.office.checked,
            },
        });
    });
    if (!response.ok) {
        errors.innerHTML = errorList([
            response.body.error || "Not saved.",
        ]);
        return;
    }

    closeModal();
    showToast("good", slip.status === "approved"
        ? "Slip saved."
        : "Slip approved.");
    await loadSlips();
}

async function declineSlip(slip) {
    closeModal();
    const reason = await askLong({
        title: "Send back this slip",
        label: "Why? The employee sees this.",
        value: "",
        confirm: "Send back",
    });
    if (!reason) {
        openReview(slip);
        return;
    }

    const response = await api("slips/" + slip.id, {
        method: "PATCH",
        body: { action: "decline", reason: reason },
    });
    if (!response.ok) {
        showError(response, "Not sent back.");
        return;
    }
    showToast("good", "Slip sent back.");
    await loadSlips();
}

async function deleteSlip(slip) {
    closeModal();
    const yes = await askConfirm({
        title: "Delete this slip?",
        text: "The slip and its photos are removed for "
            + "good. This can't be undone.",
        confirm: "Delete",
    });
    if (!yes) {
        openReview(slip);
        return;
    }
    const response = await api("slips/" + slip.id, {
        method: "DELETE",
    });
    if (!response.ok) {
        showError(response, "Not deleted.");
        return;
    }
    showToast("good", "Slip deleted.");
    await loadSlips();
}
