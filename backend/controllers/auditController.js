
const { db } = require("../config/db");

const getAuditLogs = async (req, res) => {
    try {

        // Get page number from query parameters
        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        // Number of records per page
        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const offset = (page - 1) * limit;


        // Get total number of audit records
        const [countResult] = await db.query(`
            SELECT COUNT(*) AS total
            FROM audit_logs
        `);

        const totalRecords = Number(countResult[0].total);


        // Fetch audit records with user details
        const [logs] = await db.query(`
            SELECT
                al.id,
                al.user_id,
                u.name AS performed_by,
                u.email,
                al.action,
                al.entity_type,
                al.entity_id,
                al.old_value,
                al.new_value,
                al.created_at

            FROM audit_logs al

            LEFT JOIN users u
                ON al.user_id = u.id

            ORDER BY al.created_at DESC, al.id DESC

            LIMIT ? OFFSET ?
        `, [limit, offset]);


        return res.status(200).json({
            message: "Audit logs fetched successfully",

            pagination: {
                current_page: page,
                records_per_page: limit,
                total_records: totalRecords,
                total_pages: Math.ceil(totalRecords / limit)
            },

            logs
        });

    } catch (error) {

        console.error("Audit log error:", error);

        return res.status(500).json({
            message: "Failed to fetch audit logs"
        });
    }
};


module.exports = {
    getAuditLogs
};
