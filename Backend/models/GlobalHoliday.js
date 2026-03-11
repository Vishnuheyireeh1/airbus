const mongoose = require("mongoose");

const GlobalHolidaySchema = new mongoose.Schema({
  monthKey: { type: String, required: true },
  dayNum: { type: Number, required: true },
  label: { type: String, required: true }
});

module.exports = mongoose.model("GlobalHoliday", GlobalHolidaySchema);