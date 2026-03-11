const Attendance = require("../models/Attendance");
const User = require("../models/Users");
const GlobalHoliday = require("../models/GlobalHoliday");

const CODES = {
  'WO': 0.5, 'WH': 0.5, 'WC': 0.5, 'BC': 0.5, 'PB': 0.5, 'LC': 0.5,
  'L': -0.5, 'WX': 0.5, 'W3': 0.375, 'WQ': 0.25, 'W1': 0.125, 'PH': 0
};

// 1. Get Summary for Team View
exports.getSummary = async (req, res) => {
  try {
    const { monthKey } = req.query;
    let query = {};
    
    if (req.user.role === 'ADMIN') {
      // Ensure we are only looking for users assigned to THIS admin
      query = { adminId: req.user.id };
    } else if (req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const users = await User.find(query).select("name role siglum");
    
    // Safety check: if no users found for this admin, return empty array immediately
    if (!users.length) return res.json([]);

    const attendanceRecords = await Attendance.find({ monthKey });

    const summary = users.map(u => {
      // FIX: Added 'r.userId &&' to skip null/undefined check
      const record = attendanceRecords.find(r => 
        r.userId && r.userId.toString() === u._id.toString()
      );
      
      let total = 0;
      if (record && record.days) {
        const daysObj = record.days instanceof Map ? Object.fromEntries(record.days) : record.days;
        Object.values(daysObj).forEach(day => {
          total += (CODES[day.morning] || 0) + (CODES[day.evening] || 0);
        });
      }

      return { 
        id: u._id, 
        name: u.name, 
        role: u.role, 
        siglum: u.siglum, 
        totalMarks: total 
      };
    });

    res.json(summary);
  } catch (err) { 
    console.error("Summary Error:", err);
    res.status(500).json({ error: "Internal Server Error" }); 
  }
};


// 2. Get Single User Attendance (Merged with Global Holidays)
exports.getAttendance = async (req, res) => {
  try {
    const { userId, monthKey } = req.query;
    const targetId = userId || req.user.id;

    let record = await Attendance.findOne({ userId: targetId, monthKey }).lean();
    if (!record) record = { userId: targetId, monthKey, days: {} };

    // Inject Global Holidays
    const globals = await GlobalHoliday.find({ monthKey });
    globals.forEach(g => {
      record.days[g.dayNum] = {
        morning: 'PH',
        evening: 'PH',
        isHoliday: true,
        holidayLabel: g.label
      };
    });

    res.json(record);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// 3. Update Day
exports.updateAttendanceDay = async (req, res) => {
  try {
    const { userId, monthKey, dayNum, morning, evening } = req.body;
    const targetId = userId || req.user.id;

    const update = {
      [`days.${dayNum}.morning`]: morning,
      [`days.${dayNum}.evening`]: evening,
      [`days.${dayNum}.isHoliday`]: false
    };

    const result = await Attendance.findOneAndUpdate(
      { userId: targetId, monthKey },
      { $set: update },
      { upsert: true, new: true }
    );
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// 4. Set Global Holiday (Super Admin)
exports.setHoliday = async (req, res) => {
  try {
    const { monthKey, dayNum, label } = req.body;
    await GlobalHoliday.findOneAndUpdate({ monthKey, dayNum }, { label }, { upsert: true });
    
    // Force update all existing records for this month to show the holiday
    await Attendance.updateMany(
      { monthKey },
      { $set: { [`days.${dayNum}`]: { morning: 'PH', evening: 'PH', isHoliday: true, holidayLabel: label } } }
    );
    res.json({ message: "Global holiday set" });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// 5. Remove Global Holiday
exports.removeHoliday = async (req, res) => {
  try {
    const { monthKey, dayNum } = req.body;
    await GlobalHoliday.deleteOne({ monthKey, dayNum });
    await Attendance.updateMany({ monthKey }, { $unset: { [`days.${dayNum}`]: "" } });
    res.json({ message: "Global holiday removed" });
  } catch (err) { res.status(500).json({ error: err.message }); }
};