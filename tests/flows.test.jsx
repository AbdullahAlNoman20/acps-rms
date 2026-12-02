// Behaviour tests for the key business flows (data layer + engine), without a browser.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { dataStore } from "../src/Components/services/dataStore";
import { api } from "../src/Components/services/api";
import { buildCtx, computeExam, computeAggregate, promotionOf } from "../src/engine/calc";
import { COLLECTIONS } from "../src/config/appConfig";

const seed = (n) => JSON.parse(readFileSync(`public/data/${n}.json`, "utf8"));
const load = async () => { const d = {}; for (const n of COLLECTIONS) d[n] = await api.list(n); return d; };

beforeAll(() => { globalThis.fetch = async (u) => ({ ok: true, json: async () => seed(String(u).replace("/data/", "").replace(".json", "")) }); dataStore.init(); });

describe("33 pass rule", () => {
  it("switching ONE student to 33 changes only that student", async () => {
    let d = await load(); let ctx = buildCtx(d);
    const fail = d.students.find((s) => s.status === "Active" && s.passRule === "45" && computeExam(ctx, s, "2026-second")?.result === "Fail");
    expect(fail).toBeTruthy();
    const other = d.students.find((s) => s.id !== fail.id && s.passRule === "45" && s.program === fail.program);
    const before = computeExam(ctx, other, "2026-second");
    await api.update("students", fail.id, { passRule: "33" });
    d = await load(); ctx = buildCtx(d);
    const after = computeExam(ctx, d.students.find((s) => s.id === fail.id), "2026-second");
    expect(after.rule).toBe("33");
    expect(computeExam(ctx, d.students.find((s) => s.id === other.id), "2026-second").gpa).toBe(before.gpa);
  });
});

describe("workflow data", () => {
  it("grace marks count only after approval", async () => {
    let d = await load(); const g = d.grace.find((x) => x.status === "pending");
    const s = d.students.find((x) => x.id === g.studentId);
    const a = computeExam(buildCtx(d), s, g.examId).rows.find((r) => r.code === g.courseCode);
    await api.update("grace", g.id, { status: "approved" });
    d = await load();
    const b = computeExam(buildCtx(d), d.students.find((x) => x.id === g.studentId), g.examId).rows.find((r) => r.code === g.courseCode);
    expect(b.total).toBeGreaterThanOrEqual(a.total + g.marks - 0.01);
  });
  it("audit log records every change", async () => { const d = await load(); expect(d.audit.some((a) => a.entity === "students" && a.action === "update")).toBe(true); });
  it("class X aggregate uses 4 school exams with scheme weights", async () => {
    const d = await load(); const ctx = buildCtx(d); const x = d.students.find((s) => s.program === "X" && s.status === "Active");
    const agg = computeAggregate(ctx, x, "staff"); expect(agg.examsUsed).toEqual(["First Term", "Second Term", "Pre-Test", "Final Test"]); expect(agg.gpa).toBeGreaterThanOrEqual(0);
  });
  it("student only sees published exams in aggregate", async () => {
    const d = await load(); const ctx = buildCtx(d); const x = d.students.find((s) => s.program === "X" && s.status === "Active");
    expect(computeAggregate(ctx, x, "student").examsUsed).not.toContain("Final Test");
    expect(promotionOf(ctx, x, computeAggregate(ctx, x, "staff")).decision).toBe("Passed Out");
  });
  it("editing a formula changes results (IT Head can change logic)", async () => {
    let d = await load(); const s = d.students.find((x) => x.program === "IX" && x.passRule === "45" && x.status === "Active");
    const before = computeExam(buildCtx(d), s, "2026-first").totalMarks;
    await api.update("ruleFormulas", "componentConvert", { expr: "raw * pr / 100 * 0.9" });
    d = await load(); const after = computeExam(buildCtx(d), s, "2026-first").totalMarks;
    expect(after).toBeLessThan(before);
  });
});

// ---- ERP additions: date permissions, class grade tables, reports
import { partAccess } from "../src/Components/utils/entryWindows";
import { buildReport, REPORTS } from "../src/engine/reportBuilders";
import { assignPositions, tablesFor } from "../src/engine/calc";
const dayStr = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
describe("marks entry date permissions", () => {
  const exam = { id: "E1", status: "entry_open", entryEnd: dayStr(5) }; const batch = { program: "IX", version: "Bangla", section: "A", group: "Science", courseCode: "109" };
  it("is open inside the exam period when no window is set", () => expect(partAccess({ windows: [], exam, batch, teacherId: "T01", comp: "subj" }).open).toBe(true));
  it("a part window in the future keeps that part closed", () => expect(partAccess({ windows: [{ examId: "E1", component: "subj", kind: "window", from: dayStr(2), to: dayStr(4) }], exam, batch, teacherId: "T01", comp: "subj" }).open).toBe(false));
  it("other parts are not affected by that window", () => expect(partAccess({ windows: [{ examId: "E1", component: "subj", kind: "window", from: dayStr(2), to: dayStr(4) }], exam, batch, teacherId: "T01", comp: "obj" }).open).toBe(true));
  it("revoke beats everything", () => expect(partAccess({ windows: [{ examId: "E1", teacherId: "T01", component: "*", kind: "revoke", from: dayStr(-1), to: dayStr(1), reason: "x" }], exam, batch, teacherId: "T01", comp: "obj" }).open).toBe(false));
  it("grant opens a closed exam for one teacher only", () => { const closed = { ...exam, entryEnd: dayStr(-3) }; const w = [{ examId: "E1", teacherId: "T01", component: "*", kind: "grant", from: dayStr(-1), to: dayStr(2) }]; expect(partAccess({ windows: w, exam: closed, batch, teacherId: "T01", comp: "obj" }).open).toBe(true); expect(partAccess({ windows: w, exam: closed, batch, teacherId: "T02", comp: "obj" }).open).toBe(false); });
});
describe("class grade tables and reports", () => {
  it("a class table overrides the school table only for that class", async () => {
    const d = await load(); const ctx = buildCtx({ ...d, gradeTables: [...d.gradeTables, { id: "gt-standard-V", programs: ["V"], kind: "standard", rows: [{ min: 50, letter: "B", gp: 3 }, { min: 0, letter: "F", gp: 0 }] }] });
    expect(tablesFor(ctx, "V").standard.length).toBe(2); expect(tablesFor(ctx, "IX").standard.length).toBeGreaterThan(2);
  });
  it("every report of the Report Center runs on real data", async () => {
    const d = await load(); const ctx = buildCtx(d); const pool = d.students.filter((s) => s.status === "Active" && s.program === "IX");
    const items = assignPositions(pool.map((s) => ({ student: s, result: computeExam(ctx, s, "2026-second") })).filter((x) => x.result), ctx);
    REPORTS.forEach((r) => { const out = buildReport(r.id, { items, items2: items, ctx, data: d, o: { subject: items[0].result.main[0].name } }); expect(out.columns.length).toBeGreaterThan(0); expect(Array.isArray(out.rows)).toBe(true); });
  });
});
