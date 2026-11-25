
import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const limit = 10;

  useEffect(() => {
    fetchLogs();
  }, [page]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/audit?page=${page}&limit=${limit}`
      );

      const data = response.data;
      const logData = data.logs || data.auditLogs || data;

      setLogs(Array.isArray(logData) ? logData : []);

      if (data.totalPages) {
        setTotalPages(Number(data.totalPages));
      } else if (data.total_pages) {
        setTotalPages(Number(data.total_pages));
      } else if (data.total !== undefined) {
        setTotalPages(
          Math.max(1, Math.ceil(Number(data.total) / limit))
        );
      } else {
       setTotalPages(
          Number(data.pagination?.total_pages) || 1
      );
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load audit logs."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

 
  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-layout">
        <Sidebar />

        <main className="page-content">
          <div className="page-heading">
            <div>
              <h2>Audit Logs</h2>
              <p>Review important activities performed in the system.</p>
            </div>

            <button className="refresh-button" onClick={fetchLogs}>
              Refresh
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}

          {loading ? (
            <p className="loading-message">Loading audit logs...</p>
          ) : logs.length === 0 ? (
            <p className="empty-message">No audit records found.</p>
          ) : (
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date and Time</th>
                    <th>Performed By</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Entity ID</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        {formatDateTime(log.created_at || log.timestamp)}
                      </td>
                      <td>
                        {log.user_name || log.performed_by || log.email || "-"}
                      </td>
                      <td>{log.action || log.action_type || "-"}</td>
                      <td>
                        {log.entity_type || log.module || log.entity || "-"}
                      </td>
                      <td>{log.entity_id ?? "-"}</td>
                      <td>
                        {log.details ||
                          log.description ||
                          log.message ||
                          JSON.stringify({
                            old: log.old_value,
                            new: log.new_value
                          })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pagination">
            <button
              className="secondary-button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((previous) => previous - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              className="secondary-button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Next
            </button>
          </div>
        </main>
      </div>
    </div>
  );

}

export default AuditLogs;
