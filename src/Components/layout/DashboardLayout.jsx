import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import BottomNav from "./BottomNav";
import { BOTTOM } from "../constants/navigation";
import { BRAND } from "../../config/brand";
import { useActiveModule } from "../hooks/useActiveModule";
import { useReminders } from "../hooks/useReminders";

// One layout for every role. For the IT Head it is an ERP: the menu follows the open module (config/modules.js).
export default function DashboardLayout({ nav, base, bottom }) {
  const [open, setOpen] = useState(false);
  const erp = base === "/app/it-head";
  const { module } = useActiveModule(base);
  useReminders();
  return (
    <div className="flex h-screen overflow-hidden bg-cream-50 print:block print:h-auto">
      <Sidebar nav={erp ? module.nav : nav} base={base} open={open} onClose={() => setOpen(false)} moduleInfo={erp ? { name: module.short, code: module.code, icon: module.icon } : null} />
      <div className="flex min-w-0 flex-1 flex-col print:block">
        <Topbar onMenu={() => setOpen(true)} erpBase={erp ? base : null} activeModule={module.id} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 pb-24 sm:px-6 sm:py-6 md:pb-6">
          <div className="mx-auto w-full max-w-6xl"><Outlet /></div>
          <footer className="mx-auto mt-10 max-w-6xl border-t border-ink-100 pt-4 text-center text-xs text-ink-400">{BRAND.name}</footer>
        </main>
      </div>
      <BottomNav items={BOTTOM[bottom]} base={base} onMenu={() => setOpen(true)} />
    </div>
  );
}
