// ERP MODULES. Choosing a module on the launcher changes the whole left menu to that module's menu.
// item: { label, to, icon, perm? }   `to` is relative to /app/it-head  ("data/<list>" opens a generic list page).
import {
  FiHome, FiEdit3, FiUserCheck, FiUserX, FiFlag, FiAward, FiBarChart2, FiFileText, FiCheckSquare, FiCheckCircle, FiLayers, FiClock, FiType, FiSliders, FiPercent,
  FiUsers, FiKey, FiBook, FiBookOpen, FiSettings, FiTag, FiDatabase, FiLock, FiRefreshCw, FiTrendingUp, FiList, FiLifeBuoy, FiHelpCircle, FiGrid, FiCreditCard, FiBellOff,
  FiDollarSign, FiBox, FiCalendar, FiShield, FiUser, FiUpload, FiHash, FiSearch, FiArchive, FiAward as FiScholar, FiImage, FiPrinter, FiTruck, FiMapPin, FiShoppingCart, FiInbox,
  FiPackage, FiPieChart, FiTable, FiLogIn, FiAlertTriangle, FiPhone, FiBriefcase, FiMail, FiColumns, FiMonitor, FiEdit, FiFilePlus,
} from "react-icons/fi";

const i = (label, to, icon, perm) => ({ label, to, icon, perm });
const g = (group, ...items) => ({ group, items });

export const MODULES = [
  { id: "sics", code: "SICS", name: "Student Information & Collection System", short: "Student Information & Collection", icon: FiCreditCard, home: "m/sics",
    about: "Admission, student book, ID/admit cards, certificates, fees, receivables and transactions.",
    nav: [
      g(null, i("Module Home", "m/sics", FiHome)),
      g("Student Admission", i("Admission (Real Time)", "data/admissions", FiFilePlus), i("Generate Student ID", "gen-id", FiHash), i("Import Student - Excel", "students/import", FiUpload, "students.manage")),
      g("Student Book", i("Student Info - Details", "student-info", FiUser), i("Student Book - Current", "data/students", FiUsers, "students.manage"), i("Student Parade State", "parade-state", FiList), i("Scholarship Book", "data/scholarships", FiAward), i("Student Book - Archive", "student-archive", FiArchive)),
      g("Student Instrument", i("ID Card", "instruments/id-card", FiCreditCard), i("Admit Card", "instruments/admit-card", FiFileText), i("Transfer Certificate", "instruments/transfer-certificate", FiFileText), i("Testimonial", "instruments/testimonial", FiAward), i("Seat Plan", "instruments/seat-plan", FiColumns), i("Transport ID Card", "instruments/transport-card", FiTruck)),
      g("Setup Fees Chart", i("Yearly Fees Chart", "data/feeHeads", FiDollarSign), i("Remission & Recurring", "data/remissions", FiPercent)),
      g("Transport Book", i("Routes", "data/transportRoutes", FiMapPin), i("Assign Transport", "data/transportAssign", FiTruck)),
      g("Collection", i("Receivable (Generate Dues)", "receivables", FiInbox), i("Transaction (Collect Fees)", "fee-collect", FiDollarSign), i("Money Receipts", "data/transactions", FiFileText), i("Fee Reports", "fee-reports", FiBarChart2)),
      g("Manage", i("Manage Student Info (Bulk)", "students-bulk", FiEdit), i("Houses", "data/houses", FiFlag), i("Student Promotion / Year End", "year-end", FiTrendingUp, "yearend.prepare")),
    ] },
  { id: "ans", code: "ANS", name: "Absent Notification System", short: "Absent Notification", icon: FiBellOff, home: "m/ans",
    about: "Take daily attendance and notify guardians of absent students by SMS.",
    nav: [
      g(null, i("Module Home", "m/ans", FiHome)),
      g("Attendance", i("Daily Attendance", "daily-attendance", FiUserCheck), i("Absent Notice (SMS)", "absent-notice", FiBellOff), i("Attendance Report", "attendance-report", FiBarChart2)),
      g("Records", i("Attendance Records", "data/dailyAttendance", FiList), i("Notice Log", "data/absentNotices", FiMail), i("SMS Templates", "data/smsTemplates", FiFileText), i("SMS Center", "sms", FiPhone)),
    ] },
  { id: "rms", code: "RMS", name: "Result Management System", short: "Result Management", icon: FiCheckSquare, home: "dashboard",
    about: "Exams, marks input, grading rules, permissions, reports, transcripts and result publishing.",
    nav: [
      g(null, i("Dashboard", "dashboard", FiHome)),
      g("Marks Input", i("Mark Input - Term & Monthly", "entry", FiEdit3), i("Attendance & Remarks", "attendance", FiUserCheck), i("Exam Attendance (Absent)", "exam-attendance", FiUserX)),
      g("Exams & Result", i("Exam Journey", "exams", FiFlag), i("Result Board", "results", FiAward), i("Report Center", "report-center", FiBarChart2), i("Report Shelf", "reports", FiFileText), i("Approval Center", "approvals", FiCheckSquare), i("Special Pass (33 rule)", "special-pass", FiCheckCircle)),
      g("Setup Result", i("Setup Reference Exam", "data/examSchemes", FiLayers, "setup.manage"), i("Setup Running Term", "running-term", FiClock), i("Label Customisation", "label-custom", FiType), i("Setup Letter Grade", "grading", FiSliders), i("Setup Merit Parameter", "merit-setup", FiTrendingUp), i("Mark Distribution", "mark-distribution", FiPercent)),
      g("Teachers and Permission", i("Teacher Info", "teachers", FiUsers, "users.manage"), i("Batch Setup", "planner", FiLayers, "batches.manage"), i("Marks Input Permission", "entry-permission", FiKey), i("Grant / Revoke Permission", "grant-revoke", FiLock)),
      g("Course Setup", i("Course", "course-setup", FiBook), i("Assign Curriculum", "students/curriculum", FiBookOpen, "students.manage"), i("Add New Course After Marks Input", "add-course-late", FiFilePlus)),
      g("RMS Settings", i("Rule Studio", "rules", FiSettings, "customize.manage"), i("Names (Labels)", "labels", FiTag, "customize.manage"), i("Status Codes", "data/statusCodes", FiAlertTriangle), i("Custom Fields", "data/customFields", FiDatabase), i("Access (Permissions)", "permissions", FiShield, "permissions.manage")),
      g("Year End", i("Result Configuration", "result-config", FiSliders), i("Class Workspace", "classes", FiGrid), i("Year End & Promotion", "year-end", FiRefreshCw, "yearend.prepare")),
      g("System", i("Change Trail", "audit", FiList, "audit.view"), i("Help Desk", "support", FiLifeBuoy), i("How To", "guide", FiHelpCircle), i("Settings & School Profile", "settings", FiSettings)),
    ] },
  { id: "lms", code: "LMS", name: "Library Management System", short: "Library Management", icon: FiBook, home: "m/lms",
    about: "Books, members, issue and return, overdue fines.",
    nav: [
      g(null, i("Module Home", "m/lms", FiHome)),
      g("Library", i("Library Desk (Issue / Return)", "library-desk", FiBookOpen), i("Overdue & Fines", "library-report", FiAlertTriangle)),
      g("Catalogue", i("Books", "data/books", FiBook), i("Book Categories", "data/bookCategories", FiTag), i("Issue Records", "data/bookIssues", FiList)),
    ] },
  { id: "hrm", code: "HRM", name: "Human Resource Management", short: "Human Resource", icon: FiUsers, home: "m/hrm",
    about: "Employees, schedules, staff attendance, leave and service book.",
    nav: [
      g(null, i("Module Home", "m/hrm", FiHome)),
      g("Employee", i("Employees", "data/employees", FiUsers), i("Teacher Info", "teachers", FiUser, "users.manage"), i("Departments", "data/departments", FiBriefcase), i("Designations", "data/designations", FiTag), i("Service Book", "data/serviceRecords", FiFileText)),
      g("Attendance", i("Schedule Group", "data/scheduleGroups", FiClock), i("Assign Schedule Group", "assign-schedule", FiUserCheck), i("Staff Attendance", "staff-attendance", FiLogIn)),
      g("Calendar & Leave", i("Employee Calendar (Holidays)", "data/holidays", FiCalendar), i("Leave Types", "data/leaveTypes", FiTag), i("Leave Book", "data/leaveRequests", FiInbox)),
    ] },
  { id: "pms", code: "PMS", name: "Payroll Management System", short: "Payroll", icon: FiDollarSign, home: "m/pms",
    about: "Salary heads, salary setup, monthly payroll and payslips.",
    nav: [
      g(null, i("Module Home", "m/pms", FiHome)),
      g("Payroll", i("Salary Heads", "data/salaryHeads", FiTag), i("Salary Setup", "data/salaryStructures", FiSliders), i("Run Payroll", "payroll", FiDollarSign), i("Payslips", "data/payslips", FiFileText), i("Payroll Report", "payroll-report", FiBarChart2)),
    ] },
  { id: "ims", code: "IMS", name: "Inventory Management System", short: "Inventory", icon: FiBox, home: "m/ims",
    about: "Items, suppliers, stock in/out, requisitions and stock summary.",
    nav: [
      g(null, i("Module Home", "m/ims", FiHome)),
      g("Inventory", i("Items", "data/inventoryItems", FiPackage), i("Item Categories", "data/itemCategories", FiTag), i("Suppliers", "data/suppliers", FiTruck), i("Stock In / Out", "data/stockMoves", FiRefreshCw), i("Requisitions", "data/requisitions", FiShoppingCart), i("Stock Summary", "stock-summary", FiPieChart)),
    ] },
  { id: "fams", code: "FAMS", name: "Fund & Accounts Management System", short: "Accounts", icon: FiCreditCard, home: "m/fams",
    about: "Chart of accounts, vouchers, ledger, trial balance and income statement.",
    nav: [
      g(null, i("Module Home", "m/fams", FiHome)),
      g("Accounts", i("Chart of Accounts", "data/accounts", FiList), i("Vouchers", "data/vouchers", FiFileText), i("Budgets", "data/budgets", FiPercent)),
      g("Reports", i("Ledger", "ledger", FiBookOpen), i("Trial Balance", "trial-balance", FiTable), i("Income & Expenditure", "income-statement", FiTrendingUp)),
    ] },
  { id: "crms", code: "CRMS", name: "Class Routine Management System", short: "Class Routine", icon: FiCalendar, home: "m/crms",
    about: "Class routine, teacher routine, exam routine, rooms and substitutions.",
    nav: [
      g(null, i("Module Home", "m/crms", FiHome)),
      g("Routine", i("Class Routine", "routine", FiCalendar), i("Teacher Routine", "teacher-routine", FiUser), i("Exam Routine", "data/examRoutines", FiClock), i("Substitutions", "data/substitutions", FiRefreshCw)),
      g("Setup", i("Rooms", "data/rooms", FiMapPin)),
    ] },
  { id: "iss", code: "ISS", name: "Integrated Security System", short: "Security", icon: FiShield, home: "m/iss",
    about: "Visitor log, gate pass, incidents and emergency contacts.",
    nav: [
      g(null, i("Module Home", "m/iss", FiHome)),
      g("Gate", i("Visitor Log", "data/visitors", FiLogIn), i("Gate Pass", "data/gatePasses", FiTag), i("Incident Log", "data/incidents", FiAlertTriangle), i("Emergency Contacts", "data/emergencyContacts", FiPhone)),
    ] },
];
export const MODULE_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));
export const ALL_MODULE_ITEMS = MODULES.flatMap((m) => m.nav.flatMap((s) => s.items.map((it) => ({ ...it, module: m.id }))));
