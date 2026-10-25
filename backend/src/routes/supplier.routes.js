const express = require("express");

const {
  getSupplierDashboard,
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getSupplierQuoteRequests,
  getAvailableSuppliersForCompany,
  sendSiteReportToSupplier,
  submitSupplierQuote,
  getCompanySupplierQuotes,
  acceptPrimarySupplierQuotation,
  decideCompanyQuoteItem,
  sendClientMaterialReport,
  getCompanyClientMaterialReports,
  getClientMaterialReports,
  getSupervisorMaterialReports,
  getSupplierMaterialReports,
  respondToClientMaterialReport,
  sendAcceptedReportToSuppliers,
  paySupplierOrderAdvance,
  paySupplierOrderBalance,
  getSupplierFinalOrders,
  getCompanyFinalOrders,
  getSupervisorFinalOrders,
  getClientFinalOrders,
  updateSupplierFinalOrderItemDelivery,
  confirmSupervisorFinalOrderItem,
  getCompanyMaterialShortages,
  rejectMaterialShortage,
  sendMaterialShortageToSupplier,
  submitSupplierMaterialShortageQuote,
  payMaterialShortage,
  payMaterialShortageSupplierAdvance,
  payMaterialShortageSupplierBalance,
  getSupplierMaterialShortages,
  getSupervisorMaterialShortages,
  getClientMaterialShortages,
  updateSupplierMaterialShortageDelivery,
  confirmSupervisorMaterialShortage,
} = require("../controllers/supplier.controller");

const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/dashboard", protect, getSupplierDashboard);

router.get("/notifications", protect, getUserNotifications);
router.patch(
  "/notifications/:notificationId/read",
  protect,
  markNotificationRead,
);
router.patch(
  "/notifications/read-all",
  protect,
  markAllNotificationsRead,
);

router.get("/quote-requests", protect, getSupplierQuoteRequests);
router.get("/available", protect, getAvailableSuppliersForCompany);
router.post("/quote-requests/send", protect, sendSiteReportToSupplier);
router.patch(
  "/quote-requests/:requestId/quote",
  protect,
  submitSupplierQuote,
);

router.get("/company/quotes", protect, getCompanySupplierQuotes);
router.patch(
  "/company/quotes/:quoteId/accept-primary",
  protect,
  acceptPrimarySupplierQuotation,
);
router.patch(
  "/company/quote-items/:quoteItemId/decision",
  protect,
  decideCompanyQuoteItem,
);

router.post(
  "/company/client-material-reports/send",
  protect,
  sendClientMaterialReport,
);
router.get(
  "/company/client-material-reports",
  protect,
  getCompanyClientMaterialReports,
);
router.post(
  "/company/client-material-reports/:reportId/send-to-suppliers",
  protect,
  sendAcceptedReportToSuppliers,
);

router.get(
  "/client/material-reports",
  protect,
  getClientMaterialReports,
);
router.patch(
  "/client/material-reports/:reportId/respond",
  protect,
  respondToClientMaterialReport,
);

router.get(
  "/supervisor/material-reports",
  protect,
  getSupervisorMaterialReports,
);

router.get(
  "/material-reports",
  protect,
  getSupplierMaterialReports,
);

router.post(
  "/company/final-orders/:orderId/pay-advance",
  protect,
  paySupplierOrderAdvance,
);
router.post(
  "/company/final-orders/:orderId/pay-balance",
  protect,
  paySupplierOrderBalance,
);

router.get("/final-orders", protect, getSupplierFinalOrders);
router.patch(
  "/final-order-items/:orderItemId/delivery",
  protect,
  updateSupplierFinalOrderItemDelivery,
);

/*
|--------------------------------------------------------------------------
| Live delivery tracking for company, supervisor and client
|--------------------------------------------------------------------------
*/

router.get(
  "/company/final-orders",
  protect,
  getCompanyFinalOrders,
);
router.get(
  "/supervisor/final-orders",
  protect,
  getSupervisorFinalOrders,
);
router.get(
  "/client/final-orders",
  protect,
  getClientFinalOrders,
);
router.patch(
  "/supervisor/final-order-items/:orderItemId/confirm",
  protect,
  confirmSupervisorFinalOrderItem,
);

/*
|--------------------------------------------------------------------------
| Mid-project material shortage workflow
| Supervisor -> Company -> Supplier Price -> Client Payment
| -> Supplier 50% Advance -> Delivery -> Supervisor Verification
| -> Supplier Final Balance
|--------------------------------------------------------------------------
*/
router.get(
  "/company/material-shortages",
  protect,
  getCompanyMaterialShortages,
);
router.patch(
  "/company/material-shortages/:requestId/reject",
  protect,
  rejectMaterialShortage,
);
router.patch(
  "/company/material-shortages/:requestId/send",
  protect,
  sendMaterialShortageToSupplier,
);
router.post(
  "/company/material-shortages/:requestId/pay-advance",
  protect,
  payMaterialShortageSupplierAdvance,
);
router.post(
  "/company/material-shortages/:requestId/pay-balance",
  protect,
  payMaterialShortageSupplierBalance,
);

router.get(
  "/client/material-shortages",
  protect,
  getClientMaterialShortages,
);
router.post(
  "/client/material-shortages/:requestId/pay",
  protect,
  payMaterialShortage,
);

router.get(
  "/material-shortages",
  protect,
  getSupplierMaterialShortages,
);
router.patch(
  "/material-shortages/:requestId/quote",
  protect,
  submitSupplierMaterialShortageQuote,
);
router.patch(
  "/material-shortages/:requestId/delivery",
  protect,
  updateSupplierMaterialShortageDelivery,
);
router.get(
  "/supervisor/material-shortages",
  protect,
  getSupervisorMaterialShortages,
);
router.patch(
  "/supervisor/material-shortages/:requestId/confirm",
  protect,
  confirmSupervisorMaterialShortage,
);

module.exports = router;
