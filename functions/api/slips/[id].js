import {
    json,
    fail,
    now,
    readJson,
    cleanText,
    stamp,
    isOwner,
} from "../_lib.js";
import { notify, money } from "../_notify.js";
import { oneSlip, readDays } from "../_slips.js";

const LIMIT = 100000000;

function readWhen(value) {
    const text = String(value || "");
    const ok = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)
        && !Number.isNaN(Date.parse(text));
    return ok ? text : "";
}

function readAmount(value) {
    const number = Number(value);
    const ok = Number.isInteger(number)
        && number > 0
        && number < LIMIT;
    return ok ? number : null;
}

function whenText(value) {
    const [day, time] = value.split("T");
    const [y, m, d] = day.split("-").map(Number);
    let [hour, minute] = time.split(":").map(Number);
    const half = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return m + "/" + d + "/" + y + " "
        + hour + ":" + String(minute).padStart(2, "0")
        + " " + half;
}

async function approve(context, slip, body) {
    const { env, data } = context;
    const depositAt = readWhen(body.depositAt);
    const amount = readAmount(body.amount);
    const problems = [];
    if (!depositAt) {
        problems.push("Add the deposit date and time.");
    }
    if (amount === null) {
        problems.push("Add the deposit amount.");
    }
    const days = Array.isArray(body.days)
        ? readDays(body.days)
        : slip.days;
    if (!days.length) {
        problems.push("Pick the days this deposit "
            + "covers.");
    }
    if (problems.length) return fail(400, problems.join(" "));

    const at = now();
    const by = stamp(data.user);
    const backOffice = Boolean(body.backOffice);
    const officeAt = backOffice
        ? slip.backOfficeAt || at
        : null;

    await env.DB.batch([
        env.DB.prepare(
            "UPDATE slips SET status = 'approved', "
                + "deposit_at = ?, amount = ?, "
                + "back_office = ?, back_office_at = ?, "
                + "reason = '', reviewed_name = ?, "
                + "reviewed_email = ?, reviewed_at = ? "
                + "WHERE id = ?",
        ).bind(
            depositAt,
            amount,
            backOffice ? 1 : 0,
            officeAt,
            by.name,
            by.email,
            at,
            slip.id,
        ),
        env.DB.prepare(
            "DELETE FROM slip_days WHERE slip_id = ?",
        ).bind(slip.id),
        ...days.map((day) => {
            return env.DB.prepare(
                "INSERT INTO slip_days (slip_id, day) "
                    + "VALUES (?, ?)",
            ).bind(slip.id, day);
        }),
    ]);

    if (slip.status !== "approved") {
        notify(context, {
            kind: "cash_slip_reviewed",
            to: slip.by.email,
            actor: by.email,
            subject: "Deposit slip approved: "
                + slip.storeName,
            text: by.name + " approved your deposit slip "
                + "for " + slip.storeName + ".\n\n"
                + "Deposit: " + whenText(depositAt)
                + "\nAmount: " + money(amount),
            path: "slips",
        });
    }
    return null;
}

async function decline(context, slip, body) {
    const { env, data } = context;
    const reason = cleanText(body.reason, 300);
    if (!reason) return fail(400, "Add a reason.");

    const by = stamp(data.user);
    await env.DB.prepare(
        "UPDATE slips SET status = 'declined', "
            + "reason = ?, back_office = 0, "
            + "back_office_at = NULL, reviewed_name = ?, "
            + "reviewed_email = ?, reviewed_at = ? "
            + "WHERE id = ?",
    ).bind(reason, by.name, by.email, now(), slip.id).run();

    notify(context, {
        kind: "cash_slip_reviewed",
        to: slip.by.email,
        actor: by.email,
        subject: "Deposit slip sent back: "
            + slip.storeName,
        text: by.name + " sent back your deposit slip "
            + "for " + slip.storeName + ".\n\n"
            + "Reason: " + reason + "\n\n"
            + "Upload a new slip when it's fixed.",
        path: "slips",
    });
    return null;
}

async function backOffice(context, slip, body) {
    const { env } = context;
    if (slip.status !== "approved") {
        return fail(400, "Approve the slip first.");
    }
    const on = Boolean(body.backOffice);
    await env.DB.prepare(
        "UPDATE slips SET back_office = ?, "
            + "back_office_at = ? WHERE id = ?",
    ).bind(on ? 1 : 0, on ? now() : null, slip.id).run();
    return null;
}

const ACTIONS = { approve, decline, backOffice };

export async function onRequestPatch(context) {
    const { env, params, request } = context;
    const slip = await oneSlip(env, params.id);
    if (!slip) return fail(404, "Slip not found.");

    const body = await readJson(request);
    const action = ACTIONS[body.action];
    if (!action) return fail(400, "Unknown action.");

    const problem = await action(context, slip, body);
    if (problem) return problem;
    return json({ slip: await oneSlip(env, params.id) });
}

export async function onRequestDelete(context) {
    const { env, data, params } = context;
    if (!isOwner(data.user)) return fail(403, "Owner only.");
    const slip = await oneSlip(env, params.id);
    if (!slip) return fail(404, "Slip not found.");

    const { results } = await env.DB.prepare(
        "SELECT r2_key FROM slip_files WHERE slip_id = ?",
    ).bind(slip.id).all();

    await env.DB.batch([
        env.DB.prepare(
            "DELETE FROM slip_files WHERE slip_id = ?",
        ).bind(slip.id),
        env.DB.prepare(
            "DELETE FROM slip_days WHERE slip_id = ?",
        ).bind(slip.id),
        env.DB.prepare(
            "DELETE FROM slips WHERE id = ?",
        ).bind(slip.id),
    ]);
    const keys = results.map((row) => row.r2_key);
    if (keys.length) await env.SLIPS.delete(keys);
    return json({ ok: true });
}
