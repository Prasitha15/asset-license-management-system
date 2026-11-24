import { useEffect, useState } from "react";

import api from "../../services/api";

import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import SummaryCard from "../../components/SummaryCard";

const Dashboard = () => {

    const [dashboard, setDashboard] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch Admin Dashboard data
    const fetchDashboard = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await api.get("/dashboard/admin");

            setDashboard(response.data);

        } catch (error) {

            console.error("Dashboard error:", error);

            setError(
                error.response?.data?.message ||
                "Unable to load dashboard data."
            );

        } finally {

            setLoading(false);

        }
    };

    // Execute when the component loads
    useEffect(() => {

        fetchDashboard();

    }, []);

    // Format date
    const formatDate = (date) => {

        if (!date) return "N/A";

        return new Date(date).toLocaleDateString("en-IN");

    };

    // Display remaining days
    const getDaysText = (days) => {

        if (days === 0) {
            return "Expires today";
        }

        if (days === 1) {
            return "1 day remaining";
        }

        return `${days} days remaining`;

    };

    return (

        <div className="app-layout">

            {/* Top navigation */}

            <Navbar />

            <div className="main-layout">

                {/* Sidebar */}

                <Sidebar />

                <main className="page-content">

                    <div className="page-heading">

                        <div>
                            <h1>Admin Dashboard</h1>

                            <p>
                                Overview of company assets and software licenses
                            </p>
                        </div>

                        <button
                            className="refresh-button"
                            onClick={fetchDashboard}
                            disabled={loading}
                        >
                            {loading ? "Loading..." : "Refresh"}
                        </button>

                    </div>

                    {/* Loading */}

                    {loading && (

                        <p className="loading-message">
                            Loading dashboard data...
                        </p>

                    )}

                    {/* Error */}

                    {!loading && error && (

                        <div className="error-message">
                            {error}
                        </div>

                    )}

                    {/* Dashboard content */}

                    {!loading && !error && dashboard && (

                        <>

                            {/* ASSET STATISTICS */}

                            <section className="dashboard-section">

                                <h2>Hardware Assets</h2>

                                <div className="summary-grid">

                                    <SummaryCard
                                        title="Total Assets"
                                        value={dashboard.assets?.total_assets}
                                        description="All registered assets"
                                        color="#173b65"
                                    />

                                    <SummaryCard
                                        title="Available"
                                        value={dashboard.assets?.available_assets}
                                        description="Ready for assignment"
                                        color="#16a34a"
                                    />

                                    <SummaryCard
                                        title="Assigned"
                                        value={dashboard.assets?.assigned_assets}
                                        description="Currently assigned"
                                        color="#2563eb"
                                    />

                                    <SummaryCard
                                        title="In Repair"
                                        value={dashboard.assets?.repair_assets}
                                        description="Under maintenance"
                                        color="#d97706"
                                    />

                                    <SummaryCard
                                        title="Lost"
                                        value={dashboard.assets?.lost_assets}
                                        description="Reported as lost"
                                        color="#dc2626"
                                    />

                                    <SummaryCard
                                        title="Retired"
                                        value={dashboard.assets?.retired_assets}
                                        description="No longer in use"
                                        color="#64748b"
                                    />

                                </div>

                            </section>

                            {/* LICENSE STATISTICS */}

                            <section className="dashboard-section">

                                <h2>Software License Statistics</h2>

                                <div className="summary-grid">

                                    <SummaryCard
                                        title="Total Seats"
                                        value={dashboard.licenses?.total_seats}
                                        description="Total purchased seats"
                                        color="#173b65"
                                    />

                                    <SummaryCard
                                        title="Used Seats"
                                        value={dashboard.licenses?.used_seats}
                                        description="Currently allocated"
                                        color="#2563eb"
                                    />

                                    <SummaryCard
                                        title="Available Seats"
                                        value={dashboard.licenses?.available_seats}
                                        description="Seats available for allocation"
                                        color="#16a34a"
                                    />

                                </div>

                            </section>

                            {/* UPCOMING WARRANTY EXPIRIES */}

                            <section className="dashboard-section">

                                <h2>Upcoming Warranty Expiries</h2>

                                {dashboard.upcoming_warranties?.length > 0 ? (

                                    <div className="data-table-container">

                                        <table className="data-table">

                                            <thead>
                                                <tr>
                                                    <th>Asset Tag</th>
                                                    <th>Asset Type</th>
                                                    <th>Brand / Model</th>
                                                    <th>Warranty Expiry</th>
                                                    <th>Remaining Days</th>
                                                </tr>
                                            </thead>

                                            <tbody>

                                                {dashboard.upcoming_warranties.map((asset) => (

                                                    <tr key={asset.id}>

                                                        <td>{asset.asset_tag}</td>

                                                        <td>{asset.type}</td>

                                                        <td>
                                                            {asset.brand} {asset.model}
                                                        </td>

                                                        <td>
                                                            {formatDate(asset.warranty_expiry)}
                                                        </td>

                                                        <td>
                                                            {getDaysText(asset.days_remaining)}
                                                        </td>

                                                    </tr>

                                                ))}

                                            </tbody>

                                        </table>

                                    </div>

                                ) : (

                                    <p className="empty-message">
                                        No upcoming warranty expiries.
                                    </p>

                                )}

                            </section>

                            {/* UPCOMING LICENSE EXPIRIES */}

                            <section className="dashboard-section">

                                <h2>Upcoming License Expiries</h2>

                                {dashboard.upcoming_license_expiries?.length > 0 ? (

                                    <div className="data-table-container">

                                        <table className="data-table">

                                            <thead>
                                                <tr>
                                                    <th>Software</th>
                                                    <th>Vendor</th>
                                                    <th>Total Seats</th>
                                                    <th>Expiry Date</th>
                                                    <th>Remaining Days</th>
                                                </tr>
                                            </thead>

                                            <tbody>

                                                {dashboard.upcoming_license_expiries.map((license) => (

                                                    <tr key={license.id}>

                                                        <td>{license.software_name}</td>

                                                        <td>{license.vendor}</td>

                                                        <td>{license.total_seats}</td>

                                                        <td>
                                                            {formatDate(license.expiry_date)}
                                                        </td>

                                                        <td>
                                                            {getDaysText(license.days_remaining)}
                                                        </td>

                                                    </tr>

                                                ))}

                                            </tbody>

                                        </table>

                                    </div>

                                ) : (

                                    <p className="empty-message">
                                        No upcoming license expiries.
                                    </p>

                                )}

                            </section>

                            {/* EXPIRED LICENSES */}

                            <section className="dashboard-section">

                                <h2>Expired Licenses</h2>

                                {dashboard.expired_licenses?.length > 0 ? (

                                    <div className="data-table-container">

                                        <table className="data-table">

                                            <thead>
                                                <tr>
                                                    <th>Software</th>
                                                    <th>Vendor</th>
                                                    <th>Expiry Date</th>
                                                    <th>Days Expired</th>
                                                </tr>
                                            </thead>

                                            <tbody>

                                                {dashboard.expired_licenses.map((license) => (

                                                    <tr key={license.id}>

                                                        <td>{license.software_name}</td>

                                                        <td>{license.vendor}</td>

                                                        <td>
                                                            {formatDate(license.expiry_date)}
                                                        </td>

                                                        <td>
                                                            {license.days_expired} days
                                                        </td>

                                                    </tr>

                                                ))}

                                            </tbody>

                                        </table>

                                    </div>

                                ) : (

                                    <p className="empty-message">
                                        No expired licenses.
                                    </p>

                                )}

                            </section>

                        </>

                    )}

                </main>

            </div>

        </div>

    );

};

export default Dashboard;