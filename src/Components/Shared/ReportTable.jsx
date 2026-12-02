import { FiDownload, FiFileText, FiPrinter } from "react-icons/fi";
import { downloadCsv, downloadWord, exportRows } from "../utils/excel";
import SchoolHeader from "./SchoolHeader";
import Button from "./Button";
import EmptyState from "./EmptyState";

// One table with a school header and Print / Excel / Word / CSV buttons. columns: [{ key, label, align? }]
export default function ReportTable({ title, subtitle, columns, rows, filename = "report", footer, wide = false }) {
  const flat = rows.map((r) => Object.fromEntries(columns.map((c) => [c.label, r[c.key] ?? ""])));
  return (
    <div>
      <div className="no-print mb-3 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" icon={FiPrinter} onClick={() => window.print()}>Print / PDF</Button>
        <Button variant="secondary" size="sm" icon={FiDownload} onClick={() => exportRows(filename, flat)}>Excel</Button>
        <Button variant="secondary" size="sm" icon={FiFileText} onClick={() => downloadWord(filename, title, flat)}>Word</Button>
        <Button variant="secondary" size="sm" onClick={() => downloadCsv(filename, flat)}>CSV</Button>
      </div>
      <div className={`rounded-xl border border-ink-100 bg-white p-4 print:border-0 print:p-0 ${wide ? "overflow-x-auto" : ""}`}>
        <SchoolHeader title={title} subtitle={subtitle} compact />
        {rows.length === 0 ? <EmptyState title="No data for this selection" /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-xs">
              <thead><tr>{columns.map((c) => <th key={c.key} className={`border border-ink-300 bg-ink-50 px-2 py-1.5 text-left font-semibold ${c.align === "right" ? "text-right" : ""}`}>{c.label}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => <tr key={r.id ?? i} className={r._bold ? "bg-ink-50 font-semibold" : ""}>{columns.map((c) => <td key={c.key} className={`border border-ink-200 px-2 py-1 ${c.align === "right" ? "text-right" : ""}`}>{r[c.key] ?? ""}</td>)}</tr>)}</tbody>
            </table>
          </div>)}
        {footer && <div className="mt-3 text-xs text-ink-600">{footer}</div>}
      </div>
    </div>
  );
}
