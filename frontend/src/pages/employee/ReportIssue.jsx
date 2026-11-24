
import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../services/api";

function ReportIssue() {
  const [assets, setAssets] = useState([]);

  const [formData, setFormData] = useState({
    asset_id: "",
    issue_type: "",
    priority: "MEDIUM",
    description: ""
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!formData.asset_id) {
      setError("Please select an asset.");
      return;
    }

    if (!formData.issue_type) {
      setError("Please select the issue type.");
      return;
    }

    if (formData.description.trim().length < 10) {
      setError(
        "Please describe the issue in at least 10 characters."
      );
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/issues", {
        asset_id: Number(formData.asset_id),
        issue_type: formData.issue_type,
        priority: formData.priority,
        description: formData.description.trim()
      });

      setMessage("Your issue has been reported successfully.");

      setFormData({
        asset_id: "",
        issue_type: "",
        priority: "MEDIUM",
        description: ""
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit the issue report."
      );
    } finally {
      setSubmitting(false);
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
              <h2>Report an Issue</h2>
              <p>
                Report a problem with hardware assigned to you.
              </p>
            </div>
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

          {loading ? (
            <p className="loading-message">
              Loading your assigned assets...
            </p>
          ) : assets.length === 0 ? (
            <p className="empty-message">
              You do not have any assigned assets to report an issue for.
            </p>
          ) : (
            <form
              className="form-container"
              onSubmit={handleSubmit}
            >
              <div className="form-grid">

                <div className="form-group">
                  <label>Select Asset</label>

                  <select
                    name="asset_id"
                    value={formData.asset_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      Choose your asset
                    </option>

                    {assets.map((asset) => (
                      <option
                        key={asset.id}
                        value={asset.id}
                      >
                        {asset.asset_tag} - {asset.type} - {asset.brand}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Issue Type</label>

                  <select
                    name="issue_type"
                    value={formData.issue_type}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      Select issue type
                    </option>

                    <option value="HARDWARE">
                      Hardware Problem
                    </option>

                    <option value="SOFTWARE">
                      Software Problem
                    </option>

                    <option value="NETWORK">
                      Network Problem
                    </option>

                    <option value="DAMAGE">
                      Physical Damage
                    </option>

                    <option value="OTHER">
                      Other
                    </option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Priority</label>

                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Issue Description</label>

                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Explain the problem you are facing..."
                    rows="5"
                    minLength="10"
                    required
                  />
                </div>

              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Issue"}
                </button>
              </div>
            </form>
          )}

        </main>
      </div>
    </div>
  );
}

export default ReportIssue;
