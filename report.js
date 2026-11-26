/* =========================================================
   SMARTATTEND - REPORTS PAGE
   Backend API:
   GET /api/students
   GET /api/attendance
   GET /api/teacher/me
========================================================= */

"use strict";

const API_URL = "http://localhost:3000";

let students = [];
let attendanceRecords = [];

const SUBJECTS = [
    "SST", "DSP", "ENS", "DC", "RMIPR", "SATCOM",
    "ME", "NSS/PE/YOGA", "ADD ON COURSE", "MINI PROJECT",
    "T/P", "DC LAB", "DSP LAB"
];

/* Weekly timetable (same as backend index.js) */
const WEEKLY_SCHEDULE = [
    { day: 1, subject: "SST" },
    { day: 1, subject: "DSP" },
    { day: 1, subject: "ENS" },
    { day: 1, subject: "DC" },
    { day: 1, subject: "RMIPR" },
    { day: 1, subject: "NSS/PE/YOGA" },

    { day: 2, subject: "ENS" },
    { day: 2, subject: "DC" },
    { day: 2, subject: "SATCOM" },
    { day: 2, subject: "RMIPR" },
    { day: 2, subject: "ADD ON COURSE" },

    { day: 3, subject: "DSP" },
    { day: 3, subject: "ME" },
    { day: 3, subject: "SATCOM" },
    { day: 3, subject: "DC" },
    { day: 3, subject: "MINI PROJECT" },

    { day: 4, subject: "DC" },
    { day: 4, subject: "SATCOM" },
    { day: 4, subject: "DSP" },
    { day: 4, subject: "ME" },
    { day: 4, subject: "T/P" },

    { day: 5, subject: "DSP" },
    { day: 5, subject: "RMIPR" },
    { day: 5, subject: "DC LAB", batch: "A1" },
    { day: 5, subject: "DC LAB", batch: "A1" },
    { day: 5, subject: "DSP LAB", batch: "A2" },
    { day: 5, subject: "DSP LAB", batch: "A2" },
    { day: 5, subject: "ME" },

    { day: 6, subject: "DSP LAB", batch: "A1" },
    { day: 6, subject: "DSP LAB", batch: "A1" },
    { day: 6, subject: "DC LAB", batch: "A2" },
    { day: 6, subject: "DC LAB", batch: "A2" },
    { day: 6, subject: "ENS" },
    { day: 6, subject: "ME" }
];

function byId(id) {
    return document.getElementById(id);
}

function showMessage(message) {
    const element = byId("reportMessage");
    if (element) element.textContent = message;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function normalizeSubject(value) {
    const subject = String(value || "")
        .trim()
        .toUpperCase()
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ");

    const aliases = {
        "SAT": "SATCOM",
        "SAT COM": "SATCOM",
        "ADD-ON COURSE": "ADD ON COURSE",
        "LAB A1": "DC LAB",
        "LAB A2": "DSP LAB",
        "DC LAB A1": "DC LAB",
        "DSP LAB A2": "DSP LAB"
    };

    return aliases[subject] || subject;
}

function getBatch(student) {
    return String(student.batch || "A1").trim().toUpperCase() === "A2"
        ? "A2"
        : "A1";
}

function normalizeUSN(value) {
    return String(value || "").trim().toUpperCase();
}

function selectedDates() {
    return {
        from: byId("fromDate")?.value || "",
        to: byId("toDate")?.value || ""
    };
}

function dateOnly(value) {
    if (!value) return "";

    if (value instanceof Date) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, "0");
        const day = String(value.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    return String(value).slice(0, 10);
}

function formatPercent(value) {
    return `${Number(value || 0).toFixed(1)}%`;
}

function isDateInRange(recordDate, dates) {
    if (dates.from && recordDate < dates.from) return false;
    if (dates.to && recordDate > dates.to) return false;

    return true;
}

/* Number of timetable periods of one subject on one weekday */
function periodsOnDate(dateText, subject, batch) {
    const date = new Date(`${dateText}T12:00:00`);

    if (Number.isNaN(date.getTime())) return 0;

    const weekday = date.getDay();
    const wanted = normalizeSubject(subject);

    return WEEKLY_SCHEDULE.filter(slot =>
        slot.day === weekday &&
        (!slot.batch || slot.batch === batch) &&
        normalizeSubject(slot.subject) === wanted
    ).length;
}

/* Calculate scheduled classes */
function scheduledCount(from, to, subject, batch) {
    if (!from || !to || from > to) return 0;

    const start = new Date(`${from}T12:00:00`);
    const end = new Date(`${to}T12:00:00`);

    if (Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime())) {
        return 0;
    }

    let count = 0;

    for (const date = new Date(start);
         date <= end;
         date.setDate(date.getDate() + 1)) {

        if (date.getDay() === 0) continue;

        count += periodsOnDate(dateOnly(date), subject, batch);
    }

    return count;
}

/* Attendance of ONE student in ONE subject.
   The RFID system saves one record per subject per day, so a
   two-period lab is counted for both of its periods. */
function attendanceCount(student, subject, dates) {
    const usn = normalizeUSN(student.roll_no);
    const batch = getBatch(student);
    const wantedSubject = normalizeSubject(subject);
    const attendedDates = new Set();

    attendanceRecords.forEach(record => {
        if (normalizeUSN(record.roll_no) !== usn) return;
        if (normalizeSubject(record.subject) !== wantedSubject) return;

        const recordDate = dateOnly(record.attendance_date);
        const status = String(record.status || "")
            .trim()
            .toLowerCase();

        if (!isDateInRange(recordDate, dates)) return;
        if (status !== "present" && status !== "completed") return;

        attendedDates.add(recordDate);
    });

    let attended = 0;

    attendedDates.forEach(day => {
        attended += periodsOnDate(day, subject, batch);
    });

    return attended;
}

function subjectResult(student, subject, dates) {
    const batch = getBatch(student);

    const total = scheduledCount(
        dates.from,
        dates.to,
        subject,
        batch
    );

    const attended = Math.min(
        total,
        attendanceCount(student, subject, dates)
    );

    const missed = Math.max(0, total - attended);

    return {
        total,
        attended,
        missed,
        percentage: total
            ? (attended / total) * 100
            : 0
    };
}

function studentResult(student, dates) {
    let total = 0;
    let attended = 0;

    SUBJECTS.forEach(subject => {
        const result = subjectResult(student, subject, dates);

        total += result.total;
        attended += result.attended;
    });

    const missed = Math.max(0, total - attended);

    return {
        total,
        attended,
        missed,
        percentage: total
            ? (attended / total) * 100
            : 0
    };
}

function overallResult(dates) {
    let total = 0;
    let attended = 0;

    students.forEach(student => {
        const result = studentResult(student, dates);

        total += result.total;
        attended += result.attended;
    });

    return {
        total,
        attended,
        missed: Math.max(0, total - attended),
        percentage: total
            ? (attended / total) * 100
            : 0
    };
}

/* =========================================================
   API REQUESTS
========================================================= */

async function fetchJSON(url, options = {}) {
    const response = await fetch(url, options);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || `Request failed: ${response.status}`
        );
    }

    if (data.success === false) {
        throw new Error(
            data.message || "The server returned an error."
        );
    }

    return data;
}

async function loadReportData() {
    try {
        showMessage("Loading student and attendance records...");

        const [studentsData, attendanceData] = await Promise.all([
            fetchJSON(`${API_URL}/api/students`),
            fetchJSON(`${API_URL}/api/attendance`)
        ]);

        students = Array.isArray(studentsData.students)
            ? studentsData.students
            : [];

        attendanceRecords = Array.isArray(attendanceData.attendance)
            ? attendanceData.attendance
            : [];

        displayReports();

        showMessage(
            `Report loaded successfully. ${students.length} students found.`
        );

        if (students.length === 0) {
            showMessage("No students were returned by the database.");
        }

    } catch (error) {
        console.error("Report API error:", error);

        showMessage(
            `Unable to load report data: ${error.message}. ` +
            "Check that the backend is running on port 3000."
        );
    }
}

/* =========================================================
   TEACHER PROFILE
========================================================= */

function getTeacherToken() {
    const tokenKeys = [
        "teacherToken",
        "token",
        "accessToken",
        "authToken"
    ];

    for (const key of tokenKeys) {
        const token = localStorage.getItem(key);

        if (token) return token;
    }

    return "";
}

async function loadTeacherProfile() {
    const token = getTeacherToken();

    if (!token) {
        console.warn("Teacher token was not found.");
        return;
    }

    try {
        const data = await fetchJSON(
            `${API_URL}/api/teacher/me`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!data.teacher) return;

        const teacher = data.teacher;

        const nameElement = byId("profileName");
        const avatarElement = byId("profileAvatar");
        const emailElement = byId("profileEmail");
        const subjectElement = byId("profileSubject");

        if (nameElement) {
            nameElement.textContent = teacher.name || "Teacher";
        }

        if (avatarElement) {
            avatarElement.textContent = String(teacher.name || "T")
                .trim()
                .split(/\s+/)
                .map(part => part.charAt(0))
                .join("")
                .slice(0, 2)
                .toUpperCase();
        }

        if (emailElement) {
            emailElement.textContent = teacher.email || "";
        }

        if (subjectElement) {
            subjectElement.textContent = teacher.subject || "";
        }

    } catch (error) {
        console.error("Teacher profile API error:", error);
    }
}

/* =========================================================
   DISPLAY STUDENTS
========================================================= */

function updateStudentCount() {
    const badge = document.querySelector(".student-total");
    const summary = byId("totalStudents");

    const description = document.querySelector(
        "#studentListCard .report-section-heading p"
    );

    const labNote = document.querySelector(".lab-note");

    if (badge) {
        badge.textContent = `${students.length} Students`;
    }

    if (summary) {
        summary.textContent = students.length;
    }

    if (description) {
        description.textContent =
            `Weekly attendance details of all ${students.length} students`;
    }

    if (labNote) {
        labNote.innerHTML = labNote.innerHTML.replace(
            /all (seven|\d+) students/i,
            `all ${students.length} students`
        );
    }
}

function displayStudentReport() {
    const body = byId("studentReportBody");

    if (!body) return;

    const dates = selectedDates();

    body.innerHTML = students.map(student => {
        const result = studentResult(student, dates);

        return `
            <tr>
                <td>${escapeHTML(student.roll_no)}</td>

                <td>${escapeHTML(student.name)}</td>

                <td>${result.attended}</td>

                <td>${result.missed}</td>

                <td class="attendance-percentage">
                    ${formatPercent(result.percentage)}
                </td>

                <td>
                    <button
                        type="button"
                        class="view-details-btn"
                        data-usn="${escapeHTML(student.roll_no)}">
                        View
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    updateStudentCount();
}

/* =========================================================
   SUBJECT-WISE ATTENDANCE
========================================================= */

function displaySubjectReport() {
    const body = byId("subjectReportBody");

    if (!body) return;

    const dates = selectedDates();
    const rows = [];

    students.forEach(student => {
        SUBJECTS.forEach(subject => {
            const result = subjectResult(student, subject, dates);

            rows.push(`
                <tr>
                    <td>${escapeHTML(student.roll_no)}</td>

                    <td>${escapeHTML(student.name)}</td>

                    <td>${getBatch(student)}</td>

                    <td>${escapeHTML(subject)}</td>

                    <td>${result.total}</td>

                    <td>${result.attended}</td>

                    <td>${result.missed}</td>

                    <td class="attendance-percentage">
                        ${formatPercent(result.percentage)}
                    </td>
                </tr>
            `);
        });
    });

    body.innerHTML = rows.join("");
}

/* =========================================================
   SUMMARY CARDS
========================================================= */

function displaySummary() {
    const dates = selectedDates();
    const result = overallResult(dates);

    const totalStudents = byId("totalStudents");
    const totalClasses = byId("totalClasses");
    const overallAttendance = byId("overallAttendance");

    if (totalStudents) {
        totalStudents.textContent = students.length;
    }

    if (totalClasses) {
        totalClasses.textContent = students.length
            ? Math.round(result.total / students.length)
            : 0;
    }

    if (overallAttendance) {
        overallAttendance.textContent =
            formatPercent(result.percentage);
    }
}

function displayReports() {
    displayStudentReport();
    displaySubjectReport();
    displaySummary();
}

/* =========================================================
   INDIVIDUAL STUDENT VIEW (selected by USN)
========================================================= */

function openStudentDetails(usn) {
    const wanted = normalizeUSN(usn);

    const student = students.find(
        item => normalizeUSN(item.roll_no) === wanted
    );

    if (!student) return;

    const listCard = byId("studentListCard");
    const detailCard = byId("studentDetailCard");

    const nameElement = byId("detailStudentName");
    const usnElement = byId("detailStudentUSN");
    const body = byId("studentSubjectBody");

    if (
        !listCard ||
        !detailCard ||
        !nameElement ||
        !usnElement ||
        !body
    ) {
        return;
    }

    const dates = selectedDates();

    nameElement.textContent =
        `${student.name} - Subject-wise Attendance`;

    usnElement.textContent =
        `USN: ${student.roll_no} | V Semester | Section A | Batch ${getBatch(student)}`;

    body.innerHTML = SUBJECTS.map(subject => {
        const result = subjectResult(student, subject, dates);

        return `
            <tr>
                <td>${escapeHTML(subject)}</td>

                <td>${result.total}</td>

                <td>${result.attended}</td>

                <td>${result.missed}</td>

                <td class="attendance-percentage">
                    ${formatPercent(result.percentage)}
                </td>
            </tr>
        `;
    }).join("");

    listCard.hidden = true;
    detailCard.hidden = false;

    detailCard.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function backToStudentList() {
    const listCard = byId("studentListCard");
    const detailCard = byId("studentDetailCard");

    if (!listCard || !detailCard) return;

    detailCard.hidden = true;
    listCard.hidden = false;
}

/* =========================================================
   TABS
========================================================= */

function setupTabs() {
    const buttons = document.querySelectorAll(".report-tab");
    const panels = document.querySelectorAll(".report-tab-content");

    buttons.forEach(button => {
        button.addEventListener("click", () => {

            buttons.forEach(item => {
                item.classList.remove("active");
                item.setAttribute("aria-selected", "false");
            });

            panels.forEach(panel => {
                panel.classList.remove("active");
            });

            button.classList.add("active");

            button.setAttribute("aria-selected", "true");

            const targetPanel = byId(button.dataset.tab);

            if (targetPanel) {
                targetPanel.classList.add("active");
            }

            if (button.dataset.tab === "studentTab") {
                backToStudentList();
            }
        });
    });
}

/* =========================================================
   VIEW BUTTONS
========================================================= */

function setupViewButtons() {
    byId("studentReportBody")?.addEventListener("click", event => {

        const button = event.target.closest(".view-details-btn");

        if (!button) return;

        openStudentDetails(button.dataset.usn);
    });

    byId("backToStudents")?.addEventListener(
        "click",
        backToStudentList
    );
}

/* =========================================================
   GENERATE REPORT
========================================================= */

function setupGenerateButton() {
    byId("generateReport")?.addEventListener("click", () => {

        const dates = selectedDates();

        if (
            !dates.from ||
            !dates.to ||
            dates.from > dates.to
        ) {
            showMessage("Please select a valid date range.");
            return;
        }

        displayReports();
        backToStudentList();

        showMessage("Report generated successfully.");
    });
}

/* =========================================================
   PROFILE DROPDOWN
========================================================= */

function setupProfileDropdown() {
    const button = byId("profileButton");
    const menu = byId("profileMenu");

    if (!button || !menu) return;

    button.addEventListener("click", event => {
        event.stopPropagation();

        menu.classList.toggle("show");

        button.setAttribute(
            "aria-expanded",
            menu.classList.contains("show") ? "true" : "false"
        );
    });

    document.addEventListener("click", event => {

        if (
            !button.contains(event.target) &&
            !menu.contains(event.target)
        ) {
            menu.classList.remove("show");

            button.setAttribute("aria-expanded", "false");
        }
    });
}

/* =========================================================
   THREE-LINE SIDEBAR MENU
========================================================= */

function setupMenuButton() {
    const button = byId("menuToggle");
    const sidebar = document.querySelector(".sidebar");

    if (!button || !sidebar) return;

    function setMenu(open) {
        sidebar.classList.toggle("active", open);
        sidebar.classList.toggle("open", open);
        document.body.classList.toggle("sidebar-open", open);

        button.setAttribute(
            "aria-expanded",
            open ? "true" : "false"
        );
    }

    button.addEventListener("click", event => {
        event.preventDefault();

        setMenu(!sidebar.classList.contains("active"));
    });

    document.addEventListener("click", event => {

        if (
            window.innerWidth <= 950 &&
            sidebar.classList.contains("active") &&
            !sidebar.contains(event.target) &&
            !button.contains(event.target)
        ) {
            setMenu(false);
        }
    });
}

/* =========================================================
   EXCEL DOWNLOAD
========================================================= */

function downloadExcel() {
    if (typeof XLSX === "undefined") {
        alert("Excel library did not load. Check your internet connection.");
        return;
    }

    const dates = selectedDates();

    const studentRows = students.map(student => {

        const result = studentResult(student, dates);

        return {
            USN: student.roll_no,
            "Student Name": student.name,
            Batch: getBatch(student),
            "Total Classes": result.total,
            Attended: result.attended,
            Missed: result.missed,
            "Attendance (%)": formatPercent(result.percentage)
        };
    });

    const subjectRows = [];

    students.forEach(student => {

        SUBJECTS.forEach(subject => {

            const result = subjectResult(student, subject, dates);

            subjectRows.push({
                USN: student.roll_no,
                "Student Name": student.name,
                Batch: getBatch(student),
                Subject: subject,
                "Total Classes": result.total,
                Attended: result.attended,
                Missed: result.missed,
                "Attendance (%)": formatPercent(result.percentage)
            });
        });
    });

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(studentRows),
        "Student Attendance"
    );

    XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(subjectRows),
        "Subject Attendance"
    );

    XLSX.writeFile(
        workbook,
        "SmartAttend_Weekly_Report.xlsx"
    );
}

/* =========================================================
   PDF DOWNLOAD
========================================================= */

function downloadPDF() {
    if (!window.jspdf?.jsPDF) {
        alert("PDF library did not load. Check your internet connection.");
        return;
    }

    const dates = selectedDates();

    const pdf = new window.jspdf.jsPDF(
        "landscape",
        "mm",
        "a4"
    );

    const studentRows = students.map(student => {

        const result = studentResult(student, dates);

        return [
            student.roll_no,
            student.name,
            getBatch(student),
            result.total,
            result.attended,
            result.missed,
            formatPercent(result.percentage)
        ];
    });

    pdf.setFontSize(16);

    pdf.text(
        "SmartAttend - Attendance Report",
        14,
        15
    );

    pdf.setFontSize(10);

    pdf.text(
        `From: ${dates.from}    To: ${dates.to}`,
        14,
        23
    );

    pdf.autoTable({
        startY: 30,

        head: [[
            "USN",
            "Student Name",
            "Batch",
            "Total Classes",
            "Attended",
            "Missed",
            "Attendance (%)"
        ]],

        body: studentRows,

        theme: "grid",

        headStyles: {
            fillColor: [16, 45, 91]
        },

        styles: {
            fontSize: 8
        }
    });

    pdf.addPage();

    const subjectRows = [];

    students.forEach(student => {

        SUBJECTS.forEach(subject => {

            const result = subjectResult(student, subject, dates);

            subjectRows.push([
                student.roll_no,
                student.name,
                getBatch(student),
                subject,
                result.total,
                result.attended,
                result.missed,
                formatPercent(result.percentage)
            ]);
        });
    });

    pdf.setFontSize(14);

    pdf.text(
        "Subject-wise Attendance",
        14,
        15
    );

    pdf.autoTable({
        startY: 22,

        head: [[
            "USN",
            "Student Name",
            "Batch",
            "Subject",
            "Total",
            "Attended",
            "Missed",
            "Attendance (%)"
        ]],

        body: subjectRows,

        theme: "grid",

        headStyles: {
            fillColor: [16, 45, 91]
        },

        styles: {
            fontSize: 7
        }
    });

    pdf.save("SmartAttend_Attendance_Report.pdf");
}

function setupDownloadButtons() {
    byId("downloadExcel")?.addEventListener(
        "click",
        downloadExcel
    );

    byId("downloadPDF")?.addEventListener(
        "click",
        downloadPDF
    );
}

/* =========================================================
   START REPORT PAGE
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* Real data is used now, so remove the old demo note */
    document.querySelector(".demo-note")?.remove();

    setupTabs();

    setupViewButtons();

    setupGenerateButton();

    setupProfileDropdown();

    setupMenuButton();

    setupDownloadButtons();

    loadTeacherProfile();

    loadReportData();

});
