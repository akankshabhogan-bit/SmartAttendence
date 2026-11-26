// ==========================================================
// teacher.js  -  shared by every page
// Load it BEFORE the page's own script:
//   <script src="teacher.js"></script>
// It knows who is logged in, their subject, and their timetable.
// ==========================================================

// Add a new teacher here when needed (email must be lowercase)
const TEACHERS = {
    "shilpaawati@gmail.com":  { name: "Prof. Shilpa Awati", subject: "SST" },
    "sridhar.iyer@gmail.com": { name: "Dr. Sridhar Iyer",   subject: "DSP" }
};

// Should a teacher also see lab periods of their own subject? (DSP LAB for DSP)
const INCLUDE_LABS = true;

const LOGIN_PAGE = "login.html";

// 0 Sunday, 1 Monday ... 6 Saturday  (V Semester, Section A)
const TIMETABLE = {
    0: [],
    1: [
        { subject: "SST", start: "10:00", end: "10:55" },
        { subject: "DSP", start: "10:55", end: "11:50" },
        { subject: "ENS", start: "12:10", end: "13:05" },
        { subject: "DC", start: "13:05", end: "14:00" },
        { subject: "RMIPR", start: "15:10", end: "16:05" },
        { subject: "NSS/PE/YOGA", start: "16:05", end: "17:00" }
    ],
    2: [
        { subject: "ENS", start: "10:00", end: "10:55" },
        { subject: "DC", start: "10:55", end: "11:50" },
        { subject: "SATCOM", start: "12:10", end: "13:05" },
        { subject: "RMIPR", start: "13:05", end: "14:00" },
        { subject: "ADD ON COURSE", start: "15:10", end: "16:05" }
    ],
    3: [
        { subject: "DSP", start: "10:00", end: "10:55" },
        { subject: "ME", start: "10:55", end: "11:50" },
        { subject: "SATCOM", start: "12:10", end: "13:05" },
        { subject: "DC", start: "13:05", end: "14:00" },
        { subject: "MINI PROJECT", start: "15:10", end: "16:05" }
    ],
    4: [
        { subject: "DC", start: "10:00", end: "10:55" },
        { subject: "SATCOM", start: "10:55", end: "11:50" },
        { subject: "DSP", start: "12:10", end: "13:05" },
        { subject: "ME", start: "13:05", end: "14:00" },
        { subject: "T/P", start: "15:10", end: "16:05" }
    ],
    5: [
        { subject: "DSP", start: "10:00", end: "10:55" },
        { subject: "RMIPR", start: "10:55", end: "11:50" },
        { lab: true, subjects: { A1: "DC LAB", A2: "DSP LAB" }, start: "12:10", end: "14:00" },
        { subject: "ME", start: "15:10", end: "16:05" }
    ],
    6: [
        { lab: true, subjects: { A1: "DSP LAB", A2: "DC LAB" }, start: "10:00", end: "11:50" },
        { subject: "ENS", start: "12:10", end: "13:05" },
        { subject: "ME", start: "13:05", end: "14:00" }
    ]
};

// ---------- who is logged in ----------
function initialsOf(name) {
    return String(name || "")
        .replace(/^(Dr\.|Prof\.)\s*/i, "")
        .split(" ").filter(Boolean)
        .map(function (w) { return w[0]; })
        .join("").slice(0, 2).toUpperCase();
}

function currentTeacher() {
    const email = (localStorage.getItem("teacherEmail") || "").trim().toLowerCase();
    if (!email) return null;

    // Prefer what the server sent at login (if it belongs to this same email)
    try {
        const saved = JSON.parse(localStorage.getItem("teacher"));
        if (saved && String(saved.email).toLowerCase() === email && saved.subject) {
            return { email: email, name: saved.name, subject: saved.subject, initials: initialsOf(saved.name) };
        }
    } catch (e) { /* ignore */ }

    const known = TEACHERS[email];
    if (!known) return null;
    return { email: email, name: known.name, subject: known.subject, initials: initialsOf(known.name) };
}

function requireTeacher() {
    const t = currentTeacher();
    if (!t) {
        alert("Please log in using a registered teacher email.");
        location.replace(LOGIN_PAGE);
        return null;
    }
    return t;
}

function logoutTeacher() {
    localStorage.removeItem("teacherEmail");
    localStorage.removeItem("teacher");
    localStorage.removeItem("token");
}

// Fills the top-right name and circle on any page that has these ids
function applyProfile(t) {
    if (!t) return;
    const name = document.getElementById("profileName");
    const avatar = document.getElementById("profileAvatar");
    const email = document.getElementById("profileEmail");
    const subject = document.getElementById("profileSubject");
    if (name) name.textContent = t.name;
    if (avatar) avatar.textContent = t.initials;
    if (email) email.textContent = t.email;
    if (subject) subject.textContent = t.subject;
}

// ---------- timetable helpers ----------
function to12(hhmm) {
    const p = hhmm.split(":");
    const h = Number(p[0]);
    return ((h + 11) % 12 + 1) + ":" + p[1] + (h < 12 ? " AM" : " PM");
}

function periodLabel(p) {
    return to12(p.start) + " – " + to12(p.end);
}

function labBatchFor(period, subject) {
    return Object.keys(period.subjects).find(function (b) {
        return period.subjects[b].split(" ")[0] === subject;
    });
}

// Only the periods of this teacher's subject on the given weekday
function getTeacherSchedule(day, teacher) {
    return (TIMETABLE[day] || [])
        .filter(function (p) {
            if (p.lab) return INCLUDE_LABS && labBatchFor(p, teacher.subject) !== undefined;
            return p.subject === teacher.subject;
        })
        .map(function (p) {
            return p.lab ? Object.assign({}, p, { batch: labBatchFor(p, teacher.subject) }) : p;
        });
}

function periodSubject(p) {
    return p.lab ? p.subjects[p.batch] : p.subject;
}

// Fix the top-right on pages that have no page script of their own
// (students, timetable, reports, settings...)
document.addEventListener("DOMContentLoaded", function () {
    applyProfile(currentTeacher());
});
