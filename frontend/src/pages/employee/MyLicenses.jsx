
import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function MyLicenses() {
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchMyLicenses();
  }, []);

  const fetchMyLicenses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/licenses/my");
      const data = response.data.licenses || response.data;

      setLicenses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your software licenses."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const filteredLicenses = licenses.filter((license) => {
    const searchText = search.toLowerCase();

    return (
      (license.software_name || "").toLowerCase().includes(searchText) ||
      (license.vendor || "").toLowerCase().includes(searchText)
    );
  });

  const getExpiryStatus = (date) => {
    if (!date) return "Not available";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(date);
    expiry.setHours(0, 0, 0, 0);

    const difference = Math.ceil(
      (expiry - today) / (1000 * 60 * 60 * 24)
    );

    if (difference < 0) return "Expired";
    if (difference <= 30) return `Expires in ${difference} days`;

    return "Active";
  };

  const getExpiryClass = (status) => {
    if (status === "Expired") return "status-lost";
    if (status.startsWith("Expires")) return "status-repair";
    return "status-available";
  };

  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-layout">
        <Sidebar />

        <main className="page-content">

          <div className="page-heading">
            <div>
              <h2>My Software Licenses</h2>
              <p>
                View the software licenses allocated to you.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={fetchMyLicenses}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <div className="filter-container">
            <input
              type="text"
              placeholder="Search software or vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p className="loading-message">
              Loading your licenses...
            </p>
          ) : filteredLicenses.length === 0 ? (
            <p className="empty-message">
              No software licenses assigned to you.
            </p>
          ) : (
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Software Name</th>
                    <th>Vendor</th>
                    <th>Expiry Date</th>
                    <th>Expiry Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLicenses.map((license) => {
                    const expiryStatus = getExpiryStatus(
                      license.expiry_date
                    );

                    return (
                      <tr key={license.id}>
                        <td>{license.software_name}</td>
                        <td>{license.vendor}</td>
                        <td>{formatDate(license.expiry_date)}</td>

                        <td>
                          <span
                            className={`status-badge ${getExpiryClass(
                              expiryStatus
                            )}`}
                          >
                            {expiryStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && (
            <p className="result-count">
              Showing {filteredLicenses.length} of {licenses.length} licenses
            </p>
          )}

        </main>
      </div>
    </div>
  );
}

export default MyLicenses;
