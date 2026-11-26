document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // PAGE ELEMENTS
    // ==========================================

    const searchInput = document.getElementById("studentSearch");
    const semesterFilter = document.getElementById("semesterFilter");
    const batchFilter = document.getElementById("batchFilter");

    const tableBody = document.getElementById("studentTableBody");
    const noResults = document.getElementById("noResults");
    const studentCount = document.getElementById("studentCount");

    const teacherToken = localStorage.getItem("teacherToken");

    let students = [];

    // ==========================================
    // STUDENT SEQUENCE FROM COLLEGE LIST
    // ==========================================

    const studentSequence = [
        "2BU22EC021",
        "2BU23EC029",
        "2BU23EC124",
        "2BU24EC001",
        "2BU24EC002",
        "2BU24EC003",
        "2BU24EC004",
        "2BU24EC005",
        "2BU24EC006",
        "2BU24EC007",
        "2BU24EC008",
        "2BU24EC009",
        "2BU24EC010",
        "2BU24EC011",
        "2BU24EC012",
        "2BU24EC013",
        "2BU24EC014",
        "2BU24EC015",
        "2BU24EC016",
        "2BU24EC017",
        "2BU24EC018",
        "2BU24EC020",
        "2BU24EC021",
        "2BU24EC022",
        "2BU24EC023",
        "2BU24EC024",
        "2BU24EC025",
        "2BU24EC026",
        "2BU24EC027",
        "2BU24EC028",
        "2BU24EC029",
        "2BU24EC030",
        "2BU24EC031",
        "2BU24EC032",
        "2BU24EC033",
        "2BU24EC034",
        "2BU24EC035",
        "2BU24EC036",
        "2BU24EC037",
        "2BU24EC039",
        "2BU24EC040",
        "2BU24EC041",
        "2BU24EC042",
        "2BU24EC043",
        "2BU24EC044",
        "2BU24EC045",
        "2BU24EC046",
        "2BU24EC047",
        "2BU24EC048",
        "2BU24EC049",
        "2BU24EC050",
        "2BU24EC051",
        "2BU24EC052",
        "2BU24EC053",
        "2BU24EC054",
        "2BU24EC055",
        "2BU24EC056",
        "2BU24EC057",
        "2BU24EC058",
        "2BU24EC059",
        "2BU24EC060",
        "2BU25EC417",
        "2BU25EC411",
        "2BU25EC406",
        "2BU25EC400",
        "2BU25EC402",
        "2BU25EC410",
        "2BU25EC413",
        "2BU25EC414",
        "2BU25EC416"
    ];

    const sequencePosition = new Map(
        studentSequence.map((usn, index) => [usn, index])
    );

    // ==========================================
    // LOAD STUDENTS FROM DATABASE
    // ==========================================

    async function loadStudents() {

        try {

            const response = await fetch(
                "http://localhost:3000/api/students"
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load students"
                );
            }

            students = (data.students || []).map(function (student) {

                return {
                    id: student.id,
                    usn: student.roll_no || "",
                    name: student.name || "",
                    dept: student.department || "ECE",
                    email: student.email || "Not available",
                    phone: "Not available",
                    batch: String(student.batch || "all").toUpperCase(),
                    semester: String(student.semester || "5")
                };

            });

            // SORT STUDENTS IN COLLEGE LIST SEQUENCE

            students.sort((a, b) => {

                const positionA = sequencePosition.has(a.usn)
                    ? sequencePosition.get(a.usn)
                    : 999;

                const positionB = sequencePosition.has(b.usn)
                    ? sequencePosition.get(b.usn)
                    : 999;

                return positionA - positionB;

            });

            displayStudents();

        } catch (error) {

            console.error("Student loading error:", error);

            if (tableBody) {
                tableBody.replaceChildren();
            }

            if (studentCount) {
                studentCount.textContent = "0";
            }

            if (noResults) {
                noResults.textContent =
                    "Unable to load students. Please check the backend.";

                noResults.style.display = "block";
            }

        }

    }

    // ==========================================
    // DISPLAY STUDENTS
    // ==========================================

    function displayStudents() {

        if (!searchInput || !semesterFilter || !batchFilter || !tableBody) {
            console.error("Student page HTML elements are missing.");
            return;
        }

        const searchText = searchInput.value.trim().toLowerCase();

        const selectedSemester = semesterFilter.value;
        const selectedBatch = batchFilter.value;

        const filteredStudents = students.filter(function (student) {

            const matchesSearch =
                student.usn.toLowerCase().includes(searchText) ||
                student.name.toLowerCase().includes(searchText);

            const matchesSemester =
                selectedSemester === "all" ||
                student.semester === selectedSemester ||
                (
                    selectedSemester === "V" &&
                    student.semester === "5"
                );

            const matchesBatch =
                selectedBatch === "all" ||
                student.batch === selectedBatch;

            return (
                matchesSearch &&
                matchesSemester &&
                matchesBatch
            );

        });

        tableBody.replaceChildren();

        if (studentCount) {
            studentCount.textContent = filteredStudents.length;
        }

        if (filteredStudents.length === 0) {

            if (noResults) {
                noResults.textContent = "No students found";
                noResults.style.display = "block";
            }

            return;
        }

        if (noResults) {
            noResults.style.display = "none";
        }

        filteredStudents.forEach(function (student) {

            const row = document.createElement("tr");

            const usnCell = document.createElement("td");
            usnCell.textContent = student.usn;

            const nameCell = document.createElement("td");
            nameCell.textContent = student.name;

            const deptCell = document.createElement("td");
            deptCell.textContent = student.dept;

            const contactCell = document.createElement("td");

            const contactBox = document.createElement("div");
            contactBox.className = "contact-details";

            const email = document.createElement("div");
            email.className = "contact-email";
            email.textContent = student.email;

            const phone = document.createElement("div");
            phone.className = "contact-phone";
            phone.textContent = student.phone;

            contactBox.append(email, phone);
            contactCell.appendChild(contactBox);

            row.append(
                usnCell,
                nameCell,
                deptCell,
                contactCell
            );

            tableBody.appendChild(row);

        });

    }

    // ==========================================
    // TEACHER PROFILE
    // ==========================================

    async function loadTeacherProfile() {

        const profileName = document.getElementById("profileName");
        const profileAvatar = document.getElementById("profileAvatar");
        const profileEmail = document.getElementById("profileEmail");
        const profileSubject = document.getElementById("profileSubject");

        if (!teacherToken) {
            console.error("Teacher login token not found.");
            return;
        }

        try {

            const response = await fetch(
                "http://localhost:3000/api/teacher/me",
                {
                    headers: {
                        "Authorization": "Bearer " + teacherToken
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load teacher details"
                );
            }

            const teacher = data.teacher;

            if (profileName) {
                profileName.textContent = teacher.name;
            }

            if (profileAvatar) {

                profileAvatar.textContent = teacher.name
                    .replace(/^(Prof\.|Dr\.)\s*/i, "")
                    .split(/\s+/)
                    .map(word => word[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase();

            }

            if (profileEmail) {
                profileEmail.textContent = teacher.email || "";
            }

            if (profileSubject) {
                profileSubject.textContent = teacher.subject || "";
            }

        } catch (error) {

            console.error("Teacher profile error:", error);

        }

    }

    // ==========================================
    // ADD STUDENT BUTTON
    // ==========================================

    const headingCard = document.querySelector(".student-heading-card");

    const addButton = document.createElement("button");

    addButton.type = "button";
    addButton.textContent = "+ Add Student";
    addButton.id = "addStudentButton";

    addButton.style.cssText = `
        background: #14a79f;
        color: white;
        border: none;
        border-radius: 8px;
        padding: 10px 18px;
        cursor: pointer;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        margin-left: 15px;
    `;

    if (headingCard) {
        headingCard.appendChild(addButton);
    }

    // ==========================================
    // ADD STUDENT FORM
    // ==========================================

    const modal = document.createElement("div");

    const inputStyle = `
        width:100%;
        padding:10px;
        margin-top:5px;
        border:1px solid #d5ddeb;
        border-radius:7px;
        font-family:Poppins,sans-serif;
        font-size:13px;
    `;

    modal.id = "addStudentModal";

    modal.style.cssText = `
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(6, 26, 69, 0.55);
        z-index: 9999;
        justify-content: center;
        align-items: center;
        padding: 15px;
    `;

    modal.innerHTML = `

        <div style="
            background: white;
            width: 100%;
            max-width: 480px;
            max-height: 90vh;
            overflow-y: auto;
            padding: 28px;
            border-radius: 16px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.15);
            font-family: Poppins, sans-serif;
        ">

            <h2 style="
                color: #061a45;
                margin-bottom: 20px;
                font-size: 21px;
            ">
                Add New Student
            </h2>

            <form id="addStudentForm">

                <div style="margin-bottom:12px">
                    <label>Student USN</label>
                    <input name="roll_no" required
                        placeholder="Enter student USN"
                        style="${inputStyle}">
                </div>

                <div style="margin-bottom:12px">
                    <label>Student Name</label>
                    <input name="name" required
                        placeholder="Enter student name"
                        style="${inputStyle}">
                </div>

                <div style="margin-bottom:12px">
                    <label>Department</label>
                    <select name="department" required
                        style="${inputStyle}">
                        <option value="">Select Department</option>
                        <option value="ECE">ECE</option>
                        <option value="CSE">CSE</option>
                        <option value="ISE">ISE</option>
                        <option value="EEE">EEE</option>
                        <option value="ME">ME</option>
                        <option value="CIVIL">CIVIL</option>
                    </select>
                </div>

                <div style="margin-bottom:12px">
                    <label>Semester</label>
                    <select name="semester" required
                        style="${inputStyle}">
                        <option value="">Select Semester</option>
                        <option value="1">I</option>
                        <option value="2">II</option>
                        <option value="3">III</option>
                        <option value="4">IV</option>
                        <option value="5">V</option>
                        <option value="6">VI</option>
                        <option value="7">VII</option>
                        <option value="8">VIII</option>
                    </select>
                </div>

                <div style="margin-bottom:12px">
                    <label>Lab Batch</label>
                    <select name="batch" required
                        style="${inputStyle}">
                        <option value="">Select Batch</option>
                        <option value="A1">A1</option>
                        <option value="A2">A2</option>
                    </select>
                </div>

                <div style="margin-bottom:12px">
                    <label>RFID UID</label>
                    <input name="rfid_uid" required
                        placeholder="Enter RFID UID"
                        style="${inputStyle}">
                </div>

                <div style="margin-bottom:12px">
                    <label>Email Address</label>
                    <input name="email" type="email" required
                        placeholder="Enter email"
                        style="${inputStyle}">
                </div>

                <div style="margin-bottom:18px">
                    <label>Password</label>
                    <input name="password" type="password"
                        minlength="6" required
                        placeholder="Create student password"
                        style="${inputStyle}">
                </div>

                <p id="addStudentMessage"
                    style="font-size:13px;margin-bottom:12px">
                </p>

                <div style="
                    display:flex;
                    justify-content:flex-end;
                    gap:10px;
                ">

                    <button type="button" id="cancelAddStudent"
                        style="
                            background:#6b7a96;
                            color:white;
                            border:none;
                            border-radius:8px;
                            padding:10px 18px;
                            cursor:pointer;
                        ">
                        Cancel
                    </button>

                    <button type="submit" id="saveStudentButton"
                        style="
                            background:#14a79f;
                            color:white;
                            border:none;
                            border-radius:8px;
                            padding:10px 18px;
                            cursor:pointer;
                        ">
                        Save Student
                    </button>

                </div>

            </form>

        </div>

    `;

    document.body.appendChild(modal);

    // ==========================================
    // OPEN AND CLOSE FORM
    // ==========================================

    addButton.addEventListener("click", function () {

        if (!teacherToken) {
            alert("Please log in using your teacher account.");
            return;
        }

        modal.style.display = "flex";

    });

    document.getElementById("cancelAddStudent")
        .addEventListener("click", function () {

            modal.style.display = "none";

        });

    modal.addEventListener("click", function (event) {

        if (event.target === modal) {
            modal.style.display = "none";
        }

    });

    // ==========================================
    // SAVE STUDENT TO DATABASE
    // ==========================================

    document.getElementById("addStudentForm")
        .addEventListener("submit", async function (event) {

            event.preventDefault();

            const form = event.target;
            const formData = new FormData(form);

            const studentData = Object.fromEntries(formData.entries());

            const message = document.getElementById("addStudentMessage");
            const saveButton = document.getElementById("saveStudentButton");

            try {

                saveButton.disabled = true;
                saveButton.textContent = "Saving...";

                message.style.color = "#061a45";
                message.textContent = "Saving student details...";

                const response = await fetch(
                    "http://localhost:3000/api/students",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": "Bearer " + teacherToken
                        },

                        body: JSON.stringify(studentData)
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Unable to add student"
                    );
                }

                message.style.color = "green";
                message.textContent = "Student added successfully!";

                form.reset();

                await loadStudents();

                setTimeout(function () {

                    modal.style.display = "none";
                    message.textContent = "";

                }, 1200);

            } catch (error) {

                console.error("Add student error:", error);

                message.style.color = "red";
                message.textContent = error.message;

            } finally {

                saveButton.disabled = false;
                saveButton.textContent = "Save Student";

            }

        });

    // ==========================================
    // SEARCH AND FILTERS
    // ==========================================

    if (searchInput) {
        searchInput.addEventListener("input", displayStudents);
    }

    if (semesterFilter) {
        semesterFilter.addEventListener("change", displayStudents);
    }

    if (batchFilter) {
        batchFilter.addEventListener("change", displayStudents);
    }

    // ==========================================
    // SIDEBAR MENU
    // ==========================================

    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.querySelector(".sidebar");
    const mainArea = document.querySelector(".main-area");

    if (menuToggle && sidebar && mainArea) {

        menuToggle.addEventListener("click", function () {

            if (window.matchMedia("(max-width: 950px)").matches) {

                sidebar.classList.toggle("open");

            } else {

                if (sidebar.style.display === "none") {

                    sidebar.style.display = "";
                    mainArea.style.width = "";

                } else {

                    sidebar.style.display = "none";
                    mainArea.style.width = "100%";

                }

            }

        });

    }

    // ==========================================
    // PROFILE DROPDOWN
    // ==========================================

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

    // ==========================================
    // LOAD PAGE DATA
    // ==========================================

    loadStudents();
    loadTeacherProfile();

});