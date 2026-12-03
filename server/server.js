
// Load environment variables
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const dns = require("dns");

// Database connection
const connectDB = require("./config/db");

// Import routes
const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const visitNoteRoutes = require("./routes/visitNoteRoutes");

// DNS configuration
dns.setServers(["1.1.1.1", "8.8.8.8"]);

// Initialize Express app
const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors({
    origin: process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",")
        : true,
    credentials: true
}));
app.use(express.json());

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

app.use("/api/appointments", appointmentRoutes);

app.use("/api/visit-notes", visitNoteRoutes);

// ==========================================
// ROOT ROUTE
// ==========================================

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Clinic Appointment Scheduling System API is running"
    });
});

// ==========================================
// INVALID ROUTE HANDLER
// ==========================================

app.use((req, res) => {
    res.status(404).json({
        message: "API route not found"
    });
});

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
    try {
        // Connect MongoDB before starting server
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
