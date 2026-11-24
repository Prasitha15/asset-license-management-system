
const { db } = require("../config/db");

// 1. EMPLOYEE: REPORT AN ISSUE
const reportIssue = async (req, res) => {
    try {
        const {
            asset_id,
            issue_type,
            priority,
            description
        } = req.body;

        const employeeId = req.user.userId;

        if (!asset_id || !issue_type || !description) {
            return res.status(400).json({
                message: "Asset, issue type and description are required"
            });
        }

        const allowedTypes = [
            "HARDWARE",
            "SOFTWARE",
            "NETWORK",
            "DAMAGE",
            "OTHER"
        ];

        const allowedPriorities = [
            "LOW",
            "MEDIUM",
            "HIGH",
            "CRITICAL"
        ];

        if (!allowedTypes.includes(issue_type)) {
            return res.status(400).json({
                message: "Invalid issue type"
            });
        }

        const selectedPriority = priority || "MEDIUM";

        if (!allowedPriorities.includes(selectedPriority)) {
            return res.status(400).json({
                message: "Invalid priority"
            });
        }

        if (!description.trim()) {
            return res.status(400).json({
                message: "Description cannot be empty"
            });
        }

        // Verify that the asset is assigned to this employee
        const [assignments] = await db.execute(
            `SELECT id
             FROM asset_assignments
             WHERE asset_id = ?
             AND user_id = ?
             AND returned_on IS NULL`,
            [asset_id, employeeId]
        );

        if (assignments.length === 0) {
            return res.status(403).json({
                message: "You can report issues only for assets assigned to you"
            });
        }

        const [result] = await db.execute(
            `INSERT INTO issues
             (asset_id, reported_by, issue_type, priority, description)
             VALUES (?, ?, ?, ?, ?)`,
            [
                asset_id,
                employeeId,
                issue_type,
                selectedPriority,
                description.trim()
            ]
        );

        return res.status(201).json({
            message: "Issue reported successfully",
            issueId: result.insertId
        });

    } catch (error) {
        console.error("Report issue error:", error);

        return res.status(500).json({
            message: "Failed to report issue"
        });
    }
};


// 2. EMPLOYEE: VIEW OWN ISSUES
const getMyIssues = async (req, res) => {
    try {
        const employeeId = req.user.userId;

        const [issues] = await db.execute(
            `SELECT
                i.*,
                a.asset_tag,
                a.asset_type,
                a.brand,
                a.model
             FROM issues i
             JOIN assets a ON i.asset_id = a.id
             WHERE i.reported_by = ?
             ORDER BY i.created_at DESC`,
            [employeeId]
        );

        return res.status(200).json(issues);

    } catch (error) {
        console.error("Get my issues error:", error);

        return res.status(500).json({
            message: "Failed to retrieve issues"
        });
    }
};


// 3. ADMIN: VIEW ALL ISSUES

const getAllIssues = async (req, res) => {
    try {
        const [issues] = await db.execute(`
            SELECT
                i.id,
                i.asset_id,
                i.reported_by,
                i.issue_type,
                i.priority,
                i.description,
                i.status,
                i.created_at,
                i.updated_at,
                u.name AS employee_name,
                u.email AS employee_email,
                a.asset_tag,
                a.type AS asset_type,
                a.brand,
                a.model
            FROM issues i
            JOIN users u ON i.reported_by = u.id
            JOIN assets a ON i.asset_id = a.id
            ORDER BY
                CASE i.priority
                    WHEN 'CRITICAL' THEN 1
                    WHEN 'HIGH' THEN 2
                    WHEN 'MEDIUM' THEN 3
                    WHEN 'LOW' THEN 4
                    ELSE 5
                END,
                i.created_at DESC
        `);

        res.status(200).json({
            success: true,
            issues
        });

    } catch (error) {
        console.error("Get all issues error:", error);
        res.status(500).json({
            message: "Failed to fetch issues",
            error: error.message
        });
    }
};



// 4. ADMIN: UPDATE ISSUE STATUS
const updateIssueStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "OPEN",
            "IN_PROGRESS",
            "RESOLVED",
            "CLOSED"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid issue status"
            });
        }

        const [result] = await db.execute(
            `UPDATE issues
             SET status = ?
             WHERE id = ?`,
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Issue not found"
            });
        }

        return res.status(200).json({
            message: "Issue status updated successfully"
        });

    } catch (error) {
        console.error("Update issue status error:", error);

        return res.status(500).json({
            message: "Failed to update issue status"
        });
    }
};


// EXPORT ALL FOUR FUNCTIONS
module.exports = {
    reportIssue,
    getMyIssues,
    getAllIssues,
    updateIssueStatus
};
