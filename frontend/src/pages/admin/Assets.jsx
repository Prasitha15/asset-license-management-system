
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function Assets() {
  const [assets, setAssets] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAssets = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/assets");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.assets || [];

      setAssets(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch assets error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to fetch assets."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const filteredAssets = assets.filter((asset) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      asset.asset_tag?.toLowerCase().includes(searchText) ||
      asset.brand?.toLowerCase().includes(searchText) ||
      asset.model?.toLowerCase().includes(searchText) ||
      asset.serial_number?.toLowerCase().includes(searchText) ||
      asset.type?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "ALL" ||
      asset.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "AVAILABLE":
        return "status-available";
      case "ASSIGNED":
        return "status-assigned";
      case "IN_REPAIR":
        return "status-repair";
      case "RETIRED":
        return "status-retired";
      case "LOST":
        return "status-lost";
      default:
        return "";
    }
  };

  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-layout">
        <Sidebar />

        <main className="page-content">

          <div className="page-heading">
            <div>
              <h1>Hardware Assets</h1>
              <p>
                View and manage all company hardware assets.
              </p>
            </div>

            <div className="page-actions">
              <button
                className="refresh-button"
                onClick={fetchAssets}
                disabled={loading}
              >
                Refresh
              </button>

              <Link
                to="/admin/assets/add"
                className="primary-button"
              >
                + Add Asset
              </Link>
            </div>
          </div>

          <div className="filter-container">
            <input
              type="text"
              placeholder="Search asset tag, brand, model or serial number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_REPAIR">In Repair</option>
              <option value="RETIRED">Retired</option>
              <option value="LOST">Lost</option>
            </select>
          </div>

          {loading && (
            <p className="loading-message">
              Loading assets...
            </p>
          )}

          {!loading && error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {!loading && !error && (
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Asset Tag</th>
                    <th>Type</th>
                    <th>Brand / Model</th>
                    <th>Serial Number</th>
                    <th>Purchase Date</th>
                    <th>Warranty Expiry</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAssets.length > 0 ? (
                    filteredAssets.map((asset) => (
                      <tr key={asset.id}>
                        <td>
                          <strong>{asset.asset_tag}</strong>
                        </td>

                        <td>{asset.type}</td>

                        <td>
                          {asset.brand} {asset.model}
                        </td>

                        <td>{asset.serial_number}</td>

                        <td>
                          {formatDate(asset.purchase_date)}
                        </td>

                        <td>
                          {formatDate(asset.warranty_expiry)}
                        </td>

                        <td>
                          <span
                            className={`status-badge ${getStatusClass(asset.status)}`}
                          >
                            {asset.status?.replace("_", " ")}
                          </span>
                        </td>

                        <td>
                          <Link
                            to={`/admin/assets/${asset.id}`}
                            className="view-button"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="empty-message">
                        No assets found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && (
            <p className="result-count">
              Showing {filteredAssets.length} of {assets.length} assets
            </p>
          )}

        </main>
      </div>
    </div>
  );
}

export default Assets;
