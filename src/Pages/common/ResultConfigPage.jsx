import { useState } from "react";
import { Link } from "react-router-dom";
import { FiCopy, FiEdit3, FiKey, FiPlay, FiSettings } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useBasePath } from "../../Components/hooks/useBasePath";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { fmtDate } from "../../Components/utils/format";
import { EXAM_STATUS_LABEL } from "../../Components/constants/examStatus";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import StatusBadge from "../../Components/Shared/StatusBadge";
import ClassBar, { CLASS_DEFAULT } from "../../Components/Shared/ClassBar";
import Loader from "../../Components/Shared/Loader";
import EmptyState from "../../Components/Shared/EmptyState";

// Result Configuration: every exam of every class in one list, with shortcuts (Config, Permission, Process, Edit, Copy).
export default function ResultConfigPage() {
  const { data, loading } = useCollections(["exams", "examConfigs", "programs"]);
  const base = useBasePath(); const toast = useToast(); const [f, setF] = useState(CLASS_DEFAULT); const [q, setQ] = useState("");
  if (loading) return <Loader />;
  const rows = data.exams.filter((e) => e.status !== "board" && (!q || e.id === q)).flatMap((e) => e.programs.map((p) => ({ e, p }))).filter((r) => !f.program || r.p === f.program);
  const has = (e, p) => data.examConfigs.some((c) => c.id === `${e.id}|${p}`);
  async function copy(e, p) {
    const src = data.examConfigs.find((c) => c.id === `${e.id}|${p}`);
    if (!src) { toast.push("This class has no saved configuration yet. Open Config and save first.", "error"); return; }
    const to = window.prompt(`Copy the look of Class ${p} to which class? (type the class name, or ALL for every class of ${e.name})`); if (!to) return;
    const targets = to.trim().toUpperCase() === "ALL" ? e.programs.filter((x) => x !== p) : e.programs.filter((x) => x === to.trim());
    if (!targets.length) { toast.push("That class is not in this exam.", "error"); return; }
    await api.upsertMany("examConfigs", targets.map((t) => ({ ...src, id: `${e.id}|${t}` })), `Config copied ${p} -> ${targets.join(",")}`); toast.push(`Copied to ${targets.length} class${targets.length > 1 ? "es" : ""}.`);
  }
  const ic = "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 text-ink-700 hover:border-brand-300 hover:bg-brand-50";
  return (
    <>
      <PageHeader title="Result Configuration" subtitle="Every exam of every class. Open Config to set grades, look of the report card, marks rules and dates." note="Icons: gear = Config (grades, report look, rules), key = Marks input permission, play = Process result (exam page), pencil = Edit the exam, copy = copy the report look to other classes." />
      <Card className="mb-4"><ClassBar value={f} onChange={setF} fields={["program"]}>
        <div><label className="mb-1 block text-xs font-semibold text-ink-600">Exam</label><select className="w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm" value={q} onChange={(e) => setQ(e.target.value)}><option value="">All exams</option>{data.exams.filter((e) => e.status !== "board").map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
      </ClassBar></Card>
      {rows.length === 0 ? <EmptyState title="No exam matches" /> : (
        <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm">
          <thead className="bg-ink-50 text-xs"><tr>{["SL", "Exam", "Class", "Status", "Entry start", "Entry end", "Publish date", "Look saved", "Action"].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
          <tbody>{rows.map(({ e, p }, i) => (
            <tr key={`${e.id}${p}`} className="border-t border-ink-100">
              <td className="px-3 py-2">{i + 1}</td><td className="px-3 py-2 font-semibold text-ink-900">{e.name}</td><td className="px-3 py-2">{p}</td><td className="px-3 py-2"><StatusBadge status={e.status} label={EXAM_STATUS_LABEL[e.status]} /></td>
              <td className="px-3 py-2">{fmtDate(e.entryStart)}</td><td className="px-3 py-2">{fmtDate(e.entryEnd)}</td><td className="px-3 py-2">{e.process?.publishAt ? fmtDate(e.process.publishAt) : "-"}</td><td className="px-3 py-2">{has(e, p) ? "Yes" : "-"}</td>
              <td className="px-3 py-2"><div className="flex gap-1.5">
                <Link className={ic} title="Config" aria-label="Config" to={`${base}/result-config/${e.id}/${p}`}><FiSettings size={15} /></Link>
                <Link className={ic} title="Marks input permission" aria-label="Permission" to={`${base}/entry-permission`}><FiKey size={15} /></Link>
                <Link className={ic} title="Process result" aria-label="Process" to={`${base}/exams/${e.id}`}><FiPlay size={15} /></Link>
                <Link className={ic} title="Edit exam" aria-label="Edit" to={`${base}/data/exams`}><FiEdit3 size={15} /></Link>
                <button type="button" className={ic} title="Copy look to other classes" aria-label="Copy" onClick={() => copy(e, p)}><FiCopy size={15} /></button></div></td></tr>))}</tbody></table></div>)}
    </>
  );
}
