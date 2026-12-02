import { Navigate } from "react-router-dom";
import ITHeadDashboard from "./pages/ITHeadDashboard";
import StudentImportPage from "./pages/StudentImportPage";
import AssignCurriculumPage from "./pages/AssignCurriculumPage";
import EntryListPage from "../teacher/pages/EntryListPage";
import EntryGridPage from "../teacher/pages/EntryGridPage";
import AttendancePage from "../teacher/pages/AttendancePage";
import ExamsPage from "../../common/ExamsPage";
import ExamDetailPage from "../../common/ExamDetailPage";
import ResultsPage from "../../common/ResultsPage";
import ResultViewPage from "../../common/ResultViewPage";
import ReportsHub from "../../common/ReportsHub";
import ReportRunner from "../../common/ReportRunner";
import YearEndPage from "../../common/YearEndPage";
import ExtensionsPage from "../../common/ExtensionsPage";
import CorrectionsPage from "../../common/CorrectionsPage";
import GracePage from "../../common/GracePage";
import SpecialPassPage from "../../common/SpecialPassPage";
import SetupHub from "../../common/SetupHub";
import RulesPage from "../../common/RulesPage";
import LabelsPage from "../../common/LabelsPage";
import PermissionsPage from "../../common/PermissionsPage";
import SmsPage from "../../common/SmsPage";
import TicketsPage from "../../common/TicketsPage";
import TicketNewPage from "../../common/TicketNewPage";
import TicketDetailPage from "../../common/TicketDetailPage";
import AuditPage from "../../common/AuditPage";
import SettingsPage from "../../common/SettingsPage";
import CrudPage from "../../../Components/Shared/CrudPage";
import PermissionGate from "../../../Components/Shared/PermissionGate";
import ClassesPage from "../../common/ClassesPage";
import ClassWorkspacePage from "../../common/ClassWorkspacePage";
import StudentDetailPage from "../../common/StudentDetailPage";
import GuidePage from "../../common/GuidePage";
import TeachersPage from "../../common/TeachersPage";
import TeacherDetailPage from "../../common/TeacherDetailPage";
import PlannerPage from "../../common/PlannerPage";
import HubPage from "../../common/HubPage";
import FuturePlanPage from "../../common/FuturePlanPage";
import MarkChartPage from "../../common/MarkChartPage";
// ERP modules
import ModulesPage from "../../common/ModulesPage";
import ModuleDashboardPage from "../../common/ModuleDashboardPage";
import RoutinePage from "../../common/RoutinePage";
import BulkPrintPage from "../../common/BulkPrintPage";
import MarkDistributionPage from "../../common/MarkDistributionPage";
import GradingPage from "../../common/GradingPage";
import MeritSetupPage from "../../common/MeritSetupPage";
import RunningTermPage from "../../common/RunningTermPage";
import EntryPermissionPage from "../../common/EntryPermissionPage";
import GrantRevokePage from "../../common/GrantRevokePage";
import ResultConfigPage from "../../common/ResultConfigPage";
import ExamStudioPage, { LabelCustomPage } from "../../common/ExamStudioPage";
import CourseSetupPage from "../../common/CourseSetupPage";
import AddCourseLatePage from "../../common/AddCourseLatePage";
import ExamAttendancePage from "../../common/ExamAttendancePage";
import ReportCenterPage from "../../common/ReportCenterPage";
import { StudentInfoPage, ParadeStatePage, StudentArchivePage, GenerateIdPage, StudentsBulkPage } from "../../common/sicsPages";
import { IdCardPage, AdmitCardPage, SeatPlanPage, TestimonialPage, TransferCertificatePage, TransportCardPage } from "../../common/instrumentPages";
import { ReceivablesPage, FeeCollectPage, FeeReportsPage } from "../../common/feePages";
import { DailyAttendancePage, AbsentNoticePage, AttendanceReportPage, LibraryDeskPage, LibraryReportPage, AssignSchedulePage, StaffAttendancePage, PayrollPage, PayrollReportPage, StockSummaryPage, LedgerPage, TrialBalancePage, IncomeStatementPage, TeacherRoutinePage } from "../../common/erpPages";
const gate = (perm, el) => <PermissionGate perm={perm} showNote>{el}</PermissionGate>;

const ITHeadRoutes = [
  { index: true, element: <Navigate to="dashboard" replace /> },
  { path: "dashboard", element: <ITHeadDashboard /> }, { path: "modules", element: <ModulesPage /> }, { path: "m/:moduleId", element: <ModuleDashboardPage /> },
  // RMS - marks input
  { path: "entry", element: <EntryListPage /> }, { path: "entry/:examId/:batchId", element: <EntryGridPage /> }, { path: "attendance", element: <AttendancePage /> }, { path: "exam-attendance", element: <ExamAttendancePage /> },
  { path: "exams", element: <ExamsPage /> }, { path: "exams/:id", element: <ExamDetailPage /> },
  { path: "results", element: <ResultsPage /> }, { path: "results/print", element: <BulkPrintPage /> }, { path: "results/view/:studentId/:scope", element: <ResultViewPage /> },
  { path: "reports", element: <ReportsHub /> }, { path: "reports/:type", element: <ReportRunner /> }, { path: "report-center", element: <ReportCenterPage /> },
  { path: "year-end", element: gate("yearend.prepare", <YearEndPage />) },
  { path: "extensions", element: <ExtensionsPage /> }, { path: "corrections", element: <CorrectionsPage /> },
  { path: "grace", element: <GracePage /> }, { path: "special-pass", element: <SpecialPassPage /> },
  // RMS - setup
  { path: "running-term", element: <RunningTermPage /> }, { path: "label-custom", element: <LabelCustomPage /> }, { path: "grading", element: <GradingPage /> }, { path: "merit-setup", element: <MeritSetupPage /> }, { path: "mark-distribution", element: <MarkDistributionPage /> },
  { path: "entry-permission", element: <EntryPermissionPage /> }, { path: "grant-revoke", element: <GrantRevokePage /> },
  { path: "course-setup", element: <CourseSetupPage /> }, { path: "add-course-late", element: <AddCourseLatePage /> },
  { path: "result-config", element: <ResultConfigPage /> }, { path: "result-config/:examId/:program", element: <ExamStudioPage /> },
  { path: "students/import", element: gate("students.manage", <StudentImportPage />) },
  { path: "students/curriculum", element: gate("students.manage", <AssignCurriculumPage />) },
  { path: "data/:entity", element: <CrudPage /> }, { path: "data/:entity/:id", element: <CrudPage /> },
  { path: "setup", element: <HubPage hub="setup" title="Setup" /> }, { path: "lists", element: <SetupHub /> },
  { path: "rules", element: gate("customize.manage", <RulesPage />) }, { path: "labels", element: gate("customize.manage", <LabelsPage />) },
  { path: "permissions", element: gate("permissions.manage", <PermissionsPage />) },
  { path: "sms", element: <SmsPage /> },
  { path: "support", element: <TicketsPage /> }, { path: "support/new", element: <TicketNewPage /> }, { path: "support/:id", element: <TicketDetailPage /> },
  { path: "audit", element: gate("audit.view", <AuditPage />) }, { path: "settings", element: <SettingsPage /> },
  { path: "classes", element: <ClassesPage /> }, { path: "classes/:program", element: <ClassWorkspacePage /> }, { path: "students/:id", element: <StudentDetailPage /> },
  { path: "teachers", element: gate("users.manage", <TeachersPage />) }, { path: "teachers/:id", element: gate("users.manage", <TeacherDetailPage />) }, { path: "planner", element: gate("batches.manage", <PlannerPage />) },
  { path: "approvals", element: <HubPage hub="approvals" title="Approvals" /> }, { path: "customize", element: gate("customize.manage", <HubPage hub="customize" title="Customize" />) },
  { path: "guide", element: <GuidePage /> }, { path: "future", element: gate("customize.manage", <FuturePlanPage />) }, { path: "markchart/:id", element: <MarkChartPage /> },
  // SICS
  { path: "student-info", element: <StudentInfoPage /> }, { path: "parade-state", element: <ParadeStatePage /> }, { path: "student-archive", element: <StudentArchivePage /> }, { path: "gen-id", element: <GenerateIdPage /> }, { path: "students-bulk", element: <StudentsBulkPage /> },
  { path: "instruments/id-card", element: <IdCardPage /> }, { path: "instruments/admit-card", element: <AdmitCardPage /> }, { path: "instruments/seat-plan", element: <SeatPlanPage /> },
  { path: "instruments/testimonial", element: <TestimonialPage /> }, { path: "instruments/transfer-certificate", element: <TransferCertificatePage /> }, { path: "instruments/transport-card", element: <TransportCardPage /> },
  { path: "receivables", element: <ReceivablesPage /> }, { path: "fee-collect", element: <FeeCollectPage /> }, { path: "fee-reports", element: <FeeReportsPage /> },
  // ANS, LMS, HRM, PMS, IMS, FAMS, CRMS
  { path: "daily-attendance", element: <DailyAttendancePage /> }, { path: "absent-notice", element: <AbsentNoticePage /> }, { path: "attendance-report", element: <AttendanceReportPage /> },
  { path: "library-desk", element: <LibraryDeskPage /> }, { path: "library-report", element: <LibraryReportPage /> },
  { path: "assign-schedule", element: <AssignSchedulePage /> }, { path: "staff-attendance", element: <StaffAttendancePage /> },
  { path: "payroll", element: <PayrollPage /> }, { path: "payroll-report", element: <PayrollReportPage /> }, { path: "stock-summary", element: <StockSummaryPage /> },
  { path: "ledger", element: <LedgerPage /> }, { path: "trial-balance", element: <TrialBalancePage /> }, { path: "income-statement", element: <IncomeStatementPage /> },
  { path: "routine", element: <RoutinePage /> }, { path: "teacher-routine", element: <TeacherRoutinePage /> },
];
export default ITHeadRoutes;
