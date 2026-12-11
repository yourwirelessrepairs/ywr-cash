import { currentUser, fail, isTeam } from "./_lib.js";

const OPEN = [
    "/api/auth/logout",
    "/api/auth/hub",
    "/api/auth/hub-signout",
];

const STAFF_OK = [
    /^\/api\/me$/,
    /^\/api\/auth\//,
    /^\/api\/overview$/,
    /^\/api\/recent-days$/,
    /^\/api\/drawer$/,
    /^\/api\/txns$/,
    /^\/api\/slips$/,
    /^\/api\/files\/[\w-]+$/,
];

function staffAllowed(request, path) {
    if (request.method === "GET"
        && path === "/api/stores") {
        return true;
    }
    return STAFF_OK.some((rule) => rule.test(path));
}

export async function onRequest(context) {
    try {
        const { env, request } = context;
        const user = await currentUser(env, request);
        context.data.user = user;

        const path = new URL(request.url).pathname;
        if (!user && !OPEN.includes(path)) {
            return fail(401, "Signed out");
        }
        if (user && !isTeam(user)
            && !staffAllowed(request, path)) {
            return fail(403, "That's for managers only.");
        }
        return await context.next();
    } catch (error) {
        console.error(error);
        return fail(500, "Something went wrong on "
            + "the server. Try again.");
    }
}
