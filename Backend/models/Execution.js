// models/Execution.js
const mongoose = require("mongoose");

const executionSchema = new mongoose.Schema({
  // User Info (Auto-filled from Login/Session)
  name: String,
  email: String,
  siglum: String, 
  airbusResponsiblePerson: String,
  adminName: String, // Storing the name for easy display
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdUnderAdminId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // 
  // models/Execution.js
previousAdminIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

  // Task Details
  userStory: { type: String, required: true },
  status: { type: String, default: "Yet to Start" },
  billingMonth: String, // Store as "March 2026"
  
  // Metrics
  estSP: { type: Number, default: 0 },
  actSP: { type: Number, default: 0 },
  bugs: { type: Number, default: 0 },
  ftr: { type: Number, default: 0 },
  otd: { type: Number, default: 0 },

  // Dates
  startDate: Date,
  expDelivery: { type: Date, required: true }, 
  actDelivery: Date,

  // Admin Controls
  adminComment: { type: String, default: "" }, 
  accepter: { type: String, enum: ["Pending", "Accepted", "Declined"], default: "Pending" },
  acceptedAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model("Execution", executionSchema);