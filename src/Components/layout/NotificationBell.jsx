// FILE: src/Components/layout/NotificationBell.jsx  [NEW]
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiBell, FiCheck } from "react-icons/fi";
import { useCollection } from "../hooks/useCollection";
import { useAuth } from "../hooks/useAuth";
import { api } from "../services/api";
import { safeLink } from "../utils/notify";
import { cx, fmtDate } from "../utils/format";

export default function NotificationBell() {
  const { user } = useAuth();
  const nav = useNavigate();
  const { items } = useCollection("notifications");
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  const mine = useMemo(
    () => items.filter((n) => n.userId === user?.id).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 30),
    [items, user?.id],
  );
  const unread = mine.filter((n) => !n.read);

  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  if (!user) return null;

  async function openItem(n) {
    if (!n.read) await api.update("notifications", n.id, { read: true });
    setOpen(false);
    const l = safeLink(n.link);
    if (l) nav(l);
  }
  async function markAll() {
    if (!unread.length) return;
    await api.upsertMany("notifications", unread.map((n) => ({ id: n.id, read: true })), "Mark all read");
  }

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ""}`} aria-expanded={open}
        className="relative rounded-lg p-2 text-ink-600 hover:bg-ink-100">
        <FiBell size={20} />
        {unread.length > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-crimson-500 px-1 text-[10px] font-bold text-white">{unread.length > 9 ? "9+" : unread.length}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-xl border border-ink-100 bg-white shadow-card" role="dialog" aria-label="Notifications">
          <div className="flex items-center justify-between border-b border-ink-100 px-3 py-2.5">
            <p className="text-sm font-semibold text-ink-900">Notifications</p>
            <button type="button" onClick={markAll} disabled={!unread.length} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 disabled:opacity-40"><FiCheck size={14} /> Mark all read</button>
          </div>
          {mine.length === 0 ? <p className="px-3 py-6 text-center text-sm text-ink-500">No notifications yet.</p> : (
            <ul className="max-h-80 divide-y divide-ink-100 overflow-y-auto">
              {mine.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => openItem(n)} className={cx("block w-full px-3 py-3 text-left hover:bg-ink-50", !n.read && "bg-brand-50/60")}>
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-900">{n.title}</span>
                      {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-crimson-500" aria-hidden="true" />}
                    </span>
                    <span className="mt-0.5 block text-sm text-ink-600">{n.body}</span>
                    <span className="mt-1 block text-[11px] text-ink-400">{fmtDate(n.at)} {String(n.at).slice(11, 16)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}