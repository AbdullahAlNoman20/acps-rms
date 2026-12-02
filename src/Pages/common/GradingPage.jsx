import { useEffect, useState } from "react";
import { FiCopy, FiPlus, FiRotateCcw, FiSave, FiTrash2 } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import Loader from "../../Components/Shared/Loader";
import NoteBox from "../../Components/Shared/NoteBox";

const KINDS = [["standard", "Subject grade - 45 rule", "Marks (out of 100) to letter and grade point for every subject."], ["special", "Subject grade - 33 rule", "Used for students who were switched to the 33 rule."], ["gpaLetters", "Overall GPA to letter", "The letter shown beside the final GPA."]];
const sortRows = (rows) => [...rows].sort((a, b) => Number(b.min) - Number(a.min));

// Letter grade setup. One school-wide table, and optional tables for a single class (Class V can differ from Class X).
export function GradingPanel({ program: lockedProgram }) {
  const { data, loading } = useCollections(["gradeTables", "programs"]);
  const toast = useToast();
  const [program, setProgram] = useState(lockedProgram || "*"); const [kind, setKind] = useState("standard"); const [rows, setRows] = useState([]); const [copyTo, setCopyTo] = useState(""); const [busy, setBusy] = useState(false);
  const prog = lockedProgram || program;
  const school = (data.gradeTables || []).find((t) => t.id === kind && !t.programs?.length);
  const own = (data.gradeTables || []).find((t) => t.programs?.includes(prog) && t.kind === kind);
  const source = prog === "*" ? school : own || school;
  useEffect(() => { setRows(sortRows(source?.rows || []).map((r) => ({ ...r }))); }, [source, kind, prog]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <Loader />;
  const classTable = prog !== "*";
  const err = () => {
    if (!rows.length) return "Add at least one row.";
    const seen = new Set();
    for (const r of rows) {
      if (!String(r.letter).trim()) return "Every row needs a letter.";
      if (r.min === "" || Number.isNaN(Number(r.min)) || Number(r.min) < 0 || (kind !== "gpaLetters" && Number(r.min) > 100) || (kind === "gpaLetters" && Number(r.min) > 5)) return `Minimum "${r.min}" is not valid.`;
      if (r.gp === "" || Number.isNaN(Number(r.gp)) || Number(r.gp) < 0 || Number(r.gp) > 5) return `Grade point "${r.gp}" must be 0 to 5.`;
      if (seen.has(Number(r.min))) return `Minimum ${r.min} is used twice.`; seen.add(Number(r.min));
    }
    return "";
  };
  const clean = () => sortRows(rows.map((r) => ({ min: Number(r.min), letter: String(r.letter).trim(), gp: Number(r.gp) })));
  async function save(targets) {
    const e = err(); if (e) { toast.push(e, "error"); return; }
    setBusy(true);
    try {
      const rec = clean();
      if (!classTable) await api.upsertMany("gradeTables", [{ ...(school || { id: kind, name: KINDS.find((k) => k[0] === kind)[1] }), rows: rec }], `School-wide ${kind} grades`);
      else await api.upsertMany("gradeTables", targets.map((p) => ({ id: `gt-${kind}-${p}`, name: `${KINDS.find((k) => k[0] === kind)[1]} (Class ${p})`, programs: [p], kind, rows: rec })), `Class ${targets.join(",")} ${kind} grades`);
      toast.push("Saved. Results use the new grades from the next calculation.");
    } finally { setBusy(false); }
  }
  const range = (i) => { const r = rows[i]; if (!r || r.min === "") return ""; const upper = i === 0 ? (kind === "gpaLetters" ? "5.00" : "100") : (Number(rows[i - 1].min) - 0.01).toFixed(2); return `${r.min} - ${upper}`; };
  const upd = (i, patch) => setRows(rows.map((r, x) => (x === i ? { ...r, ...patch } : r)));
  return (
    <>
      <Card className="mb-4"><div className="grid gap-3 sm:grid-cols-3">
        {!lockedProgram && <div><label className={ui.label}>Applies to</label><select className={ui.input} value={program} onChange={(e) => setProgram(e.target.value)}><option value="*">Whole school (default)</option>{data.programs.map((p) => <option key={p.name} value={p.name}>Class {p.name}{(data.gradeTables || []).some((t) => t.programs?.includes(p.name)) ? " (has own table)" : ""}</option>)}</select></div>}
        <div><label className={ui.label}>Table</label><select className={ui.input} value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      </div><p className="mt-2 text-xs text-ink-500">{KINDS.find((k) => k[0] === kind)[2]}</p>
        {classTable && !own && <NoteBox tone="info" className="mt-3">Class {prog} uses the school-wide table. Edit and save to give this class its own table.</NoteBox>}</Card>
      <div className="mb-4 overflow-x-auto rounded-xl border border-ink-100 bg-white">
        <table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["Letter", kind === "gpaLetters" ? "Minimum GPA" : "Minimum marks", "Range", kind === "gpaLetters" ? "-" : "Grade point", ""].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i} className="border-t border-ink-100">
              <td className="px-3 py-1.5"><input aria-label="Letter" className={`${ui.input} w-24`} value={r.letter} onChange={(e) => upd(i, { letter: e.target.value })} /></td>
              <td className="px-3 py-1.5"><input aria-label="Minimum" type="number" step="any" className={`${ui.input} w-28`} value={r.min} onChange={(e) => upd(i, { min: e.target.value })} /></td>
              <td className="px-3 py-1.5 text-xs text-ink-500">{range(i)}</td>
              <td className="px-3 py-1.5">{kind === "gpaLetters" ? <span className="text-ink-300">-</span> : <input aria-label="Grade point" type="number" step="0.25" className={`${ui.input} w-24`} value={r.gp} onChange={(e) => upd(i, { gp: e.target.value })} />}</td>
              <td className="px-3 py-1.5"><button type="button" aria-label="Remove row" className="text-crimson-600" onClick={() => setRows(rows.filter((_, x) => x !== i))}><FiTrash2 /></button></td></tr>))}</tbody></table>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon={FiPlus} onClick={() => setRows([...rows, { min: "", letter: "", gp: kind === "gpaLetters" ? 0 : "" }])}>Add grade</Button>
        <Button icon={FiSave} disabled={busy} onClick={() => save(classTable ? [prog] : [])}>{classTable ? `Save for Class ${prog}` : "Save school-wide table"}</Button>
        {classTable && own && <Button variant="secondary" icon={FiRotateCcw} onClick={async () => { await api.removeMany("gradeTables", [own.id], `Class ${prog} back to school table`); toast.push("This class now uses the school-wide table."); }}>Use school-wide table</Button>}
        {classTable && <><select aria-label="Copy to class" className={`${ui.input} w-auto`} value={copyTo} onChange={(e) => setCopyTo(e.target.value)}><option value="">Copy to class...</option>{data.programs.filter((p) => p.name !== prog).map((p) => <option key={p.name}>{p.name}</option>)}</select><Button variant="secondary" icon={FiCopy} disabled={!copyTo || busy} onClick={() => save([copyTo])}>Copy</Button></>}
      </div>
    </>
  );
}
export default function GradingPage() {
  return (<><PageHeader title="Setup Letter Grade" subtitle="Marks to letter and grade point, for the whole school or for one class" note="Example: Class V can end its table at B and F (0-49), while Class X has C and D bands. The 33 rule has its own table." /><GradingPanel /></>);
}
