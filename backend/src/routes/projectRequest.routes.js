const express = require("express");
const {
  getConstructionCompanies,
  createProjectRequest,
  getCompanyProjectRequests,
  getClientProjectRequests,
  updateProjectRequestStatus,
  rejectProjectRequest,
  confirmProjectRequest,
  getCompanyApprovals,
  getCompanyProjects,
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
  rejectProjectQuotation
  // getCompanyReviews 👈 INGA IRUNTHU ITHA THOOKIYACHU (Crash aagum nu)
} = require("../controllers/projectRequest.controller");

const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/companies", protect, getConstructionCompanies);
router.post("/", protect, createProjectRequest);

router.get("/client", protect, getClientProjectRequests);
router.get("/company", protect, getCompanyProjectRequests);
router.get("/client/projects", protect, getClientProjects);
router.get("/company/projects", protect, getCompanyProjects);

router.patch("/:id/status", protect, updateProjectRequestStatus);
router.delete("/:id/reject", protect, rejectProjectRequest);
router.patch("/:id/confirm", protect, confirmProjectRequest);

router.get("/company/approvals", protect, getCompanyApprovals);
router.patch(
  "/approvals/:approvalId/accept-project",
  protect,
  acceptApprovalProject,
);

router.post("/:requestId/quotations", protect, createProjectQuotation);
router.patch("/quotations/:quotationId/send", protect, sendProjectQuotation);
router.get("/client/quotations", protect, getClientQuotations);
router.get("/company/quotations", protect, getCompanyQuotations);
router.patch("/quotations/:quotationId/accept", protect, acceptProjectQuotation);
router.patch("/quotations/:quotationId/reject", protect, rejectProjectQuotation);

router.get("/recent-updates", protect, getRecentUpdates);
router.get("/projects/:projectId/updates", protect, getProjectUpdates);
router.post("/progress", protect, createProgressUpdate);

router.get("/materials", protect, getMaterialRequests);
router.post("/materials", protect, createMaterialRequest);
router.get("/suppliers", protect, getSuppliers);
router.get("/reports", protect, getReports);
router.get("/documents", protect, getDocuments);
router.get("/approvals", protect, getApprovals);
router.get("/safety", protect, getSafetyReports);
router.get("/labor", protect, getLaborRecords);
router.get("/labor-summary", protect, getLaborSummary);

// 👇 DIRECT AAH ROUTE-LAYE FUNCTION EZHUTHIYACHU (CRASH AAGATHU)
router.get("/companies/:companyId/reviews", async (req, res) => {
  try {
    const { companyId } = req.params;
    const pool = require('../config/db');

    const [reviews] = await pool.query(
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
});

// POST: Client adds review & rating
router.post('/:id/rating', protect, async (req, res) => {
  try {
    const { rating, review } = req.body;
    const projectId = req.params.id;

    if (!rating) {
      return res.status(400).json({ success: false, message: 'Rating is required' });
    }

    const pool = require('../config/db');

    await pool.query(
      `UPDATE projects 
       SET rating = ?, client_review = ?, status = 'completed', updated_at = NOW() 
       WHERE id = ?`,
      [Number(rating), review || '', projectId]
    );

    res.json({ success: true, message: 'Rating and review submitted successfully!' });
  } catch (err) {
    console.error('Rating update error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;