
require("dotenv").config();

const bcrypt = require("bcrypt");
const { db } = require("../config/db");

async function createAdmin() {
    try {
        const name = process.env.ADMIN_NAME;
        const email = process.env.ADMIN_EMAIL;
        const password = process.env.ADMIN_PASSWORD;

        if (!name || !email || !password) {
            throw new Error(
                "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env"
            );
        }

        if (password.length < 12) {
            throw new Error(
                "Admin password must contain at least 12 characters"
            );
        }

        // Check whether Admin already exists
        const [existingUsers] = await db.execute(
            "SELECT id FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (existingUsers.length > 0) {
            console.log("Admin account already exists.");
            return;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Insert Admin
        await db.execute(
            `INSERT INTO users
            (name, email, password_hash, role)
            VALUES (?, ?, ?, 'ADMIN')`,
            [
                name.trim(),
                email.trim().toLowerCase(),
                hashedPassword
            ]
        );

        console.log("Admin account created successfully!");

    } catch (error) {
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;

    } finally {
        await db.end();
    }
}

createAdmin();
