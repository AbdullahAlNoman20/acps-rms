// FILE: src/Components/utils/notify.js  [NEW]
import { api } from "../services/api";
import { makeId } from "./ids";

// Only internal app links are allowed in a notification (blocks javascript: / external URLs).
const SAFE_LINK = /^\/app\/[a-z-]+(\/[A-Za-z0-9_\-./?=&%|]*)?$/;
export const safeLink = (l) => (typeof l === "string" && SAFE_LINK.test(l) ? l : "");

// list: [{ userId, title, body, link, kind, ref }]
// With `ref`, the id is stable (kind|ref|userId) so a repeat replaces the old one instead of duplicating.
// Returns how many notifications were saved. One storage write for the whole list.
export async function pushNotifications(list) {
  const at = new Date().toISOString();
  const recs = (Array.isArray(list) ? list : [])
    .filter((n) => n && n.userId && n.title)
    .map((n) => ({
      id: n.ref ? `${n.kind || "info"}|${n.ref}|${n.userId}` : `${makeId("NT")}-${n.userId}`,
      userId: n.userId,
      kind: n.kind || "info",
      title: String(n.title).slice(0, 120),
      body: String(n.body || "").slice(0, 500),
      link: safeLink(n.link),
      read: false,
      at,
    }));
  if (!recs.length) return 0;
  await api.upsertMany("notifications", recs, `${recs.length} notification(s)`);
  return recs.length;
}