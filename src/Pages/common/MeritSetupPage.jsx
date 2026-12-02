import { useState } from "react";
import { FiSave } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import Loader from "../../Components/Shared/Loader";

// Merit parameters: who a student is ranked against (whole class, own group, own shift) and the tie-break order.
export default function MeritSetupPage() {
  const { data, loading } = useCollections(["meritSettings", "programs", "ruleParams", "courses"]);
  const toast = useToast(); const [local, setLocal] = useState({}); const [tie, setTie] = useState(null); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const param = (data.ruleParams || []).find((p) => p.key === "tieBreak"); const tieVal = tie ?? String(param?.value || "");
  const get = (p) => ({ byGroup: "No", byShift: "No", ...((data.meritSettings || []).find((m) => m.program === p) || {}), ...(local[p] || {}) });
  const set = (p, patch) => setLocal({ ...local, [p]: { ...(local[p] || {}), ...patch } });
  async function save() {
    setBusy(true);
    try {
      await api.upsertMany("meritSettings", data.programs.map((p) => ({ id: `ms-${p.name}`, program: p.name, ...get(p.name) })), "Merit parameters");
      if (param && tieVal !== String(param.value)) await api.update("ruleParams", param.id, { value: tieVal.trim() }, "Tie-break order");
      setLocal({}); setTie(null); toast.push("Merit parameters saved.");
    } finally { setBusy(false); }
  }
  return (
    <>
      <PageHeader title="Setup Merit Parameter" subtitle="Who is ranked against whom" note="Group wise merit: students of different groups (Science, Commerce, Arts) are ranked separately. Shift wise merit: Morning and Day shift are ranked separately. Section position is always shown as well." />
      <Card className="mb-4" title="Tie-break order"><label className={ui.label}>Subject names, most important first (comma separated)</label><input className={ui.input} value={tieVal} onChange={(e) => setTie(e.target.value)} placeholder="Mathematics, English, Bangla" /><p className="mt-1 text-xs text-ink-500">When two students have the same total marks the one with more marks in the first subject goes higher, and so on.</p></Card>
      <div className="mb-4 overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["Class", "Group wise merit", "Shift wise merit"].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
        <tbody>{data.programs.map((p) => { const m = get(p.name); return (<tr key={p.name} className="border-t border-ink-100"><td className="px-3 py-2 font-semibold">Class {p.name}</td>
          {["byGroup", "byShift"].map((k) => <td key={k} className="px-3 py-2"><select aria-label={`${p.name} ${k}`} className={`${ui.input} w-28`} value={m[k]} onChange={(e) => set(p.name, { [k]: e.target.value })}><option>No</option><option>Yes</option></select></td>)}</tr>); })}</tbody></table></div>
      <Button icon={FiSave} disabled={busy} onClick={save}>Save</Button>
    </>
  );
}
