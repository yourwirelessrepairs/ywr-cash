import { json, fail } from "./_lib.js";
import {
    canSeeStore,
    readMonth,
    monthRange,
} from "./_stores.js";

function toTxn(row) {
    return {
        id: row.id,
        day: row.day,
        salesOrder: row.sales_order,
        workorder: row.workorder,
        invoice: row.invoice,
        type: row.type,
        description: row.description,
        amount: row.amount,
    };
}

export async function onRequestGet({ env, data, request }) {
    const url = new URL(request.url);
    const storeId = url.searchParams.get("store") || "";
    const store = await canSeeStore(env, data.user, storeId);
    if (!store) return fail(403, "You can't see that store.");

    const month = readMonth(url.searchParams.get("month"));
    if (!month) return fail(400, "Pick a month.");

    const [from, to] = monthRange(month);
    const { results } = await env.DB.prepare(
        "SELECT * FROM cash_txns WHERE store_id = ? "
            + "AND day BETWEEN ? AND ? ORDER BY day, line",
    ).bind(storeId, from, to).all();

    return json({ month: month, txns: results.map(toTxn) });
}
