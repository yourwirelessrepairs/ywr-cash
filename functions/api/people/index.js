import {
    json,
    fail,
    now,
    newId,
    readJson,
    cleanText,
    cleanEmail,
    isWorkEmail,
    ownerEmail,
} from "../_lib.js";
import { allPeople } from "../_people.js";

export async function onRequestGet({ env }) {
    return json({ people: await allPeople(env) });
}

export async function onRequestPost({ env, request }) {
    const body = await readJson(request);
    const name = cleanText(body.name, 80);
    const email = cleanEmail(body.email);

    const problems = [];
    if (!name) problems.push("Add a name.");
    if (!isWorkEmail(env, email)) {
        problems.push("Use a @" + env.ALLOWED_DOMAIN
            + " email.");
    }
    if (email === ownerEmail(env)) {
        problems.push("That's the owner account.");
    }
    if (problems.length) return fail(400, problems.join(" "));

    const found = await env.DB.prepare(
        "SELECT id FROM staff WHERE email = ?",
    ).bind(email).first();
    if (found) return fail(409, "They're already listed.");

    await env.DB.prepare(
        "INSERT INTO staff (id, name, email, role, "
            + "created_at) VALUES (?, ?, ?, 'staff', ?)",
    ).bind(newId(), name, email, now()).run();

    return json({ people: await allPeople(env) }, 201);
}
