import { json, fail } from "./_lib.js";
import { canSeeStore } from "./_stores.js";

export async function onRequestGet({ env, data, request }) {
    const url = new URL(request.url);
    const storeId = url.searchParams.get("store") || "";
    const store = await canSeeStore(env, data.user, storeId);
    if (!store) return fail(403, "You can't see that store.");

    const since = new Date(Date.now() - 60 * 86400000)
        .toISOString()
        .slice(0, 10);
    const { results } = await env.DB.prepare(
        "SELECT day, sales, refunds, deposit "
            + "FROM drawer_days WHERE store_id = ? "
            + "AND day >= ? ORDER BY day",
    ).bind(storeId, since).all();

    return json({
        days: results.map((row) => {
            return {
                day: row.day,
                cash: row.sales + row.refunds,
                pulled: -row.deposit,
            };
        }),
    });
}
