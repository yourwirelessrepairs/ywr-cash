let sheetLib = null;
let importDraft = null;

function loadSheetLib() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (sheetLib) return sheetLib;
    sheetLib = new Promise((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = SETTINGS.sheetLib;
        tag.onload = () => resolve(window.XLSX);
        tag.onerror = () => {
            sheetLib = null;
            reject(new Error("Excel reader didn't load."));
        };
        document.head.append(tag);
    });
    return sheetLib;
}

function cellDay(value) {
    if (typeof value === "number") {
        const ms = Math.round((value - 25569) * 86400000);
        return new Date(ms).toISOString().slice(0, 10);
    }
    const text = String(value || "").trim();
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return iso[1] + "-" + iso[2] + "-" + iso[3];
    const us = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (us) {
        return us[3] + "-" + us[1].padStart(2, "0")
            + "-" + us[2].padStart(2, "0");
    }
    return "";
}

function cellCents(value) {
    if (value === null || value === undefined
        || value === "") {
        return 0;
    }
    const number = typeof value === "number"
        ? value
        : Number(String(value).replace(/[$,\s]/g, ""));
    return Number.isFinite(number)
        ? Math.round(number * 100)
        : NaN;
}

function cellText(value) {
    if (value === null || value === undefined) return "";
    return String(value).trim();
}

function findRow(rows, test) {
    return rows.findIndex((row) => {
        return row && test(cellText(row[0]).toLowerCase(),
            row);
    });
}

function readDays(rows, problems, tab) {
    const head = findRow(rows, (first) => {
        return first.startsWith("store:");
    });
    if (head < 0) {
        problems.push(tab + ": no \"Store:\" row found.");
        return null;
    }

    const name = cellText(rows[head][0])
        .replace(/^store:\s*/i, "") || tab;
    const columns = [];
    rows[head].slice(1).forEach((value, index) => {
        const day = cellDay(value);
        if (day) columns.push({ day: day, col: index + 1 });
    });

    const days = columns.map((column) => {
        return { day: column.day };
    });
    for (let r = head + 1; r < rows.length; r += 1) {
        const row = rows[r] || [];
        const label = cellText(row[0]).toLowerCase();
        if (label.startsWith("cash transaction detail")) {
            break;
        }
        const key = SHEET_LABELS[label];
        if (!key) continue;
        columns.forEach((column, index) => {
            const value = row[column.col];
            days[index][key] = key === "status"
                ? cellText(value)
                : cellCents(value);
        });
    }

    const bad = days.some((day) => {
        return Object.values(day).some((value) => {
            return Number.isNaN(value);
        });
    });
    if (bad) {
        problems.push(tab + ": a drawer number "
            + "couldn't be read.");
    }
    return { name: name, days: days };
}

function readTxns(rows, problems, tab) {
    const head = findRow(rows, (first, row) => {
        return first === "date"
            && cellText(row[1]).toLowerCase() === "day";
    });
    if (head < 0) return { number: "", txns: [] };

    const names = rows[head].map((value) => {
        return cellText(value).toLowerCase();
    });
    const col = {};
    Object.entries(SHEET_COLUMNS).forEach(([key, label]) => {
        col[key] = names.indexOf(label);
    });

    const txns = [];
    let number = "";
    for (let r = head + 1; r < rows.length; r += 1) {
        const row = rows[r] || [];
        const first = cellText(row[0]).toLowerCase();
        if (!first || first === "total") break;

        const pick = (key) => {
            return col[key] < 0 ? "" : row[col[key]];
        };
        const day = cellDay(pick("day"));
        const amount = cellCents(pick("amount"));
        if (!day || Number.isNaN(amount)) {
            problems.push(tab + ": transaction row "
                + (r + 1) + " couldn't be read.");
            continue;
        }
        number = number || cellText(pick("number"));
        txns.push({
            day: day,
            salesOrder: cellText(pick("salesOrder")),
            workorder: cellText(pick("workorder")),
            invoice: cellText(pick("invoice")),
            type: cellText(pick("type")),
            description: cellText(pick("description")),
            amount: amount,
        });
    }
    return { number: number, txns: txns };
}

function readSheet(XLSX, sheet, tab, problems) {
    const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        raw: true,
        defval: null,
    });
    const drawer = readDays(rows, problems, tab);
    if (!drawer) return null;
    const detail = readTxns(rows, problems, tab);
    return {
        name: drawer.name,
        number: detail.number,
        days: drawer.days,
        txns: detail.txns,
    };
}

async function readWorkbook(file) {
    const XLSX = await loadSheetLib();
    const data = await file.arrayBuffer();
    const book = XLSX.read(data, { type: "array" });
    const problems = [];
    const stores = book.SheetNames
        .map((tab) => {
            return readSheet(
                XLSX,
                book.Sheets[tab],
                tab,
                problems,
            );
        })
        .filter(Boolean);
    return {
        fileName: file.name,
        stores: stores,
        problems: problems,
    };
}

function storeCheck(store) {
    const net = {};
    store.txns.forEach((txn) => {
        net[txn.day] = (net[txn.day] || 0) + txn.amount;
    });
    const untied = store.days.filter((day) => {
        return (net[day.day] || 0)
            !== (day.sales || 0) + (day.refunds || 0);
    });
    const off = store.days.filter((day) => {
        return day.difference;
    });
    const days = store.days.map((day) => day.day).sort();
    return {
        from: days[0],
        to: days[days.length - 1],
        untied: untied.length,
        off: off.length,
    };
}

function draftTable(draft) {
    return listTable({
        columns: [
            {
                label: "Store",
                html: (row) => escapeHtml(row.name),
            },
            {
                label: "Days",
                html: (row) => {
                    const check = storeCheck(row);
                    return escapeHtml(
                        formatDay(check.from) + " – "
                            + formatDay(check.to),
                    );
                },
            },
            {
                label: "Cash transactions",
                className: "num",
                html: (row) => row.txns.length,
            },
            {
                label: "Days off",
                className: "num",
                html: (row) => storeCheck(row).off,
            },
            {
                label: "Ties to sales",
                html: (row) => {
                    const untied = storeCheck(row).untied;
                    return untied
                        ? badgeHtml("bad", plural(
                            untied,
                            "day",
                        ) + " don't tie")
                        : badgeHtml("good", "Yes");
                },
            },
        ],
        rows: draft.stores,
        empty: "No store tabs found in that file.",
    });
}

function importHtml() {
    const draft = importDraft;
    const preview = draft
        ? `
            ${draft.problems.length
                ? `<div class="warn-box">
                    ${icon("alert")}
                    ${errorList(draft.problems)}
                </div>`
                : ""}
            ${draftTable(draft)}
            <div class="form-actions">
                <button class="btn-quiet" data-clear>
                    Cancel
                </button>
                <button class="btn" data-import
                    ${draft.stores.length ? "" : "disabled"}>
                    Import ${plural(
                        draft.stores.length,
                        "store",
                    )}
                </button>
            </div>
        `
        : `
            <label class="dropzone">
                ${icon("upload")}
                <span class="dropzone-title">
                    Choose the Cash Drawer Walk file
                </span>
                <span class="dropzone-note">
                    One tab per store, from the Power BI
                    cash drawer pull (.xlsx)
                </span>
                <input type="file" data-workbook
                    accept=".xlsx,.xls">
            </label>
            <div class="form-errors"></div>
        `;

    return `
        ${panel({
            title: draft
                ? "Check " + draft.fileName
                : "Import data",
            note: "Days in the file replace the same days "
                + "already here, store by store. Other "
                + "days are kept.",
            body: preview,
        })}
        ${panel({
            title: "Past imports",
            body: importsTable(),
        })}
    `;
}

function importsTable() {
    return listTable({
        columns: [
            {
                label: "When",
                html: (row) => escapeHtml(
                    formatDateTime(row.at),
                ),
            },
            {
                label: "File",
                html: (row) => escapeHtml(row.fileName),
            },
            {
                label: "Days",
                html: (row) => escapeHtml(
                    formatDay(row.firstDay) + " – "
                        + formatDay(row.lastDay),
                ),
            },
            {
                label: "Stores",
                className: "num",
                html: (row) => row.stores,
            },
            {
                label: "Transactions",
                className: "num",
                html: (row) => row.txns,
            },
            {
                label: "By",
                html: (row) => escapeHtml(row.by.name),
            },
        ],
        rows: state.imports || [],
        empty: state.imports === null
            ? "Loading..."
            : "Nothing imported yet.",
    });
}

function wireImport(view) {
    const input = view.querySelector("[data-workbook]");
    if (input) {
        input.addEventListener("change", async () => {
            const file = input.files[0];
            if (!file) return;
            showToast("busy", "Reading " + file.name + "...",
                0);
            try {
                importDraft = await readWorkbook(file);
                showToast("good", "File read.", 1200);
            } catch (error) {
                importDraft = null;
                showToast("bad", "That file couldn't be "
                    + "read. Is it the .xlsx export?", 5000);
            }
            renderActivePage();
        });
    }

    const clear = view.querySelector("[data-clear]");
    if (clear) {
        clear.addEventListener("click", () => {
            importDraft = null;
            renderActivePage();
        });
    }

    const start = view.querySelector("[data-import]");
    if (start) {
        start.addEventListener("click", () => {
            sendImport(start);
        });
    }
}

async function sendImport(button) {
    const draft = importDraft;
    const response = await withBusy(button, () => {
        return api("imports", {
            method: "POST",
            body: {
                fileName: draft.fileName,
                stores: draft.stores,
            },
        });
    });
    if (!response.ok) {
        showError(response, "Import failed.");
        return;
    }

    importDraft = null;
    state.imports = response.body.imports;
    state.recentDays = {};
    dayLoads.clear();
    showToast("good", "Imported "
        + plural(draft.stores.length, "store") + ".");
    await loadStores();
    await Promise.all([loadStoreData(), loadOverview()]);
}

registerAdminView("import", {
    render: importHtml,
    wire: wireImport,
});
