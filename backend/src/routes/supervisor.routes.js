const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../config/db");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const normalizeSupervisor = (row) => ({
  id: row.id,
  userId: row.id,
  companyId: row.employer_company_id,
  name: row.full_name || "Supervisor",
  email: row.email,
  phone: row.phone || "",
  status: row.status || "active",
  createdAt: row.created_at,
  assignedProjectsCount: Number(row.assigned_projects_count || 0),
});

const normalizeProject = (row) => ({
  id: row.id,
  projectId: row.id,
  requestId: row.request_id,
  approvalId: row.request_id,
  name: row.title || "Untitled Project",
  projectName: row.title || "Untitled Project",
  description: row.description || "",
  location: row.location || "Not specified",
  budget: Number(row.budget || 0),
  stage: row.current_stage || "Planning",
  currentStage: row.current_stage || "Planning",
  progress: Number(row.progress_percentage || 0),
  status: row.status || "active",
  startDate: row.start_date,
  expectedEndDate: row.expected_end_date,
  clientName: row.client_name || "Client",
  clientEmail: row.client_email || "",
  clientPhone: row.client_phone || "",
  companyId: row.company_id,
  companyName: row.company_name || row.company_owner_name || "Construction Company",
  supervisorId: row.supervisor_user_id,
  supervisorName: row.supervisor_name || "Supervisor",
  assignedAt: row.assigned_at,
  suggested_project_stages: row.suggested_project_stages || "[]",
  latest_progress_payload: row.latest_progress_payload || null,
});

const getSupervisorByUserId = async (userId, connection = db) => {
  const [rows] = await connection.query(
    `SELECT
       id,
       id AS user_id,
       employer_company_id AS company_id,
       full_name AS name,
       full_name,
       email,
       phone,
       status,
       created_at
     FROM users
     WHERE id = ?
       AND role = 'supervisor'
       AND status = 'active'
     LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
};

const ensureSupervisor = async (req, res) => {
  if (req.user.role !== "supervisor") {
    res.status(403).json({ success: false, message: "Only supervisors can use this action" });
    return null;
  }

  const supervisor = await getSupervisorByUserId(req.user.id);
  if (!supervisor) {
    res.status(404).json({ success: false, message: "Supervisor profile not found or inactive" });
    return null;
  }
  return supervisor;
};

const getCompanySupervisors = async (req, res) => {
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({ success: false, message: "Only construction companies can view supervisors" });
    }

    const [rows] = await db.query(
      `SELECT
         u.id,
         u.employer_company_id,
         u.full_name,
         u.email,
         u.phone,
         u.status,
         u.created_at,
         COUNT(DISTINCT CASE
           WHEN sa.assignment_type = 'project_supervision' AND sa.status = 'assigned'
           THEN sa.project_id END) AS assigned_projects_count
       FROM users u
       LEFT JOIN supervisor_assignments sa ON sa.supervisor_user_id = u.id
       WHERE u.role = 'supervisor'
         AND u.employer_company_id = ?
       GROUP BY u.id, u.employer_company_id, u.full_name, u.email, u.phone, u.status, u.created_at
       ORDER BY u.created_at DESC`,
      [req.user.id],
    );

    return res.json({ success: true, data: rows.map(normalizeSupervisor) });
  } catch (error) {
    console.error("Get company supervisors error:", error);
    return res.status(500).json({ success: false, message: "Failed to load supervisors", error: error.message });
  }
};

const createCompanySupervisor = async (req, res) => {
  const connection = await db.getConnection();
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({ success: false, message: "Only construction companies can create supervisors" });
    }

    const { name, fullName, email, password, phone } = req.body || {};
    const supervisorName = String(name || fullName || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!supervisorName || !cleanEmail || !password) {
      return res.status(400).json({ success: false, message: "Supervisor name, email and password are required" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: "Password must contain at least 6 characters" });
    }

    await connection.beginTransaction();
    const [existing] = await connection.query("SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1", [cleanEmail]);
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({ success: false, message: "Email already exists" });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [result] = await connection.query(
      `INSERT INTO users
       (full_name, email, password_hash, role, employer_company_id, phone, status)
       VALUES (?, ?, ?, 'supervisor', ?, ?, 'active')`,
      [supervisorName, cleanEmail, passwordHash, req.user.id, phone ? String(phone).trim() : null],
    );

    await connection.commit();
    return res.status(201).json({
      success: true,
      message: "Supervisor login created successfully",
      data: {
        id: result.insertId,
        userId: result.insertId,
        companyId: req.user.id,
        name: supervisorName,
        email: cleanEmail,
        phone: phone || "",
        status: "active",
        assignedProjectsCount: 0,
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Create company supervisor error:", error);
    return res.status(500).json({ success: false, message: "Failed to create supervisor", error: error.message });
  } finally {
    connection.release();
  }
};

const assignSupervisorToProject = async (req, res) => {
  const connection = await db.getConnection();
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({ success: false, message: "Only construction companies can assign supervisors" });
    }

    const projectId = Number(req.body?.projectId);
    const supervisorId = Number(req.body?.supervisorId);
    if (!projectId || !supervisorId) {
      return res.status(400).json({ success: false, message: "Project and supervisor are required" });
    }

    await connection.beginTransaction();
    const [projects] = await connection.query(
      "SELECT id, request_id, company_id FROM projects WHERE id = ? AND company_id = ? LIMIT 1 FOR UPDATE",
      [projectId, req.user.id],
    );
    if (projects.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const [supervisors] = await connection.query(
      `SELECT id, full_name, email
       FROM users
       WHERE id = ? AND role = 'supervisor' AND employer_company_id = ? AND status = 'active'
       LIMIT 1`,
      [supervisorId, req.user.id],
    );
    if (supervisors.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Active supervisor not found for this company" });
    }

    await connection.query(
      `UPDATE supervisor_assignments
       SET status = 'removed', removed_at = NOW()
       WHERE project_id = ? AND assignment_type = 'project_supervision'
         AND supervisor_user_id <> ? AND status = 'assigned'`,
      [projectId, supervisorId],
    );

    await connection.query(
      `INSERT INTO supervisor_assignments
       (request_id, project_id, supervisor_user_id, company_id, assigned_by,
        assignment_type, status, assigned_at, removed_at)
       VALUES (?, ?, ?, ?, ?, 'project_supervision', 'assigned', NOW(), NULL)
       ON DUPLICATE KEY UPDATE
         company_id = VALUES(company_id), assigned_by = VALUES(assigned_by),
         status = 'assigned', assigned_at = NOW(), removed_at = NULL`,
      [projects[0].request_id || null, projectId, supervisorId, req.user.id, req.user.id],
    );

    await connection.commit();
    return res.json({
      success: true,
      message: "Supervisor assigned to project successfully",
      data: {
        projectId,
        supervisorId,
        supervisorName: supervisors[0].full_name,
        supervisorEmail: supervisors[0].email,
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Assign supervisor to project error:", error);
    return res.status(500).json({ success: false, message: "Failed to assign supervisor", error: error.message });
  } finally {
    connection.release();
  }
};

const getSupervisorProjects = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const [rows] = await db.query(
      `SELECT DISTINCT
        p.*,
        (
          SELECT pu.note 
          FROM project_updates pu 
          WHERE pu.project_id = p.id AND pu.update_type = 'progress' 
          ORDER BY pu.id DESC LIMIT 1
        ) AS latest_progress_payload,
        COALESCE(sa.suggested_project_stages, '[]') AS suggested_project_stages,
        COALESCE(sa.supervisor_user_id, cmr.supervisor_user_id, ?) AS supervisor_user_id,
        COALESCE(sa.assigned_at, p.created_at) AS assigned_at,
        client.full_name AS client_name,
        client.email AS client_email,
        client.phone AS client_phone,
        company.company_name AS company_name,
        company.full_name AS company_owner_name,
        supervisor.full_name AS supervisor_name
      FROM projects p
      JOIN users client ON client.id = p.client_id
      JOIN users company ON company.id = p.company_id
      JOIN users supervisor ON supervisor.id = ?
      LEFT JOIN supervisor_assignments sa 
        ON (sa.project_id = p.id OR sa.request_id = p.request_id)
        AND sa.supervisor_user_id = ?
      LEFT JOIN client_material_reports cmr 
        ON cmr.project_request_id = p.request_id 
        AND cmr.supervisor_user_id = ?
      WHERE p.status = 'active'
        AND (
          sa.supervisor_user_id = ?
          OR cmr.supervisor_user_id = ?
        )
      ORDER BY p.created_at DESC`,
      [
        supervisor.id,
        supervisor.id,
        supervisor.id,
        supervisor.id,
        supervisor.id,
        supervisor.id,
      ],
    );

    return res.json({ success: true, data: rows.map(normalizeProject) });
  } catch (error) {
    console.error("Get supervisor projects error:", error);
    return res.status(500).json({ success: false, message: "Failed to load projects" });
  }
};

const getProjectAssignment = async (projectId, supervisorUserId, connection = db) => {
  const [rows] = await connection.query(
    `SELECT 
       p.id AS project_id, 
       p.company_id, 
       p.client_id,
       COALESCE(sa.supervisor_user_id, cmr.supervisor_user_id) AS supervisor_user_id
     FROM projects p
     LEFT JOIN supervisor_assignments sa 
       ON (sa.project_id = p.id OR sa.request_id = p.request_id)
       AND sa.supervisor_user_id = ?
     LEFT JOIN client_material_reports cmr 
       ON cmr.project_request_id = p.request_id 
       AND cmr.supervisor_user_id = ?
     WHERE p.id = ?
       AND p.status = 'active'
       AND (sa.supervisor_user_id = ? OR cmr.supervisor_user_id = ?)
     LIMIT 1`,
    [supervisorUserId, supervisorUserId, projectId, supervisorUserId, supervisorUserId],
  );
  return rows[0] || null;
};

const createSupervisorProgressUpdate = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const { projectId, progress, stage, note, stageProgress } = req.body || {};
    const assignment = await getProjectAssignment(projectId, supervisor.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Assigned project not found" });
    }

    const progressValue = Math.max(0, Math.min(100, toNumber(progress)));
    const finalStage = String(stage || "Progress Update").trim();

    const progressPayload = JSON.stringify({
      note: note || "",
      stageProgress: stageProgress || {},
    });

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query(
        `UPDATE projects SET progress_percentage = ?, current_stage = ?, updated_at = NOW() WHERE id = ?`,
        [progressValue, finalStage, projectId],
      );
      const [result] = await connection.query(
        `INSERT INTO project_updates
         (project_id, supervisor_user_id, updated_by, update_type, title, stage,
          note, progress_percentage, status, client_visible)
         VALUES (?, ?, ?, 'progress', ?, ?, ?, ?, 'Updated', 1)`,
        [projectId, supervisor.id, req.user.id, finalStage, finalStage, progressPayload, progressValue],
      );
      await connection.commit();
      return res.status(201).json({ success: true, message: "Progress update saved", data: { id: result.insertId } });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Create supervisor progress error:", error);
    return res.status(500).json({ success: false, message: "Failed to save progress update", error: error.message });
  }
};

const createSupervisorLabor = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const {
      projectId,
      attendanceDate,
      totalWorkers,
      presentWorkers,
      absentWorkers,
      overtimeHours,
      note,
    } = req.body || {};

    const assignment = await getProjectAssignment(projectId, supervisor.id);
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assigned project not found",
      });
    }

    const cleanDate =
      String(attendanceDate || "").trim() ||
      new Date().toISOString().slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid attendance date from the calendar.",
      });
    }

    const total = Math.max(0, Math.trunc(toNumber(totalWorkers)));
    const present = Math.max(0, Math.trunc(toNumber(presentWorkers)));
    const absent =
      absentWorkers === "" || absentWorkers == null
        ? Math.max(0, total - present)
        : Math.max(0, Math.trunc(toNumber(absentWorkers)));

    if (present > total) {
      return res.status(400).json({
        success: false,
        message: "Present workers cannot be greater than total workers.",
      });
    }

    const [existing] = await db.query(
      `SELECT id
       FROM labor_attendance
       WHERE project_id = ?
         AND supervisor_user_id = ?
         AND attendance_date = ?
       ORDER BY id DESC
       LIMIT 1`,
      [projectId, supervisor.id, cleanDate],
    );

    if (existing.length > 0) {
      await db.query(
        `UPDATE labor_attendance
         SET total_workers = ?,
             present_workers = ?,
             absent_workers = ?,
             overtime_hours = ?,
             note = ?,
             updated_at = NOW()
         WHERE id = ?`,
        [
          total,
          present,
          absent,
          Math.max(0, toNumber(overtimeHours)),
          note || null,
          existing[0].id,
        ],
      );

      return res.json({
        success: true,
        message: "Daily labor attendance updated",
        data: { id: existing[0].id, attendanceDate: cleanDate },
      });
    }

    const [result] = await db.query(
      `INSERT INTO labor_attendance
       (project_id, supervisor_user_id, company_id, attendance_date, total_workers,
        present_workers, absent_workers, overtime_hours, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        supervisor.id,
        assignment.company_id,
        cleanDate,
        total,
        present,
        absent,
        Math.max(0, toNumber(overtimeHours)),
        note || null,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Daily labor attendance saved",
      data: { id: result.insertId, attendanceDate: cleanDate },
    });
  } catch (error) {
    console.error("Create supervisor labor error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save labor attendance",
      error: error.message,
    });
  }
};

const createSupervisorMaterial = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const {
      projectId,
      hardwareItemId,
      material,
      materialName,
      quantity,
      unit,
      note,
    } = req.body || {};

    const assignment = await getProjectAssignment(projectId, supervisor.id);
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assigned project not found",
      });
    }

    const numericHardwareItemId = Number(hardwareItemId || 0);
    let finalMaterial = String(materialName || material || "").trim();
    let finalUnit = String(unit || "").trim();

    if (numericHardwareItemId > 0) {
      const [hardwareRows] = await db.query(
        `SELECT id, item_name, default_unit
         FROM hardware_items
         WHERE id = ? AND is_active = 1
         LIMIT 1`,
        [numericHardwareItemId],
      );

      if (hardwareRows.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Select a valid material from the hardware list.",
        });
      }

      finalMaterial = hardwareRows[0].item_name;
      finalUnit = finalUnit || hardwareRows[0].default_unit || "pcs";
    }

    const requestedQuantity = Number(quantity);

    if (
      !projectId ||
      !finalMaterial ||
      !Number.isFinite(requestedQuantity) ||
      requestedQuantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Project, material and a quantity greater than 0 are required",
      });
    }

    const quantityText = `${requestedQuantity}${finalUnit ? ` ${finalUnit}` : ""}`;

    const [result] = await db.query(
      `INSERT INTO material_requests
       (
         project_id,
         supervisor_user_id,
         company_id,
         hardware_item_id,
         material,
         material_name,
         quantity,
         requested_quantity,
         unit,
         note,
         status,
         supplier_status,
         supervisor_confirmation_status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'not_sent', 'waiting_for_supplier')`,
      [
        projectId,
        supervisor.id,
        assignment.company_id,
        numericHardwareItemId || null,
        finalMaterial,
        finalMaterial,
        quantityText,
        requestedQuantity,
        finalUnit || null,
        String(note || "").trim() || null,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Material shortage request sent to the construction company",
      data: {
        id: result.insertId,
        projectId: Number(projectId),
        materialName: finalMaterial,
        requestedQuantity,
        unit: finalUnit,
        status: "pending",
      },
    });
  } catch (error) {
    console.error("Create supervisor material error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save material shortage request",
      error: error.message,
    });
  }
};

const createSupervisorSafety = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;
    const { projectId, issueType, severity, description, title, reportType } = req.body || {};
    if (!projectId || !String(description || "").trim()) {
      return res.status(400).json({ success: false, message: "Project and description are required" });
    }
    const assignment = await getProjectAssignment(projectId, supervisor.id);
    if (!assignment) return res.status(404).json({ success: false, message: "Assigned project not found" });

    const allowedSeverities = ["low", "medium", "high", "critical"];
    const finalSeverity = allowedSeverities.includes(String(severity)) ? String(severity) : "medium";
    const finalReportType = String(reportType) === "quality" ? "quality" : "safety";
    const finalIssueType = String(issueType || finalReportType).trim() || finalReportType;
    const finalTitle = String(title || issueType || `${finalReportType} report`).trim();

    const [result] = await db.query(
      `INSERT INTO safety_reports
       (project_id, supervisor_user_id, company_id, issue_type, report_type,
        title, description, severity, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open')`,
      [projectId, supervisor.id, assignment.company_id, finalIssueType, finalReportType, finalTitle, String(description).trim(), finalSeverity],
    );
    return res.status(201).json({ success: true, message: "Safety report saved", data: { id: result.insertId } });
  } catch (error) {
    console.error("Create supervisor safety error:", error);
    return res.status(500).json({ success: false, message: "Failed to save safety report", error: error.message });
  }
};

const createSupervisorDailyActivity = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const { projectId, title, description, note } = req.body || {};
    const assignment = await getProjectAssignment(projectId, supervisor.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assigned project not found",
      });
    }

    const activityDescription = String(description || note || "").trim();

    if (!activityDescription) {
      return res.status(400).json({
        success: false,
        message: "Enter a short description of today's site work.",
      });
    }

    const [projects] = await db.query(
      `SELECT current_stage, progress_percentage
       FROM projects
       WHERE id = ?
       LIMIT 1`,
      [projectId],
    );

    const currentStage = projects[0]?.current_stage || "Site Work";
    const currentProgress = Number(projects[0]?.progress_percentage || 0);
    const finalTitle =
      String(title || "").trim() ||
      `Daily Site Activity - ${new Date().toISOString().slice(0, 10)}`;

    const [result] = await db.query(
      `INSERT INTO project_updates
       (
         project_id,
         supervisor_user_id,
         updated_by,
         update_type,
         title,
         stage,
         note,
         progress_percentage,
         status,
         client_visible
       )
       VALUES (?, ?, ?, 'general', ?, ?, ?, ?, 'Daily activity', 0)`,
      [
        projectId,
        supervisor.id,
        req.user.id,
        finalTitle,
        currentStage,
        activityDescription,
        currentProgress,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Daily site activity saved and shared with the company",
      data: {
        id: result.insertId,
        projectId: Number(projectId),
        title: finalTitle,
        description: activityDescription,
        progress: currentProgress,
      },
    });
  } catch (error) {
    console.error("Create supervisor daily activity error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save daily site activity",
      error: error.message,
    });
  }
};

const getSupervisorActivity = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const [updates] = await db.query(
      `SELECT
         pu.id,
         pu.project_id AS projectId,
         p.title AS projectName,
         pu.update_type AS updateType,
         pu.title,
         pu.stage,
         pu.note,
         pu.progress_percentage AS progress,
         pu.status,
         pu.client_visible AS clientVisible,
         pu.created_at AS createdAt,
         u.full_name AS supervisorName
       FROM project_updates pu
       JOIN projects p ON p.id = pu.project_id
       LEFT JOIN users u ON u.id = pu.supervisor_user_id
       WHERE pu.supervisor_user_id = ?
       ORDER BY pu.created_at DESC
       LIMIT 200`,
      [supervisor.id],
    );

    const [materials] = await db.query(
      `SELECT
         mr.id,
         mr.project_id AS projectId,
         p.title AS projectName,
         mr.hardware_item_id AS hardwareItemId,
         mr.material,
         mr.material_name AS materialName,
         mr.quantity,
         mr.requested_quantity AS requestedQuantity,
         mr.unit,
         mr.note,
         mr.company_note AS companyNote,
         mr.supplier_note AS supplierNote,
         mr.status,
         mr.supplier_status AS supplierStatus,
         mr.supervisor_confirmation_status AS supervisorConfirmationStatus,
         mr.created_at AS createdAt,
         mr.updated_at AS updatedAt,
         supplier.company_name AS supplierCompanyName,
         supplier.full_name AS supplierName,
         u.full_name AS supervisorName
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       LEFT JOIN users u ON u.id = mr.supervisor_user_id
       LEFT JOIN users supplier ON supplier.id = mr.supplier_id
       WHERE mr.supervisor_user_id = ?
       ORDER BY mr.created_at DESC
       LIMIT 200`,
      [supervisor.id],
    );

    const [labor] = await db.query(
      `SELECT
         la.id,
         la.project_id AS projectId,
         p.title AS projectName,
         la.attendance_date AS attendanceDate,
         la.total_workers AS totalWorkers,
         la.present_workers AS presentWorkers,
         la.absent_workers AS absentWorkers,
         la.overtime_hours AS overtimeHours,
         la.note,
         la.created_at AS createdAt,
         la.updated_at AS updatedAt,
         u.full_name AS supervisorName
       FROM labor_attendance la
       JOIN projects p ON p.id = la.project_id
       LEFT JOIN users u ON u.id = la.supervisor_user_id
       WHERE la.supervisor_user_id = ?
       ORDER BY la.attendance_date DESC, la.created_at DESC
       LIMIT 200`,
      [supervisor.id],
    );

    const [safety] = await db.query(
      `SELECT
         sr.id,
         sr.project_id AS projectId,
         p.title AS projectName,
         sr.issue_type AS issueType,
         sr.report_type AS reportType,
         sr.title,
         sr.description,
         sr.severity,
         sr.status,
         sr.created_at AS createdAt,
         sr.updated_at AS updatedAt,
         u.full_name AS supervisorName
       FROM safety_reports sr
       JOIN projects p ON p.id = sr.project_id
       LEFT JOIN users u ON u.id = sr.supervisor_user_id
       WHERE sr.supervisor_user_id = ?
       ORDER BY sr.created_at DESC
       LIMIT 200`,
      [supervisor.id],
    );

    return res.json({
      success: true,
      data: { updates, materials, labor, safety },
    });
  } catch (error) {
    console.error("Get supervisor activity error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load supervisor activity",
      error: error.message,
    });
  }
};

const assignSupervisorToRequest = async (req, res) => {
  const connection = await db.getConnection();
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({ success: false, message: "Only construction companies can assign site visits" });
    }
    const requestId = Number(req.body?.requestId);
    const supervisorId = Number(req.body?.supervisorId);
    if (!requestId || !supervisorId) {
      return res.status(400).json({ success: false, message: "Project request and supervisor are required" });
    }

    await connection.beginTransaction();
    const [requests] = await connection.query(
      `SELECT id FROM project_requests WHERE id = ? AND company_id = ? LIMIT 1 FOR UPDATE`,
      [requestId, req.user.id],
    );
    if (requests.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Project request not found" });
    }
    const [supervisors] = await connection.query(
      `SELECT id, full_name, email FROM users
       WHERE id = ? AND role = 'supervisor' AND employer_company_id = ? AND status = 'active'
       LIMIT 1`,
      [supervisorId, req.user.id],
    );
    if (supervisors.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Active supervisor not found for this company" });
    }

    await connection.query(
      `UPDATE supervisor_assignments
       SET status = 'removed', removed_at = NOW()
       WHERE request_id = ? AND assignment_type = 'site_visit'
         AND supervisor_user_id <> ? AND status = 'assigned'`,
      [requestId, supervisorId],
    );

    const [result] = await connection.query(
      `INSERT INTO supervisor_assignments
       (request_id, project_id, supervisor_user_id, company_id, assigned_by,
        assignment_type, status, assigned_at, removed_at)
       VALUES (?, NULL, ?, ?, ?, 'site_visit', 'assigned', NOW(), NULL)
       ON DUPLICATE KEY UPDATE
         company_id = VALUES(company_id), assigned_by = VALUES(assigned_by),
         status = 'assigned', assigned_at = NOW(), removed_at = NULL`,
      [requestId, supervisorId, req.user.id, req.user.id],
    );

    await connection.query(
      `UPDATE project_requests
       SET status = 'confirmed', visit_status = 'assigned', approval_status = 'in_discussion',
           confirmed_by = COALESCE(confirmed_by, ?), confirmed_at = COALESCE(confirmed_at, NOW())
       WHERE id = ?`,
      [req.user.id, requestId],
    );

    const [assignmentRows] = await connection.query(
      `SELECT id FROM supervisor_assignments
       WHERE request_id = ? AND supervisor_user_id = ? AND assignment_type = 'site_visit'
       LIMIT 1`,
      [requestId, supervisorId],
    );

    await connection.commit();
    return res.status(201).json({
      success: true,
      message: "Supervisor assigned for site visit successfully",
      data: {
        assignmentId: assignmentRows[0]?.id || result.insertId,
        requestId,
        supervisorId,
        supervisorName: supervisors[0].full_name,
        supervisorEmail: supervisors[0].email,
        status: "assigned",
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Assign supervisor to request error:", error);
    return res.status(500).json({ success: false, message: "Failed to assign site visit supervisor", error: error.message });
  } finally {
    connection.release();
  }
};

const getSupervisorSiteVisits = async (req, res) => {
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const [visits] = await db.query(
      `SELECT
         sa.id AS assignmentId,
         sa.request_id AS requestId,
         sa.supervisor_user_id AS supervisorId,
         sa.company_id AS companyId,
         sa.status AS assignmentStatus,
         sa.site_visit_note AS siteVisitNote,
         sa.suggested_project_stages AS suggestedProjectStages,
         sa.assigned_at AS assignedAt,
         sa.visited_at AS visitedAt,
         pr.title,
         pr.description,
         pr.location,
         pr.project_type AS projectType,
         pr.site_size AS siteSize,
         pr.number_of_floors AS numberOfFloors,
         pr.special_requirements AS specialRequirements,
         pr.expected_start_date AS expectedStartDate,
         pr.status AS requestStatus,
         pr.visit_status AS visitStatus,
         company.company_name AS companyName,
         company.full_name AS companyOwnerName,
         client.full_name AS clientName,
         client.email AS clientEmail,
         client.phone AS clientPhone
       FROM supervisor_assignments sa
       JOIN project_requests pr ON pr.id = sa.request_id
       JOIN users company ON company.id = sa.company_id
       JOIN users client ON client.id = pr.client_id
       WHERE sa.supervisor_user_id = ?
         AND sa.assignment_type = 'site_visit'
         AND sa.status IN ('assigned', 'visited')
       ORDER BY sa.assigned_at DESC`,
      [supervisor.id],
    );

    if (visits.length === 0) return res.json({ success: true, data: [] });

    const assignmentIds = visits.map((visit) => visit.assignmentId);
    const [materials] = await db.query(
      `SELECT
         id,
         assignment_id AS assignmentId,
         stage_order AS stageOrder,
         stage_name AS stageName,
         hardware_item_id AS hardwareItemId,
         item_name_snapshot AS itemName,
         no_material_required AS noMaterialRequired,
         quantity,
         unit,
         description
       FROM site_visit_stage_materials
       WHERE assignment_id IN (?)
       ORDER BY stage_order, id`,
      [assignmentIds],
    );

    const grouped = materials.reduce((map, item) => {
      if (!map[item.assignmentId]) map[item.assignmentId] = [];
      map[item.assignmentId].push(item);
      return map;
    }, {});

    return res.json({
      success: true,
      data: visits.map((visit) => ({ ...visit, stageMaterials: grouped[visit.assignmentId] || [] })),
    });
  } catch (error) {
    console.error("Get supervisor site visits error:", error);
    return res.status(500).json({ success: false, message: "Failed to load site visits", error: error.message });
  }
};

const completeSupervisorSiteVisit = async (req, res) => {
  const connection = await db.getConnection();
  try {
    const supervisor = await ensureSupervisor(req, res);
    if (!supervisor) return;

    const assignmentId = Number(req.params.assignmentId);
    const body = req.body || {};
    const projectStages = Array.isArray(body.projectStages) ? body.projectStages : [];
    const stageMaterials = Array.isArray(body.stageMaterials) ? body.stageMaterials : [];
    const cleanProjectStages = projectStages.map((stage) => String(stage || "").trim()).filter(Boolean);

    const reportLines = [
      body.siteCondition ? `Site Condition: ${body.siteCondition}` : "",
      body.roadAccess ? `Road Access: ${body.roadAccess}` : "",
      body.waterAvailability ? `Water Availability: ${body.waterAvailability}` : "",
      body.electricityAvailability ? `Electricity Availability: ${body.electricityAvailability}` : "",
      body.landSizeConfirmation ? `Land / Site Size Confirmation: ${body.landSizeConfirmation}` : "",
      body.groundCondition ? `Ground Condition: ${body.groundCondition}` : "",
      body.constructionDifficulty ? `Construction Difficulty: ${body.constructionDifficulty}` : "",
      body.suggestedMaterials ? `Suggested Materials: ${body.suggestedMaterials}` : "",
      body.specialNotes ? `Special Notes: ${body.specialNotes}` : "",
      body.siteVisitNote ? `Additional Note: ${body.siteVisitNote}` : "",
    ].filter(Boolean);
    const finalReport = reportLines.join("\n").trim();

    if (!finalReport) {
      return res.status(400).json({ success: false, message: "Please enter site visit report details." });
    }
    if (cleanProjectStages.length === 0) {
      return res.status(400).json({ success: false, message: "Please add at least one project stage." });
    }

    await connection.beginTransaction();
    const [assignments] = await connection.query(
      `SELECT id, request_id, supervisor_user_id, company_id, status
       FROM supervisor_assignments
       WHERE id = ? AND supervisor_user_id = ? AND assignment_type = 'site_visit'
         AND status IN ('assigned', 'visited')
       LIMIT 1 FOR UPDATE`,
      [assignmentId, supervisor.id],
    );
    if (assignments.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Assigned site visit not found." });
    }
    const assignment = assignments[0];

    const rowsToSave = [];
    cleanProjectStages.forEach((stageName, stageIndex) => {
      const matched = stageMaterials.filter((item) =>
        String(item.stageName || "").trim().toLowerCase() === stageName.toLowerCase() ||
        Number(item.stageOrder) === stageIndex + 1,
      );
      if (matched.length === 0) {
        throw new Error(`Please add at least one material row for stage: ${stageName}. Use None if no material is required.`);
      }
      matched.forEach((row) => rowsToSave.push({
        stageOrder: stageIndex + 1,
        stageName,
        hardwareItemId: Number(row.hardwareItemId || row.hardware_item_id || 0),
        quantity: row.quantity === "" || row.quantity == null ? null : Number(row.quantity),
        unit: String(row.unit || "").trim(),
        description: String(row.description || "").trim(),
      }));
    });

    const itemIds = [...new Set(rowsToSave.map((row) => row.hardwareItemId).filter((id) => id > 0))];
    if (itemIds.length === 0) throw new Error("Please select material items for each stage.");

    const [hardwareItems] = await connection.query(
      `SELECT id, item_name, default_unit FROM hardware_items WHERE id IN (?) AND is_active = 1`,
      [itemIds],
    );
    const itemMap = new Map(hardwareItems.map((item) => [Number(item.id), item]));

    for (const row of rowsToSave) {
      const item = itemMap.get(row.hardwareItemId);
      if (!item) throw new Error(`Invalid material item selected for stage: ${row.stageName}.`);
      const isNone = String(item.item_name).trim().toLowerCase() === "none";
      if (isNone) {
        if (!row.description) throw new Error(`Description is required when material is None for stage: ${row.stageName}.`);
        row.noMaterialRequired = 1;
        row.quantity = null;
        row.unit = "none";
      } else {
        if (!row.quantity || row.quantity <= 0) throw new Error(`Quantity is required for ${item.item_name} in stage: ${row.stageName}.`);
        row.noMaterialRequired = 0;
        row.unit = row.unit || item.default_unit || "pcs";
      }
      row.itemNameSnapshot = item.item_name;
    }

    await connection.query(
      `UPDATE supervisor_assignments
       SET status = 'visited', site_visit_note = ?, suggested_project_stages = ?, visited_at = NOW()
       WHERE id = ?`,
      [finalReport, JSON.stringify(cleanProjectStages), assignment.id],
    );
    await connection.query(
      `UPDATE project_requests SET visit_status = 'visited' WHERE id = ?`,
      [assignment.request_id],
    );
    await connection.query("DELETE FROM site_visit_stage_materials WHERE assignment_id = ?", [assignment.id]);

    for (const row of rowsToSave) {
      await connection.query(
        `INSERT INTO site_visit_stage_materials
         (assignment_id, request_id, supervisor_user_id, company_id, stage_order,
          stage_name, no_material_required, hardware_item_id, item_name_snapshot,
          quantity, unit, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [assignment.id, assignment.request_id, assignment.supervisor_user_id, assignment.company_id,
         row.stageOrder, row.stageName, row.noMaterialRequired, row.hardwareItemId,
         row.itemNameSnapshot, row.quantity, row.unit, row.description || null],
      );
    }

    await connection.commit();
    return res.json({
      success: true,
      message: "Site visit report with stage materials submitted successfully.",
      data: {
        assignmentId: assignment.id,
        requestId: assignment.request_id,
        status: "visited",
        siteVisitNote: finalReport,
        suggestedProjectStages: cleanProjectStages,
        stageMaterials: rowsToSave,
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Complete supervisor site visit error:", error);
    const isValidation = /Please|Invalid|Quantity|Description|required/i.test(error.message || "");
    return res.status(isValidation ? 400 : 500).json({
      success: false,
      message: error.message || "Failed to submit site visit report.",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const getHardwareItems = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const params = [];
    let whereSql = "WHERE is_active = 1";
    if (search) {
      whereSql += " AND (item_name LIKE ? OR category LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    const [items] = await db.query(
      `SELECT id, item_name AS itemName, category, default_unit AS defaultUnit, description
       FROM hardware_items
       ${whereSql}
       ORDER BY CASE WHEN item_name = 'None' THEN 0 ELSE 1 END, category, item_name`,
      params,
    );
    return res.json({ success: true, data: items });
  } catch (error) {
    console.error("Get hardware items error:", error);
    return res.status(500).json({ success: false, message: "Failed to load hardware items", error: error.message });
  }
};

router.get("/", protect, getCompanySupervisors);
router.post("/", protect, createCompanySupervisor);
router.post("/assign", protect, assignSupervisorToProject);
router.post("/assign-request", protect, assignSupervisorToRequest);
router.get("/me/projects", protect, getSupervisorProjects);
router.get("/projects", protect, getSupervisorProjects);
router.get("/assigned-projects", protect, getSupervisorProjects);
router.get("/me/activity", protect, getSupervisorActivity);
router.post("/me/progress", protect, createSupervisorProgressUpdate);
router.post("/me/daily-activity", protect, createSupervisorDailyActivity);
router.post("/me/labor", protect, createSupervisorLabor);
router.post("/me/materials", protect, createSupervisorMaterial);
router.post("/me/safety", protect, createSupervisorSafety);
router.get("/me/site-visits", protect, getSupervisorSiteVisits);
router.get("/hardware-items", protect, getHardwareItems);
router.patch("/me/site-visits/:assignmentId/complete", protect, completeSupervisorSiteVisit);

module.exports = router;