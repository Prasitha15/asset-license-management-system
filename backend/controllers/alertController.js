
const { db } = require("../config/db");
const getAlerts = async (req, res) => {
    try {

        // 1. Hardware warranty alerts
        const [warrantyAlerts] = await db.query(`
            SELECT
                id,
                asset_tag,
                type,
                brand,
                model,
                warranty_expiry,

                DATEDIFF(
                    warranty_expiry,
                    CURDATE()
                ) AS days_remaining

            FROM assets

            WHERE warranty_expiry BETWEEN CURDATE()
            AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)

            AND status != 'Retired'
        `);


        // Convert hardware records into alert objects

        const hardwareAlerts = warrantyAlerts.map(asset => ({
            alert_type: "HARDWARE_WARRANTY",
            record_id: asset.id,
            title: `${asset.asset_tag} warranty expiring`,
            description: `${asset.brand} ${asset.model}`,
            expiry_date: asset.warranty_expiry,
            days_remaining: Number(asset.days_remaining),
            urgency: Number(asset.days_remaining) <= 7
                ? "HIGH"
                : "NORMAL"
        }));


        // 2. Upcoming software license alerts
        const [licenseAlerts] = await db.query(`
            SELECT
                id,
                software_name,
                vendor,
                expiry_date,

                DATEDIFF(
                    expiry_date,
                    CURDATE()
                ) AS days_remaining

            FROM licenses

            WHERE status = 'ACTIVE'

            AND expiry_date BETWEEN CURDATE()
            AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
        `);


        const upcomingLicenseAlerts = licenseAlerts.map(license => ({
            alert_type: "LICENSE_EXPIRY",
            record_id: license.id,
            title: `${license.software_name} license expiring`,
            description: `Vendor: ${license.vendor}`,
            expiry_date: license.expiry_date,
            days_remaining: Number(license.days_remaining),
            urgency: Number(license.days_remaining) <= 7
                ? "HIGH"
                : "NORMAL"
        }));


        // 3. Already expired software licenses
        const [expiredLicenses] = await db.query(`
            SELECT
                id,
                software_name,
                vendor,
                expiry_date,

                DATEDIFF(
                    CURDATE(),
                    expiry_date
                ) AS days_expired

            FROM licenses

            WHERE status = 'ACTIVE'
            AND expiry_date < CURDATE()
        `);


        const expiredLicenseAlerts = expiredLicenses.map(license => ({
            alert_type: "EXPIRED_LICENSE",
            record_id: license.id,
            title: `${license.software_name} license expired`,
            description: `Vendor: ${license.vendor}`,
            expiry_date: license.expiry_date,
            days_remaining: -Number(license.days_expired),
            urgency: "CRITICAL"
        }));


        // 4. Combine all alerts
        const allAlerts = [
            ...hardwareAlerts,
            ...upcomingLicenseAlerts,
            ...expiredLicenseAlerts
        ];


        // 5. Sort alerts by urgency and expiry date
        const urgencyOrder = {
            CRITICAL: 1,
            HIGH: 2,
            NORMAL: 3
        };

        allAlerts.sort((a, b) => {

            // First sort by urgency
            const urgencyDifference =
                urgencyOrder[a.urgency] - urgencyOrder[b.urgency];

            if (urgencyDifference !== 0) {
                return urgencyDifference;
            }

            // Then sort by expiry date
            return new Date(a.expiry_date) - new Date(b.expiry_date);
        });


        return res.status(200).json({
            message: "Alerts fetched successfully",

            total_alerts: allAlerts.length,

            alerts: allAlerts
        });

    } catch (error) {

        console.error("Alert fetching error:", error);

        return res.status(500).json({
            message: "Failed to fetch alerts"
        });
    }
};


module.exports = {
    getAlerts
};
