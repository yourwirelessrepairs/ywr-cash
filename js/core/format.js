function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function toDate(value) {
    if (!value) return null;
    const text = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        const [y, m, d] = text.split("-").map(Number);
        return new Date(y, m - 1, d);
    }
    const date = new Date(text);
    return isNaN(date) ? null : date;
}

function formatDateTime(value) {
    const date = toDate(value);
    if (!date) return "";
    return date.toLocaleString("en-US", {
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

function formatDay(value) {
    const date = toDate(value);
    if (!date) return "";
    return date.toLocaleDateString("en-US", {
        month: "numeric",
        day: "numeric",
        year: "numeric",
    });
}

function formatAge(value) {
    const date = toDate(value);
    if (!date) return "";
    const minutes = (Date.now() - date) / 60000;
    if (minutes < 60) {
        return Math.max(1, Math.round(minutes)) + "m";
    }
    if (minutes < 1440) {
        return Math.round(minutes / 60) + "h";
    }
    return Math.round(minutes / 1440) + "d";
}

function plural(count, word) {
    return count + " " + word + (count === 1 ? "" : "s");
}


function formatMoney(cents) {
    if (cents === null || cents === undefined) {
        return "";
    }
    return (cents / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
    });
}

function dueInfo(value) {
    const date = toDate(value);
    if (!date) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.round((date - today) / 86400000);

    let text = "Due " + formatDay(value);
    if (days === 0) text = "Due today";
    if (days === 1) text = "Due tomorrow";
    if (days < 0) text = "Overdue " + plural(-days, "day");

    return { text: text, late: days < 0, days: days };
}


function initials(name) {
    return String(name || "?")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");
}

function centsToText(cents) {
    if (cents === null || cents === undefined) {
        return "";
    }
    return (cents / 100).toFixed(2);
}