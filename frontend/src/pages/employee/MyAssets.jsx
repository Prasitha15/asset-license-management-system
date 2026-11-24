
import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function MyAssets() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchMyAssets();
  }, []);

  const fetchMyAssets = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/assets");
      const data = response.data.assets || response.data;

      setAssets(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your assigned assets."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const filteredAssets = assets.filter((asset) => {
    const searchText = search.toLowerCase();

    return (
      (asset.asset_tag || "").toLowerCase().includes(searchText) ||
      (asset.type || "").toLowerCase().includes(searchText) ||
      (asset.brand || "").toLowerCase().includes(searchText) ||
      (asset.model || "").toLowerCase().includes(searchText) ||
      (asset.serial_number || "").toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-layout">
        <Sidebar />

        <main className="page-content">

          <div className="page-heading">
            <div>
              <h2>My Assets</h2>
              <p>
                View the hardware assets assigned to you.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={fetchMyAssets}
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
              placeholder="Search by asset tag, type, brand, or model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p className="loading-message">
              Loading your assets...
            </p>
          ) : filteredAssets.length === 0 ? (
            <p className="empty-message">
              No assigned assets found.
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
                    <th>Serial Number</th>
                    <th>Assigned Date</th>
                    <th>Warranty Expiry</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id}>
                      <td>{asset.asset_tag}</td>
                      <td>{asset.type}</td>
                      <td>{asset.brand}</td>
                      <td>{asset.model}</td>
                      <td>{asset.serial_number}</td>
                      <td>{formatDate(asset.assigned_on)}</td>
                      <td>{formatDate(asset.warranty_expiry)}</td>

                      <td>
                        <span className="status-badge status-assigned">
                          {asset.status || "ASSIGNED"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && (
            <p className="result-count">
              Showing {filteredAssets.length} of {assets.length} assigned assets
            </p>
          )}

        </main>
      </div>
    </div>
  );
}

export default MyAssets;
