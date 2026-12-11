export async function allPeople(env) {
    const { results } = await env.DB.prepare(
        "SELECT * FROM staff ORDER BY role DESC, name",
    ).all();
    const links = await env.DB.prepare(
        "SELECT email, store_id FROM staff_stores",
    ).all();

    const map = {};
    for (const row of links.results) {
        const key = row.email.toLowerCase();
        if (!map[key]) map[key] = [];
        map[key].push(row.store_id);
    }

    return results.map((row) => {
        return {
            id: row.id,
            name: row.name,
            email: row.email,
            role: row.role,
            lastSeen: row.last_seen || "",
            stores: map[row.email.toLowerCase()] || [],
        };
    });
}
