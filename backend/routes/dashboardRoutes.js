
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

const {
    getAdminDashboard,
    getEmployeeDashboard
} = require("../controllers/dashboardController");

router.use(verifyToken);

router.get(
    "/admin",
    allowRoles("ADMIN"),
    getAdminDashboard
);

router.get(
    "/employee",
    allowRoles("EMPLOYEE"),
    getEmployeeDashboard
);

module.exports = router;
