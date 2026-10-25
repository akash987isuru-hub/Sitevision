const bcrypt = require("bcryptjs");
require("dotenv").config();

const db = require("./config/db");

const seedAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before seeding the admin account.");
    }

    const admin = {
      fullName: "SiteVision Admin",
      email,
      password,
      role: "admin",
    };

    const passwordHash = await bcrypt.hash(admin.password, 10);

    const [existingAdmin] = await db.query(
      "SELECT id FROM users WHERE email = ?",
      [admin.email],
    );

    if (existingAdmin.length > 0) {
      await db.query(
        `UPDATE users 
         SET full_name = ?, password_hash = ?, role = ?, status = 'active'
         WHERE email = ?`,
        [admin.fullName, passwordHash, admin.role, admin.email],
      );

      console.log("Admin account updated successfully.");
    } else {
      await db.query(
        `INSERT INTO users 
         (full_name, email, password_hash, role, status)
         VALUES (?, ?, ?, ?, 'active')`,
        [admin.fullName, admin.email, passwordHash, admin.role],
      );

      console.log("Admin account created successfully.");
    }

    console.log("Admin Email:", admin.email);

    process.exit(0);
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exit(1);
  }
};

seedAdmin();
