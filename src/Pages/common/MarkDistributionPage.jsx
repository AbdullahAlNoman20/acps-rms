import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiCopy, FiDownload, FiPlus, FiPrinter, FiSave, FiTrash2 } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { useBasePath } from "../../Components/hooks/useBasePath";
import { api } from "../../Components/services/api";
import { exportRows } from "../../Components/utils/excel";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";

const blankComp = () => ({ key: "", label: "", exam: 0, pr: 100, pass: 0, pass33: 0 });
const blankCourse = () => ({ code: "", name: "", fullMark: 100, passMark: 45, passMark33: 33, mj: 1, role: "main", religion: "", j: "", jo: 1, jp: "", jp33: "", jointName: "", isEffective: "Yes", calcType: "S", examDate: "", examTime: "", duration: "", components: [{ key: "wr", label: "Written", exam: 100, pr: 100, pass: 45, pass33: 33 }] });
const n = (v) => (v === "" || v === undefined || v === null ? 0 : Number(v));
const clone = (x) => JSON.parse(JSON.stringify(x));

// Mark Distribution: the chart that decides how every subject is marked (parts, percent, pass marks, joint papers).
export function MarkDistributionPanel({ program: lockedProgram }) {
  const { data, loading } = useCollections(["markDistributions", "programs", "courses"]);
  const toast = useToast(); const base = useBasePath();
  const [program, setProgram] = useState(lockedProgram || ""); const [groupId, setGroupId] = useState(""); const [draft, setDraft] = useState(null); const [edit, setEdit] = useState(-1); const [busy, setBusy] = useState(false); const [copyTo, setCopyTo] = useState("");
  const prog = lockedProgram || program || data.programs?.[0]?.name || "";
  const dists = useMemo(() => (data.markDistributions || []).filter((d) => d.programs.includes(prog)), [data.markDistributions, prog]);
  const cur = dists.find((d) => d.id === groupId) || dists[0];
  useEffect(() => { setDraft(cur ? clone(cur) : null); setEdit(-1); }, [cur]);
  if (loading) return <Loader />;
  if (!cur || !draft) return <NoteBox tone="info">No mark distribution for Class {prog}. Pick another class or copy one from a class that has it.</NoteBox>;
  const dirty = JSON.stringify(draft) !== JSON.stringify(cur); const shared = cur.programs.length > 1;
  const setC = (i, patch) => setDraft((d) => ({ ...d, courses: d.courses.map((c, x) => (x === i ? { ...c, ...patch } : c)) }));
  const setComp = (i, j, patch) => setDraft((d) => ({ ...d, courses: d.courses.map((c, x) => (x === i ? { ...c, components: c.components.map((k, y) => (y === j ? { ...k, ...patch } : k)) } : c)) }));
  const c = edit >= 0 ? draft.courses[edit] : null;
  const sumParts = c ? c.components.reduce((t, k) => t + n(k.exam) * n(k.pr) / 100, 0) : 0;
  function validate() {
    const seen = new Set();
    for (const [i, x] of draft.courses.entries()) {
      if (!String(x.code).trim() || !String(x.name).trim()) return `Subject ${i + 1}: code and name are required.`;
      if (seen.has(`${x.code}`)) return `Subject code ${x.code} is used twice.`; seen.add(`${x.code}`);
      if (n(x.fullMark) <= 0) return `${x.name}: full mark must be above 0.`;
      if (!x.components.length) return `${x.name}: add at least one part.`;
      const keys = new Set();
      for (const k of x.components) {
        if (!String(k.key).trim() || !String(k.label).trim()) return `${x.name}: every part needs a code and a name.`;
        if (keys.has(k.key)) return `${x.name}: part code ${k.key} is used twice.`; keys.add(k.key);
        if (n(k.exam) < 0 || n(k.pr) < 0 || n(k.pr) > 100) return `${x.name}, ${k.label}: marks must be 0 or more and percent 0 to 100.`;
        if (n(k.pass) > n(k.exam) || n(k.pass33) > n(k.exam)) return `${x.name}, ${k.label}: pass mark cannot be more than the exam marks.`;
      }
    }
    if (n(draft.gpaDivision) < 1) return "No of subjects for GPA division must be at least 1.";
    return "";
  }
  async function save(asNew) {
    const err = validate(); if (err) { toast.push(err, "error"); return; }
    setBusy(true);
    try {
      let rec = { ...draft, courses: draft.courses.map((x) => ({ ...x, fullMark: n(x.fullMark), passMark: n(x.passMark), passMark33: n(x.passMark33), mj: n(x.mj) || 1, jo: n(x.jo) || 1, components: x.components.map((k) => ({ ...k, exam: n(k.exam), pr: n(k.pr), pass: n(k.pass), pass33: n(k.pass33) })) })), gpaDivision: n(draft.gpaDivision), deduct4th: n(draft.deduct4th) };
      if (asNew) { // split: this class gets its own chart
        rec = { ...rec, id: `md-${prog}-${rec.group}-${Date.now().toString(36)}`, programs: [prog], name: `Class ${prog} ${rec.group}` };
        await api.upsertMany("markDistributions", [{ ...cur, programs: cur.programs.filter((p) => p !== prog) }, rec], `Split chart for class ${prog}`);
      } else await api.upsertMany("markDistributions", [rec], `Mark distribution ${rec.name}`);
      toast.push("Saved. Results use the new marks rules from now on.");
    } finally { setBusy(false); }
  }
  async function copyChart() {
    if (!copyTo || copyTo === prog) { toast.push("Choose another class to copy to.", "error"); return; }
    const target = (data.markDistributions || []).find((d) => d.programs.includes(copyTo) && d.group === cur.group);
    if (!window.confirm(`Copy this chart to Class ${copyTo}? The marks rules of Class ${copyTo} will be replaced.`)) return;
    const rec = { ...clone(cur), id: `md-${copyTo}-${cur.group}-${Date.now().toString(36)}`, programs: [copyTo], name: `Class ${copyTo} ${cur.group}` };
    const list = target ? [{ ...target, programs: target.programs.filter((p) => p !== copyTo) }, rec] : [rec];
    await api.upsertMany("markDistributions", list, `Chart copied ${prog} -> ${copyTo}`); toast.push(`Copied to Class ${copyTo}.`);
  }
  const heads = ["#", "Code", "Subject", "Full", "Pass", "33 rule", "x", "Joint", "Parts (exam / % / pass)", ""];
  return (
    <>
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-4">
          {!lockedProgram && <div><label className={ui.label}>Class</label><select className={ui.input} value={prog} onChange={(e) => { setProgram(e.target.value); setGroupId(""); }}>{data.programs.map((p) => <option key={p.name}>{p.name}</option>)}</select></div>}
          <div><label className={ui.label}>Chart (group)</label><select className={ui.input} value={cur.id} onChange={(e) => setGroupId(e.target.value)}>{dists.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          <div className="flex items-end gap-2 sm:col-span-2"><Link className="text-sm font-semibold text-brand-700 hover:underline" to={`${base}/markchart/${cur.id}`}><FiPrinter className="mr-1 inline" />Printable chart</Link>
            <Button size="sm" variant="secondary" icon={FiDownload} onClick={() => exportRows(`mark-distribution-${prog}`, draft.courses.map((x, i) => ({ SL: i + 1, Code: x.code, Subject: x.name, "Full mark": x.fullMark, "Pass 45": x.passMark, "Pass 33": x.passMark33, "Multiple by": x.mj, "Join group": x.j, "Join order": x.jo, "Join pass": x.jp, Effective: x.isEffective, ...Object.fromEntries(x.components.flatMap((k) => [[`${k.label} exam`, k.exam], [`${k.label} %`, k.pr], [`${k.label} pass`, k.pass]])) })))}>Excel</Button></div>
        </div>
        {shared && <NoteBox tone="info" className="mt-3">This chart is shared by classes {cur.programs.join(", ")}. A change here changes all of them. Use <b>Make separate for Class {prog}</b> to change only this class.</NoteBox>}
      </Card>
      <div className="mb-3 grid gap-3 sm:grid-cols-4">
        <div><label className={ui.label}>No of subjects for GPA division</label><input type="number" min="1" className={ui.input} value={draft.gpaDivision} onChange={(e) => setDraft({ ...draft, gpaDivision: e.target.value })} /></div>
        <div><label className={ui.label}>Deduct from 4th subject (GP)</label><input type="number" min="0" step="0.5" className={ui.input} value={draft.deduct4th} onChange={(e) => setDraft({ ...draft, deduct4th: e.target.value })} /></div>
        <div><label className={ui.label}>Fail for 4th subject?</label><select className={ui.input} value={draft.failFor4th} onChange={(e) => setDraft({ ...draft, failFor4th: e.target.value })}><option>No</option><option>Yes</option></select></div>
        <div className="flex items-end"><Button variant="secondary" icon={FiPlus} onClick={() => { setDraft({ ...draft, courses: [...draft.courses, blankCourse()] }); setEdit(draft.courses.length); }}>Add subject</Button></div>
      </div>
      <div className="mb-4 overflow-x-auto rounded-xl border border-ink-100 bg-white">
        <table className="min-w-full text-xs"><thead className="bg-ink-50"><tr>{heads.map((h) => <th key={h} className="px-2 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
          <tbody>{draft.courses.map((x, i) => (
            <tr key={`${x.code}${i}`} className={`border-t border-ink-100 ${edit === i ? "bg-brand-50/50" : ""}`}>
              <td className="px-2 py-1.5">{i + 1}</td><td className="px-2 py-1.5">{x.code}</td><td className="px-2 py-1.5 font-semibold text-ink-900">{x.name}{x.religion ? ` (${x.religion})` : ""}{x.role !== "main" ? ` [${x.role}]` : ""}</td>
              <td className="px-2 py-1.5">{x.fullMark}</td><td className="px-2 py-1.5">{x.passMark}</td><td className="px-2 py-1.5">{x.passMark33}</td><td className="px-2 py-1.5">{x.mj}</td><td className="px-2 py-1.5">{x.j ? `${x.jointName || x.j} #${x.jo}${x.jp ? ` (join pass ${x.jp})` : ""}` : "-"}</td>
              <td className="px-2 py-1.5 text-ink-600">{x.components.map((k) => `${k.label} ${k.exam}/${Number(Number(k.pr).toFixed(1))}%/${k.pass}`).join(" + ")}</td>
              <td className="px-2 py-1.5"><Button size="sm" variant="secondary" onClick={() => setEdit(edit === i ? -1 : i)}>{edit === i ? "Close" : "Edit"}</Button></td></tr>))}</tbody></table>
      </div>
      {c && (
        <Card className="mb-4" title={`Edit: ${c.name || "new subject"}`} actions={<Button size="sm" variant="danger" icon={FiTrash2} onClick={() => { if (window.confirm(`Remove ${c.name || "this subject"} from the chart?`)) { setDraft({ ...draft, courses: draft.courses.filter((_, x) => x !== edit) }); setEdit(-1); } }}>Remove subject</Button>}>
          <div className="grid gap-3 sm:grid-cols-4">
            {[["code", "Code", "text"], ["name", "Subject name", "text"], ["fullMark", "Full mark", "number"], ["passMark", "Pass mark (45 rule)", "number"], ["passMark33", "Pass mark (33 rule)", "number"], ["mj", "Multiple by (M.J)", "number"], ["j", "Join group (e.g. J-BAN)", "text"], ["jo", "Join order", "number"], ["jp", "Join pass mark (45)", "number"], ["jp33", "Join pass mark (33)", "number"], ["jointName", "Joint subject name", "text"], ["religion", "Religion only (blank = all)", "text"]].map(([k, l, t]) => (
              <div key={k}><label className={ui.label}>{l}</label><input type={t} className={ui.input} value={c[k] ?? ""} onChange={(e) => setC(edit, { [k]: e.target.value })} /></div>))}
            <div><label className={ui.label}>Subject kind</label><select className={ui.input} value={c.role} onChange={(e) => setC(edit, { role: e.target.value })}><option value="main">Main</option><option value="optional">Optional</option><option value="fourthOnly">4th subject only</option></select></div>
            <div><label className={ui.label}>Counts in GPA (Is effective)</label><select className={ui.input} value={c.isEffective} onChange={(e) => setC(edit, { isEffective: e.target.value })}><option>Yes</option><option>No</option></select></div>
            <div><label className={ui.label}>Calculation type</label><select className={ui.input} value={c.calcType || "S"} onChange={(e) => setC(edit, { calcType: e.target.value })}><option value="S">S - single subject</option><option value="J">J - joint subject</option></select></div>
            <div><label className={ui.label}>Exam date</label><input type="date" className={ui.input} value={c.examDate || ""} onChange={(e) => setC(edit, { examDate: e.target.value })} /></div>
            <div><label className={ui.label}>Exam time</label><input type="time" className={ui.input} value={c.examTime || ""} onChange={(e) => setC(edit, { examTime: e.target.value })} /></div>
            <div><label className={ui.label}>Duration</label><input className={ui.input} placeholder="3 hours" value={c.duration || ""} onChange={(e) => setC(edit, { duration: e.target.value })} /></div>
          </div>
          <p className="mb-1 mt-4 text-sm font-semibold text-ink-800">Parts of the exam</p>
          <div className="overflow-x-auto"><table className="min-w-full text-xs"><thead><tr className="text-left text-ink-500">{["Code", "Name", "Exam marks", "Percent counted %", "Pass (45)", "Pass (33)", ""].map((h) => <th key={h} className="px-1 py-1 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{c.components.map((k, j) => (
              <tr key={j}>{[["key", "text", "w-20"], ["label", "text", "w-32"], ["exam", "number", "w-20"], ["pr", "number", "w-24"], ["pass", "number", "w-20"], ["pass33", "number", "w-20"]].map(([f, t, w]) => <td key={f} className="px-1 py-1"><input aria-label={`${k.label || "part"} ${f}`} type={t} step="any" className={`${ui.input} py-1.5 text-xs ${w}`} value={k[f] ?? ""} onChange={(e) => setComp(edit, j, { [f]: e.target.value })} /></td>)}
                <td className="px-1"><button type="button" aria-label="Remove part" className="text-crimson-600" onClick={() => setC(edit, { components: c.components.filter((_, y) => y !== j) })}><FiTrash2 /></button></td></tr>))}</tbody></table></div>
          <div className="mt-2 flex items-center gap-3"><Button size="sm" variant="secondary" icon={FiPlus} onClick={() => setC(edit, { components: [...c.components, blankComp()] })}>Add part</Button><span className="text-xs text-ink-500">Parts add up to {Number(sumParts.toFixed(2))} before "multiple by". Full mark is {c.fullMark}.</span></div>
        </Card>)}
      <div className="flex flex-wrap items-center gap-2">
        <Button icon={FiSave} disabled={busy || !dirty} onClick={() => save(false)}>Save chart</Button>
        {shared && <Button variant="secondary" disabled={busy} onClick={() => save(true)}>Make separate for Class {prog} and save</Button>}
        <span className="mx-2 hidden h-6 border-l border-ink-200 sm:block" />
        <select aria-label="Copy to class" className={`${ui.input} w-auto`} value={copyTo} onChange={(e) => setCopyTo(e.target.value)}><option value="">Copy chart to...</option>{data.programs.filter((p) => p.name !== prog).map((p) => <option key={p.name}>{p.name}</option>)}</select>
        <Button variant="secondary" icon={FiCopy} onClick={copyChart}>Copy</Button>
        {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
      </div>
    </>
  );
}
export default function MarkDistributionPage() {
  return (<><PageHeader title="Mark Distribution" subtitle="How each subject is marked: parts, percent, pass marks and joint papers" note="Pick a class, press Edit on a subject and change the numbers. The pass marks of the 45 rule and the 33 rule are kept side by side. Changes apply to the next result calculation." /><MarkDistributionPanel /></>);
}
