import { fail } from "./_lib.js";

export function onRequest() {
    return fail(404, "Not found");
}