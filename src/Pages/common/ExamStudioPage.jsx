import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { FiSave } from "react-icons/fi";
import { useResultData } from "../../Components/hooks/useResultData";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import Tabs from "../../Components/Shared/Tabs";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import TranscriptView, { resultFor } from "../../Components/Shared/TranscriptView";
import { GradingPanel } from "./GradingPage";
import { MarkDistributionPanel } from "./MarkDistributionPage";
import { EntryPermissionPanel } from "./EntryPermissionPage";

const BASE_CFG = { title: "", showInstitute: true, showPhoto: false, showRemarks: true, showHighest: true, watermark: false, footerNote: "", labels: {} };
const TOGGLES = [["showInstitute", "Show school name and logo"], ["showPhoto", "Show student photo"], ["showRemarks", "Show teacher remarks"], ["showHighest", "Show highest marks"], ["watermark", "Logo watermark behind the report"]];

// Branding editor (also used for the school-wide default in Label Customisation).
export function BrandingForm({ cfg, setCfg, compLabels = [] }) {
  return (
    <div className="space-y-4">
      <div><label className={ui.label}>Report title (blank = Academic Transcript)</label><input className={ui.input} maxLength={60} value={cfg.title} onChange={(e) => setCfg({ ...cfg, title: e.target.value })} /></div>
      <div className="grid gap-2 sm:grid-cols-2">{TOGGLES.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm text-ink-700"><input type="checkbox" checked={!!cfg[k]} onChange={(e) => setCfg({ ...cfg, [k]: e.target.checked })} /> {l}</label>)}</div>
      <div><label className={ui.label}>Note printed above the signatures</label><textarea className={ui.input} rows={2} maxLength={200} value={cfg.footerNote} onChange={(e) => setCfg({ ...cfg, footerNote: e.target.value })} /></div>
      {compLabels.length > 0 && (<div><p className="mb-1 text-sm font-semibold text-ink-800">Column names of the parts</p><div className="grid gap-2 sm:grid-cols-3">{compLabels.map(([k, l]) => <div key={k}><label className="text-xs text-ink-500">{k}</label><input className={ui.input} maxLength={20} placeholder={l} value={cfg.labels?.[k] || ""} onChange={(e) => setCfg({ ...cfg, labels: { ...(cfg.labels || {}), [k]: e.target.value } })} /></div>)}</div><p className="mt-1 text-xs text-ink-500">Example: rename "Continuous assessment" to "CT". Blank keeps the original name.</p></div>)}
      <p className="text-xs text-ink-500">Logo and signature pictures are set once in Settings and School Profile.</p>
    </div>
  );
}

// Studio: one page for everything about one exam of one class. Left = settings, right = live report card preview.
export default function ExamStudioPage() {
  const { examId, program } = useParams();
  const { data, ctx, loading } = useResultData(["entryWindows", "batches", "teachers", "users"]);
  const toast = useToast(); const [tab, setTab] = useState("brand"); const [cfg, setCfg] = useState(BASE_CFG); const [stuId, setStuId] = useState(""); const [applyAll, setApplyAll] = useState(false); const [asDefault, setAsDefault] = useState(false); const [scope, setScope] = useState("exam");
  const exam = data.exams?.find((e) => e.id === examId); const id = `${examId}|${program}`;
  const saved = (data.examConfigs || []).find((c) => c.id === id);
  useEffect(() => { setCfg({ ...BASE_CFG, ...(saved || {}) }); }, [saved?.id, loading]); // eslint-disable-line react-hooks/exhaustive-deps
  const studs = useMemo(() => (data.students || []).filter((s) => s.status === "Active" && s.program === program).sort((a, b) => a.section.localeCompare(b.section) || a.roll - b.roll), [data.students, program]);
  const sample = studs.find((s) => s.id === stuId) || studs.find((s) => ctx && resultFor(ctx, s, scope === "exam" ? examId : "aggregate", "staff")) || studs[0];
  const compLabels = useMemo(() => [...new Map((data.markDistributions || []).filter((d) => d.programs.includes(program)).flatMap((d) => d.courses.flatMap((c) => c.components)).map((k) => [k.key, k.label])).entries()], [data.markDistributions, program]);
  if (loading || !ctx) return <Loader />;
  if (!exam) return <><PageHeader title="Exam not found" /><NoteBox tone="warning">This exam does not exist.</NoteBox></>;
  async function saveBrand() {
    const rec = { ...cfg }; delete rec.id;
    const targets = asDefault ? ["default|*"] : applyAll ? exam.programs.map((p) => `${examId}|${p}`) : [id];
    await api.upsertMany("examConfigs", targets.map((t) => ({ ...rec, id: t })), `Report look ${targets.join(", ")}`);
    toast.push(asDefault ? "Saved as the school default look." : applyAll ? "Saved for every class of this exam." : "Saved.");
  }
  const proc = exam.process || {};
  async function saveProcess(patch) { await api.update("exams", examId, { process: { ...proc, ...patch } }, "Process options"); toast.push("Saved."); }
  const tabs = [{ value: "brand", label: "Report card look" }, { value: "grades", label: "Grades" }, { value: "marks", label: "Marks rules" }, { value: "perm", label: "Date permissions" }, { value: "process", label: "Pass rule and publish" }];
  return (
    <>
      <PageHeader title={`Result Configuration: ${exam.name}`} subtitle={`Class ${program}`} note="Change anything on the left. The report card on the right updates at once. Press Save to keep the look." />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Tabs tabs={tabs} value={tab} onChange={setTab} />
          {tab === "brand" && (<Card><BrandingForm cfg={cfg} setCfg={setCfg} compLabels={compLabels} />
            <div className="mt-4 flex flex-wrap items-center gap-4"><label className="flex items-center gap-2 text-sm text-ink-700"><input type="checkbox" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} /> Same look for every class of this exam</label><label className="flex items-center gap-2 text-sm text-ink-700"><input type="checkbox" checked={asDefault} onChange={(e) => setAsDefault(e.target.checked)} /> Use as the school default look</label></div>
            <Button className="mt-4" icon={FiSave} onClick={saveBrand}>Save look</Button></Card>)}
          {tab === "grades" && <GradingPanel program={program} />}
          {tab === "marks" && <MarkDistributionPanel program={program} />}
          {tab === "perm" && <EntryPermissionPanel program={program} />}
          {tab === "process" && (<Card title="Pass rule, grace and publishing">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={ui.label}>Pass rule for the whole exam</label><select className={ui.input} value={proc.passRule || "45"} onChange={(e) => saveProcess({ passRule: e.target.value })}><option value="45">45 rule (standard)</option><option value="33">33 rule (everyone)</option></select><p className="mt-1 text-xs text-ink-500">Normally 45. One student can be moved to the 33 rule later in Special Pass.</p></div>
              <div><label className={ui.label}>Planned publish date</label><input type="date" className={ui.input} value={proc.publishAt || ""} onChange={(e) => saveProcess({ publishAt: e.target.value })} /><p className="mt-1 text-xs text-ink-500">Shown in the list. Publishing is still done by the IT Head after the Principal signs.</p></div>
            </div>
            <NoteBox tone="tip" className="mt-4">Grace marks, 4th subject deduction and tie-break are in Rule Studio and Setup Merit Parameter. Subject pass marks are in Marks rules.</NoteBox></Card>)}
        </div>
        <div className="min-w-0">
          <Card title="Live report card" actions={<div className="flex gap-2">
            <select aria-label="Preview of" className={`${ui.input} w-auto py-1.5 text-xs`} value={scope} onChange={(e) => setScope(e.target.value)}><option value="exam">This exam</option><option value="aggregate">Aggregate</option></select>
            <select aria-label="Sample student" className={`${ui.input} w-40 py-1.5 text-xs`} value={sample?.id || ""} onChange={(e) => setStuId(e.target.value)}>{studs.map((s) => <option key={s.id} value={s.id}>{s.section}-{s.roll} {s.name}</option>)}</select></div>}>
            {sample ? <div className="overflow-x-auto"><div className="min-w-[640px] origin-top-left text-[13px]"><TranscriptView ctx={ctx} data={data} student={sample} scope={scope === "exam" ? examId : "aggregate"} mode="staff" showPrint={false} cfg={cfg} /></div></div> : <NoteBox tone="info">No student in this class yet.</NoteBox>}
          </Card>
        </div>
      </div>
    </>
  );
}

export function LabelCustomPage() {
  const { data, loading } = useResultData();
  const toast = useToast(); const [cfg, setCfg] = useState(BASE_CFG);
  const saved = (data.examConfigs || []).find((c) => c.id === "default|*");
  useEffect(() => { setCfg({ ...BASE_CFG, ...(saved || {}) }); }, [saved?.id, loading]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <Loader />;
  const compLabels = [...new Map((data.markDistributions || []).flatMap((d) => d.courses.flatMap((c) => c.components)).map((k) => [k.key, k.label])).entries()];
  return (<><PageHeader title="Label Customisation" subtitle="The school-wide look of every report card" note="This is the default. One exam of one class can have its own look in Result Configuration." />
    <Card><BrandingForm cfg={cfg} setCfg={setCfg} compLabels={compLabels} /><Button className="mt-4" icon={FiSave} onClick={async () => { const rec = { ...cfg, id: "default|*" }; await api.upsertMany("examConfigs", [rec], "School default report look"); toast.push("Saved."); }}>Save</Button></Card></>);
}
