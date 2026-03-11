const express = require("express");
const router = express.Router();
const { 
  getAttendance, updateAttendanceDay, setHoliday, removeHoliday, getSummary 
} = require("../controllers/attendanceController");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);
router.get("/summary", getSummary);
router.get("/", getAttendance);
router.patch("/update-day", updateAttendanceDay);
router.post("/holiday", setHoliday);
router.post("/holiday/remove", removeHoliday); // New endpoint

module.exports = router;