const mongoose = require("mongoose");

const AttendanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  monthKey: { type: String, required: true }, // "2026-03"
  days: {
    type: Map,
    of: {
      morning: { type: String, default: "" },
      evening: { type: String, default: "" },
      isHoliday: { type: Boolean, default: false },
      holidayLabel: { type: String, default: "" }
    }
  }
});

module.exports = mongoose.model("Attendance", AttendanceSchema);