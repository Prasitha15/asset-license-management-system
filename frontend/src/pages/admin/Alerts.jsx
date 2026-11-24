
import { useEffect, useState } from "react";

import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function Alerts() {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchAlerts = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/alerts");

            setAlerts(response.data.alerts || []);

        } catch (err) {
            console.error("Alerts error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load alerts."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAlerts();
    }, []);

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN");
    };

    const getUrgency = (alert) => {
        const days = Number(
            alert.days_remaining ?? alert.days_until_expiry
        );

        if (
            alert.days_expired !== undefined ||
            days < 0
        ) {
            return "EXPIRED";
        }

        if (days <= 7) return "URGENT";
        if (days <= 30) return "UPCOMING";

        return "NORMAL";
    };

    const getAlertType = (alert) => {
        return (
            alert.alert_type ||
            alert.type ||
            (alert.asset_tag ? "WARRANTY" : "LICENSE")
        ).toUpperCase();
    };

    const getAlertName = (alert) => {
        return (
            alert.asset_tag ||
            alert.software_name ||
            alert.name ||
            "Unknown"
        );
    };

    return (
        <div className="app-layout">

            <Navbar />

            <div className="main-layout">

                <Sidebar />

                <main className="page-content">

                    <div className="page-heading">

                        <div>
                            <h1>Alerts and Notifications</h1>

                            <p>
                                Monitor upcoming warranty and license expirations.
                            </p>
                        </div>

                        <button
                            className="refresh-button"
                            onClick={fetchAlerts}
                            disabled={loading}
                        >
                            {loading ? "Loading..." : "Refresh"}
                        </button>

                    </div>

                    {loading && (
                        <p className="loading-message">
                            Loading alerts...
                        </p>
                    )}

                    {!loading && error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    {!loading && !error && alerts.length === 0 && (
                        <div className="empty-message">
                            No upcoming or expired items found.
                        </div>
                    )}

                    {!loading && !error && alerts.length > 0 && (

                        <div className="data-table-container">

                            <table className="data-table">

                                <thead>
                                    <tr>
                                        <th>Type</th>
                                        <th>Asset / Software</th>
                                        <th>Vendor / Brand</th>
                                        <th>Expiry Date</th>
                                        <th>Days Remaining</th>
                                        <th>Urgency</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {alerts.map((alert, index) => {

                                        const urgency = getUrgency(alert);

                                        return (
                                            <tr key={alert.id || index}>

                                                <td>{getAlertType(alert)}</td>

                                                <td>{getAlertName(alert)}</td>

                                                <td>
                                                    {alert.vendor || alert.brand || "-"}
                                                </td>

                                                <td>
                                                    {formatDate(
                                                        alert.warranty_expiry ||
                                                        alert.expiry_date ||
                                                        alert.expiry
                                                    )}
                                                </td>

                                                <td>
                                                    {alert.days_expired !== undefined
                                                        ? `${alert.days_expired} days overdue`
                                                        : alert.days_remaining !== undefined
                                                            ? `${alert.days_remaining} days`
                                                            : alert.days_until_expiry !== undefined
                                                                ? `${alert.days_until_expiry} days`
                                                                : "-"
                                                    }
                                                </td>

                                                <td>
                                                    <span className="status-badge">
                                                        {urgency}
                                                    </span>
                                                </td>

                                            </tr>
                                        );
                                    })}

                                </tbody>

                            </table>

                        </div>
                    )}

                    <p className="form-note">
                        Alerts are retrieved from the backend.
                        Items expiring sooner receive higher priority.
                    </p>

                </main>

            </div>

        </div>
    );
}

export default Alerts;
