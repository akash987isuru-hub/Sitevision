const express = require("express");
const db = require("../config/db");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

const roundMoney = (value) =>
  Math.round(Number(value || 0) * 100) / 100;

const getCardDigits = (value) =>
  String(value || "").replace(/\D/g, "");

const normalizePayment = (row) => ({
  id: row.id,
  projectId: row.project_id,
  projectKey: String(row.project_id),
  requestId: row.request_id,
  approvalId: row.request_id,
  clientId: row.client_id,
  companyId: row.company_id,
  projectName: row.project_name || "Project",
  clientName: row.client_name || "Client",
  companyName:
    row.company_name ||
    row.company_owner_name ||
    "Construction Company",
  amount: Number(row.amount || 0),
  percentage: Number(row.percentage || 0),
  pendingBefore: Number(row.pending_before || 0),
  pendingAfter: Number(row.pending_after || 0),
  cardHolder: row.card_holder || "",
  cardLast4: row.card_last4 || "",
  transactionRef: row.transaction_ref || "",
  status: row.status || "completed",
  paidAt: row.paid_at,
});

const getProjectTotalPaid = async (
  projectId,
  connection = db,
) => {
  const [rows] = await connection.query(
    `SELECT COALESCE(SUM(amount), 0) AS totalPaid
     FROM project_payments
     WHERE project_id = ?
       AND status = 'completed'`,
    [projectId],
  );

  return Number(rows[0]?.totalPaid || 0);
};

const getPaymentRows = async (whereSql, params) => {
  const [rows] = await db.query(
    `SELECT
       pp.*,
       p.title AS project_name,
       client.full_name AS client_name,
       company.company_name AS company_name,
       company.full_name AS company_owner_name
     FROM project_payments pp
     JOIN projects p
       ON p.id = pp.project_id
     JOIN users client
       ON client.id = pp.client_id
     JOIN users company
       ON company.id = pp.company_id
     ${whereSql}
     ORDER BY pp.paid_at DESC, pp.id DESC`,
    params,
  );

  return rows.map(normalizePayment);
};

const getProjectSummaries = async (whereSql, params) => {
  const [projects] = await db.query(
    `SELECT
       p.id,
       p.request_id,
       p.client_id,
       p.company_id,
       p.title,
       p.budget,
       client.full_name AS client_name,
       company.company_name AS company_name,
       company.full_name AS company_owner_name,
       COALESCE(
         SUM(
           CASE
             WHEN pp.status = 'completed' THEN pp.amount
             ELSE 0
           END
         ),
         0
       ) AS paid_amount
     FROM projects p
     JOIN users client
       ON client.id = p.client_id
     JOIN users company
       ON company.id = p.company_id
     LEFT JOIN project_payments pp
       ON pp.project_id = p.id
     ${whereSql}
     GROUP BY
       p.id,
       p.request_id,
       p.client_id,
       p.company_id,
       p.title,
       p.budget,
       client.full_name,
       company.company_name,
       company.full_name
     ORDER BY p.created_at DESC`,
    params,
  );

  return projects.map((project) => {
    const budget = Number(project.budget || 0);
    const paidAmount = Number(project.paid_amount || 0);

    return {
      projectId: project.id,
      projectKey: String(project.id),
      requestId: project.request_id,
      approvalId: project.request_id,
      clientId: project.client_id,
      companyId: project.company_id,
      projectName: project.title,
      clientName: project.client_name,
      companyName:
        project.company_name ||
        project.company_owner_name ||
        "Construction Company",
      budget,
      paidAmount: roundMoney(paidAmount),
      pendingAmount: Math.max(
        0,
        roundMoney(budget - paidAmount),
      ),
    };
  });
};

const MATERIAL_REPORT_PLAN_TYPES = new Set([
  "full",
  "half",
  "monthly",
]);

const MONTHLY_INSTALLMENT_OPTIONS = new Set([
  2,
  3,
  6,
  12,
]);

const addMonthsToDate = (dateValue, months = 1) => {
  const date = dateValue
    ? new Date(dateValue)
    : new Date();

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const originalDay = date.getDate();

  date.setDate(1);
  date.setMonth(
    date.getMonth() + Number(months || 0),
  );

  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
  ).getDate();

  date.setDate(
    Math.min(originalDay, lastDay),
  );

  return date.toISOString().slice(0, 10);
};

const validateCardDetails = ({
  cardHolder,
  cardNumber,
  expiryDate,
  cvv,
}) => {
  const cardDigits = getCardDigits(cardNumber);
  const cvvDigits = getCardDigits(cvv);

  if (
    !cardHolder ||
    String(cardHolder).trim().length < 2
  ) {
    return {
      message:
        "Please enter a valid card holder name",
    };
  }

  if (cardDigits.length !== 16) {
    return {
      message:
        "Card number must contain 16 digits",
    };
  }

  if (
    !/^\d{2}\/\d{2}$/.test(
      String(expiryDate || ""),
    )
  ) {
    return {
      message:
        "Expiry date must be in MM/YY format",
    };
  }

  const [monthText, yearText] =
    String(expiryDate).split("/");

  const month = Number(monthText);
  const year = Number(`20${yearText}`);

  const expiry = new Date(
    year,
    month,
    0,
    23,
    59,
    59,
  );

  const currentMonth = new Date();

  currentMonth.setDate(1);
  currentMonth.setHours(0, 0, 0, 0);

  if (
    month < 1 ||
    month > 12 ||
    Number.isNaN(expiry.getTime()) ||
    expiry < currentMonth
  ) {
    return {
      message:
        "Please enter a valid future expiry date",
    };
  }

  if (!/^\d{3,4}$/.test(cvvDigits)) {
    return {
      message:
        "CVV must contain 3 or 4 digits",
    };
  }

  return {
    cardDigits,
    cvvDigits,
  };
};

const recoverCompanyMaterialAdvance = async ({
  reportId,
  paymentAmount,
  connection = db,
}) => {
  let remainingPayment = roundMoney(paymentAmount);

  if (remainingPayment <= 0) {
    return {
      recoveredAmount: 0,
      remainingPayment: 0,
    };
  }

  const [advances] = await connection.query(
    `SELECT
       id,
       amount,
       recovered_amount,
       remaining_recoverable
     FROM company_material_advances
     WHERE report_id = ?
       AND status IN ('active', 'partially_recovered')
       AND remaining_recoverable > 0
     ORDER BY created_at ASC, id ASC
     FOR UPDATE`,
    [reportId],
  );

  let recoveredAmount = 0;

  for (const advance of advances) {
    if (remainingPayment <= 0) break;

    const remainingRecoverable = roundMoney(
      advance.remaining_recoverable,
    );

    if (remainingRecoverable <= 0) continue;

    const recovery = Math.min(
      remainingPayment,
      remainingRecoverable,
    );

    const updatedRecoveredAmount = roundMoney(
      Number(advance.recovered_amount || 0) + recovery,
    );

    const updatedRemainingRecoverable = Math.max(
      0,
      roundMoney(remainingRecoverable - recovery),
    );

    await connection.query(
      `UPDATE company_material_advances
       SET recovered_amount = ?,
           remaining_recoverable = ?,
           status =
             CASE
               WHEN ? <= 0 THEN 'recovered'
               ELSE 'partially_recovered'
             END,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        updatedRecoveredAmount,
        updatedRemainingRecoverable,
        updatedRemainingRecoverable,
        advance.id,
      ],
    );

    recoveredAmount = roundMoney(
      recoveredAmount + recovery,
    );

    remainingPayment = Math.max(
      0,
      roundMoney(remainingPayment - recovery),
    );
  }

  return {
    recoveredAmount,
    remainingPayment,
  };
};

const normalizeMaterialReportPayment = (row) => ({
  id: row.id,
  paymentPlanId: row.payment_plan_id,
  reportId: row.report_id,
  projectRequestId: row.project_request_id,
  clientId: row.client_id,
  companyId: row.company_id,
  supervisorUserId: row.supervisor_user_id,
  installmentNumber: Number(
    row.installment_number || 0,
  ),
  amount: Number(row.amount || 0),
  percentage: Number(row.percentage || 0),
  pendingBefore: Number(
    row.pending_before || 0,
  ),
  pendingAfter: Number(
    row.pending_after || 0,
  ),
  cardHolder: row.card_holder || "",
  cardLast4: row.card_last4 || "",
  transactionRef:
    row.transaction_ref || "",
  status: row.status || "completed",
  paidAt: row.paid_at,
});

const normalizeMaterialReportPlan = (
  row,
  payments = [],
) => {
  const paidAmount = Number(
    row.paid_amount || 0,
  );

  const remainingAmount = Number(
    row.remaining_amount || 0,
  );

  const companyAdvanceAmount = Number(
    row.company_advance_amount || 0,
  );

  const companyAdvanceRecovered = Number(
    row.company_advance_recovered || 0,
  );

  const unrecoveredCompanyAdvance = Number(
    row.unrecovered_company_advance || 0,
  );

  const supplierOrderTotal = Number(
    row.supplier_order_total || 0,
  );

  const supplierPaidAmount = Number(
    row.supplier_paid_amount || 0,
  );

  const supplierPendingAmount = Number(
    row.supplier_pending_amount || 0,
  );

  const supplierOrderCount = Number(
    row.supplier_order_count || 0,
  );

  return {
    id: row.id,
    paymentPlanId: row.id,
    reportId: row.report_id,
    projectRequestId:
      row.project_request_id,
    clientId: row.client_id,
    companyId: row.company_id,
    supervisorUserId:
      row.supervisor_user_id,
    reportTitle:
      row.report_title ||
      "Material Quotation Report",
    projectTitle:
      row.project_title || "Project",
    clientName:
      row.client_name || "Client",
    companyName:
      row.company_name ||
      row.company_owner_name ||
      "Construction Company",
    supervisorName:
      row.supervisor_name ||
      "Not assigned",
    paymentPlan: row.plan_type,
    planType: row.plan_type,
    monthlyMonths:
      row.plan_type === "monthly"
        ? Number(
            row.installment_count || 0,
          )
        : null,
    installmentCount: Number(
      row.installment_count || 0,
    ),
    totalInstallments: Number(
      row.installment_count || 0,
    ),
    completedInstallments: Number(
      row.completed_installments || 0,
    ),
    nextInstallmentNumber:
      row.next_installment_number === null
        ? null
        : Number(
            row.next_installment_number || 0,
          ),
    totalAmount: Number(
      row.total_amount || 0,
    ),
    installmentAmount: Number(
      row.installment_amount || 0,
    ),
    paidAmount,
    remainingAmount,
    nextDueDate:
      row.next_due_date || null,
    paymentStatus:
      row.status || "not_started",
    status:
      row.status || "not_started",
    reportRevisionNumber: Number(
      row.report_revision_number || 1,
    ),

    companyAdvanceAmount,
    companyAdvanceRecovered,
    unrecoveredCompanyAdvance,

    supplierOrderCount,
    supplierOrderTotal,
    supplierPaidAmount,
    supplierPendingAmount,

    procurementApproved:
      Number(row.procurement_approved || 0) === 1,

    procurementStatus:
      supplierOrderCount > 0
        ? "orders_created"
        : paidAmount > 0
          ? "awaiting_company_approval"
          : "awaiting_client_payment",

    totalProcurementFunding: roundMoney(
      paidAmount + unrecoveredCompanyAdvance,
    ),

    availableProcurementFunds: Math.max(
      0,
      roundMoney(
        paidAmount +
          unrecoveredCompanyAdvance -
          supplierPaidAmount,
      ),
    ),

    createdAt: row.created_at,
    updatedAt: row.updated_at,
    payments,
  };
};

const getMaterialReportPaymentPlans = async (
  whereSql,
  params,
) => {
  const [plans] = await db.query(
    `SELECT
       plan.*,
       report.title AS report_title,
       request.title AS project_title,
       client.full_name AS client_name,
       company.company_name AS company_name,
       company.full_name AS company_owner_name,
       supervisor.full_name AS supervisor_name,
       COALESCE(
         advance.company_advance_amount,
         0
       ) AS company_advance_amount,
       COALESCE(
         advance.company_advance_recovered,
         0
       ) AS company_advance_recovered,
       COALESCE(
         advance.unrecovered_company_advance,
         0
       ) AS unrecovered_company_advance,
       COALESCE(
         procurement.supplier_order_count,
         0
       ) AS supplier_order_count,
       COALESCE(
         procurement.supplier_order_total,
         0
       ) AS supplier_order_total,
       COALESCE(
         procurement.supplier_paid_amount,
         0
       ) AS supplier_paid_amount,
       COALESCE(
         procurement.supplier_pending_amount,
         0
       ) AS supplier_pending_amount,
       COALESCE(
         procurement.procurement_approved,
         0
       ) AS procurement_approved
     FROM material_report_payment_plans plan
     JOIN client_material_reports report
       ON report.id = plan.report_id
     JOIN project_requests request
       ON request.id =
          plan.project_request_id
     JOIN users client
       ON client.id = plan.client_id
     JOIN users company
       ON company.id = plan.company_id
     LEFT JOIN users supervisor
       ON supervisor.id =
          plan.supervisor_user_id
     LEFT JOIN (
       SELECT
         report_id,
         COALESCE(SUM(amount), 0)
           AS company_advance_amount,
         COALESCE(SUM(recovered_amount), 0)
           AS company_advance_recovered,
         COALESCE(SUM(remaining_recoverable), 0)
           AS unrecovered_company_advance
       FROM company_material_advances
       GROUP BY report_id
     ) advance
       ON advance.report_id = plan.report_id
     LEFT JOIN (
       SELECT
         client_material_report_id AS report_id,
         COUNT(*) AS supplier_order_count,
         COALESCE(SUM(order_total), 0)
           AS supplier_order_total,
         COALESCE(SUM(supplier_paid_amount), 0)
           AS supplier_paid_amount,
         COALESCE(SUM(supplier_pending_amount), 0)
           AS supplier_pending_amount,
         MAX(
           CASE
             WHEN procurement_approval_status = 'approved'
               THEN 1
             ELSE 0
           END
         ) AS procurement_approved
       FROM supplier_final_orders
       GROUP BY client_material_report_id
     ) procurement
       ON procurement.report_id = plan.report_id
     ${whereSql}
     ORDER BY
       plan.created_at DESC,
       plan.id DESC`,
    params,
  );

  if (plans.length === 0) {
    return [];
  }

  const planIds = plans.map(
    (plan) => plan.id,
  );

  const [paymentRows] = await db.query(
    `SELECT *
     FROM material_report_payments
     WHERE payment_plan_id IN (?)
     ORDER BY
       installment_number ASC,
       paid_at ASC,
       id ASC`,
    [planIds],
  );

  const paymentsByPlan =
    paymentRows.reduce(
      (acc, payment) => {
        const key = String(
          payment.payment_plan_id,
        );

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(
          normalizeMaterialReportPayment(
            payment,
          ),
        );

        return acc;
      },
      {},
    );

  return plans.map((plan) =>
    normalizeMaterialReportPlan(
      plan,
      paymentsByPlan[
        String(plan.id)
      ] || [],
    ),
  );
};

const getMaterialReportPaymentPlanById =
  async (
    planId,
    connection = db,
  ) => {
    const [rows] =
      await connection.query(
        `SELECT
           plan.*,
           report.title AS report_title,
           request.title AS project_title,
           client.full_name AS client_name,
           company.company_name AS company_name,
           company.full_name AS company_owner_name,
           supervisor.full_name AS supervisor_name,
           COALESCE(
             advance.company_advance_amount,
             0
           ) AS company_advance_amount,
           COALESCE(
             advance.company_advance_recovered,
             0
           ) AS company_advance_recovered,
           COALESCE(
             advance.unrecovered_company_advance,
             0
           ) AS unrecovered_company_advance,
           COALESCE(
             procurement.supplier_order_count,
             0
           ) AS supplier_order_count,
           COALESCE(
             procurement.supplier_order_total,
             0
           ) AS supplier_order_total,
           COALESCE(
             procurement.supplier_paid_amount,
             0
           ) AS supplier_paid_amount,
           COALESCE(
             procurement.supplier_pending_amount,
             0
           ) AS supplier_pending_amount,
           COALESCE(
             procurement.procurement_approved,
             0
           ) AS procurement_approved
         FROM material_report_payment_plans plan
         JOIN client_material_reports report
           ON report.id = plan.report_id
         JOIN project_requests request
           ON request.id =
              plan.project_request_id
         JOIN users client
           ON client.id =
              plan.client_id
         JOIN users company
           ON company.id =
              plan.company_id
         LEFT JOIN users supervisor
           ON supervisor.id =
              plan.supervisor_user_id
         LEFT JOIN (
           SELECT
             report_id,
             COALESCE(SUM(amount), 0)
               AS company_advance_amount,
             COALESCE(SUM(recovered_amount), 0)
               AS company_advance_recovered,
             COALESCE(SUM(remaining_recoverable), 0)
               AS unrecovered_company_advance
           FROM company_material_advances
           GROUP BY report_id
         ) advance
           ON advance.report_id = plan.report_id
         LEFT JOIN (
           SELECT
             client_material_report_id AS report_id,
             COUNT(*) AS supplier_order_count,
             COALESCE(SUM(order_total), 0)
               AS supplier_order_total,
             COALESCE(SUM(supplier_paid_amount), 0)
               AS supplier_paid_amount,
             COALESCE(SUM(supplier_pending_amount), 0)
               AS supplier_pending_amount,
             MAX(
               CASE
                 WHEN procurement_approval_status = 'approved'
                   THEN 1
                 ELSE 0
               END
             ) AS procurement_approved
           FROM supplier_final_orders
           GROUP BY client_material_report_id
         ) procurement
           ON procurement.report_id = plan.report_id
         WHERE plan.id = ?
         LIMIT 1`,
        [planId],
      );

    if (rows.length === 0) {
      return null;
    }

    const [payments] =
      await connection.query(
        `SELECT *
         FROM material_report_payments
         WHERE payment_plan_id = ?
         ORDER BY
           installment_number ASC,
           paid_at ASC,
           id ASC`,
        [planId],
      );

    return normalizeMaterialReportPlan(
      rows[0],
      payments.map(
        normalizeMaterialReportPayment,
      ),
    );
  };

/*
|--------------------------------------------------------------------------
| Existing project payment
|--------------------------------------------------------------------------
*/

router.post(
  "/projects/:projectId/pay",
  protect,
  async (req, res) => {
    const connection =
      await db.getConnection();

    try {
      if (req.user.role !== "client") {
        return res.status(403).json({
          success: false,
          message:
            "Only clients can make project payments",
        });
      }

      const { projectId } = req.params;

      const {
        cardHolder,
        cardNumber,
        expiryDate,
        cvv,
        percentage,
      } = req.body;

      const cardDigits =
        getCardDigits(cardNumber);

      const cvvDigits =
        getCardDigits(cvv);

      const selectedPercentage =
        Number(percentage || 0);

      if (
        !cardHolder ||
        String(cardHolder).trim().length < 2
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please enter a valid card holder name",
        });
      }

      if (cardDigits.length !== 16) {
        return res.status(400).json({
          success: false,
          message:
            "Card number must contain 16 digits",
        });
      }

      if (
        !/^\d{2}\/\d{2}$/.test(
          String(expiryDate || ""),
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Expiry date must be in MM/YY format",
        });
      }

      if (
        !/^\d{3,4}$/.test(cvvDigits)
      ) {
        return res.status(400).json({
          success: false,
          message:
            "CVV must contain 3 or 4 digits",
        });
      }

      if (
        ![25, 50, 75, 100].includes(
          selectedPercentage,
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Payment percentage must be 25, 50, 75, or 100",
        });
      }

      await connection.beginTransaction();

      const [projectRows] =
        await connection.query(
          `SELECT
             id,
             request_id,
             client_id,
             company_id,
             title,
             budget
           FROM projects
           WHERE id = ?
             AND client_id = ?
           FOR UPDATE`,
          [projectId, req.user.id],
        );

      if (projectRows.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          success: false,
          message:
            "Project not found for this client",
        });
      }

      const project = projectRows[0];

      const budget =
        Number(project.budget || 0);

      const totalPaid =
        await getProjectTotalPaid(
          project.id,
          connection,
        );

      const pendingBefore = Math.max(
        0,
        roundMoney(
          budget - totalPaid,
        ),
      );

      if (pendingBefore <= 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "This project is already fully paid",
        });
      }

      const amount = roundMoney(
        (
          pendingBefore *
          selectedPercentage
        ) / 100,
      );

      if (
        amount <= 0 ||
        amount > pendingBefore
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "Invalid payment amount",
        });
      }

      const pendingAfter = Math.max(
        0,
        roundMoney(
          pendingBefore - amount,
        ),
      );

      const transactionRef =
        `SVP-${Date.now()}-${Math.floor(
          Math.random() * 10000,
        )}`;

      const [insertResult] =
        await connection.query(
          `INSERT INTO project_payments (
             project_id,
             request_id,
             client_id,
             company_id,
             amount,
             percentage,
             pending_before,
             pending_after,
             card_holder,
             card_last4,
             card_expiry,
             transaction_ref,
             status
           )
           VALUES (
             ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
             'completed'
           )`,
          [
            project.id,
            project.request_id,
            project.client_id,
            project.company_id,
            amount,
            selectedPercentage,
            pendingBefore,
            pendingAfter,
            String(cardHolder).trim(),
            cardDigits.slice(-4),
            String(expiryDate || ""),
            transactionRef,
          ],
        );

      const [paymentRows] =
        await connection.query(
          `SELECT
             pp.*,
             p.title AS project_name,
             client.full_name AS client_name,
             company.company_name AS company_name,
             company.full_name AS company_owner_name
           FROM project_payments pp
           JOIN projects p
             ON p.id = pp.project_id
           JOIN users client
             ON client.id = pp.client_id
           JOIN users company
             ON company.id = pp.company_id
           WHERE pp.id = ?`,
          [insertResult.insertId],
        );

      const paidAmount =
        await getProjectTotalPaid(
          project.id,
          connection,
        );

      await connection.commit();

      return res.status(201).json({
        success: true,
        message:
          "Payment saved to database",
        data: {
          payment: normalizePayment(
            paymentRows[0],
          ),

          summary: {
            projectId: project.id,
            projectKey:
              String(project.id),
            requestId:
              project.request_id,
            approvalId:
              project.request_id,
            clientId:
              project.client_id,
            companyId:
              project.company_id,
            projectName:
              project.title,
            budget,
            paidAmount:
              roundMoney(paidAmount),

            pendingAmount: Math.max(
              0,
              roundMoney(
                budget - paidAmount,
              ),
            ),
          },
        },
      });
    } catch (error) {
      await connection
        .rollback()
        .catch(() => {});

      console.error(
        "Create project payment error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to save payment",
        error: error.message,
      });
    } finally {
      connection.release();
    }
  },
);

/*
|--------------------------------------------------------------------------
| Material-report payment
|--------------------------------------------------------------------------
*/

router.post(
  "/material-reports/:reportId/pay",
  protect,
  async (req, res) => {
    const connection =
      await db.getConnection();

    try {
      if (req.user.role !== "client") {
        return res.status(403).json({
          success: false,
          message:
            "Only clients can make material report payments",
        });
      }

      const { reportId } = req.params;

      const {
        cardHolder,
        cardNumber,
        expiryDate,
        cvv,
        paymentPlan,
        planType,
        paymentMode,
        monthlyMonths,
        installmentMonths,
        months,
      } = req.body || {};

      const cardValidation =
        validateCardDetails({
          cardHolder,
          cardNumber,
          expiryDate,
          cvv,
        });

      if (cardValidation.message) {
        return res.status(400).json({
          success: false,
          message:
            cardValidation.message,
        });
      }

      const requestedPlanType =
        String(
          paymentPlan ||
            planType ||
            paymentMode ||
            "",
        )
          .trim()
          .toLowerCase();

      const requestedMonthlyMonths =
        Number(
          monthlyMonths ||
            installmentMonths ||
            months ||
            0,
        );

      await connection.beginTransaction();

      const [reportRows] =
        await connection.query(
          `SELECT
             report.id,
             report.project_request_id,
             report.client_id,
             report.company_id,
             report.supervisor_user_id,
             report.title,
             report.total_amount,
             report.status,
             report.revision_number,
             request.title AS project_title
           FROM client_material_reports report
           JOIN project_requests request
             ON request.id =
                report.project_request_id
           WHERE report.id = ?
             AND report.client_id = ?
           LIMIT 1
           FOR UPDATE`,
          [reportId, req.user.id],
        );

      if (reportRows.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          success: false,
          message:
            "Material report not found for this client",
        });
      }

      const report = reportRows[0];

      const reportStatus =
        String(report.status || "")
          .trim()
          .toLowerCase();

      if (reportStatus !== "accepted") {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "You must accept the material report before making a payment",
        });
      }

      const totalAmount =
        roundMoney(report.total_amount);

      if (totalAmount <= 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "Material report total must be greater than zero",
        });
      }

      const [existingPlans] =
        await connection.query(
          `SELECT *
           FROM material_report_payment_plans
           WHERE report_id = ?
           LIMIT 1
           FOR UPDATE`,
          [report.id],
        );

      let plan;

      if (existingPlans.length === 0) {
        if (
          !MATERIAL_REPORT_PLAN_TYPES.has(
            requestedPlanType,
          )
        ) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message:
              "Payment plan must be full, half, or monthly",
          });
        }

        if (
          requestedPlanType === "monthly" &&
          !MONTHLY_INSTALLMENT_OPTIONS.has(
            requestedMonthlyMonths,
          )
        ) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message:
              "Monthly payment plan must be 2, 3, 6, or 12 months",
          });
        }

        const installmentCount =
          requestedPlanType === "full"
            ? 1
            : requestedPlanType === "half"
              ? 2
              : requestedMonthlyMonths;

        const installmentAmount =
          roundMoney(
            totalAmount /
              installmentCount,
          );

        const [insertPlanResult] =
          await connection.query(
            `INSERT INTO material_report_payment_plans (
               report_id,
               project_request_id,
               client_id,
               company_id,
               supervisor_user_id,
               report_revision_number,
               plan_type,
               installment_count,
               total_amount,
               installment_amount,
               paid_amount,
               remaining_amount,
               completed_installments,
               next_installment_number,
               next_due_date,
               status
             )
             VALUES (
               ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
               0, ?, 0, 1, CURDATE(),
               'not_started'
             )`,
            [
              report.id,
              report.project_request_id,
              report.client_id,
              report.company_id,
              report.supervisor_user_id ||
                null,
              Number(
                report.revision_number ||
                  1,
              ),
              requestedPlanType,
              installmentCount,
              totalAmount,
              installmentAmount,
              totalAmount,
            ],
          );

        const [newPlans] =
          await connection.query(
            `SELECT *
             FROM material_report_payment_plans
             WHERE id = ?
             LIMIT 1
             FOR UPDATE`,
            [insertPlanResult.insertId],
          );

        plan = newPlans[0];
      } else {
        plan = existingPlans[0];

        if (
          Number(
            plan.report_revision_number ||
              1,
          ) !==
          Number(
            report.revision_number || 1,
          )
        ) {
          await connection.rollback();

          return res.status(409).json({
            success: false,
            message:
              "This payment plan belongs to an older material report revision",
          });
        }

        if (
          requestedPlanType &&
          requestedPlanType !==
            plan.plan_type
        ) {
          await connection.rollback();

          return res.status(409).json({
            success: false,
            message:
              "The payment plan cannot be changed after it has been created",
          });
        }

        if (
          plan.plan_type === "monthly" &&
          requestedMonthlyMonths &&
          requestedMonthlyMonths !==
            Number(
              plan.installment_count,
            )
        ) {
          await connection.rollback();

          return res.status(409).json({
            success: false,
            message:
              "The monthly installment period cannot be changed",
          });
        }
      }

      if (
        plan.status === "fully_paid"
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "This material report is already fully paid",
        });
      }

      const [paymentSummaryRows] =
        await connection.query(
          `SELECT
             COALESCE(
               SUM(
                 CASE
                   WHEN status = 'completed'
                     THEN amount
                   ELSE 0
                 END
               ),
               0
             ) AS totalPaid,
             COALESCE(
               SUM(
                 CASE
                   WHEN status = 'completed'
                     THEN 1
                   ELSE 0
                 END
               ),
               0
             ) AS completedInstallments
           FROM material_report_payments
           WHERE payment_plan_id = ?`,
          [plan.id],
        );

      const totalPaid = roundMoney(
        paymentSummaryRows[0]
          ?.totalPaid || 0,
      );

      const completedInstallments =
        Number(
          paymentSummaryRows[0]
            ?.completedInstallments ||
            0,
        );

      const installmentNumber =
        completedInstallments + 1;

      const installmentCount =
        Number(
          plan.installment_count || 0,
        );

      const pendingBefore = Math.max(
        0,
        roundMoney(
          totalAmount - totalPaid,
        ),
      );

      if (
        pendingBefore <= 0 ||
        installmentNumber >
          installmentCount
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "No further installment is due",
        });
      }

      const amount =
        installmentNumber ===
        installmentCount
          ? pendingBefore
          : Math.min(
              pendingBefore,
              roundMoney(
                plan.installment_amount,
              ),
            );

      if (
        amount <= 0 ||
        amount > pendingBefore
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message:
            "Invalid installment amount",
        });
      }

      const pendingAfter = Math.max(
        0,
        roundMoney(
          pendingBefore - amount,
        ),
      );

      const completedAfter =
        completedInstallments + 1;

      const isFullyPaid =
        pendingAfter <= 0;

      const nextInstallmentNumber =
        isFullyPaid
          ? null
          : completedAfter + 1;

      const nextDueDate =
        isFullyPaid
          ? null
          : addMonthsToDate(
              new Date(),
              1,
            );

      const paymentStatus =
        isFullyPaid
          ? "fully_paid"
          : "partially_paid";

      const transactionRef =
        `SVMR-${Date.now()}-${Math.floor(
          Math.random() * 10000,
        )}`;

      const percentage =
        roundMoney(
          (amount / totalAmount) * 100,
        );

      const [insertPaymentResult] =
        await connection.query(
          `INSERT INTO material_report_payments (
             payment_plan_id,
             report_id,
             project_request_id,
             client_id,
             company_id,
             supervisor_user_id,
             installment_number,
             amount,
             percentage,
             pending_before,
             pending_after,
             card_holder,
             card_last4,
             card_expiry,
             transaction_ref,
             status
           )
           VALUES (
             ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
             'completed'
           )`,
          [
            plan.id,
            report.id,
            report.project_request_id,
            report.client_id,
            report.company_id,
            report.supervisor_user_id ||
              null,
            installmentNumber,
            amount,
            percentage,
            pendingBefore,
            pendingAfter,
            String(
              cardHolder,
            ).trim(),
            cardValidation.cardDigits.slice(
              -4,
            ),
            String(expiryDate || ""),
            transactionRef,
          ],
        );

      await connection.query(
        `UPDATE material_report_payment_plans
         SET paid_amount = ?,
             remaining_amount = ?,
             completed_installments = ?,
             next_installment_number = ?,
             next_due_date = ?,
             status = ?,
             updated_at =
               CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          roundMoney(
            totalPaid + amount,
          ),
          pendingAfter,
          completedAfter,
          nextInstallmentNumber,
          nextDueDate,
          paymentStatus,
          plan.id,
        ],
      );

      const advanceRecovery =
        await recoverCompanyMaterialAdvance({
          reportId: report.id,
          paymentAmount: amount,
          connection,
        });

      const [createdPaymentRows] =
        await connection.query(
          `SELECT *
           FROM material_report_payments
           WHERE id = ?
           LIMIT 1`,
          [
            insertPaymentResult.insertId,
          ],
        );

      const summary =
        await getMaterialReportPaymentPlanById(
          plan.id,
          connection,
        );

      await connection.commit();

      return res.status(201).json({
        success: true,
        message: isFullyPaid
          ? "Material report payment completed"
          : "Material report installment paid successfully",
        data: {
          payment:
            normalizeMaterialReportPayment(
              createdPaymentRows[0],
            ),
          summary,
          advanceRecovery,
        },
      });
    } catch (error) {
      await connection
        .rollback()
        .catch(() => {});

      console.error(
        "Create material report payment error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to save material report payment",
        error: error.message,
      });
    } finally {
      connection.release();
    }
  },
);

/*
|--------------------------------------------------------------------------
| Material-report payment views
|--------------------------------------------------------------------------
*/

router.get(
  "/material-reports/client",
  protect,
  async (req, res) => {
    try {
      if (req.user.role !== "client") {
        return res.status(403).json({
          success: false,
          message:
            "Only clients can view their material report payments",
        });
      }

      const data =
        await getMaterialReportPaymentPlans(
          "WHERE plan.client_id = ?",
          [req.user.id],
        );

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error(
        "Get client material report payments error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to get client material report payments",
        error: error.message,
      });
    }
  },
);

router.get(
  "/material-reports/company",
  protect,
  async (req, res) => {
    try {
      if (
        req.user.role !==
        "construction_company"
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Only construction companies can view material report payments",
        });
      }

      const data =
        await getMaterialReportPaymentPlans(
          "WHERE plan.company_id = ?",
          [req.user.id],
        );

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error(
        "Get company material report payments error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to get company material report payments",
        error: error.message,
      });
    }
  },
);

router.get(
  "/material-reports/supervisor",
  protect,
  async (req, res) => {
    try {
      if (
        req.user.role !== "supervisor"
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Only supervisors can view assigned material report payments",
        });
      }

      const data =
        await getMaterialReportPaymentPlans(
          `WHERE
             plan.supervisor_user_id = ?`,
          [req.user.id],
        );

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error(
        "Get supervisor material report payments error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to get supervisor material report payments",
        error: error.message,
      });
    }
  },
);
/*
|--------------------------------------------------------------------------
| Existing project-payment history
|--------------------------------------------------------------------------
*/

router.get(
  "/client",
  protect,
  async (req, res) => {
    try {
      if (req.user.role !== "client") {
        return res.status(403).json({
          success: false,
          message:
            "Only clients can view client payments",
        });
      }

      const payments =
        await getPaymentRows(
          "WHERE pp.client_id = ?",
          [req.user.id],
        );

      const projects =
        await getProjectSummaries(
          "WHERE p.client_id = ?",
          [req.user.id],
        );

      return res.json({
        success: true,
        data: {
          payments,
          projects,
        },
      });
    } catch (error) {
      console.error(
        "Get client payments error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to get client payments",
        error: error.message,
      });
    }
  },
);

router.get(
  "/company",
  protect,
  async (req, res) => {
    try {
      if (
        req.user.role !==
        "construction_company"
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Only construction companies can view company payments",
        });
      }

      const payments =
        await getPaymentRows(
          "WHERE pp.company_id = ?",
          [req.user.id],
        );

      const projects =
        await getProjectSummaries(
          "WHERE p.company_id = ?",
          [req.user.id],
        );

      return res.json({
        success: true,
        data: {
          payments,
          projects,
        },
      });
    } catch (error) {
      console.error(
        "Get company payments error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to get company payments",
        error: error.message,
      });
    }
  },
);

router.get(
  "/projects/:projectId",
  protect,
  async (req, res) => {
    try {
      const { projectId } = req.params;
      const role = req.user.role;

      if (
        ![
          "client",
          "construction_company",
        ].includes(role)
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Only clients or companies can view project payments",
        });
      }

      const ownerCondition =
        role === "client"
          ? "p.client_id = ?"
          : "p.company_id = ?";

      const [projectRows] =
        await db.query(
          `SELECT
             p.id,
             p.request_id,
             p.client_id,
             p.company_id,
             p.title,
             p.budget
           FROM projects p
           WHERE p.id = ?
             AND ${ownerCondition}
           LIMIT 1`,
          [
            projectId,
            req.user.id,
          ],
        );

      if (projectRows.length === 0) {
        return res.status(404).json({
          success: false,
          message:
            "Project not found",
        });
      }

      const payments =
        await getPaymentRows(
          "WHERE pp.project_id = ?",
          [projectId],
        );

      const paidAmount =
        payments.reduce(
          (total, payment) =>
            total +
            Number(
              payment.amount || 0,
            ),
          0,
        );

      const project =
        projectRows[0];

      const budget =
        Number(project.budget || 0);

      return res.json({
        success: true,
        data: {
          payments,

          summary: {
            projectId:
              project.id,

            projectKey:
              String(project.id),

            requestId:
              project.request_id,

            approvalId:
              project.request_id,

            clientId:
              project.client_id,

            companyId:
              project.company_id,

            projectName:
              project.title,

            budget,

            paidAmount:
              roundMoney(
                paidAmount,
              ),

            pendingAmount:
              Math.max(
                0,
                roundMoney(
                  budget -
                    paidAmount,
                ),
              ),
          },
        },
      });
    } catch (error) {
      console.error(
        "Get project payments error:",
        error,
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to get project payments",
        error: error.message,
      });
    }
  },
);

module.exports = router;