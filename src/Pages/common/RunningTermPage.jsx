import { FiCheckCircle } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useToast } from "../../Components/hooks/useToast";
import { api } from "../../Components/services/api";
import { fmtDate } from "../../Components/utils/format";
import { EXAM_STATUS_LABEL } from "../../Components/constants/examStatus";
import { ui } from "../../theme/ui";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Button from "../../Components/Shared/Button";
import StatusBadge from "../../Components/Shared/StatusBadge";
import Loader from "../../Components/Shared/Loader";

// Running term: which session and which exam the school is working on now.
export default function RunningTermPage() {
  const { data, loading } = useCollections(["exams", "sessions", "settings"]);
  const toast = useToast();
  if (loading) return <Loader />;
  const st = data.settings[0] || {}; const running = data.exams.find((e) => e.running);
  async function setSession(v) { if (st.id) await api.update("settings", st.id, { currentSession: v }, "Running session"); toast.push(`Running session: ${v}`); }
  async function setRunning(id) { await api.upsertMany("exams", data.exams.map((e) => ({ id: e.id, running: e.id === id })), "Running exam"); toast.push("Running exam updated."); }
  return (
    <>
      <PageHeader title="Setup Running Term" subtitle="The session and the exam the school is working on now" note="The running exam is the one shown first in Marks Desk, Results and Reports." />
      <Card className="mb-4"><label className={ui.label}>Running session</label><select className={`${ui.input} w-48`} value={st.currentSession || data.sessions[0]?.name || ""} onChange={(e) => setSession(e.target.value)}>{data.sessions.map((s) => <option key={s.name}>{s.name}</option>)}</select></Card>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.exams.filter((e) => e.status !== "board").map((e) => (
          <Card key={e.id}><div className="flex items-start justify-between gap-2"><div><p className="font-semibold text-ink-900">{e.name}</p><p className="text-xs text-ink-500">Classes: {e.programs.join(", ")} | {fmtDate(e.entryStart)} - {fmtDate(e.entryEnd)}</p><div className="mt-1"><StatusBadge status={e.status} label={EXAM_STATUS_LABEL[e.status]} /></div></div>
            {running?.id === e.id ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><FiCheckCircle /> Running</span> : <Button size="sm" variant="secondary" onClick={() => setRunning(e.id)}>Set as running</Button>}</div></Card>))}
      </div>
    </>
  );
}
