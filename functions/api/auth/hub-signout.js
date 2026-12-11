import { json, fail, readJson, cleanEmail } from "../_lib.js";
import { readNotice } from "../_hub.js";

export async function onRequestPost({ env, request }) {
    const body = await readJson(request);
    const notice = await readNotice(env, body.notice);
    if (!notice) return fail(403, "Not allowed.");

    await env.DB.prepare(
        "DELETE FROM sessions WHERE email = ?",
    ).bind(cleanEmail(notice.email)).run();
    return json({ ok: true });
}