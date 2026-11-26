document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("loginForm");
    const roleInput = document.getElementById("role");
    const userIdInput = document.getElementById("userId");
    const passwordInput = document.getElementById("password");
    const userIdLabel = document.getElementById("userIdLabel");
    const loginMessage = document.getElementById("loginMessage");

    const roleButtons = document.querySelectorAll(".role-tab");

    let selectedRole = "teacher";

    // ROLE SELECTION
    roleButtons.forEach(button => {

        button.addEventListener("click", function () {

            selectedRole = this.dataset.role;

            roleInput.value = selectedRole;

            roleButtons.forEach(btn => {
                btn.classList.remove("active");
            });

            this.classList.add("active");

            if (selectedRole === "student") {
                userIdLabel.textContent = "Student Email";
                userIdInput.placeholder = "Enter your registered email";
            } else {
                userIdLabel.textContent = "Teacher Email";
                userIdInput.placeholder = "Enter your registered email";
            }

            userIdInput.value = "";

            if (loginMessage) {
                loginMessage.textContent = "";
            }
        });

    });


    // LOGIN SUBMISSION
    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = userIdInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        if (!email || !password) {
            loginMessage.textContent = "Please enter email and password.";
            return;
        }

        loginMessage.textContent = "Please wait...";

        const endpoint = selectedRole === "student"
            ? "http://localhost:3000/api/student/login"
            : "http://localhost:3000/api/teacher/login";

        try {

            const response = await fetch(endpoint, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email,
                    password: password
                })

            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Invalid email or password.");
            }

            if (!data.token) {
                throw new Error("Login token was not received from the server.");
            }


            // STUDENT LOGIN
            if (selectedRole === "student") {

                localStorage.removeItem("teacherToken");
                localStorage.removeItem("teacher");

                localStorage.setItem("studentToken", data.token);

                localStorage.setItem(
                    "student",
                    JSON.stringify(data.student)
                );

                window.location.href = "Frontend/student-dashboard.html";

            }


            // TEACHER LOGIN
            else {

                localStorage.removeItem("studentToken");
                localStorage.removeItem("student");

                localStorage.setItem("teacherToken", data.token);

                localStorage.setItem(
                    "teacher",
                    JSON.stringify(data.teacher)
                );

                localStorage.setItem(
                    "teacherName",
                    data.teacher.name || ""
                );

                localStorage.setItem(
                    "teacherEmail",
                    data.teacher.email || ""
                );

                localStorage.setItem(
                    "teacherSubject",
                    data.teacher.subject || ""
                );

                window.location.href = "dashboard.html";

            }

        } catch (error) {

            console.error("Login error:", error);

            loginMessage.textContent = error.message;

        }

    });

});