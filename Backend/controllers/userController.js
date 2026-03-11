const User = require("../models/Users");
const bcrypt = require("bcryptjs");
const Execution = require("../models/Execution"); 

// CREATE USER
exports.createUser = async (req, res) => {
  try {
    const { 
      name, airbusPrefix, sopraPrefix, password, role, adminId, siglum, 
      airbusResponsiblePerson, jobRole, primarySkill, secondarySkill, 
      onboardingDate, airbusId, employmentNo, 
      sopraJoiningDate, airbusJoiningDate, lastWorkingDate, 
      workingStatus, loginIdentityType 
    } = req.body;

    const airbusEmail = `${airbusPrefix}@airbus.com`;
    const sopraEmail = sopraPrefix ? `${sopraPrefix}@soprasteria.com` : null;

    // Determine which email to use as the unique login key
    const loginEmail = loginIdentityType === "SOPRA" ? sopraEmail : airbusEmail;

    const existingUser = await User.findOne({ email: loginEmail });
    if (existingUser) return res.status(400).json({ message: "Login Identity (Email) already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,  
      email: loginEmail, // This is the field used for Passport/JWT login
      airbusEmail,      // Secondary storage for reference
      sopraSteriaEmail: sopraEmail,
      loginIdentityType: loginIdentityType || "AIRBUS",
      password: hashedPassword,
      role: role || "END_USER",
      status: "Active",
      workingStatus: workingStatus || "Active",
      adminId: adminId || null,
      siglum,
      airbusResponsiblePerson,
      jobRole,
      primarySkill,
      secondarySkill,
      onboardingDate,
      sopraJoiningDate,
      airbusJoiningDate,
      lastWorkingDate,
      airbusId,
      employmentNo
    });

    await user.save();
    res.status(201).json({ message: "User created successfully", user });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};


exports.bulkCreateUsers = async (req, res) => {
  try {
    const { users } = req.body; // Expecting an array of user objects
    const results = { created: 0, skipped: 0, errors: [] };

    for (const userData of users) {
      try {
        const airbusEmail = `${userData.airbusPrefix}@airbus.com`;
        const sopraEmail = userData.sopraPrefix ? `${userData.sopraPrefix}@soprasteria.com` : null;
        const loginEmail = userData.loginIdentityType === "SOPRA" ? sopraEmail : airbusEmail;

        // Check if user exists
        const existingUser = await User.findOne({ email: loginEmail });
        if (existingUser) {
          results.skipped++;
          continue;
        }

        const hashedPassword = await bcrypt.hash(userData.password.toString(), 10);

        const user = new User({
          ...userData,
          email: loginEmail,
          airbusEmail,
          sopraSteriaEmail: sopraEmail,
          password: hashedPassword,
          isFirstLogin: true
        });

        await user.save();
        results.created++;
      } catch (err) {
        results.errors.push({ name: userData.name, error: err.message });
      }
    }

    res.status(201).json({ 
      message: `Bulk upload complete. Created: ${results.created}, Skipped: ${results.skipped}`,
      results 
    });
  } catch (error) {
    res.status(500).json({ message: "Bulk upload failed", error: error.message });
  }
};


// NEW: CHANGE ROLE (Swap between ADMIN and END_USER)
exports.changeUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { newRole } = req.body; // Expecting "ADMIN" or "END_USER"

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.role = newRole;
    await user.save();

    res.json({ message: `Role changed to ${newRole} successfully`, user });
  } catch (error) {
    res.status(500).json({ message: "Role change failed", error: error.message });
  }
};

// NEW: RESET PASSWORD (User can change their own password)
exports.resetPassword = async (req, res) => {
  try {
    const { existingPassword, newPassword, confirmNewPassword } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(existingPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: "Current password incorrect" });

    if (newPassword !== confirmNewPassword) return res.status(400).json({ message: "Passwords do not match" });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    
    // KEY CHANGE: Set first login to false
    user.isFirstLogin = false; 
    
    await user.save();

    res.json({ message: "Password updated successfully!", isFirstLogin: false });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// NEW: UPDATE ADMIN (Assign or change the admin of an end-user later)
exports.updateUserAdmin = async (req, res) => {
  try {
    const { userId, newAdminId } = req.body;
    const user = await User.findById(userId);
    const newAdmin = await User.findById(newAdminId);

    if (!user || !newAdmin) return res.status(404).json({ message: "User/Admin not found" });

    // 1. Update User's current Admin
    user.adminId = newAdminId;
    await user.save();

    // 2. The "Legacy Chain" Update
    // $addToSet adds the NEW admin to the list of people who can see these records
    // but it DOES NOT remove the old admins from that list.
    await Execution.updateMany(
      { userId: userId },
      { 
        $set: { 
          adminId: newAdminId, 
          adminName: newAdmin.name 
        },
        $addToSet: { previousAdminIds: newAdminId } 
      }
    );

    res.json({ message: `User moved to ${newAdmin.name}. All previous admins still have access.` });
  } catch (error) {
    res.status(500).json({ message: "Update failed", error: error.message });
  }
};



// --- EXISTING APIS (KEPT AS IS) ---

exports.getUsers = async (req, res) => {
  try {
    // We use $in to grab only the specific roles you want
    const users = await User.find({ 
      role: { $in: ["ADMIN", "END_USER"] } 
    })
    .select("-password") 
    .sort({ createdAt: -1 });

    res.json({ 
      message: "Users fetched successfully", 
      users 
    });
  } catch (error) {
    res.status(500).json({ 
      message: "Server Error", 
      error: error.message 
    });
  }
};


exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.status = user.status === "Active" ? "Inactive" : "Active";
    await user.save();

    res.json({ success: true, status: user.status });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "User deleted forever, bruh" });
  } catch (error) {
    res.status(500).json({ message: "Delete failed" });
  }
};

// controller.js (Update User Logic)
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Handle email identity logic if prefixes are changed
    if (updates.airbusPrefix) updates.airbusEmail = `${updates.airbusPrefix}@airbus.com`;
    if (updates.sopraPrefix) updates.sopraSteriaEmail = `${updates.sopraPrefix}@soprasteria.com`;
    
    // Set the login email based on preference
    updates.email = updates.loginIdentityType === "SOPRA" ? updates.sopraSteriaEmail : updates.airbusEmail;

    const user = await User.findByIdAndUpdate(id, updates, { new: true });
    res.json({ message: "Updated successfully", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};