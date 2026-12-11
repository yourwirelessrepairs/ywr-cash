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

export function toSlip(row, files) {
    return {
        id: row.id,
        storeId: row.store_id,
        storeName: row.store_name,
        status: row.status,
        note: row.note,
        by: { name: row.by_name, email: row.by_email },
        at: row.created_at,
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
        files: files[row.id] || [],
    };
}

export async function filesFor(env, ids) {
    const map = {};
    if (!ids.length) return map;

    const marks = ids.map(() => "?").join(", ");
    const { results } = await env.DB.prepare(
        "SELECT id, slip_id, name, content_type, size "
            + "FROM slip_files WHERE slip_id IN ("
            + marks + ") ORDER BY created_at",
    ).bind(...ids).all();

    for (const row of results) {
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

export const SLIP_SELECT = "SELECT sl.*, "
    + "st.name AS store_name FROM slips sl "
    + "JOIN stores st ON st.id = sl.store_id ";

export async function oneSlip(env, id) {
    const row = await env.DB.prepare(
        SLIP_SELECT + "WHERE sl.id = ?",
    ).bind(id).first();
    if (!row) return null;
    const files = await filesFor(env, [row.id]);
    return toSlip(row, files);
}
