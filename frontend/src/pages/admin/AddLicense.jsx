
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function AddLicense() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    software_name: "",
    vendor: "",
    total_seats: "",
    cost: "",
    expiry_date: ""
  });

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (
      !formData.software_name.trim() ||
      !formData.vendor.trim() ||
      !formData.total_seats ||
      formData.cost === "" ||
      !formData.expiry_date
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (
      Number(formData.total_seats) <= 0 ||
      !Number.isInteger(Number(formData.total_seats))
    ) {
      setError("Total seats must be a positive whole number.");
      return;
    }

    if (Number(formData.cost) < 0) {
      setError("Cost cannot be negative.");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        software_name: formData.software_name.trim(),
        vendor: formData.vendor.trim(),
        total_seats: Number(formData.total_seats),
        cost: Number(formData.cost),
        expiry_date: formData.expiry_date
      };

      await api.post("/licenses", payload);

      setMessage("License added successfully.");

      setTimeout(() => {
        navigate("/admin/licenses");
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to add license. Please try again."
      );
    } finally {
      setLoading(false);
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
              <h2>Add Software License</h2>
              <p>
                Enter the software license information.
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={() => navigate("/admin/licenses")}
            >
              Back to Licenses
            </button>
          </div>

          {error && (
            <div className="error-message">{error}</div>
          )}

          {message && (
            <div className="success-message">{message}</div>
          )}

          <form
            className="form-container"
            onSubmit={handleSubmit}
          >
            <div className="form-grid">

              <div className="form-group">
                <label>Software Name</label>
                <input
                  type="text"
                  name="software_name"
                  value={formData.software_name}
                  onChange={handleChange}
                  placeholder="Example: Microsoft Office"
                  required
                />
              </div>

              <div className="form-group">
                <label>Vendor</label>
                <input
                  type="text"
                  name="vendor"
                  value={formData.vendor}
                  onChange={handleChange}
                  placeholder="Example: Microsoft"
                  required
                />
              </div>

              <div className="form-group">
                <label>Total Seats</label>
                <input
                  type="number"
                  name="total_seats"
                  value={formData.total_seats}
                  onChange={handleChange}
                  min="1"
                  step="1"
                  placeholder="Example: 25"
                  required
                />
              </div>

              <div className="form-group">
                <label>Total License Cost (₹)</label>
                <input
                  type="number"
                  name="cost"
                  value={formData.cost}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  placeholder="Example: 50000"
                  required
                />
              </div>

              <div className="form-group">
                <label>Expiry Date</label>
                <input
                  type="date"
                  name="expiry_date"
                  value={formData.expiry_date}
                  onChange={handleChange}
                  required
                />
              </div>

            </div>

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => navigate("/admin/licenses")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={loading}
              >
                {loading ? "Saving..." : "Add License"}
              </button>
            </div>
          </form>

        </main>
      </div>
    </div>
  );
}

export default AddLicense;
