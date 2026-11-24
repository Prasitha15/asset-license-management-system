
const express = require("express");

const router = express.Router();

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

const {
    createEmployee,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deactivateEmployee,
    getPendingRecovery,
    completeRecovery
} = require("../controllers/employeeController");



// All employee management routes require login
router.use(verifyToken);

// Only Admin can manage employees
router.use(allowRoles("ADMIN"));

// Employee CRUD
router.post("/", createEmployee);

router.get("/", getEmployees);

// Keep recovery routes before /:id
router.get("/recovery/pending", getPendingRecovery);

router.patch(
    "/recovery/:recoveryId/complete",
    completeRecovery
);

router.get("/:id", getEmployeeById);

router.put("/:id", updateEmployee);

router.patch("/:id/deactivate", deactivateEmployee);

module.exports = router;
