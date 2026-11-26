document.addEventListener("DOMContentLoaded", function () {

    // ======================================================
    // TEACHER LOGIN
    // ======================================================

    const teacher = requireTeacher();

    if (!teacher) return;

    applyProfile(teacher);


    // ======================================================
    // HTML ELEMENTS
    // ======================================================

    const attendanceDate = document.getElementById("attendanceDate");

    const liveTime = document.getElementById("liveTime");

    const subjectSelect = document.getElementById("subjectSelect");

    const sectionSelect = document.getElementById("sectionSelect");

    const batchField = document.getElementById("batchField");

    const selectedDay = document.getElementById("selectedDay");

    const currentSubject = document.getElementById("currentSubject");

    const currentPeriodTime = document.getElementById("currentPeriodTime");

    const currentFaculty = document.getElementById("currentFaculty");

    const periodStatus = document.getElementById("periodStatus");

    const studentRows = document.getElementById("studentRows");


    const API_URL = "http://localhost:3000/api";


    // ======================================================
    // TEACHER TOKEN
    // ======================================================

    function getTeacherToken() {

        return localStorage.getItem("teacherToken");

    }


    // ======================================================
    // DATE FUNCTIONS
    // ======================================================

    function getToday() {

        const today = new Date();

        const year = today.getFullYear();

        const month = String(today.getMonth() + 1).padStart(2, "0");

        const day = String(today.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;

    }


    attendanceDate.value = getToday();


    let allStudents = [];

    let allAttendance = [];


    function getSelectedDate() {

        return attendanceDate.value || getToday();

    }


    function getSelectedBatch() {

        return sectionSelect
            ? sectionSelect.value
            : "A1";

    }


    // ======================================================
    // TIMETABLE FUNCTIONS
    // ======================================================

    function getSelectedSchedule() {

        const date = new Date(
            getSelectedDate() + "T00:00:00"
        );

        return getTeacherSchedule(date.getDay(), teacher);

    }


    function formatDay(dateString) {

        const date = new Date(dateString + "T00:00:00");

        return date.toLocaleDateString("en-IN", {

            weekday: "long",

            day: "numeric",

            month: "long",

            year: "numeric"

        });

    }


    // ======================================================
    // LIVE CLOCK
    // ======================================================

    function updateClock() {

        const now = new Date();

        if (liveTime) {

            liveTime.textContent = now.toLocaleTimeString("en-IN", {

                hour: "2-digit",

                minute: "2-digit",

                second: "2-digit"

            });

        }

    }


    updateClock();

    setInterval(updateClock, 1000);


    // ======================================================
    // LOAD STUDENTS FROM MYSQL
    // ======================================================

    async function loadStudents() {

        try {

            const response = await fetch(
                `${API_URL}/students`
            );

            if (!response.ok) {

                throw new Error("Unable to load students.");

            }

            const data = await response.json();

            allStudents = Array.isArray(data)
                ? data
                : data.students || [];


            // Sort students by USN.

            allStudents.sort(function (a, b) {

                return String(a.roll_no || "").localeCompare(
                    String(b.roll_no || "")
                );

            });


        } catch (error) {

            console.error("Student loading error:", error);

            studentRows.innerHTML = `
                <tr>
                    <td colspan="4">
                        Unable to load student details.
                    </td>
                </tr>
            `;

        }

    }


    // ======================================================
    // LOAD RFID ATTENDANCE
    // ======================================================

    async function loadAttendance() {

        try {

            const token = getTeacherToken();

            if (!token) {

                alert("Please login again.");

                window.location.href = "login.html";

                return;

            }


            const response = await fetch(
                `${API_URL}/teacher/attendance`,
                {
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                }
            );


            if (
                response.status === 401 ||
                response.status === 403
            ) {

                alert(
                    "Your login session has expired. Please login again."
                );

                window.location.href = "login.html";

                return;

            }


            if (!response.ok) {

                throw new Error("Unable to load attendance.");

            }


            const data = await response.json();

            allAttendance = data.attendance || [];


        } catch (error) {

            console.error("Attendance loading error:", error);

            studentRows.innerHTML = `
                <tr>
                    <td colspan="4">
                        Unable to load RFID attendance records.
                    </td>
                </tr>
            `;

        }

    }


    // ======================================================
    // CHECK STUDENT ATTENDANCE
    // ======================================================

    function isStudentPresent(student, date, subject) {

        return allAttendance.some(record => {

            const sameStudent =
                Number(record.student_id) === Number(student.id);

            const sameDate =
                String(record.attendance_date).slice(0, 10) === date;

            const sameSubject =
                String(record.subject || "").toUpperCase() ===
                String(subject || "").toUpperCase();

            return (
                sameStudent &&
                sameDate &&
                sameSubject
            );

        });

    }


    // ======================================================
    // DISPLAY STUDENTS
    // ======================================================

    function renderStudents(subject) {

        if (!studentRows) return;

        studentRows.innerHTML = "";

        const date = getSelectedDate();

        let students = [...allStudents];


        // For laboratory subjects, filter by actual
        // batch stored in the MySQL students table.

        if (
            subject &&
            subject.toUpperCase().includes("LAB")
        ) {

            const selectedBatch = getSelectedBatch();

            students = students.filter(student => {

                return String(student.batch || "").toUpperCase() ===
                    selectedBatch.toUpperCase();

            });

        }


        if (students.length === 0) {

            studentRows.innerHTML = `
                <tr>
                    <td colspan="4">
                        No students found.
                    </td>
                </tr>
            `;

            return;

        }


        students.forEach((student, index) => {

            const present = isStudentPresent(
                student,
                date,
                subject
            );

            const statusText = present
                ? "Present"
                : "Absent";


            const row = document.createElement("tr");


            row.innerHTML = `

                <td>${index + 1}</td>

                <td>${student.roll_no || "-"}</td>

                <td>${student.name || "-"}</td>

                <td>

                    <span class="attendance-status ${present ? "present" : "absent"}">

                        ${statusText}

                    </span>

                </td>

            `;


            studentRows.appendChild(row);

        });

    }


    // ======================================================
    // UPDATE ATTENDANCE
    // ======================================================

    function updateAttendance() {

        const date = getSelectedDate();

        if (selectedDay) {

            selectedDay.textContent = formatDay(date);

        }


        const subject = subjectSelect
            ? subjectSelect.value
            : "";


        if (!subject) {

            studentRows.innerHTML = `
                <tr>
                    <td colspan="4">
                        No scheduled subject available.
                    </td>
                </tr>
            `;

            return;

        }


        if (currentSubject) {

            currentSubject.textContent = subject;

        }


        if (currentFaculty) {

            currentFaculty.textContent = teacher.name;

        }


        if (currentPeriodTime) {

            const schedule = getSelectedSchedule();

            const selectedPeriod = schedule.find(period => {

                return periodSubject(period) === subject;

            });


            currentPeriodTime.textContent = selectedPeriod
                ? periodLabel(selectedPeriod)
                : "--";

        }


        if (periodStatus) {

            periodStatus.textContent = "RFID Attendance Records";

        }


        renderStudents(subject);

    }


    // ======================================================
    // UPDATE SUBJECT DROPDOWN
    // ======================================================

    function updateSubjects() {

        if (!subjectSelect) return;

        const schedule = getSelectedSchedule();

        subjectSelect.innerHTML = "";


        const subjects = schedule.map(period => {

            return periodSubject(period);

        });


        if (subjects.length === 0) {

            subjectSelect.innerHTML = `
                <option value="">
                    No scheduled classes
                </option>
            `;


            if (currentSubject) {

                currentSubject.textContent = "No Class";

            }

            if (currentPeriodTime) {

                currentPeriodTime.textContent = "--";

            }

            if (currentFaculty) {

                currentFaculty.textContent = teacher.name;

            }

            if (periodStatus) {

                periodStatus.textContent = "No Class Scheduled";

            }


            studentRows.innerHTML = `
                <tr>
                    <td colspan="4">
                        No class scheduled for this day.
                    </td>
                </tr>
            `;

            updateBatchVisibility();

            return;

        }


        subjects.forEach(subject => {

            const option = document.createElement("option");

            option.value = subject;

            option.textContent = subject;

            subjectSelect.appendChild(option);

        });


        updateBatchVisibility();

        updateAttendance();

    }


    // ======================================================
    // BATCH VISIBILITY
    // ======================================================

    function updateBatchVisibility() {

        if (!batchField || !subjectSelect) return;

        const subject = subjectSelect.value || "";

        batchField.style.display =
            subject.toUpperCase().includes("LAB")
                ? ""
                : "none";

    }


    // ======================================================
    // DATE CHANGE
    // ======================================================

    if (attendanceDate) {

        attendanceDate.addEventListener(
            "change",
            updateSubjects
        );

    }


    // ======================================================
    // SUBJECT CHANGE
    // ======================================================

    if (subjectSelect) {

        subjectSelect.addEventListener(
            "change",
            function () {

                updateBatchVisibility();

                updateAttendance();

            }
        );

    }


    // ======================================================
    // LAB BATCH CHANGE
    // ======================================================

    if (sectionSelect) {

        sectionSelect.addEventListener(
            "change",
            updateAttendance
        );

    }


    // ======================================================
    // HAMBURGER MENU
    // ======================================================

    const menuToggle = document.getElementById("menuToggle");

    const sidebar = document.querySelector(".sidebar");


    if (menuToggle && sidebar) {

        menuToggle.addEventListener("click", function () {

            // Tablet and mobile:
            // Use the existing CSS class "open".

            if (window.matchMedia("(max-width: 950px)").matches) {

                sidebar.classList.toggle("open");

            }

            // Desktop:
            // Hide or show the sidebar without changing
            // the CSS file or the page design.

            else {

                sidebar.style.display =
                    sidebar.style.display === "none"
                        ? ""
                        : "none";

            }

        });

    }


    // ======================================================
    // PROFILE DROPDOWN
    // ======================================================

    const profileButton = document.getElementById("profileButton");

    const profileMenu = document.getElementById("profileMenu");


    if (profileButton && profileMenu) {

        profileButton.addEventListener("click", function (event) {

            event.stopPropagation();

            profileMenu.classList.toggle("show");

        });


        document.addEventListener("click", function (event) {

            if (
                !profileButton.contains(event.target) &&
                !profileMenu.contains(event.target)
            ) {

                profileMenu.classList.remove("show");

            }

        });

    }


    // ======================================================
    // LOAD DATABASE INFORMATION
    // ======================================================

    async function initializeAttendance() {

        studentRows.innerHTML = `
            <tr>
                <td colspan="4">
                    Loading attendance records...
                </td>
            </tr>
        `;


        await Promise.all([

            loadStudents(),

            loadAttendance()

        ]);


        updateSubjects();

    }


    // INITIAL LOAD

    initializeAttendance();

});