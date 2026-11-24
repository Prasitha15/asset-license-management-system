
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import SummaryCard from "../../components/SummaryCard";
import api from "../../services/api";

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dashboard/employee");

      const data = response.data.dashboard || response.data;
      setDashboard(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  const assets = dashboard?.assets || [];
  const licenses = dashboard?.licenses || [];

  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-layout">
        <Sidebar />

        <main className="page-content">

          {loading ? (
            <p className="loading-message">
              Loading your dashboard...
            </p>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <h2>My Dashboard</h2>
                  <p>
                    Overview of your assigned company resources.
                  </p>
                </div>

                <button
                  className="refresh-button"
                  onClick={fetchDashboard}
                >
                  Refresh
                </button>
              </div>

              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              {!error && (
                <>
                  <div className="summary-grid">
                    <SummaryCard
                      title="Assigned Assets"
                      value={dashboard?.total_assets ?? assets.length}
                      description="Hardware assigned to you"
                      color="blue"
                    />

                    <SummaryCard
                      title="Active Licenses"
                      value={dashboard?.total_licenses ?? licenses.length}
                      description="Software licenses assigned to you"
                      color="green"
                    />
                  </div>

                  <section className="dashboard-section">
                    <div className="section-heading">
                      <h3>My Assigned Assets</h3>
                      <Link to="/employee/assets">
                        View All
                      </Link>
                    </div>

                    {assets.length === 0 ? (
                      <p className="empty-message">
                        No assets are currently assigned to you.
                      </p>
                    ) : (
                      <div className="data-table-container">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Asset Tag</th>
                              <th>Type</th>
                              <th>Brand</th>
                              <th>Model</th>
                              <th>Assigned Date</th>
                            </tr>
                          </thead>

                          <tbody>
                            {assets.slice(0, 5).map((asset) => (
                              <tr key={asset.id}>
                                <td>{asset.asset_tag}</td>
                                <td>{asset.type}</td>
                                <td>{asset.brand}</td>
                                <td>{asset.model}</td>
                                <td>
                                  {asset.assigned_on
                                    ? new Date(
                                        asset.assigned_on
                                      ).toLocaleDateString("en-IN")
                                    : "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <section className="dashboard-section">
                    <div className="section-heading">
                      <h3>My Software Licenses</h3>
                      <Link to="/employee/licenses">
                        View All
                      </Link>
                    </div>

                    {licenses.length === 0 ? (
                      <p className="empty-message">
                        No active software licenses assigned to you.
                      </p>
                    ) : (
                      <div className="data-table-container">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Software</th>
                              <th>Vendor</th>
                              <th>Expiry Date</th>
                            </tr>
                          </thead>

                          <tbody>
                            {licenses.slice(0, 5).map((license) => (
                              <tr key={license.id}>
                                <td>{license.software_name}</td>
                                <td>{license.vendor}</td>
                                <td>
                                  {license.expiry_date
                                    ? new Date(
                                        license.expiry_date
                                      ).toLocaleDateString("en-IN")
                                    : "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </>
              )}
            </>
          )}

        </main>
      </div>
    </div>
  );
}

export default Dashboard;
