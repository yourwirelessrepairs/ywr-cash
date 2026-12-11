import { json, fail, readJson } from "../_lib.js";
import { allPeople } from "../_people.js";

async function findStaff(env, id) {
    return env.DB.prepare(
        "SELECT id, email, role FROM staff WHERE id = ?",
    ).bind(id).first();
}

export async function onRequestPatch(context) {
    const { env, params, request } = context;
    const person = await findStaff(env, params.id);
    if (!person) return fail(404, "Person not found.");

    const body = await readJson(request);
    const wanted = [].concat(body.stores || [])
        .map(String);
    const { results } = await env.DB.prepare(
        "SELECT id FROM stores",
    ).all();
    const known = new Set(results.map((row) => row.id));
    const stores = [...new Set(wanted)]
        .filter((id) => known.has(id));

    await env.DB.batch([
        env.DB.prepare(
            "DELETE FROM staff_stores WHERE email = ?",
        ).bind(person.email),
        ...stores.map((storeId) => {
            return env.DB.prepare(
                "INSERT INTO staff_stores (email, "
                    + "store_id) VALUES (?, ?)",
            ).bind(person.email, storeId);
        }),
    ]);

    return json({ people: await allPeople(env) });
}

export async function onRequestDelete({ env, params }) {
    const person = await findStaff(env, params.id);
    if (!person) return fail(404, "Person not found.");

    await env.DB.batch([
        env.DB.prepare(
            "DELETE FROM staff_stores WHERE email = ?",
        ).bind(person.email),
        env.DB.prepare(
            "DELETE FROM sessions WHERE email = ?",
        ).bind(person.email),
        env.DB.prepare(
            "DELETE FROM staff WHERE id = ?",
        ).bind(person.id),
    ]);

    return json({ people: await allPeople(env) });
}
