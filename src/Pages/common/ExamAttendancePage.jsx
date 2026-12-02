import { useEffect, useState } from "react";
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

// Exam attendance: tick the students who were absent in one subject. They get status AB (marks 0, GP 0).
export default function ExamAttendancePage() {
  const { data, loading } = useCollections(["exams", "students", "marks", "markDistributions", "courses"]);
  const toast = useToast(); const [pick, setPick] = useState({ program: "", version: "Bangla", section: "A" }); const [examId, setExamId] = useState(""); const [code, setCode] = useState(""); const [abs, setAbs] = useState({}); const [busy, setBusy] = useState(false);
  const exams = (data.exams || []).filter((e) => !["setup", "published", "board"].includes(e.status));
  const exam = exams.find((e) => e.id === examId) || exams[0];
  const program = pick.program || exam?.programs?.[0] || ""; const version = pick.version || "Bangla"; const section = pick.section || "A";
  const subjects = loading ? [] : sectionSubjectRows(data, program, version, section).filter((r, i, a) => a.findIndex((x) => x.code === r.code) === i);
  const course = code || subjects[0]?.code || "";
  const studs = (data.students || []).filter((s) => s.status === "Active" && s.program === program && s.version === version && s.section === section).sort((a, b) => a.roll - b.roll);
  useEffect(() => { const m = {}; (data.marks || []).filter((x) => x.examId === exam?.id && x.courseCode === course && x.status === "AB").forEach((x) => { m[x.studentId] = true; }); setAbs(m); }, [data.marks, exam?.id, course]);
  if (loading) return <Loader />;
  async function save() {
    if (!exam || !course) return; setBusy(true);
    try {
      const recs = studs.map((s) => { const id = `${exam.id}|${s.id}|${course}`; const old = data.marks.find((x) => x.id === id); const on = !!abs[s.id]; if (on) return { id, examId: exam.id, studentId: s.id, courseCode: course, comps: old?.comps || {}, status: "AB" }; return old && old.status === "AB" ? { ...old, status: "" } : null; }).filter(Boolean);
      if (recs.length) await api.upsertMany("marks", recs, `Exam attendance ${exam.name} ${program}-${section} ${course}`);
      toast.push(`Saved. ${studs.filter((s) => abs[s.id]).length} absent.`);
    } finally { setBusy(false); }
  }
  return (
    <>
      <PageHeader title="Exam Attendance" subtitle="Who was absent in the exam of a subject" note="Ticked students get status AB for this subject. Untick to make them present again; their marks can then be typed in Marks Input." />
      <Card className="mb-4"><div className="grid gap-3 sm:grid-cols-4">
        <div><label className={ui.label}>Exam</label><select className={ui.input} value={exam?.id || ""} onChange={(e) => setExamId(e.target.value)}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
        <div className="sm:col-span-2"><ClassBar value={pick} onChange={setPick} fields={["program", "version", "section"]} /></div>
        <div><label className={ui.label}>Subject</label><select className={ui.input} value={course} onChange={(e) => setCode(e.target.value)}>{subjects.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}</select></div>
      </div></Card>
      {studs.length === 0 || !exam ? <NoteBox tone="info">No students or no running exam for this selection.</NoteBox> : (<>
        <div className="mb-4 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">{studs.map((s) => <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-ink-100 bg-white px-3 py-2 text-sm"><input type="checkbox" checked={!!abs[s.id]} onChange={(e) => setAbs({ ...abs, [s.id]: e.target.checked })} /><span><b>{s.roll}.</b> {s.name}</span></label>)}</div>
        <Button icon={FiSave} disabled={busy} onClick={save}>Save absent list</Button></>)}
    </>
  );
}
