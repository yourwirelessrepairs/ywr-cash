export function notify(context, message) {
    const { env } = context;
    if (!env.HUB_URL || !env.HUB_SECRET) return;

    const body = Object.assign(
        { site: env.HUB_SITE_ID },
        message,
    );
    const url = env.HUB_URL + "/api/notify/send";
    const sending = fetch(url, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            authorization: "Bearer " + env.HUB_SECRET,
        },
        body: JSON.stringify(body),
    })
        .then((response) => {
            if (!response.ok) {
                console.error(
                    "Notify failed",
                    response.status,
                );
            }
        })
        .catch((error) => {
            console.error("Notify failed", error);
        });

    context.waitUntil(sending);
}

export function money(cents) {
    return "$" + (Number(cents || 0) / 100).toFixed(2);
}
