import { json, fail } from "./_lib.js";
import {
    canSeeStore,
    readMonth,
    monthRange,
} from "./_stores.js";

function toDay(row, counts) {
    const txn = counts[row.day] || { count: 0, net: 0 };
    return {
        day: row.day,
        opening: row.opening,
        sales: row.sales,
        refunds: row.refunds,
        intraday: row.intraday,
        expected: row.expected,
        counted: row.counted,
        difference: row.difference,
        deposit: row.deposit,
        status: row.status,
        txnCount: txn.count,
        txnNet: txn.net,
    };
}

async function monthsFor(env, storeId) {
    const { results } = await env.DB.prepare(
        "SELECT DISTINCT substr(day, 1, 7) AS month "
            + "FROM drawer_days WHERE store_id = ? "
            + "ORDER BY month DESC",
    ).bind(storeId).all();
    return results.map((row) => row.month);
}

async function txnCounts(env, storeId, from, to) {
    const { results } = await env.DB.prepare(
        "SELECT day, COUNT(*) AS count, "
            + "SUM(amount) AS net FROM cash_txns "
            + "WHERE store_id = ? AND day BETWEEN ? AND ? "
            + "GROUP BY day",
    ).bind(storeId, from, to).all();

    const map = {};
    for (const row of results) {
        map[row.day] = { count: row.count, net: row.net };
    }
    return map;
}

export async function onRequestGet({ env, data, request }) {
    const url = new URL(request.url);
    const storeId = url.searchParams.get("store") || "";
    const store = await canSeeStore(env, data.user, storeId);
    if (!store) return fail(403, "You can't see that store.");

    const months = await monthsFor(env, storeId);
    const month = readMonth(url.searchParams.get("month"))
        || months[0]
        || "";
    if (!month) {
        return json({ months: [], month: "", days: [] });
    }

    const [from, to] = monthRange(month);
    const counts = await txnCounts(env, storeId, from, to);
    const { results } = await env.DB.prepare(
        "SELECT * FROM drawer_days WHERE store_id = ? "
            + "AND day BETWEEN ? AND ? ORDER BY day",
    ).bind(storeId, from, to).all();

    return json({
        months: months,
        month: month,
        days: results.map((row) => toDay(row, counts)),
    });
}
