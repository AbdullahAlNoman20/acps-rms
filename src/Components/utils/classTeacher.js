// FILE: src/Components/utils/classTeacher.js  [NEW]
import { unique } from "./format";

export const sameSection = (a, b) => a.program === b.program && a.version === b.version && a.section === b.section;

// Sections where this teacher is the class teacher.
export const myClassSections = (batches, teacherId) =>
  teacherId ? (batches || []).filter((b) => b.teacherId === teacherId && b.isClassTeacher === "Yes") : [];

// A teacher may work on a batch if it is theirs OR they are the class teacher of that batch's section.
export function canWorkOnBatch(batches, teacherId, batch) {
  if (!teacherId || !batch) return false;
  if (batch.teacherId === teacherId) return true;
  return myClassSections(batches, teacherId).some((c) => sameSection(c, batch));
}

// Every subject a section studies: [{ key, group, code, name }] (same rule the Teacher Planner uses).
export function sectionSubjectRows(data, program, version, section) {
  const studs = (data.students || []).filter((s) => s.status === "Active" && s.program === program && s.version === version && s.section === section);
  return unique(studs.map((s) => s.group)).flatMap((g) => {
    const d = (data.markDistributions || []).find((x) => x.programs.includes(program) && (x.group === "General" || x.group === g));
    const gs = studs.filter((s) => s.group === g);
    return (d?.courses || [])
      .filter((c) => (!c.religion || gs.some((s) => s.religion === c.religion)) && (c.role !== "fourthOnly" || gs.some((s) => s.fourthSubject === c.code)))
      .map((c) => ({ key: `${g}|${c.code}`, group: g, code: c.code, name: c.name }));
  });
}

// Subjects of a class-teacher's section that have no teacher yet -> new batches owned by the class teacher.
export function missingClassBatches(data, exam) {
  const out = new Map();
  const batches = data.batches || [];
  batches.filter((b) => b.isClassTeacher === "Yes" && (exam.programs || []).includes(b.program)).forEach((ct) => {
    sectionSubjectRows(data, ct.program, ct.version, ct.section).forEach((r) => {
      const exists = batches.some((b) => sameSection(b, ct) && b.courseCode === r.code && b.group === r.group);
      if (exists) return;
      const id = `B-CT-${ct.program}-${ct.version}-${ct.section}-${r.group}-${r.code}`;
      out.set(id, { id, teacherId: ct.teacherId, program: ct.program, version: ct.version, section: ct.section, group: r.group, courseCode: r.code, isClassTeacher: "No", canEnter: "Yes", grantUntil: "" });
    });
  });
  return [...out.values()];
}

// Login users who are class teachers in the given classes: [{ userId, sections: ["IX-A (Bangla)"] }]
export function classTeacherRecipients(data, programs) {
  const byTeacher = new Map();
  (data.batches || []).filter((b) => b.isClassTeacher === "Yes" && (programs || []).includes(b.program)).forEach((b) => {
    byTeacher.set(b.teacherId, [...(byTeacher.get(b.teacherId) || []), `${b.program}-${b.section} (${b.version})`]);
  });
  return (data.users || [])
    .filter((u) => u.role === "teacher" && u.status === "Active" && byTeacher.has(u.teacherId))
    .map((u) => ({ userId: u.id, sections: unique(byTeacher.get(u.teacherId)) }));
}