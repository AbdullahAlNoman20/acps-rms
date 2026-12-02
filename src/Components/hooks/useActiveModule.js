import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { MODULES, MODULE_BY_ID } from "../../config/modules";

const KEY = "acps_rms:module";
const hit = (item, rel) => rel === item.to || rel.startsWith(`${item.to}/`) || rel.startsWith(`${item.to}?`);

// Which ERP module is open: decided by the page you are on; falls back to the last chosen module.
export function moduleForPath(rel, stored) {
  const m = rel.match(/^m\/([a-z]+)/); if (m && MODULE_BY_ID[m[1]]) return m[1];
  const owns = (id) => MODULE_BY_ID[id]?.nav.some((s) => s.items.some((it) => hit(it, rel)));
  if (stored && owns(stored)) return stored;
  return MODULES.find((x) => owns(x.id))?.id || stored || "rms";
}

export function useActiveModule(base) {
  const { pathname } = useLocation();
  const rel = pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1) : "";
  const [stored, setStored] = useState(() => { try { return localStorage.getItem(KEY) || "rms"; } catch { return "rms"; } });
  const id = moduleForPath(rel, MODULE_BY_ID[stored] ? stored : "rms");
  useEffect(() => { if (id !== stored) { setStored(id); try { localStorage.setItem(KEY, id); } catch { /* ignore */ } } }, [id, stored]);
  const choose = useCallback((next) => { setStored(next); try { localStorage.setItem(KEY, next); } catch { /* ignore */ } }, []);
  return { id, module: MODULE_BY_ID[id], choose };
}
