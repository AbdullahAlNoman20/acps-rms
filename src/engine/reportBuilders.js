// Report catalogue. Every builder returns { title, columns:[{key,label}], rows:[{...}] } from the computed results.
// items: [{ student, result, pos }]  (result = computeExam / computeAggregate output, pos = merit positions)
const fx = (v, d = 2) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? "-" : Number(v).toFixed(d));
const subs = (r) => [...(r.main || []), ...(r.fourth ? [r.fourth] : [])];
const failedOf = (it) => subs(it.result).filter((r) => !r.passed && r.isEffective !== false);
const base = (it) => ({ id: it.student.id, roll: it.student.roll, sid: it.student.id, name: it.student.name, section: it.student.section, group: it.student.group, version: it.student.version });
const C = (...pairs) => pairs.map(([key, label, align]) => ({ key, label, align }));
const COMMON = C(["roll", "Roll"], ["sid", "Student ID"], ["name", "Name"], ["section", "Section"]);
const LETTERS = ["A+", "A", "A-", "B", "C", "D", "F"];

export const REPORTS = [
  { id: "merit", tab: "general", label: "Merit list (class)" }, { id: "sectionMerit", tab: "general", label: "Merit list (section)" }, { id: "resultSheet", tab: "general", label: "Result sheet" },
  { id: "studentSummary", tab: "general", label: "Student wise summary" }, { id: "studentDetails", tab: "general", label: "Student wise details (all subjects)" },
  { id: "subjectSummary", tab: "subject", label: "Subject wise summary" }, { id: "subjectPassFail", tab: "subject", label: "Subject wise total pass / fail" }, { id: "subjectGpa", tab: "subject", label: "Subject wise according to GPA (one subject)" }, { id: "letterSingle", tab: "subject", label: "Letter grade wise student list (one subject)" },
  { id: "passed", tab: "summary", label: "Passed student list" }, { id: "failed", tab: "summary", label: "List of failed students" }, { id: "failedMarks", tab: "summary", label: "Failed students with marks" }, { id: "failedContact", tab: "summary", label: "Failed students with contact" },
  { id: "absentAll", tab: "summary", label: "Absent in all subjects" }, { id: "combined", tab: "summary", label: "Combined summary (all sections)" }, { id: "sectionSummary", tab: "summary", label: "Section wise summary" }, { id: "groupPassFail", tab: "summary", label: "Group wise total pass / fail" },
  { id: "letterSummary", tab: "summary", label: "Letter grade wise summary" }, { id: "gpaList", tab: "summary", label: "Result according to GPA" }, { id: "rule33", tab: "summary", label: "Students passed by the 33 rule" }, { id: "withheld", tab: "summary", label: "Withheld / incomplete results" },
  { id: "analysis", tab: "analysis", label: "Pass and fail result analysis" }, { id: "teacherPass", tab: "analysis", label: "Teacher wise pass rate" }, { id: "improve", tab: "analysis", label: "Improvement (compare two exams)" },
  { id: "tabulation", tab: "tabulation", label: "Tabulation sheet (landscape)" }, { id: "blankSheet", tab: "others", label: "Blank mark entry sheet" },
];
export const REPORT_TABS = [["general", "General"], ["subject", "Subject wise"], ["summary", "Summary"], ["analysis", "Analysis"], ["tabulation", "Tabulation"], ["others", "Others"]];

function filterItems(items, o) {
  let list = items;
  if (o.status === "pass") list = list.filter((i) => i.result.result === "Pass"); else if (o.status === "fail") list = list.filter((i) => i.result.result === "Fail");
  const key = o.sort === "section" ? (i) => i.pos?.section ?? 9999 : o.sort === "roll" ? (i) => Number(i.student.roll) : o.sort === "id" ? (i) => String(i.student.id) : (i) => i.pos?.klass ?? 9999;
  list = [...list].sort((a, b) => { const x = key(a); const y = key(b); return typeof x === "string" ? x.localeCompare(y) : x - y || Number(a.student.roll) - Number(b.student.roll); });
  const from = Number(o.from) || 0; const to = Number(o.to) || 0;
  if (from || to) list = list.filter((i) => { const p = i.pos?.klass ?? 0; return (!from || p >= from) && (!to || p <= to); });
  if (Number(o.top) > 0) list = list.slice(0, Number(o.top));
  return list;
}
function subjectStats(items) {
  const m = new Map();
  items.forEach((it) => subs(it.result).forEach((r) => { if (r.isEffective === false && !r.name) return; const s = m.get(r.name) || { name: r.name, appeared: 0, pass: 0, fail: 0, sum: 0, hi: 0, lo: 1e9 }; if (!r.missing) { s.appeared += 1; s.sum += Number(r.on100) || 0; s.hi = Math.max(s.hi, Number(r.on100) || 0); s.lo = Math.min(s.lo, Number(r.on100) || 0); if (r.passed) s.pass += 1; else s.fail += 1; } m.set(r.name, s); }));
  return [...m.values()];
}
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : "-");
function group(items, keyOf) { const m = new Map(); items.forEach((i) => { const k = keyOf(i); m.set(k, [...(m.get(k) || []), i]); }); return [...m.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))); }
const tally = (list) => ({ total: list.length, pass: list.filter((i) => i.result.result === "Pass").length, fail: list.filter((i) => i.result.result === "Fail").length, inc: list.filter((i) => i.result.result === "Incomplete").length });

export function buildReport(type, { items, ctx, o = {}, data = {}, items2 = [] }) {
  const list = filterItems(items, o); const rows = [];
  const row = (it, extra) => ({ ...base(it), klass: it.pos?.klass ?? "-", sect: it.pos?.section ?? "-", total: fx(it.result.totalMarks), gpa: fx(it.result.gpa), letter: it.result.letter, res: it.result.result, ...extra });
  switch (type) {
    case "merit": case "sectionMerit": return { title: type === "merit" ? "Merit list (class)" : "Merit list (section)", columns: C(["klass", "Class merit"], ["sect", "Section merit"], ...COMMON.map((c) => [c.key, c.label]), ["total", "Total marks", "right"], ["gpa", "GPA", "right"], ["letter", "Letter"], ["res", "Result"]), rows: list.map((it) => row(it)) };
    case "resultSheet": case "tabulation": {
      const names = [...new Set(items.flatMap((it) => subs(it.result).map((r) => r.name)))];
      return { title: type === "tabulation" ? "Tabulation sheet" : "Result sheet", landscape: type === "tabulation", columns: [...C(["roll", "Roll"], ["name", "Name"], ["section", "Sec"]), ...names.map((n, i) => ({ key: `s${i}`, label: n, align: "right" })), ...C(["total", "Total", "right"], ["gpa", "GPA", "right"], ["letter", "Grade"], ["klass", "Merit"], ["res", "Result"])],
        rows: list.map((it) => { const m = Object.fromEntries(subs(it.result).map((r) => [r.name, r])); return row(it, Object.fromEntries(names.map((n, i) => [`s${i}`, m[n] ? (m[n].status || (m[n].missing ? "-" : `${fx(m[n].on100, 0)} ${m[n].letter}`)) : ""]))); }) };
    }
    case "studentSummary": return { title: "Student wise summary", columns: C(...COMMON.map((c) => [c.key, c.label]), ["total", "Total", "right"], ["gpa", "GPA", "right"], ["letter", "Grade"], ["failedN", "Failed subjects", "right"], ["klass", "Class merit"], ["res", "Result"]), rows: list.map((it) => row(it, { failedN: it.result.failedCount ?? failedOf(it).length })) };
    case "studentDetails": return { title: "Student wise details", columns: C(["roll", "Roll"], ["name", "Name"], ["subject", "Subject"], ["on100", "Marks (100)", "right"], ["letter", "Grade"], ["gp", "GP", "right"], ["state", "Status"]), rows: list.flatMap((it) => subs(it.result).map((r) => ({ id: `${it.student.id}${r.key}`, roll: it.student.roll, name: it.student.name, subject: r.name, on100: r.missing ? "-" : fx(r.on100), letter: r.letter, gp: fx(r.gp), state: r.status || (r.passed ? "Pass" : "Fail") }))) };
    case "passed": return { title: "Passed student list", columns: C(["klass", "Class merit"], ...COMMON.map((c) => [c.key, c.label]), ["gpa", "GPA", "right"], ["letter", "Grade"]), rows: filterItems(items, { ...o, status: "pass" }).map((it) => row(it)) };
    case "failed": case "failedMarks": case "failedContact": {
      const f = filterItems(items, { ...o, status: "fail" });
      const cols = type === "failed" ? C(...COMMON.map((c) => [c.key, c.label]), ["subjects", "Failed in"]) : type === "failedMarks" ? C(...COMMON.map((c) => [c.key, c.label]), ["subjects", "Failed subjects with marks"], ["total", "Total", "right"]) : C(...COMMON.map((c) => [c.key, c.label]), ["subjects", "Failed in"], ["father", "Father"], ["mobile", "Guardian mobile"]);
      return { title: type === "failed" ? "List of failed students" : type === "failedMarks" ? "Failed students with marks" : "Failed students with contact", columns: cols, rows: f.map((it) => ({ ...base(it), total: fx(it.result.totalMarks), father: it.student.father || "", mobile: it.student.guardianMobile || "", subjects: failedOf(it).map((r) => (type === "failedMarks" ? `${r.name} ${fx(r.on100)}` : r.name)).join(", ") || "-" })) };
    }
    case "absentAll": return { title: "Absent in all subjects", columns: COMMON, rows: list.filter((it) => subs(it.result).length && subs(it.result).every((r) => r.status === "AB" || r.missing)).map((it) => base(it)) };
    case "combined": case "sectionSummary": {
      const g = type === "combined" ? [["All sections", items]] : group(items, (i) => `${i.student.section} (${i.student.version})`);
      const all = type === "combined" ? group(items, (i) => `${i.student.section} (${i.student.version})`).concat([["Total", items]]) : g;
      return { title: type === "combined" ? "Combined summary (all sections)" : "Section wise summary", columns: C(["k", "Section"], ["total", "Students", "right"], ["pass", "Pass", "right"], ["fail", "Fail", "right"], ["inc", "Incomplete", "right"], ["rate", "Pass %", "right"], ["avg", "Average GPA", "right"]),
        rows: all.map(([k, l]) => { const t = tally(l); return { id: k, k, ...t, rate: pct(t.pass, t.total), avg: fx(l.reduce((s, i) => s + (Number(i.result.gpa) || 0), 0) / (l.length || 1)), _bold: k === "Total" }; }) };
    }
    case "groupPassFail": return { title: "Group wise total pass / fail", columns: C(["k", "Group"], ["total", "Students", "right"], ["pass", "Pass", "right"], ["fail", "Fail", "right"], ["rate", "Pass %", "right"]), rows: group(items, (i) => i.student.group).map(([k, l]) => { const t = tally(l); return { id: k, k, ...t, rate: pct(t.pass, t.total) }; }) };
    case "letterSummary": return { title: "Letter grade wise summary (overall)", columns: C(["letter", "Grade"], ["n", "Students", "right"], ["rate", "Percent", "right"]), rows: LETTERS.map((l) => { const n = items.filter((i) => i.result.letter === l).length; return { id: l, letter: l, n, rate: pct(n, items.length) }; }) };
    case "gpaList": return { title: "Result according to GPA", columns: C(["gpa", "GPA", "right"], ["letter", "Grade"], ...COMMON.map((c) => [c.key, c.label]), ["total", "Total", "right"]), rows: [...list].sort((a, b) => Number(b.result.gpa) - Number(a.result.gpa) || Number(b.result.totalMarks) - Number(a.result.totalMarks)).map((it) => row(it)) };
    case "rule33": return { title: "Students passed by the 33 rule", columns: C(...COMMON.map((c) => [c.key, c.label]), ["gpa", "GPA", "right"], ["reason", "Reason"]), rows: items.filter((i) => i.result.rule === "33" || i.result.special || i.student.passRule === "33").map((it) => row(it, { reason: it.student.passRuleReason || "" })) };
    case "withheld": return { title: "Withheld / incomplete results", columns: C(...COMMON.map((c) => [c.key, c.label]), ["why", "Reason"]), rows: items.filter((i) => i.result.result === "Incomplete" || subs(i.result).some((r) => r.status === "WH" || r.missing)).map((it) => ({ ...base(it), why: subs(it.result).filter((r) => r.status === "WH" || r.missing).map((r) => `${r.name}: ${r.status || "no marks"}`).join(", ") })) };
    case "subjectSummary": case "subjectPassFail": { const st = subjectStats(items); return { title: type === "subjectSummary" ? "Subject wise summary" : "Subject wise total pass / fail", columns: type === "subjectSummary" ? C(["name", "Subject"], ["appeared", "Appeared", "right"], ["pass", "Pass", "right"], ["fail", "Fail", "right"], ["rate", "Pass %", "right"], ["hi", "Highest", "right"], ["lo", "Lowest", "right"], ["avg", "Average", "right"]) : C(["name", "Subject"], ["pass", "Pass", "right"], ["fail", "Fail", "right"], ["rate", "Pass %", "right"]), rows: st.map((s) => ({ id: s.name, name: s.name, appeared: s.appeared, pass: s.pass, fail: s.fail, rate: pct(s.pass, s.appeared), hi: fx(s.hi), lo: s.appeared ? fx(s.lo) : "-", avg: s.appeared ? fx(s.sum / s.appeared) : "-" })) }; }
    case "subjectGpa": case "letterSingle": {
      const sub = o.subject; const r = list.map((it) => ({ it, r: subs(it.result).find((x) => x.name === sub) })).filter((x) => x.r);
      const sorted = type === "subjectGpa" ? r.sort((a, b) => Number(b.r.on100) - Number(a.r.on100)) : r.sort((a, b) => LETTERS.indexOf(a.r.letter) - LETTERS.indexOf(b.r.letter));
      return { title: `${type === "subjectGpa" ? "Subject wise according to GPA" : "Letter grade wise list"}: ${sub || "(choose a subject)"}`, columns: C(...COMMON.map((c) => [c.key, c.label]), ["on100", "Marks (100)", "right"], ["letter", "Grade"], ["gp", "GP", "right"]), rows: sorted.map(({ it, r: x }) => ({ ...base(it), on100: x.missing ? "-" : fx(x.on100), letter: x.letter, gp: fx(x.gp) })) };
    }
    case "analysis": { const t = tally(items); return { title: "Pass and fail result analysis", columns: C(["k", "Item"], ["v", "Value", "right"]), rows: [["Students", t.total], ["Passed", t.pass], ["Failed", t.fail], ["Incomplete", t.inc], ["Pass rate", pct(t.pass, t.total)], ["Average GPA", fx(items.reduce((s, i) => s + (Number(i.result.gpa) || 0), 0) / (items.length || 1))], ["GPA 5.00 (A+ in all)", items.filter((i) => Number(i.result.gpa) >= 5).length], ["Failed in 1 subject", items.filter((i) => i.result.result === "Fail" && failedOf(i).length === 1).length], ["Failed in 2 or more subjects", items.filter((i) => i.result.result === "Fail" && failedOf(i).length >= 2).length]].map(([k, v]) => ({ id: k, k, v })) }; }
    case "teacherPass": {
      const st = new Map(subjectStats(items).map((s) => [s.name, s])); const courseName = (c) => data.courses?.find((x) => x.code === c)?.name;
      return { title: "Teacher wise pass rate", columns: C(["teacher", "Teacher"], ["subject", "Subject"], ["sec", "Class-section"], ["appeared", "Appeared", "right"], ["rate", "Pass %", "right"]), rows: (data.batches || []).filter((b) => b.courseCode !== "*" && b.isClassTeacher !== "Yes" && items.some((i) => i.student.program === b.program && i.student.section === b.section)).map((b) => { const its = items.filter((i) => i.student.program === b.program && i.student.section === b.section); const nm = courseName(b.courseCode); const rs = its.map((i) => subs(i.result).find((r) => r.name === nm)).filter((r) => r && !r.missing); return { id: b.id, teacher: data.teachers?.find((t) => t.id === b.teacherId)?.name || b.teacherId, subject: nm || b.courseCode, sec: `${b.program}-${b.section}`, appeared: rs.length, rate: pct(rs.filter((r) => r.passed).length, rs.length) }; }).filter((r) => r.appeared).sort((a, b) => a.teacher.localeCompare(b.teacher)), _st: st.size };
    }
    case "improve": { const m2 = new Map(items2.map((i) => [i.student.id, i])); return { title: "Improvement: GPA change compared with the other exam", columns: C(...COMMON.map((c) => [c.key, c.label]), ["g1", "GPA (this exam)", "right"], ["g2", "GPA (other exam)", "right"], ["d", "Change", "right"]), rows: list.filter((i) => m2.has(i.student.id)).map((it) => { const g1 = Number(it.result.gpa) || 0; const g2 = Number(m2.get(it.student.id).result.gpa) || 0; return { ...base(it), g1: fx(g1), g2: fx(g2), d: `${g1 - g2 > 0 ? "+" : ""}${fx(g1 - g2)}` }; }).sort((a, b) => Number(b.d) - Number(a.d)) }; }
    case "blankSheet": { const comps = o.compLabels || ["Marks"]; return { title: `Blank mark entry sheet${o.subject ? `: ${o.subject}` : ""}`, columns: [...C(["roll", "Roll"], ["sid", "Student ID"], ["name", "Name"]), ...comps.map((c, i) => ({ key: `c${i}`, label: c })), { key: "sign", label: "Total / Remark" }], rows: [...items].sort((a, b) => Number(a.student.roll) - Number(b.student.roll)).map((it) => base(it)) }; }
    default: return { title: "Report", columns: C(["k", "Report"]), rows: [] };
  }
}
