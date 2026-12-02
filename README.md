# ACPS ResultHub

*From marks to merit - simple, safe and signed.* Result system for Adamjee Cantonment Public School
(React 18 + Vite + Tailwind). Data is kept in JSON files and the browser, so a backend can be connected later without changing any screen.

## Start

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # every page opens for the right role + key flows + rules
npm run verify:engine    # result rules on the demo data
npm run verify:reports   # all 26 reports of the Report Center on the demo data
npm run build
npm run docs     # rewrites docs/ from the feature registry
```

Password for every test account: `Demo@123`

| Role | Email |
|---|---|
| IT Head | ithead@acps.edu.bd |
| IT Admin (support only) | itadmin@acps.edu.bd |
| Exam Authority | examauthority@acps.edu.bd |
| Principal / Vice Principal | principal@acps.edu.bd / vp@acps.edu.bd |
| Teacher (Mathematics, class teacher IX-Bangla-A) | teacher1@acps.edu.bd (up to teacher8) |
| Student (Class X) / Student (Class IX) | student1@acps.edu.bd / student2@acps.edu.bd |
| Parent | parent1@acps.edu.bd |

## ERP modules (new in 0.2.0)

After login the IT Head sees the ERP. The grid button in the top bar (or **ERP modules** in the menu) opens the launcher; choosing a module changes the whole left menu to that module.

| Module | What is inside | Main pages |
|---|---|---|
| **RMS** Result Management | exams, marks input, permissions, grading, reports, transcripts | `exams`, `entry`, `mark-distribution`, `grading`, `entry-permission`, `grant-revoke`, `result-config`, `report-center`, `results` |
| **SICS** Student Information & Collection | admission, student book, ID/admit card, seat plan, testimonial, transfer certificate, fees | `student-info`, `instruments/*`, `receivables`, `fee-collect`, `fee-reports` |
| **ANS** Absent Notification | daily attendance, absent notice (SMS queue), report | `daily-attendance`, `absent-notice`, `attendance-report` |
| **LMS** Library | books, issue/return, overdue fines | `library-desk`, `library-report` |
| **HRM** Human Resource | employees, schedule groups, staff attendance, leave, service book | `staff-attendance`, `assign-schedule` + lists |
| **PMS** Payroll | salary setup, monthly payroll, payslips | `payroll`, `payroll-report` |
| **IMS** Inventory | items, stock in/out, requisitions, stock summary | `stock-summary` + lists |
| **FAMS** Accounts | chart of accounts, vouchers, ledger, trial balance, income statement | `ledger`, `trial-balance`, `income-statement` |
| **CRMS** Class Routine | class routine, teacher routine, exam routine, rooms, substitutions | `routine`, `teacher-routine` + lists |
| **ISS** Security | visitor log, gate pass, incidents, emergency contacts | lists |

Menus are defined in `src/config/modules.js`. A new simple list (page + form + search + Excel + change trail) = one entry in `src/Components/constants/erpSchemas.js`, one JSON file in `public/data/` and one name in `COLLECTIONS` (`src/config/appConfig.js`).

Public page without login: `/result-check` (see a published result with Student ID + date of birth, or verify the code printed on a transcript).

### Rules worth knowing
- **Date permissions** (`entryWindows`): `window` = a part can be entered only between two dates, `grant` = extra time for one teacher, `revoke` = stop. The most specific record wins (`src/Components/utils/entryWindows.js`).
- **Class-specific grade tables**: a `gradeTables` record with `programs:["V"]` and `kind` overrides the school table for that class only.
- **Class teacher** can enter marks of every subject of the section. When an exam is launched, subjects without a teacher are given to the class teacher and every class teacher is notified.
- **No SSC / Board pages.** The school's work ends with the Class X final test; Board registration is done on the Board's own site.

### Limits of the localStorage version
Notifications, SMS notices and reminders work inside one browser only. A server is needed for other devices, real SMS and a signed verification code. Only `src/Components/services/api.js` and `dataStore.js` need to change for that. Changing `SEED_VERSION` (done in this release) reloads the sample data once and removes data typed into the old version.

## Where to change things (one place each)

| To change | Open |
|---|---|
| Product name, feature names, descriptions, how-to steps, "in the future" notes | `src/config/brand.js` |
| Colors and fonts | `src/theme/tokens.js` (fonts also in `index.html`) |
| Shared button/input/card styles | `src/theme/ui.js` |
| Menus and the phone bottom bar | `src/Components/constants/navigation.js` |
| A new data list (page, form, search, Excel, audit appear by themselves) | `src/Components/constants/entitySchemas.js` |
| Result maths | `src/engine/` (plain JavaScript, no React) |
| School checklist and developer steps | `src/config/roadmap.js` |
| Where data lives (for the backend developer) | `src/Components/services/api.js` and `dataStore.js` |

```
src/
  config/        brand.js  roadmap.js  appConfig.js
  theme/         tokens.js  ui.js
  engine/        calc.js  expression.js  conditions.js  grade.js  reports.js
  Components/    constants/  context/  hooks/  layout/  services/  Shared/  utils/
  Pages/         Home  Login  common/ (shared pages)
                 modules/itHead  modules/teacher  modules/authority  modules/student
public/data/     sample JSON, one file per collection
docs/            FEATURE_GUIDE.md  FUTURE_SCOPE.md   (generated)
tests/           smoke, flows, ui
```

## Read next

- **In the app:** How-To Guide (every feature, steps, NB) and Future Plan (school checklist, developer steps, later ideas).
- **`docs/FEATURE_GUIDE.md`** and **`docs/FUTURE_SCOPE.md`** - the same content as files, for sharing and printing.

## Honest limits of this version

Data stays in the browser (use Safe Box > Download backup). SMS is saved to a log, not sent. PDF is the browser's Print > Save as PDF.
Class I-VIII mark distributions are placeholders until the school sends them. Passwords in `users.json` are demo text.
