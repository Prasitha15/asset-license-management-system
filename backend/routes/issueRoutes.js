
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

const {
    reportIssue,
    getMyIssues,
    getAllIssues,
    updateIssueStatus
} = require("../controllers/issueController");

router.use(verifyToken);

router.post("/", allowRoles("EMPLOYEE"), reportIssue);
router.get("/my", allowRoles("EMPLOYEE"), getMyIssues);

router.get("/", allowRoles("ADMIN"), getAllIssues);
router.patch("/:id/status", allowRoles("ADMIN"), updateIssueStatus);

module.exports = router;
