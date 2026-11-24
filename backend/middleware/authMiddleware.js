
const jwt = require("jsonwebtoken");
const { db } = require("../config/db");

const verifyToken = async (req, res, next) => {
    try {
        // Get token from HttpOnly cookie
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                message: "Access denied. Please login."
            });
        }

        // Verify JWT signature and expiry
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Check whether user still exists and is active
        const [users] = await db.execute(
            `SELECT id, role, is_active
             FROM users
             WHERE id = ?`,
            [decoded.userId]
        );

        if (users.length === 0 || !users[0].is_active) {
            return res.status(401).json({
                message: "Account is inactive or does not exist"
            });
        }

        // Use current database role, not just the token role
        req.user = {
            userId: users[0].id,
            role: users[0].role
        };

        next();

    } catch (error) {

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                message: "Invalid or expired token. Please login again."
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const allowRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        next();
    };
};


module.exports = {
    verifyToken,
    allowRoles
};