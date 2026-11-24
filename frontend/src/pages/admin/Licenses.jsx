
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

        </main>
      </div>
    </div>
  );
}

export default Licenses;
