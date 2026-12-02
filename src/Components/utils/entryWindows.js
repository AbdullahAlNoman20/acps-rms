import { daysLeft } from "./format";

// Date permissions for marks entry (set in Marks Input Permission and Grant/Revoke Permission).
// entryWindows record: { id, examId, program, version, group, section, courseCode, component, teacherId, kind, from, to, reason }
//   "*" (or "" for teacherId/group) = applies to everything.   kind: "window" | "grant" | "revoke"
//   window = marks of this part can be entered only between from..to (inside the exam's entry period)
//   grant  = open even if the exam period is over (until the exam is published)
//   revoke = closed between from..to, whatever else says
// The most specific record wins: a record that names more things (teacher, subject, part, section...) beats a general one.
const wild = (v) => v === undefined || v === null || v === "" || v === "*";
const covers = (w) => (!w.from || daysLeft(w.from) <= 0) && (!w.to || daysLeft(w.to) >= 0);
function applies(w, exam, batch, teacherId, comp) {
  if (!wild(w.examId) && w.examId !== exam.id) return false;
  if (!wild(w.program) && w.program !== batch.program) return false;
  if (!wild(w.version) && w.version !== batch.version) return false;
  if (!wild(w.group) && batch.group !== "All" && w.group !== batch.group) return false;
  if (!wild(w.section) && w.section !== batch.section) return false;
  if (!wild(w.courseCode) && w.courseCode !== batch.courseCode) return false;
  if (!wild(w.component) && w.component !== comp) return false;
  if (!wild(w.teacherId) && w.teacherId !== teacherId) return false;
  return true;
}
const score = (w) => ["examId", "program", "version", "group", "section", "courseCode", "component", "teacherId"].filter((k) => !wild(w[k])).length;

// -> { open, reason, from, to }  for ONE part (component) of ONE batch.
export function partAccess({ windows = [], exam, batch, teacherId, comp }) {
  const all = windows.filter((w) => applies(w, exam, batch, teacherId, comp));
  const revoke = all.filter((w) => w.kind === "revoke" && covers(w)).sort((a, b) => score(b) - score(a))[0];
  if (revoke) return { open: false, reason: `Closed by the IT Head${revoke.reason ? `: ${revoke.reason}` : ""}.` };
  const examOpen = exam.status === "entry_open" && daysLeft(exam.entryEnd) >= 0;
  const grant = all.filter((w) => w.kind === "grant" && covers(w)).sort((a, b) => score(b) - score(a))[0];
  if (grant && exam.status !== "published") return { open: true, from: grant.from, to: grant.to, reason: "Extra time given by the IT Head." };
  if (!examOpen) return { open: false, reason: "Marks entry is closed for this exam." };
  const wins = all.filter((w) => w.kind === "window").sort((a, b) => score(b) - score(a));
  if (wins.length) {
    const top = score(wins[0]); const ok = wins.filter((w) => score(w) === top).find(covers); // the most specific windows decide
    if (!ok) { const w = wins[0]; return { open: false, from: w.from, to: w.to, reason: `This part can be entered from ${w.from} to ${w.to}.` }; }
    return { open: true, from: ok.from, to: ok.to };
  }
  return { open: true };
}
