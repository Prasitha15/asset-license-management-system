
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

router.use(verifyToken);

router.get("/", getAssets);
router.get("/:id", getAssetById);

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

router.get(
    "/:id/history",
    allowRoles("ADMIN"),
    getAssetHistory
);

module.exports = router;
