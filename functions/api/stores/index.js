import { json } from "../_lib.js";
import { myStores } from "../_stores.js";

export async function onRequestGet({ env, data }) {
    return json({
        stores: await myStores(env, data.user),
    });
}
