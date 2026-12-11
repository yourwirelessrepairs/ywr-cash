CREATE TABLE slip_days (
    slip_id TEXT NOT NULL REFERENCES slips (id),
    day TEXT NOT NULL,
    PRIMARY KEY (slip_id, day)
);

CREATE INDEX slip_days_day ON slip_days (day);
