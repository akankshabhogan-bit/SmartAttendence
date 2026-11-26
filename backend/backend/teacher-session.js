// ======================================================
// SMARTATTEND - TEACHER SESSION MANAGEMENT
// ======================================================

const TEACHER_API_URL = "http://localhost:3000";
const TEACHER_LOGIN_PAGE = "login.html";

// ======================================================
// GET TEACHER DETAILS
// ======================================================

function getTeacherDetails() {
    try {
        return JSON.parse(localStorage.getItem("teacher"));
    } catch (error) {
        return null;
    }
}

// ======================================================
// GET TEACHER TOKEN
// ======================================================

function getTeacherToken() {
    return localStorage.getItem("teacherToken");
}

// ======================================================
// SAVE TEACHER SESSION
// ======================================================

function saveTeacherSession(token, teacher) {
    localStorage.setItem("teacherToken", token);
    localStorage.setItem("teacher", JSON.stringify(teacher));

    localStorage.setItem("teacherName", teacher.name || "");
    localStorage.setItem("teacherEmail", teacher.email || "");
    localStorage.setItem("teacherSubject", teacher.subject || "");
}

// ======================================================
// TEACHER LOGOUT
// ======================================================

function logoutTeacher() {
    localStorage.removeItem("teacherToken");
    localStorage.removeItem("teacher");
    localStorage.removeItem("teacherName");
    localStorage.removeItem("teacherEmail");
    localStorage.removeItem("teacherSubject");

    window.location.href = TEACHER_LOGIN_PAGE;
}

// ======================================================
// API REQUEST WITH TEACHER TOKEN
// ======================================================

async function teacherAPI(endpoint, options = {}) {
    const token = getTeacherToken();

    const response = await fetch(
        TEACHER_API_URL + endpoint,
        {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {}),
                ...(token
                    ? { Authorization: "Bearer " + token }
                    : {})
            }
        }
    );

    if (response.status === 401) {
        logoutTeacher();
        throw new Error("Teacher session expired.");
    }

    return response.json();
}

// ======================================================
// GET TEACHER INITIALS
// ======================================================

function getTeacherInitials(name) {
    return String(name || "")
        .replace(/^(Dr\.|Prof\.)\s*/i, "")
        .split(" ")
        .filter(Boolean)
        .map(word => word.charAt(0))
        .join("")
        .slice(0, 2)
        .toUpperCase();
}

// ======================================================
// UPDATE DASHBOARD HEADER
// Uses your existing HTML IDs
// ======================================================

function updateTeacherHeader() {
    const teacher = getTeacherDetails();

    if (!teacher) return;

    const profileName = document.getElementById("profileName");
    const profileAvatar = document.getElementById("profileAvatar");

    if (profileName) {
        profileName.textContent = teacher.name || "Teacher";
    }

    if (profileAvatar) {
        profileAvatar.textContent =
            getTeacherInitials(teacher.name);
    }
}

// ======================================================
// GET LATEST TEACHER DETAILS FROM BACKEND
// ======================================================

async function loadTeacherDetails() {
    try {
        const data = await teacherAPI("/api/teacher/me");

        if (data.success && data.teacher) {
            const token = getTeacherToken();

            saveTeacherSession(token, data.teacher);

            updateTeacherHeader();
        }

    } catch (error) {
        console.error("Unable to load teacher details:", error);
    }
}

// ======================================================
// PROFILE MENU
// ======================================================

function setupProfileMenu() {
    const profileButton = document.getElementById("profileButton");
    const profileMenu = document.getElementById("profileMenu");

    if (!profileButton || !profileMenu) return;

    profileButton.addEventListener("click", function (event) {
        event.stopPropagation();

        profileMenu.classList.toggle("open");

        profileButton.setAttribute(
            "aria-expanded",
            profileMenu.classList.contains("open")
        );
    });

    document.addEventListener("click", function (event) {
        if (
            !profileMenu.contains(event.target) &&
            !profileButton.contains(event.target)
        ) {
            profileMenu.classList.remove("open");
            profileButton.setAttribute("aria-expanded", "false");
        }
    });
}

// ======================================================
// LOGOUT BUTTON
// ======================================================

function setupTeacherLogout() {
    const logoutButton = document.getElementById("logout");

    if (logoutButton) {
        logoutButton.addEventListener("click", function (event) {
            event.preventDefault();
            logoutTeacher();
        });
    }
}

// ======================================================
// START TEACHER SESSION
// ======================================================

document.addEventListener("DOMContentLoaded", function () {

    const token = getTeacherToken();
    const teacher = getTeacherDetails();

    // Check whether teacher is logged in.
    if (!token || !teacher) {
        window.location.href = TEACHER_LOGIN_PAGE;
        return;
    }

    // IMPORTANT:
    // Show the dashboard after confirming local session.
    // This fixes the blank screen caused by body.gate.
    document.body.classList.remove("gate");

    // Display teacher name and initials.
    updateTeacherHeader();

    // Set up profile dropdown.
    setupProfileMenu();

    // Set up logout.
    setupTeacherLogout();

    // Refresh teacher details from backend.
    loadTeacherDetails();

});