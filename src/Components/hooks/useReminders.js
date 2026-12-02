import { useEffect } from "react";
import { useCollections } from "./useCollection";
import { useAuth } from "./useAuth";
import { pushNotifications } from "../utils/notify";
import { canWorkOnBatch } from "../utils/classTeacher";
import { daysLeft, fmtDate, today } from "../utils/format";

// Runs once a day when the IT Head opens the app (no server yet):
//  - 1 day before / on the last day of marks entry: remind every teacher who still has marks to submit
//  - when every batch of an exam is submitted: tell the IT Head
export function useReminders() {
  const { user } = useAuth();
  const boss = !!user && ["it_head", "it_admin"].includes(user.role);
  const { data, loading } = useCollections(["exams", "batches", "users", "submissions"]);
  useEffect(() => {
    if (!boss || loading) return;
    const key = `acps_rms:reminded:${today()}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* ignore */ }
    const out = []; const heads = data.users.filter((u) => u.role === "it_head" && u.status === "Active");
    data.exams.filter((e) => e.status === "entry_open").forEach((e) => {
      const batches = data.batches.filter((b) => e.programs.includes(b.program) && b.courseCode !== "*");
      const pending = batches.filter((b) => data.submissions.find((s) => s.id === `${e.id}|${b.id}`)?.status !== "submitted");
      const d = daysLeft(e.entryEnd);
      if (!batches.length) return;
      if (!pending.length) { heads.forEach((u) => out.push({ userId: u.id, kind: "alldone", ref: e.id, link: `/app/it-head/exams/${e.id}`, title: `All marks submitted: ${e.name}`, body: "Every class has submitted its marks. You can close marks entry and run the calculation." })); return; }
      if (d < 0 || d > 1) return;
      data.users.filter((u) => u.role === "teacher" && u.status === "Active" && u.teacherId).forEach((u) => {
        const mine = pending.filter((b) => canWorkOnBatch(data.batches, u.teacherId, b)).length;
        if (mine) out.push({ userId: u.id, kind: "deadline", ref: `${e.id}|${today()}`, link: "/app/teacher/entry", title: `মার্ক জমার ${d === 0 ? "শেষ দিন আজ" : "শেষ দিন কাল"}: ${e.name}`, body: `আপনার ${mine}টি বিষয়ের মার্ক এখনো জমা হয়নি। শেষ তারিখ ${fmtDate(e.entryEnd)}।` });
      });
    });
    if (out.length) pushNotifications(out);
  }, [boss, loading]); // eslint-disable-line react-hooks/exhaustive-deps
}
