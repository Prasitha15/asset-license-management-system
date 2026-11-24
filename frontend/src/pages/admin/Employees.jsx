
import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/employees");
      const data = response.data.employees || response.data;

      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load employees."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (formData.password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    try {
      setSaving(true);

      await api.post("/employees", formData);

      setMessage("Employee account created successfully.");

      setFormData({
        name: "",
        email: "",
        password: ""
      });

      await fetchEmployees();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create employee account."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (employeeId) => {
    if (
      !window.confirm(
        "Are you sure you want to deactivate this employee? Their active license seats will be released and their assigned assets will be added to pending recovery."
      )
    ) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await api.patch(`/employees/${employeeId}/deactivate`);

      setMessage(
        "Employee deactivated. Check Pending Recovery for their assigned assets."
      );

      await fetchEmployees();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to deactivate employee."
      );
    }
  };

  const filteredEmployees = employees.filter((employee) => {
    const searchText = search.toLowerCase();

    return (
      (employee.name || "").toLowerCase().includes(searchText) ||
      (employee.email || "").toLowerCase().includes(searchText)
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
              <h2>Employee Management</h2>
              <p>Create and manage employee accounts.</p>
            </div>

            <button className="refresh-button" onClick={fetchEmployees}>
              Refresh
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}
          {message && <div className="success-message">{message}</div>}

          <section className="details-section">
            <h3>Create Employee Account</h3>

            <form onSubmit={handleCreateEmployee}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Employee Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter employee name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="employee@example.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Temporary Password</label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="At least 12 characters"
                    minLength="12"
                    required
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving ? "Creating..." : "Create Employee"}
                </button>
              </div>
            </form>
          </section>

          <section className="details-section">
            <h3>Employee List</h3>

            <div className="filter-container">
              <input
                type="text"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {loading ? (
              <p className="loading-message">Loading employees...</p>
            ) : filteredEmployees.length === 0 ? (
              <p className="empty-message">No employees found.</p>
            ) : (
              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Assigned Assets</th>
                      <th>Active Licenses</th>
                      <th>Account Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredEmployees.map((employee) => (
                      <tr key={employee.id}>
                        <td>{employee.id}</td>
                        <td>{employee.name}</td>
                        <td>{employee.email}</td>
                        <td>
                          {employee.assigned_assets ??
                            employee.assigned_asset_count ?? 0}
                        </td>
                        <td>
                          {employee.assigned_licenses ??
                            employee.active_license_count ?? 0}
                        </td>

                        <td>
                          <span
                            className={`status-badge ${
                              employee.is_active
                                ? "status-available"
                                : "status-retired"
                            }`}
                          >
                            {employee.is_active ? "ACTIVE" : "INACTIVE"}
                          </span>
                        </td>

                        <td>
                          {employee.is_active ? (
                            <button
                              className="danger-button"
                              onClick={() => handleDeactivate(employee.id)}
                            >
                              Deactivate
                            </button>
                          ) : (
                            <span>Deactivated</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && (
              <p className="result-count">
                Showing {filteredEmployees.length} of {employees.length} employees
              </p>
            )}
          </section>
        </main>
      </div>
    </div>
  );

}

export default Employees;
