import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiGrid } from "react-icons/fi";
import { MODULES } from "../../config/modules";
import { cx } from "../utils/format";

// The 3x3 "apps" button in the top bar: jump to any ERP module.
export default function ModuleSwitcher({ base, activeId }) {
  const [open, setOpen] = useState(false); const box = useRef(null); const nav = useNavigate();
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="ERP modules" aria-expanded={open} className="rounded-lg p-2 text-ink-600 hover:bg-ink-100"><FiGrid size={20} /></button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-ink-100 bg-white p-3 shadow-card" role="dialog" aria-label="ERP modules">
          <p className="mb-2 text-xs font-semibold text-ink-500">ERP modules</p>
          <div className="grid grid-cols-3 gap-2">
            {MODULES.map((m) => { const Icon = m.icon; return (
              <button key={m.id} type="button" title={m.name} onClick={() => { setOpen(false); nav(`${base}/${m.home}`); }}
                className={cx("flex flex-col items-center gap-1 rounded-lg border px-2 py-3 text-center text-[11px] font-semibold hover:border-brand-300", m.id === activeId ? "border-brand-500 bg-brand-50 text-brand-800" : "border-ink-100 text-ink-700")}>
                <Icon size={20} />{m.code}</button>); })}
          </div>
          <button type="button" onClick={() => { setOpen(false); nav(`${base}/modules`); }} className="mt-3 w-full rounded-lg bg-brand-50 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100">Open module launcher</button>
        </div>)}
    </div>
  );
}
