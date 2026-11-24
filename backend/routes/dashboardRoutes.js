
const express = require("express");
const router = express.Router();

// Import middleware
const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

// Import dashboard controllers
const {
    getAdminDashboard,
    getEmployeeDashboard
} = require("../controllers/dashboardController");

// Check authentication for every dashboard route
router.use(verifyToken);

// Admin dashboard
router.get(
    "/admin",
    allowRoles("ADMIN"),
    getAdminDashboard
);

// Employee dashboard
router.get(
    "/employee",
    allowRoles("EMPLOYEE"),
    getEmployeeDashboard
);

module.exports = router;
