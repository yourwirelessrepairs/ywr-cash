import { json, fail, readJson } from "../_lib.js";
import { myStores } from "../_stores.js";

export async function onRequestPatch(context) {
    const { env, data, params, request } = context;
    const body = await readJson(request);

    const store = await env.DB.prepare(
        "SELECT id FROM stores WHERE id = ?",
    ).bind(params.id).first();
    if (!store) return fail(404, "Store not found.");

    await env.DB.prepare(
        "UPDATE stores SET active = ? WHERE id = ?",
    ).bind(body.active ? 1 : 0, params.id).run();

    return json({
        stores: await myStores(env, data.user),
    });
}
