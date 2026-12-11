function monthLabel(month) {
    if (!month) return "";
    const [y, m] = month.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" },
    );
}

function dayLabel(day) {
    const date = toDate(day);
    if (!date) return day;
    return date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "numeric",
        day: "numeric",
    });
}

function moneyCell(cents) {
    const tone = cents < 0 ? " neg" : "";
    return `<span class="money${tone}">
        ${escapeHtml(formatMoney(cents))}
    </span>`;
}

function diffTone(cents) {
    if (!cents) return "zero";
    return Math.abs(cents) < SMALL_DIFF ? "small" : "big";
}

function storePickerHtml() {
    const stores = openStores();
    if (stores.length <= 1) {
        const store = stores[0];
        return store
            ? `<span class="store-name">
                ${icon("cash")}
                ${escapeHtml(store.name)}
            </span>`
            : "";
    }
    return `
        <label class="field pick-field">
            <span>Store</span>
            <select data-pick="store">
                ${optionsHtml(stores, state.storeId)}
            </select>
        </label>
    `;
}

function monthPickerHtml() {
    if (!state.months.length) return "";
    const months = state.months.map((month) => {
        return { id: month, name: monthLabel(month) };
    });
    return `
        <label class="field pick-field">
            <span>Month</span>
            <select data-pick="month">
                ${optionsHtml(months, state.month)}
            </select>
        </label>
    `;
}

function pickersHtml() {
    return `
        <div class="pickers">
            ${storePickerHtml()}
            ${monthPickerHtml()}
        </div>
    `;
}

function wirePickers(view) {
    const store = view.querySelector("[data-pick=store]");
    if (store) {
        store.addEventListener("change", () => {
            pickStore(store.value);
        });
    }
    const month = view.querySelector("[data-pick=month]");
    if (month) {
        month.addEventListener("change", () => {
            pickMonth(month.value);
        });
    }
}

function noStoresHtml() {
    const text = isTeam()
        ? "No stores yet. Import the cash drawer file "
            + "in Admin to add them."
        : "You don't have any stores yet. Ask a manager "
            + "to give you access.";
    return panel({
        title: "No stores",
        body: emptyState(text),
    });
}

function statTile(label, value, tone, note) {
    const cls = tone ? " " + tone : "";
    const noteHtml = note
        ? `<span class="stat-note">${escapeHtml(note)}</span>`
        : "";
    return `
        <div class="stat-tile${cls}">
            <span class="stat-label">
                ${escapeHtml(label)}
            </span>
            <span class="stat-value">${value}</span>
            ${noteHtml}
        </div>
    `;
}

function badgeHtml(tone, text) {
    const cls = tone ? " " + tone : "";
    return `<span class="badge${cls}">
        ${escapeHtml(text)}
    </span>`;
}

function readDollars(text) {
    const clean = String(text || "")
        .replace(/[$,\s]/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
    return Math.round(Number(clean) * 100);
}
