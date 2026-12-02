import { useEffect, useMemo, useState } from "react";
import { FiSave } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useAuth } from "../../Components/hooks/useAuth";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { fmtDate, today, daysLeft } from "../../Components/utils/format";
import { isMobile } from "../../Components/utils/validators";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import ClassBar from "../../Components/Shared/ClassBar";
import ReportTable from "../../Components/Shared/ReportTable";
import { DAYS } from "./RoutinePage";

const money = (n) => Number(n || 0).toLocaleString("en-BD");
const MOBILE = { test: isMobile };
const STATUSES = ["Present", "Absent", "Late", "Leave"];
const cn = (...a) => a.filter(Boolean).join(" ");

// ===================== ANS =====================
export function DailyAttendancePage() {
  const { data, loading } = useCollections(["students", "dailyAttendance", "programs", "versions", "sections"]); const toast = useToast();
  const [f, setF] = useState({ program: "", version: "", section: "" }); const [date, setDate] = useState(today()); const [st, setSt] = useState({}); const [busy, setBusy] = useState(false);
  const studs = useMemo(() => (data.students || []).filter((s) => s.status === "Active" && f.program && s.program === f.program && (!f.version || s.version === f.version) && (!f.section || s.section === f.section)).sort((a, b) => a.section.localeCompare(b.section) || a.roll - b.roll), [data.students, f]);
  useEffect(() => { const m = {}; (data.dailyAttendance || []).filter((a) => a.date === date).forEach((a) => { m[a.studentId] = a.status; }); setSt(m); }, [data.dailyAttendance, date]);
  if (loading) return <Loader />;
  const get = (id) => st[id] || "Present"; const count = (k) => studs.filter((s) => get(s.id) === k).length;
  async function save() {
    if (!date || date > today()) { toast.push("Choose today or an earlier date.", "error"); return; } if (!studs.length) return;
    setBusy(true); try { await api.upsertMany("dailyAttendance", studs.map((s) => ({ id: `${date}|${s.id}`, date, studentId: s.id, status: get(s.id), note: "" })), `Attendance ${f.program}${f.section} ${date}`); toast.push(`Saved: ${count("Present")} present, ${count("Absent")} absent, ${count("Late")} late.`); } finally { setBusy(false); }
  }
  return (<><PageHeader title="Daily Attendance" subtitle="Take the attendance of a class for a day" />
    <Card className="mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]} requireProgram><div><label className="mb-1 block text-xs font-semibold text-ink-600">Date</label><input type="date" className="w-full rounded-lg border border-ink-200 px-3 py-2.5 text-sm" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></div></ClassBar></Card>
    {!studs.length ? <NoteBox tone="info">Choose a class (and section) to take attendance.</NoteBox> : (<>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm"><Button size="sm" variant="secondary" onClick={() => setSt(Object.fromEntries(studs.map((s) => [s.id, "Present"])))}>Mark all present</Button><span className="text-ink-600">Present {count("Present")} | Absent {count("Absent")} | Late {count("Late")} | Leave {count("Leave")}</span></div>
      <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><tbody>{studs.map((s) => <tr key={s.id} className="border-t border-ink-100 first:border-0"><td className="px-3 py-2 text-ink-500">{s.section}-{s.roll}</td><td className="px-3 py-2 font-semibold text-ink-900">{s.name}</td><td className="px-3 py-2"><div className="flex flex-wrap gap-1">{STATUSES.map((k) => <button key={k} type="button" aria-pressed={get(s.id) === k} onClick={() => setSt({ ...st, [s.id]: k })} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", get(s.id) === k ? (k === "Absent" ? "border-crimson-500 bg-crimson-50 text-crimson-700" : k === "Present" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-amber-500 bg-amber-50 text-amber-700") : "border-ink-200 text-ink-500")}>{k}</button>)}</div></td></tr>)}</tbody></table></div>
      <Button className="mt-4" icon={FiSave} disabled={busy} onClick={save}>Save attendance</Button></>)}</>);
}

export function AbsentNoticePage() {
  const { data, loading } = useCollections(["students", "dailyAttendance", "absentNotices", "programs", "versions", "sections"]); const toast = useToast();
  const [date, setDate] = useState(today()); const [f, setF] = useState({ program: "", version: "", section: "" }); const [msg, setMsg] = useState("Dear Guardian, {name} (Class {class}, Roll {roll}) was absent from school on {date}. Please contact the class teacher. - ACPS"); const [pick, setPick] = useState({}); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const ab = (data.dailyAttendance || []).filter((a) => a.date === date && a.status === "Absent").map((a) => ({ a, s: data.students.find((s) => s.id === a.studentId) })).filter((x) => x.s && x.s.status === "Active" && (!f.program || x.s.program === f.program) && (!f.version || x.s.version === f.version) && (!f.section || x.s.section === f.section));
  const sent = new Set((data.absentNotices || []).map((n) => n.id)); const sel = ab.filter(({ s }) => pick[s.id] && !sent.has(`${date}|${s.id}`));
  const text = (s) => msg.replace("{name}", s.name).replace("{class}", `${s.program}-${s.section}`).replace("{roll}", s.roll).replace("{date}", fmtDate(date));
  async function send() {
    if (!msg.trim() || msg.length > 320) { toast.push("The message must be 1 to 320 characters.", "error"); return; }
    const ok = sel.filter(({ s }) => MOBILE.test(String(s.guardianMobile || "").trim())); const bad = sel.length - ok.length; if (!ok.length) { toast.push("None of the selected students has a valid guardian mobile number.", "error"); return; }
    setBusy(true); try { await api.upsertMany("absentNotices", ok.map(({ s }) => ({ id: `${date}|${s.id}`, date, studentId: s.id, guardianMobile: s.guardianMobile, message: text(s), status: "Queued" })), `Absent notice ${date} (${ok.length})`); setPick({}); toast.push(`${ok.length} notice(s) queued.${bad ? ` ${bad} skipped (no valid mobile).` : ""}`); } finally { setBusy(false); }
  }
  return (<><PageHeader title="Absent Notice (SMS)" subtitle="Tell guardians that their child was absent" note="Notices are saved in the Notice Log as Queued. When an SMS gateway is connected they are sent from there. A notice is never created twice for the same student and day." />
    <Card className="mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]}><div><label className="mb-1 block text-xs font-semibold text-ink-600">Date</label><input type="date" className="w-full rounded-lg border border-ink-200 px-3 py-2.5 text-sm" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></div></ClassBar>
      <div className="mt-3"><label className={ui.label}>Message ({"{name}"}, {"{class}"}, {"{roll}"}, {"{date}"} are filled in)</label><textarea className={ui.input} rows={2} maxLength={320} value={msg} onChange={(e) => setMsg(e.target.value)} /></div></Card>
    {ab.length === 0 ? <NoteBox tone="info">No absent student on this date. Take attendance first in Daily Attendance.</NoteBox> : (<><div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr><th className="w-10 px-3 py-2"><input type="checkbox" aria-label="Select all" onChange={(e) => setPick(Object.fromEntries(ab.map(({ s }) => [s.id, e.target.checked])))} /></th>{["Class", "Student", "Guardian mobile", "State"].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
      <tbody>{ab.map(({ s }) => <tr key={s.id} className="border-t border-ink-100"><td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${s.name}`} disabled={sent.has(`${date}|${s.id}`)} checked={!!pick[s.id]} onChange={(e) => setPick({ ...pick, [s.id]: e.target.checked })} /></td><td className="px-3 py-2">{s.program}-{s.section}-{s.roll}</td><td className="px-3 py-2 font-semibold">{s.name}</td><td className={`px-3 py-2 ${MOBILE.test(String(s.guardianMobile || "").trim()) ? "" : "text-crimson-600"}`}>{s.guardianMobile || "missing"}</td><td className="px-3 py-2">{sent.has(`${date}|${s.id}`) ? "Notice created" : "Not sent"}</td></tr>)}</tbody></table></div>
      <Button className="mt-4" disabled={busy || !sel.length} onClick={send}>Create notice for {sel.length}</Button></>)}</>);
}

export function AttendanceReportPage() {
  const { data, loading } = useCollections(["students", "dailyAttendance", "programs", "versions", "sections"]); const [f, setF] = useState({ program: "", version: "", section: "" }); const [from, setFrom] = useState(`${today().slice(0, 7)}-01`); const [to, setTo] = useState(today());
  if (loading) return <Loader />;
  const studs = (data.students || []).filter((s) => s.status === "Active" && f.program && s.program === f.program && (!f.version || s.version === f.version) && (!f.section || s.section === f.section)).sort((a, b) => a.section.localeCompare(b.section) || a.roll - b.roll);
  const rows = studs.map((s) => { const a = (data.dailyAttendance || []).filter((x) => x.studentId === s.id && x.date >= from && x.date <= to); const c = (k) => a.filter((x) => x.status === k).length; const days = a.length; const pres = c("Present") + c("Late"); return { id: s.id, roll: `${s.section}-${s.roll}`, name: s.name, days, present: pres, absent: c("Absent"), late: c("Late"), leave: c("Leave"), pct: days ? `${((pres / days) * 100).toFixed(1)}%` : "-" }; });
  return (<><PageHeader title="Attendance Report" subtitle="Present, absent and late days of each student" /><Card className="no-print mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]} requireProgram><div><label className="mb-1 block text-xs font-semibold text-ink-600">From</label><input type="date" className="w-full rounded-lg border border-ink-200 px-3 py-2.5 text-sm" value={from} onChange={(e) => setFrom(e.target.value)} /></div><div><label className="mb-1 block text-xs font-semibold text-ink-600">To</label><input type="date" className="w-full rounded-lg border border-ink-200 px-3 py-2.5 text-sm" value={to} onChange={(e) => setTo(e.target.value)} /></div></ClassBar></Card>
    {!f.program ? <NoteBox tone="info">Choose a class.</NoteBox> : <ReportTable title="Attendance report" subtitle={`Class ${f.program}, ${fmtDate(from)} to ${fmtDate(to)}`} filename={`attendance-${f.program}`} columns={[{ key: "roll", label: "Sec-Roll" }, { key: "name", label: "Name" }, { key: "days", label: "Days taken", align: "right" }, { key: "present", label: "Present", align: "right" }, { key: "absent", label: "Absent", align: "right" }, { key: "late", label: "Late", align: "right" }, { key: "leave", label: "Leave", align: "right" }, { key: "pct", label: "Present %", align: "right" }]} rows={rows} />}</>);
}

// ===================== LMS =====================
export function LibraryDeskPage() {
  const { data, loading } = useCollections(["books", "bookIssues", "students", "teachers"]); const toast = useToast();
  const [f, setF] = useState({ bookId: "", type: "Student", memberId: "", days: 14 }); const [rate, setRate] = useState(2); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const avail = data.books.filter((b) => Number(b.available) > 0); const open = data.bookIssues.filter((i) => i.status === "Issued");
  const bookName = (id) => { const b = data.books.find((x) => x.id === id); return b ? `${b.accession} - ${b.title}` : id; };
  const member = f.type === "Student" ? data.students.find((s) => s.id === f.memberId.trim()) : data.teachers.find((t) => t.id === f.memberId.trim());
  async function issue() {
    const book = data.books.find((b) => b.id === f.bookId); const days = Number(f.days);
    if (!book) { toast.push("Choose a book.", "error"); return; } if (!member) { toast.push(`No ${f.type.toLowerCase()} found with this ID.`, "error"); return; } if (!Number.isInteger(days) || days < 1 || days > 60) { toast.push("Days must be 1 to 60.", "error"); return; }
    if (Number(book.available) < 1) { toast.push("No copy is available.", "error"); return; }
    if (open.filter((i) => i.memberId === member.id).length >= 3) { toast.push("A member can keep at most 3 books.", "error"); return; }
    if (open.some((i) => i.memberId === member.id && i.bookId === book.id)) { toast.push("This member already has this book.", "error"); return; }
    setBusy(true); try { const due = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10); await api.create("bookIssues", { id: `BI-${Date.now().toString(36)}`, bookId: book.id, memberType: f.type, memberId: member.id, memberName: member.name, issueDate: today(), dueDate: due, returnDate: "", fine: 0, status: "Issued" }); await api.update("books", book.id, { available: Number(book.available) - 1 }, "Issued"); setF({ ...f, bookId: "", memberId: "" }); toast.push(`Issued to ${member.name}. Due ${fmtDate(due)}.`); } finally { setBusy(false); }
  }
  async function ret(i) {
    const late = Math.max(0, -daysLeft(i.dueDate)); const fine = late * Number(rate || 0); const book = data.books.find((b) => b.id === i.bookId);
    if (!window.confirm(`Return "${bookName(i.bookId)}"?${fine ? ` Fine: Tk ${fine} (${late} days late).` : ""}`)) return;
    await api.update("bookIssues", i.id, { returnDate: today(), fine, status: "Returned" }, "Returned"); if (book) await api.update("books", book.id, { available: Math.min(Number(book.copies), Number(book.available) + 1) }, "Returned"); toast.push(fine ? `Returned. Collect fine Tk ${fine}.` : "Returned.");
  }
  return (<><PageHeader title="Library Desk" subtitle="Issue and return books" />
    <Card className="mb-4" title="Issue a book"><div className="grid gap-3 sm:grid-cols-5"><div className="sm:col-span-2"><label className={ui.label}>Book</label><select className={ui.input} value={f.bookId} onChange={(e) => setF({ ...f, bookId: e.target.value })}><option value="">Choose</option>{avail.map((b) => <option key={b.id} value={b.id}>{b.accession} - {b.title} ({b.available})</option>)}</select></div>
      <div><label className={ui.label}>Member</label><select className={ui.input} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, memberId: "" })}><option>Student</option><option>Teacher</option></select></div>
      <div><label className={ui.label}>{f.type} ID</label><input className={ui.input} value={f.memberId} onChange={(e) => setF({ ...f, memberId: e.target.value })} /><p className="mt-1 text-xs text-ink-500">{member ? member.name : f.memberId ? "Not found" : ""}</p></div>
      <div><label className={ui.label}>Days</label><input type="number" min="1" max="60" className={ui.input} value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></div></div><Button className="mt-3" disabled={busy} onClick={issue}>Issue</Button></Card>
    <Card title={`Books out now (${open.length})`} actions={<label className="flex items-center gap-2 text-xs text-ink-600">Fine per late day (Tk)<input type="number" min="0" className={`${ui.input} w-20 py-1`} value={rate} onChange={(e) => setRate(e.target.value)} /></label>}>
      {open.length === 0 ? <p className="text-sm text-ink-500">No book is out.</p> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["Book", "Member", "Issued", "Due", "State", ""].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead><tbody>{open.map((i) => { const late = Math.max(0, -daysLeft(i.dueDate)); return <tr key={i.id} className="border-t border-ink-100"><td className="px-3 py-2">{bookName(i.bookId)}</td><td className="px-3 py-2">{i.memberName} ({i.memberId})</td><td className="px-3 py-2">{fmtDate(i.issueDate)}</td><td className="px-3 py-2">{fmtDate(i.dueDate)}</td><td className={`px-3 py-2 ${late ? "font-semibold text-crimson-600" : ""}`}>{late ? `${late} days late` : "On time"}</td><td className="px-3 py-2"><Button size="sm" variant="secondary" onClick={() => ret(i)}>Return</Button></td></tr>; })}</tbody></table></div>}</Card></>);
}
export function LibraryReportPage() {
  const { data, loading } = useCollections(["books", "bookIssues"]); const [rate, setRate] = useState(2);
  if (loading) return <Loader />;
  const rows = data.bookIssues.filter((i) => i.status === "Issued" && daysLeft(i.dueDate) < 0).map((i) => { const late = -daysLeft(i.dueDate); const b = data.books.find((x) => x.id === i.bookId); return { id: i.id, book: b ? `${b.accession} - ${b.title}` : i.bookId, member: `${i.memberName} (${i.memberId})`, due: fmtDate(i.dueDate), late, fine: money(late * Number(rate || 0)) }; }).sort((a, b) => b.late - a.late);
  return (<><PageHeader title="Overdue and Fines" subtitle="Books that should have been returned" /><div className="no-print mb-3"><label className={ui.label}>Fine per late day (Tk)</label><input type="number" min="0" className={`${ui.input} w-28`} value={rate} onChange={(e) => setRate(e.target.value)} /></div>
    <ReportTable title="Overdue books" subtitle={`As of ${fmtDate(today())}`} filename="overdue-books" columns={[{ key: "book", label: "Book" }, { key: "member", label: "Member" }, { key: "due", label: "Due date" }, { key: "late", label: "Days late", align: "right" }, { key: "fine", label: "Fine (Tk)", align: "right" }]} rows={rows} /></>);
}

// ===================== HRM =====================
export function AssignSchedulePage() {
  const { data, loading } = useCollections(["employees", "scheduleGroups", "departments"]); const toast = useToast(); const [dept, setDept] = useState(""); const [sel, setSel] = useState({}); const [bulk, setBulk] = useState("");
  if (loading) return <Loader />;
  const list = data.employees.filter((e) => e.status === "Active" && (!dept || e.department === dept)); const val = (e) => sel[e.id] ?? e.scheduleGroup ?? "";
  async function save() { const ch = list.filter((e) => sel[e.id] !== undefined && sel[e.id] !== e.scheduleGroup); if (!ch.length) { toast.push("Nothing changed.", "error"); return; } await api.upsertMany("employees", ch.map((e) => ({ id: e.id, scheduleGroup: sel[e.id] })), `Schedule group for ${ch.length} employees`); setSel({}); toast.push(`${ch.length} employees updated.`); }
  return (<><PageHeader title="Assign Schedule Group" subtitle="Which duty time each employee follows" />
    <Card className="mb-4"><div className="grid gap-3 sm:grid-cols-4"><div><label className={ui.label}>Department</label><select className={ui.input} value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All</option>{data.departments.map((d) => <option key={d.id}>{d.name}</option>)}</select></div>
      <div><label className={ui.label}>Give all shown employees</label><select className={ui.input} value={bulk} onChange={(e) => setBulk(e.target.value)}><option value="">Choose group</option>{data.scheduleGroups.map((g) => <option key={g.id}>{g.name}</option>)}</select></div><div className="flex items-end"><Button variant="secondary" disabled={!bulk} onClick={() => setSel(Object.fromEntries(list.map((e) => [e.id, bulk])))}>Apply to all shown</Button></div></div></Card>
    <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["ID", "Name", "Designation", "Check in", "Check out", "Schedule group"].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
      <tbody>{list.map((e) => { const g = data.scheduleGroups.find((x) => x.name === val(e)); return <tr key={e.id} className="border-t border-ink-100"><td className="px-3 py-2">{e.id}</td><td className="px-3 py-2 font-semibold">{e.name}</td><td className="px-3 py-2">{e.designation}</td><td className="px-3 py-2">{g?.checkIn || "-"}</td><td className="px-3 py-2">{g?.checkOut || "-"}</td><td className="px-3 py-2"><select aria-label={`Group of ${e.name}`} className={`${ui.input} w-48 py-1.5`} value={val(e)} onChange={(ev) => setSel({ ...sel, [e.id]: ev.target.value })}><option value="">-</option>{data.scheduleGroups.map((x) => <option key={x.id}>{x.name}</option>)}</select></td></tr>; })}</tbody></table></div>
    <Button className="mt-4" icon={FiSave} onClick={save}>Submit</Button></>);
}
const mins = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
export function StaffAttendancePage() {
  const { data, loading } = useCollections(["employees", "scheduleGroups", "staffAttendance", "holidays"]); const toast = useToast(); const [date, setDate] = useState(today()); const [rows, setRows] = useState({}); const [busy, setBusy] = useState(false);
  useEffect(() => { const m = {}; (data.staffAttendance || []).filter((a) => a.date === date).forEach((a) => { m[a.employeeId] = { in: a.checkIn || "", out: a.checkOut || "", st: a.status }; }); setRows(m); }, [data.staffAttendance, date]);
  if (loading) return <Loader />;
  const emps = data.employees.filter((e) => e.status === "Active"); const hol = data.holidays.find((h) => h.date === date);
  const calc = (e, r) => { const g = data.scheduleGroups.find((x) => x.name === e.scheduleGroup); if (r.st === "Absent" || r.st === "Leave") return { st: r.st, late: 0 }; if (!r.in) return { st: r.st || "Present", late: 0 }; const late = g ? Math.max(0, mins(r.in) - mins(g.checkIn) - Number(g.lateAfter || 0)) : 0; return { st: late > 0 ? "Late" : "Present", late }; };
  const set = (id, p) => setRows({ ...rows, [id]: { in: "", out: "", st: "Present", ...(rows[id] || {}), ...p } });
  async function save() {
    for (const e of emps) { const r = rows[e.id]; if (r?.in && r?.out && r.out < r.in) { toast.push(`${e.name}: check out is before check in.`, "error"); return; } }
    const recs = emps.filter((e) => rows[e.id]).map((e) => { const r = rows[e.id]; const c = calc(e, r); return { id: `${date}|${e.id}`, date, employeeId: e.id, checkIn: r.in, checkOut: r.out, status: c.st, lateMinutes: c.late }; });
    if (!recs.length) { toast.push("Enter at least one row.", "error"); return; } setBusy(true); try { await api.upsertMany("staffAttendance", recs, `Staff attendance ${date}`); toast.push(`Saved ${recs.length} rows.`); } finally { setBusy(false); }
  }
  return (<><PageHeader title="Staff Attendance" subtitle="Check in and check out of employees" note="Late is worked out from the employee's schedule group (check in time plus the late-after minutes). Choose Absent or Leave to skip the times." />
    <div className="mb-3"><label className={ui.label}>Date</label><input type="date" className={`${ui.input} w-48`} value={date} max={today()} onChange={(e) => setDate(e.target.value)} />{hol && <span className="ml-3 text-sm font-semibold text-amber-700">Holiday: {hol.title}</span>}</div>
    <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["ID", "Name", "Group", "Status", "Check in", "Check out", "Result"].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
      <tbody>{emps.map((e) => { const r = rows[e.id] || { in: "", out: "", st: "" }; const c = rows[e.id] ? calc(e, r) : null; return <tr key={e.id} className="border-t border-ink-100"><td className="px-3 py-2">{e.id}</td><td className="px-3 py-2 font-semibold">{e.name}</td><td className="px-3 py-2 text-xs text-ink-500">{e.scheduleGroup}</td>
        <td className="px-3 py-2"><select aria-label={`Status of ${e.name}`} className={`${ui.input} w-28 py-1.5`} value={r.st || ""} onChange={(ev) => set(e.id, { st: ev.target.value })}><option value="">-</option><option>Present</option><option>Absent</option><option>Leave</option></select></td>
        <td className="px-3 py-2"><input type="time" aria-label={`Check in ${e.name}`} disabled={r.st === "Absent" || r.st === "Leave"} className={`${ui.input} w-32 py-1.5`} value={r.in || ""} onChange={(ev) => set(e.id, { in: ev.target.value, st: r.st || "Present" })} /></td><td className="px-3 py-2"><input type="time" aria-label={`Check out ${e.name}`} disabled={r.st === "Absent" || r.st === "Leave"} className={`${ui.input} w-32 py-1.5`} value={r.out || ""} onChange={(ev) => set(e.id, { out: ev.target.value })} /></td><td className={`px-3 py-2 text-xs font-semibold ${c?.st === "Late" ? "text-amber-700" : c?.st === "Absent" ? "text-crimson-600" : "text-emerald-700"}`}>{c ? `${c.st}${c.late ? ` (${c.late} min)` : ""}` : "-"}</td></tr>; })}</tbody></table></div>
    <Button className="mt-4" icon={FiSave} disabled={busy} onClick={save}>Save</Button></>);
}

// ===================== PMS =====================
function payrollRows(data, month) {
  const dim = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  return data.employees.filter((e) => e.status === "Active").map((e) => {
    const s = data.salaryStructures.find((x) => x.employeeId === e.id); if (!s) return null;
    const basic = Number(s.basic) || 0; const allow = Math.round(basic * (Number(s.houseRentPct) || 0) / 100) + (Number(s.medical) || 0) + (Number(s.conveyance) || 0);
    const absent = (data.staffAttendance || []).filter((a) => a.employeeId === e.id && a.date.startsWith(month) && a.status === "Absent").length; const absentDed = Math.round(basic / dim * absent);
    const ded = Math.round(basic * (Number(s.pfPct) || 0) / 100) + (Number(s.taxMonthly) || 0);
    return { id: `PS-${month}-${e.id}`, month, employeeId: e.id, name: e.name, basic, allowances: allow, deductions: ded, absentDays: absent, absentDeduction: absentDed, net: basic + allow - ded - absentDed };
  }).filter(Boolean);
}
export function PayrollPage() {
  const { data, loading } = useCollections(["employees", "salaryStructures", "staffAttendance", "payslips"]); const toast = useToast(); const [month, setMonth] = useState(today().slice(0, 7)); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const rows = payrollRows(data, month); const have = new Map(data.payslips.filter((p) => p.month === month).map((p) => [p.id, p]));
  async function gen() {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { toast.push("Month must look like 2026-11.", "error"); return; }
    const todo = rows.filter((r) => have.get(r.id)?.status !== "Paid"); if (!todo.length) { toast.push("All payslips of this month are already paid.", "error"); return; }
    setBusy(true); try { await api.upsertMany("payslips", todo.map((r) => ({ id: r.id, month, employeeId: r.employeeId, basic: r.basic, allowances: r.allowances, deductions: r.deductions, absentDeduction: r.absentDeduction, net: r.net, status: have.get(r.id)?.status || "Draft" })), `Payroll ${month} (${todo.length})`); toast.push(`${todo.length} payslips created or refreshed. Paid ones were not touched.`); } finally { setBusy(false); }
  }
  async function mark(status) { const list = rows.map((r) => have.get(r.id)).filter((p) => p && p.status !== "Paid" && (status === "Paid" ? p.status === "Approved" : true)); if (!list.length) { toast.push(status === "Paid" ? "Approve the payslips first." : "Create the payslips first.", "error"); return; } await api.upsertMany("payslips", list.map((p) => ({ id: p.id, status })), `Payslips ${status} ${month}`); toast.push(`${list.length} payslips ${status.toLowerCase()}.`); }
  const sum = (k) => rows.reduce((t, r) => t + r[k], 0);
  return (<><PageHeader title="Run Payroll" subtitle="Monthly salary of every employee" note="Net pay = basic + house rent + medical + conveyance - provident fund - tax - absent days (basic / days in month x absent days from Staff Attendance)." />
    <Card className="no-print mb-4"><div className="flex flex-wrap items-end gap-3"><div><label className={ui.label}>Month</label><input type="month" className={`${ui.input} w-48`} value={month} onChange={(e) => setMonth(e.target.value)} /></div><Button disabled={busy} onClick={gen}>Create payslips</Button><Button variant="secondary" onClick={() => mark("Approved")}>Approve all</Button><Button variant="secondary" onClick={() => mark("Paid")}>Mark approved as paid</Button></div></Card>
    <ReportTable title="Salary sheet" subtitle={month} filename={`payroll-${month}`} wide columns={[{ key: "empId", label: "ID" }, { key: "name", label: "Name" }, { key: "basic", label: "Basic", align: "right" }, { key: "allow", label: "Allowances", align: "right" }, { key: "ded", label: "Deductions", align: "right" }, { key: "abs", label: "Absent days", align: "right" }, { key: "absDed", label: "Absent deduction", align: "right" }, { key: "net", label: "Net pay", align: "right" }, { key: "st", label: "Payslip" }]}
      rows={[...rows.map((r) => ({ id: r.id, empId: r.employeeId, name: r.name, basic: money(r.basic), allow: money(r.allowances), ded: money(r.deductions), abs: r.absentDays, absDed: money(r.absentDeduction), net: money(r.net), st: have.get(r.id)?.status || "Not created" })), { id: "t", name: "Total", basic: money(sum("basic")), allow: money(sum("allowances")), ded: money(sum("deductions")), absDed: money(sum("absentDeduction")), net: money(sum("net")), _bold: true }]} /></>);
}
export function PayrollReportPage() {
  const { data, loading } = useCollections(["payslips", "employees"]); const [month, setMonth] = useState(""); if (loading) return <Loader />;
  const months = [...new Set(data.payslips.map((p) => p.month))].sort().reverse(); const m = month || months[0] || ""; const list = data.payslips.filter((p) => p.month === m);
  const tot = list.reduce((t, p) => t + Number(p.net || 0), 0);
  return (<><PageHeader title="Payroll Report" subtitle="Salary paid and to be paid" /><div className="no-print mb-3"><label className={ui.label}>Month</label><select className={`${ui.input} w-48`} value={m} onChange={(e) => setMonth(e.target.value)}>{months.map((x) => <option key={x}>{x}</option>)}</select></div>
    <ReportTable title="Payroll report" subtitle={m} filename={`payroll-report-${m}`} columns={[{ key: "emp", label: "Employee" }, { key: "basic", label: "Basic", align: "right" }, { key: "al", label: "Allowances", align: "right" }, { key: "de", label: "Deductions", align: "right" }, { key: "net", label: "Net", align: "right" }, { key: "st", label: "Status" }]} rows={[...list.map((p) => ({ id: p.id, emp: `${data.employees.find((e) => e.id === p.employeeId)?.name || p.employeeId} (${p.employeeId})`, basic: money(p.basic), al: money(p.allowances), de: money(Number(p.deductions) + Number(p.absentDeduction || 0)), net: money(p.net), st: p.status })), { id: "t", emp: "Total", net: money(tot), _bold: true }]} /></>);
}

// ===================== IMS =====================
export function StockSummaryPage() {
  const { data, loading } = useCollections(["inventoryItems", "stockMoves"]); if (loading) return <Loader />;
  const rows = data.inventoryItems.map((it) => { const mv = data.stockMoves.filter((m) => m.itemId === it.id); const inn = mv.filter((m) => m.type === "In").reduce((t, m) => t + Number(m.qty || 0), 0); const out = mv.filter((m) => m.type === "Out").reduce((t, m) => t + Number(m.qty || 0), 0); const lastRate = [...mv].filter((m) => m.type === "In" && Number(m.rate)).sort((a, b) => b.date.localeCompare(a.date))[0]?.rate || 0; const bal = inn - out; return { id: it.id, code: it.code, name: it.name, cat: it.category, unit: it.unit, inn, out, bal, value: money(bal * Number(lastRate)), state: bal < 0 ? "Check entries" : bal <= Number(it.reorderLevel || 0) ? "Reorder" : "OK" }; });
  return (<><PageHeader title="Stock Summary" subtitle="What is in the store now" /><p className="mb-3 text-sm text-ink-600">{rows.filter((r) => r.state !== "OK").length} item(s) need attention.</p>
    <ReportTable title="Stock summary" subtitle={`As of ${fmtDate(today())}`} filename="stock-summary" columns={[{ key: "code", label: "Code" }, { key: "name", label: "Item" }, { key: "cat", label: "Category" }, { key: "unit", label: "Unit" }, { key: "inn", label: "In", align: "right" }, { key: "out", label: "Out", align: "right" }, { key: "bal", label: "Balance", align: "right" }, { key: "value", label: "Value (Tk)", align: "right" }, { key: "state", label: "State" }]} rows={rows} /></>);
}

// ===================== FAMS =====================
const DEBIT_NORMAL = ["Asset", "Expense"];
function balances(data) { const m = new Map(data.accounts.map((a) => [a.code, { ...a, dr: 0, cr: 0 }])); data.vouchers.filter((v) => v.status === "Posted").forEach((v) => { if (m.has(v.debit)) m.get(v.debit).dr += Number(v.amount || 0); if (m.has(v.credit)) m.get(v.credit).cr += Number(v.amount || 0); }); return [...m.values()].sort((a, b) => a.code.localeCompare(b.code)); }
export function LedgerPage() {
  const { data, loading } = useCollections(["accounts", "vouchers"]); const [code, setCode] = useState(""); if (loading) return <Loader />;
  const acc = data.accounts.find((a) => a.code === code) || data.accounts[0]; if (!acc) return <NoteBox tone="info">No accounts yet.</NoteBox>;
  let bal = 0; const rows = data.vouchers.filter((v) => v.status === "Posted" && (v.debit === acc.code || v.credit === acc.code)).sort((a, b) => a.date.localeCompare(b.date) || a.no.localeCompare(b.no)).map((v) => { const dr = v.debit === acc.code ? Number(v.amount) : 0; const cr = v.credit === acc.code ? Number(v.amount) : 0; bal += DEBIT_NORMAL.includes(acc.type) ? dr - cr : cr - dr; return { id: v.id, date: fmtDate(v.date), no: v.no, nar: v.narration, dr: dr ? money(dr) : "", cr: cr ? money(cr) : "", bal: money(bal) }; });
  return (<><PageHeader title="Ledger" subtitle="Every voucher of one account" /><div className="no-print mb-3"><label className={ui.label}>Account</label><select className={`${ui.input} w-80`} value={acc.code} onChange={(e) => setCode(e.target.value)}>{data.accounts.map((a) => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}</select></div>
    <ReportTable title={`Ledger: ${acc.code} ${acc.name}`} subtitle={acc.type} filename={`ledger-${acc.code}`} columns={[{ key: "date", label: "Date" }, { key: "no", label: "Voucher" }, { key: "nar", label: "Narration" }, { key: "dr", label: "Debit", align: "right" }, { key: "cr", label: "Credit", align: "right" }, { key: "bal", label: "Balance", align: "right" }]} rows={rows} /></>);
}
export function TrialBalancePage() {
  const { data, loading } = useCollections(["accounts", "vouchers"]); if (loading) return <Loader />;
  const b = balances(data); const dr = b.reduce((t, a) => t + a.dr, 0); const cr = b.reduce((t, a) => t + a.cr, 0);
  return (<><PageHeader title="Trial Balance" subtitle="Total debit and credit of every account" />{dr !== cr && <NoteBox tone="warning" className="mb-3">Debit and credit differ by Tk {money(Math.abs(dr - cr))}. Check the vouchers.</NoteBox>}
    <ReportTable title="Trial balance" subtitle={`As of ${fmtDate(today())}`} filename="trial-balance" columns={[{ key: "code", label: "Code" }, { key: "name", label: "Account" }, { key: "type", label: "Type" }, { key: "dr", label: "Debit", align: "right" }, { key: "cr", label: "Credit", align: "right" }]} rows={[...b.filter((a) => a.dr || a.cr).map((a) => ({ id: a.code, code: a.code, name: a.name, type: a.type, dr: money(a.dr), cr: money(a.cr) })), { id: "t", name: "Total", dr: money(dr), cr: money(cr), _bold: true }]} /></>);
}
export function IncomeStatementPage() {
  const { data, loading } = useCollections(["accounts", "vouchers", "budgets"]); if (loading) return <Loader />;
  const b = balances(data); const inc = b.filter((a) => a.type === "Income"); const exp = b.filter((a) => a.type === "Expense"); const net = (a) => (a.type === "Income" ? a.cr - a.dr : a.dr - a.cr);
  const bud = (code) => data.budgets.find((x) => x.accountCode === code)?.amount; const ti = inc.reduce((t, a) => t + net(a), 0); const te = exp.reduce((t, a) => t + net(a), 0);
  const line = (a) => ({ id: a.code, name: `${a.code} ${a.name}`, amt: money(net(a)), bud: bud(a.code) ? money(bud(a.code)) : "-" });
  return (<><PageHeader title="Income and Expenditure" subtitle="Surplus or deficit from posted vouchers" /><ReportTable title="Income and expenditure statement" subtitle={`As of ${fmtDate(today())}`} filename="income-expenditure" columns={[{ key: "name", label: "Account" }, { key: "amt", label: "Amount (Tk)", align: "right" }, { key: "bud", label: "Budget (Tk)", align: "right" }]}
    rows={[{ id: "h1", name: "INCOME", _bold: true }, ...inc.map(line), { id: "ti", name: "Total income", amt: money(ti), _bold: true }, { id: "h2", name: "EXPENDITURE", _bold: true }, ...exp.map(line), { id: "te", name: "Total expenditure", amt: money(te), _bold: true }, { id: "n", name: ti >= te ? "Surplus" : "Deficit", amt: money(Math.abs(ti - te)), _bold: true }]} /></>);
}

// ===================== CRMS =====================
export function TeacherRoutinePage() {
  const { data, loading } = useCollections(["routines", "teachers", "courses", "substitutions"]); const { user } = useAuth(); const [tid, setTid] = useState(user.teacherId || ""); if (loading) return <Loader />;
  const id = tid || data.teachers[0]?.id; const t = data.teachers.find((x) => x.id === id); const cname = (c) => data.courses.find((x) => x.code === c)?.name || c;
  const cells = {}; let maxP = 0; data.routines.forEach((r) => Object.entries(r.slots || {}).forEach(([k, s]) => { if (s.teacherId !== id) return; const [d, n] = k.split("|"); cells[`${d}|${n}`] = { text: `${r.program}-${r.section} ${cname(s.courseCode)}`, time: r.periods?.[Number(n) - 1] }; maxP = Math.max(maxP, Number(n)); }));
  const subs = data.substitutions.filter((s) => s.substituteTeacher === id && s.date >= today());
  return (<><PageHeader title="Teacher Routine" subtitle={t ? `Weekly periods of ${t.name}` : ""} />
    <div className="no-print mb-3"><label className={ui.label}>Teacher</label><select className={`${ui.input} w-72`} value={id} onChange={(e) => setTid(e.target.value)}>{data.teachers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    {maxP === 0 ? <NoteBox tone="info">No period of this teacher in any class routine yet. Make the class routines first.</NoteBox> : <div className="overflow-x-auto"><table className="min-w-full border border-ink-200 bg-white text-xs"><thead><tr><th className="border border-ink-200 bg-ink-50 px-2 py-2">Period</th>{DAYS.map((d) => <th key={d} className="border border-ink-200 bg-ink-50 px-2 py-2">{d}</th>)}</tr></thead>
      <tbody>{Array.from({ length: maxP }, (_, i) => <tr key={i}><td className="border border-ink-200 px-2 py-2 font-semibold">{i + 1}</td>{DAYS.map((d) => { const c = cells[`${d}|${i + 1}`]; return <td key={d} className={`border border-ink-200 px-2 py-2 ${c ? "bg-brand-50 font-semibold text-ink-900" : "text-ink-300"}`}>{c ? c.text : "-"}{c?.time && <span className="block font-normal text-ink-500">{c.time.start}-{c.time.end}</span>}</td>; })}</tr>)}</tbody></table></div>}
    {subs.length > 0 && <Card className="mt-4" title="Substitute duties"><ul className="text-sm">{subs.map((s) => <li key={s.id}>{fmtDate(s.date)}: Class {s.program}-{s.section}, period {s.period}</li>)}</ul></Card>}</>);
}
