async function api(path, options = {}) {
    const init = {
        method: options.method || "GET",
        credentials: "same-origin",
        headers: {},
    };

    if (options.form) {
        init.body = options.form;
    } else if (options.body) {
        init.headers["content-type"] = "application/json";
        init.body = JSON.stringify(options.body);
    }

    let response;
    try {
        response = await fetch("/api/" + path, init);
    } catch (error) {
        return {
            ok: false,
            status: 0,
            body: {
                error: "Can't reach the server. "
                    + "Check your connection.",
            },
        };
    }

    let body = {};
    try {
        body = await response.json();
    } catch (error) {
        body = {};
    }

    if (response.status === 401 && state.user) {
        emit("auth:expired");
    }

    return {
        ok: response.ok,
        status: response.status,
        body: body,
    };
}