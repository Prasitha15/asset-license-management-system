
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
 
const { testConnection } = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const assetRoutes = require("./routes/assetRoutes");
const licenseRoutes = require("./routes/licenseRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const alertRoutes = require("./routes/alertRoutes");
const auditRoutes = require("./routes/auditRoutes");
const issueRoutes = require("./routes/issueRoutes");

const app = express();

// Middleware
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Basic CSRF origin check
app.use((req, res, next) => {
    const methods = ["POST", "PUT", "PATCH", "DELETE"];

    if (methods.includes(req.method)) {
        const origin = req.get("Origin");

        if (
            origin &&
            origin !== "http://localhost:5173"
        ) {
            return res.status(403).json({
                message: "Invalid request origin"
            });
        }
    }

    next();
});

// Home route
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Asset Management API is running"
    });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/licenses", licenseRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/issues", issueRoutes);
// Unknown API route
app.use((req, res) => {
    res.status(404).json({
        message: "API endpoint not found"
    });
});

// Start server
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await testConnection();

        app.listen(PORT, () => {
            console.log(
                `Server running on http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error("Server startup failed.");
        process.exit(1);
    }
}

startServer();
