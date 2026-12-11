function netSales(row) {
    return row.sales + row.refunds;
}

function leftToDeposit(row) {
    return netSales(row) - row.deposited;
}

function sumRows(rows, read) {
    return rows.reduce((total, row) => total + read(row), 0);
}

function overviewPicker() {
    if (!state.overviewMonths.length) return "";
    const months = state.overviewMonths.map((month) => {
        return { id: month, name: monthLabel(month) };
    });
    return `
        <div class="pickers">
            <label class="field pick-field">
                <span>Month</span>
                <select data-pick="overview-month">
                    ${optionsHtml(months, state.overviewMonth)}
                </select>
            </label>
        </div>
    `;
}

function overviewTiles(rows) {
    const net = sumRows(rows, netSales);
    const deposited = sumRows(rows, (row) => row.deposited);
    const left = net - deposited;
    const count = sumRows(rows, (row) => row.salesCount);
    const slips = sumRows(rows, (row) => row.depositCount);
    const waiting = sumRows(rows, (row) => row.pendingCount);

    return `
        <div class="stat-grid">
            ${statTile(
                "Cash sales",
                escapeHtml(formatMoney(net)),
                "",
                plural(count, "cash sale") + ", after refunds",
            )}
            ${statTile(
                "Deposited",
                escapeHtml(formatMoney(deposited)),
                "good",
                plural(slips, "approved slip"),
            )}
            ${statTile(
                "Still to deposit",
                escapeHtml(formatMoney(left)),
                left > 0 ? "warn" : "good",
                "Cash sales minus deposited",
            )}
            ${statTile(
                "Waiting on approval",
                String(waiting),
                waiting ? "warn" : "",
                waiting
                    ? "Slips not counted until approved"
                    : "Nothing waiting",
            )}
        </div>
    `;
}

function depositBar(row) {
    const net = netSales(row);
    const share = net > 0
        ? Math.min(100, Math.round(row.deposited / net * 100))
        : (row.deposited ? 100 : 0);
    return `
        <div class="deposit-bar"
            title="${share}% of cash sales deposited">
            <span style="width:${share}%"></span>
        </div>
        <span class="muted small">${share}%</span>
    `;
}

function overviewTable(rows) {
    return listTable({
        columns: [
            {
                label: "Store",
                html: (row) => `<button class="store-link"
                    data-open-store="${escapeHtml(
                        row.storeId,
                    )}">${escapeHtml(row.name)}</button>`,
            },
            {
                label: "Through",
                html: (row) => row.lastDay
                    ? escapeHtml(dayLabel(row.lastDay))
                    : `<span class="muted">No data</span>`,
            },
            {
                label: "Cash sales",
                className: "num",
                html: (row) => String(row.salesCount),
            },
            {
                label: "Cash sales $",
                className: "num",
                html: (row) => moneyCell(netSales(row)),
            },
            {
                label: "Deposited",
                className: "num",
                html: (row) => moneyCell(row.deposited),
            },
            {
                label: "",
                className: "bar-cell",
                html: depositBar,
            },
            {
                label: "Still to deposit",
                className: "num",
                html: (row) => {
                    const left = leftToDeposit(row);
                    const tone = left > 0 ? "small" : "zero";
                    return `<span class="diff ${tone}">
                        ${escapeHtml(formatMoney(left))}
                    </span>`;
                },
            },
            {
                label: "Waiting",
                className: "num",
                html: (row) => row.pendingCount
                    ? `<button class="badge warn badge-btn"
                        data-open-slips>
                        ${plural(row.pendingCount, "slip")}
                    </button>`
                    : `<span class="muted">—</span>`,
            },
        ],
        rows: rows,
        empty: "No stores yet.",
    });
}

function overviewTotalRow(rows) {
    if (rows.length < 2) return "";
    return `
        <div class="table-total">
            <span>All ${plural(rows.length, "store")}</span>
            <span>
                Cash sales
                ${moneyCell(sumRows(rows, netSales))}
                · Deposited
                ${moneyCell(sumRows(rows, (row) => {
                    return row.deposited;
                }))}
            </span>
        </div>
    `;
}

registerRenderer("overview", (view) => {
    if (state.loaded && !openStores().length) {
        view.innerHTML = pageHeader("Overview")
            + noStoresHtml();
        return;
    }

    const rows = state.overview;
    const body = rows === null
        ? emptyState("Loading...")
        : overviewTable(rows) + overviewTotalRow(rows);

    view.innerHTML = `
        <div class="page-head-row">
            ${pageHeader(
                "Overview",
                "Cash taken in each store this month and "
                    + "how much of it is deposited. A slip "
                    + "counts once it's approved.",
            )}
            ${overviewPicker()}
        </div>
        ${rows && rows.length ? overviewTiles(rows) : ""}
        ${panel({
            title: "By store",
            note: monthLabel(state.overviewMonth),
            body: body,
        })}
    `;

    const month = view.querySelector(
        "[data-pick=overview-month]",
    );
    if (month) {
        month.addEventListener("change", () => {
            state.overviewMonth = month.value;
            loadOverview();
        });
    }

    view.querySelectorAll("[data-open-store]")
        .forEach((button) => {
            button.addEventListener("click", async () => {
                go("drawer", "");
                state.month = state.overviewMonth;
                state.storeId = button.dataset.openStore;
                savePref("ywr-cash-store", state.storeId);
                await loadStoreData();
            });
        });

    view.querySelectorAll("[data-open-slips]")
        .forEach((button) => {
            button.addEventListener("click", () => {
                go("slips", isTeam() ? "pending" : "");
            });
        });
});
