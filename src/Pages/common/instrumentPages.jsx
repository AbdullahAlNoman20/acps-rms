import { useMemo, useState } from "react";
import { FiPrinter } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useSchool } from "../../Components/hooks/useSchool";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { fmtDate, today } from "../../Components/utils/format";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import ClassBar from "../../Components/Shared/ClassBar";
import SchoolHeader from "../../Components/Shared/SchoolHeader";

const avoid = { breakInside: "avoid", pageBreakInside: "avoid" };
const NEED_CLASS = <NoteBox tone="info">Choose a class (and section) to see the students.</NoteBox>;
function useClassStudents(extra = []) {
  const col = useCollections(["students", "programs", "versions", "sections", "groups", "sessions", ...extra]);
  const [f, setF] = useState({ program: "", version: "", section: "" });
  const list = useMemo(() => (col.data.students || []).filter((s) => s.status === "Active" && f.program && s.program === f.program && (!f.version || s.version === f.version) && (!f.section || s.section === f.section)).sort((a, b) => a.section.localeCompare(b.section) || a.roll - b.roll), [col.data.students, f]);
  return { ...col, f, setF, list };
}
const Photo = ({ s, cls = "h-20 w-16" }) => (s.photo ? <img src={s.photo} alt="" className={`${cls} rounded border border-ink-200 object-cover`} /> : <span className={`${cls} flex items-center justify-center rounded border border-dashed border-ink-300 text-[10px] text-ink-400`}>Photo</span>);
const Sign = ({ src, label }) => (<div className="text-center text-[11px]"><div className="h-8">{src && <img src={src} alt="" className="mx-auto h-8 object-contain" />}</div><p className="border-t border-ink-400 pt-0.5">{label}</p></div>);

export function IdCardPage() {
  const { data, loading, f, setF, list } = useClassStudents(); const sc = useSchool();
  if (loading) return <Loader />;
  return (<><PageHeader title="ID Card" subtitle="Student identity cards, 10 on an A4 page" actions={<Button icon={FiPrinter} disabled={!list.length} onClick={() => window.print()}>Print {list.length}</Button>} />
    <Card className="no-print mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]} requireProgram /><p className="mt-2 text-xs text-ink-500">Add a photo for each student in Student Info - Details. The card is valid until 31 December of the session.</p></Card>
    {!list.length ? NEED_CLASS : <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-2">{list.map((s) => (
      <div key={s.id} style={avoid} className="rounded-lg border-2 border-brand-600 bg-white p-2 text-[11px]">
        <div className="flex items-center gap-2 border-b border-ink-200 pb-1"><img src={sc.logoSrc} alt="" className="h-8 w-8 object-contain" /><div className="leading-tight"><p className="text-[11px] font-bold text-ink-900">{sc.name}</p><p className="text-[9px] text-ink-500">{sc.address}</p></div></div>
        <div className="mt-2 flex gap-2"><Photo s={s} /><div className="min-w-0 leading-snug"><p className="truncate text-xs font-bold text-ink-900">{s.name}</p><p>ID: <b>{s.id}</b></p><p>Class {s.program}-{s.section} ({s.version}), Roll {s.roll}</p><p>Shift: {s.shift} | Session: {s.session}</p><p>Guardian: {s.guardianMobile || "-"}</p><p>Blood group: {s.custom?.cf_blood || "-"}</p></div></div>
        <div className="mt-1 flex items-end justify-between"><span className="text-[9px] text-ink-500">Valid until 31 Dec {s.session}</span><Sign src={sc.principalSign} label="Principal" /></div></div>))}</div>}</>);
}

export function AdmitCardPage() {
  const { data, loading, f, setF, list } = useClassStudents(["exams", "examRoutines", "courses", "markDistributions"]); const sc = useSchool(); const [examId, setExamId] = useState("");
  if (loading) return <Loader />;
  const exams = data.exams.filter((e) => e.status !== "board" && e.status !== "published"); const exam = exams.find((e) => e.id === examId) || exams[0];
  const cn = (c) => data.courses.find((x) => x.code === c)?.name || c;
  const routine = (s) => { const r = (data.examRoutines || []).filter((x) => x.examId === exam?.id && x.program === s.program && (!x.version || x.version === s.version)); if (r.length) return r.map((x) => ({ date: x.date, time: x.time, name: cn(x.courseCode), room: x.room })); const d = data.markDistributions.find((m) => m.programs.includes(s.program) && (m.group === "General" || m.group === s.group)); return (d?.courses || []).filter((c) => c.examDate).map((c) => ({ date: c.examDate, time: c.examTime, name: c.name, room: "" })); };
  return (<><PageHeader title="Admit Card" subtitle="Exam admit card of each student" actions={<Button icon={FiPrinter} disabled={!list.length} onClick={() => window.print()}>Print {list.length}</Button>} />
    <Card className="no-print mb-4"><div className="grid gap-3 sm:grid-cols-4"><div><label className={ui.label}>Exam</label><select className={ui.input} value={exam?.id || ""} onChange={(e) => setExamId(e.target.value)}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div><div className="sm:col-span-3"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]} requireProgram /></div></div><p className="mt-2 text-xs text-ink-500">Dates come from the Exam Routine list (CRMS) or from the exam date typed in Mark Distribution.</p></Card>
    {!list.length ? NEED_CLASS : list.map((s) => { const rt = routine(s).sort((a, b) => String(a.date).localeCompare(String(b.date))); return (
      <div key={s.id} style={{ ...avoid, breakAfter: "auto" }} className="mb-4 rounded-xl border border-ink-300 bg-white p-4 print:mb-3">
        <SchoolHeader compact title={`ADMIT CARD - ${exam?.name || ""}`} />
        <div className="flex gap-3 text-sm"><Photo s={s} /><div className="grid flex-1 gap-x-6 sm:grid-cols-2"><p>Name: <b>{s.name}</b></p><p>Student ID: <b>{s.id}</b></p><p>Class: <b>{s.program}-{s.section}</b> ({s.version}{s.group !== "General" ? `, ${s.group}` : ""})</p><p>Roll: <b>{s.roll}</b></p><p>Shift: {s.shift}</p><p>Session: {s.session}</p></div></div>
        {rt.length ? <table className="mt-3 w-full border-collapse text-xs"><thead><tr>{["Date", "Time", "Subject", "Room"].map((h) => <th key={h} className="border border-ink-300 bg-ink-50 px-2 py-1 text-left">{h}</th>)}</tr></thead><tbody>{rt.map((r, i) => <tr key={i}><td className="border border-ink-300 px-2 py-1">{fmtDate(r.date)}</td><td className="border border-ink-300 px-2 py-1">{r.time || "-"}</td><td className="border border-ink-300 px-2 py-1">{r.name}</td><td className="border border-ink-300 px-2 py-1">{r.room || "-"}</td></tr>)}</tbody></table> : <p className="mt-3 text-xs text-amber-700">Exam routine is not set for this class yet.</p>}
        <p className="mt-2 text-[10px] text-ink-500">Bring this card every day. Be in the room 15 minutes before the exam starts. Mobile phones are not allowed.</p>
        <div className="mt-3 grid grid-cols-3 gap-6"><Sign label="Class Teacher" /><Sign label="Guardian" /><Sign src={sc.principalSign} label="Principal" /></div></div>); })}</>);
}

export function SeatPlanPage() {
  const col = useCollections(["students", "programs", "exams", "rooms"]); const [examId, setExamId] = useState(""); const [progs, setProgs] = useState({});
  const { data, loading } = col;
  const exams = (data.exams || []).filter((e) => e.status !== "board"); const exam = exams.find((e) => e.id === examId) || exams[0];
  const chosen = Object.keys(progs).filter((p) => progs[p]); const use = chosen.length ? chosen : exam?.programs || [];
  const plan = useMemo(() => {
    const order = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
    const studs = (data.students || []).filter((s) => s.status === "Active" && use.includes(s.program)).sort((a, b) => order.indexOf(a.program) - order.indexOf(b.program) || a.roll - b.roll);
    const rooms = [...(data.rooms || [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); const out = []; let i = 0;
    rooms.forEach((r) => { const seats = studs.slice(i, i + Number(r.capacity || 0)); i += seats.length; if (seats.length) out.push({ room: r, seats }); });
    return { out, left: studs.length - i, total: studs.length };
  }, [data.students, data.rooms, use.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <Loader />;
  return (<><PageHeader title="Seat Plan" subtitle="Rooms and seat numbers for an exam" actions={<Button icon={FiPrinter} onClick={() => window.print()}>Print</Button>} note="Students are placed in order of class and roll. Room sizes are set in Rooms (CRMS)." />
    <Card className="no-print mb-4"><div className="grid gap-3 sm:grid-cols-3"><div><label className={ui.label}>Exam</label><select className={ui.input} value={exam?.id || ""} onChange={(e) => { setExamId(e.target.value); setProgs({}); }}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
      <div className="sm:col-span-2"><p className={ui.label}>Classes</p><div className="flex flex-wrap gap-2">{data.programs.map((p) => <label key={p.name} className="flex items-center gap-1 rounded-lg border border-ink-200 px-2 py-1 text-xs"><input type="checkbox" checked={chosen.length ? !!progs[p.name] : (exam?.programs || []).includes(p.name)} onChange={(e) => setProgs({ ...(chosen.length ? progs : Object.fromEntries((exam?.programs || []).map((x) => [x, true]))), [p.name]: e.target.checked })} />{p.name}</label>)}</div></div></div></Card>
    {plan.left > 0 && <NoteBox tone="warning" className="mb-3">{plan.left} of {plan.total} students have no seat. Add rooms or increase the seats in Rooms.</NoteBox>}
    {plan.out.map(({ room, seats }) => (<div key={room.id} style={{ breakAfter: "page", pageBreakAfter: "always" }} className="mb-4 rounded-xl border border-ink-200 bg-white p-4 print:mb-0 print:border-0"><SchoolHeader compact title={`Seat plan - ${room.name}`} subtitle={`${exam?.name || ""} (${room.building || ""}) - ${seats.length} seats`} />
      <table className="w-full border-collapse text-xs"><thead><tr>{["Seat", "Class", "Roll", "Student ID", "Name", "Signature"].map((h) => <th key={h} className="border border-ink-300 bg-ink-50 px-2 py-1 text-left">{h}</th>)}</tr></thead><tbody>{seats.map((s, i) => <tr key={s.id}><td className="border border-ink-300 px-2 py-1">{i + 1}</td><td className="border border-ink-300 px-2 py-1">{s.program}-{s.section}</td><td className="border border-ink-300 px-2 py-1">{s.roll}</td><td className="border border-ink-300 px-2 py-1">{s.id}</td><td className="border border-ink-300 px-2 py-1">{s.name}</td><td className="border border-ink-300 px-2 py-1" /></tr>)}</tbody></table></div>))}</>);
}

// Testimonial and Transfer Certificate share one page; every issued certificate gets a number in the log.
function Certificate({ kind }) {
  const { data, loading } = useCollections(["students", "certificates"]); const sc = useSchool(); const toast = useToast();
  const [q, setQ] = useState(""); const [id, setId] = useState(""); const [x, setX] = useState({ character: "good moral character", result: "", reason: "Guardian's request", leaving: today(), dues: "Yes", conduct: "Good", markLeft: true }); const [issued, setIssued] = useState("");
  if (loading) return <Loader />;
  const s = data.students.find((t) => t.id === id); const isTc = kind === "tc"; const male = s?.gender !== "Female";
  const find = () => { const hit = data.students.find((t) => t.id === q.trim()) || data.students.find((t) => t.name.toLowerCase() === q.trim().toLowerCase()); if (!hit) toast.push("No student found.", "error"); else { setId(hit.id); setIssued(""); } };
  async function issue() {
    if (!s) return; if (isTc && !x.leaving) { toast.push("Choose the date of leaving.", "error"); return; }
    const year = new Date().getFullYear(); const seq = (data.certificates || []).filter((c) => c.type === kind && String(c.no).includes(`-${year}-`)).length + 1; const no = `${isTc ? "TC" : "TS"}-${year}-${String(seq).padStart(3, "0")}`;
    await api.create("certificates", { id: no, no, type: kind, studentId: s.id, studentName: s.name, date: today(), by: "IT Head", detail: isTc ? x.reason : x.character });
    if (isTc && x.markLeft) await api.update("students", s.id, { status: "Transferred" }, `Transfer certificate ${no}`);
    setIssued(no); toast.push(`Certificate ${no} saved. Press Print.`);
  }
  return (<><PageHeader title={isTc ? "Transfer Certificate" : "Testimonial"} subtitle="Find a student, fill the details, issue and print" />
    <Card className="no-print mb-4"><div className="flex flex-wrap items-end gap-2"><div className="min-w-[14rem] flex-1"><label className={ui.label}>Student ID or name</label><input className={ui.input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && find()} /></div><Button onClick={find}>Find</Button></div>
      {s && <div className="mt-3 grid gap-3 sm:grid-cols-3">{isTc ? <><div><label className={ui.label}>Reason for leaving</label><input className={ui.input} maxLength={100} value={x.reason} onChange={(e) => setX({ ...x, reason: e.target.value })} /></div><div><label className={ui.label}>Date of leaving</label><input type="date" className={ui.input} value={x.leaving} onChange={(e) => setX({ ...x, leaving: e.target.value })} /></div><div><label className={ui.label}>All dues cleared?</label><select className={ui.input} value={x.dues} onChange={(e) => setX({ ...x, dues: e.target.value })}><option>Yes</option><option>No</option></select></div><div><label className={ui.label}>Conduct</label><input className={ui.input} maxLength={40} value={x.conduct} onChange={(e) => setX({ ...x, conduct: e.target.value })} /></div><label className="flex items-center gap-2 text-sm text-ink-700 sm:col-span-2"><input type="checkbox" checked={x.markLeft} onChange={(e) => setX({ ...x, markLeft: e.target.checked })} /> Mark the student as Transferred when issued</label></> : <><div className="sm:col-span-2"><label className={ui.label}>Character</label><input className={ui.input} maxLength={100} value={x.character} onChange={(e) => setX({ ...x, character: e.target.value })} /></div><div><label className={ui.label}>Result (optional, e.g. GPA 4.80)</label><input className={ui.input} maxLength={60} value={x.result} onChange={(e) => setX({ ...x, result: e.target.value })} /></div></>}
        <div className="flex items-end gap-2 sm:col-span-3"><Button onClick={issue}>Issue certificate</Button><Button variant="secondary" icon={FiPrinter} disabled={!issued} onClick={() => window.print()}>Print</Button></div></div>}</Card>
    {!s ? <NoteBox tone="info">Search a student to start.</NoteBox> : (
      <div className="print-sheet mx-auto max-w-3xl rounded-xl border-2 border-double border-ink-400 bg-white p-8 text-sm leading-7">
        <SchoolHeader />
        <p className="my-3 text-center text-lg font-bold tracking-wide text-ink-900">{isTc ? "TRANSFER CERTIFICATE" : "TESTIMONIAL"}</p>
        <p className="mb-4 flex justify-between text-xs text-ink-600"><span>No: {issued || "(not issued yet)"}</span><span>Date: {fmtDate(today())}</span></p>
        {isTc ? <p>This is to certify that <b>{s.name}</b>, {male ? "son" : "daughter"} of <b>{s.father || "..........."}</b> and <b>{s.mother || "..........."}</b>, Student ID <b>{s.id}</b>, was a student of this school in Class <b>{s.program}</b> ({s.version}), Section {s.section}, Roll {s.roll}, session {s.session}. Date of birth: {s.dob ? fmtDate(s.dob) : "..........."}. {male ? "He" : "She"} left the school on <b>{fmtDate(x.leaving)}</b> for the reason: {x.reason}. All dues {x.dues === "Yes" ? "have been cleared" : "are NOT cleared"}. {male ? "His" : "Her"} conduct was <b>{x.conduct}</b>. {male ? "He" : "She"} is free to take admission to another school.</p>
          : <p>This is to certify that <b>{s.name}</b>, {male ? "son" : "daughter"} of <b>{s.father || "..........."}</b> and <b>{s.mother || "..........."}</b>, Student ID <b>{s.id}</b>, is a student of this school, studying in Class <b>{s.program}</b> ({s.version}), Section {s.section}, Roll {s.roll}, session {s.session}. Date of birth: {s.dob ? fmtDate(s.dob) : "..........."}.{x.result ? ` ${male ? "His" : "Her"} latest result is ${x.result}.` : ""} To the best of my knowledge {male ? "he" : "she"} bears <b>{x.character}</b>. I wish {male ? "him" : "her"} every success in life.</p>}
        <div className="mt-14 grid grid-cols-2 gap-10"><Sign label="Class Teacher" /><Sign src={sc.principalSign} label={`${sc.principal}, Principal`} /></div></div>)}</>);
}
export const TestimonialPage = () => <Certificate kind="testimonial" />;
export const TransferCertificatePage = () => <Certificate kind="tc" />;

export function TransportCardPage() {
  const { data, loading, f, setF, list } = useClassStudents(["transportAssign", "transportRoutes"]); const sc = useSchool();
  if (loading) return <Loader />;
  const rows = list.map((s) => ({ s, a: (data.transportAssign || []).find((t) => t.studentId === s.id) })).filter((x) => x.a);
  return (<><PageHeader title="Transport ID Card" subtitle="Bus card of students who use school transport" actions={<Button icon={FiPrinter} disabled={!rows.length} onClick={() => window.print()}>Print {rows.length}</Button>} />
    <Card className="no-print mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]} requireProgram /></Card>
    {!rows.length ? NEED_CLASS : <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">{rows.map(({ s, a }) => { const r = data.transportRoutes.find((x) => x.id === a.routeId); return (
      <div key={s.id} style={avoid} className="rounded-lg border-2 border-amber-500 bg-white p-2 text-[11px]"><div className="flex items-center gap-2 border-b border-ink-200 pb-1"><img src={sc.logoSrc} alt="" className="h-7 w-7 object-contain" /><p className="text-[11px] font-bold">{sc.name} - Transport</p></div>
        <div className="mt-2 flex gap-2"><Photo s={s} cls="h-16 w-14" /><div className="leading-snug"><p className="text-xs font-bold">{s.name}</p><p>ID {s.id} | Class {s.program}-{s.section}</p><p>Route: <b>{r?.name || "-"}</b></p><p>Stop: {a.stop || "-"}</p><p>Vehicle: {r?.vehicleNo || "-"}</p><p>Driver: {r?.driver || "-"} {r?.driverPhone || ""}</p></div></div></div>); })}</div>}</>);
}
