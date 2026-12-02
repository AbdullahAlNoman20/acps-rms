import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";

// Add a new subject to a class even after marks entry started. Old results stay the same; only the new subject starts empty.
export default function AddCourseLatePage() {
  const { data, loading } = useCollections(["markDistributions", "courses", "programs", "exams", "marks"]);
  const toast = useToast(); const [program, setProgram] = useState(""); const [f, setF] = useState({ code: "", name: "", fullMark: 100, pass: 45, pass33: 33 }); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const prog = program || data.programs[0]?.name; const dists = data.markDistributions.filter((d) => d.programs.includes(prog));
  const open = data.exams.filter((e) => e.programs.includes(prog) && !["setup", "published", "board"].includes(e.status));
  async function add(d) {
    const code = f.code.trim(); const name = f.name.trim();
    if (!code || !name) { toast.push("Code and name are required.", "error"); return; }
    if (d.courses.some((c) => c.code === code)) { toast.push(`Code ${code} already exists in ${d.name}.`, "error"); return; }
    if (Number(f.fullMark) <= 0 || Number(f.pass) > Number(f.fullMark)) { toast.push("Check the full mark and pass mark.", "error"); return; }
    setBusy(true);
    try {
      const course = { code, name, fullMark: Number(f.fullMark), passMark: Number(f.pass), passMark33: Number(f.pass33), mj: 1, role: "main", religion: "", j: "", jo: 1, jp: "", jp33: "", jointName: "", isEffective: "Yes", calcType: "S", components: [{ key: "wr", label: "Written", exam: Number(f.fullMark), pr: 100, pass: Number(f.pass), pass33: Number(f.pass33) }] };
      await api.upsertMany("markDistributions", [{ ...d, courses: [...d.courses, course] }], `Subject ${name} added to ${d.name}`);
      if (!data.courses.some((c) => c.code === code)) await api.create("courses", { id: `C-${code}`, code, name });
      toast.push(`${name} added. Teachers can enter its marks after you give it a teacher in Teacher Planner.`);
    } finally { setBusy(false); }
  }
  return (
    <>
      <PageHeader title="Add New Course After Marks Input" subtitle="Add a subject to a class while an exam is running" note="Existing marks and results do not change. The new subject has no marks until a teacher enters them; students will show Incomplete for it until then." />
      <Card className="mb-4"><div className="grid gap-3 sm:grid-cols-6">
        <div><label className={ui.label}>Class</label><select className={ui.input} value={prog} onChange={(e) => setProgram(e.target.value)}>{data.programs.map((p) => <option key={p.name}>{p.name}</option>)}</select></div>
        {[["code", "Code", "text"], ["name", "Subject name", "text"], ["fullMark", "Full mark", "number"], ["pass", "Pass (45)", "number"], ["pass33", "Pass (33)", "number"]].map(([k, l, t]) => <div key={k}><label className={ui.label}>{l}</label><input type={t} className={ui.input} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>)}
      </div></Card>
      {open.length > 0 && <NoteBox tone="warning" className="mb-3">Running now for this class: {open.map((e) => e.name).join(", ")}.</NoteBox>}
      {dists.length === 0 ? <NoteBox tone="info">No mark distribution for this class.</NoteBox> : dists.map((d) => (<Card key={d.id} className="mb-3" title={d.name} actions={<Button size="sm" icon={FiPlus} disabled={busy} onClick={() => add(d)}>Add to this chart</Button>}><p className="text-xs text-ink-500">{d.courses.length} subjects: {d.courses.map((c) => c.name).join(", ")}</p></Card>))}
    </>
  );
}
