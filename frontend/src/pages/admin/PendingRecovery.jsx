import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function PendingRecovery() {
  const [recoveries, setRecoveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchRecoveries();
  }, []);

  const fetchRecoveries = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        "/employees/recovery/pending"
      );

      const data = response.data.recoveries || [];

      setRecoveries(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load pending recovery records."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRecovery = async (recoveryId) => {
    if (!recoveryId) {
      setError("Recovery ID is missing. Please refresh the page.");
      return;
    }

    const confirmed = window.confirm(
      "Confirm that the physical asset has been collected?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setActionLoading(true);
      setProcessingId(recoveryId);
      setError("");
      setMessage("");

      await api.patch(
        `/employees/recovery/${recoveryId}/complete`
      );

      setMessage("Asset recovery completed successfully.");

      await fetchRecoveries();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to complete asset recovery."
      );
    } finally {
      setActionLoading(false);
      setProcessingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) {
      return "-";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleDateString("en-IN");
  };

  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-layout">
        <Sidebar />

        <main className="page-content">
          <div className="page-heading">
            <div>
              <h2>Pending Asset Recovery</h2>

              <p>
                Track hardware assets that must be collected
                from deactivated employees.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={fetchRecoveries}
              disabled={loading || actionLoading}
            >
              Refresh
            </button>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {message && (
            <div className="success-message">
              {message}
            </div>
          )}

          <section className="details-section">
            <h3>Recovery Records</h3>

            {loading ? (
              <p className="loading-message">
                Loading recovery records...
              </p>
            ) : recoveries.length === 0 ? (
              <p className="empty-message">
                No pending asset recoveries.
              </p>
            ) : (
              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Email</th>
                      <th>Asset Tag</th>
                      <th>Asset Type</th>
                      <th>Brand / Model</th>
                      <th>Deactivation Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recoveries.map((record) => {
                      const recoveryId = record.recovery_id;
                      const status = record.recovery_status;

                      return (
                        <tr key={recoveryId}>
                          <td>
                            {record.employee_name || "-"}
                          </td>

                          <td>
                            {record.employee_email || "-"}
                          </td>

                          <td>
                            {record.asset_tag || "-"}
                          </td>

                          <td>
                            {record.asset_type || "-"}
                          </td>

                          <td>
                            {[
                              record.brand,
                              record.model
                            ]
                              .filter(Boolean)
                              .join(" ") || "-"}
                          </td>

                          <td>
                            {formatDate(
                              record.deactivated_at
                            )}
                          </td>

                          <td>
                            <span className="status-badge status-repair">
                              {status || "PENDING"}
                            </span>
                          </td>

                          <td>
                            <button
                              className="primary-button"
                              disabled={
                                actionLoading ||
                                status === "RECOVERED" ||
                                !recoveryId
                              }
                              onClick={() =>
                                handleCompleteRecovery(
                                  recoveryId
                                )
                              }
                            >
                              {processingId === recoveryId
                                ? "Processing..."
                                : "Mark as Recovered"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default PendingRecovery;