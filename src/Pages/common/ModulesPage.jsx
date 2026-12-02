import { Link, useNavigate } from "react-router-dom";
import { FiLifeBuoy, FiMessageSquare, FiPlus } from "react-icons/fi";
import { MODULES } from "../../config/modules";
import { useBasePath } from "../../Components/hooks/useBasePath";
import { useActiveModule } from "../../Components/hooks/useActiveModule";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import { cx } from "../../Components/utils/format";

// ERP launcher: pick a module, the menu on the left changes to that module's menu.
export default function ModulesPage() {
  const base = useBasePath(); const go = useNavigate(); const { id, choose } = useActiveModule(base);
  return (
    <>
      <PageHeader back={false} title="ERP modules" subtitle="Choose a module. The left menu changes to show everything inside it." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => { const Icon = m.icon; return (
          <button key={m.id} type="button" onClick={() => { choose(m.id); go(`${base}/${m.home}`); }}
            className={cx("flex items-start gap-3 rounded-xl border bg-white p-4 text-left shadow-card transition hover:border-brand-300", m.id === id ? "border-brand-500 ring-2 ring-brand-100" : "border-ink-100")}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Icon size={22} /></span>
            <span className="min-w-0"><span className="block text-sm font-bold text-ink-900">{m.code}</span><span className="block text-xs font-semibold text-ink-700">{m.name}</span><span className="mt-1 block text-xs text-ink-500">{m.about}</span></span>
          </button>); })}
      </div>
      <Card className="mt-6" title="Support ticket management">
        <p className="mb-3 text-sm text-ink-600">Report a problem or ask for a change. Every ticket is tracked until it is closed.</p>
        <div className="flex flex-wrap gap-2">
          <Link to={`${base}/support`} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"><FiPlus /> Open a new support ticket</Link>
          <Link to={`${base}/support`} className="inline-flex items-center gap-2 rounded-lg border border-ink-200 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"><FiMessageSquare /> Complaint, advice and feedback</Link>
          <span className="inline-flex items-center gap-2 px-2 text-xs text-ink-500"><FiLifeBuoy /> Office hours: Sun-Thu, 9 am - 5 pm</span>
        </div>
      </Card>
    </>
  );
}
