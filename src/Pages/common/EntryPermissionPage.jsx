import { useEffect, useMemo, useState } from "react";
import { FiSave } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { sectionSubjectRows } from "../../Components/utils/classTeacher";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import ClassBar from "../../Components/Shared/ClassBar";
import { fmtDate } from "../../Components/utils/format";

const NAMES = ["examSchemes"];
// Marks Input Permission: for one exam + class + section, choose the dates in which each part (Objective, Subjective, ...) of each subject can be entered.
export function EntryPermissionPanel({ program: lockedProgram }) {
  const { data, loading } = useCollections(["exams", "entryWindows", "markDistributions", "students", "batches", "teachers", "courses", ...NAMES]);
  const toast = useToast();
  const [examId, setExamId] = useState(""); const [pick, setPick] = useState({ program: lockedProgram || "", version: "", section: "A" });
  const [cells, setCells] = useState({}); const [bulk, setBulk] = useState({ comp: "*", from: "", to: "" }); const [allSections, setAllSections] = useState(false); const [busy, setBusy] = useState(false);
  const exams = (data.exams || []).filter((e) => e.status !== "published" && e.status !== "board");
  const exam = exams.find((e) => e.id === examId) || exams.find((e) => e.status === "entry_open") || exams[0];
  const program = lockedProgram || pick.program || exam?.programs?.[0] || ""; const version = pick.version || "Bangla"; const section = pick.section || "A";
  const scope = (w) => w.examId === exam?.id && w.program === program && w.version === version && w.kind === "window" && !w.teacherId && w.component !== "*";
  const rows = useMemo(() => (loading ? [] : sectionSubjectRows(data, program, version, section)), [loading, data, program, version, section]);
  const compsOf = (code) => { const d = (data.markDistributions || []).find((x) => x.programs.includes(program)); return d?.courses.find((c) => c.code === code)?.components || []; };
  const compList = useMemo(() => { const m = new Map(); rows.forEach((r) => compsOf(r.code).forEach((c) => { if (!m.has(c.key)) m.set(c.key, c.label); })); return [...m]; }, [rows, data.markDistributions, program]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = useMemo(() => (data.entryWindows || []).filter((w) => scope(w) && (w.section === section || w.section === "*")), [data.entryWindows, exam?.id, program, version, section]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = {}; mine.forEach((w) => { c[`${w.courseCode}|${w.component}`] = { on: true, from: w.from, to: w.to }; }); setCells(c); }, [mine]);
  if (loading) return <Loader />;
  const tname = (code) => (data.batches || []).filter((b) => b.program === program && b.version === version && b.section === section && b.courseCode === code && b.isClassTeacher !== "Yes").map((b) => data.teachers.find((t) => t.id === b.teacherId)?.name).filter(Boolean).join(", ") || "-";
  const set = (k, patch) => setCells((c) => ({ ...c, [k]: { on: false, from: "", to: "", ...(c[k] || {}), ...patch } }));
  const applyBulk = () => {
    if (!bulk.from || !bulk.to || bulk.from > bulk.to) { toast.push("Choose a valid From and To date.", "error"); return; }
    setCells((c) => { const n = { ...c }; rows.forEach((r) => compsOf(r.code).forEach((cp) => { if (bulk.comp === "*" || bulk.comp === cp.key) n[`${r.code}|${cp.key}`] = { on: true, from: bulk.from, to: bulk.to }; })); return n; });
  };
  async function save() {
    for (const [k, v] of Object.entries(cells)) if (v.on && (!v.from || !v.to || v.from > v.to)) { toast.push(`Check the dates of ${k.replace("|", " / ")}: To must not be before From.`, "error"); return; }
    setBusy(true);
    try {
      const sec = allSections ? "*" : section;
      const want = Object.entries(cells).filter(([, v]) => v.on).map(([k, v]) => { const [courseCode, component] = k.split("|"); return { id: `EW|${exam.id}|${program}|${version}|${sec}|${courseCode}|${component}|W`, examId: exam.id, program, version, group: "*", section: sec, courseCode, component, teacherId: "", kind: "window", from: v.from, to: v.to, reason: "" }; });
      const keep = new Set(want.map((w) => w.id));
      const drop = (data.entryWindows || []).filter((w) => scope(w) && (w.section === section || (allSections && w.section === "*")) && !keep.has(w.id)).map((w) => w.id);
      if (drop.length) await api.removeMany("entryWindows", drop, `Permission cleared ${program}-${section}`);
      await api.upsertMany("entryWindows", want, `Marks input permission ${exam.name} ${program}-${section}`);
      toast.push(`Saved ${want.length} date window${want.length === 1 ? "" : "s"}.`);
    } finally { setBusy(false); }
  }
  return (
    <>
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <div><label className={ui.label}>Exam</label><select className={ui.input} value={exam?.id || ""} onChange={(e) => setExamId(e.target.value)}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
          {!lockedProgram && <div className="sm:col-span-3"><ClassBar value={pick} onChange={setPick} fields={["program", "version", "section"]} /></div>}
          {lockedProgram && <div className="sm:col-span-3"><ClassBar value={pick} onChange={setPick} fields={["version", "section"]} /></div>}
        </div>
        {exam && <p className="mt-2 text-xs text-ink-500">Exam marks-entry period: {fmtDate(exam.entryStart)} to {fmtDate(exam.entryEnd)}. A part without dates follows this period.</p>}
      </Card>
      {rows.length === 0 ? <NoteBox tone="info">This section has no students or no mark distribution, so there is nothing to set.</NoteBox> : (
        <>
          <Card className="mb-4" title="Same dates for many parts">
            <div className="grid items-end gap-3 sm:grid-cols-5">
              <div><label className={ui.label}>Part</label><select className={ui.input} value={bulk.comp} onChange={(e) => setBulk({ ...bulk, comp: e.target.value })}><option value="*">All parts</option>{compList.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
              <div><label className={ui.label}>From</label><input type="date" className={ui.input} value={bulk.from} onChange={(e) => setBulk({ ...bulk, from: e.target.value })} /></div>
              <div><label className={ui.label}>To</label><input type="date" className={ui.input} value={bulk.to} onChange={(e) => setBulk({ ...bulk, to: e.target.value })} /></div>
              <div className="sm:col-span-2"><Button variant="secondary" onClick={applyBulk}>Fill every subject</Button></div>
            </div>
          </Card>
          <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white">
            <table className="min-w-full text-xs">
              <thead className="bg-ink-50"><tr><th className="px-3 py-2 text-left font-semibold">Subject</th><th className="px-3 py-2 text-left font-semibold">Teacher</th>{compList.map(([k, l]) => <th key={k} className="px-3 py-2 text-left font-semibold">{l}</th>)}</tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.key} className="border-t border-ink-100 align-top">
                  <td className="px-3 py-2 font-semibold text-ink-900">{r.name}</td><td className="px-3 py-2 text-ink-600">{tname(r.code)}</td>
                  {compList.map(([k]) => { const has = compsOf(r.code).some((c) => c.key === k); const c = cells[`${r.code}|${k}`] || {}; return (
                    <td key={k} className="px-3 py-2">{!has ? <span className="text-ink-300">-</span> : (
                      <div className="min-w-[150px] space-y-1">
                        <label className="flex items-center gap-1.5"><input type="checkbox" checked={!!c.on} onChange={(e) => set(`${r.code}|${k}`, { on: e.target.checked })} /> Set dates</label>
                        {c.on && <div className="flex gap-1"><input type="date" aria-label="From" className={`${ui.input} py-1 text-xs`} value={c.from || ""} onChange={(e) => set(`${r.code}|${k}`, { from: e.target.value })} /><input type="date" aria-label="To" className={`${ui.input} py-1 text-xs`} value={c.to || ""} onChange={(e) => set(`${r.code}|${k}`, { to: e.target.value })} /></div>}
                      </div>)}</td>); })}
                </tr>))}</tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-ink-700"><input type="checkbox" checked={allSections} onChange={(e) => setAllSections(e.target.checked)} /> Apply to every section of Class {program} ({version})</label>
            <Button icon={FiSave} disabled={busy} onClick={save}>Save permission</Button>
          </div>
        </>)}
    </>
  );
}
export default function EntryPermissionPage() {
  return (<><PageHeader title="Marks Input Permission" subtitle="Choose the dates in which teachers can enter each part of each subject" note="Example: Monthly test can be entered from 1 to 5 December, Objective and Subjective from 8 to 15 December. A part with no dates follows the exam's marks entry period. For one teacher or for extra time use Grant / Revoke." /><EntryPermissionPanel /></>);
}
