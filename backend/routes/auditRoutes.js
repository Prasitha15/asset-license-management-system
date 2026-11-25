
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

const {
    getAuditLogs
} = require("../controllers/auditController");


router.use(verifyToken);

router.get(
    "/",
    allowRoles("ADMIN"),
    getAuditLogs
);


module.exports = router;
