import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiRotateCcw, FiSave, FiSearch, FiTrash2, FiUserPlus } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { today } from "../../Components/utils/format";
import { isEmail, isMobile } from "../../Components/utils/validators";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import Tabs from "../../Components/Shared/Tabs";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import ClassBar, { CLASS_DEFAULT } from "../../Components/Shared/ClassBar";
import ReportTable from "../../Components/Shared/ReportTable";

const MOBILE = { test: isMobile }; const EMAIL = { test: isEmail };
const YN = ["Yes", "No"];
// [key, label, type, options/optionsFrom, validate]
const TABS = {
  info: [["name", "Name (English)", "text"], ["nameBn", "Name (Bangla)", "text"], ["badgeName", "Badge / nick name (English)", "text"], ["badgeNameBn", "Badge / nick name (Bangla)", "text"], ["dob", "Date of birth", "date"], ["birthRegNo", "Birth registration no", "text"], ["gender", "Gender", ["Male", "Female"]], ["religion", "Religion", ["Islam", "Hindu", "Christian", "Buddhist"]], ["nationality", "Nationality", "text"], ["homeDistrict", "Home district", "text"], ["studentMobile", "Student contact no", "text", null, "mobile"], ["studentEmail", "Student email", "text", null, "email"], ["autism", "Autism", YN], ["freedomFighter", "Freedom fighter quota", YN], ["height", "Height (inch)", "number"], ["weight", "Weight (kg)", "number"], ["govtUniqueNo", "Govt unique no", "text"]],
  guardian: [["father", "Father's name", "text"], ["fatherOccupation", "Father's occupation", "text"], ["mother", "Mother's name", "text"], ["motherOccupation", "Mother's occupation", "text"], ["guardianName", "Guardian's name", "text"], ["guardianRelation", "Relation with guardian", "text"], ["guardianMobile", "Guardian mobile (SMS and call)", "text", null, "mobile"], ["emergencyContact", "Emergency contact", "text", null, "mobile"]],
  academic: [["program", "Class", "ref:programs"], ["version", "Version", "ref:versions"], ["group", "Group", "ref:groups"], ["section", "Section", "ref:sections"], ["shift", "Shift", "ref:shifts"], ["session", "Session", "ref:sessions"], ["roll", "Roll (this session)", "number"], ["house", "House", "ref:houses"], ["category", "Category", "text"], ["admissionDate", "Admission date", "date"], ["admissionNo", "Admission no", "text"], ["admissionStatus", "Admission status", ["ADMITTED", "WAITING", "CANCELLED"]], ["isRegular", "Is regular", YN], ["status", "Student status", ["Active", "Passed Out", "Transferred", "Left"]]],
  previous: [["prevSchool", "Previous school", "text"], ["prevClass", "Previous class", "text"], ["prevResult", "Previous result (GPA / grade)", "text"], ["prevTcNo", "Transfer certificate no", "text"]],
  course: [["fourthSubject", "4th subject (code)", "text"], ["passRule", "Pass rule", ["45", "33"]], ["passRuleReason", "Reason for 33 rule", "text"]],
  address: [["address", "Present address", "text"], ["permanentAddress", "Permanent address", "text"], ["district", "District", "text"], ["upazila", "Upazila / thana", "text"]],
  others: [["club", "Interested club", "text"], ["remarks", "Remarks", "text"]],
};
const TAB_LIST = [["info", "Student Info"], ["guardian", "Guardian Info"], ["academic", "Academic Info"], ["previous", "Previous Record"], ["course", "Course"], ["address", "Address"], ["others", "Others"]];

// Student Info - Details: find a student by ID and edit everything about him/her in 7 tabs.
export function StudentInfoPage() {
  const { data, loading } = useCollections(["students", "programs", "versions", "groups", "sections", "shifts", "sessions", "houses"]);
  const toast = useToast(); const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get("id") || ""); const [id, setId] = useState(sp.get("id") || ""); const [tab, setTab] = useState("info"); const [form, setForm] = useState(null); const [errors, setErrors] = useState({}); const [busy, setBusy] = useState(false);
  const stu = (data.students || []).find((s) => s.id === id);
  useEffect(() => { setForm(stu ? { ...stu } : null); setErrors({}); }, [stu?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <Loader />;
  const find = () => { const t = q.trim(); const hit = data.students.find((s) => s.id === t) || data.students.find((s) => s.name.toLowerCase() === t.toLowerCase()); if (!hit) { toast.push("No student found with this ID or name.", "error"); return; } setId(hit.id); setSp({ id: hit.id }); };
  function validate() {
    const er = {}; if (!String(form.name || "").trim()) er.name = "Name is required.";
    for (const t of Object.values(TABS)) t.forEach(([k, l, , , v]) => { const val = String(form[k] || "").trim(); if (!val) return; if (v === "mobile" && !MOBILE.test(val)) er[k] = "Enter a mobile number like 01711-123456."; if (v === "email" && !EMAIL.test(val)) er[k] = "Enter a valid email."; });
    if (form.roll !== "" && form.roll !== undefined && (!Number.isInteger(Number(form.roll)) || Number(form.roll) < 1)) er.roll = "Roll must be a whole number from 1.";
    if (form.height && Number(form.height) <= 0) er.height = "Must be above 0."; if (form.weight && Number(form.weight) <= 0) er.weight = "Must be above 0.";
    setErrors(er); return !Object.keys(er).length;
  }
  async function save() {
    if (!validate()) { toast.push("Please check the fields shown in red.", "error"); return; }
    const clash = data.students.find((s) => s.id !== form.id && s.program === form.program && s.version === form.version && s.section === form.section && s.session === form.session && s.status === "Active" && Number(s.roll) === Number(form.roll) && form.status === "Active");
    if (clash) { toast.push(`Roll ${form.roll} is already used by ${clash.name} in this section.`, "error"); return; }
    setBusy(true); try { await api.update("students", form.id, { ...form, roll: Number(form.roll) }, `Student ${form.id} details`); toast.push("Student information saved."); } finally { setBusy(false); }
  }
  async function photo(file) {
    if (!file) return; if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { toast.push("Use a PNG, JPG or WebP photo.", "error"); return; } if (file.size > 150 * 1024) { toast.push("The photo must be smaller than 150 KB.", "error"); return; }
    const r = new FileReader(); r.onload = () => setForm((f) => ({ ...f, photo: String(r.result) })); r.readAsDataURL(file);
  }
  const optsOf = (spec) => (typeof spec === "string" && spec.startsWith("ref:") ? (data[spec.slice(4)] || []).map((x) => x.name) : spec);
  const cell = ([k, l, t]) => { const opts = optsOf(t); return (
    <div key={k}><label className={ui.label}>{l}</label>
      {Array.isArray(opts) ? <select className={ui.input} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })}><option value="">-</option>{opts.map((o) => <option key={o}>{o}</option>)}</select>
        : <input type={typeof t === "string" && t.startsWith("ref:") ? "text" : t} className={`${ui.input} ${errors[k] ? "border-crimson-500" : ""}`} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
      {errors[k] && <p className={ui.error}>{errors[k]}</p>}</div>); };
  return (
    <>
      <PageHeader title="Student Info - Details" subtitle={stu ? `${stu.name} - Class ${stu.program}-${stu.section}, Roll ${stu.roll}` : "Search a student by ID or name"} />
      <Card className="mb-4"><div className="flex flex-wrap items-end gap-2"><div className="min-w-[14rem] flex-1"><label className={ui.label}>Student ID or name</label><input className={ui.input} list="stu-list" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && find()} /><datalist id="stu-list">{data.students.slice(0, 400).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</datalist></div><Button icon={FiSearch} onClick={find}>Search</Button></div></Card>
      {!form ? <NoteBox tone="info">Type a student ID (for example 260001) and press Search.</NoteBox> : (<>
        <Tabs tabs={TAB_LIST.map(([value, label]) => ({ value, label }))} value={tab} onChange={setTab} />
        <Card>
          {tab === "info" && (<div className="mb-4 flex items-center gap-4">{form.photo ? <img src={form.photo} alt="" className="h-24 w-24 rounded-lg border border-ink-100 object-cover" /> : <span className="flex h-24 w-24 items-center justify-center rounded-lg border border-dashed border-ink-200 text-xs text-ink-400">No photo</span>}
            <div><label className="cursor-pointer text-sm font-semibold text-brand-700 hover:underline">Choose photo (max 150 KB)<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ""; }} /></label>{form.photo && <button type="button" className="ml-3 text-xs text-crimson-600" onClick={() => setForm({ ...form, photo: "" })}>Remove</button>}<p className="text-xs text-ink-500">Student ID: {form.id} (never changes)</p></div></div>)}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{TABS[tab].map(cell)}</div>
          {tab === "info" && errors.name && <p className={ui.error}>{errors.name}</p>}
        </Card>
        <div className="mt-4"><Button icon={FiSave} disabled={busy} onClick={save}>Update</Button></div></>)}
    </>
  );
}

// Parade state: how many students each class and section has, and who is present today.
export function ParadeStatePage() {
  const { data, loading } = useCollections(["students", "dailyAttendance"]);
  const [date, setDate] = useState(today());
  const rows = useMemo(() => {
    const m = new Map(); (data.students || []).filter((s) => s.status === "Active").forEach((s) => { const k = `${s.program}|${s.section}|${s.version}`; const r = m.get(k) || { id: k, cls: s.program, sec: s.section, ver: s.version, boys: 0, girls: 0, total: 0, present: 0, absent: 0, late: 0, taken: 0 }; r.total += 1; if (s.gender === "Female") r.girls += 1; else r.boys += 1; m.set(k, r); });
    const day = new Map((data.dailyAttendance || []).filter((a) => a.date === date).map((a) => [a.studentId, a.status]));
    (data.students || []).filter((s) => s.status === "Active").forEach((s) => { const r = m.get(`${s.program}|${s.section}|${s.version}`); const st = day.get(s.id); if (!st) return; r.taken += 1; if (st === "Present") r.present += 1; else if (st === "Late") { r.present += 1; r.late += 1; } else r.absent += 1; });
    const order = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
    const list = [...m.values()].sort((a, b) => order.indexOf(a.cls) - order.indexOf(b.cls) || a.sec.localeCompare(b.sec) || a.ver.localeCompare(b.ver)).map((r) => ({ ...r, state: r.taken ? `${r.present}/${r.total}` : "Not taken" }));
    const t = list.reduce((s, r) => ({ boys: s.boys + r.boys, girls: s.girls + r.girls, total: s.total + r.total, present: s.present + r.present, absent: s.absent + r.absent, late: s.late + r.late }), { boys: 0, girls: 0, total: 0, present: 0, absent: 0, late: 0 });
    return [...list, { id: "total", cls: "Total", sec: "", ver: "", ...t, state: `${t.present}/${t.total}`, _bold: true }];
  }, [data.students, data.dailyAttendance, date]);
  if (loading) return <Loader />;
  return (<><PageHeader title="Student Parade State" subtitle="Strength of every class and section, with today's attendance" /><div className="no-print mb-3"><label className={ui.label}>Date</label><input type="date" className={`${ui.input} w-48`} value={date} onChange={(e) => setDate(e.target.value)} /></div>
    <ReportTable title="Student Parade State" subtitle={`Date: ${date}`} filename={`parade-state-${date}`} columns={[{ key: "cls", label: "Class" }, { key: "sec", label: "Section" }, { key: "ver", label: "Version" }, { key: "boys", label: "Boys", align: "right" }, { key: "girls", label: "Girls", align: "right" }, { key: "total", label: "Total", align: "right" }, { key: "present", label: "Present", align: "right" }, { key: "absent", label: "Absent", align: "right" }, { key: "late", label: "Late", align: "right" }, { key: "state", label: "Present / Total" }]} rows={rows} /></>);
}

// Archive: students who are no longer active (passed out, transferred, left). They can be brought back.
export function StudentArchivePage() {
  const { data, loading } = useCollections(["students"]); const toast = useToast(); const [q, setQ] = useState("");
  if (loading) return <Loader />;
  const list = data.students.filter((s) => s.status !== "Active" && (!q || `${s.id} ${s.name}`.toLowerCase().includes(q.toLowerCase())));
  async function restore(s) { if (!window.confirm(`Make ${s.name} active again?`)) return; await api.update("students", s.id, { status: "Active" }, "Restored from archive"); toast.push("Student is active again."); }
  return (<><PageHeader title="Student Book - Archive" subtitle="Students who are not active now" /><input className={`${ui.input} mb-3 sm:w-72`} placeholder="Search by ID or name" aria-label="Search archive" value={q} onChange={(e) => setQ(e.target.value)} />
    {list.length === 0 ? <NoteBox tone="info">No archived students.</NoteBox> : <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["ID", "Name", "Last class", "Session", "Status", ""].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
      <tbody>{list.map((s) => <tr key={s.id} className="border-t border-ink-100"><td className="px-3 py-2">{s.id}</td><td className="px-3 py-2 font-semibold">{s.name}</td><td className="px-3 py-2">{s.program}-{s.section}</td><td className="px-3 py-2">{s.session}</td><td className="px-3 py-2">{s.status}</td><td className="px-3 py-2"><Button size="sm" variant="secondary" icon={FiRotateCcw} onClick={() => restore(s)}>Make active</Button></td></tr>)}</tbody></table></div>}</>);
}

// Generate student IDs: shows the next free IDs and rolls, and can create the blank records.
export function GenerateIdPage() {
  const { data, loading } = useCollections(["students", "programs", "versions", "sections", "groups", "shifts", "sessions"]); const toast = useToast();
  const [f, setF] = useState({ ...CLASS_DEFAULT, program: "I", version: "Bangla", section: "A", session: "2026" }); const [count, setCount] = useState(5); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const yy = String(f.session || "2026").slice(-2); const maxId = Math.max(0, ...data.students.map((s) => (String(s.id).startsWith(yy) ? Number(String(s.id).slice(2)) || 0 : 0)));
  const maxRoll = Math.max(0, ...data.students.filter((s) => s.program === f.program && s.version === f.version && s.section === f.section && s.status === "Active").map((s) => Number(s.roll) || 0));
  const n = Math.min(Math.max(Number(count) || 0, 0), 100);
  const rows = Array.from({ length: n }, (_, i) => ({ id: `${yy}${String(maxId + i + 1).padStart(4, "0")}`, roll: maxRoll + i + 1 }));
  async function create() {
    if (!f.program || !f.version || !f.section || !n) { toast.push("Choose class, version, section and a number from 1 to 100.", "error"); return; }
    setBusy(true); try {
      await api.upsertMany("students", rows.map((r) => ({ id: r.id, roll: r.roll, name: "New student", nameBn: "", program: f.program, version: f.version, group: f.group || "General", section: f.section, shift: f.shift || "Morning", session: f.session, gender: "Male", religion: "Islam", dob: "", father: "", mother: "", guardianMobile: "", address: "", fourthSubject: "", passRule: "45", passRuleReason: "", status: "Active", custom: {} })), `Generated ${rows.length} student IDs`);
      toast.push(`${rows.length} blank student records created. Open Student Info - Details to fill them.`);
    } finally { setBusy(false); }
  }
  return (<><PageHeader title="Generate Student ID" subtitle="Next free IDs and roll numbers" note="An ID is the session's two digits plus a running number. Press Create to add blank student records, then fill each one in Student Info - Details." />
    <Card className="mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section", "group", "session"]} requireProgram /><div className="mt-3 w-40"><label className={ui.label}>How many</label><input type="number" min="1" max="100" className={ui.input} value={count} onChange={(e) => setCount(e.target.value)} /></div></Card>
    <ReportTable title="New student IDs" subtitle={`Class ${f.program}-${f.section} (${f.version}), session ${f.session}`} filename="new-student-ids" columns={[{ key: "id", label: "Student ID" }, { key: "roll", label: "Roll" }]} rows={rows} />
    <Button className="mt-4" icon={FiUserPlus} disabled={busy || !rows.length} onClick={create}>Create blank records</Button></>);
}

// Manage Student Info (bulk): change one field for many students at once.
const BULK_FIELDS = [["shift", "Shift", "shifts"], ["group", "Group", "groups"], ["session", "Session", "sessions"], ["house", "House", "houses"], ["version", "Version", "versions"], ["section", "Section", "sections"], ["status", "Student status", ["Active", "Passed Out", "Transferred", "Left"]], ["passRule", "Pass rule", ["45", "33"]]];
export function StudentsBulkPage() {
  const { data, loading } = useCollections(["students", "programs", "versions", "sections", "groups", "shifts", "sessions", "houses"]); const toast = useToast();
  const [f, setF] = useState(CLASS_DEFAULT); const [field, setField] = useState("shift"); const [value, setValue] = useState(""); const [picked, setPicked] = useState({}); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const spec = BULK_FIELDS.find((x) => x[0] === field); const options = Array.isArray(spec[2]) ? spec[2] : (data[spec[2]] || []).map((x) => x.name);
  const list = data.students.filter((s) => s.status === "Active" && (!f.program || s.program === f.program) && (!f.version || s.version === f.version) && (!f.section || s.section === f.section)).sort((a, b) => a.program.localeCompare(b.program) || a.section.localeCompare(b.section) || a.roll - b.roll);
  const sel = list.filter((s) => picked[s.id]);
  async function apply() {
    if (!f.program) { toast.push("Choose a class first.", "error"); return; } if (!sel.length) { toast.push("Tick at least one student.", "error"); return; } if (!value) { toast.push("Choose the new value.", "error"); return; }
    if (field === "section") { const taken = new Set(data.students.filter((s) => s.status === "Active" && s.program === f.program && s.version === f.version && s.section === value).map((s) => Number(s.roll))); if (sel.some((s) => taken.has(Number(s.roll)))) { toast.push("A roll number would clash in the new section. Change rolls first.", "error"); return; } }
    if (!window.confirm(`Change ${spec[1]} of ${sel.length} student(s) to "${value}"?`)) return;
    setBusy(true); try { await api.upsertMany("students", sel.map((s) => ({ id: s.id, [field]: value })), `Bulk ${field} = ${value} (${sel.length})`); setPicked({}); toast.push(`Updated ${sel.length} students.`); } finally { setBusy(false); }
  }
  return (<><PageHeader title="Manage Student Info (Bulk)" subtitle="Change one field for many students" note="Choose the class, tick the students, choose the field and the new value, then press Apply. Every change is saved in the change trail." />
    <Card className="mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]} requireProgram />
      <div className="mt-3 grid gap-3 sm:grid-cols-3"><div><label className={ui.label}>Field</label><select className={ui.input} value={field} onChange={(e) => { setField(e.target.value); setValue(""); }}>{BULK_FIELDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label className={ui.label}>New value</label><select className={ui.input} value={value} onChange={(e) => setValue(e.target.value)}><option value="">Choose</option>{options.map((o) => <option key={o}>{o}</option>)}</select></div><div className="flex items-end"><Button icon={FiSave} disabled={busy} onClick={apply}>Apply to {sel.length}</Button></div></div></Card>
    {!f.program ? <NoteBox tone="info">Choose a class to see its students.</NoteBox> : <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr><th className="w-10 px-3 py-2"><input type="checkbox" aria-label="Select all" checked={list.length > 0 && sel.length === list.length} onChange={(e) => setPicked(Object.fromEntries(list.map((s) => [s.id, e.target.checked])))} /></th>{["Roll", "ID", "Name", "Section", spec[1]].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
      <tbody>{list.map((s) => <tr key={s.id} className="border-t border-ink-100"><td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${s.name}`} checked={!!picked[s.id]} onChange={(e) => setPicked({ ...picked, [s.id]: e.target.checked })} /></td><td className="px-3 py-2">{s.roll}</td><td className="px-3 py-2">{s.id}</td><td className="px-3 py-2 font-semibold">{s.name}</td><td className="px-3 py-2">{s.section}</td><td className="px-3 py-2">{s[field] || "-"}</td></tr>)}</tbody></table></div>}</>);
}
