// Runs every report of the Report Center on the demo data and checks it returns rows. Run: node scripts/verifyReports.mjs
import { readFileSync, readdirSync } from "node:fs";
import { buildCtx, computeExam, computeAggregate, assignPositions } from "../src/engine/calc.js";
import { REPORTS, buildReport } from "../src/engine/reportBuilders.js";
const data = Object.fromEntries(readdirSync("public/data").filter((f) => f.endsWith(".json")).map((f) => [f.replace(".json", ""), JSON.parse(readFileSync(`public/data/${f}`, "utf8"))]));
const ctx = buildCtx(data);
let bad = 0;
for (const [program, scope] of [["IX", "2026-second"], ["X", "aggregate"], ["V", "2026-first"]]) {
  const pool = data.students.filter((s) => s.status === "Active" && s.program === program);
  const mk = (sc) => assignPositions(pool.map((s) => ({ student: s, result: sc === "aggregate" ? computeAggregate(ctx, s, "staff") : computeExam(ctx, s, sc) })).filter((x) => x.result), ctx);
  const items = mk(scope); const items2 = mk(program === "X" ? "2026-first" : "2026-first");
  const subject = items[0]?.result.main[0]?.name;
  for (const r of REPORTS) {
    try { const out = buildReport(r.id, { items, items2, ctx, data, o: { subject, status: "all", sort: "merit" } });
      if (!out.columns?.length || !Array.isArray(out.rows)) throw new Error("bad shape");
      if (!out.rows.length && !["absentAll", "rule33", "withheld", "failed", "failedMarks", "failedContact"].includes(r.id)) { console.log(`  empty: Class ${program} ${r.id}`); }
    } catch (e) { bad++; console.log(`FAIL Class ${program} ${r.id}: ${e.message}`); }
  }
  console.log(`Class ${program} (${scope}): ${items.length} students, ${REPORTS.length} reports run`);
}
console.log(bad ? `${bad} FAILED` : "ALL REPORTS OK"); process.exit(bad ? 1 : 0);
