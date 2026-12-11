let slipFiles = [];
let slipDraft = { store: "", note: "", days: [] };
const dayLoads = new Set();

function localDay(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
}

function draftStoreId() {
    const stores = openStores();
    const wanted = slipDraft.store || state.storeId;
    const found = stores.find((store) => {
        return store.id === wanted;
    });
    return found ? found.id : (stores[0] || {}).id || "";
}

function recentFor(storeId) {
    const days = state.recentDays[storeId];
    if (days) return days;
    if (!dayLoads.has(storeId)) {
        dayLoads.add(storeId);
        loadRecentDays(storeId);
    }
    return null;
}

function coveredDays(storeId, exceptId) {
    const map = {};
    for (const slip of state.slips || []) {
        if (slip.storeId !== storeId) continue;
        if (slip.id === exceptId) continue;
        if (slip.status === "declined") continue;
        slip.days.forEach((day) => { map[day] = true; });
    }
    return map;
}

function pickList(chosen = slipDraft.days) {
    const today = new Date();
    const list = [];
    for (let back = PICK_DAYS - 1; back >= 0; back -= 1) {
        const date = new Date(today);
        date.setDate(today.getDate() - back);
        list.push(localDay(date));
    }
    const extra = chosen.filter((day) => {
        return !list.includes(day);
    });
    return [...extra, ...list].sort();
}

function dayChip(day, info, taken, chosen = slipDraft.days) {
    const on = chosen.includes(day);
    let note = "No drawer data yet";
    if (info) note = formatMoney(info.cash) + " cash";
    if (taken) note = "Already on a slip";
    const cls = (on ? " on" : "") + (taken ? " taken" : "");
    return `
        <label class="day-chip${cls}">
            <input type="checkbox" name="day"
                value="${day}"${on ? " checked" : ""}>
            <b>${escapeHtml(dayLabel(day))}</b>
            <small>${escapeHtml(note)}</small>
        </label>
    `;
}

function pickedSummary(recent, days = slipDraft.days) {
    if (!days.length) {
        return `<p class="day-sum muted">
            Tick every day whose cash is in this deposit.
        </p>`;
    }
    let cash = 0;
    let pulled = 0;
    let known = 0;
    days.forEach((day) => {
        const info = (recent || []).find((item) => {
            return item.day === day;
        });
        if (!info) return;
        known += 1;
        cash += info.cash;
        pulled += info.pulled;
    });
    const missing = days.length - known;
    return `<p class="day-sum">
        <b>${plural(days.length, "day")}</b>
        ${known ? `· cash sales ${escapeHtml(
            formatMoney(cash),
        )} · taken out for deposit ${escapeHtml(
            formatMoney(pulled),
        )}` : ""}
        ${missing ? `<span class="muted">
            · ${plural(missing, "day")} not imported yet
        </span>` : ""}
    </p>`;
}

function daysFieldHtml() {
    const storeId = draftStoreId();
    const recent = recentFor(storeId);
    const taken = coveredDays(storeId);
    const chips = pickList().map((day) => {
        const info = (recent || []).find((item) => {
            return item.day === day;
        });
        return dayChip(day, info, taken[day]);
    }).join("");

    return `
        <div class="field">
            <span>Days this deposit covers</span>
            <div class="day-chips">${chips}</div>
            ${pickedSummary(recent)}
            <div class="older-day">
                <input type="date" data-older
                    max="${localDay(new Date())}"
                    aria-label="Older day">
                <button type="button"
                    class="btn-quiet btn-small"
                    data-add-older>
                    Add an older day
                </button>
            </div>
        </div>
    `;
}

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

function shortDay(day) {
    const [, m, d] = day.split("-").map(Number);
    return m + "/" + d;
}

function nextDay(day) {
    const date = toDate(day);
    date.setDate(date.getDate() + 1);
    return localDay(date);
}

function daysText(days) {
    if (!days.length) return "—";
    const runs = [];
    days.forEach((day) => {
        const last = runs[runs.length - 1];
        if (last && nextDay(last.to) === day) {
            last.to = day;
        } else {
            runs.push({ from: day, to: day });
        }
    });
    return runs.map((run) => {
        return run.from === run.to
            ? shortDay(run.from)
            : shortDay(run.from) + "–" + shortDay(run.to);
    }).join(", ");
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
                label: "Covers",
                html: (row) => escapeHtml(daysText(row.days)),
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
                    draftStoreId(),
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
                ${daysFieldHtml()}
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
    form.elements.store.addEventListener("change", () => {
        keep();
        slipDraft.days = [];
        renderActivePage();
    });

    form.querySelectorAll("[name=day]").forEach((box) => {
        box.addEventListener("change", () => {
            keep();
            const days = slipDraft.days.filter((day) => {
                return day !== box.value;
            });
            if (box.checked) days.push(box.value);
            slipDraft.days = days.sort();
            renderActivePage();
        });
    });

    form.querySelector("[data-add-older]")
        .addEventListener("click", () => {
            const day = form.querySelector("[data-older]")
                .value;
            if (!day) return;
            keep();
            if (!slipDraft.days.includes(day)) {
                slipDraft.days = [...slipDraft.days, day]
                    .sort();
            }
            renderActivePage();
        });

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
    if (!slipDraft.days.length) {
        problems.push("Pick the days this deposit "
            + "covers.");
    }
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
    slipDraft.days.forEach((day) => {
        data.append("day", day);
    });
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
    slipDraft = { store: "", note: "", days: [] };
    showToast("good", "Slip sent for approval.");
    await refreshSlips();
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
                await refreshSlips();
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

function suggestHtml(slip) {
    const info = slip.drawer;
    const saved = info && info.pulled
        ? centsToText(info.pulled)
        : "";
    return `<button type="button" class="link-btn"
        data-suggest="${saved}">
        Use the drawer's "taken out for deposit" total
    </button>`;
}

function reviewDaysHtml(slip, days) {
    const recent = state.recentDays[slip.storeId] || [];
    const taken = coveredDays(slip.storeId, slip.id);
    const chips = pickList(days).map((day) => {
        const info = recent.find((item) => {
            return item.day === day;
        });
        return dayChip(day, info, taken[day], days);
    }).join("");
    return `
        <div class="field">
            <span>Days this deposit covers</span>
            <div class="day-chips compact">${chips}</div>
            <div data-day-sum>
                ${pickedSummary(recent, days)}
            </div>
            <div class="older-day">
                <input type="date" data-older
                    max="${localDay(new Date())}"
                    aria-label="Older day">
                <button type="button"
                    class="btn-quiet btn-small"
                    data-add-older>
                    Add an older day
                </button>
            </div>
        </div>
    `;
}

function wireReviewDays(box, slip, days) {
    const slot = box.querySelector("[data-review-days]");
    const draw = () => {
        slot.innerHTML = reviewDaysHtml(slip, days);
        slot.querySelectorAll("[name=day]")
            .forEach((input) => {
                input.addEventListener("change", () => {
                    const at = days.indexOf(input.value);
                    if (at >= 0) days.splice(at, 1);
                    if (input.checked) days.push(input.value);
                    days.sort();
                    draw();
                });
            });
        slot.querySelector("[data-add-older]")
            .addEventListener("click", () => {
                const day = slot.querySelector("[data-older]")
                    .value;
                if (day && !days.includes(day)) {
                    days.push(day);
                    days.sort();
                }
                draw();
            });
    };
    draw();
}

function reviewForm(slip) {
    const [day, time] = (slip.depositAt || "T").split("T");
    const amount = slip.amount
        ? centsToText(slip.amount)
        : "";
    const office = slip.backOffice ? " checked" : "";
    return `
        <form id="review-form" class="form">
            <div data-review-days></div>
            <div class="form-grid">
                <label class="field">
                    <span>Deposit date</span>
                    <input type="date" name="depositDay"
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
            ${suggestHtml(slip)}
            <label class="check-field">
                <input type="checkbox" name="office"
                    ${office}>
                <span>Submitted to back office</span>
            </label>
            <div class="form-errors"></div>
        </form>
    `;
}

function drawerFacts(slip) {
    const info = slip.drawer;
    if (!info || !info.known) {
        return `<dt>Drawer</dt>
            <dd class="muted">Those days aren't
                imported yet</dd>`;
    }
    const missing = slip.days.length - info.known;
    return `
        <dt>Cash sales</dt>
        <dd>${escapeHtml(formatMoney(info.cash))}</dd>
        <dt>Taken out for deposit</dt>
        <dd><b>${escapeHtml(formatMoney(info.pulled))}</b>
            ${missing ? `<span class="muted small">
                (${plural(missing, "day")} missing)
            </span>` : ""}</dd>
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
            <dt>Covers</dt>
            <dd>${escapeHtml(daysText(slip.days))}</dd>
            ${drawerFacts(slip)}
            <dt>Status</dt><dd>${slipBadge(slip)}</dd>
            ${reviewed}
        </dl>
    `;
}

async function openReview(slip) {
    if (!state.recentDays[slip.storeId]) {
        await loadRecentDays(slip.storeId);
    }
    const days = [...slip.days];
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
    wireReviewDays(box, slip, days);
    const suggest = form.querySelector("[data-suggest]");
    if (suggest) {
        suggest.addEventListener("click", () => {
            const recent = state.recentDays[slip.storeId]
                || [];
            const known = recent.filter((item) => {
                return days.includes(item.day);
            });
            const pulled = known.reduce((sum, item) => {
                return sum + item.pulled;
            }, 0);
            const value = known.length
                ? pulled
                : readDollars(suggest.dataset.suggest);
            if (!value || value < 0) {
                showToast("bad", "The drawer shows nothing "
                    + "taken out for deposit on those days.",
                    4000);
                return;
            }
            form.elements.amount.value = centsToText(value);
        });
    }
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        approveSlip(slip, form, box, days);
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

async function approveSlip(slip, form, box, days) {
    const errors = form.querySelector(".form-errors");
    const day = form.elements.depositDay.value;
    const time = form.elements.time.value;
    const amount = readDollars(form.elements.amount.value);

    const problems = [];
    if (!day || !time) {
        problems.push("Add the deposit date and time.");
    }
    if (!amount) problems.push("Add the deposit amount.");
    if (!days.length) {
        problems.push("Pick the days this deposit "
            + "covers.");
    }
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
                days: days,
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
    await refreshSlips();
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
    await refreshSlips();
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
    await refreshSlips();
}
