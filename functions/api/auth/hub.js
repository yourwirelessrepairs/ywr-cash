import {
    json,
    fail,
    now,
    newId,
    readJson,
    cleanText,
    cleanEmail,
    ownerEmail,
    findPerson,
    randomToken,
    sha256,
    sessionCookie,
} from "../_lib.js";
import { readPass, usePass } from "../_hub.js";

const HUB_ROLES = {
    manager: "team",
    staff: "staff",
};

async function syncStaff(env, pass, email) {
    if (email === ownerEmail(env)) return;

    const name = cleanText(pass.name, 80) || email;
    const role = HUB_ROLES[pass.role] || "staff";
    await env.DB.prepare(
        "INSERT INTO staff (id, name, email, role, "
            + "created_at, last_seen) "
            + "VALUES (?, ?, ?, ?, ?, ?) "
            + "ON CONFLICT (email) DO UPDATE SET "
            + "name = excluded.name, role = excluded.role, "
            + "last_seen = excluded.last_seen",
    ).bind(newId(), name, email, role, now(), now()).run();
}

export async function onRequestPost({ env, request }) {
    const body = await readJson(request);
    const pass = await readPass(env, body.pass);
    if (!pass) {
        return fail(401, "That hub link didn't work.");
    }
    if (!await usePass(env, pass)) {
        return fail(401, "That hub link was already used.");
    }

    const email = cleanEmail(pass.email);
    await syncStaff(env, pass, email);
    const user = await findPerson(env, email);
    if (!user) return fail(403, "You're not on the list.");

    const days = Number(env.SESSION_DAYS) || 30;
    const token = randomToken();
    const expires = new Date(
        Date.now() + days * 86400000,
    ).toISOString();
    const ip = request.headers.get("cf-connecting-ip")
        || "local";

    await env.DB.batch([
        env.DB.prepare(
            "INSERT INTO sessions (token_hash, email, "
                + "created_at, expires_at) "
                + "VALUES (?, ?, ?, ?)",
        ).bind(await sha256(token), email, now(), expires),
        env.DB.prepare(
            "INSERT INTO sign_ins (email, ok, ip, at) "
                + "VALUES (?, 1, ?, ?)",
        ).bind(email, ip, now()),
    ]);

    return json({ user: user }, 200, {
        "set-cookie": sessionCookie(token, days * 86400),
    });
}