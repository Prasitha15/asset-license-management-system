
const express = require("express");
const router = express.Router();

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");

const {
    addLicense,
    getLicenses,
    getLicenseById,
    updateLicense,
    retireLicense,
    assignLicense,
    releaseLicense,
    getMyLicenses
} = require("../controllers/licenseController");

router.use(verifyToken);

// Employee's own licenses
router.get("/my", allowRoles("EMPLOYEE"), getMyLicenses);

// Admin license management
router.get("/", allowRoles("ADMIN"), getLicenses);

router.post("/", allowRoles("ADMIN"), addLicense);

router.get("/:id", allowRoles("ADMIN"), getLicenseById);

router.put("/:id", allowRoles("ADMIN"), updateLicense);

router.patch("/:id/retire", allowRoles("ADMIN"), retireLicense);

router.post("/:id/assign", allowRoles("ADMIN"), assignLicense);

router.post("/:id/release", allowRoles("ADMIN"), releaseLicense);

module.exports = router;
