import { json } from "./_lib.js";
import {
    myStores,
    readMonth,
    monthRange,
} from "./_stores.js";

function marksFor(list) {
    return list.map(() => "?").join(", ");
}

async function monthsFor(env, ids) {
    const { results } = await env.DB.prepare(
        "SELECT DISTINCT substr(day, 1, 7) AS month "
            + "FROM drawer_days WHERE store_id IN ("
            + marksFor(ids) + ") ORDER BY month DESC",
    ).bind(...ids).all();
    return results.map((row) => row.month);
}

async function drawerTotals(env, ids, from, to) {
    const { results } = await env.DB.prepare(
        "SELECT store_id, COUNT(*) AS days, "
            + "MAX(day) AS last_day, "
            + "SUM(sales) AS sales, "
            + "SUM(refunds) AS refunds "
            + "FROM drawer_days WHERE store_id IN ("
            + marksFor(ids) + ") AND day BETWEEN ? AND ? "
            + "GROUP BY store_id",
    ).bind(...ids, from, to).all();
    return results;
}

async function saleCounts(env, ids, from, to) {
    const { results } = await env.DB.prepare(
        "SELECT store_id, "
            + "SUM(CASE WHEN amount > 0 THEN 1 ELSE 0 END) "
            + "AS sales, "
            + "SUM(CASE WHEN amount < 0 THEN 1 ELSE 0 END) "
            + "AS refunds "
            + "FROM cash_txns WHERE store_id IN ("
            + marksFor(ids) + ") AND day BETWEEN ? AND ? "
            + "GROUP BY store_id",
    ).bind(...ids, from, to).all();
    return results;
}

async function slipTotals(env, ids, from, to) {
    const { results } = await env.DB.prepare(
        "SELECT s.id, s.store_id, s.status, s.amount, "
            + "COALESCE(MAX(d.day), "
            + "substr(s.deposit_at, 1, 10), "
            + "substr(s.created_at, 1, 10)) AS last_day "
            + "FROM slips s "
            + "LEFT JOIN slip_days d ON d.slip_id = s.id "
            + "WHERE s.store_id IN (" + marksFor(ids) + ") "
            + "AND s.status IN ('pending', 'approved') "
            + "GROUP BY s.id "
            + "HAVING last_day BETWEEN ? AND ?",
    ).bind(...ids, from, to).all();
    return results;
}

function blankRow(store) {
    return {
        storeId: store.id,
        name: store.name,
        days: 0,
        lastDay: "",
        salesCount: 0,
        refundCount: 0,
        sales: 0,
        refunds: 0,
        deposited: 0,
        depositCount: 0,
        pendingCount: 0,
    };
}

export async function onRequestGet({ env, data, request }) {
    const url = new URL(request.url);
    const stores = (await myStores(env, data.user))
        .filter((store) => store.active);
    const ids = stores.map((store) => store.id);
    if (!ids.length) {
        return json({ months: [], month: "", stores: [] });
    }

    const months = await monthsFor(env, ids);
    const month = readMonth(url.searchParams.get("month"))
        || months[0]
        || "";
    if (!month) {
        return json({ months: [], month: "", stores: [] });
    }

    const [from, to] = monthRange(month);
    const [drawer, counts, slips] = await Promise.all([
        drawerTotals(env, ids, from, to),
        saleCounts(env, ids, from, to),
        slipTotals(env, ids, from, to),
    ]);

    const rows = {};
    for (const store of stores) {
        rows[store.id] = blankRow(store);
    }
    for (const item of drawer) {
        const row = rows[item.store_id];
        row.days = item.days;
        row.lastDay = item.last_day;
        row.sales = item.sales || 0;
        row.refunds = item.refunds || 0;
    }
    for (const item of counts) {
        const row = rows[item.store_id];
        row.salesCount = item.sales || 0;
        row.refundCount = item.refunds || 0;
    }
    for (const slip of slips) {
        const row = rows[slip.store_id];
        if (slip.status === "approved") {
            row.deposited += slip.amount || 0;
            row.depositCount += 1;
        } else {
            row.pendingCount += 1;
        }
    }

    return json({
        months: months,
        month: month,
        stores: stores.map((store) => rows[store.id]),
    });
}
