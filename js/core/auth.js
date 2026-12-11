function takeHubPass() {
    const found = location.hash.match(
        /^#hub-pass=([\w.-]+)(?:&to=([\w\/-]+))?$/,
    );
    if (!found) return null;
    const to = found[2] ? "#" + found[2] : "";
    history.replaceState(
        null,
        "",
        location.pathname + location.search + to,
    );
    return found[1];
}

function hubOpenUrl() {
    const to = location.hash.replace(/^#/, "");
    const path = /^[\w\/-]+$/.test(to) ? "/" + to : "";
    return SETTINGS.hubUrl + "/#open/"
        + SETTINGS.hubSiteId + path;
}

async function startApp() {
    const pass = takeHubPass();
    if (pass) {
        const used = await api("auth/hub", {
            method: "POST",
            body: { pass: pass },
        });
        if (used.ok) {
            setUser(used.body.user);
            launchApp();
            return;
        }
    }

    const response = await api("me");
    if (response.ok) {
        setUser(response.body.user);
        launchApp();
        return;
    }
    if (!pass && location.hash.length > 1) {
        location.replace(hubOpenUrl());
        return;
    }
    showSignIn();
    if (pass) {
        document.querySelector(".form-errors").innerHTML =
            errorList([
                "That hub link expired or was already "
                    + "used. Go back to the hub and click "
                    + "the site again.",
            ]);
    }
}

function launchApp() {
    document.body.classList.remove("signed-out");
    buildNav();
    mountUserMenu();
    routeFromHash();
    loadAll();
}

function mountUserMenu() {
    const tools = document.getElementById(
        "header-tools",
    );
    const name = escapeHtml(state.user.name);

    tools.innerHTML = `
        <div class="user-menu">
            <a class="btn-quiet btn-small hub-link"
                href="${SETTINGS.hubUrl}">Hub</a>
            <span class="user-name">${name}</span>
            <button class="btn-quiet btn-small"
                id="sign-out">Sign Out</button>
        </div>
    `;

    document.getElementById("sign-out")
        .addEventListener("click", signOut);
}

function showSignIn() {
    document.body.classList.add("signed-out");

    document.getElementById("page").innerHTML = `
        <div class="sign-in">
            <section class="panel sign-in-panel">
                <div class="panel-body">
                    <span class="sign-in-icon">
                        ${icon("cash")}
                    </span>
                    <h1 class="page-title">
                        ${escapeHtml(SETTINGS.appName)}
                    </h1>
                    <p class="page-note">
                        Sign in once on the YWR Hub, then
                        open this site from there.
                    </p>
                    <div class="form-errors"></div>
                    <a class="btn sign-in-btn hub-link"
                        href="${hubOpenUrl()}">
                        Sign in through the YWR Hub
                    </a>
                </div>
            </section>
        </div>
    `;
}

async function signOut() {
    await api("auth/logout", { method: "POST" });
    location.hash = "";
    location.reload();
}

on("auth:expired", () => location.reload());