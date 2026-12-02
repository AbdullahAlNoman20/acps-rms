# ACPS ResultHub ERP - ব্যবহার নির্দেশিকা

লগইন: `http://localhost:5173/login`, পাসওয়ার্ড সবার `Demo@123`
IT Head: `ithead@acps.edu.bd`, শিক্ষক: `teacher1@acps.edu.bd` ... `teacher8@acps.edu.bd`, Principal: `principal@acps.edu.bd`, ছাত্র: `student1@acps.edu.bd`
এক ব্রাউজারে Sign out করে অন্য ইউজারে ঢুকুন (Incognito নয়, নইলে ডেটা আলাদা হবে)।

## ১. মডিউল বদল
উপরের ডানে ৯ ঘরের বাটন (বা বাঁ মেনুর উপরের কার্ড) চাপুন → মডিউল বাছুন → বাঁ মেনু ওই মডিউলের হয়ে যাবে। RMS = রেজাল্ট, SICS = ছাত্র ও ফি, ANS = অনুপস্থিতি, LMS = লাইব্রেরি, HRM = কর্মী, PMS = বেতন, IMS = স্টোর, FAMS = হিসাব, CRMS = রুটিন, ISS = নিরাপত্তা।

## ২. এক্সাম থেকে রেজাল্ট (RMS)
| ধাপ | কে | কোথায় |
|---|---|---|
| ১ নতুন এক্সাম বানান (**Add exam**, Status = Setup) | IT Head | Exam Journey (উপরে ডানে Add exam) |
| ২ তারিখ দিয়ে **Open marks entry window** | IT Head | Exam Journey → এক্সাম |
| ৩ নোটিফিকেশন 🔔 → মার্ক এন্ট্রি, **Submit marks** | ক্লাস টিচার / বিষয় শিক্ষক | Marks Desk |
| ৪ **Close marks entry now** → **Run calculation** | IT Head | Exam Journey |
| ৫ **Verify and confirm** → **Send to Principal and Vice Principal** | IT Head | Exam Journey |
| ৬ **Mark as reviewed** / **Sign the results** | VP / Principal | Exam Journey |
| ৭ **Publish** | IT Head | Exam Journey |

## ৩. মার্ক এন্ট্রির তারিখ ঠিক করা
- **Marks Input Permission**: এক্সাম, ক্লাস, সেকশন বাছুন। প্রতি সাবজেক্টের প্রতি পার্টে (Objective, Subjective...) "Set dates" টিক দিয়ে From-To দিন। এক তারিখ সবখানে বসাতে ওপরের "Same dates for many parts"। **Save permission**।
- **Grant / Revoke**: একজন শিক্ষককে বাড়তি সময় (Grant) বা বন্ধ (Revoke)। কারণ লিখতে হয়। শিক্ষক নোটিফিকেশন পান।
- যে পার্টে তারিখ নেই সেটা এক্সামের সাধারণ সময় মানে।

## ৪. মার্কের নিয়ম ও পাস মার্ক
- **Mark Distribution**: ক্লাস বাছুন → সাবজেক্টে **Edit** → Full mark, Pass mark (৪৫ রুল), Pass mark (৩৩ রুল), Multiple by, Join group (বাংলা ১ম+২য় পেপার একসাথে), পার্টের Exam marks / Percent / Pass → **Save chart**। একাধিক ক্লাস একই চার্ট ব্যবহার করলে "Make separate for Class X" চাপুন।
- **Setup Letter Grade**: পুরো স্কুল বা এক ক্লাসের জন্য আলাদা গ্রেড টেবিল (৪৫ রুল, ৩৩ রুল, GPA→লেটার)।
- **Setup Merit Parameter**: গ্রুপ/শিফট ধরে মেধাক্রম, টাই-ব্রেক।
- **Result Configuration** → ⚙ Config: গ্রেড, রিপোর্ট কার্ডের চেহারা (লাইভ প্রিভিউ), মার্ক নিয়ম, তারিখ, পাস রুল এক পেজে।

## ৫. রেজাল্ট দেখা, প্রিন্ট, রিপোর্ট
- **Result Board**: এক্সাম/ক্লাস বাছুন → Transcript → Print; **Print all** দিয়ে অনেকের একসাথে।
- **Report Center**: এক্সাম, ক্লাস, সেকশন বাছুন → ট্যাব (General, Subject wise, Summary, Analysis, Tabulation, Others) → রিপোর্ট → Print / Excel / Word / CSV।
- **ফেল → ৩৩ রুল**: Approval Center → Special Pass। ৩৩ রুলেও ফেল হলে বাটন বন্ধ থাকে।
- অভিভাবক/যে কেউ: `/result-check`-এ Student ID + জন্মতারিখ দিয়ে Published রেজাল্ট; ছাপা মার্কশিটের কোড মেলানো যায়।

## ৬. ছাত্র ও সার্টিফিকেট (SICS)
- **Student Info - Details**: ID লিখে Search → ৭ ট্যাব → Update। মোবাইল 01XXXXXXXXX ধরনের হতে হবে।
- **Student Instrument**: ID Card, Admit Card (পরীক্ষার রুটিন থেকে), Seat Plan (রুম অনুযায়ী), Testimonial, Transfer Certificate (নম্বর লগে থাকে), Transport ID Card।
- **ফি**: Yearly Fees Chart → Receivable (মাসের বকেয়া তৈরি) → Transaction (টাকা নেওয়া, রসিদ প্রিন্ট) → Fee Reports।
- স্কুলের লোগো, অধ্যক্ষের স্বাক্ষর: Settings and School Profile (ছবি ১৫০ KB এর কম)।

## ৭. অন্য মডিউল
- ANS: Daily Attendance (ক্লাস বাছুন → Absent চাপুন → Save) → Absent Notice (অভিভাবকের বার্তা Queue হয়)।
- LMS: Library Desk-এ বই Issue/Return, দেরিতে জরিমানা (প্রতি দিন টাকা বদলানো যায়)।
- HRM: Staff Attendance (দেরি অটো গণনা), Assign Schedule Group, ছুটি, সার্ভিস বুক।
- PMS: Run Payroll → মাস বাছুন → Create payslips → Approve → Paid।
- IMS: Items, Stock In/Out, Stock Summary (কম থাকলে "Reorder")।
- FAMS: Vouchers, Ledger, Trial Balance, Income and Expenditure।
- CRMS: Class Routine (একই শিক্ষক একই সময়ে দুই সেকশনে বসানো যায় না), Teacher Routine, Exam Routine, Rooms।
- ISS: Visitor Log, Gate Pass, Incident Log, Emergency Contacts।

## ৮. সমস্যা হলে
| সমস্যা | সমাধান |
|---|---|
| শিক্ষক বক্স খুলতে পারছেন না | এক্সামের শেষ তারিখ/Marks Input Permission দেখুন; দরকারে Grant দিন |
| নোটিফিকেশন আসেনি | ক্লাস টিচার Teacher Planner-এ আছেন কি? এক্সাম আগেই লঞ্চ হয়েছিল? |
| নতুন কিছু দেখা যাচ্ছে না | Ctrl+Shift+R |
| ডেটা এলোমেলো | Settings and School Profile → Reset to demo data |
