
const { db } = require("../config/db");

// ======================================
// ADMIN DASHBOARD
// ======================================

const getAdminDashboard = async (req, res) => {
    try {

        // 1. Asset statistics
        const [assetStats] = await db.query(`
            SELECT
                COUNT(*) AS total_assets,

                SUM(CASE
                    WHEN status = 'Available' THEN 1
                    ELSE 0
                END) AS available_assets,

                SUM(CASE
                    WHEN status = 'Assigned' THEN 1
                    ELSE 0
                END) AS assigned_assets,

                SUM(CASE
                    WHEN status = 'In Repair' THEN 1
                    ELSE 0
                END) AS repair_assets,

                SUM(CASE
                    WHEN status = 'Lost' THEN 1
                    ELSE 0
                END) AS lost_assets,

                SUM(CASE
                    WHEN status = 'Retired' THEN 1
                    ELSE 0
                END) AS retired_assets

            FROM assets
        `);


        // 2. License seat statistics
        // Only active, non-expired licenses are counted.

        const [licenseStats] = await db.query(`
            SELECT
                COALESCE(SUM(total_seats), 0) AS total_seats,

                COALESCE(SUM(
                    (
                        SELECT COUNT(*)
                        FROM license_assignments la
                        WHERE la.license_id = l.id
                        AND la.released_on IS NULL
                    )
                ), 0) AS used_seats

            FROM licenses l

            WHERE l.status = 'ACTIVE'
            AND l.expiry_date >= CURDATE()
        `);

        const totalSeats = Number(licenseStats[0].total_seats);
        const usedSeats = Number(licenseStats[0].used_seats);

        const availableSeats = totalSeats - usedSeats;


        // 3. Upcoming hardware warranty expiries
        const [warrantyAlerts] = await db.query(`
            SELECT
                id,
                asset_tag,
                type,
                brand,
                model,
                warranty_expiry,

                DATEDIFF(warranty_expiry, CURDATE())
                AS days_remaining

            FROM assets

            WHERE warranty_expiry BETWEEN CURDATE()
            AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)

            AND status != 'Retired'

            ORDER BY warranty_expiry ASC
        `);


        // 4. Upcoming license expiries
        const [licenseAlerts] = await db.query(`
            SELECT
                id,
                software_name,
                vendor,
                total_seats,
                expiry_date,

                DATEDIFF(expiry_date, CURDATE())
                AS days_remaining

            FROM licenses

            WHERE status = 'ACTIVE'

            AND expiry_date BETWEEN CURDATE()
            AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)

            ORDER BY expiry_date ASC
        `);


        // 5. Already expired licenses
        const [expiredLicenses] = await db.query(`
            SELECT
                id,
                software_name,
                vendor,
                expiry_date,

                DATEDIFF(CURDATE(), expiry_date)
                AS days_expired

            FROM licenses

            WHERE status = 'ACTIVE'
            AND expiry_date < CURDATE()

            ORDER BY expiry_date ASC
        `);


        return res.status(200).json({
            message: "Admin dashboard fetched successfully",

            assets: assetStats[0],

            licenses: {
                total_seats: totalSeats,
                used_seats: usedSeats,
                available_seats: availableSeats
            },

            upcoming_warranties: warrantyAlerts,

            upcoming_license_expiries: licenseAlerts,

            expired_licenses: expiredLicenses
        });

    } catch (error) {

        console.error("Admin dashboard error:", error);

        return res.status(500).json({
            message: "Failed to load admin dashboard"
        });
    }
};


// ======================================
// EMPLOYEE DASHBOARD
// ======================================

const getEmployeeDashboard = async (req, res) => {
    try {

        // Get logged-in employee ID from JWT
        // Do not accept employee ID from the frontend.

        const employeeId = req.user.userId;


        // 1. Get employee's currently assigned assets
        const [assets] = await db.query(`
            SELECT
                a.id,
                a.asset_tag,
                a.type,
                a.brand,
                a.model,
                a.serial_number,
                a.purchase_date,
                a.warranty_expiry,
                aa.assigned_on

            FROM assets a

            INNER JOIN asset_assignments aa
                ON a.id = aa.asset_id

            WHERE aa.user_id = ?
            AND aa.returned_on IS NULL

            ORDER BY aa.assigned_on DESC
        `, [employeeId]);


        // 2. Get employee's currently assigned licenses
        const [licenses] = await db.query(`
            SELECT
                l.id,
                l.software_name,
                l.vendor,
                l.expiry_date,
                la.assigned_on,

                CASE
                    WHEN l.expiry_date < CURDATE()
                    THEN 'EXPIRED'
                    ELSE 'ACTIVE'
                END AS current_status

            FROM licenses l

            INNER JOIN license_assignments la
                ON l.id = la.license_id

            WHERE la.user_id = ?
            AND la.released_on IS NULL

            ORDER BY la.assigned_on DESC
        `, [employeeId]);


        return res.status(200).json({
            message: "Employee dashboard fetched successfully",

            summary: {
                assigned_assets: assets.length,
                assigned_licenses: licenses.length
            },

            assets,
            licenses
        });

    } catch (error) {

        console.error("Employee dashboard error:", error);

        return res.status(500).json({
            message: "Failed to load employee dashboard"
        });
    }
};


module.exports = {
    getAdminDashboard,
    getEmployeeDashboard
};
