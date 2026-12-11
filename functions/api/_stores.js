import { isTeam } from "./_lib.js";

export function toStore(row) {
    return {
        id: row.id,
        name: row.name,
        number: row.number,
        active: row.active === 1,
    };
}

export async function myStores(env, user) {
    if (isTeam(user)) {
        const { results } = await env.DB.prepare(
            "SELECT * FROM stores ORDER BY name",
        ).all();
        return results.map(toStore);
    }

    const { results } = await env.DB.prepare(
        "SELECT s.* FROM stores s "
            + "JOIN staff_stores a ON a.store_id = s.id "
            + "WHERE a.email = ? AND s.active = 1 "
            + "ORDER BY s.name",
    ).bind(user.email).all();
    return results.map(toStore);
}

export async function canSeeStore(env, user, storeId) {
    const stores = await myStores(env, user);
    return stores.find((store) => store.id === storeId)
        || null;
}

export function readMonth(value) {
    const text = String(value || "");
    return /^\d{4}-\d{2}$/.test(text) ? text : "";
}

export function monthRange(month) {
    return [month + "-01", month + "-31"];
}
