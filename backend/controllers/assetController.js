
const { db } = require("../config/db");

// Helper: validate date format and actual calendar date
function isValidDate(value) {
    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(value + "T00:00:00Z");

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

// Helper: validate asset details
function validateAsset(data, isUpdate = false) {
    const requiredFields = [
        "asset_tag",
        "type",
        "brand",
        "model",
        "purchase_date",
        "cost"
    ];

    if (!isUpdate) {
        for (const field of requiredFields) {
            if (data[field] === undefined ||
                data[field] === null ||
                data[field] === "") {
                return `${field} is required`;
            }
        }
    }

    if (data.purchase_date !== undefined &&
        !isValidDate(data.purchase_date)) {
        return "Invalid purchase date";
    }

    if (data.warranty_expiry !== undefined &&
        data.warranty_expiry !== null &&
        data.warranty_expiry !== "" &&
        !isValidDate(data.warranty_expiry)) {
        return "Invalid warranty expiry date";
    }

    if (data.purchase_date &&
        data.warranty_expiry &&
        data.warranty_expiry < data.purchase_date) {
        return "Warranty expiry cannot be before purchase date";
    }

    if (data.purchase_date &&
        data.purchase_date > new Date().toISOString().slice(0, 10)) {
        return "Purchase date cannot be in the future";
    }

    if (data.cost !== undefined &&
        (!Number.isFinite(Number(data.cost)) ||
        Number(data.cost) < 0)) {
        return "Cost cannot be negative or invalid";
    }

    return null;
}


// Helper: write audit log inside a transaction
async function writeAudit(
    connection,
    userId,
    action,
    entityType,
    entityId,
    oldValue,
    newValue
) {
    await connection.execute(
        `INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, old_value, new_value)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
            userId,
            action,
            entityType,
            entityId,
            oldValue ? JSON.stringify(oldValue) : null,
            newValue ? JSON.stringify(newValue) : null
        ]
    );
}


// 1. ADD ASSET
const addAsset = async (req, res) => {
    const {
        asset_tag,
        type,
        brand,
        model,
        serial_number,
        purchase_date,
        cost,
        warranty_expiry
    } = req.body;

    const validationError = validateAsset(req.body);

    if (validationError) {
        return res.status(400).json({
            message: validationError
        });
    }

    try {
        const [result] = await db.execute(
            `INSERT INTO assets
            (asset_tag, type, brand, model, serial_number,
             purchase_date, cost, warranty_expiry)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                asset_tag.trim(),
                type.trim(),
                brand.trim(),
                model.trim(),
                serial_number ? serial_number.trim() : null,
                purchase_date,
                Number(cost),
                warranty_expiry || null
            ]
        );

        return res.status(201).json({
            message: "Asset added successfully",
            assetId: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Asset tag or serial number already exists"
            });
        }

        console.error("Add asset error:", error);

        return res.status(500).json({
            message: "Failed to add asset"
        });
    }
};


// 2. GET ALL ASSETS
const getAssets = async (req, res) => {
    try {
        let query;
        let params = [];

        // Admin can view all assets
        if (req.user.role === "ADMIN") {
            query = `
                SELECT
                    a.*,
                    u.name AS current_holder
                FROM assets a
                LEFT JOIN asset_assignments aa
                    ON a.id = aa.asset_id
                    AND aa.returned_on IS NULL
                LEFT JOIN users u
                    ON aa.user_id = u.id
                WHERE 1 = 1
            `;
        } else {
            // Employee can view only their own assigned assets
            query = `
                SELECT
                    a.*,
                    u.name AS current_holder
                FROM assets a
                INNER JOIN asset_assignments aa
                    ON a.id = aa.asset_id
                LEFT JOIN users u
                    ON aa.user_id = u.id
                WHERE aa.user_id = ?
                AND aa.returned_on IS NULL
            `;

            params.push(req.user.userId);
        }

        // Search
        const { search, status, type } = req.query;

        if (req.user.role === "ADMIN" && search) {
            query += `
                AND (
                    a.asset_tag LIKE ?
                    OR a.brand LIKE ?
                    OR a.model LIKE ?
                    OR a.serial_number LIKE ?
                )
            `;

            const keyword = `%${search}%`;

            params.push(
                keyword,
                keyword,
                keyword,
                keyword
            );
        }

        // Filter by status
        if (req.user.role === "ADMIN" && status) {
            const allowedStatuses = [
                "AVAILABLE",
                "ASSIGNED",
                "IN_REPAIR",
                "RETIRED",
                "LOST"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid asset status"
                });
            }

            query += " AND a.status = ?";
            params.push(status);
        }

        // Filter by type
        if (req.user.role === "ADMIN" && type) {
            query += " AND a.type = ?";
            params.push(type);
        }

        query += " ORDER BY a.created_at DESC";

        const [assets] = await db.execute(query, params);

        return res.status(200).json({
            count: assets.length,
            assets
        });

    } catch (error) {
        console.error("Get assets error:", error);

        return res.status(500).json({
            message: "Failed to retrieve assets"
        });
    }
};


// 3. GET ONE ASSET
const getAssetById = async (req, res) => {
    const assetId = req.params.id;

    try {
        const [assets] = await db.execute(
            `SELECT
                a.*,
                u.name AS current_holder
             FROM assets a
             LEFT JOIN asset_assignments aa
                ON a.id = aa.asset_id
                AND aa.returned_on IS NULL
             LEFT JOIN users u
                ON aa.user_id = u.id
             WHERE a.id = ?`,
            [assetId]
        );

        if (assets.length === 0) {
            return res.status(404).json({
                message: "Asset not found"
            });
        }

        const asset = assets[0];

        // Employees may view only assets currently assigned to them
        if (
            req.user.role === "EMPLOYEE" &&
            asset.status !== "ASSIGNED"
        ) {
            return res.status(403).json({
                message: "You do not have access to this asset"
            });
        }

        if (
            req.user.role === "EMPLOYEE" &&
            asset.current_holder !== null
        ) {
            const [assignment] = await db.execute(
                `SELECT id FROM asset_assignments
                 WHERE asset_id = ?
                 AND user_id = ?
                 AND returned_on IS NULL`,
                [assetId, req.user.userId]
            );

            if (assignment.length === 0) {
                return res.status(403).json({
                    message: "You do not have access to this asset"
                });
            }
        }

        // Admin can view assignment history
        if (req.user.role === "ADMIN") {
            const [history] = await db.execute(
                `SELECT
                    aa.id,
                    aa.assigned_on,
                    aa.returned_on,
                    assignedUser.name AS employee_name,
                    assignedAdmin.name AS assigned_by_name,
                    returnedAdmin.name AS returned_by_name
                 FROM asset_assignments aa
                 JOIN users assignedUser
                    ON aa.user_id = assignedUser.id
                 JOIN users assignedAdmin
                    ON aa.assigned_by = assignedAdmin.id
                 LEFT JOIN users returnedAdmin
                    ON aa.returned_by = returnedAdmin.id
                 WHERE aa.asset_id = ?
                 ORDER BY aa.assigned_on DESC`,
                [assetId]
            );

            asset.history = history;
        }

        return res.status(200).json({ asset });

    } catch (error) {
        console.error("Get asset error:", error);

        return res.status(500).json({
            message: "Failed to retrieve asset"
        });
    }
};


// 4. UPDATE ASSET
const updateAsset = async (req, res) => {
    const assetId = req.params.id;

    const allowedFields = [
        "asset_tag",
        "type",
        "brand",
        "model",
        "serial_number",
        "purchase_date",
        "cost",
        "warranty_expiry"
    ];

    const updates = {};

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
            updates[field] = req.body[field];
        }
    }

    if (Object.keys(updates).length === 0) {
        return res.status(400).json({
            message: "No valid fields provided for update"
        });
    }

    try {
        const [currentAssets] = await db.execute(
            "SELECT * FROM assets WHERE id = ?",
            [assetId]
        );

        if (currentAssets.length === 0) {
            return res.status(404).json({
                message: "Asset not found"
            });
        }

        const current = currentAssets[0];
        const updated = { ...current, ...updates };

        const validationError = validateAsset(updated, true);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        if (updated.serial_number === "") {
            updated.serial_number = null;
        }

        const fields = Object.keys(updates);

        const setClause = fields
            .map(field => `${field} = ?`)
            .join(", ");

        const values = fields.map(field => {
            if (field === "cost") {
                return Number(updates[field]);
            }

            if (
                field === "serial_number" ||
                field === "warranty_expiry"
            ) {
                return updates[field] || null;
            }

            return typeof updates[field] === "string"
                ? updates[field].trim()
                : updates[field];
        });

        await db.execute(
            `UPDATE assets SET ${setClause} WHERE id = ?`,
            [...values, assetId]
        );

        return res.status(200).json({
            message: "Asset updated successfully"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Asset tag or serial number already exists"
            });
        }

        console.error("Update asset error:", error);

        return res.status(500).json({
            message: "Failed to update asset"
        });
    }
};


// 5. RETIRE ASSET
const retireAsset = async (req, res) => {
    const assetId = req.params.id;

    try {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();

            const [assets] = await connection.execute(
                "SELECT * FROM assets WHERE id = ? FOR UPDATE",
                [assetId]
            );

            if (assets.length === 0) {
                await connection.rollback();

                return res.status(404).json({
                    message: "Asset not found"
                });
            }

            const asset = assets[0];

            if (asset.status === "ASSIGNED") {
                await connection.rollback();

                return res.status(400).json({
                    message: "Return the asset before retiring it"
                });
            }

            if (asset.status === "RETIRED") {
                await connection.rollback();

                return res.status(400).json({
                    message: "Asset is already retired"
                });
            }

            await connection.execute(
                "UPDATE assets SET status = 'RETIRED' WHERE id = ?",
                [assetId]
            );

            await writeAudit(
                connection,
                req.user.userId,
                "RETIRE_ASSET",
                "ASSET",
                assetId,
                asset,
                { status: "RETIRED" }
            );

            await connection.commit();

            return res.status(200).json({
                message: "Asset retired successfully"
            });

        } catch (error) {
            await connection.rollback();
            throw error;

        } finally {
            connection.release();
        }

    } catch (error) {
        console.error("Retire asset error:", error);

        return res.status(500).json({
            message: "Failed to retire asset"
        });
    }
};


// 6. ASSIGN ASSET
const assignAsset = async (req, res) => {
    const { employee_id } = req.body;
    const assetId = req.params.id;

    if (!employee_id || !Number.isInteger(Number(employee_id)) ||
        Number(employee_id) <= 0) {
        return res.status(400).json({
            message: "Valid employee ID is required"
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Lock asset row to prevent simultaneous assignment
        const [assets] = await connection.execute(
            "SELECT * FROM assets WHERE id = ? FOR UPDATE",
            [assetId]
        );

        if (assets.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Asset not found"
            });
        }

        const asset = assets[0];

        // Only AVAILABLE assets can be assigned
        if (asset.status !== "AVAILABLE") {
            await connection.rollback();

            return res.status(400).json({
                message: "Only available assets can be assigned"
            });
        }

        // Check employee
        const [employees] = await connection.execute(
            `SELECT id, name, role, is_active
             FROM users
             WHERE id = ?
             FOR UPDATE`,
            [employee_id]
        );

        if (
            employees.length === 0 ||
            employees[0].role !== "EMPLOYEE" ||
            !employees[0].is_active
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "Employee does not exist or is inactive"
            });
        }

        // Create assignment record
        await connection.execute(
            `INSERT INTO asset_assignments
            (asset_id, user_id, assigned_by)
            VALUES (?, ?, ?)`,
            [
                assetId,
                employee_id,
                req.user.userId
            ]
        );

        // Update asset status
        await connection.execute(
            "UPDATE assets SET status = 'ASSIGNED' WHERE id = ?",
            [assetId]
        );

        await writeAudit(
            connection,
            req.user.userId,
            "ASSIGN_ASSET",
            "ASSET",
            assetId,
            { status: asset.status },
            {
                status: "ASSIGNED",
                employee_id
            }
        );

        await connection.commit();

        return res.status(200).json({
            message: "Asset assigned successfully"
        });

    } catch (error) {
        await connection.rollback();

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This asset already has an active assignment"
            });
        }

        console.error("Assign asset error:", error);

        return res.status(500).json({
            message: "Failed to assign asset"
        });

    } finally {
        connection.release();
    }
};


// 7. RETURN ASSET
const returnAsset = async (req, res) => {
    const assetId = req.params.id;

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Lock asset
        const [assets] = await connection.execute(
            "SELECT * FROM assets WHERE id = ? FOR UPDATE",
            [assetId]
        );

        if (assets.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Asset not found"
            });
        }

        const asset = assets[0];

        if (asset.status !== "ASSIGNED") {
            await connection.rollback();

            return res.status(400).json({
                message: "This asset is not currently assigned"
            });
        }

        // Find current assignment
        const [assignments] = await connection.execute(
            `SELECT * FROM asset_assignments
             WHERE asset_id = ?
             AND returned_on IS NULL
             FOR UPDATE`,
            [assetId]
        );

        if (assignments.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                message: "Active assignment record not found"
            });
        }

        const assignment = assignments[0];

        // Close assignment record
        await connection.execute(
            `UPDATE asset_assignments
             SET returned_on = CURRENT_TIMESTAMP,
                 returned_by = ?
             WHERE id = ?`,
            [req.user.userId, assignment.id]
        );

        // Mark asset available
        await connection.execute(
            "UPDATE assets SET status = 'AVAILABLE' WHERE id = ?",
            [assetId]
        );

        await writeAudit(
            connection,
            req.user.userId,
            "RETURN_ASSET",
            "ASSET",
            assetId,
            {
                status: "ASSIGNED",
                employee_id: assignment.user_id
            },
            {
                status: "AVAILABLE"
            }
        );

        await connection.commit();

        return res.status(200).json({
            message: "Asset returned successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Return asset error:", error);

        return res.status(500).json({
            message: "Failed to return asset"
        });

    } finally {
        connection.release();
    }
};


// 8. GET ASSET ASSIGNMENT HISTORY
const getAssetHistory = async (req, res) => {
    const assetId = req.params.id;

    try {
        const [assets] = await db.execute(
            "SELECT id FROM assets WHERE id = ?",
            [assetId]
        );

        if (assets.length === 0) {
            return res.status(404).json({
                message: "Asset not found"
            });
        }

        const [history] = await db.execute(
            `SELECT
                aa.id,
                aa.assigned_on,
                aa.returned_on,
                employee.name AS employee_name,
                assignedAdmin.name AS assigned_by_name,
                returnedAdmin.name AS returned_by_name
             FROM asset_assignments aa
             JOIN users employee
                ON aa.user_id = employee.id
             JOIN users assignedAdmin
                ON aa.assigned_by = assignedAdmin.id
             LEFT JOIN users returnedAdmin
                ON aa.returned_by = returnedAdmin.id
             WHERE aa.asset_id = ?
             ORDER BY aa.assigned_on DESC`,
            [assetId]
        );

        return res.status(200).json({
            history
        });

    } catch (error) {
        console.error("Asset history error:", error);

        return res.status(500).json({
            message: "Failed to retrieve asset history"
        });
    }
};


module.exports = {
    addAsset,
    getAssets,
    getAssetById,
    updateAsset,
    retireAsset,
    assignAsset,
    returnAsset,
    getAssetHistory
};
