const express = require("express");
const router = express.Router();

const { 
    createExecution, 
    getExecutions, 
    updateApprovalStatus, 
    updateExecution,
    deleteExecution
} = require("../controllers/executionController");

const authMiddleware = require("../middleware/authMiddleware");

// 1. All routes require a logged-in user
router.use(authMiddleware);

// 2. CREATE: Any authenticated user can create
router.post("/create", createExecution);

// 3. READ: Logic inside controller handles Role filtering (Super Admin vs Admin vs User)
router.get("/get", getExecutions);

// 4. APPROVE: This should ideally be restricted
// Even though you have a check inside the controller, 
// placing specialized routes first is best practice.
router.put("/approve/:id", updateApprovalStatus);

// 5. UPDATE: General update (includes the 'Lock' logic for End Users)
router.put("/:id", updateExecution);


// 6. DELETE (Admin/Super Admin only check is inside controller)
router.delete("/:id", deleteExecution);
module.exports = router;