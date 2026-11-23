// FILE: src/Pages/common/BulkPrintPage.jsx  [NEW]
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiPrinter } from "react-icons/fi";
import { useResultData } from "../../Components/hooks/useResultData";
import TranscriptView, { resultFor } from "../../Components/Shared/TranscriptView";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import NoteBox from "../../Components/Shared/NoteBox";
import Loader from "../../Components/Shared/Loader";

// Print many transcripts at once (one per A4 page). Opened from Results > "Print all".
export default function BulkPrintPage() {
  const [sp] = useSearchParams();
  const { data, ctx, loading } = useResultData();
  const [off, setOff] = useState(() => new Set()); // ids the user un-ticked
  const scope = sp.get("scope") || "aggregate";
  const program = sp.get("program") || "";
  const version = sp.get("version") || "";
  const section = sp.get("section") || "";
  const group = sp.get("group") || "";

  const list = useMemo(() => {
    if (!ctx || !program || !(data.programs || []).some((p) => p.name === program)) return [];
    if (scope !== "aggregate" && !ctx.exams.some((e) => e.id === scope)) return [];
    return (data.students || [])
      .filter((s) => s.status === "Active" && s.program === program && (!version || s.version === version) && (!section || s.section === section) && (!group || s.group === group))
      .sort((a, b) => String(a.version).localeCompare(String(b.version)) || String(a.section).localeCompare(String(b.section)) || Number(a.roll) - Number(b.roll))
      .filter((s) => !!resultFor(ctx, s, scope, "staff"));
  }, [ctx, data.students, data.programs, program, version, section, group, scope]);

  if (loading) return <Loader />;
  const picked = list.filter((s) => !off.has(s.id));
  const toggle = (id) => setOff((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const examName = scope === "aggregate" ? "Aggregate of the year" : ctx.exams.find((e) => e.id === scope)?.name || scope;

  return (
    <>
      <div className="no-print">
        <PageHeader title="Print transcripts" subtitle={`Class ${program || "-"} - ${examName}`} note="Tick the students you want. Each transcript prints on its own page. In the print window choose 'Save as PDF' to get one file." />
        {list.length === 0 ? <NoteBox tone="warning">No student with a result for this selection. Go back to Results and choose another exam or class.</NoteBox> : (
          <Card className="mb-4" title={`Students (${picked.length} of ${list.length} selected)`}
            actions={<><Button size="sm" variant="secondary" onClick={() => setOff(new Set())}>Select all</Button><Button size="sm" variant="secondary" onClick={() => setOff(new Set(list.map((s) => s.id)))}>Select none</Button><Button size="sm" icon={FiPrinter} disabled={!picked.length} onClick={() => window.print()}>Print {picked.length}</Button></>}>
            <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-ink-100 px-3 py-2 text-sm">
                  <input type="checkbox" checked={!off.has(s.id)} onChange={() => toggle(s.id)} />
                  <span className="truncate"><b className="text-ink-900">{s.roll}. {s.name}</b> <span className="text-xs text-ink-400">{s.section} ({s.version})</span></span>
                </label>
              ))}
            </div>
          </Card>
        )}
      </div>
      {picked.map((s, i) => (
        <div key={s.id} style={i < picked.length - 1 ? { breakAfter: "page", pageBreakAfter: "always" } : undefined} className="mb-4 print:mb-0">
          <TranscriptView ctx={ctx} data={data} student={s} scope={scope} mode="staff" showPrint={false} />
        </div>
      ))}
    </>
  );
}