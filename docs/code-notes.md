# YWR Cash Recon: code notes

## Dec 11: first build (written by Claude)

### Where it came from

The skeleton is copied from ywr-inventory: hub sign-in
(`functions/api/auth/hub.js`, `_hub.js`), sessions
(`_lib.js`, cookie `ywr_cash_session`), the router, modal,
toast and table helpers. The accent is red (`--accent` in
`css/theme.css`). Styles only this site uses are in
`css/cash.css`.

### Who sees what

- **Hub access decides who can open the site.** A hub
  "manager" becomes **team** here, "staff" stays **staff**.
- **Team and you** see every store and get the Admin tab.
- **Staff** only see stores ticked for them in Admin, Store
  access. `myStores` in `_stores.js` is the one place that
  decides this. Every data endpoint (`drawer.js`, `txns.js`,
  `slips`, `files`) checks it on the server, so changing the
  web address won't show another store.
- `_middleware.js` answers 403 to staff for anything outside
  `STAFF_OK` (Admin, imports, people, reviewing slips).
- A staff member with no stores sees "Ask a manager to give
  you access" instead of data.

### Importing the Excel file (`js/pages/import.js`)

- The browser reads the .xlsx with SheetJS, loaded from
  cdnjs only when you open the import (`SETTINGS.sheetLib`).
  The server never sees the file, only the rows as JSON.
- Each tab is one store. `readDays` finds the `Store:` row
  for the dates, then reads rows by their label
  (`SHEET_LABELS` in `config.js`). The count / net / "Ties"
  rows in the file are formulas, so they are skipped and
  worked out from the transactions instead.
- `readTxns` finds the header row that starts `Date`, `Day`
  and reads until `Total`. Columns are found by header name
  (`SHEET_COLUMNS`), so their order can change.
- Dates are Excel day numbers, turned into `YYYY-MM-DD`
  with UTC math so they never shift a day.
- Money is stored in cents everywhere.
- Before importing you see each store's days, transaction
  count, days off and whether every day ties to sales.
- `POST /api/imports` (`functions/api/imports/index.js`):
  stores are matched by tab name and created if new. Drawer
  days are upserted by store + day. Transactions for that
  store between the file's first and last day are deleted and
  re-added, so re-importing a range never doubles anything.
  Days outside the file are left alone.

### Cash Drawer Recon (`js/pages/drawer.js`)

- Same layout as the Excel top table: rows are
  `DRAWER_ROWS` in `config.js`, columns are days, plus a
  Total column for the rows that add up.
- The store column header stays put when you scroll
  sideways (`.row-label` is sticky).
- Difference under $1 is yellow, $1 or more is red
  (`SMALL_DIFF` = 100 cents).
- The three check rows come from the server (`txnCount`,
  `txnNet` in `drawer.js`); "Ties" is Yes when the net of
  the transactions equals Cash Sales + Cash Refunds.
- Clicking a day header opens Cash Sales filtered to it.

### Cash Sales (`js/pages/sales.js`)

- The transaction detail for the store and month. Filter by
  day or search order, WO, invoice, type or amount. The
  footer totals whatever is showing.

### Deposit Slips (`js/pages/slips.js`)

- Anyone can upload for their stores: store, up to 5 photos
  or PDFs (10 MB each), optional note. Files go to the R2
  bucket `ywr-cash-slips` (binding `SLIPS`).
- On upload the hub emails managers and you
  (`cash_slip_new`).
- Review (team): enter deposit date, time and amount, tick
  "Submitted to back office", then Approve. The employee is
  emailed (`cash_slip_reviewed`). Saving an approved slip
  again doesn't email.
- The deposit date and time are saved exactly as typed
  (`2026-12-10T15:42`), no time zone change.
- Back office can also be ticked straight from the Approved
  list.
- Send back asks for a reason the employee sees, and emails
  them.
- Only you can delete a slip; it removes the photos too.
- Photos open through `/api/files/<id>`, which checks the
  viewer can see that store.

### Admin (`js/pages/admin.js`)

- **Store access:** one card per employee with a tick box
  per store. Each tick saves right away
  (`PATCH /api/people/<id>`). Employees appear after they
  first open the site from the hub, or add them by email
  first to set their stores early. Remove takes away their
  stores and signs them out; the hub still controls
  whether they can open the site.
- **Import data:** see above, plus a list of past imports.
- **Stores:** hide a store you no longer use. Names come
  from the file's tab names, so they can't be renamed here
  (a renamed store wouldn't match the next import).

### Hub changes

- `_notify.js`: `cash_slip_new` (managers) and
  `cash_slip_reviewed` (the uploader), site `cash-deposits`.
- New site icon `cash` in `SITE_ICONS` (`js/config.js` and
  `functions/api/_sites.js`) and `js/ui/icons.js`.

## Dec 11: deposit days and Overview (written by Claude)

### Days a deposit covers

- The upload form now asks which days the deposit is for
  (`daysFieldHtml` in `slips.js`). It shows the last 14 days
  (`PICK_DAYS` in `config.js`) as tap-to-pick tiles with each
  day's cash from the drawer. "Add an older day" adds any
  earlier date.
- Days already on another pending or approved slip for that
  store say "Already on a slip" and are faded, but can still
  be picked.
- Under the tiles: how many days are picked, their cash sales
  and how much was taken out of the drawer for deposit.
- The days come from `GET /api/recent-days` (last 60 days of
  `drawer_days` for one store).
- Saved in the new `slip_days` table
  (`migrations/0002_slip_days.sql`). The server refuses a slip
  with no days and ignores dates more than a day ahead.
- Lists show a **Covers** column ("12/9–12/10"; runs of days
  are joined). The email to managers lists them too.
- The review window shows those days' cash sales and "taken
  out for deposit" (the Deposit After Count rows), plus a
  "Use $X from the drawer" link that fills in the amount.

### Overview tab (`js/pages/overview.js`)

- First tab for everyone. One row per store you can see, for
  the picked month: cash sales count, cash sales $ (after
  refunds, from the drawer), deposited, a progress bar,
  still to deposit and slips waiting.
- **Deposited** only counts **approved** slips, using the
  amount you enter when approving. A slip belongs to the
  month of the last day it covers.
- **Still to deposit** = cash sales $ minus deposited.
- Clicking a store opens its Cash Drawer Recon for that month;
  clicking "1 slip" opens the pending slips.
- `GET /api/overview?month=YYYY-MM` builds it from
  `drawer_days`, `cash_txns` and `slips` + `slip_days`.
- It reloads after a slip is uploaded, approved, sent back or
  deleted (`refreshSlips` in `state.js`) and after an import.

### Helper change

- `_slips.js`: file, day and drawer lookups for a list of
  slips run in groups of 90 ids (`inChunks`), because D1
  allows at most 100 values per query.

## Dec 11: slips without days, editing days (written by Claude)

- Slips uploaded before the "days covered" change have no
  rows in `slip_days`. The Overview now counts any slip with
  no days by its deposit date (or upload date if it has none
  yet): `COALESCE(MAX(d.day), deposit_at, created_at)` in
  `overview.js`, with a `LEFT JOIN` so they aren't dropped.
- The review window has the same day tiles as the upload
  form (`reviewDaysHtml` / `wireReviewDays` in `slips.js`),
  so you can add or fix the days on any slip. Approve / Save
  sends `days`, and the server replaces that slip's rows in
  `slip_days` (`approve` in `slips/[id].js`). A slip can't be
  approved with no days.
- The deposit date box in the review form is now named
  `depositDay`, so it doesn't clash with the day tiles
  (`name="day"`).
- "Use the drawer's ... total" adds up "taken out for
  deposit" for the days ticked right now. If that's $0 it
  leaves the amount alone and says so.
