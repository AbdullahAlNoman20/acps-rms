import { Link, Navigate, useParams } from "react-router-dom";
import { MODULE_BY_ID } from "../../config/modules";
import { ENTITIES } from "../../Components/constants/entitySchemas";
import { useBasePath } from "../../Components/hooks/useBasePath";
import { useCollections } from "../../Components/hooks/useCollection";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Loader from "../../Components/Shared/Loader";

// Home page of every ERP module: counts of its lists and a tile for each page of the module.
export default function ModuleDashboardPage() {
  const { moduleId } = useParams(); const base = useBasePath(); const m = MODULE_BY_ID[moduleId];
  const items = m ? m.nav.flatMap((s) => s.items).filter((i) => !i.to.startsWith("m/")) : [];
  const colOf = (i) => (i.to.startsWith("data/") ? ENTITIES[i.to.slice(5)]?.collection : null);
  const { data, loading } = useCollections(m ? [...new Set(items.map(colOf).filter(Boolean))] : []);
  if (!m) return <Navigate to={`${base}/modules`} replace />;
  if (loading) return <Loader />;
  const Icon = m.icon;
  return (
    <>
      <PageHeader back={false} title={m.name} subtitle={m.about} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.filter((i) => colOf(i)).slice(0, 8).map((i) => (
          <Link key={i.to} to={`${base}/${i.to}`} className="rounded-xl border border-ink-100 bg-white p-4 shadow-card transition hover:border-brand-300">
            <p className="text-2xl font-bold text-ink-900">{(data[colOf(i)] || []).length}</p><p className="truncate text-sm text-ink-600">{i.label}</p>
          </Link>))}
      </div>
      {m.nav.filter((s) => s.group).map((s) => (
        <Card key={s.group} className="mb-4" title={s.group}>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {s.items.map((i) => { const I = i.icon || Icon; return (
              <Link key={i.to} to={`${base}/${i.to}`} className="flex items-center gap-3 rounded-lg border border-ink-100 px-3 py-3 text-sm font-semibold text-ink-800 hover:border-brand-300 hover:bg-brand-50/50"><I size={18} className="shrink-0 text-brand-700" /><span className="truncate">{i.label}</span></Link>); })}
          </div>
        </Card>))}
    </>
  );
}
