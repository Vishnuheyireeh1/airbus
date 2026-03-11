const Execution = require("../models/Execution");
const User = require("../models/Users");

exports.createExecution = async (req, res) => {
  try {
    const userId = req.user.id; 
    const currentUser = await User.findById(userId);
    if (!currentUser) return res.status(404).json({ message: "User not found" });

    const { name, email, role, siglum, airbusResponsiblePerson, adminId } = currentUser;

    // 1. Initialize finalData with common fields
    let finalData = {
      ...req.body,
      name,
      email,
      userId: userId,
      accepter: "Pending"
    };

    // 2. Setup logic based on Role
    if (role === "SUPER_ADMIN") {
      finalData.siglum = "MASTER"; 
      finalData.airbusResponsiblePerson = "N/A";
      finalData.adminName = "SUPER_ADMIN";
      finalData.adminId = userId; 
      finalData.createdUnderAdminId = userId; // Self-managed
    } 
    else if (role === "ADMIN") {
      finalData.siglum = siglum || "N/A";
      finalData.airbusResponsiblePerson = airbusResponsiblePerson || "N/A";
      finalData.adminName = name;
      finalData.adminId = userId;
      finalData.createdUnderAdminId = userId; // Admins manage themselves
      finalData.previousAdminIds = [adminId];
    } 
    else {
      // END_USER logic
      finalData.siglum = siglum;
      finalData.airbusResponsiblePerson = airbusResponsiblePerson;
      finalData.adminId = adminId;
      finalData.createdUnderAdminId = adminId; // CRITICAL: This links it to Admin 1 permanently

      if (adminId) {
        // Correctly fetch the admin document FIRST
        const adminDoc = await User.findById(adminId);
        finalData.adminName = adminDoc ? adminDoc.name : "Unassigned";
      } else {
        finalData.adminName = "Unassigned";
      }
    }

    // 3. Save to Database
    const execution = new Execution(finalData);
    await execution.save();

    res.status(201).json({ 
      message: "Execution recorded successfully!", 
      execution 
    });

  } catch (error) {
    console.error("Create Error:", error);
    res.status(500).json({ 
      message: "Server Error: Could not save record", 
      error: error.message 
    });
  }
};


// 2. GET: Filters data based on Role
// ✅ CORRECTED getExecutions
exports.getExecutions = async (req, res) => {
  try {
    const { role, id } = req.user;

    if (role === "SUPER_ADMIN") {
      return res.json(await Execution.find({}).sort({ createdAt: -1 }));
    } 
    
if (role === "ADMIN") {
  const data = await Execution.find({
    $or: [
      { adminId: id },                // I am the current Admin (Admin 3)
      { createdUnderAdminId: id },    // I was the Admin when this was born (Admin 1)
      { previousAdminIds: id },       // I was added to the chain later (Admin 2)
      { userId: id }                  // My own records
    ]
  }).sort({ createdAt: -1 });
  return res.json(data);
}

    // END_USER logic...
    const data = await Execution.find({ userId: id }).sort({ createdAt: -1 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Fetch failed" });
  }
};


exports.updateExecution = async (req, res) => {
  try {
    const execution = await Execution.findById(req.params.id);
    if (!execution) return res.status(404).json({ message: "Record not found" });

    // 🔒 THE LOCK: If already Accepted, END_USER cannot touch it
    if (req.user.role === "END_USER" && execution.accepter === "Accepted") {
      return res.status(403).json({ message: "This record is locked. Contact Admin for changes." });
    }

    // Security: Filter out admin-only fields if user is END_USER
    const updates = { ...req.body };
    if (req.user.role === "END_USER") {
      delete updates.adminComment;
      delete updates.accepter;
      delete updates.acceptedAt;
    }

    const updatedDoc = await Execution.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    );

    res.json(updatedDoc);
  } catch (error) {
    res.status(500).json({ message: "Update failed", error: error.message });
  }
};







// 4. APPROVE: Separate route for Super Admin only
exports.updateApprovalStatus = async (req, res) => {
  try {
    if (req.user.role !== "SUPER_ADMIN") {
      return res.status(403).json({ message: "Only Super Admin can approve!" });
    }

    const updateData = { accepter: req.body.accepter };

    // BRUH: If status is being changed to Accepted, set the date
    if (req.body.accepter === "Accepted") {
      updateData.acceptedAt = new Date();
    } else {
      updateData.acceptedAt = null; // Clear if moved back to Pending/Declined
    }

    const execution = await Execution.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { new: true }
    );
    res.json({ message: "Status Updated", execution });
  } catch (error) {
    res.status(500).json({ message: "Update failed" });
  }
};


// DELETE: Restricted to ADMIN and SUPER_ADMIN
exports.deleteExecution = async (req, res) => {
  try {
    const { role } = req.user;

    // 🛡️ Role Guard: Only Admin and Super Admin can delete
    if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
      return res.status(403).json({ 
        message: "Access Denied: You do not have permission to delete records." 
      });
    }

    const execution = await Execution.findByIdAndDelete(req.params.id);

    if (!execution) {
      return res.status(404).json({ message: "Record not found" });
    }

    res.json({ message: "Record deleted successfully", id: req.params.id });
  } catch (error) {
    console.error("Delete Error:", error);
    res.status(500).json({ message: "Delete failed", error: error.message });
  }
};