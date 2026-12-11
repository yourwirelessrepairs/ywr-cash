const renderers = {};

function registerRenderer(ids, render) {
    [].concat(ids).forEach((id) => {
        renderers[id] = render;
    });
}

function isOwner() {
    return Boolean(state.user)
        && state.user.role === "owner";
}

function isTeam() {
    return Boolean(state.user)
        && ["owner", "team"].includes(state.user.role);
}

function canSee(page) {
    if (page.ownerOnly) return isOwner();
    if (page.teamOnly) return isTeam();
    return true;
}

function visiblePages() {
    return PAGES.filter(canSee);
}

function buildNav() {
    const nav = document.getElementById("main-nav");
    const main = document.getElementById("page");
    nav.innerHTML = "";
    main.innerHTML = "";

    visiblePages().forEach((page) => {
        const tab = document.createElement("button");
        tab.className = "nav-tab";
        tab.dataset.view = page.id;
        tab.textContent = page.title;
        tab.addEventListener("click", () => {
            go(page.id, "");
        });
        nav.append(tab);

        const section = document.createElement("section");
        section.className = "view";
        section.id = "view-" + page.id;
        main.append(section);
    });
}

function go(viewId, subId) {
    const sub = subId === undefined
        ? state.sub[viewId] || ""
        : subId;
    const hash = sub ? viewId + "/" + sub : viewId;
    if (location.hash === "#" + hash) {
        routeFromHash();
    } else {
        location.hash = hash;
    }
}

function routeFromHash() {
    const parts = location.hash
        .replace("#", "")
        .split("/");
    const pages = visiblePages();
    const page = pages.find((p) => p.id === parts[0])
        || pages[0];
    const sub = page.id === parts[0] ? parts[1] : "";
    showView(page.id, sub);
}

function showView(viewId, subId) {
    document.querySelectorAll(".nav-tab")
        .forEach((tab) => {
            tab.classList.toggle(
                "active",
                tab.dataset.view === viewId,
            );
        });

    document.querySelectorAll(".view")
        .forEach((section) => {
            section.classList.toggle(
                "active",
                section.id === "view-" + viewId,
            );
        });

    setView(viewId, subId);
    renderActivePage();
}

function renderActivePage() {
    const id = state.view;
    const view = document.getElementById("view-" + id);
    if (!view) return;

    const held = document.activeElement
        && document.activeElement.dataset.keep;
    const render = renderers[id];
    if (render) render(view, id);

    if (held) {
        const field = view.querySelector(
            `[data-keep="${held}"]`,
        );
        if (field) {
            field.focus();
            const end = field.value.length;
            field.setSelectionRange(end, end);
        }
    }
}

window.addEventListener("hashchange", () => {
    if (state.user) routeFromHash();
});

on("data:loaded", renderActivePage);
on("stores:changed", renderActivePage);

on("view:changed", (viewId) => {
    const tab = document.querySelector(
        `.nav-tab[data-view="${viewId}"]`,
    );
    if (tab) {
        tab.scrollIntoView({
            block: "nearest",
            inline: "nearest",
        });
    }
});
