
const express = require("express");

const router = express.Router();

const {
    login,
    logout,
    getCurrentUser
} = require("../controllers/authController");

const {
    verifyToken
} = require("../middleware/authMiddleware");

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", verifyToken, getCurrentUser);

module.exports = router;
