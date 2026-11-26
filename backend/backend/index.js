// ======================================================
// SMARTATTEND - COMPLETE BACKEND
// ======================================================

const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

app.use(cors());
app.use(express.json());

// ======================================================
// DATABASE CONNECTION
// ======================================================

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "rfid_attendance",
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true
});

const JWT_SECRET =
    process.env.JWT_SECRET || "smartattend_dev_secret";

const ALLOWED_TEACHERS = [
    "shilpaawati@gmail.com",
    "sridhar.iyer@gmail.com"
];

// ======================================================
// COMPLETE TIMETABLE
// Monday = 1, Tuesday = 2, Saturday = 6
// ======================================================

const timetable = [

    // MONDAY
    { day: 1, start: "10:00", end: "10:55", subject: "SST" },
    { day: 1, start: "10:55", end: "11:50", subject: "DSP" },
    { day: 1, start: "12:10", end: "13:05", subject: "ENS" },
    { day: 1, start: "13:05", end: "14:00", subject: "DC" },
    { day: 1, start: "15:10", end: "16:05", subject: "RMIPR" },
    { day: 1, start: "16:05", end: "17:00", subject: "NSS/PE/YOGA" },

    // TUESDAY
    { day: 2, start: "10:00", end: "10:55", subject: "ENS" },
    { day: 2, start: "10:55", end: "11:50", subject: "DC" },
    { day: 2, start: "12:10", end: "13:05", subject: "SATCOM" },
    { day: 2, start: "13:05", end: "14:00", subject: "RMIPR" },
    { day: 2, start: "15:10", end: "16:05", subject: "ADD ON COURSE" },

    // WEDNESDAY
    { day: 3, start: "10:00", end: "10:55", subject: "DSP" },
    { day: 3, start: "10:55", end: "11:50", subject: "ME" },
    { day: 3, start: "12:10", end: "13:05", subject: "SATCOM" },
    { day: 3, start: "13:05", end: "14:00", subject: "DC" },
    { day: 3, start: "15:10", end: "16:05", subject: "MINI PROJECT" },

    // THURSDAY
    { day: 4, start: "10:00", end: "10:55", subject: "DC" },
    { day: 4, start: "10:55", end: "11:50", subject: "SATCOM" },
    { day: 4, start: "12:10", end: "13:05", subject: "DSP" },
    { day: 4, start: "13:05", end: "14:00", subject: "ME" },
    { day: 4, start: "15:10", end: "16:05", subject: "T/P" },

    // FRIDAY
    { day: 5, start: "10:00", end: "10:55", subject: "DSP" },
    { day: 5, start: "10:55", end: "11:50", subject: "RMIPR" },

    {
        day: 5,
        start: "12:10",
        end: "13:05",
        subject: "LAB",
        batchSubjects: {
            A1: "DC LAB",
            A2: "DSP LAB"
        }
    },

    {
        day: 5,
        start: "13:05",
        end: "14:00",
        subject: "LAB_CONTINUED",
        batchSubjects: {
            A1: "DC LAB",
            A2: "DSP LAB"
        }
    },

    { day: 5, start: "15:10", end: "16:05", subject: "ME" },

    // SATURDAY
    {
        day: 6,
        start: "10:00",
        end: "10:55",
        subject: "LAB",
        batchSubjects: {
            A1: "DSP LAB",
            A2: "DC LAB"
        }
    },

    {
        day: 6,
        start: "10:55",
        end: "11:50",
        subject: "LAB_CONTINUED",
        batchSubjects: {
            A1: "DSP LAB",
            A2: "DC LAB"
        }
    },

    { day: 6, start: "12:10", end: "13:05", subject: "ENS" },
    { day: 6, start: "13:05", end: "14:00", subject: "ME" }

];

// ======================================================
// FIND CURRENT CLASS
// ======================================================

function getCurrentSlot(now = new Date()) {

    const day = now.getDay();

    const minutes =
        now.getHours() * 60 + now.getMinutes();

    return timetable.find(slot => {

        const [sh, sm] = slot.start.split(":").map(Number);
        const [eh, em] = slot.end.split(":").map(Number);

        const startMinutes = sh * 60 + sm;
        const endMinutes = eh * 60 + em;

        return (
            slot.day === day &&
            minutes >= startMinutes &&
            minutes < endMinutes
        );

    }) || null;
}

function getSubjectForStudent(slot, batch) {

    if (!slot) return null;

    if (slot.batchSubjects) {

        const normalizedBatch =
            String(batch || "").trim().toUpperCase();

        return slot.batchSubjects[normalizedBatch] || null;
    }

    return slot.subject;
}

// ======================================================
// HOME AND DATABASE TEST
// ======================================================

app.get("/", (req, res) => {

    res.send("SmartAttend Backend is running!");

});

app.get("/api/test-db", async (req, res) => {

    try {

        const [result] = await db.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            success: true,
            database: result[0].database_name
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });

    }

});

// ======================================================
// TEACHER LOGIN
// ======================================================

app.post("/api/teacher/login", async (req, res) => {

    try {

        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        const password = req.body.password;

        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });

        }

        if (!ALLOWED_TEACHERS.includes(email)) {

            return res.status(401).json({
                success: false,
                message: "This teacher email is not registered"
            });

        }

        const [teachers] = await db.query(
            `SELECT id, name, email, password_hash, subject
             FROM teachers
             WHERE LOWER(TRIM(email)) = ?`,
            [email]
        );

        if (
            teachers.length === 0 ||
            !teachers[0].password_hash
        ) {

            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });

        }

        const teacher = teachers[0];

        const validPassword = await bcrypt.compare(
            password,
            teacher.password_hash
        );

        if (!validPassword) {

            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });

        }

        if (!teacher.subject) {

            return res.status(400).json({
                success: false,
                message: "Subject is not assigned to this teacher"
            });

        }

        const token = jwt.sign(
            {
                id: teacher.id,
                email: teacher.email,
                subject: teacher.subject
            },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            success: true,
            message: "Login successful",
            token,
            teacher: {
                id: teacher.id,
                name: teacher.name,
                email: teacher.email,
                subject: teacher.subject
            }
        });

    } catch (error) {

        console.error("Teacher login error:", error);

        res.status(500).json({
            success: false,
            message: "Server error during teacher login"
        });

    }

});

// ======================================================
// TEACHER AUTHENTICATION
// ======================================================

function verifyTeacher(req, res, next) {

    const authorization = req.headers.authorization;

    if (
        !authorization ||
        !authorization.startsWith("Bearer ")
    ) {

        return res.status(401).json({
            success: false,
            message: "Teacher login required"
        });

    }

    try {

        const token = authorization.split(" ")[1];

        req.teacher = jwt.verify(token, JWT_SECRET);

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired teacher session"
        });

    }

}
// ======================================================
// GET TEACHER DETAILS
// ======================================================

app.get("/api/teacher/me", verifyTeacher, async (req, res) => {

    try {

        const [teachers] = await db.query(
            `SELECT id, name, email, subject
             FROM teachers
             WHERE id = ?`,
            [req.teacher.id]
        );

        if (teachers.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Teacher not found"
            });

        }

        res.json({
            success: true,
            teacher: teachers[0]
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch teacher details"
        });

    }

});


// ======================================================
// ADD NEW STUDENT
// ======================================================

app.post("/api/students", verifyTeacher, async (req, res) => {

    try {

        const roll_no = String(req.body.roll_no || "").trim();

        const name = String(req.body.name || "").trim();

        const department = String(req.body.department || "").trim();

        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        const rfid_uid = String(req.body.rfid_uid || "").trim();

        const password = req.body.password;

        const batch = req.body.batch
            ? String(req.body.batch).trim().toUpperCase()
            : null;

        const semester =
            req.body.semester === undefined ||
            req.body.semester === null ||
            req.body.semester === ""
                ? null
                : Number(req.body.semester);


        // CHECK REQUIRED FIELDS

        if (
            !roll_no ||
            !name ||
            !department ||
            !email ||
            !rfid_uid ||
            !password
        ) {

            return res.status(400).json({
                success: false,
                message: "Please provide all required student details"
            });

        }


        // VALIDATE EMAIL

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address"
            });

        }


        // VALIDATE PASSWORD

        if (String(password).length < 6) {

            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters"
            });

        }


        // VALIDATE SEMESTER

        if (
            semester !== null &&
            (!Number.isInteger(semester) || semester < 1)
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter a valid semester"
            });

        }


        // VALIDATE BATCH

        if (batch && !["A1", "A2"].includes(batch)) {

            return res.status(400).json({
                success: false,
                message: "Batch must be A1 or A2"
            });

        }


        // CHECK DUPLICATE STUDENT

        const [existingStudents] = await db.query(
            `SELECT id
             FROM students
             WHERE LOWER(TRIM(email)) = ?
                OR LOWER(TRIM(roll_no)) = LOWER(?)
                OR UPPER(REPLACE(rfid_uid, ' ', '')) =
                   UPPER(REPLACE(?, ' ', ''))`,
            [email, roll_no, rfid_uid]
        );

        if (existingStudents.length > 0) {

            return res.status(409).json({
                success: false,
                message: "A student with this email, USN or RFID UID already exists"
            });

        }


        // ENCRYPT STUDENT PASSWORD

        const password_hash = await bcrypt.hash(
            String(password),
            10
        );


        // INSERT STUDENT

        const [result] = await db.query(
            `INSERT INTO students
             (
                roll_no,
                name,
                department,
                semester,
                rfid_uid,
                email,
                password_hash,
                batch
             )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                roll_no,
                name,
                department,
                semester,
                rfid_uid,
                email,
                password_hash,
                batch
            ]
        );


        res.status(201).json({
            success: true,
            message: "Student added successfully",
            studentId: result.insertId
        });

    } catch (error) {

        console.error("Add student error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to add student"
        });

    }

});


// ======================================================
// GET ALL STUDENTS
// ======================================================

app.get("/api/students", async (req, res) => {

    try {

        const [students] = await db.query(
            `SELECT
                id,
                roll_no,
                name,
                department,
                semester,
                rfid_uid,
                email,
                batch
             FROM students
             ORDER BY name`
        );

        res.json({
            success: true,
            students
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch students"
        });

    }

});


// ======================================================
// SEARCH STUDENTS
// ======================================================

app.get("/api/students/search", async (req, res) => {

    try {

        const search = `%${req.query.q || ""}%`;

        const [students] = await db.query(
            `SELECT
                id,
                roll_no,
                name,
                department,
                semester,
                rfid_uid,
                email,
                batch
             FROM students
             WHERE name LIKE ?
                OR roll_no LIKE ?
             ORDER BY name`,
            [search, search]
        );

        res.json({
            success: true,
            students
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Student search failed"
        });

    }

});


// ======================================================
// GET ATTENDANCE RECORDS
// ======================================================

app.get("/api/attendance", async (req, res) => {

    try {

        const [attendance] = await db.query(
            `SELECT
                a.id,
                s.roll_no,
                s.name,
                s.department,
                a.attendance_date,
                a.check_in_time,
                a.status,
                a.subject
             FROM attendance a
             JOIN students s
                ON a.student_id = s.id
             ORDER BY
                a.attendance_date DESC,
                a.check_in_time DESC`
        );

        res.json({
            success: true,
            attendance
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch attendance"
        });

    }

});
// ======================================================
// RFID ATTENDANCE ENTRY AND EXIT
// ======================================================

app.post("/api/attendance/rfid", async (req, res) => {

    let connection;

    try {

        const rfid_uid = String(req.body.rfid_uid || "").trim();

        if (!rfid_uid) {
            return res.status(400).json({
                success: false,
                message: "RFID UID is required"
            });
        }

        // FIND STUDENT USING RFID UID

        const [students] = await db.query(
            `SELECT id, name, roll_no, batch
             FROM students
             WHERE UPPER(REPLACE(rfid_uid, ' ', '')) =
                   UPPER(REPLACE(?, ' ', ''))`,
            [rfid_uid]
        );

        if (students.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Student not registered"
            });
        }

        const student = students[0];

        // FIND CURRENT TIMETABLE PERIOD

        const slot = getCurrentSlot();

        const subject = getSubjectForStudent(
            slot,
            student.batch
        );

        // CHECK STUDENT BATCH FOR LAB

        if (slot && slot.batchSubjects && !subject) {
            return res.status(400).json({
                success: false,
                message: "Student batch is not assigned. Set batch to A1 or A2."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // FIND OPEN ATTENDANCE SESSION

        const [openSessions] = await connection.query(
            `SELECT id, subject
             FROM attendance_sessions
             WHERE student_id = ?
               AND attendance_date = CURDATE()
               AND exit_time IS NULL
             ORDER BY entry_time DESC
             LIMIT 1
             FOR UPDATE`,
            [student.id]
        );

        const openSession = openSessions[0] || null;

        // IF NO CLASS IS SCHEDULED

        if (!subject) {

            // CLOSE PREVIOUS OPEN SESSION

            if (openSession) {

                await connection.query(
                    `UPDATE attendance_sessions
                     SET exit_time = CURRENT_TIMESTAMP
                     WHERE id = ?`,
                    [openSession.id]
                );

                await connection.commit();

                return res.json({
                    success: true,
                    action: "EXIT",
                    message: "Exit recorded successfully",
                    student,
                    subject: openSession.subject
                });

            }

            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "No confirmed class is scheduled at this time"
            });

        }

        // SECOND SCAN IN SAME SUBJECT = EXIT

        if (
            openSession &&
            openSession.subject === subject
        ) {

            await connection.query(
                `UPDATE attendance_sessions
                 SET exit_time = CURRENT_TIMESTAMP
                 WHERE id = ?`,
                [openSession.id]
            );

            await connection.commit();

            return res.json({
                success: true,
                action: "EXIT",
                message: "Exit recorded successfully",
                student,
                subject
            });

        }

        // NEW SUBJECT: CLOSE PREVIOUS SESSION

        if (openSession) {

            await connection.query(
                `UPDATE attendance_sessions
                 SET exit_time = CURRENT_TIMESTAMP
                 WHERE id = ?`,
                [openSession.id]
            );

        }

        // CHECK DUPLICATE ATTENDANCE

        const [existing] = await connection.query(
            `SELECT id
             FROM attendance_sessions
             WHERE student_id = ?
               AND subject = ?
               AND attendance_date = CURDATE()
             LIMIT 1`,
            [student.id, subject]
        );

        if (existing.length > 0) {

            await connection.commit();

            return res.json({
                success: true,
                action: "ALREADY_RECORDED",
                message: "Attendance for this subject is already recorded today",
                student,
                subject
            });

        }

        // FIRST SCAN = ENTRY

        await connection.query(
            `INSERT INTO attendance_sessions
             (student_id, subject, attendance_date)
             VALUES (?, ?, CURDATE())`,
            [student.id, subject]
        );

        // INSERT ATTENDANCE RECORD

        await connection.query(
            `INSERT INTO attendance
             (student_id, attendance_date, check_in_time,
              status, subject)
             VALUES (?, CURDATE(), CURTIME(), 'Present', ?)`,
            [student.id, subject]
        );

        await connection.commit();

        res.json({
            success: true,
            action: "ENTRY",
            message: "Entry recorded successfully",
            student,
            subject
        });

    } catch (error) {

        if (connection) {
            try {
                await connection.rollback();
            } catch (_) {}
        }

        console.error("RFID attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to record RFID attendance"
        });

    } finally {

        if (connection) {
            connection.release();
        }

    }

});


// ======================================================
// TEACHER DASHBOARD
// ======================================================

app.get("/api/dashboard", verifyTeacher, async (req, res) => {

    try {

        const subject = req.teacher.subject;

        // COUNT STUDENTS FROM DATABASE

        const [totalResult] = await db.query(
            `SELECT COUNT(*) AS total
             FROM students
             WHERE batch IN ('A1', 'A2')`
        );

        // COUNT PRESENT STUDENTS

        const [presentResult] = await db.query(
            `SELECT COUNT(DISTINCT student_id) AS present
             FROM attendance_sessions
             WHERE attendance_date = CURDATE()
               AND subject = ?`,
            [subject]
        );

        const totalStudents = Number(totalResult[0].total);

        const present = Number(presentResult[0].present);

        const absent = Math.max(
            0,
            totalStudents - present
        );

        const attendanceRate = totalStudents > 0
            ? Math.round(
                (present / totalStudents) * 100
            )
            : 0;

        res.json({
            success: true,
            subject,
            totalStudents,
            present,
            absent,
            attendanceRate
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard data"
        });

    }

});


// ======================================================
// TEACHER ATTENDANCE RECORDS
// ======================================================

app.get(
    "/api/teacher/attendance",
    verifyTeacher,
    async (req, res) => {

        try {

            const subject = req.teacher.subject;

            const [attendance] = await db.query(
                `SELECT
                    a.id,
                    a.student_id,
                    s.roll_no,
                    s.name,
                    s.department,
                    s.batch,
                    a.subject,
                    a.attendance_date,
                    a.entry_time,
                    a.exit_time,

                    CASE
                        WHEN a.exit_time IS NULL
                        THEN 'Present'
                        ELSE 'Completed'
                    END AS status

                 FROM attendance_sessions a

                 JOIN students s
                    ON s.id = a.student_id

                 WHERE a.subject = ?

                 ORDER BY
                    a.attendance_date DESC,
                    a.entry_time DESC`,
                [subject]
            );

            res.json({
                success: true,
                subject,
                attendance
            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                success: false,
                message: "Unable to fetch teacher attendance"
            });

        }

    }
);
// ======================================================
// STUDENT LOGIN
// ======================================================

app.post("/api/student/login", async (req, res) => {

    try {

        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        const password = req.body.password;

        if (!email || !password) {

            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });

        }

        // FIND STUDENT

        const [students] = await db.query(
            `SELECT
                id,
                roll_no,
                name,
                department,
                email,
                password_hash
             FROM students
             WHERE LOWER(TRIM(email)) = ?`,
            [email]
        );

        if (students.length === 0) {

            return res.status(401).json({
                success: false,
                message: "Student account not found"
            });

        }

        const student = students[0];

        if (!student.password_hash) {

            return res.status(401).json({
                success: false,
                message: "Student password has not been configured"
            });

        }

        // VERIFY PASSWORD

        const validPassword = await bcrypt.compare(
            password,
            student.password_hash
        );

        if (!validPassword) {

            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });

        }

        // CREATE STUDENT TOKEN

        const token = jwt.sign(
            {
                id: student.id,
                email: student.email,
                role: "student"
            },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            success: true,
            message: "Student login successful",
            token,

            student: {
                id: student.id,
                roll_no: student.roll_no,
                name: student.name,
                department: student.department,
                email: student.email
            }
        });

    } catch (error) {

        console.error("Student login error:", error);

        res.status(500).json({
            success: false,
            message: "Student login failed"
        });

    }

});


// ======================================================
// STUDENT AUTHENTICATION
// ======================================================

function verifyStudent(req, res, next) {

    const authorization = req.headers.authorization;

    if (
        !authorization ||
        !authorization.startsWith("Bearer ")
    ) {

        return res.status(401).json({
            success: false,
            message: "Student login required"
        });

    }

    try {

        const token = authorization.split(" ")[1];

        const decoded = jwt.verify(
            token,
            JWT_SECRET
        );

        if (decoded.role !== "student") {

            return res.status(403).json({
                success: false,
                message: "Student access only"
            });

        }

        req.student = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired student session"
        });

    }

}


// ======================================================
// STUDENT ATTENDANCE PERCENTAGE
// ======================================================

app.get(
    "/api/student/attendance-percentage",
    verifyStudent,
    async (req, res) => {

        try {

            const studentId = req.student.id;

            // COUNT TOTAL CLASSES

            const [totalResult] = await db.query(
                `SELECT COUNT(*) AS totalClasses
                 FROM (
                     SELECT attendance_date, subject
                     FROM attendance_sessions
                     GROUP BY attendance_date, subject
                 ) AS class_list`
            );

            // COUNT ATTENDED CLASSES

            const [attendedResult] = await db.query(
                `SELECT COUNT(*) AS attendedClasses
                 FROM (
                     SELECT attendance_date, subject
                     FROM attendance_sessions
                     WHERE student_id = ?
                     GROUP BY attendance_date, subject
                 ) AS attended_list`,
                [studentId]
            );

            const totalClasses =
                Number(totalResult[0].totalClasses);

            const attendedClasses =
                Number(attendedResult[0].attendedClasses);

            const percentage = totalClasses > 0
                ? Math.round(
                    (attendedClasses / totalClasses) * 100
                )
                : 0;

            res.json({
                success: true,
                attendancePercentage: percentage,
                attendedClasses,
                totalClasses
            });

        } catch (error) {

            console.error(
                "Student attendance percentage error:",
                error
            );

            res.status(500).json({
                success: false,
                message: "Unable to calculate attendance percentage"
            });

        }

    }
);


// ======================================================
// START SERVER
// KEEP THIS AT THE VERY END
// ======================================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log(
        `SmartAttend server running at http://localhost:${PORT}`
    );

});