const toastElement = document.getElementById("toast");
let toastTimer = null;

function showToast(kind, text, hideAfter = 3000) {
    clearTimeout(toastTimer);
    toastElement.className = "toast show " + kind;
    toastElement.textContent = text;

    if (hideAfter) {
        toastTimer = setTimeout(() => {
            toastElement.classList.remove("show");
        }, hideAfter);
    }
}