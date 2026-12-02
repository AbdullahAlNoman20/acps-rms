import { useMemo, useState } from "react";
import { FiPrinter } from "react-icons/fi";
import { useCollections } from "../../Components/hooks/useCollection";
import { useAuth } from "../../Components/hooks/useAuth";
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
import ReportTable from "../../Components/Shared/ReportTable";
import SchoolHeader from "../../Components/Shared/SchoolHeader";

const money = (n) => Number(n || 0).toLocaleString("en-BD");
const left = (r) => Math.max(0, Number(r.amount || 0) - Number(r.paid || 0));

// Receivable: create the monthly dues of a class from the fee chart (remission and scholarship percent are taken off).
export function ReceivablesPage() {
  const { data, loading } = useCollections(["students", "feeHeads", "remissions", "scholarships", "receivables", "programs", "versions", "sections"]); const toast = useToast();
  const [f, setF] = useState({ program: "", version: "", section: "" }); const [month, setMonth] = useState(today().slice(0, 7)); const [busy, setBusy] = useState(false);
  const plan = useMemo(() => {
    if (!f.program) return [];
    const heads = (data.feeHeads || []).filter((h) => h.frequency === "Monthly" && (!h.program || h.program === f.program));
    const studs = (data.students || []).filter((s) => s.status === "Active" && s.program === f.program && (!f.version || s.version === f.version) && (!f.section || s.section === f.section));
    return studs.flatMap((s) => heads.map((h) => {
      const rem = (data.remissions || []).filter((r) => r.studentId === s.id && r.headName === h.name && (!r.validTill || r.validTill >= `${month}-01`)).reduce((t, r) => t + Number(r.percent || 0), 0);
      const sch = h.name.toLowerCase().includes("tuition") ? (data.scholarships || []).filter((r) => r.studentId === s.id && r.status === "Active").reduce((t, r) => t + Number(r.percent || 0), 0) : 0;
      const off = Math.min(100, rem + sch); const id = `RC-${s.id}-${h.id}-${month}`;
      return { id, studentId: s.id, student: s, headName: h.name, month, amount: Math.round(Number(h.amount) * (100 - off) / 100), dueDate: `${month}-10`, paid: 0, status: "Due", off, exists: (data.receivables || []).some((r) => r.id === id) };
    }));
  }, [data, f, month]);
  if (loading) return <Loader />;
  const fresh = plan.filter((p) => !p.exists);
  async function generate() {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { toast.push("Month must look like 2026-11.", "error"); return; } if (!fresh.length) { toast.push("Nothing new to create.", "error"); return; }
    setBusy(true); try { await api.upsertMany("receivables", fresh.map(({ student, off, exists, ...r }) => r), `Dues ${f.program} ${month} (${fresh.length})`); toast.push(`${fresh.length} dues created.`); } finally { setBusy(false); }
  }
  return (<><PageHeader title="Receivable (generate dues)" subtitle="Monthly fees of a class" note="Fees come from Yearly Fees Chart. Remission and scholarship percent of each student are taken off the tuition fee. Running it twice never makes duplicates." />
    <Card className="mb-4"><ClassBar value={f} onChange={setF} fields={["program", "version", "section"]} requireProgram /><div className="mt-3 flex flex-wrap items-end gap-3"><div><label className={ui.label}>Month</label><input type="month" className={`${ui.input} w-48`} value={month} onChange={(e) => setMonth(e.target.value)} /></div><Button disabled={busy || !fresh.length} onClick={generate}>Create {fresh.length} dues</Button></div></Card>
    {!f.program ? <NoteBox tone="info">Choose a class.</NoteBox> : <ReportTable title="Dues to be created" subtitle={`Class ${f.program}, ${month}`} filename={`dues-${f.program}-${month}`} columns={[{ key: "sid", label: "Student ID" }, { key: "name", label: "Name" }, { key: "headName", label: "Fee" }, { key: "off", label: "Waiver %", align: "right" }, { key: "amount", label: "Amount (Tk)", align: "right" }, { key: "state", label: "State" }]} rows={plan.map((p) => ({ id: p.id, sid: p.studentId, name: p.student.name, headName: p.headName, off: p.off, amount: money(p.amount), state: p.exists ? "Already created" : "New" }))} />}</>);
}

// Transaction: collect fees from one student and print the money receipt.
export function FeeCollectPage() {
  const { data, loading } = useCollections(["students", "receivables", "transactions"]); const { user } = useAuth(); const toast = useToast();
  const [q, setQ] = useState(""); const [id, setId] = useState(""); const [pay, setPay] = useState({}); const [method, setMethod] = useState("Cash"); const [receipt, setReceipt] = useState(null); const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  const s = data.students.find((t) => t.id === id); const dues = (data.receivables || []).filter((r) => r.studentId === id && left(r) > 0).sort((a, b) => String(a.month).localeCompare(b.month));
  const total = dues.reduce((t, r) => t + (pay[r.id]?.on ? Number(pay[r.id].amt || 0) : 0), 0);
  const find = () => { const hit = data.students.find((t) => t.id === q.trim()) || data.students.find((t) => t.name.toLowerCase() === q.trim().toLowerCase()); if (!hit) { toast.push("No student found.", "error"); return; } setId(hit.id); setPay({}); setReceipt(null); };
  const toggle = (r, on) => setPay({ ...pay, [r.id]: { on, amt: pay[r.id]?.amt ?? left(r) } });
  async function collect() {
    const lines = dues.filter((r) => pay[r.id]?.on); if (!lines.length) { toast.push("Tick the fees to be paid.", "error"); return; }
    for (const r of lines) { const a = Number(pay[r.id].amt); if (!Number.isFinite(a) || a <= 0 || a > left(r)) { toast.push(`${r.headName} ${r.month}: the amount must be from 1 to ${left(r)}.`, "error"); return; } }
    setBusy(true);
    try {
      const seq = (data.transactions || []).length + 1; const receiptNo = `MR-${new Date().getFullYear() % 100}${String(1000 + seq)}`; const amt = lines.map((r) => ({ r, a: Number(pay[r.id].amt) }));
      const tx = { id: `TX-${Date.now().toString(36)}`, receiptNo, studentId: s.id, date: today(), items: amt.map(({ r, a }) => `${r.headName} ${r.month} (${a})`).join(", "), total: amt.reduce((t, x) => t + x.a, 0), method, collectedBy: user.name };
      await api.create("transactions", tx);
      await api.upsertMany("receivables", amt.map(({ r, a }) => { const paid = Number(r.paid || 0) + a; return { id: r.id, paid, status: paid >= Number(r.amount) ? "Paid" : "Partial" }; }), `Receipt ${receiptNo}`);
      setReceipt({ ...tx, lines: amt }); setPay({}); toast.push(`Receipt ${receiptNo} saved.`);
    } finally { setBusy(false); }
  }
  return (<><PageHeader title="Transaction (collect fees)" subtitle="Take a payment and print the money receipt" />
    <Card className="no-print mb-4"><div className="flex flex-wrap items-end gap-2"><div className="min-w-[14rem] flex-1"><label className={ui.label}>Student ID or name</label><input className={ui.input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && find()} /></div><Button onClick={find}>Find</Button></div></Card>
    {!s ? <NoteBox tone="info">Search a student to see the dues.</NoteBox> : (<>
      <Card className="no-print mb-4" title={`${s.name} (${s.id}) - Class ${s.program}-${s.section}, Roll ${s.roll}`}>
        {dues.length === 0 ? <p className="text-sm text-emerald-700">No dues. Everything is paid.</p> : (<div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-ink-50 text-xs"><tr>{["Pay", "Fee", "Month", "Amount", "Paid", "Due", "Pay now"].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
          <tbody>{dues.map((r) => <tr key={r.id} className="border-t border-ink-100"><td className="px-3 py-2"><input type="checkbox" aria-label={`Pay ${r.headName} ${r.month}`} checked={!!pay[r.id]?.on} onChange={(e) => toggle(r, e.target.checked)} /></td><td className="px-3 py-2">{r.headName}</td><td className="px-3 py-2">{r.month}</td><td className="px-3 py-2">{money(r.amount)}</td><td className="px-3 py-2">{money(r.paid)}</td><td className="px-3 py-2 font-semibold">{money(left(r))}</td><td className="px-3 py-2"><input type="number" min="1" max={left(r)} disabled={!pay[r.id]?.on} className={`${ui.input} w-28 py-1.5`} value={pay[r.id]?.amt ?? left(r)} onChange={(e) => setPay({ ...pay, [r.id]: { on: true, amt: e.target.value } })} /></td></tr>)}</tbody></table></div>)}
        {dues.length > 0 && <div className="mt-4 flex flex-wrap items-end gap-3"><div><label className={ui.label}>Method</label><select className={`${ui.input} w-40`} value={method} onChange={(e) => setMethod(e.target.value)}>{["Cash", "bKash", "Nagad", "Bank"].map((m) => <option key={m}>{m}</option>)}</select></div><p className="pb-2 text-sm">Total: <b className="text-lg">Tk {money(total)}</b></p><Button disabled={busy || !total} onClick={collect}>Collect and save receipt</Button></div>}</Card>
      {receipt && <div className="print-sheet mx-auto max-w-xl rounded-xl border border-ink-300 bg-white p-5"><SchoolHeader compact title="MONEY RECEIPT" /><div className="flex justify-between text-xs"><span>Receipt no: <b>{receipt.receiptNo}</b></span><span>Date: {fmtDate(receipt.date)}</span></div><p className="mt-2 text-sm">Received from <b>{s.name}</b> (ID {s.id}, Class {s.program}-{s.section}, Roll {s.roll})</p>
        <table className="mt-2 w-full border-collapse text-xs"><thead><tr><th className="border border-ink-300 bg-ink-50 px-2 py-1 text-left">Description</th><th className="border border-ink-300 bg-ink-50 px-2 py-1 text-right">Tk</th></tr></thead><tbody>{receipt.lines.map(({ r, a }) => <tr key={r.id}><td className="border border-ink-300 px-2 py-1">{r.headName} - {r.month}</td><td className="border border-ink-300 px-2 py-1 text-right">{money(a)}</td></tr>)}<tr className="font-bold"><td className="border border-ink-300 px-2 py-1">Total ({receipt.method})</td><td className="border border-ink-300 px-2 py-1 text-right">{money(receipt.total)}</td></tr></tbody></table>
        <p className="mt-6 text-right text-xs">Collected by: {receipt.collectedBy}</p><div className="no-print mt-3"><Button icon={FiPrinter} onClick={() => window.print()}>Print receipt</Button></div></div>}</>)}</>);
}

// Fee reports: collection (by date) and dues (by class).
export function FeeReportsPage() {
  const { data, loading } = useCollections(["students", "receivables", "transactions"]); const [type, setType] = useState("collection"); const [from, setFrom] = useState(`${today().slice(0, 7)}-01`); const [to, setTo] = useState(today());
  if (loading) return <Loader />;
  const sName = (id) => data.students.find((s) => s.id === id)?.name || id;
  let report;
  if (type === "collection") { const tx = (data.transactions || []).filter((t) => t.date >= from && t.date <= to).sort((a, b) => a.date.localeCompare(b.date)); report = { title: "Fee collection", cols: [{ key: "date", label: "Date" }, { key: "no", label: "Receipt" }, { key: "sid", label: "Student ID" }, { key: "name", label: "Name" }, { key: "items", label: "Paid for" }, { key: "method", label: "Method" }, { key: "total", label: "Tk", align: "right" }], rows: [...tx.map((t) => ({ id: t.id, date: fmtDate(t.date), no: t.receiptNo, sid: t.studentId, name: sName(t.studentId), items: t.items, method: t.method, total: money(t.total) })), { id: "sum", name: "Total", total: money(tx.reduce((s, t) => s + Number(t.total || 0), 0)), _bold: true }] }; }
  else { const by = new Map(); (data.receivables || []).filter((r) => left(r) > 0).forEach((r) => { const s = data.students.find((x) => x.id === r.studentId); const k = s ? `${s.program}-${s.section}` : "?"; const o = by.get(k) || { id: k, cls: k, n: new Set(), due: 0 }; o.n.add(r.studentId); o.due += left(r); by.set(k, o); }); const rows = [...by.values()].sort((a, b) => a.cls.localeCompare(b.cls, undefined, { numeric: true })).map((o) => ({ id: o.id, cls: o.cls, n: o.n.size, due: money(o.due) })); report = { title: "Dues by class", cols: [{ key: "cls", label: "Class-section" }, { key: "n", label: "Students with dues", align: "right" }, { key: "due", label: "Total due (Tk)", align: "right" }], rows }; }
  return (<><PageHeader title="Fee Reports" subtitle="Collection and dues" /><Card className="no-print mb-4"><div className="grid gap-3 sm:grid-cols-4"><div><label className={ui.label}>Report</label><select className={ui.input} value={type} onChange={(e) => setType(e.target.value)}><option value="collection">Collection (by date)</option><option value="dues">Dues by class</option></select></div>{type === "collection" && <><div><label className={ui.label}>From</label><input type="date" className={ui.input} value={from} onChange={(e) => setFrom(e.target.value)} /></div><div><label className={ui.label}>To</label><input type="date" className={ui.input} value={to} onChange={(e) => setTo(e.target.value)} /></div></>}</div></Card>
    <ReportTable title={report.title} subtitle={type === "collection" ? `${fmtDate(from)} to ${fmtDate(to)}` : "All unpaid receivables"} filename={`fee-${type}`} columns={report.cols} rows={report.rows} /></>);
}
