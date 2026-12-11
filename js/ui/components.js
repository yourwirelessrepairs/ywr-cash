function errorList(errors) {
    if (!errors.length) return "";
    const items = errors
        .map((text) => `<li>${escapeHtml(text)}</li>`)
        .join("");
    return `<ul class="error-list">${items}</ul>`;
}

async function withBusy(button, task) {
    if (button) button.disabled = true;
    try {
        return await task();
    } finally {
        if (button) button.disabled = false;
    }
}


function pageHeader(title, note) {
    const text = note
        ? `<p class="page-note">${escapeHtml(note)}</p>`
        : "";
    return `
        <header class="page-head">
            <h1 class="page-title">
                ${escapeHtml(title)}
            </h1>
            ${text}
        </header>
    `;
}

function activeSub(pageId, tabs) {
    const wanted = state.sub[pageId];
    const found = tabs.find((tab) => tab.id === wanted);
    return found ? found.id : tabs[0].id;
}

function subTabBar(pageId, tabs, active, counts = {}) {
    const buttons = tabs.map((tab) => {
        const count = counts[tab.id];
        const badge = count
            ? `<span class="count">${count}</span>`
            : "";
        const on = tab.id === active ? " active" : "";
        return `
            <button class="sub-tab${on}"
                data-page="${pageId}"
                data-sub="${tab.id}">
                ${escapeHtml(tab.title)}${badge}
            </button>
        `;
    }).join("");

    return `<nav class="sub-tabs">${buttons}</nav>`;
}

function wireSubTabs(view) {
    view.querySelectorAll(".sub-tab")
        .forEach((button) => {
            button.addEventListener("click", () => {
                go(button.dataset.page, button.dataset.sub);
            });
        });
}

function panel({ title, note, body, tools }) {
    const noteHtml = note
        ? `<p class="panel-note">${escapeHtml(note)}</p>`
        : "";
    const toolsHtml = tools
        ? `<div class="panel-tools">${tools}</div>`
        : "";

    return `
        <section class="panel">
            <header class="panel-head">
                <div>
                    <h2 class="panel-title">
                        ${escapeHtml(title)}
                    </h2>
                    ${noteHtml}
                </div>
                ${toolsHtml}
            </header>
            <div class="panel-body">${body}</div>
        </section>
    `;
}

function emptyState(text) {
    return `
        <div class="empty">
            ${icon("inbox")}
            <p>${escapeHtml(text)}</p>
        </div>
    `;
}

function listTable({ columns, rows, rowClass, empty }) {
    if (!rows.length) {
        return emptyState(empty || "Nothing here yet.");
    }

    const head = columns.map((column) => {
        return `<th class="${column.className || ""}">
            ${escapeHtml(column.label)}
        </th>`;
    }).join("");

    const body = rows.map((row) => {
        const cls = rowClass ? rowClass(row) : "";
        const cells = columns.map((column) => {
            return `<td class="${column.className || ""}">
                ${column.html(row)}
            </td>`;
        }).join("");
        return `<tr class="${cls}"
            data-id="${escapeHtml(row.id)}">
            ${cells}
        </tr>`;
    }).join("");

    return `
        <div class="table-scroll">
            <table class="list-table">
                <thead><tr>${head}</tr></thead>
                <tbody>${body}</tbody>
            </table>
        </div>
    `;
}

function showError(response, fallback) {
    showToast(
        "bad",
        response.body.error || fallback,
        5000,
    );
}


function optionsHtml(items, value, blank) {
    const first = blank
        ? `<option value="">${escapeHtml(blank)}</option>`
        : "";
    return first + items.map((item) => {
        const picked = item.id === value
            ? " selected"
            : "";
        const text = item.label || item.name;
        return `<option value="${escapeHtml(item.id)}"
            ${picked}>${escapeHtml(text)}</option>`;
    }).join("");
}

function activeItems(name) {
    return state.lists[name].filter((item) => {
        return item.active;
    });
}
