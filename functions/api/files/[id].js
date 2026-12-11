import { fail } from "../_lib.js";
import { canSeeStore } from "../_stores.js";
import { FILE_TYPES } from "../_slips.js";

function fileName(name) {
    return String(name || "slip")
        .replace(/[^\w.-]+/g, "_")
        .slice(0, 80);
}

export async function onRequestGet({ env, data, params }) {
    const file = await env.DB.prepare(
        "SELECT f.r2_key, f.name, f.content_type, "
            + "s.store_id FROM slip_files f "
            + "JOIN slips s ON s.id = f.slip_id "
            + "WHERE f.id = ?",
    ).bind(params.id).first();
    if (!file) return fail(404, "File not found.");

    const store = await canSeeStore(
        env,
        data.user,
        file.store_id,
    );
    if (!store) return fail(403, "You can't see that.");

    const object = await env.SLIPS.get(file.r2_key);
    if (!object) return fail(404, "File not found.");

    const type = FILE_TYPES.includes(file.content_type)
        ? file.content_type
        : "application/octet-stream";

    return new Response(object.body, {
        headers: {
            "content-type": type,
            "content-disposition": "inline; filename=\""
                + fileName(file.name) + "\"",
            "cache-control": "private, max-age=86400",
            "x-content-type-options": "nosniff",
        },
    });
}
