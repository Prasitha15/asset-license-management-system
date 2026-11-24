
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import api from "../../services/api";

import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";

const AddAsset = () => {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        asset_tag: "",
        type: "",
        brand: "",
        model: "",
        serial_number: "",
        purchase_date: "",
        cost: "",
        warranty_expiry: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");

    // Update form values
    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));

    };

    // Validate form before sending to backend
    const validateForm = () => {

        const {
            asset_tag,
            type,
            brand,
            model,
            serial_number,
            purchase_date,
            cost,
            warranty_expiry
        } = formData;

        if (
            !asset_tag.trim() ||
            !type.trim() ||
            !brand.trim() ||
            !model.trim() ||
            !serial_number.trim() ||
            !purchase_date ||
            cost === "" ||
            !warranty_expiry
        ) {
            return "Please fill in all fields.";
        }

        if (Number(cost) < 0 || !Number.isFinite(Number(cost))) {
            return "Cost must be a valid non-negative number.";
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const purchaseDate = new Date(`${purchase_date}T00:00:00`);
        const warrantyDate = new Date(`${warranty_expiry}T00:00:00`);

        if (purchaseDate > today) {
            return "Purchase date cannot be in the future.";
        }

        if (warrantyDate < purchaseDate) {
            return "Warranty expiry cannot be before purchase date.";
        }

        return "";

    };

    // Submit new asset
    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        try {

            setLoading(true);

            const assetData = {
                ...formData,
                cost: Number(formData.cost)
            };

            const response = await api.post("/assets", assetData);

            setSuccess(
                response.data.message || "Asset added successfully."
            );

            // Navigate to asset list after successful creation
            setTimeout(() => {
                navigate("/admin/assets");
            }, 1000);

        } catch (error) {

            console.error("Add asset error:", error);

            setError(
                error.response?.data?.message ||
                "Unable to add asset. Please try again."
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
                            <h1>Add Hardware Asset</h1>

                            <p>
                                Register a new company hardware asset.
                            </p>
                        </div>

                        <Link
                            to="/admin/assets"
                            className="secondary-button"
                        >
                            Back to Assets
                        </Link>

                    </div>

                    <div className="form-container">

                        <form onSubmit={handleSubmit}>

                            <div className="form-grid">

                                {/* Asset Tag */}

                                <div className="form-group">

                                    <label>Asset Tag *</label>

                                    <input
                                        type="text"
                                        name="asset_tag"
                                        placeholder="Example: LAP-001"
                                        value={formData.asset_tag}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                                {/* Asset Type */}

                                <div className="form-group">

                                    <label>Asset Type *</label>

                                    <input
                                        type="text"
                                        name="type"
                                        placeholder="Example: Laptop"
                                        value={formData.type}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                                {/* Brand */}

                                <div className="form-group">

                                    <label>Brand *</label>

                                    <input
                                        type="text"
                                        name="brand"
                                        placeholder="Example: Dell"
                                        value={formData.brand}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                                {/* Model */}

                                <div className="form-group">

                                    <label>Model *</label>

                                    <input
                                        type="text"
                                        name="model"
                                        placeholder="Example: Latitude 5420"
                                        value={formData.model}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                                {/* Serial Number */}

                                <div className="form-group">

                                    <label>Serial Number *</label>

                                    <input
                                        type="text"
                                        name="serial_number"
                                        placeholder="Enter serial number"
                                        value={formData.serial_number}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                                {/* Purchase Date */}

                                <div className="form-group">

                                    <label>Purchase Date *</label>

                                    <input
                                        type="date"
                                        name="purchase_date"
                                        value={formData.purchase_date}
                                        onChange={handleChange}
                                        max={new Date().toLocaleDateString("en-CA")}
                                        required
                                    />

                                </div>

                                {/* Cost */}

                                <div className="form-group">

                                    <label>Purchase Cost (₹) *</label>

                                    <input
                                        type="number"
                                        name="cost"
                                        placeholder="Enter purchase cost"
                                        min="0"
                                        step="0.01"
                                        value={formData.cost}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                                {/* Warranty Expiry */}

                                <div className="form-group">

                                    <label>Warranty Expiry *</label>

                                    <input
                                        type="date"
                                        name="warranty_expiry"
                                        value={formData.warranty_expiry}
                                        onChange={handleChange}
                                        min={formData.purchase_date || undefined}
                                        required
                                    />

                                </div>

                            </div>

                            {/* Error message */}

                            {error && (

                                <div className="error-message">
                                    {error}
                                </div>

                            )}

                            {/* Success message */}

                            {success && (

                                <div className="success-message">
                                    {success}
                                </div>

                            )}

                            {/* Form buttons */}

                            <div className="form-actions">

                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => navigate("/admin/assets")}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="primary-button"
                                    disabled={loading}
                                >
                                    {loading ? "Saving..." : "Add Asset"}
                                </button>

                            </div>

                        </form>

                    </div>

                </main>

            </div>

        </div>

    );

};

export default AddAsset;
