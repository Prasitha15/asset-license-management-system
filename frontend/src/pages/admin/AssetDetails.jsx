
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function AssetDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [asset, setAsset] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [history, setHistory] = useState([]);

  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchAssetDetails();
  }, [id]);

  const fetchAssetDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const assetResponse = await api.get(`/assets/${id}`);
      const assetData =
        assetResponse.data.asset || assetResponse.data;

      setAsset(assetData);

      const employeeResponse = await api.get("/employees");
      const employeeData =
        employeeResponse.data.employees || employeeResponse.data;

      setEmployees(
        Array.isArray(employeeData) ? employeeData : []
      );

      try {
        const historyResponse = await api.get(
          `/assets/${id}/history`
        );

        const historyData =
          historyResponse.data.history || historyResponse.data;

        setHistory(
          Array.isArray(historyData) ? historyData : []
        );
      } catch (historyError) {
        console.error("Unable to load asset history:", historyError);
        setHistory([]);
      }
    } catch (err) {
      console.error("Asset details error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load asset details."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();

    if (!selectedEmployee) {
      setError("Please select an employee.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.post(`/assets/${id}/assign`, {
        employee_id: Number(selectedEmployee)
      });

      setMessage("Asset assigned successfully.");
      setSelectedEmployee("");

      await fetchAssetDetails();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to assign asset."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturn = async () => {
    if (!window.confirm("Are you sure you want to return this asset?")) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.post(`/assets/${id}/return`, {});

      setMessage("Asset returned successfully.");
      await fetchAssetDetails();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to return asset."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetire = async () => {
    if (!window.confirm("Are you sure you want to retire this asset?")) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.patch(`/assets/${id}/retire`);

      setMessage("Asset retired successfully.");
      await fetchAssetDetails();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to retire asset."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const formatCost = (cost) => {
    return Number(cost || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR"
    });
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

          {loading ? (
            <p className="loading-message">
              Loading asset details...
            </p>
          ) : !asset ? (
            <>
              <div className="error-message">
                {error || "Asset not found."}
              </div>

              <button
                className="secondary-button"
                onClick={() => navigate("/admin/assets")}
              >
                Back to Assets
              </button>
            </>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <h2>Asset Details</h2>
                  <p>
                    View and manage hardware asset information.
                  </p>
                </div>

                <button
                  className="secondary-button"
                  onClick={() => navigate("/admin/assets")}
                >
                  Back to Assets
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
                <div className="details-heading">
                  <h3>{asset.asset_tag}</h3>

                  <span
                    className={`status-badge ${getStatusClass(asset.status)}`}
                  >
                    {asset.status}
                  </span>
                </div>

                <div className="details-grid">
                  <div className="detail-item">
                    <span>Asset Type</span>
                    <strong>{asset.type}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Brand</span>
                    <strong>{asset.brand}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Model</span>
                    <strong>{asset.model}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Serial Number</span>
                    <strong>{asset.serial_number}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Purchase Date</span>
                    <strong>{formatDate(asset.purchase_date)}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Purchase Cost</span>
                    <strong>{formatCost(asset.cost)}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Warranty Expiry</span>
                    <strong>{formatDate(asset.warranty_expiry)}</strong>
                  </div>
                </div>
              </section>

              {asset.status === "AVAILABLE" && (
                <section className="details-section">
                  <h3>Assign Asset</h3>

                  <form onSubmit={handleAssign}>
                    <div className="form-group">
                      <label>Select Employee</label>

                      <select
                        value={selectedEmployee}
                        onChange={(e) =>
                          setSelectedEmployee(e.target.value)
                        }
                        required
                      >
                        <option value="">
                          Choose an employee
                        </option>

                        {employees
                          .filter((employee) => Boolean(employee.is_active))
                          .map((employee) => (
                            <option
                              key={employee.id}
                              value={employee.id}
                            >
                              {employee.name} ({employee.email})
                            </option>
                          ))}
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="primary-button"
                      disabled={actionLoading}
                    >
                      {actionLoading ? "Processing..." : "Assign Asset"}
                    </button>
                  </form>
                </section>
              )}

              {asset.status === "ASSIGNED" && (
                <section className="details-section">
                  <h3>Return Asset</h3>

                  <p>
                    This asset is currently assigned. Once the employee
                    returns it, you can make it available again.
                  </p>

                  <button
                    className="primary-button"
                    onClick={handleReturn}
                    disabled={actionLoading}
                  >
                    
                
                  </button>
                   <button 
                     className = "primary-button" 
                     onClick={handleReturn}
                     disabled={actionLoading}
                     ></button>
                </section>
              )}

              {asset.status === "AVAILABLE" && (
                <section className="details-section">
                  <h3>Retire Asset</h3>

                  <p>
                    Retiring an asset removes it from normal allocation.
                    Use this when the asset is no longer suitable for use.
                  </p>

                  <button
                    className="danger-button"
                    onClick={handleRetire}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Processing..." : "Retire Asset"}
                  </button>
                </section>
              )}

              <section className="details-section">
                <h3>Assignment History</h3>

                {history.length === 0 ? (
                  <p className="empty-message">
                    No assignment history available.
                  </p>
                ) : (
                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Email</th>
                          <th>Assigned On</th>
                          <th>Returned On</th>
                        </tr>
                      </thead>

                      <tbody>
                        {history.map((record, index) => (
                          <tr key={record.id || index}>
                            <td>{record.employee_name || "-"}</td>
                            <td>{record.employee_email || "-"}</td>
                            <td>{formatDate(record.assigned_on)}</td>
                            <td>
                              {record.returned_on
                                ? formatDate(record.returned_on)
                                : "Currently Assigned"}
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

        </main>
      </div>
    </div>
  );
}

export default AssetDetails;
