"use strict";

document.addEventListener("DOMContentLoaded", function () {

    // ---------- Backend Configuration ----------

    const API_URL = "http://localhost:3000";

    function getTeacherToken() {
        const possibleKeys = [
            "teacherToken",
            "token",
            "accessToken",
            "authToken"
        ];

        for (const key of possibleKeys) {
            const value = localStorage.getItem(key);

            if (value) {
                return value;
            }
        }

        return "";
    }

    // ---------- Sidebar Menu ----------

    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");

    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", function () {
            sidebar.classList.toggle("open");
        });
    }

    // ---------- Faculty Dropdown ----------

    const profileButton = document.getElementById("profileButton");
    const profileMenu = document.getElementById("profileMenu");

    if (profileButton && profileMenu) {

        profileButton.addEventListener("click", function (event) {
            event.stopPropagation();

            const isOpen = profileMenu.classList.toggle("show");

            profileButton.setAttribute("aria-expanded", isOpen);
        });

        document.addEventListener("click", function (event) {

            if (
                !profileMenu.contains(event.target) &&
                !profileButton.contains(event.target)
            ) {
                profileMenu.classList.remove("show");
                profileButton.setAttribute("aria-expanded", "false");
            }

        });
    }

    // ---------- Switching Between Settings, Profile and About ----------

    const views = {
        home: document.getElementById("view-home"),
        profile: document.getElementById("view-profile"),
        about: document.getElementById("view-about")
    };

    const content = document.querySelector(".content");

    function showView(name) {

        if (!views[name]) {
            name = "home";
        }

        Object.keys(views).forEach(function (key) {
            if (views[key]) {
                views[key].classList.toggle("active", key === name);
            }
        });

        if (content) {
            content.scrollTop = 0;
        }

        if (name === "profile") {
            fillForm();
        }
    }

    function viewFromHash() {
        return window.location.hash.replace("#", "") || "home";
    }

    document.querySelectorAll("[data-view]").forEach(function (button) {

        button.addEventListener("click", function () {

            const name = button.dataset.view;

            window.location.hash = name === "home" ? "" : name;

            showView(name);

        });

    });

    window.addEventListener("hashchange", function () {
        showView(viewFromHash());
    });

    // ---------- Settings Sidebar Link ----------

    const settingsLink = document.getElementById("settingsLink");

    if (settingsLink) {

        settingsLink.addEventListener("click", function (event) {

            event.preventDefault();

            history.replaceState(
                null,
                "",
                window.location.pathname
            );

            showView("home");

            if (sidebar) {
                sidebar.classList.remove("open");
            }

        });

    }

    // ---------- Profile Data ----------

    const STORAGE_KEY = "smartattendProfile";
    const PHOTO_KEY = "smartattendProfilePhoto";

    const defaultProfile = {
        name: "Teacher",
        email: "",
        phone: "",
        department: "ECE",
        designation: "Faculty"
    };

    function loadProfile() {

        try {

            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            );

            if (saved && typeof saved === "object") {

                return Object.assign(
                    {},
                    defaultProfile,
                    saved
                );

            }

        } catch (error) {
            console.error("Profile loading error:", error);
        }

        return Object.assign({}, defaultProfile);
    }

    function saveProfile(profileData) {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(profileData)
            );

            return true;

        } catch (error) {

            console.error("Profile saving error:", error);

            return false;
        }
    }

    let profile = loadProfile();

    // Do not use an old saved teacher name while the backend loads.
    profile.name = "Teacher";
    profile.email = "";

    // ---------- Form Elements ----------

    const form = document.getElementById("profileForm");

    const nameInput = document.getElementById("fullName");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("phone");
    const deptInput = document.getElementById("department");
    const designationInput = document.getElementById("designation");

    // ---------- Initials ----------

    function initialsOf(name) {

        const words = String(name || "")
            .replace(/\b(prof|dr|mr|mrs|ms)\.?\s/gi, "")
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (!words.length) {
            return "T";
        }

        return words
            .slice(0, 2)
            .map(function (word) {
                return word[0].toUpperCase();
            })
            .join("");
    }

    // ---------- Display Profile Everywhere ----------

    function showProfileEverywhere() {

        const topName = document.getElementById("topName");
        const topAvatar = document.getElementById("topAvatar");
        const cardName = document.getElementById("cardName");
        const cardDept = document.getElementById("cardDept");

        if (topName) {
            topName.textContent = profile.name || "Teacher";
        }

        if (topAvatar) {
            topAvatar.textContent = initialsOf(profile.name);
        }

        if (cardName) {
            cardName.textContent = profile.name || "Teacher";
        }

        if (cardDept) {
            cardDept.textContent =
                (profile.department || "ECE") + " Department";
        }

        // Update the Faculty Details dropdown.
        if (profileMenu) {

            const facultyDetails = profileMenu.querySelector("p");

            if (facultyDetails) {
                facultyDetails.textContent =
                    "SST: " + (profile.name || "Teacher");
            }
        }
    }

    // ---------- Fetch Logged-in Teacher from Backend ----------

    async function loadTeacherProfile() {

        const token = getTeacherToken();

        if (!token) {

            console.warn("Teacher login token not found.");

            showProfileEverywhere();

            return;
        }

        try {

            const response = await fetch(
                `${API_URL}/api/teacher/me`,
                {
                    method: "GET",

                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            if (!response.ok) {

                throw new Error(
                    `Teacher API returned ${response.status}`
                );
            }

            const data = await response.json();

            if (!data.success || !data.teacher) {

                throw new Error("Teacher details not received.");
            }

            const teacher = data.teacher;

            // Use the currently logged-in teacher's details.
            profile.name = teacher.name || "Teacher";

            profile.email = teacher.email || "";

            // Use department from backend if available.
            if (teacher.department) {

                profile.department = teacher.department;

            } else if (teacher.subject) {

                profile.subject = teacher.subject;
            }

            // Save the updated profile locally.
            saveProfile(profile);

            // Display the correct teacher details.
            showProfileEverywhere();

            // Update form fields if they exist.
            fillForm();

            console.log("Logged-in teacher profile loaded:", teacher);

        } catch (error) {

            console.error(
                "Teacher profile loading error:",
                error
            );

            showToast(
                "Unable to load teacher details. Please check your login.",
                true
            );
        }
    }

    // ---------- Clear Form Errors ----------

    function clearErrors() {

        document.querySelectorAll(".field").forEach(function (field) {
            field.classList.remove("has-error");
        });

        document.querySelectorAll(".error").forEach(function (message) {
            message.textContent = "";
        });
    }

    // ---------- Fill Profile Form ----------

    function fillForm() {

        if (!form) {
            return;
        }

        if (nameInput) {
            nameInput.value = profile.name || "";
        }

        if (emailInput) {
            emailInput.value = profile.email || "";
        }

        if (phoneInput) {
            phoneInput.value = profile.phone || "";
        }

        if (deptInput) {
            deptInput.value = profile.department || "ECE";
        }

        if (designationInput) {
            designationInput.value = profile.designation || "Faculty";
        }

        clearErrors();
    }

    // ---------- Validation ----------

    function setError(inputId, errorId, message) {

        const input = document.getElementById(inputId);

        const field = input ? input.closest(".field") : null;

        if (field) {
            field.classList.add("has-error");
        }

        const errorElement = document.getElementById(errorId);

        if (errorElement) {
            errorElement.textContent = message;
        }
    }

    function validateForm() {

        clearErrors();

        let valid = true;

        if (!nameInput || nameInput.value.trim().length < 3) {

            setError(
                "fullName",
                "errName",
                "Please enter your full name."
            );

            valid = false;
        }

        if (
            !emailInput ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())
        ) {

            setError(
                "email",
                "errEmail",
                "Please enter a valid email address."
            );

            valid = false;
        }

        if (
            !phoneInput ||
            !/^[6-9]\d{9}$/.test(phoneInput.value.trim())
        ) {

            setError(
                "phone",
                "errPhone",
                "Enter a valid 10-digit mobile number."
            );

            valid = false;
        }

        if (
            !designationInput ||
            designationInput.value.trim().length < 2
        ) {

            setError(
                "designation",
                "errDesignation",
                "Please enter your designation."
            );

            valid = false;
        }

        return valid;
    }

    // ---------- Toast Message ----------

    const toast = document.getElementById("toast");

    let toastTimer = null;

    function showToast(message, isError) {

        if (!toast) {
            return;
        }

        toast.textContent = message;

        toast.classList.toggle(
            "error-toast",
            Boolean(isError)
        );

        toast.classList.add("show");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(function () {
            toast.classList.remove("show");
        }, 2600);
    }

    // ---------- Phone Number Input ----------

    if (phoneInput) {

        phoneInput.addEventListener("input", function () {

            phoneInput.value =
                phoneInput.value.replace(/\D/g, "");

        });
    }

    // ---------- Update Profile Button ----------

    if (form) {

        form.addEventListener("submit", function (event) {

            event.preventDefault();

            if (!validateForm()) {

                showToast(
                    "Please correct the highlighted fields.",
                    true
                );

                return;
            }

            profile = {

                name: nameInput.value.trim(),

                email: emailInput.value.trim(),

                phone: phoneInput.value.trim(),

                department: deptInput.value,

                designation: designationInput.value.trim()
            };

            const saved = saveProfile(profile);

            showProfileEverywhere();

            if (saved) {

                showToast("Profile updated successfully.");

            } else {

                showToast(
                    "Profile could not be saved.",
                    true
                );
            }

        });
    }

    // ---------- Cancel Button ----------

    const cancelBtn = document.getElementById("cancelBtn");

    if (cancelBtn) {

        cancelBtn.addEventListener("click", function () {

            fillForm();

            showToast("Changes cancelled.");

        });
    }

    // ---------- Profile Photo ----------

    const cameraBtn = document.getElementById("cameraBtn");

    const photoInput = document.getElementById("photoInput");

    const photoImage = document.getElementById("photoImage");

    const defaultAvatar = document.getElementById("defaultAvatar");

    function showPhoto(source) {

        if (!photoImage || !defaultAvatar) {
            return;
        }

        if (source) {

            photoImage.src = source;

            photoImage.hidden = false;

            defaultAvatar.hidden = true;

        } else {

            photoImage.hidden = true;

            defaultAvatar.hidden = false;
        }
    }

    try {

        showPhoto(localStorage.getItem(PHOTO_KEY));

    } catch (error) {

        showPhoto(null);
    }

    if (cameraBtn && photoInput) {

        cameraBtn.addEventListener("click", function () {
            photoInput.click();
        });

        photoInput.addEventListener("change", function () {

            const file =
                photoInput.files && photoInput.files[0];

            if (!file) {
                return;
            }

            if (!file.type.startsWith("image/")) {

                showToast(
                    "Please choose an image file.",
                    true
                );

                return;
            }

            if (file.size > 2 * 1024 * 1024) {

                showToast(
                    "Please choose a photo smaller than 2 MB.",
                    true
                );

                return;
            }

            const reader = new FileReader();

            reader.onload = function () {

                showPhoto(reader.result);

                try {

                    localStorage.setItem(
                        PHOTO_KEY,
                        reader.result
                    );

                    showToast("Profile photo updated.");

                } catch (error) {

                    showToast(
                        "Photo shown, but could not be saved in this browser.",
                        true
                    );
                }
            };

            reader.readAsDataURL(file);

        });
    }

    // ---------- Start ----------

    showProfileEverywhere();

    fillForm();

    showView(viewFromHash());

    // Load the currently logged-in teacher's details.
    loadTeacherProfile();

});