const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const executionRoutes = require("./routes/executionRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");

// Super Admin creator
const createSuperAdmin = require("./utils/createSuperAdmin");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection + Super Admin Creation
connectDB().then(() => {
  createSuperAdmin();
});

// Test Route
app.get("/", (req, res) => {
  res.send("API Running...");
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/execution", executionRoutes);
app.use("/api/attendance", attendanceRoutes);

// Server Port
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});