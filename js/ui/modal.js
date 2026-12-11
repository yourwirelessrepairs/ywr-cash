const modalRoot = document.getElementById("modal");
let modalOnClose = null;

function openModal({ title, body, footer, wide }) {
    const size = wide ? " wide" : "";
    const foot = footer
        ? `<footer class="modal-foot">${footer}</footer>`
        : "";

    modalRoot.innerHTML = `
        <div class="modal-backdrop" data-close></div>
        <section class="modal-box${size}"
            role="dialog" aria-modal="true"
            aria-label="${escapeHtml(title)}">
            <header class="modal-head">
                <h2 class="panel-title">
                    ${escapeHtml(title)}
                </h2>
                <button class="icon-btn" data-close
                    aria-label="Close">
                    ${icon("close")}
                </button>
            </header>
            <div class="modal-body">${body}</div>
            ${foot}
        </section>
    `;

    modalRoot.hidden = false;
    document.body.classList.add("modal-open");

    modalRoot.querySelectorAll("[data-close]")
        .forEach((element) => {
            element.addEventListener("click", closeModal);
        });

    return modalRoot.querySelector(".modal-box");
}

function onModalClose(handler) {
    modalOnClose = handler;
}

function closeModal() {
    modalRoot.hidden = true;
    modalRoot.innerHTML = "";
    document.body.classList.remove("modal-open");

    const done = modalOnClose;
    modalOnClose = null;
    if (done) done();
}

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modalRoot.hidden) {
        closeModal();
    }
});

function askText({ title, label, value, confirm }) {
    return new Promise((resolve) => {
        let answer = null;

        const box = openModal({
            title: title,
            body: `
                <form id="text-form" class="form">
                    <label class="field">
                        <span>${escapeHtml(label)}</span>
                        <input type="text" name="text"
                            maxlength="60" required
                            value="${escapeHtml(value || "")}">
                    </label>
                </form>
            `,
            footer: `
                <button class="btn-quiet" data-close>
                    Cancel
                </button>
                <button class="btn" type="submit"
                    form="text-form">
                    ${escapeHtml(confirm || "Save")}
                </button>
            `,
        });

        onModalClose(() => resolve(answer));

        box.querySelector("#text-form")
            .addEventListener("submit", (event) => {
                event.preventDefault();
                const text = event.target.elements
                    .text.value.trim();
                if (!text) return;
                answer = text;
                closeModal();
            });
    });
}

function askConfirm({ title, text, confirm }) {
    return new Promise((resolve) => {
        let answer = false;

        const box = openModal({
            title: title,
            body: `<p class="page-note">
                ${escapeHtml(text)}
            </p>`,
            footer: `
                <button class="btn-quiet" data-close>
                    Cancel
                </button>
                <button class="btn btn-danger"
                    type="button" data-yes>
                    ${escapeHtml(confirm || "Confirm")}
                </button>
            `,
        });

        onModalClose(() => resolve(answer));

        box.querySelector("[data-yes]")
            .addEventListener("click", () => {
                answer = true;
                closeModal();
            });
    });
}


function askLong({ title, label, value, confirm }) {
    const text = escapeHtml(value || "");
    return new Promise((resolve) => {
        let answer = null;

        const box = openModal({
            title: title,
            body: `
                <form id="long-form" class="form">
                    <label class="field">
                        <span>${escapeHtml(label)}</span>
                        <textarea name="text" rows="5"
                            maxlength="4000"
                        >${text}</textarea>
                    </label>
                </form>
            `,
            footer: `
                <button class="btn-quiet" data-close>
                    Cancel
                </button>
                <button class="btn" type="submit"
                    form="long-form">
                    ${escapeHtml(confirm || "Save")}
                </button>
            `,
        });

        onModalClose(() => resolve(answer));

        box.querySelector("#long-form")
            .addEventListener("submit", (event) => {
                event.preventDefault();
                answer = event.target.elements
                    .text.value.trim();
                closeModal();
            });
    });
}