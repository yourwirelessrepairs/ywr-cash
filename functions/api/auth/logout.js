import {
    json,
    getCookie,
    sha256,
    sessionCookie,
    SESSION_COOKIE,
} from "../_lib.js";

export async function onRequestPost({ env, request }) {
    const token = getCookie(request, SESSION_COOKIE);
    if (token) {
        await env.DB.prepare(
            "DELETE FROM sessions WHERE token_hash = ?",
        ).bind(await sha256(token)).run();
    }
    return json({}, 200, {
        "set-cookie": sessionCookie("", 0),
    });
}