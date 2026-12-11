export const SESSION_COOKIE = "ywr_cash_session";

export function json(body, status = 200, headers = {}) {
    return new Response(JSON.stringify(body), {
        status: status,
        headers: Object.assign({
            "content-type": "application/json",
            "cache-control": "no-store",
        }, headers),
    });
}

export function fail(status, error) {
    return json({ error: error }, status);
}

export function now() {
    return new Date().toISOString();
}

export function newId() {
    return crypto.randomUUID()
        .replace(/-/g, "")
        .slice(0, 16);
}

export async function readJson(request) {
    try {
        return await request.json();
    } catch (error) {
        return {};
    }
}

export function cleanText(value, max = 120) {
    return String(value || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max);
}

export function cleanLong(value, max = 4000) {
    return String(value || "")
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
        .slice(0, max);
}

export function cleanEmail(value) {
    return String(value || "").trim().toLowerCase();
}

export function isWorkEmail(env, email) {
    return /^[^@\s]+@[^@\s]+$/.test(email)
        && email.endsWith("@" + env.ALLOWED_DOMAIN);
}

export function ownerEmail(env) {
    return cleanEmail(env.OWNER_EMAIL);
}

export async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest(
        "SHA-256",
        data,
    );
    return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function randomToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

export function getCookie(request, name) {
    const header = request.headers.get("cookie") || "";
    for (const part of header.split(";")) {
        const [key, ...rest] = part.trim().split("=");
        if (key === name) return rest.join("=");
    }
    return "";
}

export function sessionCookie(token, maxAge) {
    return SESSION_COOKIE + "=" + token
        + "; Path=/; HttpOnly; Secure; SameSite=Lax"
        + "; Max-Age=" + maxAge;
}

export async function findPerson(env, email) {
    if (email === ownerEmail(env)) {
        return {
            name: env.OWNER_NAME || email,
            email: email,
            role: "owner",
        };
    }
    const row = await env.DB.prepare(
        "SELECT name, email, role FROM staff "
            + "WHERE email = ?",
    ).bind(email).first();
    if (!row) return null;
    return {
        name: row.name,
        email: row.email.toLowerCase(),
        role: row.role,
    };
}

export async function currentUser(env, request) {
    const token = getCookie(request, SESSION_COOKIE);
    if (!token) return null;

    const session = await env.DB.prepare(
        "SELECT email FROM sessions "
            + "WHERE token_hash = ? AND expires_at > ?",
    ).bind(await sha256(token), now()).first();
    if (!session) return null;

    return findPerson(env, session.email);
}

export function isOwner(user) {
    return Boolean(user && user.role === "owner");
}

export function isTeam(user) {
    return Boolean(user)
        && (user.role === "owner" || user.role === "team");
}

export function stamp(user) {
    return { name: user.name, email: user.email };
}