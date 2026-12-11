CREATE TABLE stores (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    number TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE TABLE staff (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    role TEXT NOT NULL DEFAULT 'staff'
        CHECK (role IN ('staff', 'team')),
    created_at TEXT NOT NULL,
    last_seen TEXT
);

CREATE TABLE staff_stores (
    email TEXT NOT NULL COLLATE NOCASE,
    store_id TEXT NOT NULL REFERENCES stores (id),
    PRIMARY KEY (email, store_id)
);

CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL COLLATE NOCASE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
);

CREATE INDEX sessions_email ON sessions (email);

CREATE TABLE sign_ins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    ok INTEGER NOT NULL,
    ip TEXT,
    at TEXT NOT NULL
);

CREATE INDEX sign_ins_at ON sign_ins (at);

CREATE TABLE hub_passes (
    nonce TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    used_at TEXT NOT NULL
);

CREATE INDEX hub_passes_used ON hub_passes (used_at);

CREATE TABLE imports (
    id TEXT PRIMARY KEY,
    file_name TEXT NOT NULL,
    first_day TEXT NOT NULL,
    last_day TEXT NOT NULL,
    stores INTEGER NOT NULL,
    days INTEGER NOT NULL,
    txns INTEGER NOT NULL,
    by_name TEXT NOT NULL,
    by_email TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE drawer_days (
    store_id TEXT NOT NULL REFERENCES stores (id),
    day TEXT NOT NULL,
    opening INTEGER NOT NULL DEFAULT 0,
    sales INTEGER NOT NULL DEFAULT 0,
    refunds INTEGER NOT NULL DEFAULT 0,
    intraday INTEGER NOT NULL DEFAULT 0,
    expected INTEGER NOT NULL DEFAULT 0,
    counted INTEGER NOT NULL DEFAULT 0,
    difference INTEGER NOT NULL DEFAULT 0,
    deposit INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT '',
    import_id TEXT NOT NULL,
    PRIMARY KEY (store_id, day)
);

CREATE TABLE cash_txns (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL REFERENCES stores (id),
    day TEXT NOT NULL,
    sales_order TEXT NOT NULL DEFAULT '',
    workorder TEXT NOT NULL DEFAULT '',
    invoice TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    amount INTEGER NOT NULL DEFAULT 0,
    line INTEGER NOT NULL DEFAULT 0,
    import_id TEXT NOT NULL
);

CREATE INDEX cash_txns_store_day
    ON cash_txns (store_id, day);

CREATE TABLE slips (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL REFERENCES stores (id),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved',
            'declined')),
    note TEXT NOT NULL DEFAULT '',
    by_name TEXT NOT NULL,
    by_email TEXT NOT NULL COLLATE NOCASE,
    created_at TEXT NOT NULL,
    deposit_at TEXT,
    amount INTEGER,
    back_office INTEGER NOT NULL DEFAULT 0,
    back_office_at TEXT,
    reason TEXT NOT NULL DEFAULT '',
    reviewed_name TEXT,
    reviewed_email TEXT,
    reviewed_at TEXT
);

CREATE INDEX slips_store ON slips (store_id, created_at);
CREATE INDEX slips_status ON slips (status);

CREATE TABLE slip_files (
    id TEXT PRIMARY KEY,
    slip_id TEXT NOT NULL REFERENCES slips (id),
    r2_key TEXT NOT NULL,
    name TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX slip_files_slip ON slip_files (slip_id);
