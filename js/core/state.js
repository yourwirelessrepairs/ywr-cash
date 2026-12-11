const state = {
    user: null,
    stores: [],
    storeId: "",
    month: "",
    months: [],
    drawer: null,
    txns: null,
    salesDay: "",
    salesSearch: "",
    slips: null,
    overview: null,
    overviewMonth: "",
    overviewMonths: [],
    recentDays: {},
    slipStore: "",
    people: null,
    imports: null,
    loaded: false,
    view: null,
    sub: {},
};

function readPref(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
    } catch (error) {
        return fallback;
    }
}

function savePref(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        return;
    }
}

function setUser(user) {
    state.user = user;
    emit("user:changed", user);
}

function setView(viewId, subId) {
    state.view = viewId;
    state.sub[viewId] = subId || "";
    emit("view:changed", viewId);
}

function openStores() {
    return state.stores.filter((store) => store.active);
}

function currentStore() {
    return state.stores.find((store) => {
        return store.id === state.storeId;
    }) || null;
}

function settleStore() {
    const open = openStores();
    const wanted = state.storeId
        || readPref("ywr-cash-store", "");
    const found = open.find((store) => {
        return store.id === wanted;
    });
    const next = found || open[0];
    state.storeId = next ? next.id : "";
}

async function loadStores() {
    const response = await api("stores");
    if (response.ok) {
        state.stores = response.body.stores;
        settleStore();
        emit("stores:changed");
    }
    return response;
}

async function loadDrawer() {
    if (!state.storeId) return null;
    const month = state.month
        ? "&month=" + state.month
        : "";
    const response = await api(
        "drawer?store=" + state.storeId + month,
    );
    if (response.ok) {
        state.drawer = response.body.days;
        state.months = response.body.months;
        state.month = response.body.month;
    }
    return response;
}

async function loadTxns() {
    if (!state.storeId || !state.month) {
        state.txns = [];
        return null;
    }
    const response = await api(
        "txns?store=" + state.storeId
            + "&month=" + state.month,
    );
    if (response.ok) state.txns = response.body.txns;
    return response;
}

async function loadStoreData() {
    state.drawer = null;
    state.txns = null;
    emit("data:loaded");
    await loadDrawer();
    await loadTxns();
    emit("data:loaded");
}

async function pickStore(id) {
    state.storeId = id;
    state.month = "";
    state.salesDay = "";
    savePref("ywr-cash-store", id);
    await loadStoreData();
}

async function pickMonth(month) {
    state.month = month;
    state.salesDay = "";
    await loadStoreData();
}

async function loadSlips() {
    const response = await api("slips");
    if (response.ok) {
        state.slips = response.body.slips;
        emit("data:loaded");
    }
    return response;
}

async function loadOverview() {
    const month = state.overviewMonth
        ? "?month=" + state.overviewMonth
        : "";
    const response = await api("overview" + month);
    if (response.ok) {
        state.overview = response.body.stores;
        state.overviewMonths = response.body.months;
        state.overviewMonth = response.body.month;
        emit("data:loaded");
    }
    return response;
}

async function loadRecentDays(storeId) {
    if (!storeId) return null;
    const response = await api(
        "recent-days?store=" + storeId,
    );
    if (response.ok) {
        state.recentDays[storeId] = response.body.days;
        emit("data:loaded");
    }
    return response;
}

async function refreshSlips() {
    await Promise.all([loadSlips(), loadOverview()]);
}

async function loadPeople() {
    const response = await api("people");
    if (response.ok) {
        state.people = response.body.people;
        emit("data:loaded");
    }
    return response;
}

async function loadImports() {
    const response = await api("imports");
    if (response.ok) {
        state.imports = response.body.imports;
        emit("data:loaded");
    }
    return response;
}

async function loadAll() {
    await loadStores();
    state.loaded = true;
    const jobs = [
        loadStoreData(),
        loadSlips(),
        loadOverview(),
    ];
    if (isTeam()) jobs.push(loadPeople(), loadImports());
    await Promise.all(jobs);
}
