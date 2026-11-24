
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

const {
    getAlerts
} = require("../controllers/alertController");


router.use(verifyToken);

// Only Admin can view organization-wide alerts
router.get(
    "/",
    allowRoles("ADMIN"),
    getAlerts
);


module.exports = router;
