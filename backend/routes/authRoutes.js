
const express = require("express");

const router = express.Router();

// Import controller functions
const {
    login,
    logout,
    getCurrentUser
} = require("../controllers/authController");

// Import middleware
const {
    verifyToken
} = require("../middleware/authMiddleware");

// Login
router.post("/login", login);

// Logout
router.post("/logout", logout);

// Get logged-in user's details
router.get("/me", verifyToken, getCurrentUser);

module.exports = router;
