function txnText(txn) {
    return [
        txn.salesOrder,
        txn.workorder,
        txn.invoice,
        txn.type,
        txn.description,
        formatMoney(txn.amount),
    ].join(" ").toLowerCase();
}

function shownTxns() {
    const words = state.salesSearch.toLowerCase().trim();
    return (state.txns || []).filter((txn) => {
        if (state.salesDay && txn.day !== state.salesDay) {
            return false;
        }
        return !words || txnText(txn).includes(words);
    });
}

function typeBadge(type) {
    const refund = /refund/i.test(type);
    return badgeHtml(refund ? "bad" : "good", type || "—");
}

function salesDayOptions() {
    const days = [...new Set(
        (state.txns || []).map((txn) => txn.day),
    )].map((day) => {
        return { id: day, name: dayLabel(day) };
    });
    return optionsHtml(days, state.salesDay, "All days");
}

function salesTools() {
    return `
        <div class="board-tools">
            <select data-sales="day"
                aria-label="Day">
                ${salesDayOptions()}
            </select>
            <input type="search" data-sales="search"
                data-keep="sales-search"
                placeholder="Search order, WO, invoice"
                value="${escapeHtml(state.salesSearch)}">
        </div>
    `;
}

function salesTable(txns) {
    const table = listTable({
        columns: [
            {
                label: "Date",
                html: (row) => escapeHtml(dayLabel(row.day)),
            },
            {
                label: "Sales Order",
                html: (row) => escapeHtml(row.salesOrder),
            },
            {
                label: "Workorder",
                html: (row) => escapeHtml(
                    row.workorder || "—",
                ),
            },
            {
                label: "Invoice #",
                html: (row) => escapeHtml(
                    row.invoice || "—",
                ),
            },
            {
                label: "Type",
                html: (row) => typeBadge(row.type),
            },
            {
                label: "Description",
                className: "muted",
                html: (row) => escapeHtml(row.description),
            },
            {
                label: "Amount",
                className: "num",
                html: (row) => moneyCell(row.amount),
            },
        ],
        rows: txns,
        empty: state.txns === null
            ? "Loading..."
            : "No cash transactions match.",
    });
    if (!txns.length) return table;

    const total = txns.reduce((sum, txn) => {
        return sum + txn.amount;
    }, 0);
    return table + `
        <div class="table-total">
            <span>${plural(txns.length, "transaction")}</span>
            <span>Total ${moneyCell(total)}</span>
        </div>
    `;
}

function salesStats(txns) {
    const sales = txns.filter((txn) => txn.amount > 0);
    const refunds = txns.filter((txn) => txn.amount < 0);
    const sum = (list) => list.reduce((total, txn) => {
        return total + txn.amount;
    }, 0);
    return `
        <div class="stat-grid">
            ${statTile(
                "Cash sales",
                escapeHtml(formatMoney(sum(sales))),
                "good",
                plural(sales.length, "payment"),
            )}
            ${statTile(
                "Cash refunds",
                escapeHtml(formatMoney(sum(refunds))),
                refunds.length ? "warn" : "",
                plural(refunds.length, "refund"),
            )}
            ${statTile(
                "Net cash",
                escapeHtml(formatMoney(sum(txns))),
                "",
                state.salesDay
                    ? dayLabel(state.salesDay)
                    : monthLabel(state.month),
            )}
        </div>
    `;
}

registerRenderer("sales", (view) => {
    if (state.loaded && !openStores().length) {
        view.innerHTML = pageHeader("Cash Sales")
            + noStoresHtml();
        return;
    }

    const txns = shownTxns();
    view.innerHTML = `
        <div class="page-head-row">
            ${pageHeader(
                "Cash Sales",
                "Every cash payment and refund taken "
                    + "at the store.",
            )}
            ${pickersHtml()}
        </div>
        ${state.txns ? salesStats(txns) : ""}
        ${panel({
            title: "Cash transaction detail",
            note: state.salesDay
                ? dayLabel(state.salesDay)
                : monthLabel(state.month),
            tools: salesTools(),
            body: salesTable(txns),
        })}
    `;

    wirePickers(view);
    view.querySelector("[data-sales=day]")
        .addEventListener("change", (event) => {
            state.salesDay = event.target.value;
            renderActivePage();
        });
    view.querySelector("[data-sales=search]")
        .addEventListener("input", (event) => {
            state.salesSearch = event.target.value;
            renderActivePage();
        });
});
