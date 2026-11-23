// FILE: src/Pages/common/RoutinePage.jsx  [NEW]
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiPrinter, FiSave } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useAuth } from "../../Components/hooks/useAuth";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { myClassSections, sectionSubjectRows } from "../../Components/utils/classTeacher";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import { FieldBlock } from "../../Components/Shared/FormFields";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"];
const DEFAULT_PERIODS = [["08:00", "08:40"], ["08:40", "09:20"], ["09:20", "10:00"], ["10:20", "11:00"], ["11:00", "11:40"], ["11:40", "12:20"], ["12:20", "13:00"]].map(([start, end]) => ({ start, end }));
const overlap = (a, b) => !!a && !!b && a.start < b.end && b.start < a.end;
const th = "border border-ink-200 bg-ink-50 px-2 py-2 text-xs font-semibold text-ink-600";
const td = "border border-ink-200 px-1.5 py-1.5 align-top";

// Weekly class routine for one class + version + section. IT Head edits; everyone else only looks.
export default function RoutinePage() {
  const { data, loading } = useCollections(["routines", "programs", "versions", "sections", "batches", "teachers", "courses", "students", "markDistributions"]);
  const { user, can } = useAuth(); const toast = useToast(); const [sp] = useSearchParams();
  const [pick, setPick] = useState({}); const [draft, setDraft] = useState(null); const [busy, setBusy] = useState(false);
  const editable = can("batches.manage");

  const mine = useMemo(() => myClassSections(data.batches, user.teacherId), [data.batches, user.teacherId]);
  const program = pick.program || sp.get("program") || mine[0]?.program || data.programs?.[0]?.name || "";
  const version = pick.version || sp.get("version") || mine[0]?.version || data.versions?.[0]?.name || "";
  const section = pick.section || sp.get("section") || mine[0]?.section || data.sections?.[0]?.name || "";
  const recId = `RT-${program}-${version}-${section}`;
  const saved = (data.routines || []).find((r) => r.id === recId);

  const initial = useMemo(() => ({ periods: saved?.periods?.length ? saved.periods : DEFAULT_PERIODS, slots: saved?.slots || {} }), [saved]);
  useEffect(() => setDraft(initial), [initial]);

  const subjects = useMemo(() => {
    const seen = new Map();
    sectionSubjectRows(data, program, version, section).forEach((r) => { if (!seen.has(r.code)) seen.set(r.code, r.name || r.code); });
    return [...seen];
  }, [data, program, version, section]);

  if (loading || !draft) return <Loader />;
  const cn = (c) => data.courses.find((x) => x.code === c)?.name || c;
  const tn = (id) => data.teachers.find((t) => t.id === id)?.name || id;
  const teacherFor = (code) => data.batches.find((b) => b.program === program && b.version === version && b.section === section && b.courseCode === code && b.isClassTeacher !== "Yes")?.teacherId || "";

  const setCell = (day, n, patch) => setDraft((d) => {
    const key = `${day}|${n}`;
    const cur = { courseCode: "", teacherId: "", ...(d.slots[key] || {}), ...patch };
    const slots = { ...d.slots };
    if (!cur.courseCode) delete slots[key]; else slots[key] = cur;
    return { ...d, slots };
  });
  const setPeriod = (i, patch) => setDraft((d) => ({ ...d, periods: d.periods.map((p, x) => (x === i ? { ...p, ...patch } : p)) }));

  async function save() {
    const { periods, slots } = draft;
    for (let i = 0; i < periods.length; i += 1) {
      const p = periods[i];
      if (!p.start || !p.end || p.start >= p.end) { toast.push(`Period ${i + 1}: end time must be after start time.`, "error"); return; }
      if (i > 0 && p.start < periods[i - 1].end) { toast.push(`Period ${i + 1} starts before period ${i} ends.`, "error"); return; }
    }
    // a teacher cannot be in two sections at the same time
    const clashes = [];
    Object.entries(slots).forEach(([key, s]) => {
      if (!s.teacherId) return;
      const [day, n] = key.split("|"); const mineP = periods[Number(n) - 1];
      (data.routines || []).filter((r) => r.id !== recId).forEach((r) => {
        Object.entries(r.slots || {}).forEach(([k2, s2]) => {
          const [d2, n2] = k2.split("|");
          if (d2 === day && s2.teacherId === s.teacherId && overlap(mineP, (r.periods || [])[Number(n2) - 1])) clashes.push(`${tn(s.teacherId)} is already in ${r.program}-${r.section} (${r.version}) on ${day}, period ${n2}.`);
        });
      });
    });
    if (clashes.length) { toast.push(clashes.slice(0, 3).join(" "), "error"); return; }
    setBusy(true);
    try {
      await api.upsertMany("routines", [{ id: recId, program, version, section, periods, slots }], `Routine ${program}-${section} (${version})`);
      toast.push("Routine saved.");
    } finally { setBusy(false); }
  }

  const sel = (key, label, options) => (
    <FieldBlock field={{ label }}><select className={ui.input} value={{ program, version, section }[key]} onChange={(e) => setPick({ ...pick, [key]: e.target.value })}>{options.map((o) => <option key={o}>{o}</option>)}</select></FieldBlock>
  );

  return (
    <>
      <PageHeader title="Class Routine" subtitle={`Class ${program}-${section} (${version})`}
        actions={<><Button variant="secondary" icon={FiPrinter} onClick={() => window.print()}>Print</Button>{editable && <Button icon={FiSave} disabled={busy} onClick={save}>Save routine</Button>}</>} />
      <Card className="no-print mb-4"><div className="grid gap-3 sm:grid-cols-3">
        {sel("program", "Class", data.programs.map((p) => p.name))}
        {sel("version", "Version", data.versions.map((v) => v.name))}
        {sel("section", "Section", data.sections.map((s) => s.name))}
      </div></Card>
      {subjects.length === 0 && <NoteBox tone="info" className="mb-4">This section has no students or no mark distribution yet, so no subject can be chosen.</NoteBox>}
      {!editable && !saved && <NoteBox tone="info" className="mb-4">The IT Head has not made the routine for this section yet.</NoteBox>}
      <div className="overflow-x-auto">
        <table className="min-w-full border border-ink-200 bg-white text-sm">
          <thead><tr><th className={th}>Period</th>{DAYS.map((d) => <th key={d} className={th}>{d}</th>)}</tr></thead>
          <tbody>
            {draft.periods.map((p, i) => (
              <tr key={i}>
                <td className={`${td} whitespace-nowrap`}>
                  <p className="text-xs font-semibold text-ink-700">Period {i + 1}</p>
                  {editable ? (
                    <div className="mt-1 flex gap-1">
                      <input type="time" aria-label={`Period ${i + 1} start`} className={`${ui.input} w-28 py-1 text-xs`} value={p.start} onChange={(e) => setPeriod(i, { start: e.target.value })} />
                      <input type="time" aria-label={`Period ${i + 1} end`} className={`${ui.input} w-28 py-1 text-xs`} value={p.end} onChange={(e) => setPeriod(i, { end: e.target.value })} />
                    </div>
                  ) : <p className="text-xs text-ink-500">{p.start} - {p.end}</p>}
                </td>
                {DAYS.map((d) => {
                  const c = draft.slots[`${d}|${i + 1}`] || {};
                  return (
                    <td key={d} className={td}>
                      {editable ? (
                        <div className="min-w-[130px] space-y-1">
                          <select aria-label={`${d} period ${i + 1} subject`} className={`${ui.input} py-1.5 text-xs`} value={c.courseCode || ""} onChange={(e) => setCell(d, i + 1, { courseCode: e.target.value, teacherId: e.target.value ? teacherFor(e.target.value) : "" })}>
                            <option value="">-</option>
                            {c.courseCode && !subjects.some(([k]) => k === c.courseCode) && <option value={c.courseCode}>{cn(c.courseCode)}</option>}
                            {subjects.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                          </select>
                          <select aria-label={`${d} period ${i + 1} teacher`} className={`${ui.input} py-1.5 text-xs`} disabled={!c.courseCode} value={c.teacherId || ""} onChange={(e) => setCell(d, i + 1, { teacherId: e.target.value })}>
                            <option value="">- teacher -</option>
                            {data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                      ) : (
                        <div className="min-w-[110px] text-xs"><p className="font-semibold text-ink-900">{c.courseCode ? cn(c.courseCode) : "-"}</p><p className="text-ink-500">{c.teacherId ? tn(c.teacherId) : ""}</p></div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}