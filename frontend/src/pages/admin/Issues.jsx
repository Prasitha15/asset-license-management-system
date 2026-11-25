
import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";
import SummaryCard from "../../components/SummaryCard";

function Issues() {

    const [issues, setIssues] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState(null);

const fetchIssues = async () => {
    try {
        setLoading(true);

        const response = await api.get("/issues");

        console.log("Issues API response:", response.data);

        const data = response.data;

        if (Array.isArray(data)) {
            setIssues(data);
        } else if (Array.isArray(data.issues)) {
            setIssues(data.issues);
        } else {
            setIssues([]);
            console.error("Unexpected issues response format:", data);
        }

        setError("");

    } catch (err) {
        console.error("Fetch issues error:", err);

        setError(
            err.response?.data?.message ||
            "Unable to load reported issues"
        );

        setIssues([]);

    } finally {
        setLoading(false);
    }
};


    useEffect(() => {
        fetchIssues();
    }, []);

    const handleStatusChange = async (issueId, status) => {

        try {
            setUpdatingId(issueId);

            await api.patch(
                `/issues/${issueId}/status`,
                { status }
            );

            alert("Issue status updated successfully!");

            fetchIssues();

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to update issue status"
            );

        } finally {
            setUpdatingId(null);
        }
    };

    const getPriorityClass = (priority) => {
        switch (priority) {
            case "CRITICAL":
                return "priority-critical";

            case "HIGH":
                return "priority-high";

            case "MEDIUM":
                return "priority-medium";

            case "LOW":
                return "priority-low";

            default:
                return "";
        }
    };
    const getStatusClass = (status) => {
        switch (status) {
            case "OPEN":
                return "status-open";

            case "IN_PROGRESS":
                return "status-progress";

            case "RESOLVED":
                return "status-resolved";

            case "CLOSED":
                return "status-closed";

            default:
                return "";
        }
    };
    const issueList = Array.isArray(issues) ? issues : [];

    return (
        <div className="app-layout">

            <Navbar />

            <div className="main-layout">

                <Sidebar />

                <main className="page-content">

                    <div className="page-header">
                        <div>
                            <h1>Issue Management</h1>
                            <p>
                                View and manage employee-reported issues.
                            </p>
                        </div>

                        <button
                            className="btn-primary"
                            onClick={fetchIssues}
                        >
                            Refresh
                        </button>
                    </div>

                    <div className="summary-grid">

                        <SummaryCard
                            title="Total Issues"
                            value={issueList.length}
                            color="#173b65"
                        />

                        <SummaryCard
                            title="Open Issues"
                            value={issueList.filter(i => i.status === "OPEN").length}
                            color="#dc3545"
                        />

                        <SummaryCard
                            title="In Progress"
                            value={issueList.filter(i => i.status === "IN_PROGRESS").length}
                            color="#f0ad4e"
                        />

                        <SummaryCard
                            title="Resolved"
                            value={issueList.filter(i => i.status === "RESOLVED").length}
                            color="#198754"
                        />

                    </div>
                    <div className="table-container">

                        <h2>Reported Issues</h2>

                        {loading ? (

                            <p>Loading issues...</p>

                        ) : error ? (

                            <p className="error-message">{error}</p>

                        ) : issues.length === 0 ? (

                            <p>No issues have been reported yet.</p>

                        ) : (

                            <div className="table-responsive">

                                <table>

                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Employee</th>
                                            <th>Asset</th>
                                            <th>Issue Type</th>
                                            <th>Description</th>
                                            <th>Priority</th>
                                            <th>Reported On</th>
                                            <th>Status</th>
                                            <th>Update Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {issues.map(issue => (

                                            <tr key={issue.id}>

                                                <td>{issue.id}</td>

                                                <td>
                                                    <strong>
                                                        {issue.employee_name}
                                                    </strong>
                                                    <br />
                                                    <small>
                                                        {issue.employee_email}
                                                    </small>
                                                </td>

                                                <td>
                                                    {issue.asset_tag}
                                                    <br />
                                                    <small>
                                                        {issue.brand} {issue.model}
                                                    </small>
                                                </td>

                                                <td>{issue.issue_type}</td>

                                                <td className="issue-description">
                                                    {issue.description}
                                                </td>

                                                <td>
                                                    <span className={`status-badge ${getPriorityClass(issue.priority)}`}>
                                                        {issue.priority}
                                                    </span>
                                                </td>

                                                <td>
                                                    {new Date(
                                                        issue.created_at
                                                    ).toLocaleDateString()}
                                                </td>

                                                <td>
                                                    <span className={`status-badge ${getStatusClass(issue.status)}`}>
                                                        {issue.status.replace("_", " ")}
                                                    </span>
                                                </td>

                                                <td>

                                                    <select
                                                        value={issue.status}
                                                        disabled={updatingId === issue.id}
                                                        onChange={(e) =>
                                                            handleStatusChange(
                                                                issue.id,
                                                                e.target.value
                                                            )
                                                        }
                                                    >

                                                        <option value="OPEN">
                                                            Open
                                                        </option>

                                                        <option value="IN_PROGRESS">
                                                            In Progress
                                                        </option>

                                                        <option value="RESOLVED">
                                                            Resolved
                                                        </option>

                                                        <option value="CLOSED">
                                                            Closed
                                                        </option>

                                                    </select>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </div>

                </main>

            </div>

        </div>
    );
}

export default Issues;
