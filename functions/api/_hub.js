import { now, cleanEmail, isWorkEmail } from "./_lib.js";

const encoder = new TextEncoder();
const SKEW_SECONDS = 30;

function fromBase64Url(text) {
    const base = text.replace(/-/g, "+").replace(/_/g, "/");
    const extra = (4 - base.length % 4) % 4;
    const padded = base + "=".repeat(extra);
    return Uint8Array.from(atob(padded), (c) => {
        return c.charCodeAt(0);
    });
}

async function goodSignature(secret, payload, sig, label) {
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["verify"],
    );
    return crypto.subtle.verify(
        "HMAC",
        key,
        fromBase64Url(sig),
        encoder.encode(label + payload),
    );
}

function passIsValid(env, pass) {
    const seconds = Math.floor(Date.now() / 1000);
    return pass.v === 1
        && pass.site === env.HUB_SITE_ID
        && pass.exp >= seconds
        && pass.iat <= seconds + SKEW_SECONDS
        && typeof pass.nonce === "string"
        && pass.nonce.length >= 16
        && isWorkEmail(env, cleanEmail(pass.email));
}

export async function readPass(env, token) {
    const parts = String(token || "").split(".");
    if (parts.length !== 2 || !env.HUB_SECRET) return null;

    try {
        const [payload, signature] = parts;
        const signed = await goodSignature(
            env.HUB_SECRET,
            payload,
            signature,
            "hub-pass.v1.",
        );
        if (!signed) return null;

        const text = new TextDecoder()
            .decode(fromBase64Url(payload));
        const pass = JSON.parse(text);
        return passIsValid(env, pass) ? pass : null;
    } catch (error) {
        return null;
    }
}

export async function usePass(env, pass) {
    const dayAgo = new Date(
        Date.now() - 86400000,
    ).toISOString();
    await env.DB.prepare(
        "DELETE FROM hub_passes WHERE used_at < ?",
    ).bind(dayAgo).run();

    const result = await env.DB.prepare(
        "INSERT OR IGNORE INTO hub_passes "
            + "(nonce, email, used_at) VALUES (?, ?, ?)",
    ).bind(pass.nonce, cleanEmail(pass.email), now()).run();
    return result.meta.changes === 1;
}


export async function readNotice(env, token) {
    const parts = String(token || "").split(".");
    if (parts.length !== 2 || !env.HUB_SECRET) return null;

    try {
        const [payload, signature] = parts;
        const signed = await goodSignature(
            env.HUB_SECRET,
            payload,
            signature,
            "hub-signout.v1.",
        );
        if (!signed) return null;

        const text = new TextDecoder()
            .decode(fromBase64Url(payload));
        const notice = JSON.parse(text);
        const seconds = Math.floor(Date.now() / 1000);
        const fresh = notice.v === 1
            && notice.site === env.HUB_SITE_ID
            && notice.exp >= seconds
            && notice.iat <= seconds + SKEW_SECONDS;
        return fresh ? notice : null;
    } catch (error) {
        return null;
    }
}