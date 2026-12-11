import { cleanText } from "./_lib.js";

export const DAY_KEYS = [
    "opening",
    "sales",
    "refunds",
    "intraday",
    "expected",
    "counted",
    "difference",
    "deposit",
];

export const MAX_STORES = 40;
export const MAX_DAYS = 62;
export const MAX_TXNS = 3000;

const LIMIT = 100000000;

function isDay(text) {
    return /^\d{4}-\d{2}-\d{2}$/.test(text)
        && !Number.isNaN(Date.parse(text));
}

function cents(value) {
    const number = Number(value);
    if (!Number.isInteger(number)) return null;
    return Math.abs(number) < LIMIT ? number : null;
}

function readDay(raw) {
    const day = String(raw.day || "");
    if (!isDay(day)) return null;
    const out = {
        day: day,
        status: cleanText(raw.status, 30),
    };
    for (const key of DAY_KEYS) {
        const value = cents(raw[key] ?? 0);
        if (value === null) return null;
        out[key] = value;
    }
    return out;
}

function readTxn(raw) {
    const day = String(raw.day || "");
    const amount = cents(raw.amount);
    if (!isDay(day) || amount === null) return null;
    return {
        day: day,
        salesOrder: cleanText(raw.salesOrder, 40),
        workorder: cleanText(raw.workorder, 40),
        invoice: cleanText(raw.invoice, 40),
        type: cleanText(raw.type, 40),
        description: cleanText(raw.description, 200),
        amount: amount,
    };
}

function readStore(raw, problems) {
    const name = cleanText(raw.name, 60);
    if (!name) {
        problems.push("A store tab has no store name.");
        return null;
    }

    const days = [];
    for (const item of [].concat(raw.days || [])) {
        const day = readDay(item || {});
        if (!day) {
            problems.push(name + " has a day that "
                + "couldn't be read.");
            return null;
        }
        days.push(day);
    }

    const txns = [];
    for (const item of [].concat(raw.txns || [])) {
        const txn = readTxn(item || {});
        if (!txn) {
            problems.push(name + " has a transaction "
                + "that couldn't be read.");
            return null;
        }
        txns.push(txn);
    }

    if (!days.length) {
        problems.push(name + " has no days.");
        return null;
    }
    if (days.length > MAX_DAYS) {
        problems.push(name + " has more than "
            + MAX_DAYS + " days.");
        return null;
    }

    return {
        name: name,
        number: cleanText(raw.number, 20),
        days: days,
        txns: txns,
    };
}

export function readImport(body) {
    const problems = [];
    const list = [].concat(body.stores || []);
    if (!list.length) {
        problems.push("No store tabs were found.");
    }
    if (list.length > MAX_STORES) {
        problems.push("Too many store tabs.");
    }

    const stores = [];
    const seen = new Set();
    for (const raw of list.slice(0, MAX_STORES)) {
        const store = readStore(raw || {}, problems);
        if (!store) continue;
        const key = store.name.toLowerCase();
        if (seen.has(key)) {
            problems.push(store.name
                + " is in the file twice.");
            continue;
        }
        seen.add(key);
        stores.push(store);
    }

    const total = stores.reduce((sum, store) => {
        return sum + store.txns.length;
    }, 0);
    if (total > MAX_TXNS) {
        problems.push("Too many transactions in one "
            + "file. Split it by date.");
    }

    return {
        fileName: cleanText(body.fileName, 120)
            || "upload.xlsx",
        stores: stores,
        problems: problems,
    };
}
