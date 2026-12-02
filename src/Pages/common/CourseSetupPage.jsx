import { useState } from "react";
import { Link } from "react-router-dom";
import { FiEdit3, FiPlus, FiSave, FiTrash2, FiX } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useBasePath } from "../../Components/hooks/useBasePath";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { makeId } from "../../Components/utils/ids";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import Tabs from "../../Components/Shared/Tabs";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";

// Course Setup: Base Course | Course Info | Curriculum
export default function CourseSetupPage() {
  const { data, loading } = useCollections(["courses", "curriculum", "markDistributions", "programs"]);
  const base = useBasePath(); const toast = useToast();
  const [tab, setTab] = useState("base"); const [form, setForm] = useState({ id: "", code: "", name: "" }); const [q, setQ] = useState("");
  if (loading) return <Loader />;
  const used = (code) => (data.markDistributions || []).filter((d) => d.courses.some((c) => c.code === code)).flatMap((d) => d.programs);
  async function submit(e) {
    e.preventDefault();
    const code = form.code.trim(); const name = form.name.trim();
    if (!code || !name) { toast.push("Course code and name are required.", "error"); return; }
    if (!/^[A-Za-z0-9_-]{1,12}$/.test(code)) { toast.push("The code can have letters, numbers, - and _ only (up to 12).", "error"); return; }
    if (data.courses.some((c) => c.code === code && c.id !== form.id)) { toast.push(`Code ${code} is already used.`, "error"); return; }
    if (form.id) await api.update("courses", form.id, { code, name }, `Course ${code}`); else await api.create("courses", { id: makeId("C"), code, name });
    setForm({ id: "", code: "", name: "" }); toast.push("Saved.");
  }
  async function del(c) {
    const where = used(c.code); if (where.length) { toast.push(`${c.name} is used in the mark distribution of Class ${[...new Set(where)].join(", ")}. Remove it there first.`, "error"); return; }
    if (window.confirm(`Delete ${c.name}?`)) { await api.remove("courses", c.id); toast.push("Deleted."); }
  }
  const list = data.courses.filter((c) => !q || `${c.code} ${c.name}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Course" subtitle="Base courses, course information and curriculum" />
      <Tabs tabs={[{ value: "base", label: "Base Course" }, { value: "info", label: "Course Info" }, { value: "curr", label: "Curriculum" }]} value={tab} onChange={setTab} />
      {tab === "base" && (<>
        <Card className="mb-4"><form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-4" noValidate>
          <div><label className={ui.label}>Base course code</label><input className={ui.input} maxLength={12} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className={ui.label}>Base course name</label><input className={ui.input} maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="flex gap-2"><Button type="submit" icon={form.id ? FiSave : FiPlus}>{form.id ? "Update" : "Submit"}</Button>{form.id && <Button type="button" variant="secondary" icon={FiX} onClick={() => setForm({ id: "", code: "", name: "" })}>Cancel</Button>}</div>
        </form></Card>
        <input className={`${ui.input} mb-3 sm:w-72`} placeholder="Search course" aria-label="Search course" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["SL", "Code", "Course name", "Used in classes", ""].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
          <tbody>{list.map((c, i) => (<tr key={c.id} className="border-t border-ink-100"><td className="px-3 py-2">{i + 1}</td><td className="px-3 py-2">{c.code}</td><td className="px-3 py-2 font-semibold text-ink-900">{c.name}</td><td className="px-3 py-2 text-xs text-ink-500">{[...new Set(used(c.code))].join(", ") || "-"}</td>
            <td className="px-3 py-2"><div className="flex gap-1.5"><button type="button" aria-label={`Edit ${c.name}`} className="rounded border border-ink-200 p-1.5 text-ink-700 hover:bg-brand-50" onClick={() => setForm({ id: c.id, code: c.code, name: c.name })}><FiEdit3 size={14} /></button><button type="button" aria-label={`Delete ${c.name}`} className="rounded border border-ink-200 p-1.5 text-crimson-600 hover:bg-crimson-50" onClick={() => del(c)}><FiTrash2 size={14} /></button></div></td></tr>))}</tbody></table></div>
        <p className="mt-2 text-xs text-ink-500">{data.courses.length} courses</p></>)}
      {tab === "info" && <Card><p className="mb-3 text-sm text-ink-600">Subject details per class (full mark, pass mark, parts, joint papers) are in Mark Distribution.</p><Link className="font-semibold text-brand-700 hover:underline" to={`${base}/mark-distribution`}>Open Mark Distribution</Link><NoteBox tone="info" className="mt-3">Course list has {data.courses.length} entries. More fields (type, religion) are in <Link className="font-semibold underline" to={`${base}/data/courses`}>Courses list</Link>.</NoteBox></Card>}
      {tab === "curr" && <Card><p className="mb-3 text-sm text-ink-600">A curriculum is a named set of subjects given to a class or group.</p><div className="flex flex-wrap gap-3"><Link className="font-semibold text-brand-700 hover:underline" to={`${base}/data/curriculum`}>Curriculum list ({data.curriculum.length})</Link><Link className="font-semibold text-brand-700 hover:underline" to={`${base}/students/curriculum`}>Assign curriculum to students</Link></div></Card>}
    </>
  );
}
