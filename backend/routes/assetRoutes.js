
const express = require("express");

const router = express.Router();

const {
    verifyToken,
    allowRoles
} = require("../middleware/authMiddleware");


const {
    addAsset,
    getAssets,
    getAssetById,
    updateAsset,
    retireAsset,
    assignAsset,
    returnAsset,
    getAssetHistory
} = require("../controllers/assetController");

// All asset routes require login
router.use(verifyToken);

// Admin and Employee can view their permitted assets
router.get("/", getAssets);
router.get("/:id", getAssetById);

// Only Admin can manage assets
router.post(
    "/",
    allowRoles("ADMIN"),
    addAsset
);

router.put(
    "/:id",
    allowRoles("ADMIN"),
    updateAsset
);

router.patch(
    "/:id/retire",
    allowRoles("ADMIN"),
    retireAsset
);

// Only Admin can assign or return assets
router.post(
    "/:id/assign",
    allowRoles("ADMIN"),
    assignAsset
);

router.post(
    "/:id/return",
    allowRoles("ADMIN"),
    returnAsset
);

// Only Admin can view complete assignment history
router.get(
    "/:id/history",
    allowRoles("ADMIN"),
    getAssetHistory
);

module.exports = router;
