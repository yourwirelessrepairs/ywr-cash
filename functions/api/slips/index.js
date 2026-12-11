import {
    json,
    fail,
    now,
    newId,
    cleanLong,
    stamp,
} from "../_lib.js";
import { myStores, canSeeStore } from "../_stores.js";
import { notify } from "../_notify.js";
import {
    FILE_TYPES,
    MAX_FILES,
    MAX_FILE_MB,
    SLIP_SELECT,
    toSlip,
    slipExtras,
    oneSlip,
    readDays,
} from "../_slips.js";

const STATUSES = ["pending", "approved", "declined"];

export async function onRequestGet({ env, data, request }) {
    const url = new URL(request.url);
    const stores = await myStores(env, data.user);
    const ids = stores.map((store) => store.id);
    if (!ids.length) return json({ slips: [] });

    const wanted = url.searchParams.get("store") || "";
    const storeIds = wanted ? [wanted] : ids;
    if (wanted && !ids.includes(wanted)) {
        return fail(403, "You can't see that store.");
    }

    const status = url.searchParams.get("status") || "";
    const marks = storeIds.map(() => "?").join(", ");
    let sql = SLIP_SELECT + "WHERE sl.store_id IN ("
        + marks + ")";
    const args = [...storeIds];
    if (STATUSES.includes(status)) {
        sql += " AND sl.status = ?";
        args.push(status);
    }
    sql += " ORDER BY sl.created_at DESC LIMIT 300";

    const { results } = await env.DB.prepare(sql)
        .bind(...args)
        .all();
    const extra = await slipExtras(
        env,
        results.map((row) => row.id),
    );
    return json({
        slips: results.map((row) => toSlip(row, extra)),
    });
}

function dayText(day) {
    const [, m, d] = day.split("-").map(Number);
    return m + "/" + d;
}

function readFiles(form) {
    return form.getAll("file").filter((file) => {
        return file
            && typeof file !== "string"
            && file.size > 0;
    });
}

function fileProblems(files) {
    const problems = [];
    if (!files.length) {
        problems.push("Add a photo or PDF of the slip.");
    }
    if (files.length > MAX_FILES) {
        problems.push("Add up to " + MAX_FILES
            + " files.");
    }
    for (const file of files) {
        if (!FILE_TYPES.includes(file.type)) {
            problems.push(file.name
                + " isn't a photo or PDF.");
        }
        if (file.size > MAX_FILE_MB * 1024 * 1024) {
            problems.push(file.name + " is over "
                + MAX_FILE_MB + " MB.");
        }
    }
    return problems;
}

export async function onRequestPost(context) {
    const { env, data, request } = context;
    let form;
    try {
        form = await request.formData();
    } catch (error) {
        return fail(400, "That upload didn't come "
            + "through. Try again.");
    }

    const storeId = String(form.get("store") || "");
    const store = await canSeeStore(env, data.user, storeId);
    if (!store || !store.active) {
        return fail(403, "Pick one of your stores.");
    }

    const files = readFiles(form);
    const days = readDays(form.getAll("day"));
    const problems = fileProblems(files);
    if (!days.length) {
        problems.push("Pick the days this deposit "
            + "covers.");
    }
    if (problems.length) return fail(400, problems.join(" "));

    const id = newId();
    const at = now();
    const note = cleanLong(form.get("note"), 500);
    const by = stamp(data.user);

    const steps = [
        env.DB.prepare(
            "INSERT INTO slips (id, store_id, status, "
                + "note, by_name, by_email, created_at) "
                + "VALUES (?, ?, 'pending', ?, ?, ?, ?)",
        ).bind(id, storeId, note, by.name, by.email, at),
        ...days.map((day) => {
            return env.DB.prepare(
                "INSERT INTO slip_days (slip_id, day) "
                    + "VALUES (?, ?)",
            ).bind(id, day);
        }),
    ];

    const keys = [];
    for (const file of files) {
        const fileId = newId();
        const key = "slips/" + id + "/" + fileId;
        await env.SLIPS.put(key, file, {
            httpMetadata: { contentType: file.type },
        });
        keys.push(key);
        steps.push(env.DB.prepare(
            "INSERT INTO slip_files (id, slip_id, r2_key, "
                + "name, content_type, size, created_at) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?)",
        ).bind(
            fileId,
            id,
            key,
            String(file.name || "slip").slice(0, 120),
            file.type,
            file.size,
            at,
        ));
    }

    try {
        await env.DB.batch(steps);
    } catch (error) {
        await env.SLIPS.delete(keys);
        throw error;
    }

    notify(context, {
        kind: "cash_slip_new",
        actor: by.email,
        subject: "Deposit slip: " + store.name,
        text: by.name + " uploaded a deposit slip for "
            + store.name + ".\n\nCovers: "
            + days.map(dayText).join(", ")
            + (note ? "\n\nNote: " + note : "")
            + "\n\nOpen it to add the deposit date, time "
            + "and amount and approve it.",
        path: "slips/pending",
    });

    return json({ slip: await oneSlip(env, id) }, 201);
}
