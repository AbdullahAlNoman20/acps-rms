import { useMemo, useState } from "react";
import { useResultData } from "../../../../Components/hooks/useResultData";
import { assignPositions } from "../../../../engine/calc";
import { resultFor } from "../../../../Components/Shared/TranscriptView";
import BarChart from "../../../../Components/Shared/BarChart";
import Card from "../../../../Components/Shared/Card";
import { ui } from "../../../../theme/ui";

const LETTERS = ["A+", "A", "A-", "B", "C", "D", "F"];
// Pass rate of every class and grade spread for one exam (the latest one that has results).
export default function ResultsGlance() {
  const { data, ctx, loading } = useResultData();
  const [pick, setPick] = useState("");
  const exams = ctx ? ctx.exams.filter((e) => ["calculated", "verified", "sent", "vp_reviewed", "principal_signed", "published"].includes(e.status)) : [];
  const exam = exams.find((e) => e.id === pick) || exams[exams.length - 1];
  const stats = useMemo(() => {
    if (!ctx || !exam) return null;
    const byClass = exam.programs.map((p) => {
      const items = (data.students || []).filter((s) => s.status === "Active" && s.program === p).map((s) => ({ student: s, result: resultFor(ctx, s, exam.id, "staff") })).filter((x) => x.result);
      return { p, items: assignPositions(items, ctx) };
    });
    const all = byClass.flatMap((c) => c.items);
    return { rows: byClass.filter((c) => c.items.length).map((c) => ({ label: `Class ${c.p}`, value: Math.round((c.items.filter((i) => i.result.result === "Pass").length / c.items.length) * 100), note: `${c.items.filter((i) => i.result.result === "Pass").length}/${c.items.length} pass` })), letters: LETTERS.map((l) => ({ label: l, value: all.filter((i) => i.result.letter === l).length })), top: all.filter((i) => i.pos?.klass === 1).slice(0, 10) };
  }, [ctx, data.students, exam]);
  if (loading || !exam || !stats) return null;
  return (
    <div className="mb-5 grid gap-4 lg:grid-cols-2">
      <Card title="Pass rate by class" actions={<select aria-label="Exam" className={`${ui.input} w-auto py-1 text-xs`} value={exam.id} onChange={(e) => setPick(e.target.value)}>{exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>}>
        <BarChart unit="%" items={stats.rows.map((r) => ({ ...r, max: 100, tone: r.value < 60 ? "bad" : r.value < 85 ? "warn" : "ok" }))} />
      </Card>
      <Card title="Students by letter grade (all classes)"><BarChart items={stats.letters.map((l) => ({ ...l, tone: l.label === "F" ? "bad" : "ok" }))} /></Card>
    </div>
  );
}
