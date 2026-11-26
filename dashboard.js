document.addEventListener("DOMContentLoaded", function () {

    const $ = id => document.getElementById(id);

    // ==========================================
    // TEACHER DETAILS
    // ==========================================

    let teacher = {};

    try {
        teacher = JSON.parse(localStorage.getItem("teacher")) || {};
    } catch (error) {
        console.error("Teacher details error:", error);
    }

    const teacherName =
        teacher.name || localStorage.getItem("teacherName") || "Teacher";

    const teacherSubject = String(teacher.subject || "")
        .trim()
        .toUpperCase();

    const token = localStorage.getItem("teacherToken");

    // ==========================================
    // HEADER AND GREETING
    // ==========================================

    $("profileName").textContent = teacherName;

    $("profileAvatar").textContent = teacherName
        .replace(/^(Prof\.?|Dr\.?)\s*/i, "")
        .split(/\s+/)
        .filter(Boolean)
        .map(word => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    function updateGreeting() {

        const now = new Date();
        const hour = now.getHours();

        const greeting =
            hour < 12 ? "Good Morning" :
            hour < 17 ? "Good Afternoon" :
            "Good Evening";

        $("greeting").innerHTML =
            `${greeting}, ${teacherName} ! <span>${hour < 17 ? "☀️" : "🌙"}</span>`;
    }

    // ==========================================
    // DATE AND ACADEMIC YEAR
    // ==========================================

    function updateDate() {

        const now = new Date();

        $("today").textContent = now.toLocaleDateString("en-GB", {
            weekday: "long",
            day: "2-digit",
            month: "short",
            year: "numeric"
        }).replace(/,/g, "");

        const year = now.getFullYear();

        $("year").textContent =
            now.getMonth() >= 5
                ? `${year} – ${String(year + 1).slice(2)}`
                : `${year - 1} – ${String(year).slice(2)}`;

        updateGreeting();
    }

    // ==========================================
    // FACULTY DETAILS
    // ==========================================

    function getFaculty(subject) {

        const faculty = {

            "SST": "Prof. Shilpa Awati",

            "DSP": "Dr. Sridhar Iyer / Dr. Veena I P",

            "ME": "Dr. Anita Patil",

            "SATCOM": "Prof. Kirti D",

            "DC": "Dr. Sidamayya Mathad",

            "DC LAB": "Prof. Shweta M",

            "DSP LAB": "Faculty not assigned",

            "MINI PROJECT": "Prof. Lohit Dalal",

            "RMIPR": "Prof. Shridevi B.",

            "ENS": "Prof. Vandana J",

            "T/P": "Prof. Vishwanathswamy",

            "ADD ON COURSE": "Faculty not assigned",

            "NSS/PE/YOGA": "Faculty not assigned"

        };

        // Show the logged-in teacher for their own subject.

        if (
            subject === "DSP" &&
            teacherSubject === "DSP"
        ) {
            return teacherName;
        }

        if (
            subject === "SST" &&
            teacherSubject === "SST"
        ) {
            return teacherName;
        }

        return faculty[subject] || "Faculty not assigned";
    }

    // ==========================================
    // COMPLETE WEEKLY TIMETABLE
    // Monday = 1, Sunday = 0
    // ==========================================

    const weeklyTimetable = {

        // MONDAY

        1: [

            ["10:00 AM – 10:55 AM", "SST"],

            ["10:55 AM – 11:50 AM", "DSP"],

            ["12:10 PM – 01:05 PM", "ENS"],

            ["01:05 PM – 02:00 PM", "DC"],

            ["03:10 PM – 04:05 PM", "RMIPR"],

            ["04:05 PM – 05:00 PM", "NSS/PE/YOGA"]

        ],

        // TUESDAY

        2: [

            ["10:00 AM – 10:55 AM", "ENS"],

            ["10:55 AM – 11:50 AM", "DC"],

            ["12:10 PM – 01:05 PM", "SATCOM"],

            ["01:05 PM – 02:00 PM", "RMIPR"],

            ["03:10 PM – 04:05 PM", "ADD ON COURSE"]

        ],

        // WEDNESDAY

        3: [

            ["10:00 AM – 10:55 AM", "DSP"],

            ["10:55 AM – 11:50 AM", "ME"],

            ["12:10 PM – 01:05 PM", "SATCOM"],

            ["01:05 PM – 02:00 PM", "DC"],

            ["03:10 PM – 04:05 PM", "MINI PROJECT"]

        ],

        // THURSDAY

        4: [

            ["10:00 AM – 10:55 AM", "DC"],

            ["10:55 AM – 11:50 AM", "SATCOM"],

            ["12:10 PM – 01:05 PM", "DSP"],

            ["01:05 PM – 02:00 PM", "ME"],

            ["03:10 PM – 04:05 PM", "T/P"]

        ],

        // FRIDAY

        5: [

            ["10:00 AM – 10:55 AM", "DSP"],

            ["10:55 AM – 11:50 AM", "RMIPR"],

            ["12:10 PM – 01:05 PM", "DC LAB (A1) / DSP LAB (A2)"],

            ["01:05 PM – 02:00 PM", "LAB CONTINUED (A1: DC LAB / A2: DSP LAB)"],

            ["03:10 PM – 04:05 PM", "ME"]

        ],

        // SATURDAY

        6: [

            ["10:00 AM – 10:55 AM", "DSP LAB (A1) / DC LAB (A2)"],

            ["10:55 AM – 11:50 AM", "LAB CONTINUED (A1: DSP LAB / A2: DC LAB)"],

            ["12:10 PM – 01:05 PM", "ENS"],

            ["01:05 PM – 02:00 PM", "ME"]

        ]

    };

    // ==========================================
    // DISPLAY TODAY'S TIMETABLE
    // ==========================================

    function displayTodayClasses() {

        const now = new Date();

        const today = now.getDay();

        const classes = weeklyTimetable[today] || [];

        $("classCount").textContent = classes.length;

        $("rows").innerHTML = classes.length

            ? classes.map((item, index) => {

                let subject = item[1];

                let faculty;

                if (subject.includes("A1") || subject.includes("A2")) {

                    faculty = "Refer to respective lab faculty";

                } else if (subject.includes("LAB CONTINUED")) {

                    faculty = "Lab Session";

                } else {

                    faculty = getFaculty(subject);

                }

                return `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${item[0]}</td>
                        <td>${subject}</td>
                        <td>${faculty}</td>
                    </tr>
                `;

            }).join("")

            : `
                <tr>
                    <td colspan="4">No classes scheduled today</td>
                </tr>
            `;
    }

    // ==========================================
    // WEEKLY ATTENDANCE GRAPH
    // ==========================================

    const weeklyData = [

        ["Mon", 82],
        ["Tue", 78],
        ["Wed", 80],
        ["Thu", 76],
        ["Fri", 83],
        ["Sat", 80]

    ];

    const axis = `
        <div class="y-axis">
            <span>100%</span>
            <span>80%</span>
            <span>60%</span>
            <span>40%</span>
            <span>20%</span>
            <span>0%</span>
        </div>
    `;

    const bars = weeklyData.map(item => `

        <div class="bar-wrap">

            <span class="percent">${item[1]}%</span>

            <div class="bar"
                 style="height:${item[1] * 0.92}%">
            </div>

            <span class="day">${item[0]}</span>

        </div>

    `).join("");

    $("plot").innerHTML =
        axis + `<div class="bars">${bars}</div>`;

    // ==========================================
    // GET REAL ATTENDANCE FROM MYSQL BACKEND
    // ==========================================

    async function loadAttendanceData() {

        if (!token) {

            console.error("Teacher login token not found.");

            return;
        }

        try {

            const response = await fetch(
                "http://localhost:3000/api/dashboard",
                {
                    method: "GET",

                    headers: {
                        "Authorization": "Bearer " + token
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {

                console.error(
                    "Attendance API error:",
                    data.message
                );

                return;
            }

            const total = Number(data.totalStudents) || 0;

            const present = Number(data.present) || 0;

            const absent = Number(data.absent) || 0;

            const rate = total > 0
                ? Math.round((present / total) * 100)
                : 0;

            // Update attendance cards

            $("sTotal").textContent = total;

            $("sPresent").textContent = present;

            $("sAbsent").textContent = absent;

            $("sRate").textContent = rate + "%";

            // Update circular attendance indicator

            $("ring").style.background =
                `conic-gradient(#14a79f ${rate}%, #d5f0ee 0)`;

            // Update overall attendance message

            $("overall").textContent =
                `Class attendance is ${rate}% for this subject today.`;

            console.log(
                "Dashboard attendance loaded successfully."
            );

        } catch (error) {

            console.error(
                "Backend connection error:",
                error
            );

        }
    }

    // ==========================================
    // SIDEBAR
    // ==========================================

    $("menuToggle").addEventListener("click", function () {

        $("app").classList.toggle("sidebar-collapsed");

    });

    // ==========================================
    // PROFILE DROPDOWN
    // ==========================================

    const profileButton = $("profileButton");

    const profileMenu = $("profileMenu");

    profileButton.addEventListener("click", function (event) {

        event.stopPropagation();

        const opened = profileMenu.classList.toggle("open");

        profileButton.setAttribute(
            "aria-expanded",
            opened
        );

    });

    document.addEventListener("click", function (event) {

        if (
            !profileMenu.contains(event.target) &&
            !profileButton.contains(event.target)
        ) {

            profileMenu.classList.remove("open");

            profileButton.setAttribute(
                "aria-expanded",
                "false"
            );

        }

    });

    // ==========================================
    // INITIALIZE DASHBOARD
    // ==========================================

    updateDate();

    displayTodayClasses();

    loadAttendanceData();

    // ==========================================
    // AUTOMATIC MIDNIGHT UPDATE
    // ==========================================

    function scheduleMidnightUpdate() {

        const now = new Date();

        const nextMidnight = new Date(now);

        nextMidnight.setHours(24, 0, 0, 100);

        const delay = nextMidnight.getTime() - now.getTime();

        setTimeout(function () {

            updateDate();

            displayTodayClasses();

            loadAttendanceData();

            scheduleMidnightUpdate();

        }, delay);

    }

    scheduleMidnightUpdate();

});