const ICONS = {};

function defineIcon(name, svg) {
    ICONS[name] = svg;
}

function icon(name) {
    const svg = ICONS[name] || "";
    return `<span class="icon">${svg}</span>`;
}

defineIcon("close", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18"/>
    </svg>
`);

defineIcon("mail", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.7"
        stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14"
            rx="2"/>
        <path d="M3 7l9 6 9-6"/>
    </svg>
`);

defineIcon("wrench", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4
            l1.6 1.6a1 1 0 0 0 1.4 0
            l3.8-3.8a6 6 0 0 1-7.9 7.9
            l-6.9 6.9a2.1 2.1 0 0 1-3-3
            l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>
    </svg>
`);


defineIcon("inbox", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M3 13l3-8h12l3 8v6H3z"/>
        <path d="M3 13h5l1 3h6l1-3h5"/>
    </svg>
`);

defineIcon("up", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M6 15l6-6 6 6"/>
    </svg>
`);

defineIcon("down", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M6 9l6 6 6-6"/>
    </svg>
`);


defineIcon("plus", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14"/>
    </svg>
`);

defineIcon("photo", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2"/>
        <circle cx="9" cy="10" r="1.6"/>
        <path d="M21 16l-5-5-8 8"/>
    </svg>
`);

defineIcon("chat", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M4 5h16v11H9l-5 4z"/>
    </svg>
`);

defineIcon("calendar", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2"/>
        <path d="M3 10h18M8 3v4M16 3v4"/>
    </svg>
`);

defineIcon("pin", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0
            c0 4.8-7 11-7 11z"/>
        <circle cx="12" cy="10" r="2.5"/>
    </svg>
`);


defineIcon("back", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M15 6l-6 6 6 6"/>
    </svg>
`);

defineIcon("next", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M9 6l6 6-6 6"/>
    </svg>
`);

defineIcon("flag", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M5 21V4h11l-2 4 2 4H5"/>
    </svg>
`);

defineIcon("edit", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M4 20h4L19 9l-4-4L4 16z"/>
    </svg>
`);


defineIcon("truck", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/>
        <circle cx="7" cy="18" r="2"/>
        <circle cx="17" cy="18" r="2"/>
    </svg>
`);

defineIcon("check", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M5 12l5 5 9-10"/>
    </svg>
`);

defineIcon("tag", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M3 12V4h8l10 10-8 8z"/>
        <circle cx="7.5" cy="8.5" r="1.5"/>
    </svg>
`);

defineIcon("box", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M21 8l-9-5-9 5v8l9 5 9-5z"/>
        <path d="M3 8l9 5 9-5M12 13v8"/>
    </svg>
`);

defineIcon("grid", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <rect x="4" y="4" width="6" height="6" rx="1"/>
        <rect x="14" y="4" width="6" height="6" rx="1"/>
        <rect x="4" y="14" width="6" height="6" rx="1"/>
        <rect x="14" y="14" width="6" height="6" rx="1"/>
    </svg>
`);

defineIcon("scan", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M3 7V4h3M18 4h3v3M3 17v3h3M18 20h3v-3"/>
        <path d="M7 8v8M10 8v8M13 8v8M17 8v8"/>
    </svg>
`);

defineIcon("printer", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M7 8V3h10v5M7 17H4V9h16v8h-3"/>
        <path d="M7 14h10v7H7z"/>
    </svg>
`);

defineIcon("trash", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6"
        stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>
    </svg>
`);

defineIcon("cash", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round" aria-hidden="true">
        <rect x="2.5" y="6" width="19" height="12"
            rx="2"/>
        <circle cx="12" cy="12" r="2.6"/>
        <path d="M6 9.5v5M18 9.5v5"/>
    </svg>
`);

defineIcon("upload", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/>
        <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0
            2-2v-3"/>
    </svg>
`);

defineIcon("file", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0
            2 2h10a2 2 0 0 0 2-2V8z"/>
        <path d="M14 3v5h5M9 13h6M9 17h4"/>
    </svg>
`);

defineIcon("alert", `
    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3.5l9.5 16.5h-19z"/>
        <path d="M12 10v4.5M12 17.5v.01"/>
    </svg>
`);
