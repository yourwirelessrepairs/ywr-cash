export const FILE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/heic",
    "image/heif",
    "application/pdf",
];

export const MAX_FILES = 5;
export const MAX_FILE_MB = 10;
export const MAX_DAYS = 31;

const CHUNK = 90;

export function toSlip(row, extra) {
    const drawer = extra.drawer[row.id] || null;
    return {
        id: row.id,
        storeId: row.store_id,
        storeName: row.store_name,
        status: row.status,
        note: row.note,
        by: { name: row.by_name, email: row.by_email },
        at: row.created_at,
        days: extra.days[row.id] || [],
        drawer: drawer,
        depositAt: row.deposit_at || "",
        amount: row.amount,
        backOffice: row.back_office === 1,
        backOfficeAt: row.back_office_at || "",
        reason: row.reason,
        reviewedBy: row.reviewed_email
            ? {
                name: row.reviewed_name,
                email: row.reviewed_email,
            }
            : null,
        reviewedAt: row.reviewed_at || "",
        files: extra.files[row.id] || [],
    };
}

async function inChunks(ids, run) {
    const out = [];
    for (let at = 0; at < ids.length; at += CHUNK) {
        const part = ids.slice(at, at + CHUNK);
        const marks = part.map(() => "?").join(", ");
        out.push(...await run(part, marks));
    }
    return out;
}

async function filesFor(env, ids) {
    const rows = await inChunks(ids, async (part, marks) => {
        const { results } = await env.DB.prepare(
            "SELECT id, slip_id, name, content_type, "
                + "size FROM slip_files WHERE slip_id IN ("
                + marks + ") ORDER BY created_at",
        ).bind(...part).all();
        return results;
    });

    const map = {};
    for (const row of rows) {
        if (!map[row.slip_id]) map[row.slip_id] = [];
        map[row.slip_id].push({
            id: row.id,
            name: row.name,
            type: row.content_type,
            size: row.size,
        });
    }
    return map;
}

async function daysFor(env, ids) {
    const rows = await inChunks(ids, async (part, marks) => {
        const { results } = await env.DB.prepare(
            "SELECT slip_id, day FROM slip_days "
                + "WHERE slip_id IN (" + marks + ") "
                + "ORDER BY day",
        ).bind(...part).all();
        return results;
    });

    const map = {};
    for (const row of rows) {
        if (!map[row.slip_id]) map[row.slip_id] = [];
        map[row.slip_id].push(row.day);
    }
    return map;
}

async function drawerFor(env, ids) {
    const rows = await inChunks(ids, async (part, marks) => {
        const { results } = await env.DB.prepare(
            "SELECT d.slip_id, COUNT(dd.day) AS known, "
                + "SUM(dd.sales + dd.refunds) AS cash, "
                + "SUM(-dd.deposit) AS pulled "
                + "FROM slip_days d "
                + "JOIN slips s ON s.id = d.slip_id "
                + "JOIN drawer_days dd "
                + "ON dd.store_id = s.store_id "
                + "AND dd.day = d.day "
                + "WHERE d.slip_id IN (" + marks + ") "
                + "GROUP BY d.slip_id",
        ).bind(...part).all();
        return results;
    });

    const map = {};
    for (const row of rows) {
        map[row.slip_id] = {
            known: row.known,
            cash: row.cash || 0,
            pulled: row.pulled || 0,
        };
    }
    return map;
}

export async function slipExtras(env, ids) {
    const [files, days, drawer] = await Promise.all([
        filesFor(env, ids),
        daysFor(env, ids),
        drawerFor(env, ids),
    ]);
    return { files, days, drawer };
}

export const SLIP_SELECT = "SELECT sl.*, "
    + "st.name AS store_name FROM slips sl "
    + "JOIN stores st ON st.id = sl.store_id ";

export async function oneSlip(env, id) {
    const row = await env.DB.prepare(
        SLIP_SELECT + "WHERE sl.id = ?",
    ).bind(id).first();
    if (!row) return null;
    const extra = await slipExtras(env, [row.id]);
    return toSlip(row, extra);
}

function today() {
    const now = new Date(Date.now() + 86400000);
    return now.toISOString().slice(0, 10);
}

export function readDays(values) {
    const latest = today();
    const days = [...new Set(values.map(String))]
        .filter((day) => {
            return /^\d{4}-\d{2}-\d{2}$/.test(day)
                && !Number.isNaN(Date.parse(day))
                && day <= latest;
        })
        .sort();
    return days.slice(0, MAX_DAYS);
}
