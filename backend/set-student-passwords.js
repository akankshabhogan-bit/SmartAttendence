const path = require("path");
const readline = require("readline");

require("dotenv").config({
    path: path.join(__dirname, "backend", ".env")
});

const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "rfid_attendance",
    port: Number(process.env.DB_PORT) || 3306
});

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question) {
    return new Promise(resolve => {
        rl.question(question, resolve);
    });
}

async function setPasswords() {
    try {
        const students = [
            {
                name: "Akanksha",
                email: "akankshabhogan@gmail.com"
            },
            {
                name: "Anjali",
                email: "anjalimaut@gmail.com"
            }
        ];

        for (const student of students) {

            const password = await ask(
                `Enter password for ${student.name}: `
            );

            if (password.length < 8) {
                throw new Error(
                    "Password must contain at least 8 characters."
                );
            }

            const hash = await bcrypt.hash(password, 10);

            const [result] = await db.execute(
                `UPDATE students
                 SET password_hash = ?
                 WHERE LOWER(email) = ?`,
                [hash, student.email.toLowerCase()]
            );

            if (result.affectedRows === 0) {
                console.log(
                    `${student.name}: Student account not found`
                );
            } else {
                console.log(
                    `${student.name}: Password saved successfully`
                );
            }
        }

    } catch (error) {
        console.error("Password setup error:", error);

    } finally {
        rl.close();
        await db.end();
    }
}

setPasswords();