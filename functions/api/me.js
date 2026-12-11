import { json } from "./_lib.js";

export function onRequestGet({ data }) {
    return json({ user: data.user });
}