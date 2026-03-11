const User = require("../models/Users");
const bcrypt = require("bcryptjs");

const createSuperAdmin = async () => {
  try {

    const existingAdmin = await User.findOne({ role: "SUPER_ADMIN" });

    if (!existingAdmin) {

      const hashedPassword = await bcrypt.hash("super123", 10);

      const superAdmin = new User({
        name: "Super Admin",
        email: "superadmin@airbus.com",
        password: hashedPassword,
        role: "SUPER_ADMIN"
      });

      await superAdmin.save();

      console.log("Super Admin created");
    } else {
      console.log("Super Admin already exists");
    }

  } catch (error) {
    console.log(error);
  }
};

module.exports = createSuperAdmin;