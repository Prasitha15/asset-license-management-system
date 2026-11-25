
const { db } = require("../config/db");

const getAlerts = async (req, res) => {
    try {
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

            AND status != 'RETIRED'
        `);

        const hardwareAlerts = warrantyAlerts.map(asset => ({
            alert_type: "HARDWARE_WARRANTY",
            record_id: asset.id,

            asset_tag: asset.asset_tag,
            type: asset.type,
            brand: asset.brand,
            model: asset.model,

            title: `${asset.asset_tag} warranty expiring`,
            description: `${asset.brand || ""} ${asset.model || ""}`.trim(),

            expiry_date: asset.warranty_expiry,
            days_remaining: Number(asset.days_remaining),

            urgency: Number(asset.days_remaining) <= 7
                ? "HIGH"
                : "NORMAL"
        }));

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

            software_name: license.software_name,
            vendor: license.vendor,

            title: `${license.software_name} license expiring`,
            description: `Vendor: ${license.vendor || "-"}`,

            expiry_date: license.expiry_date,
            days_remaining: Number(license.days_remaining),

            urgency: Number(license.days_remaining) <= 7
                ? "HIGH"
                : "NORMAL"
        }));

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

            software_name: license.software_name,
            vendor: license.vendor,

            title: `${license.software_name} license expired`,
            description: `Vendor: ${license.vendor || "-"}`,

            expiry_date: license.expiry_date,

            days_remaining: -Number(license.days_expired),
            days_expired: Number(license.days_expired),

            urgency: "CRITICAL"
        }));

        const allAlerts = [
            ...hardwareAlerts,
            ...upcomingLicenseAlerts,
            ...expiredLicenseAlerts
        ];

        const urgencyOrder = {
            CRITICAL: 1,
            HIGH: 2,
            NORMAL: 3
        };

        allAlerts.sort((a, b) => {
            const urgencyDifference =
                urgencyOrder[a.urgency] - urgencyOrder[b.urgency];

            if (urgencyDifference !== 0) {
                return urgencyDifference;
            }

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
