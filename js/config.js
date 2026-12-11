const SETTINGS = {
    allowedDomain: "ubreakifix.com",
    hubUrl: "https://ywr-hub.pages.dev",
    hubSiteId: "cash-deposits",
    appName: "YWR Cash Recon",
    maxFiles: 5,
    maxFileMb: 10,
    sheetLib: "https://cdnjs.cloudflare.com/ajax/libs"
        + "/xlsx/0.18.5/xlsx.full.min.js",
};

const PAGES = [
    { id: "overview", title: "Overview" },
    { id: "drawer", title: "Cash Drawer Recon" },
    { id: "sales", title: "Cash Sales" },
    { id: "slips", title: "Deposit Slips" },
    { id: "admin", title: "Admin", teamOnly: true },
];

const DRAWER_ROWS = [
    { key: "opening", label: "Opening Balance" },
    { key: "sales", label: "Cash Sales", total: true },
    { key: "refunds", label: "Cash Refunds", total: true },
    {
        key: "intraday",
        label: "Deposits Intraday",
        total: true,
    },
    { key: "expected", label: "Expected EOD" },
    { key: "counted", label: "Closing Count" },
    {
        key: "difference",
        label: "Difference",
        total: true,
        flag: true,
    },
    {
        key: "deposit",
        label: "Deposit After Count",
        total: true,
    },
];

const SHEET_LABELS = {
    "opening balance": "opening",
    "cash sales": "sales",
    "cash refunds": "refunds",
    "deposits intraday": "intraday",
    "expected eod": "expected",
    "closing count": "counted",
    "difference": "difference",
    "deposit after count": "deposit",
    "status": "status",
};

const SHEET_COLUMNS = {
    day: "date",
    number: "store #",
    salesOrder: "sales order",
    workorder: "workorder_id",
    invoice: "invoice #",
    type: "type",
    description: "description",
    amount: "amount",
};

const SMALL_DIFF = 100;

const SLIP_STATUS = {
    pending: { label: "Waiting on approval", tone: "warn" },
    approved: { label: "Approved", tone: "good" },
    declined: { label: "Sent back", tone: "bad" },
};

const PICK_DAYS = 14;

const SLIP_TABS = [
    { id: "pending", title: "Pending" },
    { id: "approved", title: "Approved" },
    { id: "declined", title: "Sent back" },
    { id: "all", title: "All" },
];

const ADMIN_SUB_TABS = [
    { id: "access", title: "Store access" },
    { id: "import", title: "Import data" },
    { id: "stores", title: "Stores" },
];

const FILE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/heic",
    "image/heif",
    "application/pdf",
];
