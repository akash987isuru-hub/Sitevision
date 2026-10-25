const express = require("express");
const router = express.Router();
const mysql = require("mysql2/promise");
const { protect, verifyAdmin } = require("../middleware/auth.middleware");

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "construction_db",
});

// ==========================================
// 1. SYSTEM USERS MANAGEMENT ROUTES
// ==========================================

// Get all system users for Admin Dashboard
// Get all system users for Admin Dashboard
router.get("/users", protect, verifyAdmin, async (req, res) => {
  try {
    // 👇 Inga thaan projects table-ah JOIN panni rating calculate panrom
    const [users] = await db.query(`
      SELECT 
        u.id, 
        u.full_name, 
        u.email, 
        u.role, 
        u.phone, 
        u.company_name, 
        u.business_registration_no, 
        u.company_address, 
        u.website_link, 
        u.status, 
        u.created_at,
        COALESCE(ROUND(AVG(p.rating), 1), 0) AS avgRating,
        COUNT(CASE WHEN p.rating > 0 THEN 1 END) AS reviewCount
      FROM users u
      LEFT JOIN projects p ON p.company_id = u.id AND p.rating > 0
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);

    return res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error("Fetch users error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Delete user by ID
router.delete("/users/:id", protect, verifyAdmin, async (req, res) => {
  try {
    const userId = req.params.id;

    const [result] = await db.query(`DELETE FROM users WHERE id = ?`, [userId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Delete user error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// 2. PLATFORM ISSUES & SUPPORT ROUTES
// ==========================================

// User/Role raises a new problem report
router.post("/issues", protect, async (req, res) => {
  try {
    const { subject, description } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (!subject || !description) {
      return res.status(400).json({ success: false, message: "Subject and description are required" });
    }

    const [users] = await db.query("SELECT full_name, email FROM users WHERE id = ?", [userId]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const userRecord = users[0];
    const fullName = userRecord.full_name || userRecord.fullName || "User";
    const email = userRecord.email || "";

    await db.query(
      `INSERT INTO platform_issues (user_id, user_name, user_email, user_role, subject, description, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
      [userId, fullName, email, userRole, subject, description]
    );

    return res.status(201).json({ success: true, message: "Problem reported successfully to Admin" });
  } catch (error) {
    console.error("Report issue error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Get issues (Admin gets all, User gets their own)
router.get("/issues", protect, async (req, res) => {
  try {
    let query = "SELECT * FROM platform_issues ORDER BY created_at DESC";
    let params = [];

    if (req.user.role !== "admin") {
      query = "SELECT * FROM platform_issues WHERE user_id = ? ORDER BY created_at DESC";
      params = [req.user.id];
    }

    const [issues] = await db.query(query, params);
    return res.json({ success: true, data: issues });
  } catch (error) {
    console.error("Fetch issues error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Get all platform projects with exact Client DB queries & Supervisor resolution
router.get("/all-projects", protect, verifyAdmin, async (req, res) => {
  try {
    const [projects] = await db.query(`
      SELECT
        p.id,
        p.request_id AS requestId,
        p.request_id AS approvalId,
        p.title,
        p.description,
        p.location,
        p.budget,
        p.current_stage AS stage,
        p.progress_percentage AS progress,
        p.status,
        p.start_date AS startDate,
        p.expected_end_date AS expectedEndDate,
        p.created_at AS createdAt,
        pr.project_type,
        pr.site_size,
        pr.number_of_floors,
        client.full_name AS client_name,
        client.email AS client_email,
        company.company_name AS company_name,
        company.full_name AS companyOwnerName,
        (
          SELECT u.full_name 
          FROM supervisor_assignments sa 
          JOIN users u ON u.id = sa.supervisor_user_id 
          WHERE (sa.project_id = p.id OR sa.request_id = p.request_id) 
          ORDER BY sa.id DESC LIMIT 1
        ) AS supervisor_from_assignment,
        (
          SELECT u.full_name 
          FROM client_material_reports cmr 
          JOIN users u ON u.id = cmr.supervisor_user_id 
          WHERE cmr.project_request_id = p.request_id 
          ORDER BY cmr.id DESC LIMIT 1
        ) AS supervisor_from_report,
        (
          SELECT pu.note 
          FROM project_updates pu 
          WHERE pu.project_id = p.id AND pu.update_type = 'progress' 
          ORDER BY pu.id DESC LIMIT 1
        ) AS latest_progress_payload,
        (
          SELECT sa.suggested_project_stages 
          FROM supervisor_assignments sa 
          WHERE (sa.project_id = p.id OR sa.request_id = p.request_id) 
          ORDER BY sa.id DESC LIMIT 1
        ) AS suggested_project_stages
      FROM projects p
      JOIN users client ON client.id = p.client_id
      JOIN users company ON company.id = p.company_id
      LEFT JOIN project_requests pr ON pr.id = p.request_id
      ORDER BY p.created_at DESC
    `);

    const detailedProjects = projects.map((proj) => {
      const totalBudget = Number(proj.budget || 0);
      const adminProfit = totalBudget * 0.05;
      const companyNetBudget = totalBudget - adminProfit;
      const supervisorName = proj.supervisor_from_assignment || proj.supervisor_from_report || "Not assigned";

      return {
        ...proj,
        client_name: proj.client_name || "Client User",
        client_email: proj.client_email || "",
        company_name: proj.company_name || "Construction Company",
        supervisor_name: supervisorName,
        total_budget: totalBudget,
        admin_profit: adminProfit,
        company_net_budget: companyNetBudget,
        progress: Number(proj.progress || 0),
        suggested_project_stages: proj.suggested_project_stages || "[]",
        latest_progress_payload: proj.latest_progress_payload || null,
      };
    });

    return res.json({ success: true, data: detailedProjects });
  } catch (error) {
    console.error("Fetch all platform projects error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Admin updates issue status ("Preparing to Solve", "Solved") and sends reply message
router.patch("/issues/:id", protect, verifyAdmin, async (req, res) => {
  try {
    const issueId = req.params.id;
    const { status, admin_reply } = req.body;

    await db.query(
      `UPDATE platform_issues 
       SET status = COALESCE(?, status), 
           admin_reply = COALESCE(?, admin_reply) 
       WHERE id = ?`,
      [status || null, admin_reply !== undefined ? admin_reply : null, issueId]
    );

    return res.json({ success: true, message: "Issue updated successfully by Admin" });
  } catch (error) {
    console.error("Admin update issue error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Client or user replies to their issue
router.patch("/issues/:id/reply", protect, async (req, res) => {
  try {
    const issueId = req.params.id;
    const { admin_reply } = req.body;

    const [issues] = await db.query("SELECT * FROM platform_issues WHERE id = ?", [issueId]);
    if (issues.length === 0) {
      return res.status(404).json({ success: false, message: "Issue not found" });
    }

    await db.query(
      `UPDATE platform_issues SET admin_reply = ? WHERE id = ?`,
      [admin_reply, issueId]
    );

    return res.json({ success: true, message: "Reply sent successfully" });
  } catch (error) {
    console.error("User reply issue error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;