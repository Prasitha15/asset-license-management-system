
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

router.use(verifyToken);

router.use(allowRoles("ADMIN"));

router.post("/", createEmployee);

router.get("/", getEmployees);

router.get("/recovery/pending", getPendingRecovery);

router.patch(
    "/recovery/:recoveryId/complete",
    completeRecovery
);

router.get("/:id", getEmployeeById);

router.put("/:id", updateEmployee);

router.patch("/:id/deactivate", deactivateEmployee);

module.exports = router;
