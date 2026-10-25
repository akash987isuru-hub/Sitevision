const fs = require("fs");
const path = require("path");
const db = require("../config/db");

const API_BASE_URL =
  process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

const ensureDirectory = (directoryPath) => {
  if (!fs.existsSync(directoryPath)) {
    fs.mkdirSync(directoryPath, { recursive: true });
  }
};

const sanitizeFileName = (fileName = "file") => {
  return String(fileName)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 140);
};

const getExtensionFromMime = (mimeType = "") => {
  const mimeMap = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "application/pdf": ".pdf",
  };

  return mimeMap[mimeType] || "";
};

const parseBase64File = (file) => {
  const dataUrl = file.dataUrl || file.dataURL || file.base64 || "";
  const match = String(dataUrl).match(/^data:(.+);base64,(.+)$/);

  if (!match) {
    throw new Error("Invalid file data. Please upload a valid image/file.");
  }

  const mimeType = file.mimeType || file.type || match[1];
  const buffer = Buffer.from(match[2], "base64");

  return { mimeType, buffer };
};

const saveBase64Files = async ({
  files = [],
  requestId,
  messageId = null,
  folderName,
  uploadedBy = null,
  connection = db,
}) => {
  const savedFiles = [];

  if (!Array.isArray(files) || files.length === 0) return savedFiles;

  const uploadDirectory = path.join(__dirname, "../../uploads", folderName);
  ensureDirectory(uploadDirectory);

  for (const file of files) {
    if (!file) continue;

    const { mimeType, buffer } = parseBase64File(file);
    const originalName = sanitizeFileName(
      file.originalName || file.name || "upload",
    );
    const extension =
      path.extname(originalName) || getExtensionFromMime(mimeType);
    const storedName = `${Date.now()}-${Math.round(
      Math.random() * 1e9,
    )}${extension}`;
    const absolutePath = path.join(uploadDirectory, storedName);
    const fileUrl = `${API_BASE_URL}/uploads/${folderName}/${storedName}`;
    const attachmentType = messageId ? "message_attachment" : "request_image";

    fs.writeFileSync(absolutePath, buffer);

    const [result] = await connection.query(
      `INSERT INTO project_attachments
       (
         request_id,
         message_id,
         uploaded_by,
         attachment_type,
         original_name,
         stored_name,
         file_path,
         file_url,
         mime_type,
         file_size
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        requestId,
        messageId,
        uploadedBy,
        attachmentType,
        originalName,
        storedName,
        absolutePath,
        fileUrl,
        mimeType,
        buffer.length,
      ],
    );

    savedFiles.push({
      id: result.insertId,
      messageId,
      originalName,
      storedName,
      fileUrl,
      downloadUrl: messageId
        ? `${API_BASE_URL}/api/messages/attachments/${result.insertId}/download`
        : null,
      mimeType,
      fileSize: buffer.length,
    });
  }

  return savedFiles;
};

const attachImagesToRequests = async (requests) => {
  if (!requests.length) return requests;

  const requestIds = requests.map((request) => request.id);
  const [images] = await db.query(
    `SELECT
       id,
       request_id AS requestId,
       original_name AS originalName,
       file_url AS fileUrl,
       mime_type AS mimeType,
       file_size AS fileSize,
       uploaded_at AS uploadedAt
     FROM project_attachments
     WHERE attachment_type = 'request_image'
       AND request_id IN (?)
     ORDER BY uploaded_at ASC`,
    [requestIds],
  );

  const imageMap = images.reduce((map, image) => {
    if (!map[image.requestId]) map[image.requestId] = [];
    map[image.requestId].push(image);
    return map;
  }, {});

  return requests.map((request) => ({
    ...request,
    images: imageMap[request.id] || [],
  }));
};

const emptyList = (label) => async (_req, res) => {
  return res.json({
    success: true,
    message: `${label} API is connected. No records found yet.`,
    data: [],
  });
};

const getConstructionCompanies = async (_req, res) => {
  try {
    const [companies] = await db.query(
      `SELECT
        u.id,
        u.full_name AS fullName,
        u.email,
        u.phone,
        u.company_name AS companyName,
        u.business_registration_no AS businessRegistrationNo,
        u.company_address AS companyAddress,
        u.website_link AS websiteLink,
        u.created_at AS createdAt,
        COALESCE(ROUND(AVG(p.rating), 1), 0) AS avgRating,
        COUNT(CASE WHEN p.rating > 0 THEN 1 END) AS reviewCount
      FROM users u
      LEFT JOIN projects p ON p.company_id = u.id AND p.rating > 0
      WHERE u.role = 'construction_company' AND u.status = 'active'
      GROUP BY u.id
      ORDER BY u.company_name ASC, u.full_name ASC`,
    );

    return res.json({ success: true, data: companies });
  } catch (error) {
    console.error("Get construction companies error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get construction companies",
      error: error.message,
    });
  }
};
const createProjectRequest = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const {
      companyId,
      title,
      description,
      location,
      projectType,
      siteSize,
      numberOfFloors,
      specialRequirements,
      expectedStartDate,
      expectedEndDate,
      photos,
      images,
      attachments,
    } = req.body;

    if (req.user.role !== "client") {
      return res.status(403).json({
        success: false,
        message: "Only clients can create project requests",
      });
    }

    if (!companyId || !title || !location) {
      return res.status(400).json({
        success: false,
        message:
          "Construction company, project title and location are required",
      });
    }

    const [companies] = await connection.query(
      "SELECT id FROM users WHERE id = ? AND role = 'construction_company' LIMIT 1",
      [companyId],
    );

    if (companies.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Construction company not found",
      });
    }

    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO project_requests
      (
        client_id,
        company_id,
        title,
        description,
        location,
        project_type,
        site_size,
        number_of_floors,
        special_requirements,
        budget,
        expected_start_date,
        expected_end_date,
        status,
        visit_status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 'pending', 'not_assigned')`,
      [
        req.user.id,
        companyId,
        String(title).trim(),
        description || null,
        location || null,
        projectType || null,
        siteSize || null,
        numberOfFloors || null,
        specialRequirements || null,
        expectedStartDate || null,
        expectedEndDate || null,
      ],
    );

    const requestId = result.insertId;
    const requestFiles = photos || images || attachments || [];

    if (requestFiles.length > 0) {
      await saveBase64Files({
        files: requestFiles,
        requestId,
        folderName: "project-requests",
        uploadedBy: req.user.id,
        connection,
      });
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message:
        "Project request created successfully. Company will review the site details and prepare quotation later.",
      data: {
        id: requestId,
        status: "pending",
        visitStatus: "not_assigned",
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error("Create project request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create project request",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const getCompanyProjectRequests = async (req, res) => {
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can view these requests",
      });
    }

    const [requests] = await db.query(
      `SELECT
         pr.id,
         pr.client_id AS clientId,
         pr.company_id AS companyId,
         pr.title,
         pr.description,
         pr.location,
         pr.project_type AS projectType,
         pr.site_size AS siteSize,
         pr.number_of_floors AS numberOfFloors,
         pr.special_requirements AS specialRequirements,
         pr.budget,
         pr.expected_start_date AS expectedStartDate,
         pr.expected_end_date AS expectedEndDate,
         pr.status,
         pr.visit_status AS visitStatus,
         pr.approval_status AS approvalStatus,
         pr.company_note AS companyNote,
         pr.client_note AS clientNote,
         pr.created_at AS createdAt,

         COALESCE((
           SELECT SUM(mrp.amount)
           FROM material_report_payments mrp
           WHERE mrp.project_request_id = pr.id
             AND mrp.company_id = pr.company_id
             AND mrp.client_id = pr.client_id
             AND mrp.status = 'completed'
         ), 0) AS paidAmount,
         COALESCE((
           SELECT COUNT(*)
           FROM material_report_payments mrp
           WHERE mrp.project_request_id = pr.id
             AND mrp.company_id = pr.company_id
             AND mrp.client_id = pr.client_id
             AND mrp.status = 'completed'
         ), 0) AS paymentCount,
         (
           SELECT mrpp.plan_type
           FROM material_report_payment_plans mrpp
           WHERE mrpp.project_request_id = pr.id
             AND mrpp.company_id = pr.company_id
             AND mrpp.client_id = pr.client_id
           ORDER BY mrpp.id DESC
           LIMIT 1
         ) AS paymentPlan,
         (
           SELECT mrpp.status
           FROM material_report_payment_plans mrpp
           WHERE mrpp.project_request_id = pr.id
             AND mrpp.company_id = pr.company_id
             AND mrpp.client_id = pr.client_id
           ORDER BY mrpp.id DESC
           LIMIT 1
         ) AS paymentStatus,
         COALESCE((
           SELECT mrpp.total_amount
           FROM material_report_payment_plans mrpp
           WHERE mrpp.project_request_id = pr.id
             AND mrpp.company_id = pr.company_id
             AND mrpp.client_id = pr.client_id
           ORDER BY mrpp.id DESC
           LIMIT 1
         ), 0) AS paymentTotalAmount,
         COALESCE((
           SELECT mrpp.remaining_amount
           FROM material_report_payment_plans mrpp
           WHERE mrpp.project_request_id = pr.id
             AND mrpp.company_id = pr.company_id
             AND mrpp.client_id = pr.client_id
           ORDER BY mrpp.id DESC
           LIMIT 1
         ), 0) AS paymentRemainingAmount,

         client.id AS clientUserId,
         client.full_name AS clientName,
         client.email AS clientEmail,
         client.phone AS clientPhone,

         sa.id AS siteVisitAssignmentId,
         sa.status AS siteVisitAssignmentStatus,
         sa.site_visit_note AS siteVisitNote,
         sa.suggested_project_stages AS suggestedProjectStages,
         sa.visited_at AS siteVisitedAt,
         sa.assigned_at AS siteVisitAssignedAt,

         supervisor.id AS siteVisitSupervisorId,
         supervisor.full_name AS siteVisitSupervisorName,
         supervisor.email AS siteVisitSupervisorEmail
       FROM project_requests pr
       JOIN users client ON client.id = pr.client_id
       LEFT JOIN supervisor_assignments sa
         ON sa.id = (
           SELECT sa2.id
           FROM supervisor_assignments sa2
           WHERE sa2.request_id = pr.id
             AND sa2.company_id = pr.company_id
             AND sa2.assignment_type = 'site_visit'
             AND sa2.status IN ('assigned', 'visited')
           ORDER BY sa2.visited_at DESC, sa2.assigned_at DESC
           LIMIT 1
         )
       LEFT JOIN users supervisor
         ON supervisor.id = sa.supervisor_user_id
       WHERE pr.company_id = ?
         AND pr.status NOT IN ('rejected', 'declined', 'cancelled', 'canceled')
       ORDER BY pr.created_at DESC`,
      [req.user.id],
    );

    const assignmentIds = requests
      .map((request) => request.siteVisitAssignmentId)
      .filter(Boolean);

    let stageMaterialsByAssignment = {};

    if (assignmentIds.length > 0) {
      const [materialRows] = await db.query(
        `SELECT
           sm.id,
           sm.assignment_id AS assignmentId,
           sm.request_id AS requestId,
           sm.stage_order AS stageOrder,
           sm.stage_name AS stageName,
           sm.no_material_required AS noMaterialRequired,
           sm.hardware_item_id AS hardwareItemId,
           sm.item_name_snapshot AS itemName,
           sm.quantity,
           sm.unit,
           sm.description
         FROM site_visit_stage_materials sm
         WHERE sm.assignment_id IN (?)
         ORDER BY sm.stage_order, sm.id`,
        [assignmentIds],
      );

      stageMaterialsByAssignment = materialRows.reduce((acc, item) => {
        const key = String(item.assignmentId);
        if (!acc[key]) acc[key] = [];
        acc[key].push({
          ...item,
          noMaterialRequired: Boolean(item.noMaterialRequired),
        });
        return acc;
      }, {});
    }

    return res.json({
      success: true,
      data: requests.map((request) => ({
        ...request,
        stageMaterials:
          stageMaterialsByAssignment[String(request.siteVisitAssignmentId)] ||
          [],
      })),
    });
  } catch (error) {
    console.error("Get company project requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get project requests",
      error: error.message,
    });
  }
};

const getClientProjectRequests = async (req, res) => {
  try {
    if (req.user.role !== "client") {
      return res.status(403).json({
        success: false,
        message: "Only clients can view their project requests",
      });
    }

    const [requests] = await db.query(
      `SELECT
         pr.id,
         pr.title,
         pr.description,
         pr.location,
         pr.project_type AS projectType,
         pr.site_size AS siteSize,
         pr.number_of_floors AS numberOfFloors,
         pr.special_requirements AS specialRequirements,
         pr.budget,
         pr.expected_start_date AS expectedStartDate,
         pr.expected_end_date AS expectedEndDate,
         CASE
           WHEN pr.approval_status = 'closed' THEN 'rejected'
           ELSE pr.status
         END AS status,
         pr.visit_status AS visitStatus,
         pr.created_at AS createdAt,

         u.id AS companyId,
         u.full_name AS companyOwnerName,
         u.email AS companyEmail,
         u.phone AS companyPhone,
         u.company_name AS companyName,
         u.company_address AS companyAddress,
         u.website_link AS websiteLink,

         pr.id AS approvalId,
         pr.approval_status AS approvalStatus,

         p.id AS projectId,

         q.id AS quotationId,
         q.quotation_title AS quotationTitle,
         q.material_cost AS materialCost,
         q.labor_cost AS laborCost,
         q.transport_cost AS transportCost,
         q.other_cost AS otherCost,
         q.total_amount AS quotationTotal,
         q.note AS quotationNote,
         q.status AS quotationStatus,
         q.sent_at AS quotationSentAt,
         q.accepted_at AS quotationAcceptedAt,
         q.rejected_at AS quotationRejectedAt
       FROM project_requests pr
       JOIN users u ON u.id = pr.company_id
       LEFT JOIN projects p ON p.request_id = pr.id
       LEFT JOIN project_quotations q
         ON q.id = (
           SELECT q2.id
           FROM project_quotations q2
           WHERE q2.request_id = pr.id
           ORDER BY q2.created_at DESC
           LIMIT 1
         )
       WHERE pr.client_id = ?
       ORDER BY pr.created_at DESC`,
      [req.user.id],
    );

    return res.json({
      success: true,
      data: await attachImagesToRequests(requests),
    });
  } catch (error) {
    console.error("Get client project requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get client project requests",
      error: error.message,
    });
  }
};

const rejectProjectRequest = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;

    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can reject requests",
      });
    }

    await connection.beginTransaction();

    const [requests] = await connection.query(
      `SELECT id
       FROM project_requests
       WHERE id = ?
         AND company_id = ?
         AND status <> 'project_accepted'
       LIMIT 1
       FOR UPDATE`,
      [id, req.user.id],
    );

    if (requests.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Pending project request not found",
      });
    }

    await connection.query(
      `UPDATE project_requests
       SET approval_status = 'closed',
           company_note = 'Project request rejected by construction company',
           updated_at = NOW()
       WHERE id = ?`,
      [id],
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Project request rejected successfully",
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Reject project request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reject project request",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const confirmProjectRequest = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;
    const { note } = req.body || {};

    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can confirm requests",
      });
    }

    await connection.beginTransaction();

    const [requests] = await connection.query(
      `SELECT id, client_id, company_id, status
       FROM project_requests
       WHERE id = ? AND company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [id, req.user.id],
    );

    if (requests.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Project request not found",
      });
    }

    await connection.query(
      `UPDATE project_requests
       SET status = 'confirmed',
           visit_status = CASE
             WHEN visit_status = 'not_assigned' THEN 'not_assigned'
             ELSE visit_status
           END,
           approval_status = 'in_discussion',
           company_note = ?,
           confirmed_by = ?,
           confirmed_at = COALESCE(confirmed_at, NOW()),
           updated_at = NOW()
       WHERE id = ?`,
      [note || null, req.user.id, id],
    );

    await connection.commit();

    return res.json({
      success: true,
      message:
        "Project request confirmed. Next step is assigning a supervisor for the site visit.",
      data: {
        requestId: Number(id),
        approvalId: Number(id),
        status: "confirmed",
        visitStatus: "not_assigned",
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Confirm project request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm project request",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const updateProjectRequestStatus = async (req, res) => {
  const { status } = req.body;

  if (status === "rejected") {
    return rejectProjectRequest(req, res);
  }

  if (["accepted", "confirmed"].includes(status)) {
    return confirmProjectRequest(req, res);
  }

  return res.status(400).json({
    success: false,
    message: "Status must be accepted/confirmed or rejected",
  });
};

const getCompanyApprovals = async (req, res) => {
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can view approvals",
      });
    }

    const [approvals] = await db.query(
      `SELECT
         pr.id,
         pr.id AS requestId,
         pr.approval_status AS status,
         pr.company_note AS companyNote,
         pr.client_note AS clientNote,
         pr.confirmed_at AS confirmedAt,
         pr.project_accepted_at AS projectAcceptedAt,
         pr.title,
         pr.description,
         pr.location,
         pr.project_type AS projectType,
         pr.site_size AS siteSize,
         pr.number_of_floors AS numberOfFloors,
         pr.special_requirements AS specialRequirements,
         pr.budget,
         pr.visit_status AS visitStatus,
         pr.expected_start_date AS expectedStartDate,
         pr.expected_end_date AS expectedEndDate,
         client.id AS clientId,
         client.full_name AS clientName,
         client.email AS clientEmail,
         client.phone AS clientPhone,
         p.id AS projectId,
         q.id AS quotationId,
         q.total_amount AS quotationTotal,
         q.status AS quotationStatus
       FROM project_requests pr
       JOIN users client ON client.id = pr.client_id
       LEFT JOIN projects p ON p.request_id = pr.id
       LEFT JOIN project_quotations q
         ON q.id = (
           SELECT q2.id
           FROM project_quotations q2
           WHERE q2.request_id = pr.id
           ORDER BY q2.created_at DESC
           LIMIT 1
         )
       WHERE pr.company_id = ?
         AND pr.approval_status <> 'not_started'
       ORDER BY pr.updated_at DESC, pr.created_at DESC`,
      [req.user.id],
    );

    return res.json({ success: true, data: approvals });
  } catch (error) {
    console.error("Get company approvals error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get approvals",
      error: error.message,
    });
  }
};

const getCompanyProjects = async (req, res) => {
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can view projects",
      });
    }

    const [projects] = await db.query(
      `SELECT
          p.id,
          p.request_id AS requestId,
          p.request_id AS approvalId,
          p.title AS name,
          p.description,
          p.location,
          p.budget,
          p.current_stage AS stage,
          p.progress_percentage AS progress,
          p.status,
          p.rating,           -- ✅ PUTHUSA ADD PANNUNA RATING COLUMN
          p.client_review,    -- ✅ PUTHUSA ADD PANNUNA REVIEW COLUMN
          p.start_date AS startDate,
          p.expected_end_date AS expectedEndDate,
          p.created_at AS createdAt,
          client.full_name AS clientName,
          client.email AS clientEmail,
          client.phone AS clientPhone,
          supervisor.id AS assignedSupervisorId,
          supervisor.full_name AS assignedSupervisorName,
          supervisor.email AS assignedSupervisorEmail,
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
        LEFT JOIN supervisor_assignments sa
          ON sa.id = (
            SELECT sa2.id
            FROM supervisor_assignments sa2
            WHERE (sa2.project_id = p.id OR sa2.request_id = p.request_id)
              AND sa2.status IN ('assigned', 'visited')
            ORDER BY sa2.assigned_at DESC
            LIMIT 1
          )
        LEFT JOIN users supervisor ON supervisor.id = sa.supervisor_user_id
        WHERE p.company_id = ?
        ORDER BY p.created_at DESC`,
      [req.user.id],
    );

    return res.json({ success: true, data: projects });
  } catch (error) {
    console.error("Get company projects error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get projects",
      error: error.message,
    });
  }
};

const getClientProjects = async (req, res) => {
  try {
    if (req.user.role !== "client") {
      return res.status(403).json({
        success: false,
        message: "Only clients can view projects",
      });
    }

    const [projects] = await db.query(
      `SELECT
          p.id,
          p.request_id AS requestId,
          p.request_id AS approvalId,
          p.title AS name,
          p.description,
          p.location,
          p.budget,
          p.current_stage AS stage,
          p.progress_percentage AS progress,
          p.status,
          p.start_date AS startDate,
          p.expected_end_date AS expectedEndDate,
          p.created_at AS createdAt,
          company.company_name AS companyName,
          company.full_name AS companyOwnerName,
          company.email AS companyEmail,
          company.phone AS companyPhone,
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
        JOIN users company ON company.id = p.company_id
        WHERE p.client_id = ?
        ORDER BY p.created_at DESC`,
      [req.user.id],
    );

    return res.json({ success: true, data: projects });
  } catch (error) {
    console.error("Get client projects error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get client projects",
      error: error.message,
    });
  }
};

const acceptApprovalProject = async (req, res) => {
  const connection = await db.getConnection();

  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can approve projects",
      });
    }

    const requestId = Number(req.params.approvalId || 0);

    if (!requestId) {
      return res.status(400).json({
        success: false,
        message: "A valid project request ID is required",
      });
    }

    await connection.beginTransaction();

    const [requestRows] = await connection.query(
      `SELECT
         pr.id,
         pr.client_id,
         pr.company_id,
         pr.title,
         pr.description,
         pr.location,
         pr.budget,
         pr.expected_start_date,
         pr.expected_end_date,
         pr.status,
         pr.approval_status
       FROM project_requests pr
       WHERE pr.id = ?
         AND pr.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (requestRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Accepted project request not found",
      });
    }

    const projectRequest = requestRows[0];
    const requestStatus = String(projectRequest.status || "").toLowerCase();
    const approvalStatus = String(
      projectRequest.approval_status || "",
    ).toLowerCase();

    if (approvalStatus === "closed") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "A rejected or closed project request cannot be approved",
      });
    }

    if (requestStatus === "pending") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Accept the client project request before approving the project",
      });
    }

    const [paymentRows] = await connection.query(
      `SELECT
         COALESCE(SUM(amount), 0) AS totalPaid,
         COUNT(*) AS paymentCount
       FROM material_report_payments
       WHERE project_request_id = ?
         AND client_id = ?
         AND company_id = ?
         AND status = 'completed'`,
      [requestId, projectRequest.client_id, projectRequest.company_id],
    );

    const totalPaid = Number(paymentRows[0]?.totalPaid || 0);
    const paymentCount = Number(paymentRows[0]?.paymentCount || 0);

    if (totalPaid <= 0 || paymentCount <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Project can be approved only after the client completes at least one payment",
      });
    }

    const [reportRows] = await connection.query(
      `SELECT
         id,
         total_amount,
         status,
         revision_number
       FROM client_material_reports
       WHERE project_request_id = ?
         AND client_id = ?
         AND company_id = ?
         AND status = 'accepted'
       ORDER BY revision_number DESC, id DESC
       LIMIT 1
       FOR UPDATE`,
      [requestId, projectRequest.client_id, projectRequest.company_id],
    );

    if (reportRows.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "An accepted final material report is required before the project can be approved",
      });
    }

    const finalBudget = Number(
      reportRows[0].total_amount || projectRequest.budget || 0,
    );

    const [existingProjects] = await connection.query(
      `SELECT id
       FROM projects
       WHERE request_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId],
    );

    let projectId = existingProjects[0]?.id || null;

    if (!projectId) {
      const [projectResult] = await connection.query(
        `INSERT INTO projects
         (
           request_id,
           client_id,
           company_id,
           title,
           description,
           location,
           budget,
           start_date,
           expected_end_date,
           status,
           current_stage,
           progress_percentage
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 'Planning', 0)`,
        [
          requestId,
          projectRequest.client_id,
          projectRequest.company_id,
          projectRequest.title,
          projectRequest.description,
          projectRequest.location,
          finalBudget,
          projectRequest.expected_start_date || null,
          projectRequest.expected_end_date || null,
        ],
      );

      projectId = projectResult.insertId;
    } else {
      await connection.query(
        `UPDATE projects
         SET budget = ?,
             status = 'active',
             updated_at = NOW()
         WHERE id = ?`,
        [finalBudget, projectId],
      );
    }

    await connection.query(
      `UPDATE project_requests
       SET status = 'project_accepted',
           approval_status = 'project_accepted',
           budget = ?,
           project_accepted_by = ?,
           project_accepted_at = COALESCE(project_accepted_at, NOW()),
           company_note = 'Project approved by construction company after client payment',
           updated_at = NOW()
       WHERE id = ?`,
      [finalBudget, req.user.id, requestId],
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Project approved and moved to Active Projects successfully",
      data: {
        requestId,
        projectId,
        paidAmount: totalPaid,
        paymentCount,
        budget: finalBudget,
        status: "active",
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Approve accepted project error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to approve project",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const getRecentUpdates = async (req, res) => {
  try {
    if (!["construction_company", "client", "supervisor"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view project updates",
      });
    }

    let whereSql = "";
    const params = [];

    if (req.user.role === "construction_company") {
      whereSql = "p.company_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "client") {
      whereSql = "p.client_id = ? AND pu.client_visible = 1";
      params.push(req.user.id);
    } else {
      whereSql = "pu.supervisor_user_id = ?";
      params.push(req.user.id);
    }

    const [updates] = await db.query(
      `SELECT
         pu.id,
         pu.project_id AS projectId,
         p.title AS project,
         p.title AS projectName,
         COALESCE(pu.title, pu.stage, 'Project update') AS title,
         pu.update_type AS updateType,
         pu.stage,
         pu.note AS description,
         pu.status,
         pu.progress_percentage AS progress,
         pu.client_visible AS clientVisible,
         pu.created_at AS createdAt,
         supervisor.full_name AS supervisorName
       FROM project_updates pu
       JOIN projects p ON p.id = pu.project_id
       LEFT JOIN users supervisor ON supervisor.id = pu.supervisor_user_id
       WHERE ${whereSql}
       ORDER BY pu.created_at DESC
       LIMIT 200`,
      params,
    );

    return res.json({ success: true, data: updates });
  } catch (error) {
    console.error("Get recent updates error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get recent updates",
      error: error.message,
    });
  }
};



const getProjectUpdates = async (req, res) => {
  try {
    const projectId = Number(req.params.projectId);

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: "Project is required",
      });
    }

    let accessSql = "";
    const accessParams = [projectId];

    if (req.user.role === "construction_company") {
      accessSql = "p.company_id = ?";
      accessParams.push(req.user.id);
    } else if (req.user.role === "client") {
      accessSql = "p.client_id = ?";
      accessParams.push(req.user.id);
    } else if (req.user.role === "supervisor") {
      accessSql = `EXISTS (
        SELECT 1
        FROM supervisor_assignments sa
        WHERE sa.project_id = p.id
          AND sa.supervisor_user_id = ?
          AND sa.assignment_type = 'project_supervision'
          AND sa.status = 'assigned'
      )`;
      accessParams.push(req.user.id);
    } else {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view project updates",
      });
    }

    const [projects] = await db.query(
      `SELECT p.id
       FROM projects p
       WHERE p.id = ? AND ${accessSql}
       LIMIT 1`,
      accessParams,
    );

    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const params = [projectId];
    let visibilitySql = "";

    if (req.user.role === "client") {
      visibilitySql = "AND pu.client_visible = 1";
    }

    const [updates] = await db.query(
      `SELECT
         pu.id,
         pu.project_id AS projectId,
         p.title AS projectName,
         pu.update_type AS updateType,
         COALESCE(pu.title, pu.stage, 'Project update') AS title,
         pu.stage,
         pu.note AS description,
         pu.progress_percentage AS progress,
         pu.status,
         pu.client_visible AS clientVisible,
         pu.created_at AS createdAt,
         supervisor.full_name AS supervisorName
       FROM project_updates pu
       JOIN projects p ON p.id = pu.project_id
       LEFT JOIN users supervisor ON supervisor.id = pu.supervisor_user_id
       WHERE pu.project_id = ?
       ${visibilitySql}
       ORDER BY pu.created_at DESC`,
      params,
    );

    return res.json({ success: true, data: updates });
  } catch (error) {
    console.error("Get project updates error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load project update history",
      error: error.message,
    });
  }
};

const createProgressUpdate = async (req, res) => {
  try {
    const { projectId, progress, stage, note, supervisorId } = req.body;

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: "Project is required",
      });
    }

    if (!["construction_company", "supervisor"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message:
          "Only construction companies or supervisors can update project progress",
      });
    }

    let resolvedSupervisorId = supervisorId || null;

    if (req.user.role === "construction_company") {
      const [projects] = await db.query(
        `SELECT id FROM projects WHERE id = ? AND company_id = ? LIMIT 1`,
        [projectId, req.user.id],
      );

      if (projects.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Project not found",
        });
      }

      if (resolvedSupervisorId) {
        const [supervisors] = await db.query(
          `SELECT id
           FROM users
           WHERE id = ?
             AND role = 'supervisor'
             AND employer_company_id = ?
             AND status = 'active'
           LIMIT 1`,
          [resolvedSupervisorId, req.user.id],
        );

        if (supervisors.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Supervisor not found for this company",
          });
        }
      }
    } else {
      const [assignments] = await db.query(
        `SELECT supervisor_user_id
         FROM supervisor_assignments
         WHERE supervisor_user_id = ?
           AND project_id = ?
           AND assignment_type = 'project_supervision'
           AND status = 'assigned'
         LIMIT 1`,
        [req.user.id, projectId],
      );

      if (assignments.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Assigned project not found",
        });
      }

      resolvedSupervisorId = req.user.id;
    }

    const progressValue = Math.max(0, Math.min(100, Number(progress || 0)));
    const finalStage = stage || "Progress update";

    await db.query(
      `UPDATE projects
       SET progress_percentage = ?, current_stage = ?, updated_at = NOW()
       WHERE id = ?`,
      [progressValue, finalStage, projectId],
    );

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
       VALUES (?, ?, ?, 'progress', ?, ?, ?, ?, 'Updated', 1)`,
      [
        projectId,
        resolvedSupervisorId,
        req.user.id,
        finalStage,
        finalStage,
        note || null,
        progressValue,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Progress update saved",
      data: { id: result.insertId },
    });
  } catch (error) {
    console.error("Create progress update error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save progress update",
      error: error.message,
    });
  }
};

const getMaterialRequests = async (req, res) => {
  try {
    let whereSql = "";
    const params = [];

    if (req.user.role === "construction_company") {
      whereSql = "mr.company_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "supervisor") {
      whereSql = "mr.supervisor_user_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "client") {
      whereSql = "p.client_id = ?";
      params.push(req.user.id);
    } else {
      return res.status(403).json({ success: false, message: "Not allowed" });
    }

    const [rows] = await db.query(
      `SELECT
         mr.id,
         mr.project_id AS projectId,
         p.request_id AS projectRequestId,
         p.title AS projectName,
         p.location AS projectLocation,
         p.client_id AS clientId,
         mr.supervisor_user_id AS supervisorUserId,
         supervisor.full_name AS supervisorName,
         mr.company_id AS companyId,
         mr.hardware_item_id AS hardwareItemId,
         mr.supplier_id AS supplierId,
         COALESCE(supplier.company_name, supplier.full_name, supplier.email) AS supplierName,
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
         mr.supplier_sent_at AS supplierSentAt,
         mr.supplier_delivered_at AS supplierDeliveredAt,
         mr.supervisor_confirmed_quantity AS supervisorConfirmedQuantity,
         mr.supervisor_confirmation_note AS supervisorConfirmationNote,
         mr.supervisor_issue_note AS supervisorIssueNote,
         mr.supervisor_confirmed_at AS supervisorConfirmedAt,
         mr.created_at AS createdAt,
         mr.updated_at AS updatedAt,
         CONCAT(COALESCE(NULLIF(mr.material_name, ''), 'Material'), ' - ', mr.quantity) AS title,
         CONCAT(
           'Project: ', p.title,
           IF(supervisor.full_name IS NULL, '', CONCAT(' | Supervisor: ', supervisor.full_name)),
           IF(mr.note IS NULL OR mr.note = '', '', CONCAT(' | Note: ', mr.note))
         ) AS description
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       LEFT JOIN users supervisor ON supervisor.id = mr.supervisor_user_id
       LEFT JOIN users supplier ON supplier.id = mr.supplier_id
       WHERE ${whereSql}
       ORDER BY mr.created_at DESC`,
      params,
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Get material requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get material requests",
      error: error.message,
    });
  }
};


const createMaterialRequest = async (req, res) => {
  try {
    const { projectId, material, materialName, quantity, note, supervisorId } =
      req.body;
    const finalMaterial = String(materialName || material || "").trim();

    if (!["construction_company", "supervisor"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only companies or supervisors can create material requests",
      });
    }

    if (!projectId || !finalMaterial || !quantity) {
      return res.status(400).json({
        success: false,
        message: "Project, material and quantity are required",
      });
    }

    let companyId = req.user.id;
    let resolvedSupervisorId = supervisorId || null;

    if (req.user.role === "construction_company") {
      const [projects] = await db.query(
        `SELECT id, company_id
         FROM projects
         WHERE id = ? AND company_id = ?
         LIMIT 1`,
        [projectId, req.user.id],
      );

      if (projects.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Project not found",
        });
      }

      if (resolvedSupervisorId) {
        const [supervisors] = await db.query(
          `SELECT id
           FROM users
           WHERE id = ?
             AND role = 'supervisor'
             AND employer_company_id = ?
             AND status = 'active'
           LIMIT 1`,
          [resolvedSupervisorId, req.user.id],
        );

        if (supervisors.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Supervisor not found for this company",
          });
        }
      }
    } else {
      const [assignments] = await db.query(
        `SELECT company_id, supervisor_user_id
         FROM supervisor_assignments
         WHERE project_id = ?
           AND supervisor_user_id = ?
           AND assignment_type = 'project_supervision'
           AND status = 'assigned'
         LIMIT 1`,
        [projectId, req.user.id],
      );

      if (assignments.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Assigned project not found",
        });
      }

      companyId = assignments[0].company_id;
      resolvedSupervisorId = assignments[0].supervisor_user_id;
    }

    if (!resolvedSupervisorId) {
      return res.status(400).json({
        success: false,
        message: "Please select a supervisor for this material request",
      });
    }

    const [result] = await db.query(
      `INSERT INTO material_requests
       (
         project_id,
         supervisor_user_id,
         company_id,
         material,
         material_name,
         quantity,
         note,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        projectId,
        resolvedSupervisorId,
        companyId,
        finalMaterial,
        finalMaterial,
        String(quantity).trim(),
        note || null,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Material request saved",
      data: { id: result.insertId },
    });
  } catch (error) {
    console.error("Create material request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save material request",
      error: error.message,
    });
  }
};

const getSafetyReports = async (req, res) => {
  try {
    let whereSql = "";
    const params = [];

    if (req.user.role === "construction_company") {
      whereSql = "sr.company_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "supervisor") {
      whereSql = "sr.supervisor_user_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "client") {
      whereSql = "p.client_id = ?";
      params.push(req.user.id);
    } else {
      return res.status(403).json({ success: false, message: "Not allowed" });
    }

    const [rows] = await db.query(
      `SELECT
         sr.id,
         sr.project_id AS projectId,
         p.title AS projectName,
         p.location AS projectLocation,
         sr.supervisor_user_id AS supervisorUserId,
         supervisor.full_name AS supervisorName,
         sr.company_id AS companyId,
         sr.issue_type AS issueType,
         sr.report_type AS reportType,
         sr.title,
         sr.description,
         sr.severity,
         sr.status,
         sr.created_at AS createdAt,
         sr.updated_at AS updatedAt
       FROM safety_reports sr
       JOIN projects p ON p.id = sr.project_id
       LEFT JOIN users supervisor ON supervisor.id = sr.supervisor_user_id
       WHERE ${whereSql}
       ORDER BY sr.created_at DESC`,
      params,
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Get safety reports error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get safety reports",
      error: error.message,
    });
  }
};


const getLaborRecords = async (req, res) => {
  try {
    let whereSql = "";
    const params = [];

    if (req.user.role === "construction_company") {
      whereSql = "la.company_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "supervisor") {
      whereSql = "la.supervisor_user_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "client") {
      whereSql = "p.client_id = ?";
      params.push(req.user.id);
    } else {
      return res.status(403).json({ success: false, message: "Not allowed" });
    }

    const [rows] = await db.query(
      `SELECT
         la.id,
         la.project_id AS projectId,
         p.title AS projectName,
         p.location AS projectLocation,
         la.supervisor_user_id AS supervisorUserId,
         supervisor.full_name AS supervisorName,
         la.company_id AS companyId,
         la.attendance_date AS attendanceDate,
         la.total_workers AS totalWorkers,
         la.present_workers AS presentWorkers,
         la.absent_workers AS absentWorkers,
         la.overtime_hours AS overtimeHours,
         la.note,
         CONCAT(la.present_workers, '/', la.total_workers, ' present') AS status,
         la.created_at AS createdAt,
         la.updated_at AS updatedAt,
         CONCAT('Labor Attendance - ', p.title) AS title,
         CONCAT(
           'Date: ', la.attendance_date,
           ' | Present: ', la.present_workers, '/', la.total_workers,
           IF(supervisor.full_name IS NULL, '', CONCAT(' | Supervisor: ', supervisor.full_name)),
           IF(la.note IS NULL OR la.note = '', '', CONCAT(' | Note: ', la.note))
         ) AS description
       FROM labor_attendance la
       JOIN projects p ON p.id = la.project_id
       LEFT JOIN users supervisor ON supervisor.id = la.supervisor_user_id
       WHERE ${whereSql}
       ORDER BY la.attendance_date DESC, la.created_at DESC`,
      params,
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Get labor records error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get labor records",
      error: error.message,
    });
  }
};


const getLaborSummary = async (req, res) => {
  try {
    if (req.user.role !== "construction_company") {
      return res.json({
        success: true,
        data: { attendancePercentage: 0 },
      });
    }

    const [rows] = await db.query(
      `SELECT
         COALESCE(SUM(total_workers), 0) AS totalWorkers,
         COALESCE(SUM(present_workers), 0) AS presentWorkers
       FROM labor_attendance
       WHERE company_id = ?`,
      [req.user.id],
    );

    const total = Number(rows[0]?.totalWorkers || 0);
    const present = Number(rows[0]?.presentWorkers || 0);

    return res.json({
      success: true,
      data: {
        attendancePercentage:
          total > 0 ? Math.round((present / total) * 100) : 0,
      },
    });
  } catch (error) {
    console.error("Get labor summary error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get labor summary",
      error: error.message,
    });
  }
};

const getSuppliers = async (req, res) => {
  try {
    const [registeredSuppliers] = await db.query(
      `SELECT
        id,
        company_name AS title,
        CONCAT(
          'Registered Supplier / Hardware Store',
          IF(company_address IS NULL OR company_address = '', '', CONCAT(' | Location: ', company_address)),
          IF(website_link IS NULL OR website_link = '', '', CONCAT(' | Website: ', website_link))
        ) AS description,
        'registered' AS status,
        created_at AS createdAt,
        company_name AS supplierName,
        company_address AS location,
        website_link AS websiteLink
       FROM users
       WHERE role = 'supplier'
         AND status = 'active'
       ORDER BY company_name ASC, full_name ASC`,
    );

    let collaboratedSuppliers = [];

    if (req.user.role === "construction_company") {
      try {
        const [rows] = await db.query(
          `SELECT
             id,
             supplier_name AS title,
             CONCAT(
               'Collaborated Supplier',
               IF(supplier_location IS NULL OR supplier_location = '', '', CONCAT(' | Location: ', supplier_location))
             ) AS description,
             'collaborated' AS status,
             created_at AS createdAt,
             supplier_name AS supplierName,
             supplier_location AS location,
             NULL AS websiteLink
           FROM company_collaborated_suppliers
           WHERE company_id = ?
           ORDER BY created_at DESC`,
          [req.user.id],
        );

        collaboratedSuppliers = rows;
      } catch (error) {
        if (error.code !== "ER_NO_SUCH_TABLE") throw error;
      }
    }

    return res.json({
      success: true,
      data: [...collaboratedSuppliers, ...registeredSuppliers],
    });
  } catch (error) {
    console.error("Get suppliers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get suppliers",
      error: error.message,
    });
  }
};

const calculateQuotationTotal = ({
  materialCost = 0,
  laborCost = 0,
  transportCost = 0,
  otherCost = 0,
}) => {
  return (
    Number(materialCost || 0) +
    Number(laborCost || 0) +
    Number(transportCost || 0) +
    Number(otherCost || 0)
  );
};

const createProjectQuotation = async (req, res) => {
  const connection = await db.getConnection();

  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can create quotations",
      });
    }

    const { requestId } = req.params;
    const {
      quotationTitle = "Project Quotation",
      materialCost = 0,
      laborCost = 0,
      transportCost = 0,
      otherCost = 0,
      note,
    } = req.body || {};

    await connection.beginTransaction();

    const [requests] = await connection.query(
      `SELECT id, client_id, company_id, status
       FROM project_requests
       WHERE id = ? AND company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (requests.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Project request not found for this company",
      });
    }

    const request = requests[0];
    const totalAmount = calculateQuotationTotal({
      materialCost,
      laborCost,
      transportCost,
      otherCost,
    });

    if (totalAmount <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Quotation total amount must be greater than 0",
      });
    }

    const [result] = await connection.query(
      `INSERT INTO project_quotations
       (
        request_id,
        client_id,
        company_id,
        quotation_title,
        material_cost,
        labor_cost,
        transport_cost,
        other_cost,
        total_amount,
        note,
        status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        request.id,
        request.client_id,
        request.company_id,
        quotationTitle,
        Number(materialCost || 0),
        Number(laborCost || 0),
        Number(transportCost || 0),
        Number(otherCost || 0),
        totalAmount,
        note || null,
      ],
    );

    await connection.query(
      `UPDATE project_requests
       SET visit_status = 'quotation_preparing'
       WHERE id = ?`,
      [request.id],
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Quotation draft created successfully",
      data: {
        id: result.insertId,
        requestId: request.id,
        totalAmount,
        status: "draft",
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error("Create quotation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create quotation",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const sendProjectQuotation = async (req, res) => {
  const connection = await db.getConnection();

  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can send quotations",
      });
    }

    const { quotationId } = req.params;

    await connection.beginTransaction();

    const [quotations] = await connection.query(
      `SELECT id, request_id, company_id, status
       FROM project_quotations
       WHERE id = ? AND company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [quotationId, req.user.id],
    );

    if (quotations.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Quotation not found",
      });
    }

    const quotation = quotations[0];

    await connection.query(
      `UPDATE project_quotations
       SET status = 'sent',
           sent_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [quotation.id],
    );

    await connection.query(
      `UPDATE project_requests
       SET visit_status = 'quotation_sent'
       WHERE id = ?`,
      [quotation.request_id],
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Quotation sent to client successfully",
      data: {
        id: quotation.id,
        requestId: quotation.request_id,
        status: "sent",
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error("Send quotation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send quotation",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const getClientQuotations = async (req, res) => {
  try {
    if (req.user.role !== "client") {
      return res.status(403).json({
        success: false,
        message: "Only clients can view their quotations",
      });
    }

    const [quotations] = await db.query(
      `SELECT
        q.id,
        q.request_id AS requestId,
        q.quotation_title AS quotationTitle,
        q.material_cost AS materialCost,
        q.labor_cost AS laborCost,
        q.transport_cost AS transportCost,
        q.other_cost AS otherCost,
        q.total_amount AS totalAmount,
        q.note,
        q.status,
        q.sent_at AS sentAt,
        q.accepted_at AS acceptedAt,
        q.rejected_at AS rejectedAt,
        pr.title AS projectTitle,
        pr.location,
        company.company_name AS companyName,
        company.full_name AS companyOwnerName
       FROM project_quotations q
       JOIN project_requests pr ON pr.id = q.request_id
       JOIN users company ON company.id = q.company_id
       WHERE q.client_id = ?
       ORDER BY q.created_at DESC`,
      [req.user.id],
    );

    return res.json({
      success: true,
      data: quotations,
    });
  } catch (error) {
    console.error("Get client quotations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load quotations",
      error: error.message,
    });
  }
};

const getCompanyQuotations = async (req, res) => {
  try {
    if (req.user.role !== "construction_company") {
      return res.status(403).json({
        success: false,
        message: "Only construction companies can view quotations",
      });
    }

    const [quotations] = await db.query(
      `SELECT
        q.id,
        q.request_id AS requestId,
        q.quotation_title AS quotationTitle,
        q.material_cost AS materialCost,
        q.labor_cost AS laborCost,
        q.transport_cost AS transportCost,
        q.other_cost AS otherCost,
        q.total_amount AS totalAmount,
        q.note,
        q.status,
        q.sent_at AS sentAt,
        q.accepted_at AS acceptedAt,
        q.rejected_at AS rejectedAt,
        pr.title AS projectTitle,
        pr.location,
        client.full_name AS clientName,
        client.email AS clientEmail
       FROM project_quotations q
       JOIN project_requests pr ON pr.id = q.request_id
       JOIN users client ON client.id = q.client_id
       WHERE q.company_id = ?
       ORDER BY q.created_at DESC`,
      [req.user.id],
    );

    return res.json({
      success: true,
      data: quotations,
    });
  } catch (error) {
    console.error("Get company quotations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load company quotations",
      error: error.message,
    });
  }
};

const acceptProjectQuotation = async (req, res) => {
  const connection = await db.getConnection();

  try {
    if (req.user.role !== "client") {
      return res.status(403).json({
        success: false,
        message: "Only clients can accept quotations",
      });
    }

    const { quotationId } = req.params;

    await connection.beginTransaction();

    const [quotations] = await connection.query(
      `SELECT
         q.id,
         q.request_id,
         q.client_id,
         q.company_id,
         q.total_amount,
         q.status,
         pr.title,
         pr.description,
         pr.location,
         pr.expected_start_date,
         pr.expected_end_date
       FROM project_quotations q
       JOIN project_requests pr ON pr.id = q.request_id
       WHERE q.id = ?
         AND q.client_id = ?
       LIMIT 1
       FOR UPDATE`,
      [quotationId, req.user.id],
    );

    if (quotations.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Quotation not found",
      });
    }

    const quotation = quotations[0];

    if (quotation.status !== "sent") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Only sent quotations can be accepted",
      });
    }

    const [existingProjects] = await connection.query(
      `SELECT id FROM projects WHERE request_id = ? LIMIT 1`,
      [quotation.request_id],
    );

    let projectId = existingProjects[0]?.id;

    if (!projectId) {
      const [projectResult] = await connection.query(
        `INSERT INTO projects
         (
           request_id,
           client_id,
           company_id,
           title,
           description,
           location,
           budget,
           start_date,
           expected_end_date,
           status,
           current_stage,
           progress_percentage
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 'Planning', 0)`,
        [
          quotation.request_id,
          quotation.client_id,
          quotation.company_id,
          quotation.title,
          quotation.description,
          quotation.location,
          quotation.total_amount,
          quotation.expected_start_date,
          quotation.expected_end_date,
        ],
      );

      projectId = projectResult.insertId;
    }

    await connection.query(
      `UPDATE project_quotations
       SET status = 'accepted',
           accepted_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [quotation.id],
    );

    await connection.query(
      `UPDATE project_requests
       SET status = 'project_accepted',
           visit_status = 'quotation_accepted',
           approval_status = 'project_accepted',
           client_note = 'Client accepted quotation',
           project_accepted_by = ?,
           budget = ?,
           project_accepted_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [req.user.id, quotation.total_amount, quotation.request_id],
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Quotation accepted. Project has been created successfully.",
      data: {
        quotationId: quotation.id,
        projectId,
        requestId: quotation.request_id,
        status: "accepted",
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    console.error("Accept quotation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to accept quotation",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const rejectProjectQuotation = async (req, res) => {
  const connection = await db.getConnection();

  try {
    if (req.user.role !== "client") {
      return res.status(403).json({
        success: false,
        message: "Only clients can reject quotations",
      });
    }

    const { quotationId } = req.params;

    await connection.beginTransaction();

    const [quotations] = await connection.query(
      `SELECT id, request_id, client_id, status
       FROM project_quotations
       WHERE id = ? AND client_id = ?
       LIMIT 1
       FOR UPDATE`,
      [quotationId, req.user.id],
    );

    if (quotations.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Quotation not found",
      });
    }

    const quotation = quotations[0];

    if (quotation.status !== "sent") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Only sent quotations can be rejected",
      });
    }

    await connection.query(
      `UPDATE project_quotations
       SET status = 'rejected',
           rejected_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [quotation.id],
    );

    await connection.query(
      `UPDATE project_requests
       SET visit_status = 'quotation_rejected'
       WHERE id = ?`,
      [quotation.request_id],
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Quotation rejected successfully",
      data: {
        quotationId: quotation.id,
        requestId: quotation.request_id,
        status: "rejected",
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error("Reject quotation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject quotation",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};



const getReports = emptyList("Reports");
const getDocuments = emptyList("Documents");
const getApprovals = emptyList("Approvals");


const getCompanyReviews = async (req, res) => {
  try {
    const { companyId } = req.params;

    const [reviews] = await db.query(
      `SELECT 
        p.id, 
        p.title AS projectName, 
        p.rating, 
        p.client_review AS clientReview, 
        p.updated_at AS createdAt,
        client.full_name AS clientName
      FROM projects p
      JOIN users client ON client.id = p.client_id
      WHERE p.company_id = ? AND p.rating > 0
      ORDER BY p.updated_at DESC`,
      [companyId]
    );

    return res.json({ success: true, data: reviews });
  } catch (error) {
    console.error("Get company reviews error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
module.exports = {
  getConstructionCompanies,
  createProjectRequest,
  getCompanyProjectRequests,
  getClientProjectRequests,
  updateProjectRequestStatus,
  rejectProjectRequest,
  confirmProjectRequest,
  getCompanyApprovals,
  getCompanyProjects, // <-- Idhu irukkanum
  getClientProjects,
  acceptApprovalProject,
  getRecentUpdates,
  getProjectUpdates,
  createProgressUpdate,
  getMaterialRequests,
  createMaterialRequest,
  getSuppliers,
  getReports,
  getDocuments,
  getApprovals,
  getSafetyReports,
  getLaborRecords,
  getLaborSummary,
  createProjectQuotation,
  sendProjectQuotation,
  getClientQuotations,
  getCompanyQuotations,
  acceptProjectQuotation,
  rejectProjectQuotation,
  getCompanyReviews,
};