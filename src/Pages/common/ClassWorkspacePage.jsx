import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useBasePath } from "../../Components/hooks/useBasePath";
import PageHeader from "../../Components/Shared/PageHeader";
import Card from "../../Components/Shared/Card";
import Tabs from "../../Components/Shared/Tabs";
import ClassDetailPage from "./ClassDetailPage";
import { MarkDistributionPanel } from "./MarkDistributionPage";
import { GradingPanel } from "./GradingPage";
import { EntryPermissionPanel } from "./EntryPermissionPage";

// Class Workspace: everything of ONE class in one place (subjects, marks rules, grades, dates, teachers, reports).
export default function ClassWorkspacePage() {
  const { program } = useParams(); const base = useBasePath(); const [tab, setTab] = useState("overview");
  const tabs = [{ value: "overview", label: "Overview" }, { value: "marks", label: "Subjects and marks rules" }, { value: "grades", label: "Grading" }, { value: "perm", label: "Date permissions" }, { value: "people", label: "Teachers and routine" }, { value: "reports", label: "Reports" }];
  const link = (to, t, d) => (<Link key={to} to={`${base}/${to}`} className="block rounded-xl border border-ink-100 bg-white p-4 hover:border-brand-300"><p className="text-sm font-semibold text-ink-900">{t}</p><p className="mt-1 text-xs text-ink-500">{d}</p></Link>);
  return (
    <>
      <PageHeader title={`Class ${program} workspace`} subtitle="Students, subjects, teachers, rules and reports of this class" />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === "overview" && <ClassDetailPage />}
      {tab === "marks" && <MarkDistributionPanel program={program} />}
      {tab === "grades" && <GradingPanel program={program} />}
      {tab === "perm" && <EntryPermissionPanel program={program} />}
      {tab === "people" && <Card><div className="grid gap-3 sm:grid-cols-2">{link(`planner?program=${program}`, "Teacher Planner", "Give a teacher to each subject and choose the class teacher.")}{link(`routine?program=${program}`, "Class routine", "Weekly period plan of each section.")}{link(`students/curriculum`, "Assign curriculum", "Optional and 4th subject of each student.")}{link("data/students", "Students", "Open the student list of this class.")}</div></Card>}
      {tab === "reports" && <Card><div className="grid gap-3 sm:grid-cols-2">{link("report-center", "Report Center", "Merit list, failed list, tabulation and more.")}{link("results", "Result Board", "Results and transcripts of this class.")}{link("exams", "Exam Journey", "Exams of this class and their steps.")}{link("special-pass", "Special pass (33 rule)", "Students who failed at 45.")}</div></Card>}
    </>
  );
}
