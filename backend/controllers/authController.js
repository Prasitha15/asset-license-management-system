
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { db } = require("../config/db");

// LOGIN
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find user using email
        const [users] = await db.execute(
            "SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = ?",
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        // Check whether account is active
        if (!user.is_active) {
            return res.status(403).json({
                message: "Your account is inactive. Contact Admin."
            });
        }

        // Compare entered password with hashed password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                userId: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "15m"
            }
        );

        // Store JWT in HttpOnly cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 15 * 60 * 1000
        });

        return res.status(200).json({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};


// LOGOUT
const logout = (req, res) => {

    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.status(200).json({
        message: "Logged out successfully"
    });
};


// GET CURRENT LOGGED-IN USER
const getCurrentUser = async (req, res) => {
    try {
        const [users] = await db.execute(
            `SELECT id, name, email, role, is_active
             FROM users
             WHERE id = ?`,
            [req.user.userId]
        );

        if (users.length === 0 || !users[0].is_active) {
            return res.status(401).json({
                message: "User account not found or inactive"
            });
        }

        return res.status(200).json({
            user: users[0]
        });

    } catch (error) {
        console.error("Get current user error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};


module.exports = {
    login,
    logout,
    getCurrentUser
};
