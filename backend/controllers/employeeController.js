
const bcrypt = require("bcrypt");
const { db } = require("../config/db");

// Audit helper
async function writeAudit(
    connection,
    userId,
    action,
    entityId,
    oldValue,
    newValue
) {
    await connection.execute(
        `INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, old_value, new_value)
        VALUES (?, ?, 'EMPLOYEE', ?, ?, ?)`,
        [
            userId,
            action,
            entityId,
            oldValue ? JSON.stringify(oldValue) : null,
            newValue ? JSON.stringify(newValue) : null
        ]
    );
}


// 1. CREATE EMPLOYEE
const createEmployee = async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            message: "Name, email and password are required"
        });
    }

    if (name.trim().length < 2) {
        return res.status(400).json({
            message: "Employee name is too short"
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
            message: "Invalid email address"
        });
    }

    if (password.length < 12) {
        return res.status(400).json({
            message: "Password must contain at least 12 characters"
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 12);

        const [result] = await db.execute(
            `INSERT INTO users
            (name, email, password_hash, role)
            VALUES (?, ?, ?, 'EMPLOYEE')`,
            [
                name.trim(),
                normalizedEmail,
                hashedPassword
            ]
        );

        return res.status(201).json({
            message: "Employee created successfully",
            employeeId: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email address already exists"
            });
        }

        console.error("Create employee error:", error);

        return res.status(500).json({
            message: "Failed to create employee"
        });
    }
};


// 2. GET ALL EMPLOYEES
const getEmployees = async (req, res) => {
    try {
        const [employees] = await db.execute(
            `SELECT
                u.id,
                u.name,
                u.email,
                u.role,
                u.is_active,
                u.created_at,
                (
                    SELECT COUNT(*)
                    FROM asset_assignments aa
                    WHERE aa.user_id = u.id
                    AND aa.returned_on IS NULL
                ) AS assigned_assets,
                (
                    SELECT COUNT(*)
                    FROM license_assignments la
                    WHERE la.user_id = u.id
                    AND la.released_on IS NULL
                ) AS assigned_licenses
             FROM users u
             WHERE u.role = 'EMPLOYEE'
             ORDER BY u.created_at DESC`
        );

        return res.status(200).json({
            count: employees.length,
            employees
        });

    } catch (error) {
        console.error("Get employees error:", error);

        return res.status(500).json({
            message: "Failed to retrieve employees"
        });
    }
};


// 3. GET ONE EMPLOYEE
const getEmployeeById = async (req, res) => {
    try {
        const [employees] = await db.execute(
            `SELECT
                id,
                name,
                email,
                role,
                is_active,
                created_at
             FROM users
             WHERE id = ?
             AND role = 'EMPLOYEE'`,
            [req.params.id]
        );

        if (employees.length === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        return res.status(200).json({
            employee: employees[0]
        });

    } catch (error) {
        console.error("Get employee error:", error);

        return res.status(500).json({
            message: "Failed to retrieve employee"
        });
    }
};


// 4. UPDATE EMPLOYEE DETAILS
const updateEmployee = async (req, res) => {
    const { name, email } = req.body;

    if (!name && !email) {
        return res.status(400).json({
            message: "Provide name or email to update"
        });
    }

    if (name !== undefined &&
        (typeof name !== "string" || name.trim().length < 2)) {
        return res.status(400).json({
            message: "Invalid employee name"
        });
    }

    if (email !== undefined &&
        (typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) {
        return res.status(400).json({
            message: "Invalid email address"
        });
    }

    try {
        const [employees] = await db.execute(
            `SELECT id FROM users
             WHERE id = ?
             AND role = 'EMPLOYEE'`,
            [req.params.id]
        );

        if (employees.length === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        const fields = [];
        const values = [];

        if (name !== undefined) {
            fields.push("name = ?");
            values.push(name.trim());
        }

        if (email !== undefined) {
            fields.push("email = ?");
            values.push(email.trim().toLowerCase());
        }

        await db.execute(
            `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
            [...values, req.params.id]
        );

        return res.status(200).json({
            message: "Employee updated successfully"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email address already exists"
            });
        }

        console.error("Update employee error:", error);

        return res.status(500).json({
            message: "Failed to update employee"
        });
    }
};


// 5. DEACTIVATE EMPLOYEE / EMPLOYEE EXIT
const deactivateEmployee = async (req, res) => {
    const employeeId = Number(req.params.id);

    if (
        !Number.isInteger(employeeId) ||
        employeeId <= 0
    ) {
        return res.status(400).json({
            message: "Invalid employee ID"
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Lock employee record
        const [employees] = await connection.execute(
            `SELECT *
             FROM users
             WHERE id = ?
             AND role = 'EMPLOYEE'
             FOR UPDATE`,
            [employeeId]
        );

        if (employees.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Employee not found"
            });
        }

        const employee = employees[0];

        if (!employee.is_active) {
            await connection.rollback();

            return res.status(400).json({
                message: "Employee is already inactive"
            });
        }

        // 1. Deactivate employee
        await connection.execute(
            "UPDATE users SET is_active = FALSE WHERE id = ?",
            [employeeId]
        );

        // 2. Release all active software licenses
        const [licenseResult] = await connection.execute(
            `UPDATE license_assignments
             SET released_on = CURRENT_TIMESTAMP
             WHERE user_id = ?
             AND released_on IS NULL`,
            [employeeId]
        );

        // 3. Find currently assigned hardware
        const [assignedAssets] = await connection.execute(
            `SELECT
                aa.id AS assignment_id,
                aa.asset_id,
                a.asset_tag
             FROM asset_assignments aa
             JOIN assets a ON aa.asset_id = a.id
             WHERE aa.user_id = ?
             AND aa.returned_on IS NULL
             FOR UPDATE`,
            [employeeId]
        );

        // 4. Create recovery records
        for (const asset of assignedAssets) {
            await connection.execute(
                `INSERT INTO employee_recovery
                (employee_id, asset_id, status)
                VALUES (?, ?, 'PENDING')`,
                [
                    employeeId,
                    asset.asset_id
                ]
            );
        }

        // 5. Record audit event
        await writeAudit(
            connection,
            req.user.userId,
            "DEACTIVATE_EMPLOYEE",
            employeeId,
            { is_active: true },
            {
                is_active: false,
                released_licenses: licenseResult.affectedRows,
                pending_recovery_assets: assignedAssets.length
            }
        );

        await connection.commit();

        return res.status(200).json({
            message: "Employee deactivated successfully",
            released_licenses: licenseResult.affectedRows,
            pending_recovery_assets: assignedAssets.length
        });

    } catch (error) {
        await connection.rollback();

        console.error("Deactivate employee error:", error);

        return res.status(500).json({
            message: "Failed to deactivate employee"
        });

    } finally {
        connection.release();
    }
};


// 6. GET PENDING HARDWARE RECOVERY
const getPendingRecovery = async (req, res) => {
    try {
        const [records] = await db.execute(
            `SELECT
                er.id AS recovery_id,
                er.status AS recovery_status,
                er.created_at,
                u.id AS employee_id,
                u.name AS employee_name,
                u.email,
                a.id AS asset_id,
                a.asset_tag,
                a.type,
                a.brand,
                a.model,
                a.status AS asset_status
             FROM employee_recovery er
             JOIN users u ON er.employee_id = u.id
             JOIN assets a ON er.asset_id = a.id
             WHERE er.status = 'PENDING'
             ORDER BY er.created_at ASC`
        );

        return res.status(200).json({
            count: records.length,
            recoveries: records
        });

    } catch (error) {
        console.error("Pending recovery error:", error);

        return res.status(500).json({
            message: "Failed to retrieve pending recoveries"
        });
    }
};


// 7. COMPLETE HARDWARE RECOVERY
const completeRecovery = async (req, res) => {
    const recoveryId = Number(req.params.recoveryId);

    if (!Number.isInteger(recoveryId) || recoveryId <= 0) {
        return res.status(400).json({
            message: "Invalid recovery ID"
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Lock recovery record
        const [recoveries] = await connection.execute(
            `SELECT *
             FROM employee_recovery
             WHERE id = ?
             FOR UPDATE`,
            [recoveryId]
        );

        if (recoveries.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Recovery record not found"
            });
        }

        const recovery = recoveries[0];

        if (recovery.status === "RECOVERED") {
            await connection.rollback();

            return res.status(400).json({
                message: "Asset is already recovered"
            });
        }

        // Lock asset record
        const [assets] = await connection.execute(
            `SELECT *
             FROM assets
             WHERE id = ?
             FOR UPDATE`,
            [recovery.asset_id]
        );

        if (assets.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Asset not found"
            });
        }

        // Find the active assignment
        const [assignments] = await connection.execute(
            `SELECT *
             FROM asset_assignments
             WHERE asset_id = ?
             AND user_id = ?
             AND returned_on IS NULL
             FOR UPDATE`,
            [
                recovery.asset_id,
                recovery.employee_id
            ]
        );

        if (assignments.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                message: "Active assignment not found for this recovery"
            });
        }

        // Close the assignment
        await connection.execute(
            `UPDATE asset_assignments
             SET returned_on = CURRENT_TIMESTAMP,
                 returned_by = ?
             WHERE id = ?`,
            [
                req.user.userId,
                assignments[0].id
            ]
        );

        // Make hardware available again
        await connection.execute(
            `UPDATE assets
             SET status = 'AVAILABLE'
             WHERE id = ?`,
            [recovery.asset_id]
        );

        // Mark recovery complete
        await connection.execute(
            `UPDATE employee_recovery
             SET status = 'RECOVERED',
                 recovered_at = CURRENT_TIMESTAMP,
                 recovered_by = ?
             WHERE id = ?`,
            [
                req.user.userId,
                recoveryId
            ]
        );

        await writeAudit(
            connection,
            req.user.userId,
            "RECOVER_EMPLOYEE_ASSET",
            recovery.employee_id,
            { asset_id: recovery.asset_id, status: "ASSIGNED" },
            { asset_id: recovery.asset_id, status: "AVAILABLE" }
        );

        await connection.commit();

        return res.status(200).json({
            message: "Hardware recovered successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Complete recovery error:", error);

        return res.status(500).json({
            message: "Failed to complete hardware recovery"
        });

    } finally {
        connection.release();
    }
};


module.exports = {
    createEmployee,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deactivateEmployee,
    getPendingRecovery,
    completeRecovery
};
