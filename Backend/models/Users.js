// User.js (Model)
const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true }, // Login Identity
    airbusEmail: { type: String }, // Stored separately to allow identity switching
    sopraSteriaEmail: { type: String },
    loginIdentityType: { type: String, enum: ["AIRBUS", "SOPRA"], default: "AIRBUS" },
    password: { type: String, required: true },
    role: { type: String, enum: ["SUPER_ADMIN", "ADMIN", "END_USER"], default: "END_USER" },
    status: { type: String, default: "Active" }, // Account status
    workingStatus: { type: String, enum: ["Bench", "Active", "Released"], default: "Active" },
    siglum: { type: String },
    airbusResponsiblePerson: { type: String },
    jobRole: { type: String },
    primarySkill: { type: String },
    secondarySkill: { type: String },
    onboardingDate: { type: Date }, // Default general onboarding
    sopraJoiningDate: { type: Date },
    airbusJoiningDate: { type: Date },
    lastWorkingDate: { type: Date },
    airbusId: { type: String },
    employmentNo: { type: String },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    isFirstLogin: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);

