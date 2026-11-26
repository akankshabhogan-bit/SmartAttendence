document.addEventListener("DOMContentLoaded", function () {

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
    // LOGGED-IN TEACHER PROFILE
    // ==========================================

    async function loadTeacherProfile() {

        const profileName = document.getElementById("profileName");
        const profileAvatar = document.getElementById("profileAvatar");

        const profileEmail = document.getElementById("profileEmail");
        const profileSubject = document.getElementById("profileSubject");

        const teacherToken = localStorage.getItem("teacherToken");

        if (!teacherToken) {
            console.error("Teacher login token not found.");
            return;
        }

        try {

            const response = await fetch(
                "http://localhost:3000/api/teacher/me",
                {
                    method: "GET",
                    headers: {
                        "Authorization": "Bearer " + teacherToken
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load teacher profile"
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
                    .map(word => word.charAt(0))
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
    // FACULTY PROFILE DROPDOWN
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
                !profileMenu.contains(event.target) &&
                !profileButton.contains(event.target)
            ) {

                profileMenu.classList.remove("show");

            }

        });

    }

    // ==========================================
    // DAY FILTER
    // ==========================================

    const daySelect = document.getElementById("daySelect");

    const timetableGrid = document.querySelector(".timetable-grid");

    if (daySelect && timetableGrid) {

        daySelect.addEventListener("change", function () {

            const selectedDay = daySelect.value;

            const cells = timetableGrid.querySelectorAll("[data-day]");

            cells.forEach(function (cell) {

                if (
                    selectedDay === "all" ||
                    cell.dataset.day === selectedDay
                ) {

                    cell.classList.remove("day-hidden");

                } else {

                    cell.classList.add("day-hidden");

                }

            });

        });

    }

    // ==========================================
    // SUBJECT DETAILS POPUP
    // ==========================================

    const viewDetails = document.getElementById("viewDetails");

    const subjectModal = document.getElementById("subjectModal");

    const closeModal = document.getElementById("closeModal");

    if (viewDetails && subjectModal) {

        viewDetails.addEventListener("click", function () {

            subjectModal.classList.add("show");

        });

    }

    if (closeModal && subjectModal) {

        closeModal.addEventListener("click", function () {

            subjectModal.classList.remove("show");

        });

    }

    if (subjectModal) {

        subjectModal.addEventListener("click", function (event) {

            if (event.target === subjectModal) {

                subjectModal.classList.remove("show");

            }

        });

    }

    // ==========================================
    // LOAD TEACHER DETAILS
    // ==========================================

    loadTeacherProfile();

});