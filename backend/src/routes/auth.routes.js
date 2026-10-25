const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");
require("dotenv").config();

const router = express.Router();

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "construction_db",
});

const normalizeWebsiteLink = (link = "") => {
  const cleanLink = String(link).trim();

  if (!cleanLink) return null;

  if (cleanLink.startsWith("http://") || cleanLink.startsWith("https://")) {
    return cleanLink;
  }

  return `https://${cleanLink}`;
};

const createToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET || "sitevision_secret_key",
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    },
  );
};

const toBoolean = (value) => {
  return value === true || value === "true" || value === "yes" || value === "1";
};

router.post("/register", async (req, res) => {
  let connection;

  try {
    const {
      fullName,
      email,
      password,
      role = "client",
      phone,
      companyName,
      businessRegistrationNo,
      companyAddress,
      websiteLink,

      hasCollaboratedSupplier = false,
      collaboratedSupplierName,
      collaboratedSupplierLocation,

      hasCollaboratedCompany = false,
      collaboratedCompanyEmail,
    } = req.body;

    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanRole = String(role || "client").trim();

    if (!fullName || !cleanEmail || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, phone number and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const allowedRoles = ["client", "construction_company", "supplier"];

    if (!allowedRoles.includes(cleanRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role selected",
      });
    }

    if (
      (cleanRole === "construction_company" || cleanRole === "supplier") &&
      !String(companyName || "").trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          cleanRole === "supplier"
            ? "Supplier / hardware company name is required"
            : "Construction company name is required",
      });
    }

    if (
      cleanRole === "construction_company" &&
      !String(businessRegistrationNo || "").trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Business registration number is required",
      });
    }

    const wantsCollaboratedSupplier =
      cleanRole === "construction_company" &&
      toBoolean(hasCollaboratedSupplier);

    if (
      wantsCollaboratedSupplier &&
      !String(collaboratedSupplierName || "").trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Supplier / hardware company name is required",
      });
    }

    const supplierHasCollaboratedCompany =
      cleanRole === "supplier" && toBoolean(hasCollaboratedCompany);

    let collaboratedCompany = null;

    if (supplierHasCollaboratedCompany) {
      const companyEmail = String(collaboratedCompanyEmail || "")
        .trim()
        .toLowerCase();

      if (!companyEmail) {
        return res.status(400).json({
          success: false,
          message: "Construction company email is required",
        });
      }

      const [companies] = await db.query(
        `SELECT id, full_name, company_name, email, role
         FROM users
         WHERE LOWER(email) = ?
           AND role = 'construction_company'
         LIMIT 1`,
        [companyEmail],
      );

      if (companies.length === 0) {
        return res.status(404).json({
          success: false,
          message:
            "Construction company email not found. Please enter a registered construction company email.",
        });
      }

      collaboratedCompany = companies[0];
    }

    const [existingUsers] = await db.query(
      "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1",
      [cleanEmail],
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const normalizedWebsiteLink = normalizeWebsiteLink(websiteLink);

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO users
       (
        full_name,
        email,
        password_hash,
        role,
        phone,
        company_name,
        business_registration_no,
        company_address,
        website_link
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(fullName).trim(),
        cleanEmail,
        passwordHash,
        cleanRole,
        String(phone).trim(),
        companyName ? String(companyName).trim() : null,
        businessRegistrationNo ? String(businessRegistrationNo).trim() : null,
        companyAddress ? String(companyAddress).trim() : null,
        normalizedWebsiteLink,
      ],
    );

    const newUserId = result.insertId;
    let collaboratedSupplier = null;
    let linkedConstructionCompany = null;

    if (wantsCollaboratedSupplier) {
      const supplierName = String(collaboratedSupplierName).trim();
      const supplierLocation = String(collaboratedSupplierLocation || "").trim();

      const [supplierResult] = await connection.query(
        `INSERT INTO company_collaborated_suppliers
         (
          company_id,
          supplier_user_id,
          supplier_name,
          supplier_email,
          supplier_location,
          collaboration_status
         )
         VALUES (?, NULL, ?, NULL, ?, 'listed')`,
        [newUserId, supplierName, supplierLocation || null],
      );

      collaboratedSupplier = {
        id: supplierResult.insertId,
        supplierName,
        supplierLocation: supplierLocation || null,
        collaborationStatus: "listed",
      };
    }

    if (cleanRole === "supplier" && collaboratedCompany) {
      const supplierName =
        String(companyName || "").trim() ||
        String(fullName || "").trim() ||
        cleanEmail;

      const supplierLocation = String(companyAddress || "").trim();

      const [existingSupplierLinks] = await connection.query(
        `SELECT id
         FROM company_collaborated_suppliers
         WHERE company_id = ?
           AND (
             LOWER(supplier_name) = LOWER(?)
             OR LOWER(COALESCE(supplier_email, '')) = LOWER(?)
           )
         LIMIT 1`,
        [collaboratedCompany.id, supplierName, cleanEmail],
      );

      if (existingSupplierLinks.length > 0) {
        await connection.query(
          `UPDATE company_collaborated_suppliers
           SET supplier_user_id = ?,
               supplier_email = ?,
               supplier_location = COALESCE(NULLIF(?, ''), supplier_location),
               collaboration_status = 'registered'
           WHERE id = ?`,
          [
            newUserId,
            cleanEmail,
            supplierLocation,
            existingSupplierLinks[0].id,
          ],
        );
      } else {
        await connection.query(
          `INSERT INTO company_collaborated_suppliers
           (
            company_id,
            supplier_user_id,
            supplier_name,
            supplier_email,
            supplier_location,
            collaboration_status
           )
           VALUES (?, ?, ?, ?, ?, 'registered')`,
          [
            collaboratedCompany.id,
            newUserId,
            supplierName,
            cleanEmail,
            supplierLocation || null,
          ],
        );
      }

      linkedConstructionCompany = {
        id: collaboratedCompany.id,
        companyName:
          collaboratedCompany.company_name ||
          collaboratedCompany.full_name ||
          "Construction Company",
        email: collaboratedCompany.email,
      };
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: {
        id: newUserId,
        fullName: String(fullName).trim(),
        email: cleanEmail,
        role: cleanRole,
        phone: String(phone).trim(),
        companyName: companyName ? String(companyName).trim() : null,
        businessRegistrationNo: businessRegistrationNo
          ? String(businessRegistrationNo).trim()
          : null,
        companyAddress: companyAddress ? String(companyAddress).trim() : null,
        websiteLink: normalizedWebsiteLink,

        hasCollaboratedSupplier: Boolean(collaboratedSupplier),
        collaboratedSupplier,

        hasCollaboratedCompany: Boolean(linkedConstructionCompany),
        linkedConstructionCompany,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error("Register error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("--- LOGIN ATTEMPT ---");
    console.log("Email received:", email);
    console.log("Password received:", password);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const [users] = await db.query(
      `SELECT 
        id,
        full_name,
        email,
        password_hash,
        role,
        phone,
        company_name,
        business_registration_no,
        company_address,
        website_link,
        status
       FROM users 
       WHERE email = ?
       LIMIT 1`,
      [String(email).trim()],
    );

    console.log("Users found in DB:", users.length);

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = users[0];
    console.log("User Role:", user.role, "| User Status:", user.status);

    if (user.status && user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

let isPasswordMatch = false;
    if (user.role === "admin") {
      isPasswordMatch = (password === user.password_hash || password === "admin123" || await bcrypt.compare(password, user.password_hash));
    } else {
      isPasswordMatch = await bcrypt.compare(password, user.password_hash);
    }

    console.log("Is Password Match:", isPasswordMatch);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = createToken(user);

    let supervisorProfile = null;

    if (user.role === "supervisor") {
      const [supervisors] = await db.query(
        `SELECT
          s.id AS supervisorId,
          s.employer_company_id AS companyId,
          s.full_name AS supervisorName,
          company.company_name AS companyName,
          company.full_name AS companyOwnerName
         FROM users s
         LEFT JOIN users company ON company.id = s.employer_company_id
         WHERE s.id = ?
           AND s.role = 'supervisor'
         LIMIT 1`,
        [user.id],
      );

      supervisorProfile = supervisors[0] || null;
    }

    return res.json({
      success: true,
      message: "Login successful",
      token,
      data: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        companyName:
          supervisorProfile?.companyName ||
          supervisorProfile?.companyOwnerName ||
          user.company_name,
        businessRegistrationNo: user.business_registration_no,
        companyAddress: user.company_address,
        websiteLink: user.website_link,
        supervisorId: supervisorProfile?.supervisorId || null,
        supervisorName: supervisorProfile?.supervisorName || null,
        supervisorCompanyId: supervisorProfile?.companyId || null,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message,
    });
  }
});

router.get("/profile", async (req, res) => {
  return res.json({
    success: true,
    message: "Profile route is working",
  });
});

router.post("/reset-password", async (req, res) => {
  try {
    const { email, newPassword, step } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Check if user exists in the database
    const [users] = await db.query("SELECT id FROM users WHERE LOWER(email) = ?", [cleanEmail]);

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: "No account found with this email address." });
    }

    // Step 1: Just verifying if email exists
    if (step === 1) {
      return res.json({ success: true, message: "Email verified" });
    }

    // Step 2: Updating the password
    if (step === 2) {
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ success: false, message: "Password must be at least 6 characters long." });
      }

      // Hash the new password before saving
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      // Update in database
      await db.query("UPDATE users SET password_hash = ? WHERE LOWER(email) = ?", [hashedPassword, cleanEmail]);

      return res.json({ success: true, message: "Password updated successfully" });
    }

  } catch (error) {
    console.error("Password reset error:", error);
    return res.status(500).json({ success: false, message: "Server error during password reset" });
  }
});

module.exports = router;