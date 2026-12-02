import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useResultData } from "../../Components/hooks/useResultData";
import { useBasePath } from "../../Components/hooks/useBasePath";
import { assignPositions } from "../../engine/calc";
import { REPORTS, REPORT_TABS, buildReport } from "../../engine/reportBuilders";
import { resultFor } from "../../Components/Shared/TranscriptView";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Tabs from "../../Components/Shared/Tabs";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";
import ReportTable from "../../Components/Shared/ReportTable";
import { cx } from "../../Components/utils/format";

const TABS = [{ value: "process", label: "Result process" }, { value: "transcript", label: "Transcript" }, ...REPORT_TABS.map(([value, label]) => ({ value, label }))];
const sel = "w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm";

// Report Center: one place for every report (merit list, result sheet, failed lists, summaries, analysis, tabulation...). Print, Excel, Word, CSV.
export default function ReportCenterPage() {
  const { data, ctx, loading } = useResultData(["batches", "teachers"]);
  const base = useBasePath();
  const [tab, setTab] = useState("general"); const [type, setType] = useState("merit");
  const [f, setF] = useState({ scope: "", program: "", version: "", section: "", group: "", exam2: "" });
  const [o, setO] = useState({ status: "all", sort: "merit", top: "", from: "", to: "", subject: "" });
  const exams = ctx ? ctx.exams.filter((e) => e.status !== "setup" && e.status !== "board") : [];
  const scope = f.scope || exams.find((e) => e.running)?.id || exams[exams.length - 1]?.id || "aggregate";
  const program = f.program || (scope !== "aggregate" ? ctx?.exams.find((e) => e.id === scope)?.programs[0] : "") || data.programs?.[0]?.name || "";
  const compute = (sc) => { if (!ctx || !program) return []; const pool = (data.students || []).filter((s) => s.status === "Active" && s.program === program); return assignPositions(pool.map((s) => ({ student: s, result: resultFor(ctx, s, sc, "staff") })).filter((x) => x.result), ctx); };
  const all = useMemo(() => compute(scope), [ctx, data.students, program, scope]); // eslint-disable-line react-hooks/exhaustive-deps
  const all2 = useMemo(() => (type === "improve" && f.exam2 ? compute(f.exam2) : []), [ctx, data.students, program, f.exam2, type]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = all.filter((i) => (!f.version || i.student.version === f.version) && (!f.section || i.student.section === f.section) && (!f.group || i.student.group === f.group));
  const subjectNames = useMemo(() => [...new Set(all.flatMap((i) => [...i.result.main, ...(i.result.fourth ? [i.result.fourth] : [])].map((r) => r.name)))], [all]);
  const dist = ctx && (data.markDistributions || []).find((d) => d.programs.includes(program));
  const compLabels = dist?.courses.find((c) => c.name === o.subject)?.components.map((k) => `${k.label} /${k.exam}`);
  const report = useMemo(() => (ctx && REPORTS.some((r) => r.id === type) ? buildReport(type, { items: shown, items2: all2, ctx, data, o: { ...o, compLabels } }) : null), [ctx, shown, all2, type, o, compLabels, data]);
  if (loading || !ctx) return <Loader />;
  const examName = scope === "aggregate" ? "Aggregate of the year" : ctx.exams.find((e) => e.id === scope)?.name;
  const list = REPORTS.filter((r) => r.tab === tab);
  const needsSubject = ["subjectGpa", "letterSingle", "blankSheet"].includes(type);
  const F = (k, label, opts, all0 = "All") => (<div><label className="mb-1 block text-xs font-semibold text-ink-600">{label}</label><select className={sel} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">{all0}</option>{opts.map((x) => <option key={x.v ?? x} value={x.v ?? x}>{x.l ?? x}</option>)}</select></div>);
  return (
    <>
      <PageHeader title="Report Center" subtitle="Every result report in one place" note="Choose the exam and class on the left, then a report. Use Print / PDF, Excel, Word or CSV above the table." />
      <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] no-print">
        <Card title="Filters"><div className="space-y-3">
          <div><label className="mb-1 block text-xs font-semibold text-ink-600">Exam</label><select className={sel} value={scope} onChange={(e) => setF({ ...f, scope: e.target.value })}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}<option value="aggregate">Aggregate of the year</option></select></div>
          {F("program", "Class", data.programs.map((p) => p.name), "Default")}{F("version", "Version", data.versions.map((p) => p.name))}{F("section", "Section", data.sections.map((p) => p.name))}{F("group", "Group", data.groups.map((p) => p.name))}
          {type === "improve" && F("exam2", "Compare with", exams.filter((e) => e.id !== scope).map((e) => ({ v: e.id, l: e.name })), "Choose exam")}
        </div></Card>
        <div className="min-w-0"><Tabs tabs={TABS} value={tab} onChange={setTab} />
          {tab === "process" && <Card><p className="text-sm text-ink-600">Result calculation, verification and publishing are done on the exam page.</p><Link className="mt-3 inline-block font-semibold text-brand-700 hover:underline" to={`${base}/exams`}>Open Exam Journey</Link></Card>}
          {tab === "transcript" && <Card><p className="mb-3 text-sm text-ink-600">Print the transcripts of a whole class (or the students you tick), or one student from Result Board.</p><div className="flex flex-wrap gap-2"><Link className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700" to={`${base}/results/print?${new URLSearchParams({ scope, program, version: f.version, section: f.section, group: f.group })}`}>Print transcripts (term / aggregate)</Link><Link className="rounded-lg border border-ink-200 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50" to={`${base}/results`}>Result Board (one student)</Link></div></Card>}
          {!["process", "transcript"].includes(tab) && (
            <>
              <div className="mb-3 grid gap-1.5 sm:grid-cols-2">{list.map((r) => <button key={r.id} type="button" onClick={() => setType(r.id)} className={cx("rounded-lg border px-3 py-2 text-left text-sm", type === r.id ? "border-brand-500 bg-brand-50 font-semibold text-brand-800" : "border-ink-100 bg-white text-ink-700 hover:border-brand-300")}>{r.label}</button>)}</div>
              <Card className="mb-4"><div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div><label className={ui.label}>Show</label><select className={ui.input} value={o.status} onChange={(e) => setO({ ...o, status: e.target.value })}><option value="all">All</option><option value="pass">Pass only</option><option value="fail">Fail only</option></select></div>
                <div><label className={ui.label}>Sort by</label><select className={ui.input} value={o.sort} onChange={(e) => setO({ ...o, sort: e.target.value })}><option value="merit">Class merit</option><option value="section">Section merit</option><option value="roll">Roll</option><option value="id">Student ID</option></select></div>
                <div><label className={ui.label}>Top N</label><input type="number" min="0" className={ui.input} value={o.top} onChange={(e) => setO({ ...o, top: e.target.value })} /></div>
                <div><label className={ui.label}>Merit from</label><input type="number" min="0" className={ui.input} value={o.from} onChange={(e) => setO({ ...o, from: e.target.value })} /></div>
                <div><label className={ui.label}>Merit to</label><input type="number" min="0" className={ui.input} value={o.to} onChange={(e) => setO({ ...o, to: e.target.value })} /></div>
                {needsSubject && <div><label className={ui.label}>Subject</label><select className={ui.input} value={o.subject} onChange={(e) => setO({ ...o, subject: e.target.value })}><option value="">Choose</option>{subjectNames.map((n) => <option key={n}>{n}</option>)}</select></div>}
              </div></Card>
            </>)}
        </div>
      </div>
      {!["process", "transcript"].includes(tab) && report && (<>
        {report.landscape && <style>{"@media print { @page { size: A4 landscape; margin: 8mm; } }"}</style>}
        {needsSubject && !o.subject && <NoteBox tone="info" className="no-print mb-3">Choose a subject above.</NoteBox>}
        {type === "improve" && !f.exam2 && <NoteBox tone="info" className="no-print mb-3">Choose the exam to compare with.</NoteBox>}
        <ReportTable title={report.title} subtitle={`${examName} - Class ${program}${f.section ? `, Section ${f.section}` : ""}${f.version ? `, ${f.version}` : ""}${f.group ? `, ${f.group}` : ""}`} columns={report.columns} rows={report.rows} filename={`${type}-${program}-${scope}`} wide footer={`${shown.length} students in this selection.`} />
      </>)}
    </>
  );
}
