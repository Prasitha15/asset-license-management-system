
const { db } = require("../config/db");

// Validate date
function isValidDate(value) {
    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(value + "T00:00:00Z");

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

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
        VALUES (?, ?, 'LICENSE', ?, ?, ?)`,
        [
            userId,
            action,
            entityId,
            oldValue ? JSON.stringify(oldValue) : null,
            newValue ? JSON.stringify(newValue) : null
        ]
    );
}


// 1. ADD LICENSE
const addLicense = async (req, res) => {
    const {
        software_name,
        vendor,
        total_seats,
        cost,
        expiry_date
    } = req.body;

    if (
        !software_name ||
        !vendor ||
        total_seats === undefined ||
        cost === undefined ||
        !expiry_date
    ) {
        return res.status(400).json({
            message: "All license fields are required"
        });
    }

    if (
        !Number.isInteger(Number(total_seats)) ||
        Number(total_seats) <= 0
    ) {
        return res.status(400).json({
            message: "Total seats must be a positive integer"
        });
    }

    if (
        !Number.isFinite(Number(cost)) ||
        Number(cost) < 0
    ) {
        return res.status(400).json({
            message: "Cost must be a valid non-negative number"
        });
    }

    if (!isValidDate(expiry_date)) {
        return res.status(400).json({
            message: "Invalid expiry date"
        });
    }

    try {
        const [result] = await db.execute(
            `INSERT INTO licenses
            (software_name, vendor, total_seats, cost, expiry_date)
            VALUES (?, ?, ?, ?, ?)`,
            [
                software_name.trim(),
                vendor.trim(),
                Number(total_seats),
                Number(cost),
                expiry_date
            ]
        );

        return res.status(201).json({
            message: "License added successfully",
            licenseId: result.insertId
        });

    } catch (error) {
        console.error("Add license error:", error);

        return res.status(500).json({
            message: "Failed to add license"
        });
    }
};


// 2. GET ALL LICENSES
const getLicenses = async (req, res) => {
    try {
        const [licenses] = await db.execute(
            `SELECT
                l.*,
                (
                    SELECT COUNT(*)
                    FROM license_assignments la
                    WHERE la.license_id = l.id
                    AND la.released_on IS NULL
                ) AS used_seats,
                GREATEST(
                    l.total_seats - (
                        SELECT COUNT(*)
                        FROM license_assignments la
                        WHERE la.license_id = l.id
                        AND la.released_on IS NULL
                    ),
                    0
                ) AS available_seats,
                CASE
                    WHEN l.expiry_date < CURDATE() THEN 'EXPIRED'
                    ELSE l.status
                END AS current_status
             FROM licenses l
             ORDER BY l.expiry_date ASC`
        );

        return res.status(200).json({
            count: licenses.length,
            licenses
        });

    } catch (error) {
        console.error("Get licenses error:", error);

        return res.status(500).json({
            message: "Failed to retrieve licenses"
        });
    }
};


// 3. GET ONE LICENSE
const getLicenseById = async (req, res) => {
    try {
        const [licenses] = await db.execute(
            `SELECT
                l.*,
                (
                    SELECT COUNT(*)
                    FROM license_assignments la
                    WHERE la.license_id = l.id
                    AND la.released_on IS NULL
                ) AS used_seats
             FROM licenses l
             WHERE l.id = ?`,
            [req.params.id]
        );

        if (licenses.length === 0) {
            return res.status(404).json({
                message: "License not found"
            });
        }

        const license = licenses[0];

        license.available_seats = Math.max(
            0,
            license.total_seats - Number(license.used_seats)
        );

        license.current_status =
            license.expiry_date < new Date().toISOString().slice(0, 10)
                ? "EXPIRED"
                : license.status;

        return res.status(200).json({
            license
        });

    } catch (error) {
        console.error("Get license error:", error);

        return res.status(500).json({
            message: "Failed to retrieve license"
        });
    }
};


// 4. UPDATE LICENSE
const updateLicense = async (req, res) => {
    const allowedFields = [
        "software_name",
        "vendor",
        "total_seats",
        "cost",
        "expiry_date"
    ];

    const updates = {};

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
            updates[field] = req.body[field];
        }
    }

    if (Object.keys(updates).length === 0) {
        return res.status(400).json({
            message: "No valid fields provided"
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [licenses] = await connection.execute(
            "SELECT * FROM licenses WHERE id = ? FOR UPDATE",
            [req.params.id]
        );

        if (licenses.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "License not found"
            });
        }

        const license = licenses[0];

        const [activeRows] = await connection.execute(
            `SELECT COUNT(*) AS used_seats
             FROM license_assignments
             WHERE license_id = ?
             AND released_on IS NULL`,
            [req.params.id]
        );

        const usedSeats = Number(activeRows[0].used_seats);

        const updated = {
            ...license,
            ...updates
        };

        if (
            updated.total_seats !== undefined &&
            (!Number.isInteger(Number(updated.total_seats)) ||
            Number(updated.total_seats) <= 0)
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "Total seats must be a positive integer"
            });
        }

        if (Number(updated.total_seats) < usedSeats) {
            await connection.rollback();

            return res.status(400).json({
                message: `Cannot reduce seats below current usage (${usedSeats})`
            });
        }

        if (
            updated.cost !== undefined &&
            (!Number.isFinite(Number(updated.cost)) ||
            Number(updated.cost) < 0)
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "Invalid license cost"
            });
        }

        if (
            updated.expiry_date &&
            !isValidDate(
                typeof updated.expiry_date === "string"
                    ? updated.expiry_date
                    : updated.expiry_date.toISOString().slice(0, 10)
            )
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "Invalid expiry date"
            });
        }

        const fields = Object.keys(updates);

        const setClause = fields
            .map(field => `${field} = ?`)
            .join(", ");

        const values = fields.map(field => {
            if (field === "total_seats") {
                return Number(updates[field]);
            }

            if (field === "cost") {
                return Number(updates[field]);
            }

            return typeof updates[field] === "string"
                ? updates[field].trim()
                : updates[field];
        });

        await connection.execute(
            `UPDATE licenses SET ${setClause} WHERE id = ?`,
            [...values, req.params.id]
        );

        await writeAudit(
            connection,
            req.user.userId,
            "UPDATE_LICENSE",
            req.params.id,
            license,
            updated
        );

        await connection.commit();

        return res.status(200).json({
            message: "License updated successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Update license error:", error);

        return res.status(500).json({
            message: "Failed to update license"
        });

    } finally {
        connection.release();
    }
};


// 5. RETIRE LICENSE
const retireLicense = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [licenses] = await connection.execute(
            "SELECT * FROM licenses WHERE id = ? FOR UPDATE",
            [req.params.id]
        );

        if (licenses.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "License not found"
            });
        }

        const license = licenses[0];

        if (license.status === "RETIRED") {
            await connection.rollback();

            return res.status(400).json({
                message: "License is already retired"
            });
        }

        // Release all active seats when retiring a license
        await connection.execute(
            `UPDATE license_assignments
             SET released_on = CURRENT_TIMESTAMP
             WHERE license_id = ?
             AND released_on IS NULL`,
            [req.params.id]
        );

        await connection.execute(
            `UPDATE licenses
             SET status = 'RETIRED'
             WHERE id = ?`,
            [req.params.id]
        );

        await writeAudit(
            connection,
            req.user.userId,
            "RETIRE_LICENSE",
            req.params.id,
            license,
            { status: "RETIRED" }
        );

        await connection.commit();

        return res.status(200).json({
            message: "License retired and active seats released"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Retire license error:", error);

        return res.status(500).json({
            message: "Failed to retire license"
        });

    } finally {
        connection.release();
    }
};


// 6. ASSIGN LICENSE SEAT
const assignLicense = async (req, res) => {
    const { employee_id } = req.body;
    const licenseId = req.params.id;

    if (
        !Number.isInteger(Number(employee_id)) ||
        Number(employee_id) <= 0
    ) {
        return res.status(400).json({
            message: "Valid employee ID is required"
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Lock license row so concurrent assignments cannot
        // exceed the seat limit.
        const [licenses] = await connection.execute(
            `SELECT *
             FROM licenses
             WHERE id = ?
             FOR UPDATE`,
            [licenseId]
        );

        if (licenses.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "License not found"
            });
        }

        const license = licenses[0];

        if (license.status !== "ACTIVE") {
            await connection.rollback();

            return res.status(400).json({
                message: "This license is retired"
            });
        }

        if (
            license.expiry_date <
            new Date().toISOString().slice(0, 10)
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "This license has expired"
            });
        }

        // Check employee
        const [employees] = await connection.execute(
            `SELECT id, role, is_active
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

        // Count active seats
        const [seatRows] = await connection.execute(
            `SELECT COUNT(*) AS used_seats
             FROM license_assignments
             WHERE license_id = ?
             AND released_on IS NULL`,
            [licenseId]
        );

        const usedSeats = Number(seatRows[0].used_seats);

        if (usedSeats >= license.total_seats) {
            await connection.rollback();

            return res.status(400).json({
                message: "No available license seats"
            });
        }

        // Check duplicate active assignment
        const [existing] = await connection.execute(
            `SELECT id
             FROM license_assignments
             WHERE license_id = ?
             AND user_id = ?
             AND released_on IS NULL`,
            [licenseId, employee_id]
        );

        if (existing.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                message: "Employee already has this license"
            });
        }

        await connection.execute(
            `INSERT INTO license_assignments
            (license_id, user_id, assigned_by)
            VALUES (?, ?, ?)`,
            [
                licenseId,
                employee_id,
                req.user.userId
            ]
        );

        await writeAudit(
            connection,
            req.user.userId,
            "ASSIGN_LICENSE",
            licenseId,
            { used_seats: usedSeats },
            { used_seats: usedSeats + 1, employee_id }
        );

        await connection.commit();

        return res.status(200).json({
            message: "License assigned successfully",
            used_seats: usedSeats + 1,
            available_seats: license.total_seats - usedSeats - 1
        });

    } catch (error) {
        await connection.rollback();

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Employee already has this license"
            });
        }

        console.error("Assign license error:", error);

        return res.status(500).json({
            message: "Failed to assign license"
        });

    } finally {
        connection.release();
    }
};


// 7. RELEASE LICENSE SEAT
const releaseLicense = async (req, res) => {
    const { employee_id } = req.body;
    const licenseId = req.params.id;

    if (
        !Number.isInteger(Number(employee_id)) ||
        Number(employee_id) <= 0
    ) {
        return res.status(400).json({
            message: "Valid employee ID is required"
        });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [licenses] = await connection.execute(
            "SELECT id FROM licenses WHERE id = ? FOR UPDATE",
            [licenseId]
        );

        if (licenses.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "License not found"
            });
        }

        const [assignments] = await connection.execute(
            `SELECT *
             FROM license_assignments
             WHERE license_id = ?
             AND user_id = ?
             AND released_on IS NULL
             FOR UPDATE`,
            [licenseId, employee_id]
        );

        if (assignments.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Active license assignment not found"
            });
        }

        await connection.execute(
            `UPDATE license_assignments
             SET released_on = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [assignments[0].id]
        );

        await writeAudit(
            connection,
            req.user.userId,
            "RELEASE_LICENSE",
            licenseId,
            {
                employee_id,
                assignment_id: assignments[0].id
            },
            { released: true }
        );

        await connection.commit();

        return res.status(200).json({
            message: "License seat released successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Release license error:", error);

        return res.status(500).json({
            message: "Failed to release license"
        });

    } finally {
        connection.release();
    }
};


// 8. EMPLOYEE'S OWN LICENSES
const getMyLicenses = async (req, res) => {
    try {
        const [licenses] = await db.execute(
            `SELECT
                l.id,
                l.software_name,
                l.vendor,
                l.expiry_date,
                l.status,
                la.assigned_on,
                CASE
                    WHEN l.expiry_date < CURDATE() THEN 'EXPIRED'
                    ELSE l.status
                END AS current_status
             FROM license_assignments la
             JOIN licenses l
                ON la.license_id = l.id
             WHERE la.user_id = ?
             AND la.released_on IS NULL
             ORDER BY l.expiry_date ASC`,
            [req.user.userId]
        );

        return res.status(200).json({
            count: licenses.length,
            licenses
        });

    } catch (error) {
        console.error("My licenses error:", error);

        return res.status(500).json({
            message: "Failed to retrieve your licenses"
        });
    }
};


module.exports = {
    addLicense,
    getLicenses,
    getLicenseById,
    updateLicense,
    retireLicense,
    assignLicense,
    releaseLicense,
    getMyLicenses
};
