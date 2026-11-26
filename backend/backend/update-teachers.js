require("dotenv").config();

const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

async function updateTeachers() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT || 3306
    });

    const teachers = [
        {
            email: "sridhar.iyer@gmail.com",
            password: "Sridhar@2026"
        },
        {
            email: "narayan@gmail.com",
            password: "Narayan@2026"
        }
    ];

    for (const teacher of teachers) {
        const hash = await bcrypt.hash(teacher.password, 10);

        const [result] = await db.execute(
            "UPDATE teachers SET password_hash = ? WHERE email = ?",
            [hash, teacher.email]
        );

        console.log(teacher.email, "updated rows:", result.affectedRows);
    }

    await db.end();
}

updateTeachers().catch(console.error);