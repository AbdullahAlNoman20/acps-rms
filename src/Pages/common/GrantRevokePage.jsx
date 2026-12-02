import { useMemo, useState } from "react";
import { FiLock, FiUnlock, FiTrash2 } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { useAuth } from "../../Components/hooks/useAuth";
import { api } from "../../Components/services/api";
import { pushNotifications } from "../../Components/utils/notify";
import { fmtDate, today } from "../../Components/utils/format";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";

// Grant / Revoke: give ONE teacher extra time (or take marks entry away) for chosen subjects and parts.
export default function GrantRevokePage() {
  const { data, loading } = useCollections(["exams", "entryWindows", "batches", "teachers", "courses", "markDistributions", "users"]);
  const toast = useToast(); const { user } = useAuth();
  const [examId, setExamId] = useState(""); const [teacherId, setTeacherId] = useState(""); const [picked, setPicked] = useState({});
  const [f, setF] = useState({ from: today(), to: "", comps: "*", reason: "" }); const [busy, setBusy] = useState(false);
  const exams = (data.exams || []).filter((e) => e.status !== "published" && e.status !== "board");
  const exam = exams.find((e) => e.id === examId) || exams.find((e) => e.status === "entry_open") || exams[0];
  const tid = teacherId || data.teachers?.[0]?.id || "";
  const batches = useMemo(() => (data.batches || []).filter((b) => b.teacherId === tid && b.courseCode !== "*" && exam?.programs.includes(b.program)), [data.batches, tid, exam]);
  if (loading) return <Loader />;
  const cn = (c) => data.courses.find((x) => x.code === c)?.name || c;
  const compKeys = [...new Map(batches.flatMap((b) => (data.markDistributions.find((x) => x.programs.includes(b.program))?.courses.find((c) => c.code === b.courseCode)?.components || []).map((c) => [c.key, c.label]))).entries()];
  const sel = batches.filter((b) => picked[b.id]);
  async function apply(kind) {
    if (!sel.length) { toast.push("Tick at least one subject.", "error"); return; }
    if (!f.from || !f.to || f.from > f.to) { toast.push("Choose a valid From and To date.", "error"); return; }
    if (!f.reason.trim()) { toast.push("Write a reason. It is saved in the change trail.", "error"); return; }
    setBusy(true);
    try {
      const recs = sel.map((b) => ({ id: `EW|${exam.id}|${b.program}|${b.version}|${b.section}|${b.courseCode}|${f.comps}|${tid}|${kind[0].toUpperCase()}`, examId: exam.id, program: b.program, version: b.version, group: "*", section: b.section, courseCode: b.courseCode, component: f.comps, teacherId: tid, kind, from: f.from, to: f.to, reason: f.reason.trim().slice(0, 200), by: user.name }));
      await api.upsertMany("entryWindows", recs, `${kind} ${exam.name} ${data.teachers.find((t) => t.id === tid)?.name}`);
      const u = data.users.find((x) => x.role === "teacher" && x.teacherId === tid);
      if (u) await pushNotifications([{ userId: u.id, kind: `ew_${kind}`, link: "/app/teacher/entry", title: kind === "grant" ? `Extra time: ${exam.name}` : `Marks entry stopped: ${exam.name}`, body: `${kind === "grant" ? "You can enter marks" : "You cannot enter marks"} for ${sel.length} subject(s) from ${fmtDate(f.from)} to ${fmtDate(f.to)}. ${f.reason.trim()}` }]);
      setPicked({}); toast.push(`${kind === "grant" ? "Granted" : "Revoked"} for ${sel.length} subject${sel.length > 1 ? "s" : ""}.`);
    } finally { setBusy(false); }
  }
  const active = (data.entryWindows || []).filter((w) => w.teacherId && w.examId === exam?.id && (w.kind === "grant" || w.kind === "revoke"));
  return (
    <>
      <PageHeader title="Grant / Revoke Permission" subtitle="Extra time or stop marks entry for one teacher" note="Grant lets the teacher enter marks even after the exam's entry period (until the result is published). Revoke stops entry between the dates, whatever else is set." />
      <Card className="mb-4"><div className="grid gap-3 sm:grid-cols-2">
        <div><label className={ui.label}>Exam</label><select className={ui.input} value={exam?.id || ""} onChange={(e) => setExamId(e.target.value)}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
        <div><label className={ui.label}>Teacher</label><select className={ui.input} value={tid} onChange={(e) => { setTeacherId(e.target.value); setPicked({}); }}>{data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
      </div></Card>
      {batches.length === 0 ? <NoteBox tone="info">This teacher has no subject in the classes of this exam.</NoteBox> : (
        <>
          <div className="mb-4 overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr><th className="w-10 px-3 py-2"><input type="checkbox" aria-label="Select all" checked={sel.length === batches.length} onChange={(e) => setPicked(Object.fromEntries(batches.map((b) => [b.id, e.target.checked])))} /></th><th className="px-3 py-2 text-left">Class</th><th className="px-3 py-2 text-left">Subject</th></tr></thead>
            <tbody>{batches.map((b) => <tr key={b.id} className="border-t border-ink-100"><td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${cn(b.courseCode)}`} checked={!!picked[b.id]} onChange={(e) => setPicked({ ...picked, [b.id]: e.target.checked })} /></td><td className="px-3 py-2">{b.program}-{b.section} ({b.version}{b.group !== "All" ? `, ${b.group}` : ""})</td><td className="px-3 py-2">{cn(b.courseCode)}</td></tr>)}</tbody></table></div>
          <Card className="mb-4"><div className="grid items-end gap-3 sm:grid-cols-5">
            <div><label className={ui.label}>Part</label><select className={ui.input} value={f.comps} onChange={(e) => setF({ ...f, comps: e.target.value })}><option value="*">All parts</option>{compKeys.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div><label className={ui.label}>From</label><input type="date" className={ui.input} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></div>
            <div><label className={ui.label}>To</label><input type="date" className={ui.input} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className={ui.label}>Reason (required)</label><input className={ui.input} maxLength={200} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></div>
          </div>
          <div className="mt-3 flex gap-2"><Button icon={FiUnlock} disabled={busy} onClick={() => apply("grant")}>Grant</Button><Button variant="danger" icon={FiLock} disabled={busy} onClick={() => apply("revoke")}>Revoke</Button></div></Card>
        </>)}
      <Card title={`Active grants and revokes (${active.length})`}>
        {active.length === 0 ? <p className="text-sm text-ink-500">None yet.</p> : (
          <ul className="divide-y divide-ink-100 text-sm">{active.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b className={w.kind === "grant" ? "text-emerald-700" : "text-crimson-600"}>{w.kind === "grant" ? "Grant" : "Revoke"}</b> - {data.teachers.find((t) => t.id === w.teacherId)?.name}, {w.program}-{w.section} {cn(w.courseCode)} ({w.component === "*" ? "all parts" : w.component}), {fmtDate(w.from)} to {fmtDate(w.to)}{w.reason ? ` - ${w.reason}` : ""}</span>
              <Button size="sm" variant="secondary" icon={FiTrash2} onClick={() => api.removeMany("entryWindows", [w.id], "Removed grant/revoke")}>Remove</Button></li>))}</ul>)}
      </Card>
    </>
  );
}
