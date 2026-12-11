function dayTies(day) {
    return day.txnNet === day.sales + day.refunds;
}

function sumOf(days, key) {
    return days.reduce((sum, day) => sum + day[key], 0);
}

function drawerHead(days) {
    const cells = days.map((day) => {
        return `<th class="num">
            <button class="day-link" data-day="${day.day}"
                title="See this day's cash sales">
                ${escapeHtml(dayLabel(day.day))}
            </button>
        </th>`;
    }).join("");
    return `<tr>
        <th class="row-label">${escapeHtml(
            (currentStore() || {}).name || "",
        )}</th>
        ${cells}
        <th class="num total-col">Total</th>
    </tr>`;
}

function diffCell(cents) {
    return `<span class="diff ${diffTone(cents)}">
        ${escapeHtml(formatMoney(cents))}
    </span>`;
}

function moneyRow(row, days) {
    const cells = days.map((day) => {
        const value = day[row.key];
        const html = row.flag
            ? diffCell(value)
            : moneyCell(value);
        return `<td class="num">${html}</td>`;
    }).join("");
    const total = row.total
        ? (row.flag
            ? diffCell(sumOf(days, row.key))
            : moneyCell(sumOf(days, row.key)))
        : "";
    const strong = row.flag ? " strong-row" : "";
    return `<tr class="${strong}">
        <th class="row-label">${escapeHtml(row.label)}</th>
        ${cells}
        <td class="num total-col">${total}</td>
    </tr>`;
}

function statusRow(days) {
    const cells = days.map((day) => {
        const tone = /count/i.test(day.status)
            ? "good"
            : "warn";
        return `<td class="num">
            ${badgeHtml(tone, day.status || "—")}
        </td>`;
    }).join("");
    return `<tr>
        <th class="row-label">Status</th>
        ${cells}
        <td class="total-col"></td>
    </tr>`;
}

function checkRows(days) {
    const count = days.map((day) => {
        return `<td class="num">${day.txnCount}</td>`;
    }).join("");
    const net = days.map((day) => {
        return `<td class="num">
            ${moneyCell(day.txnNet)}
        </td>`;
    }).join("");
    const ties = days.map((day) => {
        return `<td class="num">${dayTies(day)
            ? badgeHtml("good", "Yes")
            : badgeHtml("bad", "Check")}</td>`;
    }).join("");
    const allTie = days.every(dayTies);

    return `
        <tr class="split-row">
            <th class="row-label">
                Cash transactions (count)
            </th>
            ${count}
            <td class="num total-col">
                ${sumOf(days, "txnCount")}
            </td>
        </tr>
        <tr>
            <th class="row-label">
                Cash transactions (net)
            </th>
            ${net}
            <td class="num total-col">
                ${moneyCell(sumOf(days, "txnNet"))}
            </td>
        </tr>
        <tr>
            <th class="row-label">
                Ties to Sales + Refunds?
            </th>
            ${ties}
            <td class="num total-col">${allTie
                ? badgeHtml("good", "Yes")
                : badgeHtml("bad", "Check")}</td>
        </tr>
    `;
}

function drawerTable(days) {
    const rows = DRAWER_ROWS
        .map((row) => moneyRow(row, days))
        .join("");
    return `
        <div class="table-scroll walk-scroll">
            <table class="list-table walk-table">
                <thead>${drawerHead(days)}</thead>
                <tbody>
                    ${rows}
                    ${statusRow(days)}
                    ${checkRows(days)}
                </tbody>
            </table>
        </div>
    `;
}

function drawerStats(days) {
    const diff = sumOf(days, "difference");
    const off = days.filter((day) => day.difference);
    const big = off.filter((day) => {
        return Math.abs(day.difference) >= SMALL_DIFF;
    });
    const untied = days.filter((day) => !dayTies(day));
    const offTone = big.length
        ? "bad"
        : off.length ? "warn" : "good";

    return `
        <div class="stat-grid">
            ${statTile(
                "Cash sales",
                escapeHtml(formatMoney(
                    sumOf(days, "sales")
                        + sumOf(days, "refunds"),
                )),
                "",
                "After refunds",
            )}
            ${statTile(
                "Net difference",
                escapeHtml(formatMoney(diff)),
                diff ? (Math.abs(diff) >= SMALL_DIFF
                    ? "bad"
                    : "warn") : "good",
                "Closing count minus expected",
            )}
            ${statTile(
                "Days off",
                String(off.length),
                offTone,
                plural(big.length, "day") + " off by $1+",
            )}
            ${statTile(
                "Deposited after count",
                escapeHtml(formatMoney(
                    -sumOf(days, "deposit"),
                )),
                "",
                untied.length
                    ? plural(untied.length, "day")
                        + " don't tie to sales"
                    : "Every day ties to sales",
            )}
        </div>
    `;
}

function drawerBody() {
    const days = state.drawer;
    if (days === null) return emptyState("Loading...");
    if (!days.length) {
        return emptyState("No drawer data for this "
            + "store yet.");
    }
    return drawerTable(days);
}

registerRenderer("drawer", (view) => {
    if (state.loaded && !openStores().length) {
        view.innerHTML = pageHeader("Cash Drawer Recon")
            + noStoresHtml();
        return;
    }

    const days = state.drawer || [];
    view.innerHTML = `
        <div class="page-head-row">
            ${pageHeader(
                "Cash Drawer Recon",
                "Each day's drawer from opening to "
                    + "closing count. Click a day to see "
                    + "its cash sales.",
            )}
            ${pickersHtml()}
        </div>
        ${days.length ? drawerStats(days) : ""}
        ${panel({
            title: "Daily breakdown",
            note: monthLabel(state.month),
            body: drawerBody(),
        })}
        <p class="legend-note">
            <span class="diff small">Under $1 off</span>
            <span class="diff big">$1 or more off</span>
        </p>
    `;

    wirePickers(view);
    view.querySelectorAll("[data-day]").forEach((button) => {
        button.addEventListener("click", () => {
            state.salesDay = button.dataset.day;
            go("sales", "");
        });
    });
});
