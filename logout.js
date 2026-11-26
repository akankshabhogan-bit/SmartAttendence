"use strict";

document.addEventListener("DOMContentLoaded", function () {

    const API_URL = "http://localhost:3000";
    const LOGIN_PAGE = "login.html";
    const WAIT_SECONDS = 5;

    const LOGIN_KEYS = [
        "isLoggedIn",
        "smartattendUser",
        "smartattendSession",
        "loggedInUser",
        "teacherToken",
        "token",
        "accessToken",
        "authToken",
        "smartattendProfile"
    ];

    const confirmView = document.getElementById("confirmView");
    const doneView = document.getElementById("doneView");
    const logoutBtn = document.getElementById("logoutBtn");
    const countdown = document.getElementById("countdown");
    const progressBar = document.getElementById("progressBar");
    const loginAgain = document.getElementById("loginAgain");

    let currentTeacherName = "Teacher";

    loginAgain.href = LOGIN_PAGE;

    function initialsOf(name) {
        const words = name
            .replace(/\b(prof|dr|mr|mrs|ms)\.?\s/gi, "")
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (!words.length) return "T";

        return words
            .slice(0, 2)
            .map(word => word[0].toUpperCase())
            .join("");
    }

    /* Load the currently logged-in teacher from the backend */

    async function loadTeacherDetails() {

        const token =
            localStorage.getItem("teacherToken") ||
            localStorage.getItem("token") ||
            localStorage.getItem("accessToken") ||
            localStorage.getItem("authToken");

        if (!token) {
            document.getElementById("userName").textContent = "Teacher";
            return;
        }

        try {

            const response = await fetch(`${API_URL}/api/teacher/me`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error("Unable to load teacher details.");
            }

            const data = await response.json();

            if (!data.success || !data.teacher) {
                throw new Error("Teacher details not found.");
            }

            currentTeacherName = data.teacher.name || "Teacher";

            document.getElementById("userName").textContent =
                currentTeacherName;

            document.getElementById("userAvatar").textContent =
                initialsOf(currentTeacherName);

            document.getElementById("doneName").textContent =
                currentTeacherName;

        } catch (error) {

            console.error("Logout teacher profile error:", error);

            document.getElementById("userName").textContent = "Teacher";

        }
    }

    /* Clear login information */

    function clearLogin() {

        try {

            sessionStorage.clear();

            LOGIN_KEYS.forEach(function (key) {
                localStorage.removeItem(key);
            });

        } catch (error) {
            console.error("Unable to clear login information:", error);
        }
    }

    /* Countdown before returning to login */

    function startCountdown() {

        let left = WAIT_SECONDS;

        countdown.textContent = left;
        progressBar.style.width = "0";

        requestAnimationFrame(function () {
            requestAnimationFrame(function () {

                progressBar.style.transitionDuration =
                    WAIT_SECONDS + "s";

                progressBar.style.width = "100%";

            });
        });

        const timer = setInterval(function () {

            left--;

            countdown.textContent = Math.max(left, 0);

            if (left <= 0) {

                clearInterval(timer);

                window.location.replace(LOGIN_PAGE);

            }

        }, 1000);
    }

    /* Logout button */

    logoutBtn.addEventListener("click", function () {

        document.getElementById("doneName").textContent =
            currentTeacherName;

        clearLogin();

        confirmView.hidden = true;
        doneView.hidden = false;

        startCountdown();

    });

    /* Escape key = Stay logged in */

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape" && !confirmView.hidden) {

            window.location.href = "dashboard.html";

        }

    });

    /* Load teacher details when page opens */

    loadTeacherDetails();

});