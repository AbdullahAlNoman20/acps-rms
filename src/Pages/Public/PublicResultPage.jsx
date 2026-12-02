import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useResultData } from "../../Components/hooks/useResultData";
import TranscriptView, { resultFor } from "../../Components/Shared/TranscriptView";
import { verifyCode } from "../../Components/utils/verify";
import { ui } from "../../theme/ui";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import SchoolHeader from "../../Components/Shared/SchoolHeader";

// Open to everyone (no login): see a PUBLISHED result with Student ID + date of birth, or check a printed transcript's verification code.
export default function PublicResultPage() {
  const { data, ctx, loading } = useResultData();
  const [mode, setMode] = useState("result"); const [f, setF] = useState({ id: "", dob: "", scope: "", code: "" }); const [shown, setShown] = useState(null); const [msg, setMsg] = useState("");
  const exams = useMemo(() => (ctx ? ctx.exams.filter((e) => e.status === "published") : []), [ctx]);
  if (loading || !ctx) return <div className="p-10"><Loader /></div>;
  const scope = f.scope || exams[exams.length - 1]?.id || "";
  function find() {
    setMsg(""); setShown(null);
    const id = f.id.trim(); const s = data.students.find((x) => x.id === id);
    if (!id || !scope) { setMsg("Enter the Student ID and choose the exam."); return; }
    if (mode === "result") {
      if (!s || !s.dob || s.dob !== f.dob) { setMsg("No result found. Check the Student ID and date of birth."); return; }
      if (!resultFor(ctx, s, scope, "public")) { setMsg("The result of this exam is not available."); return; }
      setShown(s);
    } else {
      if (!s) { setMsg("Not valid: no such student."); return; }
      const r = resultFor(ctx, s, scope, "public");
      if (!r || r.gpa === undefined) { setMsg("Not valid: no published result for this exam."); return; }
      const ok = verifyCode(s.id, scope, r.gpa, r.totalMarks) === f.code.trim().toUpperCase();
      setMsg(ok ? `Valid. ${s.name}, Class ${s.program}, GPA ${Number(r.gpa).toFixed(2)} (${r.letter}). The printed transcript matches the school record.` : "Not valid: the code does not match. The paper may have been changed.");
    }
  }
  return (
    <div className="mx-auto max-w-3xl px-3 py-6">
      <SchoolHeader title="Result Check" subtitle="Published results only" />
      <Card>
        <div className="mb-3 inline-flex rounded-lg border border-ink-200 p-0.5 text-sm font-semibold" role="group" aria-label="What to do">{[["result", "See result"], ["verify", "Verify a transcript"]].map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setShown(null); setMsg(""); }} className={`rounded-md px-4 py-1.5 ${mode === k ? "bg-brand-600 text-white" : "text-ink-600"}`}>{l}</button>)}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={ui.label}>Exam</label><select className={ui.input} value={scope} onChange={(e) => setF({ ...f, scope: e.target.value })}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
          <div><label className={ui.label}>Student ID</label><input className={ui.input} maxLength={20} value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} /></div>
          {mode === "result" ? <div><label className={ui.label}>Date of birth</label><input type="date" className={ui.input} value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} /></div> : <div><label className={ui.label}>Verification code on the paper</label><input className={ui.input} maxLength={9} placeholder="ABCD-1234" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></div>}
        </div>
        <div className="mt-4 flex items-center gap-3"><Button onClick={find}>{mode === "result" ? "Show result" : "Verify"}</Button><Link to="/login" className="text-sm font-semibold text-brand-700 hover:underline">Staff login</Link></div>
        {msg && <NoteBox tone={msg.startsWith("Valid") ? "success" : "warning"} className="mt-4">{msg}</NoteBox>}
      </Card>
      {shown && <div className="mt-4"><TranscriptView ctx={ctx} data={data} student={shown} scope={scope} mode="public" /></div>}
    </div>
  );
}
