import * as XLSX from "xlsx";

export function exportRows(filename, rows, sheet = "Sheet1") {
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: "No data" }]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheet.slice(0, 30));
  XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}

// Reads .xlsx / .xls / .csv / .json and returns an array of row objects.
export async function readRows(file) {
  if (file.name.toLowerCase().endsWith(".json")) {
    const data = JSON.parse(await file.text());
    return Array.isArray(data) ? data : data.students || data.items || [];
  }
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  URL.revokeObjectURL(a.href);
}

const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
function saveBlob(filename, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); URL.revokeObjectURL(a.href); }
// rows: array of objects (keys = column labels). CSV opens in Excel; the BOM keeps Bangla text correct.
export function downloadCsv(filename, rows) {
  const keys = rows.length ? Object.keys(rows[0]) : ["Note"];
  const body = [keys.map(escCsv).join(","), ...(rows.length ? rows : [{ Note: "No data" }]).map((r) => keys.map((k) => escCsv(r[k])).join(","))].join("\r\n");
  saveBlob(filename.endsWith(".csv") ? filename : `${filename}.csv`, new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" }));
}
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// A .doc file (HTML that Microsoft Word opens) with the title and a table.
export function downloadWord(filename, title, rows) {
  const keys = rows.length ? Object.keys(rows[0]) : ["Note"];
  const html = `<html><head><meta charset="utf-8"><style>body{font-family:Arial}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:4px;font-size:11px}th{background:#eee}</style></head><body><h2>${esc(title)}</h2><table><tr>${keys.map((k) => `<th>${esc(k)}</th>`).join("")}</tr>${(rows.length ? rows : [{ Note: "No data" }]).map((r) => `<tr>${keys.map((k) => `<td>${esc(r[k])}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
  saveBlob(filename.endsWith(".doc") ? filename : `${filename}.doc`, new Blob(["\ufeff" + html], { type: "application/msword" }));
}
