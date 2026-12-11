import {
    json,
    fail,
    now,
    newId,
    readJson,
} from "../_lib.js";
import { readImport } from "../_import.js";

const CHUNK = 80;

async function storeId(env, store, at) {
    const found = await env.DB.prepare(
        "SELECT id FROM stores WHERE name = ?",
    ).bind(store.name).first();

    if (found) {
        if (store.number) {
            await env.DB.prepare(
                "UPDATE stores SET number = ? "
                    + "WHERE id = ?",
            ).bind(store.number, found.id).run();
        }
        return found.id;
    }

    const id = newId();
    await env.DB.prepare(
        "INSERT INTO stores (id, name, number, active, "
            + "created_at) VALUES (?, ?, ?, 1, ?)",
    ).bind(id, store.name, store.number, at).run();
    return id;
}

function dayRow(env, id, day, importId) {
    return env.DB.prepare(
        "INSERT INTO drawer_days (store_id, day, "
            + "opening, sales, refunds, intraday, "
            + "expected, counted, difference, deposit, "
            + "status, import_id) VALUES "
            + "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) "
            + "ON CONFLICT (store_id, day) DO UPDATE SET "
            + "opening = excluded.opening, "
            + "sales = excluded.sales, "
            + "refunds = excluded.refunds, "
            + "intraday = excluded.intraday, "
            + "expected = excluded.expected, "
            + "counted = excluded.counted, "
            + "difference = excluded.difference, "
            + "deposit = excluded.deposit, "
            + "status = excluded.status, "
            + "import_id = excluded.import_id",
    ).bind(
        id,
        day.day,
        day.opening,
        day.sales,
        day.refunds,
        day.intraday,
        day.expected,
        day.counted,
        day.difference,
        day.deposit,
        day.status,
        importId,
    );
}

function txnRow(env, id, txn, line, importId) {
    return env.DB.prepare(
        "INSERT INTO cash_txns (id, store_id, day, "
            + "sales_order, workorder, invoice, type, "
            + "description, amount, line, import_id) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(
        newId(),
        id,
        txn.day,
        txn.salesOrder,
        txn.workorder,
        txn.invoice,
        txn.type,
        txn.description,
        txn.amount,
        line,
        importId,
    );
}

async function runChunks(env, steps) {
    for (let at = 0; at < steps.length; at += CHUNK) {
        await env.DB.batch(steps.slice(at, at + CHUNK));
    }
}

async function saveStore(env, store, importId, at) {
    const id = await storeId(env, store, at);
    const days = store.days.map((day) => day.day).sort();
    const first = days[0];
    const last = days[days.length - 1];

    await env.DB.prepare(
        "DELETE FROM cash_txns WHERE store_id = ? "
            + "AND day BETWEEN ? AND ?",
    ).bind(id, first, last).run();

    const inRange = store.txns.filter((txn) => {
        return txn.day >= first && txn.day <= last;
    });
    const steps = [
        ...store.days.map((day) => {
            return dayRow(env, id, day, importId);
        }),
        ...inRange.map((txn, index) => {
            return txnRow(env, id, txn, index, importId);
        }),
    ];
    await runChunks(env, steps);
    return {
        first: first,
        last: last,
        days: days.length,
        txns: inRange.length,
    };
}

function toImport(row) {
    return {
        id: row.id,
        fileName: row.file_name,
        firstDay: row.first_day,
        lastDay: row.last_day,
        stores: row.stores,
        days: row.days,
        txns: row.txns,
        by: { name: row.by_name, email: row.by_email },
        at: row.created_at,
    };
}

async function recent(env) {
    const { results } = await env.DB.prepare(
        "SELECT * FROM imports "
            + "ORDER BY created_at DESC LIMIT 25",
    ).all();
    return results.map(toImport);
}

export async function onRequestGet({ env }) {
    return json({ imports: await recent(env) });
}

export async function onRequestPost({ env, data, request }) {
    const body = await readJson(request);
    const parsed = readImport(body);
    if (parsed.problems.length) {
        return fail(400, parsed.problems.join(" "));
    }

    const at = now();
    const importId = newId();
    let first = "9999-12-31";
    let last = "0000-01-01";
    let days = 0;
    let txns = 0;

    for (const store of parsed.stores) {
        const saved = await saveStore(
            env,
            store,
            importId,
            at,
        );
        if (saved.first < first) first = saved.first;
        if (saved.last > last) last = saved.last;
        days += saved.days;
        txns += saved.txns;
    }

    await env.DB.prepare(
        "INSERT INTO imports (id, file_name, first_day, "
            + "last_day, stores, days, txns, by_name, "
            + "by_email, created_at) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(
        importId,
        parsed.fileName,
        first,
        last,
        parsed.stores.length,
        days,
        txns,
        data.user.name,
        data.user.email,
        at,
    ).run();

    return json({ imports: await recent(env) }, 201);
}
