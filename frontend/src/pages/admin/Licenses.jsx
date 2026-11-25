
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function Licenses() {
  const [licenses, setLicenses] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [editingLicense, setEditingLicense] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const licenseResponse = await api.get("/licenses");
      const licenseData =
        licenseResponse.data.licenses || licenseResponse.data;

      setLicenses(
        Array.isArray(licenseData) ? licenseData : []
      );

      const employeeResponse = await api.get("/employees");
      const employeeData =
        employeeResponse.data.employees || employeeResponse.data;

      setEmployees(
        Array.isArray(employeeData) ? employeeData : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load license information."
      );
    } finally {
      setLoading(false);
    }
  };

const handleEditClick = (license) => {
  setEditingLicense(license);

  setEditForm({
    software_name: license.software_name || "",
    vendor: license.vendor || "",
    total_seats: license.total_seats ?? "",
    cost: license.cost ?? "",
    expiry_date: license.expiry_date
      ? String(license.expiry_date).slice(0, 10)
      : ""
  });

  setEditError("");
};

const handleEditChange = (e) => {
  const { name, value } = e.target;

  setEditForm((previous) => ({
    ...previous,
    [name]: value
  }));
};

const handleEditSubmit = async (e) => {
  e.preventDefault();
  setEditError("");

  if (
    !editForm.software_name.trim() ||
    !editForm.vendor.trim() ||
    editForm.total_seats === "" ||
    editForm.cost === "" ||
    !editForm.expiry_date
  ) {
    setEditError("Please fill in all fields.");
    return;
  }

  const totalSeats = Number(editForm.total_seats);
  const cost = Number(editForm.cost);
  const usedSeats = Number(editingLicense.used_seats || 0);

  if (
    !Number.isInteger(totalSeats) ||
    totalSeats <= 0
  ) {
    setEditError("Total seats must be a positive whole number.");
    return;
  }

  if (totalSeats < usedSeats) {
    setEditError(
      `Total seats cannot be less than ${usedSeats} currently allocated seats.`
    );
    return;
  }

  if (!Number.isFinite(cost) || cost < 0) {
    setEditError("Cost must be a valid non-negative number.");
    return;
  }

  try {
    setEditLoading(true);

    const payload = {
      software_name: editForm.software_name.trim(),
      vendor: editForm.vendor.trim(),
      total_seats: totalSeats,
      cost,
      expiry_date: editForm.expiry_date
    };

    await api.put(
      `/licenses/${editingLicense.id}`,
      payload
    );

    setEditingLicense(null);
    setMessage("License updated successfully.");

    await fetchData();

  } catch (err) {
    setEditError(
      err.response?.data?.message ||
      "Unable to update license."
    );
  } finally {
    setEditLoading(false);
  }
};

  const handleEmployeeChange = (licenseId, employeeId) => {
    setSelectedEmployees((previous) => ({
      ...previous,
      [licenseId]: employeeId
    }));
  };

  const handleAssign = async (licenseId) => {
    const employeeId = selectedEmployees[licenseId];

    if (!employeeId) {
      setError("Please select an employee before allocating a seat.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.post(`/licenses/${licenseId}/assign`, {
        employee_id: Number(employeeId)
      });

      setMessage("License seat allocated successfully.");

      setSelectedEmployees((previous) => ({
        ...previous,
        [licenseId]: ""
      }));

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to allocate license seat."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRelease = async (licenseId) => {
    const employeeId = selectedEmployees[licenseId];

    if (!employeeId) {
      setError("Select the employee whose license seat you want to release.");
      return;
    }

    if (!window.confirm("Are you sure you want to release this license seat?")) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setMessage("");

      await api.post(`/licenses/${licenseId}/release`, {
        employee_id: Number(employeeId)
      });

      setMessage("License seat released successfully.");

      setSelectedEmployees((previous) => ({
        ...previous,
        [licenseId]: ""
      }));

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to release license seat."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const getStatusClass = (status) => {
    if (status === "ACTIVE") return "status-available";
    if (status === "RETIRED") return "status-retired";
    if (status === "EXPIRED") return "status-lost";
    return "";
  };

  const filteredLicenses = licenses.filter((license) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (license.software_name || "").toLowerCase().includes(searchText) ||
      (license.vendor || "").toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "ALL" ||
      license.current_status === statusFilter ||
      license.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="app-layout">
      <Navbar />

      <div className="main-layout">
        <Sidebar />

        <main className="page-content">

          <div className="page-heading">
            <div>
              <h2>Software Licenses</h2>
              <p>
                Manage software licenses and employee allocations.
              </p>
            </div>

            <Link
              to="/admin/licenses/add"
              className="primary-button"
            >
              + Add License
            </Link>
          </div>

          {error && (
            <div className="error-message">{error}</div>
          )}

          {message && (
            <div className="success-message">{message}</div>
          )}

          <div className="filter-container">
            <input
              type="text"
              placeholder="Search software or vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="RETIRED">Retired</option>
              <option value="EXPIRED">Expired</option>
            </select>

            <button
              className="refresh-button"
              onClick={fetchData}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="loading-message">
              Loading licenses...
            </p>
          ) : filteredLicenses.length === 0 ? (
            <p className="empty-message">
              No licenses found.
            </p>
          ) : (
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Software</th>
                    <th>Vendor</th>
                    <th>Total Seats</th>
                    <th>Used Seats</th>
                    <th>Available Seats</th>
                    <th>Expiry Date</th>
                    <th>Status</th>
                    <th>Employee</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLicenses.map((license) => (
                    <tr key={license.id}>
                      <td>{license.software_name}</td>
                      <td>{license.vendor}</td>
                      <td>{license.total_seats}</td>
                      <td>{license.used_seats ?? 0}</td>
                      <td>{license.available_seats ?? 0}</td>
                      <td>{formatDate(license.expiry_date)}</td>

                      <td>
                        <span
                          className={`status-badge ${getStatusClass(
                            license.current_status || license.status
                          )}`}
                        >
                          {license.current_status || license.status}
                        </span>
                      </td>

                      <td>
                        <select
                          value={selectedEmployees[license.id] || ""}
                          onChange={(e) =>
                            handleEmployeeChange(license.id, e.target.value)
                          }
                        >
                          <option value="">Select employee</option>

                          {employees
                            .filter((employee) => Boolean(employee.is_active))
                            .map((employee) => (
                              <option
                                key={employee.id}
                                value={employee.id}
                              >
                                {employee.name}
                              </option>
                            ))}
                        </select>
                      </td>

                      <td>
                        <div className="action-buttons">
                          <button
                            className="secondary-button"
                            disabled={actionLoading || editLoading}
                            onClick={() => handleEditClick(license)}
                          >
                            Edit
                          </button>
                          <button
                            className="primary-button"
                            disabled={
                              actionLoading ||
                              (license.current_status || license.status) !== "ACTIVE" ||
                              Number(license.available_seats) <= 0
                            }
                            onClick={() => handleAssign(license.id)}
                          >
                            Allocate
                          </button>

                          <button
                            className="secondary-button"
                            disabled={actionLoading}
                            onClick={() => handleRelease(license.id)}
                          >
                            Release
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (
            <p className="result-count">
              Showing {filteredLicenses.length} of {licenses.length} licenses
            </p>
          )}

{editingLicense && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0, 0, 0, 0.5)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 1000,
      padding: "20px"
    }}
  >
    <div
      className="form-container"
      style={{
        width: "100%",
        maxWidth: "700px",
        maxHeight: "90vh",
        overflowY: "auto",
        background: "white"
      }}
    >
      <h2>Edit Software License</h2>

      <form onSubmit={handleEditSubmit}>
        <div className="form-grid">

          <div className="form-group">
            <label>Software Name</label>
            <input
              type="text"
              name="software_name"
              value={editForm.software_name}
              onChange={handleEditChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Vendor</label>
            <input
              type="text"
              name="vendor"
              value={editForm.vendor}
              onChange={handleEditChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Total Seats</label>
            <input
              type="number"
              name="total_seats"
              min={Math.max(1, Number(editingLicense.used_seats || 0))}
              step="1"
              value={editForm.total_seats}
              onChange={handleEditChange}
              required
            />
            <small>
              Currently allocated: {editingLicense.used_seats || 0}
            </small>
          </div>

          <div className="form-group">
            <label>Total License Cost (₹)</label>
            <input
              type="number"
              name="cost"
              min="0"
              step="0.01"
              value={editForm.cost}
              onChange={handleEditChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Expiry Date</label>
            <input
              type="date"
              name="expiry_date"
              value={editForm.expiry_date}
              onChange={handleEditChange}
              required
            />
          </div>

        </div>

        {editError && (
          <div className="error-message">
            {editError}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => setEditingLicense(null)}
            disabled={editLoading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={editLoading}
          >
            {editLoading ? "Updating..." : "Update License"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}


        </main>
      </div>
    </div>
  );
}

export default Licenses;
