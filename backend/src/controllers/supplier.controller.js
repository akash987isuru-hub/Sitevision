const db = require("../config/db");

const ensureSupplier = (req, res) => {
  if (!req.user || req.user.role !== "supplier") {
    res.status(403).json({
      success: false,
      message: "Only suppliers can access this resource",
    });

    return false;
  }

  return true;
};

const ensureConstructionCompany = (req, res) => {
  if (!req.user || req.user.role !== "construction_company") {
    res.status(403).json({
      success: false,
      message: "Only construction companies can access this resource",
    });

    return false;
  }

  return true;
};

const ensureClient = (req, res) => {
  if (!req.user || req.user.role !== "client") {
    res.status(403).json({
      success: false,
      message: "Only clients can access this resource",
    });

    return false;
  }

  return true;
};

const ensureSupervisor = (req, res) => {
  if (!req.user || req.user.role !== "supervisor") {
    res.status(403).json({
      success: false,
      message: "Only supervisors can access this resource",
    });

    return false;
  }

  return true;
};

const toNumber = (value) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

const REPORT_CHARGE_TYPES = new Set([
  "labour",
  "equipment",
  "transport",
  "site_preparation",
  "service",
  "other",
]);

const TRANSPORT_RESPONSIBILITIES = new Set(["supplier", "company"]);

const FUNDING_SOURCES = new Set(["client_funds", "company_advance", "mixed"]);

const roundMoney = (value) => Math.round(toNumber(value) * 100) / 100;

const normalizeReportCharges = (charges = []) => {
  if (!Array.isArray(charges)) {
    return [];
  }

  return charges
    .map((charge) => {
      const rawChargeType = String(charge?.chargeType || "other")
        .trim()
        .toLowerCase();

      const chargeType = rawChargeType === "jcb" ? "equipment" : rawChargeType;

      const quantity = toNumber(charge?.quantity);

      const unitDays = Math.max(
        1,
        Math.floor(toNumber(charge?.unitDays ?? charge?.unit_days ?? 1)),
      );

      const unitPrice = toNumber(charge?.unitPrice);

      const chargeName = String(charge?.chargeName || "").trim();

      const rawUnit = String(charge?.unit || "days").trim();

      return {
        chargeType: REPORT_CHARGE_TYPES.has(chargeType) ? chargeType : "other",

        chargeName,

        description: String(charge?.description || "").trim(),

        quantity,

        unitDays,

        unit: `${unitDays} ${rawUnit || "days"}`,

        unitPrice,

        lineTotal: quantity * unitDays * unitPrice,
      };
    })
    .filter(
      (charge) =>
        charge.chargeName || charge.unitPrice > 0 || charge.description,
    );
};

const getSupplierName = (supplier) =>
  supplier?.company_name ||
  supplier?.companyName ||
  supplier?.full_name ||
  supplier?.fullName ||
  supplier?.email ||
  "Supplier";

const groupQuoteItems = (items = []) => ({
  fullyAvailable: Array.isArray(items) ? items : [],
  partiallyAvailable: [],
  notAvailable: [],
});

const buildLowestPriceRecommendations = (items = []) => {
  const lowestByStageMaterial = {};

  items.forEach((item) => {
    const stageMaterialId = String(
      item.stageMaterialId || item.stage_material_id,
    );
    const unitPrice = toNumber(item.unitPrice || item.unit_price);

    if (!stageMaterialId || unitPrice <= 0) {
      return;
    }

    const current = lowestByStageMaterial[stageMaterialId];

    if (!current || unitPrice < current.unitPrice) {
      lowestByStageMaterial[stageMaterialId] = {
        quoteItemId: item.id,
        supplierId: item.supplierId || item.supplier_id,
        supplierName: item.supplierName || item.supplier_name || "Supplier",
        unitPrice,
      };
    }
  });

  return lowestByStageMaterial;
};

const getSupplierDashboard = async (req, res) => {
  try {
    if (!ensureSupplier(req, res)) {
      return;
    }

    const supplierId = req.user.id;

    const [[summary]] = await db.query(
      `SELECT
         COUNT(*) AS totalRequests,
         SUM(
           CASE
             WHEN status = 'pending'
               THEN 1
             ELSE 0
           END
         ) AS pendingRequests,
         SUM(
           CASE
             WHEN status = 'quoted'
               THEN 1
             ELSE 0
           END
         ) AS quotedRequests
       FROM supplier_quote_requests
       WHERE supplier_id = ?`,
      [supplierId],
    );

    const [[quoteSummary]] = await db.query(
      `SELECT
           COUNT(*) AS totalQuotes,
           COALESCE(
             SUM(total_amount),
             0
           ) AS totalQuotedAmount
         FROM supplier_quotes
         WHERE supplier_id = ?`,
      [supplierId],
    );

    const [[orderSummary]] = await db.query(
      `SELECT
           COUNT(*) AS totalFinalOrders,

           SUM(
             CASE
               WHEN status = 'sent'
                 THEN 1
               ELSE 0
             END
           ) AS pendingFinalOrders,

           SUM(
             CASE
               WHEN status IN (
                 'confirmed',
                 'delivering',
                 'completed'
               )
                 THEN 1
               ELSE 0
             END
           ) AS confirmedFinalOrders

         FROM supplier_final_orders
         WHERE supplier_id = ?`,
      [supplierId],
    );

    return res.json({
      success: true,

      data: {
        totalRequests: Number(summary.totalRequests || 0),

        pendingRequests: Number(summary.pendingRequests || 0),

        quotedRequests: Number(summary.quotedRequests || 0),

        totalQuotes: Number(quoteSummary.totalQuotes || 0),

        totalQuotedAmount: Number(quoteSummary.totalQuotedAmount || 0),

        totalFinalOrders: Number(orderSummary.totalFinalOrders || 0),

        pendingFinalOrders: Number(orderSummary.pendingFinalOrders || 0),

        confirmedFinalOrders: Number(orderSummary.confirmedFinalOrders || 0),
      },
    });
  } catch (error) {
    console.error("Get supplier dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load supplier dashboard",
      error: error.message,
    });
  }
};

const getAvailableSuppliersForCompany = async (req, res) => {
  try {
    if (!ensureConstructionCompany(req, res)) {
      return;
    }

    const companyId = req.user.id;

    const [suppliers] = await db.query(
      `SELECT
             supplier.id,
             supplier.full_name AS fullName,
             supplier.company_name AS companyName,
             supplier.email,
             supplier.phone,
             supplier.company_address AS location,
             supplier.status,

             ccs.id AS collaborationId,

             ccs.collaboration_status
               AS collaborationStatus,

             CASE
               WHEN ccs.id IS NOT NULL
                 THEN 1
               ELSE 0
             END AS isCollaborated

           FROM users supplier

           LEFT JOIN
             company_collaborated_suppliers ccs
             ON ccs.company_id = ?
             AND ccs.supplier_user_id =
                 supplier.id

           WHERE supplier.role = 'supplier'
             AND supplier.status = 'active'

           ORDER BY
             isCollaborated DESC,
             supplier.company_name ASC,
             supplier.full_name ASC`,
      [companyId],
    );

    return res.json({
      success: true,

      data: suppliers.map((supplier) => ({
        ...supplier,

        isCollaborated: Boolean(supplier.isCollaborated),

        supplierType: supplier.isCollaborated
          ? "Collaborated Supplier"
          : "Available Supplier",
      })),
    });
  } catch (error) {
    console.error("Get available suppliers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load available suppliers",
      error: error.message,
    });
  }
};

const sendSiteReportToSupplier = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) {
      return;
    }

    const companyId = req.user.id;

    const { requestId, supplierId, supplierIds, message } = req.body || {};

    const selectedSupplierIds = Array.isArray(supplierIds)
      ? supplierIds
      : supplierId
        ? [supplierId]
        : [];

    const cleanSupplierIds = [
      ...new Set(
        selectedSupplierIds
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0),
      ),
    ];

    if (!requestId || cleanSupplierIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Project request and at least one supplier are required",
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [requests] = await connection.query(
      `SELECT
           id,
           title,
           location,
           project_type,
           site_size,
           number_of_floors,
           company_id
         FROM project_requests
         WHERE id = ?
           AND company_id = ?
         LIMIT 1`,
      [requestId, companyId],
    );

    if (requests.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Project request not found for this company",
      });
    }

    const request = requests[0];

    const [siteVisits] = await connection.query(
      `SELECT
           id,
           site_visit_note,
           suggested_project_stages,
           status,
           visited_at
         FROM supervisor_assignments
         WHERE request_id = ?
           AND company_id = ?
           AND assignment_type = 'site_visit'
           AND status = 'visited'
         ORDER BY
           visited_at DESC,
           assigned_at DESC
         LIMIT 1`,
      [requestId, companyId],
    );

    if (siteVisits.length === 0 || !siteVisits[0].site_visit_note) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Supervisor site visit report is required before sending to supplier",
      });
    }

    const siteVisit = siteVisits[0];

    const [actualMaterialRows] = await connection.query(
      `SELECT id
         FROM site_visit_stage_materials
         WHERE assignment_id = ?
           AND no_material_required = 0
           AND quantity IS NOT NULL
           AND quantity > 0
         LIMIT 1`,
      [siteVisit.id],
    );

    if (actualMaterialRows.length === 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "At least one real material item is required before sending to supplier",
      });
    }

    const [registeredSuppliers] = await connection.query(
      `SELECT
           id,
           full_name,
           company_name,
           email,
           phone,
           company_address,
           status
         FROM users
         WHERE id IN (?)
           AND role = 'supplier'
           AND status = 'active'`,
      [cleanSupplierIds],
    );

    if (registeredSuppliers.length !== cleanSupplierIds.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message:
          "One or more selected suppliers are not registered active suppliers",
      });
    }

    const sentSuppliers = [];

    for (const selectedSupplierId of cleanSupplierIds) {
      const supplier = registeredSuppliers.find(
        (item) => Number(item.id) === Number(selectedSupplierId),
      );

      await connection.query(
        `INSERT INTO supplier_quote_requests (
           project_request_id,
           company_id,
           supplier_id,
           site_visit_assignment_id,
           title,
           project_location,
           project_type,
           site_size,
           number_of_floors,
           supervisor_report,
           suggested_project_stages,
           message,
           status
         )
         VALUES (
           ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending'
         )
         ON DUPLICATE KEY UPDATE
           site_visit_assignment_id =
             VALUES(
               site_visit_assignment_id
             ),
           title =
             VALUES(title),
           project_location =
             VALUES(project_location),
           project_type =
             VALUES(project_type),
           site_size =
             VALUES(site_size),
           number_of_floors =
             VALUES(number_of_floors),
           supervisor_report =
             VALUES(supervisor_report),
           suggested_project_stages =
             VALUES(
               suggested_project_stages
             ),
           message =
             VALUES(message),
           status =
             IF(
               status = 'quoted',
               status,
               'pending'
             ),
           updated_at =
             CURRENT_TIMESTAMP`,
        [
          request.id,
          companyId,
          selectedSupplierId,
          siteVisit.id,
          request.title,
          request.location,
          request.project_type,
          request.site_size,
          request.number_of_floors,
          siteVisit.site_visit_note,
          siteVisit.suggested_project_stages,
          message || null,
        ],
      );

      sentSuppliers.push({
        supplierId: selectedSupplierId,

        supplierName: getSupplierName(supplier),

        supplierEmail: supplier?.email || "",
      });
    }

    await connection.commit();

    return res.json({
      success: true,
      message: "Supervisor site report sent to selected supplier(s)",

      data: {
        requestId: request.id,

        suppliers: sentSuppliers,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error("Send site report to supplier error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send site report to supplier",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getSupplierQuoteRequests = async (req, res) => {
  try {
    if (!ensureSupplier(req, res)) {
      return;
    }

    const supplierId = req.user.id;

    const [requests] = await db.query(
      `SELECT
             sqr.id,

             sqr.project_request_id
               AS projectRequestId,

             sqr.company_id
               AS companyId,

             sqr.supplier_id
               AS supplierId,

             sqr.site_visit_assignment_id
               AS siteVisitAssignmentId,

             sqr.title,

             sqr.project_location
               AS projectLocation,

             sqr.project_type
               AS projectType,

             sqr.site_size
               AS siteSize,

             sqr.number_of_floors
               AS numberOfFloors,

             sqr.supervisor_report
               AS supervisorReport,

             sqr.suggested_project_stages
               AS suggestedProjectStages,

             sqr.message,
             sqr.status,

             sqr.requested_at
               AS requestedAt,

             company.full_name
               AS companyOwnerName,

             company.company_name
               AS companyName,

             company.email
               AS companyEmail,

             company.phone
               AS companyPhone,

             quote.id
               AS quoteId,

             quote.material_cost
               AS materialCost,

             quote.delivery_cost
               AS deliveryCost,

             quote.total_amount
               AS totalAmount,

             quote.availability_note
               AS availabilityNote,

             quote.delivery_time
               AS deliveryTime,

             quote.supplier_note
               AS supplierNote,

             quote.company_response_note
               AS companyResponseNote,

             quote.status
               AS quoteStatus,

             quote.submitted_at
               AS submittedAt,

             quote.accepted_at
               AS acceptedAt,

             quote.rejected_at
               AS rejectedAt

           FROM supplier_quote_requests sqr

           JOIN users company
             ON company.id =
                sqr.company_id

           LEFT JOIN supplier_quotes quote
             ON quote.quote_request_id =
                sqr.id
             AND quote.supplier_id =
                sqr.supplier_id

           WHERE sqr.supplier_id = ?

           ORDER BY
             sqr.requested_at DESC`,
      [supplierId],
    );

    const assignmentIds = requests
      .map((request) => request.siteVisitAssignmentId)
      .filter(Boolean);

    const quoteIds = requests.map((request) => request.quoteId).filter(Boolean);

    let materialsByAssignment = {};

    let quoteItemsByQuote = {};

    if (assignmentIds.length > 0) {
      const [materials] = await db.query(
        `SELECT
               id,

               assignment_id
                 AS assignmentId,

               request_id
                 AS requestId,

               stage_order
                 AS stageOrder,

               stage_name
                 AS stageName,

               no_material_required
                 AS noMaterialRequired,

               hardware_item_id
                 AS hardwareItemId,

               item_name_snapshot
                 AS itemName,

               quantity,
               unit,
               description

             FROM site_visit_stage_materials

             WHERE assignment_id IN (?)

             ORDER BY
               stage_order ASC,
               id ASC`,
        [assignmentIds],
      );

      materialsByAssignment = materials.reduce((accumulator, item) => {
        const key = String(item.assignmentId);

        if (!accumulator[key]) {
          accumulator[key] = [];
        }

        accumulator[key].push({
          ...item,

          noMaterialRequired: Boolean(item.noMaterialRequired),
        });

        return accumulator;
      }, {});
    }

    if (quoteIds.length > 0) {
      const [quoteItems] = await db.query(
        `SELECT
               id,

               quote_id
                 AS quoteId,

               quote_request_id
                 AS quoteRequestId,

               supplier_id
                 AS supplierId,

               company_id
                 AS companyId,

               stage_material_id
                 AS stageMaterialId,

               stage_order
                 AS stageOrder,

               stage_name
                 AS stageName,

               item_name_snapshot
                 AS itemName,

               quantity,

               requested_quantity
                 AS requestedQuantity,

               available_now_quantity
                 AS availableNowQuantity,

               deliver_later_quantity
                 AS deliverLaterQuantity,

               unit,

               availability_status
                 AS availabilityStatus,

               unit_price
                 AS unitPrice,

               line_total
                 AS lineTotal,

               supplier_note
                 AS supplierNote,

               unavailable_reason
                 AS unavailableReason,

               delivery_working_days
                 AS deliveryWorkingDays,

               later_supply_note
                 AS laterSupplyNote

             FROM supplier_quote_items

             WHERE quote_id IN (?)

             ORDER BY
               stage_order ASC,
               id ASC`,
        [quoteIds],
      );

      quoteItemsByQuote = quoteItems.reduce((accumulator, item) => {
        const key = String(item.quoteId);

        if (!accumulator[key]) {
          accumulator[key] = [];
        }

        accumulator[key].push(item);

        return accumulator;
      }, {});
    }

    const data = requests.map((request) => ({
      ...request,

      stageMaterials:
        materialsByAssignment[String(request.siteVisitAssignmentId)] || [],

      quoteItems: quoteItemsByQuote[String(request.quoteId)] || [],
    }));

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get supplier quote requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load supplier quote requests",
      error: error.message,
    });
  }
};

const submitSupplierQuote = async (req, res) => {
  let connection;

  try {
    if (!ensureSupplier(req, res)) return;

    const supplierId = req.user.id;
    const { requestId } = req.params;
    const { quoteItems = [], supplierNote } = req.body || {};

    if (!Array.isArray(quoteItems) || quoteItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Item-wise unit prices are required",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [requests] = await connection.query(
      `SELECT
         id,
         company_id,
         supplier_id,
         site_visit_assignment_id,
         status
       FROM supplier_quote_requests
       WHERE id = ?
         AND supplier_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, supplierId],
    );

    if (requests.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Supplier quote request not found",
      });
    }

    const request = requests[0];

    const [materials] = await connection.query(
      `SELECT
         id,
         stage_order,
         stage_name,
         item_name_snapshot,
         quantity,
         unit
       FROM site_visit_stage_materials
       WHERE assignment_id = ?
         AND no_material_required = 0
         AND quantity IS NOT NULL
         AND quantity > 0
       ORDER BY stage_order ASC, id ASC`,
      [request.site_visit_assignment_id],
    );

    if (materials.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "No priceable material items found for this request",
      });
    }

    const submittedMap = new Map();

    quoteItems.forEach((item) => {
      const stageMaterialId = Number(
        item.stageMaterialId ||
          item.stage_material_id ||
          item.materialId ||
          item.id,
      );

      if (stageMaterialId) {
        submittedMap.set(stageMaterialId, item);
      }
    });

    const quoteItemRows = [];
    let totalAmount = 0;

    for (const material of materials) {
      const submitted = submittedMap.get(Number(material.id));

      if (!submitted) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Unit price is required for ${material.item_name_snapshot}`,
        });
      }

      const requestedQuantity = toNumber(material.quantity);
      const unitPrice = toNumber(submitted.unitPrice || submitted.unit_price);

      if (unitPrice <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Please enter a valid unit price for ${material.item_name_snapshot}`,
        });
      }

      const lineTotal = roundMoney(requestedQuantity * unitPrice);
      totalAmount = roundMoney(totalAmount + lineTotal);

      quoteItemRows.push({
        stageMaterialId: material.id,
        stageOrder: material.stage_order,
        stageName: material.stage_name,
        itemNameSnapshot: material.item_name_snapshot,
        requestedQuantity,
        unit: material.unit,
        unitPrice,
        lineTotal,
        supplierNote:
          String(submitted.supplierNote || submitted.supplier_note || "").trim() ||
          null,
      });
    }

    const [quoteResult] = await connection.query(
      `INSERT INTO supplier_quotes (
           quote_request_id,
           supplier_id,
           company_id,
           material_cost,
           delivery_cost,
           total_amount,
           availability_note,
           delivery_time,
           supplier_note,
           company_response_note,
           status,
           submitted_at,
           accepted_at,
           rejected_at
         )
         VALUES (
           ?, ?, ?, ?, 0, ?, NULL, NULL, ?, NULL,
           'submitted', CURRENT_TIMESTAMP, NULL, NULL
         )
         ON DUPLICATE KEY UPDATE
           material_cost = VALUES(material_cost),
           delivery_cost = 0,
           total_amount = VALUES(total_amount),
           availability_note = NULL,
           delivery_time = NULL,
           supplier_note = VALUES(supplier_note),
           company_response_note = NULL,
           status = 'submitted',
           submitted_at = CURRENT_TIMESTAMP,
           accepted_at = NULL,
           rejected_at = NULL,
           updated_at = CURRENT_TIMESTAMP,
           id = LAST_INSERT_ID(id)`,
      [
        request.id,
        supplierId,
        request.company_id,
        totalAmount,
        totalAmount,
        supplierNote || null,
      ],
    );

    const quoteId = quoteResult.insertId;

    await connection.query(
      `DELETE FROM supplier_quote_items
       WHERE quote_id = ?`,
      [quoteId],
    );

    for (const item of quoteItemRows) {
      // Keep the old stock columns temporarily for database compatibility.
      // The final workflow treats every priced item as the full requested quantity.
      await connection.query(
        `INSERT INTO supplier_quote_items (
           quote_id,
           quote_request_id,
           supplier_id,
           company_id,
           stage_material_id,
           stage_order,
           stage_name,
           item_name_snapshot,
           quantity,
           unit,
           availability_status,
           requested_quantity,
           available_now_quantity,
           deliver_later_quantity,
           later_delivery_date,
           unavailable_reason,
           delivery_working_days,
           later_supply_note,
           unit_price,
           line_total,
           supplier_note
         )
         VALUES (
           ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'full',
           ?, ?, 0, NULL, NULL, NULL, NULL, ?, ?, ?
         )`,
        [
          quoteId,
          request.id,
          supplierId,
          request.company_id,
          item.stageMaterialId,
          item.stageOrder,
          item.stageName,
          item.itemNameSnapshot,
          item.requestedQuantity,
          item.unit,
          item.requestedQuantity,
          item.requestedQuantity,
          item.unitPrice,
          item.lineTotal,
          item.supplierNote,
        ],
      );
    }

    await connection.query(
      `UPDATE supplier_quote_requests
       SET status = 'quoted',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [request.id],
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Supplier quotation submitted successfully",
      data: {
        quoteId,
        requestId: request.id,
        materialCost: totalAmount,
        deliveryCost: 0,
        totalAmount,
        quoteItems: quoteItemRows,
        status: "submitted",
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error("Submit supplier quote error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit supplier quotation",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getCompanySupplierQuotes = async (req, res) => {
  try {
    if (!ensureConstructionCompany(req, res)) {
      return;
    }

    const companyId = req.user.id;

    const [quotes] = await db.query(
      `SELECT
         quote.id AS quoteId,
         quote.quote_request_id AS quoteRequestId,
         quote.supplier_id AS supplierId,
         quote.company_id AS companyId,
         quote.material_cost AS materialCost,
         quote.delivery_cost AS deliveryCost,
         quote.total_amount AS totalAmount,
         quote.availability_note AS availabilityNote,
         quote.delivery_time AS deliveryTime,
         quote.supplier_note AS supplierNote,
         quote.company_response_note AS companyResponseNote,
         quote.status AS quoteStatus,
         quote.submitted_at AS submittedAt,
         quote.accepted_at AS acceptedAt,
         quote.rejected_at AS rejectedAt,
         sqr.project_request_id AS projectRequestId,
         sqr.site_visit_assignment_id AS siteVisitAssignmentId,
         sqr.title,
         sqr.project_location AS projectLocation,
         sqr.project_type AS projectType,
         sqr.site_size AS siteSize,
         sqr.number_of_floors AS numberOfFloors,
         sqr.supervisor_report AS supervisorReport,
         sqr.suggested_project_stages AS suggestedProjectStages,
         sqr.message AS companyMessage,
         supplier.full_name AS supplierName,
         supplier.company_name AS supplierCompanyName,
         supplier.email AS supplierEmail,
         supplier.phone AS supplierPhone
       FROM supplier_quotes quote
       JOIN supplier_quote_requests sqr
         ON sqr.id = quote.quote_request_id
       JOIN users supplier
         ON supplier.id = quote.supplier_id
       WHERE quote.company_id = ?
       ORDER BY sqr.project_request_id DESC, quote.submitted_at DESC`,
      [companyId],
    );

    const quoteIds = quotes.map((quote) => quote.quoteId).filter(Boolean);
    let itemsByQuote = {};

    if (quoteIds.length > 0) {
      const [items] = await db.query(
        `SELECT
           item.id,
           item.quote_id AS quoteId,
           item.quote_request_id AS quoteRequestId,
           item.supplier_id AS supplierId,
           item.company_id AS companyId,
           item.stage_material_id AS stageMaterialId,
           item.stage_order AS stageOrder,
           item.stage_name AS stageName,
           item.item_name_snapshot AS itemName,
           item.quantity,
           item.requested_quantity AS requestedQuantity,
           item.available_now_quantity AS availableNowQuantity,
           item.deliver_later_quantity AS deliverLaterQuantity,
           item.unit,
           item.availability_status AS availabilityStatus,
           item.unit_price AS unitPrice,
           item.line_total AS lineTotal,
           item.supplier_note AS supplierNote,
           item.unavailable_reason AS unavailableReason,
           item.delivery_working_days AS deliveryWorkingDays,
           item.later_supply_note AS laterSupplyNote,
           supplier.company_name AS supplierCompanyName,
           supplier.full_name AS supplierName,
           supplier.email AS supplierEmail,
           decision.id AS decisionId,
           decision.decision,
           decision.selected_now_quantity AS selectedNowQuantity,
           decision.selected_later_quantity AS selectedLaterQuantity,
           decision.company_note AS companyNote,
           decision.decided_at AS decidedAt
         FROM supplier_quote_items item
         JOIN users supplier
           ON supplier.id = item.supplier_id
         LEFT JOIN company_supplier_quote_item_decisions decision
           ON decision.quote_item_id = item.id
           AND decision.company_id = ?
         WHERE item.quote_id IN (?)
         ORDER BY item.stage_order ASC, item.id ASC`,
        [companyId, quoteIds],
      );

      const recommendationMap = buildLowestPriceRecommendations(
        items.map((item) => ({ ...item, supplierName: getSupplierName(item) })),
      );

      const quoteProjectRequestMap = quotes.reduce((acc, quote) => {
        acc[String(quote.quoteId)] = quote.projectRequestId;
        return acc;
      }, {});

      const acceptedAllocationMap = items.reduce((acc, item) => {
        if (
          String(item.decision || "")
            .trim()
            .toLowerCase() !== "accepted"
        ) {
          return acc;
        }

        const projectRequestId = quoteProjectRequestMap[String(item.quoteId)];
        const key = `${String(projectRequestId)}:${String(item.stageMaterialId)}`;
        const quantity =
          toNumber(item.selectedNowQuantity) +
          toNumber(item.selectedLaterQuantity);

        if (!acc[key]) {
          acc[key] = {
            requestedQuantity: toNumber(item.requestedQuantity),
            allocatedQuantity: 0,
            allocations: [],
          };
        }

        acc[key].requestedQuantity = Math.max(
          acc[key].requestedQuantity,
          toNumber(item.requestedQuantity),
        );
        acc[key].allocatedQuantity += quantity;
        acc[key].allocations.push({
          quoteItemId: item.id,
          supplierId: item.supplierId,
          supplierName: getSupplierName(item),
          selectedNowQuantity: toNumber(item.selectedNowQuantity),
          selectedLaterQuantity: toNumber(item.selectedLaterQuantity),
          quantity,
        });

        return acc;
      }, {});

      const itemsWithRecommendations = items.map((item) => {
        const recommendation =
          recommendationMap[String(item.stageMaterialId)] || null;
        const projectRequestId = quoteProjectRequestMap[String(item.quoteId)];
        const allocationKey = `${String(projectRequestId)}:${String(item.stageMaterialId)}`;
        const allocation = acceptedAllocationMap[allocationKey] || {
          requestedQuantity: toNumber(item.requestedQuantity),
          allocatedQuantity: 0,
          allocations: [],
        };
        const remainingRequiredQuantity = Math.max(
          0,
          toNumber(item.requestedQuantity) -
            toNumber(allocation.allocatedQuantity),
        );
        const isCurrentItemAccepted =
          String(item.decision || "")
            .trim()
            .toLowerCase() === "accepted";
        const firstAllocation = allocation.allocations[0] || null;

        return {
          ...item,
          supplierDisplayName: getSupplierName(item),
          lowestPriceRecommendation: recommendation,
          isLowestPrice: Boolean(
            recommendation &&
            Number(recommendation.quoteItemId) === Number(item.id),
          ),
          acceptedAllocatedQuantity: toNumber(allocation.allocatedQuantity),
          remainingRequiredQuantity,
          acceptedAllocations: allocation.allocations,
          blockedByAcceptedSupplier: Boolean(
            !isCurrentItemAccepted &&
            allocation.allocations.length > 0 &&
            remainingRequiredQuantity <= 0.000001,
          ),
          acceptedQuoteItemId: firstAllocation?.quoteItemId || null,
          acceptedSupplierId: firstAllocation?.supplierId || null,
          acceptedSupplierName: firstAllocation?.supplierName || "",
        };
      });

      itemsByQuote = itemsWithRecommendations.reduce((acc, item) => {
        const key = String(item.quoteId);
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
      }, {});
    }

    const data = quotes.map((quote) => {
      const quoteItems = itemsByQuote[String(quote.quoteId)] || [];
      return {
        ...quote,
        supplierDisplayName:
          quote.supplierCompanyName ||
          quote.supplierName ||
          quote.supplierEmail,
        isPrimarySupplier:
          String(quote.quoteStatus || "").toLowerCase() === "accepted",
        quoteItems,
        groupedItems: groupQuoteItems(quoteItems),
      };
    });

    return res.json({ success: true, data });
  } catch (error) {
    console.error("Get company supplier quotes error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load supplier quotations",
      error: error.message,
    });
  }
};

const acceptPrimarySupplierQuotation = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) return;

    const companyId = req.user.id;
    const quoteId = Number(req.params.quoteId);

    if (!quoteId) {
      return res
        .status(400)
        .json({ success: false, message: "Quotation is required" });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [quotes] = await connection.query(
      `SELECT
         quote.id AS quoteId,
         quote.supplier_id AS supplierId,
         quote.status AS quoteStatus,
         sqr.project_request_id AS projectRequestId
       FROM supplier_quotes quote
       JOIN supplier_quote_requests sqr ON sqr.id = quote.quote_request_id
       WHERE quote.id = ? AND quote.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [quoteId, companyId],
    );

    if (quotes.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Supplier quotation not found for this company",
      });
    }

    const selectedQuote = quotes[0];

    const [[existingReport]] = await connection.query(
      `SELECT COUNT(*) AS reportCount
       FROM client_material_reports
       WHERE project_request_id = ? AND company_id = ?`,
      [selectedQuote.projectRequestId, companyId],
    );

    if (Number(existingReport?.reportCount || 0) > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "A final material report has already been created for this project.",
      });
    }

    await connection.query(
      `UPDATE supplier_quotes quote
       JOIN supplier_quote_requests sqr ON sqr.id = quote.quote_request_id
       SET quote.status = CASE
             WHEN quote.id = ? THEN 'accepted'
             ELSE 'rejected'
           END,
           quote.accepted_at = CASE
             WHEN quote.id = ? THEN NOW()
             ELSE NULL
           END,
           quote.rejected_at = CASE
             WHEN quote.id = ? THEN NULL
             ELSE NOW()
           END,
           quote.company_response_note = CASE
             WHEN quote.id = ?
               THEN 'Selected as primary supplier quotation.'
             ELSE 'Another supplier quotation was selected for this project.'
           END
       WHERE quote.company_id = ? AND sqr.project_request_id = ?`,
      [
        quoteId,
        quoteId,
        quoteId,
        quoteId,
        companyId,
        selectedQuote.projectRequestId,
      ],
    );

    await connection.query(
      `UPDATE company_supplier_quote_item_decisions
       SET decision = 'pending',
           selected_now_quantity = 0,
           selected_later_quantity = 0,
           company_note = 'Reset while selecting primary supplier.',
           decided_at = NOW()
       WHERE company_id = ? AND project_request_id = ? AND decision = 'accepted'`,
      [companyId, selectedQuote.projectRequestId],
    );

    const [items] = await connection.query(
      `SELECT
         item.id,
         item.quote_id,
         item.supplier_id,
         item.stage_material_id,
         item.requested_quantity,
         item.unit_price,
         item.item_name_snapshot
       FROM supplier_quote_items item
       WHERE item.quote_id = ? AND item.company_id = ?
       ORDER BY item.stage_order ASC, item.id ASC
       FOR UPDATE`,
      [quoteId, companyId],
    );

    let acceptedItemCount = 0;

    for (const item of items) {
      const requestedQuantity = Math.max(0, toNumber(item.requested_quantity));
      const unitPrice = toNumber(item.unit_price);

      if (requestedQuantity <= 0 || unitPrice <= 0) {
        continue;
      }

      await connection.query(
        `INSERT INTO company_supplier_quote_item_decisions (
           project_request_id, company_id, supplier_id, quote_id, quote_item_id,
           stage_material_id, decision, selected_now_quantity,
           selected_later_quantity, company_note, decided_at
         ) VALUES (?, ?, ?, ?, ?, ?, 'accepted', ?, 0, ?, NOW())
         ON DUPLICATE KEY UPDATE
           decision = 'accepted',
           selected_now_quantity = VALUES(selected_now_quantity),
           selected_later_quantity = 0,
           company_note = VALUES(company_note),
           decided_at = NOW(),
           updated_at = CURRENT_TIMESTAMP`,
        [
          selectedQuote.projectRequestId,
          companyId,
          item.supplier_id,
          item.quote_id,
          item.id,
          item.stage_material_id,
          requestedQuantity,
          "Allocated from primary supplier quotation.",
        ],
      );

      acceptedItemCount += 1;
    }

    await connection.commit();

    return res.json({
      success: true,
      message: "Primary supplier quotation accepted successfully.",
      data: {
        projectRequestId: Number(selectedQuote.projectRequestId),
        quoteId,
        supplierId: Number(selectedQuote.supplierId),
        acceptedItemCount,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Accept primary supplier quotation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to accept primary supplier quotation",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const decideCompanyQuoteItem = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) return;

    const companyId = req.user.id;
    const { quoteItemId } = req.params;
    const {
      decision,
      selectedQuantity,
      selectedNowQuantity,
      companyNote,
    } = req.body || {};
    const cleanDecision = String(decision || "")
      .trim()
      .toLowerCase();

    if (!["accepted", "rejected", "pending"].includes(cleanDecision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be accepted, rejected, or pending",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [items] = await connection.query(
      `SELECT
         item.id,
         item.quote_id,
         item.quote_request_id,
         item.supplier_id,
         item.company_id,
         item.stage_material_id,
         item.requested_quantity,
         item.unit_price,
         item.item_name_snapshot,
         sqr.project_request_id
       FROM supplier_quote_items item
       JOIN supplier_quote_requests sqr ON sqr.id = item.quote_request_id
       WHERE item.id = ? AND item.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [quoteItemId, companyId],
    );

    if (items.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Supplier quote item not found for this company",
      });
    }

    const item = items[0];
    const requested = Math.max(0, toNumber(item.requested_quantity));
    const unitPrice = toNumber(item.unit_price);

    if (cleanDecision === "accepted" && unitPrice <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "A valid supplier unit price is required before accepting this item",
      });
    }

    const selected =
      cleanDecision === "accepted"
        ? Math.max(
            0,
            toNumber(
              selectedQuantity ?? selectedNowQuantity ?? item.requested_quantity,
            ),
          )
        : 0;

    if (cleanDecision === "accepted") {
      if (selected <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Selected quantity must be above zero",
        });
      }

      if (selected > requested + 0.000001) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Selected quantity cannot exceed the requested quantity",
        });
      }

      const [lockedMaterials] = await connection.query(
        `SELECT id, quantity
         FROM site_visit_stage_materials
         WHERE id = ? AND request_id = ? AND company_id = ?
         LIMIT 1
         FOR UPDATE`,
        [item.stage_material_id, item.project_request_id, companyId],
      );

      if (lockedMaterials.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: "Required site-visit material record was not found",
        });
      }

      const requiredQuantity = Math.max(
        0,
        toNumber(lockedMaterials[0].quantity || requested),
      );

      const [[allocationRow]] = await connection.query(
        `SELECT
           COALESCE(SUM(selected_now_quantity + selected_later_quantity), 0) AS allocatedQuantity
         FROM company_supplier_quote_item_decisions
         WHERE project_request_id = ?
           AND company_id = ?
           AND stage_material_id = ?
           AND decision = 'accepted'
           AND quote_item_id <> ?`,
        [item.project_request_id, companyId, item.stage_material_id, item.id],
      );

      const allocatedElsewhere = toNumber(allocationRow?.allocatedQuantity);
      const remainingBeforeThisItem = Math.max(
        0,
        requiredQuantity - allocatedElsewhere,
      );

      if (selected > remainingBeforeThisItem + 0.000001) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: `${item.item_name_snapshot} only has ${remainingBeforeThisItem.toLocaleString()} remaining to allocate.`,
          data: {
            requestedQuantity: requested,
            allocatedQuantity: allocatedElsewhere,
            remainingRequiredQuantity: remainingBeforeThisItem,
          },
        });
      }
    }

    await connection.query(
      `INSERT INTO company_supplier_quote_item_decisions (
         project_request_id, company_id, supplier_id, quote_id, quote_item_id,
         stage_material_id, decision, selected_now_quantity,
         selected_later_quantity, company_note, decided_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, NOW())
       ON DUPLICATE KEY UPDATE
         decision = VALUES(decision),
         selected_now_quantity = VALUES(selected_now_quantity),
         selected_later_quantity = 0,
         company_note = VALUES(company_note),
         decided_at = NOW(),
         updated_at = CURRENT_TIMESTAMP`,
      [
        item.project_request_id,
        companyId,
        item.supplier_id,
        item.quote_id,
        item.id,
        item.stage_material_id,
        cleanDecision,
        selected,
        companyNote || null,
      ],
    );

    const [[afterAllocationRow]] = await connection.query(
      `SELECT COALESCE(SUM(selected_now_quantity + selected_later_quantity), 0) AS allocatedQuantity
       FROM company_supplier_quote_item_decisions
       WHERE project_request_id = ?
         AND company_id = ?
         AND stage_material_id = ?
         AND decision = 'accepted'`,
      [item.project_request_id, companyId, item.stage_material_id],
    );

    const allocatedAfter = toNumber(afterAllocationRow?.allocatedQuantity);
    const remainingAfter = Math.max(0, requested - allocatedAfter);

    await connection.commit();

    return res.json({
      success: true,
      message:
        cleanDecision === "accepted"
          ? `Supplier selection saved. ${remainingAfter.toLocaleString()} remaining.`
          : `Quote item ${cleanDecision}`,
      data: {
        quoteItemId: Number(quoteItemId),
        projectRequestId: Number(item.project_request_id),
        stageMaterialId: Number(item.stage_material_id),
        supplierId: Number(item.supplier_id),
        decision: cleanDecision,
        selectedQuantity: selected,
        selectedNowQuantity: selected,
        selectedLaterQuantity: 0,
        requestedQuantity: requested,
        allocatedQuantity: allocatedAfter,
        remainingRequiredQuantity: remainingAfter,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message:
          "The database still has the old one-supplier-per-material unique index. Run primary_backup_supplier_migration.sql once, then retry.",
      });
    }

    console.error("Decide company quote item error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save quote item allocation",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const sendClientMaterialReport = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) return;

    const companyId = req.user.id;
    const {
      projectRequestId,
      supervisorUserId,
      title,
      companyNote,
      estimatedWorkingDays,
      charges = [],
    } = req.body || {};

    if (!projectRequestId) {
      return res
        .status(400)
        .json({ success: false, message: "Project request is required" });
    }

    if (!supervisorUserId) {
      return res
        .status(400)
        .json({ success: false, message: "Project supervisor is required" });
    }

    if (!Array.isArray(charges)) {
      return res.status(400).json({
        success: false,
        message: "Company charges must be provided as an array",
      });
    }

    const normalizedCharges = normalizeReportCharges(charges);
    const invalidCharge = normalizedCharges.find(
      (charge) =>
        !charge.chargeName ||
        charge.quantity <= 0 ||
        !Number.isInteger(Number(charge.quantity)) ||
        charge.unitDays <= 0 ||
        !Number.isInteger(Number(charge.unitDays)) ||
        charge.unitPrice < 0,
    );

    if (invalidCharge) {
      return res.status(400).json({
        success: false,
        message:
          "Each company charge requires a name, a whole-number quantity, whole-number unit days, and a valid unit price",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [projectRequests] = await connection.query(
      `SELECT id, client_id, company_id, title
       FROM project_requests
       WHERE id = ? AND company_id = ?
       LIMIT 1`,
      [projectRequestId, companyId],
    );

    if (projectRequests.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Project request not found for this company",
      });
    }

    const projectRequest = projectRequests[0];

    const [supervisors] = await connection.query(
      `SELECT
         supervisor.id AS supervisorId,
         supervisor.id AS supervisorUserId,
         supervisor.full_name AS supervisorName,
         supervisor.email AS supervisorEmail
       FROM users supervisor
       WHERE supervisor.employer_company_id = ?
         AND supervisor.role = 'supervisor'
         AND supervisor.status = 'active'
         AND supervisor.id = ?
       LIMIT 1`,
      [companyId, supervisorUserId],
    );

    if (supervisors.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Assigned project supervisor is not active for this company",
      });
    }

    const selectedSupervisor = supervisors[0];

    const [acceptedItems] = await connection.query(
      `SELECT
         decision.id AS decisionId,
         decision.project_request_id,
         decision.company_id,
         decision.supplier_id,
         decision.quote_id,
         decision.quote_item_id,
         decision.stage_material_id,
         decision.selected_now_quantity,
         decision.selected_later_quantity,
         item.stage_order,
         item.stage_name,
         item.item_name_snapshot,
         item.requested_quantity,
         item.unit,
         item.unit_price,
         item.availability_status,
         item.delivery_working_days,
         item.later_supply_note,
         supplier.company_name,
         supplier.full_name,
         supplier.email
       FROM company_supplier_quote_item_decisions decision
       JOIN supplier_quote_items item ON item.id = decision.quote_item_id
       JOIN users supplier ON supplier.id = decision.supplier_id
       WHERE decision.project_request_id = ?
         AND decision.company_id = ?
         AND decision.decision = 'accepted'
       ORDER BY item.stage_order ASC, item.id ASC`,
      [projectRequest.id, companyId],
    );

    if (acceptedItems.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Accept a primary supplier quotation before building the final report",
      });
    }

    const [requiredMaterials] = await connection.query(
      `SELECT
         id AS stageMaterialId,
         stage_order AS stageOrder,
         stage_name AS stageName,
         item_name_snapshot AS itemName,
         quantity AS requestedQuantity,
         unit
       FROM site_visit_stage_materials
       WHERE request_id = ?
         AND company_id = ?
         AND no_material_required = 0
         AND COALESCE(quantity, 0) > 0
       ORDER BY stage_order ASC, id ASC`,
      [projectRequest.id, companyId],
    );

    const allocatedByMaterial = acceptedItems.reduce((acc, item) => {
      const key = String(item.stage_material_id);
      acc[key] =
        (acc[key] || 0) +
        toNumber(item.selected_now_quantity) +
        toNumber(item.selected_later_quantity);
      return acc;
    }, {});

    const incompleteMaterials = requiredMaterials.filter((material) => {
      const required = toNumber(material.requestedQuantity);
      const allocated = toNumber(
        allocatedByMaterial[String(material.stageMaterialId)],
      );
      return allocated + 0.000001 < required;
    });

    const overAllocatedMaterials = requiredMaterials.filter((material) => {
      const required = toNumber(material.requestedQuantity);
      const allocated = toNumber(
        allocatedByMaterial[String(material.stageMaterialId)],
      );
      return allocated > required + 0.000001;
    });

    if (incompleteMaterials.length > 0) {
      await connection.rollback();
      const missingText = incompleteMaterials
        .slice(0, 5)
        .map((material) => {
          const required = toNumber(material.requestedQuantity);
          const allocated = toNumber(
            allocatedByMaterial[String(material.stageMaterialId)],
          );
          return `${material.itemName}: ${(required - allocated).toLocaleString()} ${material.unit || ""} missing`;
        })
        .join(", ");

      return res.status(409).json({
        success: false,
        message: `Complete the primary/backup supplier allocation first. ${missingText}`,
      });
    }

    if (overAllocatedMaterials.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "One or more materials are allocated above the required quantity. Correct the backup allocation first.",
      });
    }

    const materialSubtotal = acceptedItems.reduce((total, item) => {
      const selectedQuantity =
        toNumber(item.selected_now_quantity) +
        toNumber(item.selected_later_quantity);
      return total + selectedQuantity * toNumber(item.unit_price);
    }, 0);

    const additionalChargesTotal = normalizedCharges.reduce(
      (total, charge) => total + charge.lineTotal,
      0,
    );
    const totalAmount = materialSubtotal + additionalChargesTotal;

    const [[revisionRow]] = await connection.query(
      `SELECT COALESCE(MAX(revision_number), 0) + 1 AS nextRevision
       FROM client_material_reports
       WHERE project_request_id = ? AND company_id = ?`,
      [projectRequest.id, companyId],
    );
    const revisionNumber = Number(revisionRow?.nextRevision || 1);

    const [reportResult] = await connection.query(
      `INSERT INTO client_material_reports (
         project_request_id, client_id, company_id, supervisor_user_id, title,
         material_subtotal, additional_charges_total, total_amount,
         estimated_working_days, company_note, status, sent_at,
         supervisor_sent_at, revision_number
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sent', NOW(), NOW(), ?)`,
      [
        projectRequest.id,
        projectRequest.client_id,
        companyId,
        selectedSupervisor.supervisorUserId,
        "Material Quotation Report",
        materialSubtotal,
        additionalChargesTotal,
        totalAmount,
        estimatedWorkingDays || null,
        companyNote || null,
        revisionNumber,
      ],
    );

    const reportId = reportResult.insertId;

    for (const item of acceptedItems) {
      const selectedQuantity =
        toNumber(item.selected_now_quantity) +
        toNumber(item.selected_later_quantity);
      const unitPrice = toNumber(item.unit_price);
      const lineTotal = selectedQuantity * unitPrice;

      // Old now/later/availability columns are kept only for compatibility.
      // The final workflow stores the full selected quantity as one quantity.
      await connection.query(
        `INSERT INTO client_material_report_items (
           report_id, decision_id, quote_id, quote_item_id, supplier_id,
           supplier_name_snapshot, stage_material_id, stage_order, stage_name,
           item_name_snapshot, requested_quantity, selected_now_quantity,
           selected_later_quantity, unit, unit_price, line_total,
           availability_status, delivery_working_days, later_supply_note
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'full', NULL, NULL)`,
        [
          reportId,
          item.decisionId,
          item.quote_id,
          item.quote_item_id,
          item.supplier_id,
          item.company_name || item.full_name || item.email,
          item.stage_material_id,
          item.stage_order,
          item.stage_name,
          item.item_name_snapshot,
          item.requested_quantity,
          selectedQuantity,
          item.unit,
          unitPrice,
          lineTotal,
        ],
      );
    }

    for (const charge of normalizedCharges) {
      await connection.query(
        `INSERT INTO client_material_report_charges (
           report_id, charge_type, charge_name, description, quantity,
           unit, unit_price, line_total
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          reportId,
          charge.chargeType,
          charge.chargeName,
          charge.description || null,
          charge.quantity,
          charge.unit || null,
          charge.unitPrice,
          charge.lineTotal,
        ],
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Final project report sent to client and selected supplier(s)",
      data: {
        reportId,
        projectRequestId: projectRequest.id,
        supervisorUserId: selectedSupervisor.supervisorUserId,
        supervisorName: selectedSupervisor.supervisorName,
        materialSubtotal,
        additionalChargesTotal,
        totalAmount,
        revisionNumber,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Send client material report error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send final project report",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const getCompanyClientMaterialReports = async (req, res) => {
  try {
    if (!ensureConstructionCompany(req, res)) {
      return;
    }

    const companyId = req.user.id;

    const [reports] = await db.query(
      `SELECT
           report.id,
           report.project_request_id AS projectRequestId,
           report.client_id AS clientId,
           report.company_id AS companyId,
           report.supervisor_user_id AS supervisorUserId,
           report.title,
           report.material_subtotal AS materialSubtotal,
           report.additional_charges_total AS additionalChargesTotal,
           report.total_amount AS totalAmount,
           report.estimated_working_days AS estimatedWorkingDays,
           report.company_note AS companyNote,
           report.client_note AS clientNote,
           report.status,
           report.revision_number AS revisionNumber,
           report.sent_at AS sentAt,
           report.supervisor_sent_at AS supervisorSentAt,
           report.accepted_at AS acceptedAt,
           report.rejected_at AS rejectedAt,
           request.title AS projectTitle,
           client.full_name AS clientName,
           client.email AS clientEmail,
           supervisor.full_name AS supervisorName,
           supervisor.email AS supervisorEmail
         FROM client_material_reports report
         JOIN project_requests request
           ON request.id =
              report.project_request_id
         JOIN users client
           ON client.id =
              report.client_id
         LEFT JOIN users supervisor
           ON supervisor.id =
              report.supervisor_user_id
         WHERE report.company_id = ?
         ORDER BY report.created_at DESC`,
      [companyId],
    );

    const reportIds = reports.map((report) => report.id);

    let itemsByReport = {};
    let chargesByReport = {};
    let finalOrdersByReport = {};

    if (reportIds.length > 0) {
      const [items] = await db.query(
        `SELECT
             id,
             report_id AS reportId,
             decision_id AS decisionId,
             quote_id AS quoteId,
             quote_item_id AS quoteItemId,
             supplier_id AS supplierId,
             supplier_name_snapshot AS supplierName,
             stage_material_id AS stageMaterialId,
             stage_order AS stageOrder,
             stage_name AS stageName,
             item_name_snapshot AS itemName,
             requested_quantity AS requestedQuantity,
             selected_now_quantity AS selectedNowQuantity,
             selected_later_quantity AS selectedLaterQuantity,
             unit,
             unit_price AS unitPrice,
             line_total AS lineTotal,
             availability_status AS availabilityStatus,
             delivery_working_days AS deliveryWorkingDays,
             later_supply_note AS laterSupplyNote
           FROM client_material_report_items
           WHERE report_id IN (?)
           ORDER BY stage_order ASC, id ASC`,
        [reportIds],
      );

      itemsByReport = items.reduce((acc, item) => {
        const key = String(item.reportId);

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(item);

        return acc;
      }, {});

      const [charges] = await db.query(
        `SELECT
             id,
             report_id AS reportId,
             charge_type AS chargeType,
             charge_name AS chargeName,
             description,
             quantity,
             unit,
             unit_price AS unitPrice,
             line_total AS lineTotal,
             created_at AS createdAt
           FROM client_material_report_charges
           WHERE report_id IN (?)
           ORDER BY id ASC`,
        [reportIds],
      );

      chargesByReport = charges.reduce((acc, charge) => {
        const key = String(charge.reportId);

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(charge);

        return acc;
      }, {});

      const [orders] = await db.query(
        `SELECT
             order_table.id,
             order_table.client_material_report_id AS reportId,
             order_table.supplier_id AS supplierId,
             supplier.company_name AS supplierCompanyName,
             supplier.full_name AS supplierName,
             order_table.status,
             order_table.supply_mode AS supplyMode,
             order_table.transport_responsibility AS transportResponsibility,
             order_table.supplier_payment_terms AS supplierPaymentTerms,
             order_table.funding_source AS fundingSource,
             order_table.order_total AS orderTotal,
             order_table.client_funded_amount AS clientFundedAmount,
             order_table.company_advance_amount AS companyAdvanceAmount,
             order_table.supplier_paid_amount AS supplierPaidAmount,
             order_table.supplier_pending_amount AS supplierPendingAmount,
             order_table.delivery_address AS deliveryAddress,
             order_table.preferred_delivery_date AS preferredDeliveryDate,
             order_table.transport_charge AS transportCharge,
             order_table.batch_count AS batchCount,
             order_table.procurement_approval_status AS procurementApprovalStatus,
             order_table.approved_at AS approvedAt,
             order_table.sent_at AS sentAt
           FROM supplier_final_orders order_table
           LEFT JOIN users supplier
             ON supplier.id = order_table.supplier_id
           WHERE order_table.client_material_report_id IN (?)`,
        [reportIds],
      );

      finalOrdersByReport = orders.reduce((acc, order) => {
        const key = String(order.reportId);

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(order);

        return acc;
      }, {});
    }

    return res.json({
      success: true,

      data: reports.map((report) => ({
        ...report,

        items: itemsByReport[String(report.id)] || [],

        charges: chargesByReport[String(report.id)] || [],

        finalOrders: finalOrdersByReport[String(report.id)] || [],

        hasSentToSuppliers:
          (finalOrdersByReport[String(report.id)] || []).length > 0,
      })),
    });
  } catch (error) {
    console.error("Get company client material reports error:", error);

    return res.status(500).json({
      success: false,

      message: "Failed to load client material reports",

      error: error.message,
    });
  }
};

const getClientMaterialReports = async (req, res) => {
  try {
    if (!ensureClient(req, res)) {
      return;
    }

    const clientId = req.user.id;

    const [reports] = await db.query(
      `SELECT
         report.id,
         report.project_request_id AS projectRequestId,
         report.client_id AS clientId,
         report.company_id AS companyId,
         report.supervisor_user_id AS supervisorUserId,
         report.title,
         report.material_subtotal AS materialSubtotal,
         report.additional_charges_total AS additionalChargesTotal,
         report.total_amount AS totalAmount,
         report.estimated_working_days AS estimatedWorkingDays,
         report.company_note AS companyNote,
         report.client_note AS clientNote,
         report.status,
         report.revision_number AS revisionNumber,
         report.sent_at AS sentAt,
         report.supervisor_sent_at AS supervisorSentAt,
         report.accepted_at AS acceptedAt,
         report.rejected_at AS rejectedAt,
         request.title AS projectTitle,
         company.company_name AS companyName,
         company.full_name AS companyOwnerName,
         company.email AS companyEmail,
         supervisor.full_name AS supervisorName,
         supervisor.email AS supervisorEmail
       FROM client_material_reports report
       JOIN project_requests request
         ON request.id =
            report.project_request_id
       JOIN users company
         ON company.id =
            report.company_id
       LEFT JOIN users supervisor
         ON supervisor.id =
            report.supervisor_user_id
       WHERE report.client_id = ?
       ORDER BY report.created_at DESC`,
      [clientId],
    );

    const reportIds = reports.map((report) => report.id);

    let itemsByReport = {};
    let chargesByReport = {};

    if (reportIds.length > 0) {
      const [items] = await db.query(
        `SELECT
           id,
           report_id AS reportId,
           supplier_id AS supplierId,
           supplier_name_snapshot AS supplierName,
           stage_material_id AS stageMaterialId,
           stage_order AS stageOrder,
           stage_name AS stageName,
           item_name_snapshot AS itemName,
           requested_quantity AS requestedQuantity,
           selected_now_quantity AS selectedNowQuantity,
           selected_later_quantity AS selectedLaterQuantity,
           unit,
           unit_price AS unitPrice,
           line_total AS lineTotal,
           availability_status AS availabilityStatus,
           delivery_working_days AS deliveryWorkingDays,
           later_supply_note AS laterSupplyNote
         FROM client_material_report_items
         WHERE report_id IN (?)
         ORDER BY stage_order ASC, id ASC`,
        [reportIds],
      );

      itemsByReport = items.reduce((acc, item) => {
        const key = String(item.reportId);

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(item);

        return acc;
      }, {});

      const [charges] = await db.query(
        `SELECT
           id,
           report_id AS reportId,
           charge_type AS chargeType,
           charge_name AS chargeName,
           description,
           quantity,
           unit,
           unit_price AS unitPrice,
           line_total AS lineTotal
         FROM client_material_report_charges
         WHERE report_id IN (?)
         ORDER BY id ASC`,
        [reportIds],
      );

      chargesByReport = charges.reduce((acc, charge) => {
        const key = String(charge.reportId);

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(charge);

        return acc;
      }, {});
    }

    return res.json({
      success: true,

      data: reports.map((report) => ({
        ...report,

        items: itemsByReport[String(report.id)] || [],

        charges: chargesByReport[String(report.id)] || [],
      })),
    });
  } catch (error) {
    console.error("Get client material reports error:", error);

    return res.status(500).json({
      success: false,

      message: "Failed to load material reports",

      error: error.message,
    });
  }
};

const getSupervisorMaterialReports = async (req, res) => {
  try {
    if (!ensureSupervisor(req, res)) {
      return;
    }

    const supervisorUserId = req.user.id;

    const [reports] = await db.query(
      `SELECT
           report.id,
           report.project_request_id AS projectRequestId,
           report.client_id AS clientId,
           report.company_id AS companyId,
           report.supervisor_user_id AS supervisorUserId,
           report.title,
           report.material_subtotal AS materialSubtotal,
           report.additional_charges_total AS additionalChargesTotal,
           report.total_amount AS totalAmount,
           report.estimated_working_days AS estimatedWorkingDays,
           report.company_note AS companyNote,
           report.client_note AS clientNote,
           report.status,
           report.revision_number AS revisionNumber,
           report.sent_at AS sentAt,
           report.supervisor_sent_at AS supervisorSentAt,
           report.accepted_at AS acceptedAt,
           report.rejected_at AS rejectedAt,
           request.title AS projectTitle,
           request.location AS projectLocation,
           client.full_name AS clientName,
           client.email AS clientEmail,
           company.company_name AS companyName,
           company.full_name AS companyOwnerName,
           company.email AS companyEmail
         FROM client_material_reports report
         JOIN project_requests request
           ON request.id =
              report.project_request_id
         JOIN users client
           ON client.id =
              report.client_id
         JOIN users company
           ON company.id =
              report.company_id
         WHERE report.supervisor_user_id = ?
         ORDER BY report.created_at DESC`,
      [supervisorUserId],
    );

    const reportIds = reports.map((report) => report.id);

    let itemsByReport = {};
    let chargesByReport = {};

    if (reportIds.length > 0) {
      const [items] = await db.query(
        `SELECT
             id,
             report_id AS reportId,
             supplier_id AS supplierId,
             supplier_name_snapshot AS supplierName,
             stage_material_id AS stageMaterialId,
             stage_order AS stageOrder,
             stage_name AS stageName,
             item_name_snapshot AS itemName,
             requested_quantity AS requestedQuantity,
             selected_now_quantity AS selectedNowQuantity,
             selected_later_quantity AS selectedLaterQuantity,
             unit,
             unit_price AS unitPrice,
             line_total AS lineTotal,
             availability_status AS availabilityStatus,
             delivery_working_days AS deliveryWorkingDays,
             later_supply_note AS laterSupplyNote
           FROM client_material_report_items
           WHERE report_id IN (?)
           ORDER BY stage_order ASC, id ASC`,
        [reportIds],
      );

      itemsByReport = items.reduce((acc, item) => {
        const key = String(item.reportId);

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(item);

        return acc;
      }, {});

      const [charges] = await db.query(
        `SELECT
             id,
             report_id AS reportId,
             charge_type AS chargeType,
             charge_name AS chargeName,
             description,
             quantity,
             unit,
             unit_price AS unitPrice,
             line_total AS lineTotal
           FROM client_material_report_charges
           WHERE report_id IN (?)
           ORDER BY id ASC`,
        [reportIds],
      );

      chargesByReport = charges.reduce((acc, charge) => {
        const key = String(charge.reportId);

        if (!acc[key]) {
          acc[key] = [];
        }

        acc[key].push(charge);

        return acc;
      }, {});
    }

    return res.json({
      success: true,

      data: reports.map((report) => ({
        ...report,

        items: itemsByReport[String(report.id)] || [],

        charges: chargesByReport[String(report.id)] || [],
      })),
    });
  } catch (error) {
    console.error("Get supervisor material reports error:", error);

    return res.status(500).json({
      success: false,

      message: "Failed to load supervisor project reports",

      error: error.message,
    });
  }
};

const getSupplierMaterialReports = async (req, res) => {
  try {
    if (!ensureSupplier(req, res)) {
      return;
    }

    const supplierId = req.user.id;

    const [reports] = await db.query(
      `SELECT DISTINCT
         report.id,
         report.project_request_id AS projectRequestId,
         report.client_id AS clientId,
         report.company_id AS companyId,
         report.supervisor_user_id AS supervisorUserId,
         report.title,
         report.material_subtotal AS materialSubtotal,
         report.additional_charges_total AS additionalChargesTotal,
         report.total_amount AS totalAmount,
         report.estimated_working_days AS estimatedWorkingDays,
         report.company_note AS companyNote,
         report.client_note AS clientNote,
         report.status,
         report.revision_number AS revisionNumber,
         report.sent_at AS sentAt,
         report.accepted_at AS acceptedAt,
         report.rejected_at AS rejectedAt,
         request.title AS projectTitle,
         request.location AS projectLocation,
         client.full_name AS clientName,
         client.email AS clientEmail,
         company.company_name AS companyName,
         company.full_name AS companyOwnerName,
         company.email AS companyEmail
       FROM client_material_reports report
       JOIN client_material_report_items report_item
         ON report_item.report_id = report.id
       JOIN project_requests request
         ON request.id = report.project_request_id
       JOIN users client
         ON client.id = report.client_id
       JOIN users company
         ON company.id = report.company_id
       WHERE report_item.supplier_id = ?
       ORDER BY report.created_at DESC`,
      [supplierId],
    );

    const reportIds = reports.map((report) => report.id);
    let itemsByReport = {};

    if (reportIds.length > 0) {
      const [items] = await db.query(
        `SELECT
           id,
           report_id AS reportId,
           supplier_id AS supplierId,
           supplier_name_snapshot AS supplierName,
           stage_material_id AS stageMaterialId,
           stage_order AS stageOrder,
           stage_name AS stageName,
           item_name_snapshot AS itemName,
           requested_quantity AS requestedQuantity,
           selected_now_quantity AS selectedNowQuantity,
           selected_later_quantity AS selectedLaterQuantity,
           unit,
           unit_price AS unitPrice,
           line_total AS lineTotal,
           availability_status AS availabilityStatus,
           delivery_working_days AS deliveryWorkingDays,
           later_supply_note AS laterSupplyNote
         FROM client_material_report_items
         WHERE report_id IN (?)
           AND supplier_id = ?
         ORDER BY stage_order ASC, id ASC`,
        [reportIds, supplierId],
      );

      itemsByReport = items.reduce((acc, item) => {
        const key = String(item.reportId);
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
      }, {});
    }

    return res.json({
      success: true,
      data: reports.map((report) => {
        const items = itemsByReport[String(report.id)] || [];
        const supplierMaterialTotal = items.reduce(
          (total, item) => total + Number(item.lineTotal || 0),
          0,
        );

        return {
          ...report,
          supplierMaterialTotal,
          items,
        };
      }),
    });
  } catch (error) {
    console.error("Get supplier material reports error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load supplier final material reports",
      error: error.message,
    });
  }
};

const respondToClientMaterialReport = async (req, res) => {
  let connection;

  try {
    if (!ensureClient(req, res)) {
      return;
    }

    const clientId = req.user.id;
    const { reportId } = req.params;

    const { status, note } = req.body || {};

    const cleanStatus = String(status || "")
      .trim()
      .toLowerCase();

    if (!["accepted", "rejected"].includes(cleanStatus)) {
      return res.status(400).json({
        success: false,

        message: "Status must be accepted or rejected",
      });
    }

    if (cleanStatus === "rejected" && !String(note || "").trim()) {
      return res.status(400).json({
        success: false,

        message: "A rejection note is required",
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [reports] = await connection.query(
      `SELECT
             id,
             project_request_id,
             client_id,
             company_id,
             supervisor_user_id,
             total_amount,
             revision_number,
             status,
             accepted_at,
             rejected_at
           FROM client_material_reports
           WHERE id = ?
             AND client_id = ?
           LIMIT 1
           FOR UPDATE`,
      [reportId, clientId],
    );

    if (reports.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,

        message: "Material report not found for this client",
      });
    }

    const report = reports[0];

    const currentStatus = String(report.status || "")
      .trim()
      .toLowerCase();

    /*
     * When the client clicks the same decision again,
     * return the existing status without changing anything.
     */
    if (currentStatus === cleanStatus) {
      await connection.commit();

      return res.json({
        success: true,

        message:
          cleanStatus === "accepted"
            ? "Material report is already accepted"
            : "Material report is already rejected",

        data: {
          reportId: Number(reportId),

          status: cleanStatus,

          acceptedAt: report.accepted_at || null,

          rejectedAt: report.rejected_at || null,
        },
      });
    }

    /*
     * Check whether a payment plan already exists.
     * A report decision cannot be changed after payment.
     */
    const [paymentPlans] = await connection.query(
      `SELECT
             id,
             status,
             paid_amount
           FROM material_report_payment_plans
           WHERE report_id = ?
           LIMIT 1
           FOR UPDATE`,
      [report.id],
    );

    if (paymentPlans.length > 0) {
      const paymentPlan = paymentPlans[0];

      const [[paymentSummary]] = await connection.query(
        `SELECT
               COUNT(*) AS paymentCount
             FROM material_report_payments
             WHERE payment_plan_id = ?
               AND status = 'completed'`,
        [paymentPlan.id],
      );

      if (
        Number(paymentSummary?.paymentCount || 0) > 0 ||
        Number(paymentPlan.paid_amount || 0) > 0
      ) {
        await connection.rollback();

        return res.status(409).json({
          success: false,

          message:
            "The material report decision cannot be changed after a payment has been completed",
        });
      }
    }

    /*
     * Once accepted materials are sent to suppliers,
     * the client cannot change the report to rejected.
     */
    const [finalOrders] = await connection.query(
      `SELECT id
           FROM supplier_final_orders
           WHERE client_material_report_id = ?
           LIMIT 1
           FOR UPDATE`,
      [report.id],
    );

    if (finalOrders.length > 0 && cleanStatus !== "accepted") {
      await connection.rollback();

      return res.status(409).json({
        success: false,

        message:
          "The accepted report cannot be rejected after its items have been sent to suppliers",
      });
    }

    /*
     * Save the client decision.
     * Company and supervisor endpoints read this
     * same status from client_material_reports.
     */
    await connection.query(
      `UPDATE client_material_reports
         SET status = ?,
             client_note = ?,

             accepted_at =
               CASE
                 WHEN ? = 'accepted'
                   THEN NOW()
                 ELSE NULL
               END,

             rejected_at =
               CASE
                 WHEN ? = 'rejected'
                   THEN NOW()
                 ELSE NULL
               END,

             updated_at =
               CURRENT_TIMESTAMP

         WHERE id = ?`,
      [
        cleanStatus,

        String(note || "").trim() || null,

        cleanStatus,
        cleanStatus,
        reportId,
      ],
    );

    const [updatedRows] = await connection.query(
      `SELECT
             id,

             project_request_id
               AS projectRequestId,

             client_id
               AS clientId,

             company_id
               AS companyId,

             supervisor_user_id
               AS supervisorUserId,

             total_amount
               AS totalAmount,

             revision_number
               AS revisionNumber,

             status,

             client_note
               AS clientNote,

             accepted_at
               AS acceptedAt,

             rejected_at
               AS rejectedAt,

             updated_at
               AS updatedAt

           FROM client_material_reports

           WHERE id = ?

           LIMIT 1`,
      [reportId],
    );

    await connection.commit();

    return res.json({
      success: true,

      message:
        cleanStatus === "accepted"
          ? "Material report accepted. Payment options are now available."
          : "Material report rejected",

      data: updatedRows[0],
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error("Respond to client material report error:", error);

    return res.status(500).json({
      success: false,

      message: "Failed to respond to material report",

      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getTableColumns = async (connection, tableName) => {
  const [rows] = await connection.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?`,
    [tableName],
  );

  return new Set(rows.map((row) => row.COLUMN_NAME));
};

const insertCompatibleRow = async (
  connection,
  tableName,
  values,
  tableColumns,
) => {
  const entries = Object.entries(values).filter(
    ([column, value]) => tableColumns.has(column) && value !== undefined,
  );

  if (entries.length === 0) {
    throw new Error(`No compatible columns found for ${tableName}`);
  }

  const columns = entries.map(([column]) => `\`${column}\``);

  const placeholders = entries.map(() => "?");

  const params = entries.map(([, value]) => value);

  const [result] = await connection.query(
    `INSERT INTO \`${tableName}\` (
       ${columns.join(", ")}
     )
     VALUES (
       ${placeholders.join(", ")}
     )`,
    params,
  );

  return result;
};

const cleanText = (value) => String(value || "").trim() || null;

const cleanDate = (value) => {
  const dateText = cleanText(value);

  if (!dateText) {
    return null;
  }

  return /^\d{4}-\d{2}-\d{2}$/.test(dateText) ? dateText : null;
};


const getCardDigits = (value) => String(value || "").replace(/\D/g, "");

const validateSupplierPaymentCard = ({
  cardHolder,
  cardNumber,
  expiryDate,
  cvv,
}) => {
  const holder = String(cardHolder || "").trim();
  const cardDigits = getCardDigits(cardNumber);
  const cvvDigits = getCardDigits(cvv);
  const expiryText = String(expiryDate || "").trim();

  if (holder.length < 2) {
    return "Please enter a valid card holder name";
  }

  if (cardDigits.length !== 16) {
    return "Card number must contain 16 digits";
  }

  if (!/^\d{2}\/\d{2}$/.test(expiryText)) {
    return "Expiry date must use MM/YY format";
  }

  const [monthText, yearText] = expiryText.split("/");
  const month = Number(monthText);
  const year = Number(`20${yearText}`);

  if (month < 1 || month > 12) {
    return "Please enter a valid card expiry month";
  }

  const expiry = new Date(year, month, 0, 23, 59, 59);
  const now = new Date();
  now.setDate(1);
  now.setHours(0, 0, 0, 0);

  if (Number.isNaN(expiry.getTime()) || expiry < now) {
    return "The payment card is expired";
  }

  if (!/^\d{3,4}$/.test(cvvDigits)) {
    return "CVV must contain 3 or 4 digits";
  }

  return "";
};

const createSystemNotification = async (
  connection,
  {
    recipientUserId,
    projectRequestId = null,
    orderId = null,
    orderItemId = null,
    notificationType,
    title,
    message,
  },
) => {
  if (!recipientUserId) return;

  const columns = await getTableColumns(connection, "system_notifications");

  if (columns.size === 0) return;

  await insertCompatibleRow(
    connection,
    "system_notifications",
    {
      recipient_user_id: Number(recipientUserId),
      project_request_id: projectRequestId ? Number(projectRequestId) : null,
      order_id: orderId ? Number(orderId) : null,
      order_item_id: orderItemId ? Number(orderItemId) : null,
      notification_type: String(notificationType || "system"),
      title: String(title || "SiteVision Update"),
      message: String(message || "A new project update is available."),
      is_read: 0,
      read_at: null,
    },
    columns,
  );
};

const getUserNotifications = async (req, res) => {
  try {
    const userId = Number(req.user?.id || 0);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    const columns = await getTableColumns(db, "system_notifications");

    if (columns.size === 0) {
      return res.json({ success: true, data: [] });
    }

    const [rows] = await db.query(
      `SELECT
         notification.id,
         notification.project_request_id AS projectRequestId,
         notification.order_id AS orderId,
         notification.order_item_id AS orderItemId,
         notification.notification_type AS type,
         notification.title,
         notification.message,
         notification.is_read AS isRead,
         notification.read_at AS readAt,
         notification.created_at AS createdAt,
         request.title AS projectTitle
       FROM system_notifications notification
       LEFT JOIN project_requests request
         ON request.id = notification.project_request_id
       WHERE notification.recipient_user_id = ?
       ORDER BY notification.created_at DESC, notification.id DESC
       LIMIT 60`,
      [userId],
    );

    return res.json({
      success: true,
      data: rows.map((row) => ({
        ...row,
        id: Number(row.id),
        projectRequestId: row.projectRequestId
          ? Number(row.projectRequestId)
          : null,
        orderId: row.orderId ? Number(row.orderId) : null,
        orderItemId: row.orderItemId ? Number(row.orderItemId) : null,
        isRead: Boolean(row.isRead),
      })),
    });
  } catch (error) {
    console.error("Get SiteVision notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load notifications",
      error: error.message,
    });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const userId = Number(req.user?.id || 0);
    const notificationId = Number(req.params.notificationId || 0);

    if (!userId || !notificationId) {
      return res.status(400).json({
        success: false,
        message: "A valid notification is required",
      });
    }

    await db.query(
      `UPDATE system_notifications
       SET is_read = 1,
           read_at = COALESCE(read_at, NOW())
       WHERE id = ?
         AND recipient_user_id = ?`,
      [notificationId, userId],
    );

    return res.json({ success: true });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update notification",
      error: error.message,
    });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    const userId = Number(req.user?.id || 0);

    await db.query(
      `UPDATE system_notifications
       SET is_read = 1,
           read_at = COALESCE(read_at, NOW())
       WHERE recipient_user_id = ?
         AND is_read = 0`,
      [userId],
    );

    return res.json({ success: true });
  } catch (error) {
    console.error("Mark notifications read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update notifications",
      error: error.message,
    });
  }
};

const loadSupplierOrderPayments = async (queryable, orderIds) => {
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return {};
  }

  const columns = await getTableColumns(queryable, "supplier_order_payments");

  if (columns.size === 0) {
    return {};
  }

  const [rows] = await queryable.query(
    `SELECT
       id,
       order_id AS orderId,
       project_request_id AS projectRequestId,
       company_id AS companyId,
       supplier_id AS supplierId,
       payment_type AS paymentType,
       percentage,
       amount,
       card_holder AS cardHolder,
       card_last4 AS cardLast4,
       transaction_ref AS transactionRef,
       status,
       paid_at AS paidAt,
       note
     FROM supplier_order_payments
     WHERE order_id IN (?)
     ORDER BY paid_at DESC, id DESC`,
    [orderIds],
  );

  return rows.reduce((result, row) => {
    const key = String(row.orderId);
    if (!result[key]) result[key] = [];
    result[key].push({
      ...row,
      id: Number(row.id),
      orderId: Number(row.orderId),
      projectRequestId: Number(row.projectRequestId || 0),
      companyId: Number(row.companyId || 0),
      supplierId: Number(row.supplierId || 0),
      percentage: Number(row.percentage || 0),
      amount: Number(row.amount || 0),
    });
    return result;
  }, {});
};

const toDateOnlyString = (value) => {
  if (!value) {
    return null;
  }

  if (typeof value === "string") {
    const text = value.trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      return text;
    }

    const directMatch = text.match(/^(\d{4}-\d{2}-\d{2})/);

    if (directMatch && !text.endsWith("Z")) {
      return directMatch[1];
    }
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const sendAcceptedReportToSuppliers = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) {
      return;
    }

    const companyId = req.user.id;
    const { reportId } = req.params;
    const { procurementApproved, companyNote, supplierConfigs = [] } =
      req.body || {};

    if (procurementApproved !== true) {
      return res.status(400).json({
        success: false,
        message:
          "Company procurement approval is required before sending orders to suppliers",
      });
    }

    if (!Array.isArray(supplierConfigs) || supplierConfigs.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Procurement details are required for every selected supplier",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [reportRows] = await connection.query(
      `SELECT
         report.id,
         report.project_request_id,
         report.client_id,
         report.company_id,
         report.status,
         report.total_amount,
         report.material_subtotal,
         request.title AS project_title,
         request.location AS project_location,
         client.full_name AS client_name,
         client.phone AS client_phone
       FROM client_material_reports report
       JOIN project_requests request
         ON request.id = report.project_request_id
       JOIN users client
         ON client.id = report.client_id
       WHERE report.id = ?
         AND report.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [reportId, companyId],
    );

    if (reportRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Accepted client material report not found for this company",
      });
    }

    const report = reportRows[0];

    if (String(report.status || "").trim().toLowerCase() !== "accepted") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Client must accept the material report before procurement approval",
      });
    }

    const [activeProjectRows] = await connection.query(
      `SELECT id
       FROM projects
       WHERE request_id = ?
         AND company_id = ?
         AND status = 'active'
       LIMIT 1
       FOR UPDATE`,
      [report.project_request_id, companyId],
    );

    if (activeProjectRows.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Approve the project after the client payment before creating supplier orders",
      });
    }

    const finalOrderColumns = await getTableColumns(
      connection,
      "supplier_final_orders",
    );

    const requiredColumns = [
      "transport_responsibility",
      "supplier_payment_terms",
      "funding_source",
      "order_total",
      "client_funded_amount",
      "company_advance_amount",
      "supplier_paid_amount",
      "supplier_pending_amount",
      "delivery_address",
      "procurement_approval_status",
      "approved_at",
      "payment_status",
      "advance_paid_at",
      "fully_paid_at",
    ];

    const missingColumns = requiredColumns.filter(
      (column) => !finalOrderColumns.has(column),
    );

    if (missingColumns.length > 0) {
      await connection.rollback();
      return res.status(500).json({
        success: false,
        message:
          "Run the material procurement migration before sending supplier orders",
        missingColumns,
      });
    }

    const [existingOrders] = await connection.query(
      `SELECT id
       FROM supplier_final_orders
       WHERE client_material_report_id = ?
       LIMIT 1
       FOR UPDATE`,
      [report.id],
    );

    if (existingOrders.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "This report has already been sent to suppliers",
      });
    }

    const [reportItems] = await connection.query(
      `SELECT
         id,
         quote_item_id,
         supplier_id,
         supplier_name_snapshot,
         stage_material_id,
         stage_order,
         stage_name,
         item_name_snapshot,
         selected_now_quantity,
         selected_later_quantity,
         unit,
         unit_price
       FROM client_material_report_items
       WHERE report_id = ?
       ORDER BY supplier_id, stage_order, id
       FOR UPDATE`,
      [report.id],
    );

    if (reportItems.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "No accepted report items found",
      });
    }

    const itemsBySupplier = reportItems.reduce((result, item) => {
      const key = String(item.supplier_id);
      if (!result[key]) result[key] = [];
      result[key].push(item);
      return result;
    }, {});

    const configBySupplier = new Map();

    for (const config of supplierConfigs) {
      const supplierId = Number(config.supplierId);

      if (!Number.isInteger(supplierId) || supplierId <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Every supplier configuration requires a valid supplier ID",
        });
      }

      if (configBySupplier.has(supplierId)) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Each supplier can only have one procurement configuration",
        });
      }

      configBySupplier.set(supplierId, config);
    }

    for (const supplierId of Object.keys(itemsBySupplier)) {
      if (!configBySupplier.has(Number(supplierId))) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Procurement configuration is missing for supplier ${supplierId}`,
        });
      }
    }

    const [paymentPlanRows] = await connection.query(
      `SELECT id, paid_amount, remaining_amount, status
       FROM material_report_payment_plans
       WHERE report_id = ?
       LIMIT 1
       FOR UPDATE`,
      [report.id],
    );

    const availableClientFunds = roundMoney(
      paymentPlanRows[0]?.paid_amount || 0,
    );

    const preparedOrders = [];
    let totalClientFunding = 0;
    let totalCompanyAdvance = 0;
    let totalProcurementValue = 0;

    for (const [supplierIdText, supplierItems] of Object.entries(
      itemsBySupplier,
    )) {
      const supplierId = Number(supplierIdText);
      const config = configBySupplier.get(supplierId);
      const transportResponsibility = String(
        config.transportResponsibility || "supplier",
      )
        .trim()
        .toLowerCase();
      const supplierPaymentTerms = "half_advance";
      const fundingSource = String(config.fundingSource || "client_funds")
        .trim()
        .toLowerCase();

      if (!TRANSPORT_RESPONSIBILITIES.has(transportResponsibility)) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Transport responsibility must be supplier or company",
        });
      }

      if (!FUNDING_SOURCES.has(fundingSource)) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message:
            "Funding source must be client_funds, company_advance, or mixed",
        });
      }

      const deliveryAddress = cleanText(
        config.deliveryAddress || report.project_location,
      );
      const preferredDeliveryDate = cleanDate(config.preferredDeliveryDate);

      if (!deliveryAddress) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Delivery address is required for every supplier order",
        });
      }

      if (!preferredDeliveryDate) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Preferred delivery date is required for every supplier order",
        });
      }

      const orderItems = supplierItems
        .map((item) => {
          const orderedQuantity = roundMoney(
            toNumber(item.selected_now_quantity) +
              toNumber(item.selected_later_quantity),
          );
          const unitPrice = roundMoney(item.unit_price);

          return {
            ...item,
            orderedQuantity,
            unitPrice,
            lineTotal: roundMoney(orderedQuantity * unitPrice),
          };
        })
        .filter((item) => item.orderedQuantity > 0);

      if (orderItems.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `No material quantity was selected for supplier ${supplierId}`,
        });
      }

      const materialTotal = roundMoney(
        orderItems.reduce((total, item) => total + item.lineTotal, 0),
      );
      const transportCharge =
        transportResponsibility === "supplier"
          ? Math.max(0, roundMoney(config.transportCharge || 0))
          : 0;
      const orderTotal = roundMoney(materialTotal + transportCharge);

      let clientFundedAmount = roundMoney(config.clientFundedAmount || 0);
      let companyAdvanceAmount = roundMoney(config.companyAdvanceAmount || 0);

      if (fundingSource === "client_funds") {
        clientFundedAmount = orderTotal;
        companyAdvanceAmount = 0;
      } else if (fundingSource === "company_advance") {
        clientFundedAmount = 0;
        companyAdvanceAmount = orderTotal;
      } else if (
        Math.abs(clientFundedAmount + companyAdvanceAmount - orderTotal) > 0.01
      ) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message:
            "Client funding and company advance must equal the supplier order total",
        });
      }

      if (clientFundedAmount < 0 || companyAdvanceAmount < 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Funding amounts cannot be negative",
        });
      }

      const supplierPaidAmount = 0;
      const supplierPendingAmount = orderTotal;

      totalClientFunding = roundMoney(totalClientFunding + clientFundedAmount);
      totalCompanyAdvance = roundMoney(
        totalCompanyAdvance + companyAdvanceAmount,
      );
      totalProcurementValue = roundMoney(totalProcurementValue + orderTotal);

      preparedOrders.push({
        supplierId,
        orderItems,
        transportResponsibility,
        supplierPaymentTerms,
        fundingSource,
        materialTotal,
        transportCharge,
        orderTotal,
        clientFundedAmount,
        companyAdvanceAmount,
        supplierPaidAmount,
        supplierPendingAmount,
        deliveryAddress,
        siteContactName: cleanText(
          config.siteContactName || report.client_name,
        ),
        siteContactPhone: cleanText(
          config.siteContactPhone || report.client_phone,
        ),
        preferredDeliveryDate,
        transportContactName: cleanText(config.transportContactName),
        transportContactPhone: cleanText(config.transportContactPhone),
        transportNote: cleanText(config.transportNote),
        companyNote: cleanText(config.companyNote || companyNote),
      });
    }

    if (totalClientFunding > availableClientFunds + 0.01) {
      const insufficientAmount = roundMoney(
        totalClientFunding - availableClientFunds,
      );

      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Client funds are insufficient by LKR ${insufficientAmount.toLocaleString(
          "en-US",
        )}. The client has paid LKR ${availableClientFunds.toLocaleString(
          "en-US",
        )}, but the supplier orders require LKR ${totalClientFunding.toLocaleString(
          "en-US",
        )} from client funds. Choose mixed funding or company advance for the difference.`,
        data: {
          availableClientFunds,
          requestedClientFunding: totalClientFunding,
          insufficientAmount,
        },
      });
    }

    if (
      Math.abs(
        totalClientFunding + totalCompanyAdvance - totalProcurementValue,
      ) > 0.01
    ) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "The procurement funding allocation is incomplete",
      });
    }

    const advanceColumns = await getTableColumns(
      connection,
      "company_material_advances",
    );
    const createdOrders = [];

    for (const preparedOrder of preparedOrders) {
      const orderResult = await insertCompatibleRow(
        connection,
        "supplier_final_orders",
        {
          client_material_report_id: report.id,
          project_request_id: report.project_request_id,
          company_id: companyId,
          supplier_id: preparedOrder.supplierId,
          status: "sent",
          supply_mode: "all_at_once",
          delivery_plan_status: "not_submitted",
          transport_responsibility: preparedOrder.transportResponsibility,
          supplier_payment_terms: preparedOrder.supplierPaymentTerms,
          funding_source: preparedOrder.fundingSource,
          order_total: preparedOrder.orderTotal,
          client_funded_amount: preparedOrder.clientFundedAmount,
          company_advance_amount: preparedOrder.companyAdvanceAmount,
          supplier_paid_amount: preparedOrder.supplierPaidAmount,
          supplier_pending_amount: preparedOrder.supplierPendingAmount,
          payment_status: "unpaid",
          advance_paid_at: null,
          fully_paid_at: null,
          delivery_address: preparedOrder.deliveryAddress,
          site_contact_name: preparedOrder.siteContactName,
          site_contact_phone: preparedOrder.siteContactPhone,
          preferred_delivery_date: preparedOrder.preferredDeliveryDate,
          transport_charge: preparedOrder.transportCharge,
          transport_contact_name: preparedOrder.transportContactName,
          transport_contact_phone: preparedOrder.transportContactPhone,
          transport_note: preparedOrder.transportNote,
          batch_count: 0,
          procurement_approval_status: "approved",
          approved_at: new Date(),
          company_note: preparedOrder.companyNote,
          sent_at: new Date(),
        },
        finalOrderColumns,
      );

      const orderId = orderResult.insertId;

      for (const item of preparedOrder.orderItems) {
        // Keep ordered_now_quantity for compatibility with the current schema.
        // No later/batch quantity is created in the simplified workflow.
        await connection.query(
          `INSERT INTO supplier_final_order_items (
             order_id,
             report_item_id,
             quote_item_id,
             stage_material_id,
             stage_order,
             stage_name,
             item_name_snapshot,
             ordered_now_quantity,
             ordered_later_quantity,
             unit,
             unit_price,
             line_total,
             status
           )
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'pending')`,
          [
            orderId,
            item.id,
            item.quote_item_id,
            item.stage_material_id,
            item.stage_order,
            item.stage_name,
            item.item_name_snapshot,
            item.orderedQuantity,
            item.unit,
            item.unitPrice,
            item.lineTotal,
          ],
        );
      }

      createdOrders.push({
        orderId,
        supplierId: preparedOrder.supplierId,
        itemCount: preparedOrder.orderItems.length,
        orderTotal: preparedOrder.orderTotal,
        clientFundedAmount: preparedOrder.clientFundedAmount,
        companyAdvanceAmount: preparedOrder.companyAdvanceAmount,
        supplierPaidAmount: preparedOrder.supplierPaidAmount,
        supplierPendingAmount: preparedOrder.supplierPendingAmount,
      });
    }

    if (totalCompanyAdvance > 0) {
      if (advanceColumns.size === 0) {
        throw new Error("Company material advance table is missing");
      }

      await insertCompatibleRow(
        connection,
        "company_material_advances",
        {
          report_id: report.id,
          client_material_report_id: report.id,
          project_request_id: report.project_request_id,
          client_id: report.client_id,
          company_id: companyId,
          amount: roundMoney(totalCompanyAdvance),
          recovered_amount: 0,
          remaining_recoverable: roundMoney(totalCompanyAdvance),
          status: "active",
        },
        advanceColumns,
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message:
        "Supplier orders created. Pay the 50% supplier advance to unlock delivery.",
      data: {
        reportId: Number(report.id),
        availableClientFunds,
        totalProcurementValue,
        totalClientFunding,
        totalCompanyAdvance,
        orders: createdOrders,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error("Send accepted report to suppliers error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to send accepted items to suppliers",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const normalizeSupplierFinalOrder = (row) => ({
  id: row.id,

  clientMaterialReportId: row.client_material_report_id,

  projectRequestId: row.project_request_id,

  companyId: row.company_id,

  supplierId: row.supplier_id,

  status: row.status,

  companyNote: row.company_note || "",

  supplierNote: row.supplier_note || "",

  supplyMode: row.supply_mode || "all_at_once",

  transportResponsibility: row.transport_responsibility || "supplier",

  supplierPaymentTerms: row.supplier_payment_terms || "half_advance",

  fundingSource: row.funding_source || "client_funds",

  orderTotal: Number(row.order_total || 0),

  clientFundedAmount: Number(row.client_funded_amount || 0),

  companyAdvanceAmount: Number(row.company_advance_amount || 0),

  supplierPaidAmount: Number(row.supplier_paid_amount || 0),

  supplierPendingAmount: Number(row.supplier_pending_amount || 0),

  paymentStatus:
    row.payment_status ||
    (Number(row.supplier_pending_amount || 0) <= 0.01
      ? "fully_paid"
      : Number(row.supplier_paid_amount || 0) > 0
        ? "advance_paid"
        : "unpaid"),

  advancePaidAt: row.advance_paid_at || null,

  fullyPaidAt: row.fully_paid_at || null,

  deliveryAddress: row.delivery_address || "",

  siteContactName: row.site_contact_name || "",

  siteContactPhone: row.site_contact_phone || "",

  preferredDeliveryDate: toDateOnlyString(
    row.preferredDeliveryDateText || row.preferred_delivery_date,
  ),

  transportCharge: Number(row.transport_charge || 0),

  transportContactName: row.transport_contact_name || "",

  transportContactPhone: row.transport_contact_phone || "",

  transportNote: row.transport_note || "",

  batchCount: Number(row.batch_count || 0),

  procurementApprovalStatus: row.procurement_approval_status || "pending",

  approvedAt: row.approved_at || null,

  sentAt: row.sent_at || null,

  confirmedAt: row.confirmed_at || null,

  projectTitle: row.projectTitle,

  companyName: row.companyName || row.companyOwnerName,

  companyOwnerName: row.companyOwnerName,

  companyEmail: row.companyEmail,

  reportTitle: row.reportTitle,
});

const loadFinalOrderChildren = async (queryable, orderIds) => {
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return {
      itemsByOrder: {},
      batchesByOrder: {},
    };
  }

  const [itemRows] = await queryable.query(
    `SELECT
       item.id,
       item.order_id AS orderId,
       item.report_item_id AS reportItemId,
       item.quote_item_id AS quoteItemId,
       item.stage_material_id AS stageMaterialId,
       item.stage_order AS stageOrder,
       item.stage_name AS stageName,
       item.item_name_snapshot AS itemName,
       item.ordered_now_quantity AS orderedNowQuantity,
       item.ordered_later_quantity AS orderedLaterQuantity,
       item.unit,
       item.unit_price AS unitPrice,
       item.line_total AS lineTotal,
       DATE_FORMAT(item.delivery_date, '%Y-%m-%d') AS deliveryDate,
       item.delivery_note AS deliveryNote,
       item.supplier_delivered_at AS supplierDeliveredAt,
       item.status,
       item.supervisor_confirmation_status AS supervisorConfirmationStatus,
       item.supervisor_confirmed_quantity AS supervisorConfirmedQuantity,
       item.supervisor_confirmation_note AS supervisorConfirmationNote,
       item.supervisor_issue_note AS supervisorIssueNote,
       item.supervisor_confirmed_at AS supervisorConfirmedAt,
       item.created_at AS createdAt,
       item.updated_at AS updatedAt
     FROM supplier_final_order_items item
     WHERE item.order_id IN (?)
     ORDER BY item.order_id, item.stage_order, item.id`,
    [orderIds],
  );

  const itemsByOrder = itemRows.reduce((result, row) => {
    const key = String(row.orderId);

    if (!result[key]) {
      result[key] = [];
    }

    const orderedQuantity =
      Number(row.orderedNowQuantity || 0) +
      Number(row.orderedLaterQuantity || 0);

    result[key].push({
      ...row,
      id: Number(row.id),
      orderId: Number(row.orderId),
      reportItemId: Number(row.reportItemId || 0),
      quoteItemId: Number(row.quoteItemId || 0),
      stageMaterialId: Number(row.stageMaterialId || 0),
      stageOrder: Number(row.stageOrder || 0),
      orderedQuantity,
      // Compatibility fields for existing frontends.
      orderedNowQuantity: orderedQuantity,
      orderedLaterQuantity: 0,
      unitPrice: Number(row.unitPrice || 0),
      lineTotal: Number(row.lineTotal || 0),
      deliveryDate: toDateOnlyString(row.deliveryDate),
      laterDeliveryDate: "",
      status: String(row.status || "pending")
        .trim()
        .toLowerCase(),
      supervisorConfirmationStatus: String(
        row.supervisorConfirmationStatus ||
          (String(row.status || "").toLowerCase() === "delivered"
            ? "pending_confirmation"
            : "waiting_for_delivery"),
      )
        .trim()
        .toLowerCase(),
    });

    return result;
  }, {});

  return {
    itemsByOrder,
    batchesByOrder: {},
  };
};

const recalculateFinalOrderStatus = async (connection, orderId) => {
  const [[summary]] = await connection.query(
    `SELECT
       COUNT(*) AS totalItems,
       SUM(status = 'cancelled') AS cancelledItems,
       SUM(status = 'confirmed') AS confirmedItems,
       SUM(status = 'delivering') AS deliveringItems,
       SUM(status = 'delivered') AS deliveredItems,
       SUM(
         status = 'delivered'
         AND supervisor_confirmation_status = 'confirmed'
       ) AS supervisorConfirmedItems,
       SUM(
         supervisor_confirmation_status = 'issue_reported'
       ) AS issueItems
     FROM supplier_final_order_items
     WHERE order_id = ?`,
    [orderId],
  );

  const totalItems = Number(summary.totalItems || 0);
  const cancelledItems = Number(summary.cancelledItems || 0);
  const activeItems = Math.max(0, totalItems - cancelledItems);
  const confirmedItems = Number(summary.confirmedItems || 0);
  const deliveringItems = Number(summary.deliveringItems || 0);
  const deliveredItems = Number(summary.deliveredItems || 0);
  const supervisorConfirmedItems = Number(
    summary.supervisorConfirmedItems || 0,
  );

  let orderStatus = "sent";

  if (totalItems > 0 && cancelledItems === totalItems) {
    orderStatus = "cancelled";
  } else if (
    activeItems > 0 &&
    deliveredItems === activeItems &&
    supervisorConfirmedItems === activeItems
  ) {
    orderStatus = "completed";
  } else if (deliveringItems > 0 || deliveredItems > 0) {
    orderStatus = "delivering";
  } else if (confirmedItems > 0) {
    orderStatus = "confirmed";
  }

  await connection.query(
    `UPDATE supplier_final_orders
     SET status = ?,
         confirmed_at =
           CASE
             WHEN ? IN ('confirmed', 'delivering', 'completed')
              AND confirmed_at IS NULL
               THEN NOW()
             ELSE confirmed_at
           END,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [orderStatus, orderStatus, orderId],
  );

  return orderStatus;
};

const paySupplierOrderPhase = async (req, res, phase) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) {
      return;
    }

    const companyId = Number(req.user.id);
    const orderId = Number(req.params.orderId || 0);
    const { cardHolder, cardNumber, expiryDate, cvv, note } = req.body || {};

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "A valid supplier order is required",
      });
    }

    const cardError = validateSupplierPaymentCard({
      cardHolder,
      cardNumber,
      expiryDate,
      cvv,
    });

    if (cardError) {
      return res.status(400).json({
        success: false,
        message: cardError,
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      `SELECT
         order_table.id,
         order_table.project_request_id,
         order_table.company_id,
         order_table.supplier_id,
         order_table.order_total,
         order_table.supplier_paid_amount,
         order_table.supplier_pending_amount,
         order_table.status,
         request.title AS project_title,
         supplier.company_name AS supplier_company_name,
         supplier.full_name AS supplier_name,
         project.id AS active_project_id
       FROM supplier_final_orders order_table
       JOIN project_requests request
         ON request.id = order_table.project_request_id
       JOIN users supplier
         ON supplier.id = order_table.supplier_id
       LEFT JOIN projects project
         ON project.request_id = order_table.project_request_id
        AND project.company_id = order_table.company_id
        AND project.status = 'active'
       WHERE order_table.id = ?
         AND order_table.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderId, companyId],
    );

    if (orderRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Supplier order not found for this company",
      });
    }

    const order = orderRows[0];

    if (!order.active_project_id) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "The project must be approved and active before paying the supplier",
      });
    }

    if (["cancelled"].includes(String(order.status || "").toLowerCase())) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "A cancelled supplier order cannot be paid",
      });
    }

    const paymentColumns = await getTableColumns(
      connection,
      "supplier_order_payments",
    );

    if (paymentColumns.size === 0) {
      await connection.rollback();
      return res.status(500).json({
        success: false,
        message:
          "supplier_order_payments table is missing. Import the updated SiteVision database.",
      });
    }

    const [existingRows] = await connection.query(
      `SELECT id
       FROM supplier_order_payments
       WHERE order_id = ?
         AND payment_type = ?
         AND status = 'completed'
       LIMIT 1
       FOR UPDATE`,
      [orderId, phase],
    );

    if (existingRows.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          phase === "advance"
            ? "The 50% supplier advance has already been paid"
            : "The remaining supplier balance has already been paid",
      });
    }

    const orderTotal = roundMoney(order.order_total);
    const alreadyPaid = roundMoney(order.supplier_paid_amount);
    let amount = 0;
    let percentage = 0;

    if (phase === "advance") {
      if (alreadyPaid > 0.01) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message:
            "This supplier order already contains a payment. Refresh the page before paying again.",
        });
      }

      amount = roundMoney(orderTotal * 0.5);
      percentage = 50;
    } else {
      const [[deliverySummary]] = await connection.query(
        `SELECT
           COUNT(*) AS totalItems,
           SUM(status = 'cancelled') AS cancelledItems,
           SUM(
             status = 'delivered'
             AND supervisor_confirmation_status = 'confirmed'
           ) AS verifiedItems,
           SUM(supervisor_confirmation_status = 'issue_reported') AS issueItems
         FROM supplier_final_order_items
         WHERE order_id = ?`,
        [orderId],
      );

      const totalItems = Number(deliverySummary.totalItems || 0);
      const cancelledItems = Number(deliverySummary.cancelledItems || 0);
      const activeItems = Math.max(0, totalItems - cancelledItems);
      const verifiedItems = Number(deliverySummary.verifiedItems || 0);
      const issueItems = Number(deliverySummary.issueItems || 0);

      if (
        activeItems <= 0 ||
        issueItems > 0 ||
        verifiedItems !== activeItems
      ) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message:
            "The remaining 50% can be paid only after the supervisor verifies every delivered material and there are no open delivery issues",
        });
      }

      amount = roundMoney(Math.max(0, orderTotal - alreadyPaid));
      percentage =
        orderTotal > 0 ? roundMoney((amount / orderTotal) * 100) : 0;

      if (amount <= 0) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: "This supplier order is already fully paid",
        });
      }
    }

    const cardDigits = getCardDigits(cardNumber);
    const transactionRef = `SVSUP-${phase.toUpperCase()}-${Date.now()}-${Math.floor(
      1000 + Math.random() * 9000,
    )}`;

    await connection.query(
      `INSERT INTO supplier_order_payments (
         order_id,
         project_request_id,
         company_id,
         supplier_id,
         payment_type,
         percentage,
         amount,
         card_holder,
         card_last4,
         card_expiry,
         transaction_ref,
         status,
         note,
         paid_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?, NOW())`,
      [
        orderId,
        order.project_request_id,
        companyId,
        order.supplier_id,
        phase,
        percentage,
        amount,
        String(cardHolder || "").trim(),
        cardDigits.slice(-4),
        String(expiryDate || "").trim(),
        transactionRef,
        cleanText(note),
      ],
    );

    const totalPaid = roundMoney(alreadyPaid + amount);
    const pendingAmount = roundMoney(Math.max(0, orderTotal - totalPaid));
    const isFullyPaid = pendingAmount <= 0.01;

    const finalOrderColumns = await getTableColumns(
      connection,
      "supplier_final_orders",
    );

    const updates = [
      "supplier_paid_amount = ?",
      "supplier_pending_amount = ?",
      "supplier_payment_terms = 'half_advance'",
      "updated_at = CURRENT_TIMESTAMP",
    ];
    const updateValues = [totalPaid, pendingAmount];

    if (finalOrderColumns.has("payment_status")) {
      updates.push("payment_status = ?");
      updateValues.push(isFullyPaid ? "fully_paid" : "advance_paid");
    }

    if (phase === "advance" && finalOrderColumns.has("advance_paid_at")) {
      updates.push("advance_paid_at = COALESCE(advance_paid_at, NOW())");
    }

    if (isFullyPaid && finalOrderColumns.has("fully_paid_at")) {
      updates.push("fully_paid_at = COALESCE(fully_paid_at, NOW())");
    }

    updateValues.push(orderId);

    await connection.query(
      `UPDATE supplier_final_orders
       SET ${updates.join(", ")}
       WHERE id = ?`,
      updateValues,
    );

    const supplierName =
      order.supplier_company_name ||
      order.supplier_name ||
      "Supplier";
    const paymentLabel =
      phase === "advance" ? "50% supplier advance" : "remaining supplier balance";

    await createSystemNotification(connection, {
      recipientUserId: order.supplier_id,
      projectRequestId: order.project_request_id,
      orderId,
      notificationType:
        phase === "advance" ? "supplier_advance_paid" : "supplier_balance_paid",
      title:
        phase === "advance"
          ? "50% Supplier Advance Received"
          : "Supplier Order Fully Paid",
      message:
        phase === "advance"
          ? `${order.project_title}: ${formatNotificationMoney(
              amount,
            )} advance received from the construction company. Prepare the allocated materials and arrange delivery.`
          : `${order.project_title}: ${formatNotificationMoney(
              amount,
            )} final payment received. Supplier order #${orderId} is now fully paid.`,
    });

    await connection.commit();

    return res.json({
      success: true,
      message:
        phase === "advance"
          ? `50% advance paid to ${supplierName}`
          : `Remaining balance paid to ${supplierName}`,
      data: {
        orderId,
        projectRequestId: Number(order.project_request_id),
        supplierId: Number(order.supplier_id),
        paymentType: phase,
        percentage,
        amount,
        totalPaid,
        pendingAmount,
        paymentStatus: isFullyPaid ? "fully_paid" : "advance_paid",
        transactionRef,
        paidAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error(`Pay supplier ${phase} error:`, error);
    return res.status(500).json({
      success: false,
      message:
        phase === "advance"
          ? "Failed to pay the supplier advance"
          : "Failed to pay the remaining supplier balance",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const formatNotificationMoney = (value) =>
  `LKR ${roundMoney(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const paySupplierOrderAdvance = async (req, res) =>
  paySupplierOrderPhase(req, res, "advance");

const paySupplierOrderBalance = async (req, res) =>
  paySupplierOrderPhase(req, res, "final");

const getSupplierFinalOrders = async (req, res) => {
  try {
    if (!ensureSupplier(req, res)) {
      return;
    }

    const supplierId = Number(req.user.id);

    const [orderRows] = await db.query(
      `SELECT
         order_table.*,
         DATE_FORMAT(
           order_table.preferred_delivery_date,
           '%Y-%m-%d'
         ) AS preferredDeliveryDateText,
         request.title AS projectTitle,
         company.company_name AS companyName,
         company.full_name AS companyOwnerName,
         company.email AS companyEmail,
         report.title AS reportTitle
       FROM supplier_final_orders order_table
       JOIN project_requests request
         ON request.id = order_table.project_request_id
       JOIN users company
         ON company.id = order_table.company_id
       JOIN client_material_reports report
         ON report.id = order_table.client_material_report_id
       WHERE order_table.supplier_id = ?
       ORDER BY
         order_table.updated_at DESC,
         order_table.created_at DESC`,
      [supplierId],
    );

    const orders = orderRows.map((row) => ({
      ...normalizeSupplierFinalOrder(row),
      createdAt: row.created_at || null,
      updatedAt: row.updated_at || null,
    }));

    const orderIds = orders.map((order) => Number(order.id));
    const { itemsByOrder, batchesByOrder } = await loadFinalOrderChildren(
      db,
      orderIds,
    );
    const paymentsByOrder = await loadSupplierOrderPayments(db, orderIds);

    return res.json({
      success: true,
      data: orders.map((order) => {
        const items = itemsByOrder[String(order.id)] || [];
        const batches = batchesByOrder[String(order.id)] || [];
        const payments = paymentsByOrder[String(order.id)] || [];

        return {
          ...order,
          items,
          batches,
          payments,
          advancePaid: payments.some(
            (payment) =>
              payment.paymentType === "advance" &&
              payment.status === "completed",
          ),
          summary: {
            totalItems: items.length,
            pendingItems: items.filter((item) => item.status === "pending")
              .length,
            confirmedItems: items.filter((item) => item.status === "confirmed")
              .length,
            deliveringItems: items.filter(
              (item) => item.status === "delivering",
            ).length,
            deliveredItems: items.filter((item) => item.status === "delivered")
              .length,
            awaitingSupervisorItems: items.filter(
              (item) =>
                item.supervisorConfirmationStatus === "pending_confirmation",
            ).length,
            supervisorConfirmedItems: items.filter(
              (item) => item.supervisorConfirmationStatus === "confirmed",
            ).length,
            issueItems: items.filter(
              (item) => item.supervisorConfirmationStatus === "issue_reported",
            ).length,
          },
        };
      }),
    });
  } catch (error) {
    console.error("Get supplier final orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load supplier final orders",
      error: error.message,
    });
  }
};

const updateSupplierFinalOrderItemDelivery = async (req, res) => {
  let connection;

  try {
    if (!ensureSupplier(req, res)) {
      return;
    }

    const supplierId = Number(req.user.id);
    const orderItemId = Number(req.params.orderItemId);
    const { deliveryDate, deliveryNote, status } = req.body || {};

    const cleanStatus = String(status || "pending")
      .trim()
      .toLowerCase();
    const cleanDeliveryDate = cleanDate(deliveryDate);
    const cleanDeliveryNote = cleanText(deliveryNote);

    if (deliveryDate && !cleanDeliveryDate) {
      return res.status(400).json({
        success: false,
        message: "Delivery date must use YYYY-MM-DD format",
      });
    }

    if (
      !["pending", "confirmed", "delivering", "delivered", "cancelled"].includes(
        cleanStatus,
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier delivery status",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         item.id,
         item.order_id,
         item.report_item_id,
         item.item_name_snapshot,
         item.ordered_now_quantity,
         item.ordered_later_quantity,
         item.status AS current_delivery_status,
         item.supervisor_confirmation_status,
         order_table.project_request_id,
         order_table.company_id,
         order_table.supplier_id,
         order_table.order_total,
         order_table.supplier_paid_amount,
         report.client_id,
         report.supervisor_user_id,
         request.title AS project_title,
         DATE_FORMAT(order_table.preferred_delivery_date, '%Y-%m-%d')
           AS preferred_delivery_date
       FROM supplier_final_order_items item
       JOIN supplier_final_orders order_table
         ON order_table.id = item.order_id
       JOIN client_material_reports report
         ON report.id = order_table.client_material_report_id
       JOIN project_requests request
         ON request.id = order_table.project_request_id
       WHERE item.id = ?
         AND order_table.supplier_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderItemId, supplierId],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Final order item not found for this supplier",
      });
    }

    const orderItem = rows[0];
    const orderId = Number(orderItem.order_id);
    const currentSupervisorStatus = String(
      orderItem.supervisor_confirmation_status || "waiting_for_delivery",
    )
      .trim()
      .toLowerCase();

    const requiredAdvance = roundMoney(Number(orderItem.order_total || 0) * 0.5);
    const supplierPaidAmount = roundMoney(
      Number(orderItem.supplier_paid_amount || 0),
    );

    if (
      !["pending", "cancelled"].includes(cleanStatus) &&
      supplierPaidAmount + 0.01 < requiredAdvance
    ) {
      await connection.rollback();
      return res.status(402).json({
        success: false,
        message:
          "Delivery is locked until the construction company pays the 50% supplier advance",
        data: {
          orderId,
          requiredAdvance,
          supplierPaidAmount,
        },
      });
    }

    if (currentSupervisorStatus === "confirmed") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "The project supervisor has already verified this material delivery",
      });
    }

    const companyDeliveryDate = toDateOnlyString(
      orderItem.preferred_delivery_date,
    );

    if (
      !["pending", "cancelled"].includes(cleanStatus) &&
      !cleanDeliveryDate
    ) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Delivery date is required before saving this status",
      });
    }

    if (
      cleanDeliveryDate &&
      companyDeliveryDate &&
      cleanDeliveryDate < companyDeliveryDate
    ) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Delivery cannot be before the company date (${companyDeliveryDate})`,
      });
    }

    await connection.query(
      `UPDATE supplier_final_order_items
       SET delivery_date = ?,
           later_delivery_date = NULL,
           delivery_note = ?,
           status = ?,
           supplier_delivered_at =
             CASE
               WHEN ? = 'delivered'
                 THEN COALESCE(supplier_delivered_at, NOW())
               ELSE supplier_delivered_at
             END,
           supervisor_confirmation_status =
             CASE
               WHEN ? = 'delivered'
                 THEN 'pending_confirmation'
               ELSE 'waiting_for_delivery'
             END,
           supervisor_confirmed_quantity = NULL,
           supervisor_confirmation_note = NULL,
           supervisor_issue_note = NULL,
           supervisor_confirmed_by = NULL,
           supervisor_confirmed_at = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        cleanDeliveryDate,
        cleanDeliveryNote,
        cleanStatus,
        cleanStatus,
        cleanStatus,
        orderItemId,
      ],
    );

    const orderStatus = await recalculateFinalOrderStatus(connection, orderId);
    const wasAlreadyDelivered =
      String(orderItem.current_delivery_status || "").toLowerCase() ===
      "delivered";

    if (cleanStatus === "delivered" && !wasAlreadyDelivered) {
      const deliveredMessage = `${orderItem.project_title}: ${
        orderItem.item_name_snapshot
      } was marked Delivered to Site by the supplier. Supervisor verification is now required.`;

      const recipients = [
        Number(orderItem.company_id || 0),
        Number(orderItem.client_id || 0),
        Number(orderItem.supervisor_user_id || 0),
      ].filter(Boolean);

      for (const recipientUserId of new Set(recipients)) {
        await createSystemNotification(connection, {
          recipientUserId,
          projectRequestId: orderItem.project_request_id,
          orderId,
          orderItemId,
          notificationType: "supplier_delivered_to_site",
          title: "Materials Delivered to Site",
          message: deliveredMessage,
        });
      }
    }

    const [[savedItem]] = await connection.query(
      `SELECT
         item.id,
         item.status,
         DATE_FORMAT(item.delivery_date, '%Y-%m-%d') AS deliveryDate,
         item.delivery_note AS deliveryNote,
         item.supervisor_confirmation_status AS supervisorConfirmationStatus,
         item.updated_at AS updatedAt
       FROM supplier_final_order_items item
       WHERE item.id = ?`,
      [orderItemId],
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Supplier delivery status saved successfully",
      data: {
        orderItemId,
        orderId,
        itemStatus: String(savedItem.status || cleanStatus)
          .trim()
          .toLowerCase(),
        supervisorConfirmationStatus: String(
          savedItem.supervisorConfirmationStatus ||
            (cleanStatus === "delivered"
              ? "pending_confirmation"
              : "waiting_for_delivery"),
        )
          .trim()
          .toLowerCase(),
        deliveryDate: toDateOnlyString(savedItem.deliveryDate),
        laterDeliveryDate: "",
        deliveryNote: savedItem.deliveryNote || "",
        companyMinimumDeliveryDate: companyDeliveryDate,
        companyMinimumLaterDate: null,
        orderStatus,
        updatedAt: savedItem.updatedAt || null,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    console.error("Update supplier final order delivery error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update delivery details",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

const getDeliveryAudienceConfig = (req, res, audience) => {
  const configs = {
    company: {
      role: "construction_company",
      field: "order_table.company_id",
      message:
        "Only construction companies can access supplier delivery tracking",
    },
    supervisor: {
      role: "supervisor",
      field: "report.supervisor_user_id",
      message: "Only supervisors can access assigned supplier deliveries",
    },
    client: {
      role: "client",
      field: "report.client_id",
      message: "Only clients can access their supplier deliveries",
    },
  };

  const config = configs[audience];

  if (!config || !req.user || req.user.role !== config.role) {
    res.status(403).json({
      success: false,
      message: config?.message || "You cannot access this delivery tracker",
    });
    return null;
  }

  return {
    ...config,
    userId: Number(req.user.id),
  };
};

const getFinalOrdersForAudience = async (req, res, audience) => {
  try {
    const config = getDeliveryAudienceConfig(req, res, audience);

    if (!config) {
      return;
    }

    const [orderRows] = await db.query(
      `SELECT
         order_table.*,
         DATE_FORMAT(
           order_table.preferred_delivery_date,
           '%Y-%m-%d'
         ) AS preferredDeliveryDateText,
         request.title AS projectTitle,
         request.location AS projectLocation,
         company.company_name AS companyName,
         company.full_name AS companyOwnerName,
         company.email AS companyEmail,
         supplier.company_name AS supplierCompanyName,
         supplier.full_name AS supplierName,
         supplier.email AS supplierEmail,
         supplier.phone AS supplierPhone,
         client.full_name AS clientName,
         client.email AS clientEmail,
         report.title AS reportTitle,
         report.client_id AS clientId,
         report.supervisor_user_id AS supervisorUserId,
         supervisor.full_name AS supervisorName,
         supervisor.email AS supervisorEmail
       FROM supplier_final_orders order_table
       JOIN project_requests request
         ON request.id = order_table.project_request_id
       JOIN users company
         ON company.id = order_table.company_id
       JOIN users supplier
         ON supplier.id = order_table.supplier_id
       JOIN client_material_reports report
         ON report.id = order_table.client_material_report_id
       JOIN users client
         ON client.id = report.client_id
       LEFT JOIN users supervisor
         ON supervisor.id = report.supervisor_user_id
       WHERE ${config.field} = ?
       ORDER BY
         order_table.updated_at DESC,
         order_table.created_at DESC`,
      [config.userId],
    );

    const orders = orderRows.map((row) => ({
      ...normalizeSupplierFinalOrder(row),
      projectLocation: row.projectLocation || "",
      supplierId: Number(row.supplier_id || 0),
      supplierName:
        row.supplierCompanyName ||
        row.supplierName ||
        row.supplierEmail ||
        "Supplier",
      supplierCompanyName: row.supplierCompanyName || "",
      supplierEmail: row.supplierEmail || "",
      supplierPhone: row.supplierPhone || "",
      clientId: Number(row.clientId || 0),
      clientName: row.clientName || "Client",
      clientEmail: row.clientEmail || "",
      supervisorUserId: Number(row.supervisorUserId || 0),
      supervisorName: row.supervisorName || "Project Supervisor",
      supervisorEmail: row.supervisorEmail || "",
      createdAt: row.created_at || null,
      updatedAt: row.updated_at || null,
    }));

    const orderIds = orders.map((order) => Number(order.id));
    const { itemsByOrder, batchesByOrder } = await loadFinalOrderChildren(
      db,
      orderIds,
    );
    const paymentsByOrder = await loadSupplierOrderPayments(db, orderIds);

    return res.json({
      success: true,
      data: orders.map((order) => {
        const items = itemsByOrder[String(order.id)] || [];
        const batches = batchesByOrder[String(order.id)] || [];
        const payments = paymentsByOrder[String(order.id)] || [];

        return {
          ...order,
          items,
          batches,
          payments,
          advancePaid: payments.some(
            (payment) =>
              payment.paymentType === "advance" &&
              payment.status === "completed",
          ),
          deliverySummary: {
            totalItems: items.length,
            pendingItems: items.filter((item) => item.status === "pending")
              .length,
            confirmedItems: items.filter((item) => item.status === "confirmed")
              .length,
            deliveringItems: items.filter(
              (item) => item.status === "delivering",
            ).length,
            deliveredItems: items.filter((item) => item.status === "delivered")
              .length,
            awaitingSupervisorItems: items.filter(
              (item) =>
                item.supervisorConfirmationStatus === "pending_confirmation",
            ).length,
            supervisorConfirmedItems: items.filter(
              (item) => item.supervisorConfirmationStatus === "confirmed",
            ).length,
            issueItems: items.filter(
              (item) => item.supervisorConfirmationStatus === "issue_reported",
            ).length,
          },
        };
      }),
    });
  } catch (error) {
    console.error(`Get ${audience} supplier deliveries error:`, error);

    return res.status(500).json({
      success: false,
      message: "Failed to load supplier delivery tracking",
      error: error.message,
    });
  }
};

const getCompanyFinalOrders = async (req, res) =>
  getFinalOrdersForAudience(req, res, "company");

const getSupervisorFinalOrders = async (req, res) =>
  getFinalOrdersForAudience(req, res, "supervisor");

const getClientFinalOrders = async (req, res) =>
  getFinalOrdersForAudience(req, res, "client");

const confirmSupervisorFinalOrderItem = async (req, res) => {
  let connection;

  try {
    if (!ensureSupervisor(req, res)) return;

    const supervisorUserId = Number(req.user.id);
    const { orderItemId } = req.params;
    const { action, receivedQuantity, note, issueNote } = req.body || {};
    const cleanAction = String(action || "")
      .trim()
      .toLowerCase();

    if (!["confirmed", "issue_reported"].includes(cleanAction)) {
      return res.status(400).json({
        success: false,
        message: "Supervisor action must be confirmed or issue_reported",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         item.id,
         item.order_id,
         item.item_name_snapshot,
         item.ordered_now_quantity,
         item.ordered_later_quantity,
         item.unit,
         item.status,
         item.supervisor_confirmation_status,
         order_table.company_id,
         order_table.supplier_id,
         order_table.project_request_id,
         report.client_id,
         report.supervisor_user_id,
         request.title AS project_title
       FROM supplier_final_order_items item
       JOIN supplier_final_orders order_table
         ON order_table.id = item.order_id
       JOIN client_material_reports report
         ON report.id = order_table.client_material_report_id
       JOIN project_requests request
         ON request.id = order_table.project_request_id
       WHERE item.id = ?
         AND report.supervisor_user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderItemId, supervisorUserId],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message:
          "Delivered material item was not found for a project assigned to this supervisor",
      });
    }

    const item = rows[0];
    const supplierStatus = String(item.status || "")
      .trim()
      .toLowerCase();

    if (supplierStatus !== "delivered") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "The supplier must mark this material as delivered before the supervisor can review it",
      });
    }

    const orderedQuantity =
      Number(item.ordered_now_quantity || 0) +
      Number(item.ordered_later_quantity || 0);
    const cleanReceivedQuantity = Number(receivedQuantity);

    if (
      !Number.isFinite(cleanReceivedQuantity) ||
      cleanReceivedQuantity < 0 ||
      cleanReceivedQuantity > orderedQuantity
    ) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          `Received quantity must be between 0 and ${orderedQuantity} ${item.unit || ""}`.trim(),
      });
    }

    if (
      cleanAction === "confirmed" &&
      Math.abs(cleanReceivedQuantity - orderedQuantity) > 0.0001
    ) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "Use Report Issue when the received quantity is lower than the ordered quantity",
      });
    }

    const cleanNote = String(note || "").trim();
    const cleanIssueNote = String(issueNote || note || "").trim();

    if (cleanAction === "issue_reported" && !cleanIssueNote) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message:
          "An issue description is required when reporting a delivery problem",
      });
    }

    await connection.query(
      `UPDATE supplier_final_order_items
       SET supervisor_confirmation_status = ?,
           supervisor_confirmed_quantity = ?,
           supervisor_confirmation_note = ?,
           supervisor_issue_note = ?,
           supervisor_confirmed_by = ?,
           supervisor_confirmed_at = NOW(),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        cleanAction,
        cleanReceivedQuantity,
        cleanAction === "confirmed" ? cleanNote || null : null,
        cleanAction === "issue_reported" ? cleanIssueNote : null,
        supervisorUserId,
        orderItemId,
      ],
    );

    const orderStatus = await recalculateFinalOrderStatus(
      connection,
      Number(item.order_id),
    );

    const verificationMessage =
      cleanAction === "confirmed"
        ? `${item.project_title}: ${item.item_name_snapshot} was received and verified by the project supervisor.`
        : `${item.project_title}: a delivery issue was reported for ${item.item_name_snapshot}. ${cleanIssueNote}`;

    const verificationRecipients = [
      Number(item.company_id || 0),
      Number(item.client_id || 0),
      Number(item.supplier_id || 0),
    ].filter(Boolean);

    for (const recipientUserId of new Set(verificationRecipients)) {
      await createSystemNotification(connection, {
        recipientUserId,
        projectRequestId: item.project_request_id,
        orderId: item.order_id,
        orderItemId,
        notificationType:
          cleanAction === "confirmed"
            ? "delivery_verified"
            : "delivery_issue_reported",
        title:
          cleanAction === "confirmed"
            ? "Delivery Verified by Supervisor"
            : "Delivery Issue Reported",
        message: verificationMessage,
      });
    }

    if (cleanAction === "confirmed" && orderStatus === "completed") {
      const [[orderPaymentRow]] = await connection.query(
        `SELECT supplier_pending_amount
         FROM supplier_final_orders
         WHERE id = ?
         LIMIT 1`,
        [item.order_id],
      );

      if (Number(orderPaymentRow?.supplier_pending_amount || 0) > 0.01) {
        await createSystemNotification(connection, {
          recipientUserId: item.company_id,
          projectRequestId: item.project_request_id,
          orderId: item.order_id,
          notificationType: "supplier_final_payment_due",
          title: "Supplier Final Payment Due",
          message: `${item.project_title}: all materials in supplier order #${item.order_id} are verified. The remaining supplier balance can now be paid.`,
        });
      }
    }

    await connection.commit();

    return res.json({
      success: true,
      message:
        cleanAction === "confirmed"
          ? "Material delivery confirmed by supervisor"
          : "Material delivery issue reported by supervisor",
      data: {
        orderItemId: Number(orderItemId),
        orderId: Number(item.order_id),
        itemName: item.item_name_snapshot,
        supplierStatus,
        supervisorConfirmationStatus: cleanAction,
        supervisorConfirmedQuantity: cleanReceivedQuantity,
        supervisorConfirmationNote:
          cleanAction === "confirmed" ? cleanNote : "",
        supervisorIssueNote:
          cleanAction === "issue_reported" ? cleanIssueNote : "",
        supervisorConfirmedAt: new Date().toISOString(),
        orderStatus,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Supervisor material confirmation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save supervisor material confirmation",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};



const loadMaterialShortageRows = async (whereSql, params = []) => {
  const [rows] = await db.query(
    `SELECT
       mr.id,
       mr.project_id AS projectId,
       p.request_id AS projectRequestId,
       p.title AS projectTitle,
       p.location AS projectLocation,
       p.client_id AS clientId,
       client.full_name AS clientName,
       mr.supervisor_user_id AS supervisorUserId,
       supervisor.full_name AS supervisorName,
       mr.company_id AS companyId,
       company.company_name AS companyName,
       company.full_name AS companyOwnerName,
       mr.hardware_item_id AS hardwareItemId,
       mr.supplier_id AS supplierId,
       COALESCE(supplier.company_name, supplier.full_name, supplier.email) AS supplierName,
       supplier.email AS supplierEmail,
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
       shortage_payment.id AS shortagePaymentId,
       COALESCE(shortage_payment.quote_status, 'not_requested') AS shortageQuoteStatus,
       shortage_payment.quoted_at AS shortageQuotedAt,
       COALESCE(shortage_payment.unit_price, 0) AS shortageUnitPrice,
       COALESCE(shortage_payment.total_amount, 0) AS shortageTotalAmount,
       COALESCE(shortage_payment.status, 'not_requested') AS paymentStatus,
       shortage_payment.transaction_ref AS shortageTransactionRef,
       shortage_payment.paid_at AS shortagePaidAt,
       COALESCE(shortage_payment.supplier_paid_amount, 0) AS shortageSupplierPaidAmount,
       COALESCE(shortage_payment.supplier_payment_status, 'not_paid') AS shortageSupplierPaymentStatus,
       shortage_payment.supplier_advance_paid_at AS shortageSupplierAdvancePaidAt,
       shortage_payment.supplier_balance_paid_at AS shortageSupplierBalancePaidAt,
       shortage_payment.supplier_advance_transaction_ref AS shortageSupplierAdvanceTransactionRef,
       shortage_payment.supplier_balance_transaction_ref AS shortageSupplierBalanceTransactionRef,
       mr.created_at AS createdAt,
       mr.updated_at AS updatedAt
     FROM material_requests mr
     JOIN projects p ON p.id = mr.project_id
     JOIN users client ON client.id = p.client_id
     JOIN users company ON company.id = mr.company_id
     LEFT JOIN users supervisor ON supervisor.id = mr.supervisor_user_id
     LEFT JOIN users supplier ON supplier.id = mr.supplier_id
     LEFT JOIN material_shortage_payments shortage_payment
       ON shortage_payment.material_request_id = mr.id
     WHERE ${whereSql}
     ORDER BY mr.updated_at DESC, mr.created_at DESC`,
    params,
  );

  return rows;
};

const getCompanyMaterialShortages = async (req, res) => {
  try {
    if (!ensureConstructionCompany(req, res)) return;

    const rows = await loadMaterialShortageRows("mr.company_id = ?", [
      req.user.id,
    ]);

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Get company material shortages error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load project material shortage requests",
      error: error.message,
    });
  }
};

const rejectMaterialShortage = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) return;

    const requestId = Number(req.params.requestId);
    const companyNote = String(req.body?.companyNote || "").trim();

    if (!requestId) {
      return res.status(400).json({
        success: false,
        message: "Material shortage request is required",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT mr.*, p.request_id AS project_request_id, p.title AS project_title
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       WHERE mr.id = ? AND mr.company_id = ?
       LIMIT 1 FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Material shortage request not found",
      });
    }

    const shortage = rows[0];
    const status = String(shortage.status || "pending").toLowerCase();

    if (
      !["pending", "approved", "sent_to_supplier"].includes(status)
    ) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "This shortage request can only be rejected before the supplier submits a price",
      });
    }

    const [[paymentRow]] = await connection.query(
      `SELECT quote_status, status
       FROM material_shortage_payments
       WHERE material_request_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId],
    );

    if (
      String(paymentRow?.quote_status || "").toLowerCase() === "submitted" ||
      String(paymentRow?.status || "").toLowerCase() === "completed"
    ) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "This shortage request can no longer be rejected because pricing/payment has already started",
      });
    }

    await connection.query(
      `UPDATE material_requests
       SET status = 'rejected',
           company_note = ?,
           supplier_status = 'not_sent',
           updated_at = NOW()
       WHERE id = ?`,
      [companyNote || shortage.company_note || null, requestId],
    );

    await connection.query(
      `UPDATE material_shortage_payments
       SET quote_status = 'cancelled',
           status = 'failed',
           updated_at = CURRENT_TIMESTAMP
       WHERE material_request_id = ?`,
      [requestId],
    );

    await createSystemNotification(connection, {
      recipientUserId: shortage.supervisor_user_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_rejected",
      title: "Material Shortage Request Rejected",
      message: `${shortage.project_title}: the company rejected the ${shortage.material_name} shortage request.${companyNote ? ` Note: ${companyNote}` : ""}`,
    });

    if (shortage.supplier_id) {
      await createSystemNotification(connection, {
        recipientUserId: shortage.supplier_id,
        projectRequestId: shortage.project_request_id || null,
        notificationType: "material_shortage_cancelled",
        title: "Material Shortage Request Cancelled",
        message: `${shortage.project_title}: the ${shortage.material_name} shortage request was cancelled by the construction company.`,
      });
    }

    await connection.commit();

    return res.json({
      success: true,
      message: "Material shortage request rejected",
      data: { id: requestId, status: "rejected" },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Reject material shortage error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reject the material shortage request",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const sendMaterialShortageToSupplier = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) return;

    const requestId = Number(req.params.requestId);
    const supplierId = Number(req.body?.supplierId);
    const companyNote = String(req.body?.companyNote || "").trim();

    if (!requestId || !supplierId) {
      return res.status(400).json({
        success: false,
        message: "Material shortage request and supplier are required",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [requests] = await connection.query(
      `SELECT
         mr.*,
         p.request_id AS project_request_id,
         p.client_id,
         p.title AS project_title
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       WHERE mr.id = ?
         AND mr.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (requests.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Material shortage request not found",
      });
    }

    const shortage = requests[0];
    const shortageStatus = String(shortage.status || "pending").toLowerCase();

    if (["verified", "rejected"].includes(shortageStatus)) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "This material shortage request is already closed",
      });
    }

    if (!["pending", "approved", "sent_to_supplier"].includes(shortageStatus)) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "The supplier can only be selected before the supplier submits the shortage price",
      });
    }

    const [suppliers] = await connection.query(
      `SELECT id, company_name, full_name, email
       FROM users
       WHERE id = ?
         AND role = 'supplier'
         AND status = 'active'
       LIMIT 1`,
      [supplierId],
    );

    if (suppliers.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Active supplier not found",
      });
    }

    const [[existingPayment]] = await connection.query(
      `SELECT id, quote_status, status
       FROM material_shortage_payments
       WHERE material_request_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId],
    );

    if (
      String(existingPayment?.quote_status || "").toLowerCase() === "submitted" ||
      String(existingPayment?.status || "").toLowerCase() === "completed"
    ) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "This shortage request already has a supplier price or completed client payment",
      });
    }

    const requestedQuantity = toNumber(shortage.requested_quantity);

    await connection.query(
      `INSERT INTO material_shortage_payments (
         material_request_id,
         project_id,
         project_request_id,
         client_id,
         company_id,
         supplier_id,
         quantity,
         unit,
         unit_price,
         total_amount,
         quote_status,
         status,
         supplier_paid_amount,
         supplier_payment_status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'pending', 'pending', 0, 'not_paid')
       ON DUPLICATE KEY UPDATE
         project_id = VALUES(project_id),
         project_request_id = VALUES(project_request_id),
         client_id = VALUES(client_id),
         company_id = VALUES(company_id),
         supplier_id = VALUES(supplier_id),
         quantity = VALUES(quantity),
         unit = VALUES(unit),
         unit_price = 0,
         total_amount = 0,
         quote_status = 'pending',
         quoted_at = NULL,
         status = 'pending',
         card_holder = NULL,
         card_last4 = NULL,
         card_expiry = NULL,
         transaction_ref = NULL,
         paid_at = NULL,
         supplier_paid_amount = 0,
         supplier_payment_status = 'not_paid',
         supplier_advance_paid_at = NULL,
         supplier_balance_paid_at = NULL,
         supplier_advance_transaction_ref = NULL,
         supplier_balance_transaction_ref = NULL,
         updated_at = CURRENT_TIMESTAMP`,
      [
        requestId,
        shortage.project_id,
        shortage.project_request_id || null,
        shortage.client_id,
        shortage.company_id,
        supplierId,
        requestedQuantity,
        shortage.unit || null,
      ],
    );

    await connection.query(
      `UPDATE material_requests
       SET supplier_id = ?,
           company_note = ?,
           status = 'sent_to_supplier',
           supplier_status = 'pending',
           supervisor_confirmation_status = 'waiting_for_supplier',
           supplier_sent_at = NOW(),
           supplier_delivered_at = NULL,
           supervisor_confirmed_quantity = NULL,
           supervisor_confirmation_note = NULL,
           supervisor_issue_note = NULL,
           supervisor_confirmed_by = NULL,
           supervisor_confirmed_at = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [supplierId, companyNote || shortage.company_note || null, requestId],
    );

    await createSystemNotification(connection, {
      recipientUserId: supplierId,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_quote_request",
      title: "Material Shortage Price Request",
      message: `${shortage.project_title}: ${shortage.material_name} ${shortage.quantity} is required during construction. Enter your unit price for this shortage quantity.`,
    });

    await createSystemNotification(connection, {
      recipientUserId: shortage.supervisor_user_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_sent_to_supplier",
      title: "Shortage Request Sent to Supplier",
      message: `${shortage.project_title}: your ${shortage.material_name} shortage request was reviewed by the company and sent to a supplier for pricing.`,
    });

    await connection.commit();

    return res.json({
      success: true,
      message: "Material shortage request sent to supplier for pricing",
      data: {
        id: requestId,
        supplierId,
        status: "sent_to_supplier",
        supplierStatus: "pending",
        quoteStatus: "pending",
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Send material shortage to supplier error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send material shortage request to supplier",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const submitSupplierMaterialShortageQuote = async (req, res) => {
  let connection;

  try {
    if (!ensureSupplier(req, res)) return;

    const requestId = Number(req.params.requestId);
    const unitPrice = roundMoney(req.body?.unitPrice);
    const supplierNote = String(req.body?.supplierNote || "").trim();

    if (!requestId || unitPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid unit price for the shortage material",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         mr.*,
         p.request_id AS project_request_id,
         p.client_id,
         p.title AS project_title
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       WHERE mr.id = ?
         AND mr.supplier_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Material shortage price request not found for this supplier",
      });
    }

    const shortage = rows[0];

    if (String(shortage.status || "").toLowerCase() !== "sent_to_supplier") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "This shortage request is not awaiting a supplier price",
      });
    }

    const requestedQuantity = toNumber(shortage.requested_quantity);
    const totalAmount = roundMoney(requestedQuantity * unitPrice);

    if (requestedQuantity <= 0 || totalAmount <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Shortage quantity and quotation amount must be greater than zero",
      });
    }

    const [result] = await connection.query(
      `UPDATE material_shortage_payments
       SET supplier_id = ?,
           quantity = ?,
           unit = ?,
           unit_price = ?,
           total_amount = ?,
           quote_status = 'submitted',
           quoted_at = NOW(),
           status = 'pending',
           supplier_paid_amount = 0,
           supplier_payment_status = 'not_paid',
           updated_at = CURRENT_TIMESTAMP
       WHERE material_request_id = ?`,
      [
        req.user.id,
        requestedQuantity,
        shortage.unit || null,
        unitPrice,
        totalAmount,
        requestId,
      ],
    );

    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "The shortage pricing record is missing. Ask the construction company to send the request again.",
      });
    }

    await connection.query(
      `UPDATE material_requests
       SET status = 'payment_requested',
           supplier_note = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [supplierNote || null, requestId],
    );

    const supplierNameRows = await connection.query(
      `SELECT COALESCE(company_name, full_name, email) AS supplierName
       FROM users WHERE id = ? LIMIT 1`,
      [req.user.id],
    );
    const supplierName = supplierNameRows?.[0]?.[0]?.supplierName || "Supplier";

    await createSystemNotification(connection, {
      recipientUserId: shortage.client_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_payment_requested",
      title: "Additional Material Payment Required",
      message: `${shortage.project_title}: ${supplierName} quoted LKR ${unitPrice.toLocaleString()} per ${shortage.unit || "unit"} for ${requestedQuantity} ${shortage.unit || ""} of ${shortage.material_name}. Amount due: LKR ${totalAmount.toLocaleString()}.`,
    });

    await createSystemNotification(connection, {
      recipientUserId: shortage.company_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_quote_received",
      title: "Supplier Price Received",
      message: `${shortage.project_title}: ${supplierName} quoted LKR ${unitPrice.toLocaleString()} per ${shortage.unit || "unit"} for the ${shortage.material_name} shortage. Client payment request is now available.`,
    });

    await createSystemNotification(connection, {
      recipientUserId: shortage.supervisor_user_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_quote_received",
      title: "Shortage Price Received",
      message: `${shortage.project_title}: the supplier submitted a price for your ${shortage.material_name} shortage request. The client is now awaiting payment.`,
    });

    await connection.commit();

    return res.json({
      success: true,
      message: "Shortage price submitted and sent to the client for payment",
      data: {
        id: requestId,
        status: "payment_requested",
        quoteStatus: "submitted",
        unitPrice,
        totalAmount,
        paymentStatus: "pending",
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Submit shortage quote error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit the shortage material price",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const payMaterialShortage = async (req, res) => {
  let connection;

  try {
    if (!ensureClient(req, res)) return;

    const requestId = Number(req.params.requestId);
    const { cardHolder, cardNumber, expiryDate, cvv } = req.body || {};

    const cardError = validateSupplierPaymentCard({
      cardHolder,
      cardNumber,
      expiryDate,
      cvv,
    });

    if (cardError) {
      return res.status(400).json({ success: false, message: cardError });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         mr.*,
         p.request_id AS project_request_id,
         p.client_id,
         p.title AS project_title,
         payment.id AS payment_id,
         payment.total_amount,
         payment.unit_price,
         payment.quote_status,
         payment.status AS payment_status
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       JOIN material_shortage_payments payment
         ON payment.material_request_id = mr.id
       WHERE mr.id = ?
         AND p.client_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Additional material payment request not found",
      });
    }

    const shortage = rows[0];

    if (String(shortage.quote_status || "").toLowerCase() !== "submitted") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "The supplier must submit the shortage price before payment",
      });
    }

    if (String(shortage.payment_status || "").toLowerCase() === "completed") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "This additional material request is already paid",
      });
    }

    if (String(shortage.status || "").toLowerCase() !== "payment_requested") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "This additional material request is not awaiting payment",
      });
    }

    const cardDigits = getCardDigits(cardNumber);
    const totalAmount = roundMoney(shortage.total_amount);
    const transactionRef = `SVMS-SHORT-${Date.now()}-${Math.floor(
      1000 + Math.random() * 9000,
    )}`;

    await connection.query(
      `UPDATE material_shortage_payments
       SET status = 'completed',
           card_holder = ?,
           card_last4 = ?,
           card_expiry = ?,
           transaction_ref = ?,
           paid_at = NOW(),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        String(cardHolder || "").trim(),
        cardDigits.slice(-4),
        String(expiryDate || "").trim(),
        transactionRef,
        shortage.payment_id,
      ],
    );

    await connection.query(
      `UPDATE material_requests
       SET status = 'paid', updated_at = NOW()
       WHERE id = ?`,
      [requestId],
    );

    const paymentMessage = `${shortage.project_title}: client paid LKR ${totalAmount.toLocaleString()} for the additional ${shortage.material_name} shortage request. The company can now pay the supplier 50% advance.`;

    await createSystemNotification(connection, {
      recipientUserId: shortage.company_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_paid",
      title: "Additional Material Payment Received",
      message: paymentMessage,
    });

    await createSystemNotification(connection, {
      recipientUserId: shortage.supplier_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_client_paid",
      title: "Client Payment Completed",
      message: `${shortage.project_title}: the client completed payment for the ${shortage.material_name} shortage. Delivery unlocks after the construction company pays the supplier advance.`,
    });

    await createSystemNotification(connection, {
      recipientUserId: shortage.supervisor_user_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_paid",
      title: "Shortage Material Payment Completed",
      message: paymentMessage,
    });

    await connection.commit();

    return res.json({
      success: true,
      message: "Additional material payment completed successfully",
      data: {
        id: requestId,
        status: "paid",
        paymentStatus: "completed",
        amount: totalAmount,
        transactionRef,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Pay material shortage error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process the additional material payment",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const payMaterialShortageSupplierAdvance = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) return;

    const requestId = Number(req.params.requestId);

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         mr.*,
         p.request_id AS project_request_id,
         p.title AS project_title,
         payment.id AS payment_id,
         payment.total_amount,
         payment.status AS payment_status,
         payment.quote_status,
         payment.supplier_paid_amount,
         payment.supplier_payment_status
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       JOIN material_shortage_payments payment
         ON payment.material_request_id = mr.id
       WHERE mr.id = ?
         AND mr.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Material shortage payment record not found",
      });
    }

    const shortage = rows[0];

    if (
      String(shortage.payment_status || "").toLowerCase() !== "completed" ||
      String(shortage.quote_status || "").toLowerCase() !== "submitted"
    ) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "Client payment and supplier price must be completed before paying the supplier advance",
      });
    }

    if (!shortage.supplier_id) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "No supplier is assigned to this shortage request",
      });
    }

    const totalAmount = roundMoney(shortage.total_amount);
    const requiredAdvance = roundMoney(totalAmount * 0.5);
    const alreadyPaid = roundMoney(shortage.supplier_paid_amount);

    if (alreadyPaid + 0.01 >= requiredAdvance) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "The supplier advance has already been paid",
      });
    }

    const transactionRef = `SVMS-SHORT-ADV-${Date.now()}-${Math.floor(
      1000 + Math.random() * 9000,
    )}`;

    await connection.query(
      `UPDATE material_shortage_payments
       SET supplier_paid_amount = ?,
           supplier_payment_status = 'advance_paid',
           supplier_advance_paid_at = NOW(),
           supplier_advance_transaction_ref = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [requiredAdvance, transactionRef, shortage.payment_id],
    );

    await createSystemNotification(connection, {
      recipientUserId: shortage.supplier_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_supplier_advance_paid",
      title: "50% Shortage Order Advance Received",
      message: `${shortage.project_title}: the construction company paid LKR ${requiredAdvance.toLocaleString()} as the 50% advance for the ${shortage.material_name} shortage. Delivery is now unlocked.`,
    });

    await createSystemNotification(connection, {
      recipientUserId: shortage.supervisor_user_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_supplier_advance_paid",
      title: "Shortage Material Delivery Unlocked",
      message: `${shortage.project_title}: the supplier advance was paid for ${shortage.material_name}. The supplier can now prepare and deliver the shortage material.`,
    });

    await connection.commit();

    return res.json({
      success: true,
      message: "Supplier 50% advance paid successfully",
      data: {
        id: requestId,
        amount: requiredAdvance,
        supplierPaidAmount: requiredAdvance,
        supplierPaymentStatus: "advance_paid",
        transactionRef,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Pay shortage supplier advance error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to pay the shortage supplier advance",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const payMaterialShortageSupplierBalance = async (req, res) => {
  let connection;

  try {
    if (!ensureConstructionCompany(req, res)) return;

    const requestId = Number(req.params.requestId);

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         mr.*,
         p.request_id AS project_request_id,
         p.title AS project_title,
         payment.id AS payment_id,
         payment.total_amount,
         payment.status AS payment_status,
         payment.supplier_paid_amount,
         payment.supplier_payment_status
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       JOIN material_shortage_payments payment
         ON payment.material_request_id = mr.id
       WHERE mr.id = ?
         AND mr.company_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Material shortage payment record not found",
      });
    }

    const shortage = rows[0];

    if (String(shortage.status || "").toLowerCase() !== "verified") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "Supervisor verification is required before paying the supplier balance",
      });
    }

    if (String(shortage.payment_status || "").toLowerCase() !== "completed") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "Client payment is not completed",
      });
    }

    const totalAmount = roundMoney(shortage.total_amount);
    const alreadyPaid = roundMoney(shortage.supplier_paid_amount);
    const balance = roundMoney(Math.max(0, totalAmount - alreadyPaid));

    if (balance <= 0.01) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "The supplier has already been fully paid",
      });
    }

    const transactionRef = `SVMS-SHORT-BAL-${Date.now()}-${Math.floor(
      1000 + Math.random() * 9000,
    )}`;

    await connection.query(
      `UPDATE material_shortage_payments
       SET supplier_paid_amount = total_amount,
           supplier_payment_status = 'settled',
           supplier_balance_paid_at = NOW(),
           supplier_balance_transaction_ref = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [transactionRef, shortage.payment_id],
    );

    await createSystemNotification(connection, {
      recipientUserId: shortage.supplier_id,
      projectRequestId: shortage.project_request_id || null,
      notificationType: "material_shortage_supplier_settled",
      title: "Shortage Order Final Payment Received",
      message: `${shortage.project_title}: the remaining LKR ${balance.toLocaleString()} balance for the ${shortage.material_name} shortage order has been paid.`,
    });

    await connection.commit();

    return res.json({
      success: true,
      message: "Supplier shortage-order balance paid successfully",
      data: {
        id: requestId,
        amount: balance,
        supplierPaidAmount: totalAmount,
        supplierPaymentStatus: "settled",
        transactionRef,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Pay shortage supplier balance error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to pay the shortage supplier balance",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const getSupplierMaterialShortages = async (req, res) => {
  try {
    if (!ensureSupplier(req, res)) return;

    const rows = await loadMaterialShortageRows(
      "mr.supplier_id = ? AND mr.status NOT IN ('pending', 'rejected')",
      [req.user.id],
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Get supplier material shortages error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load project material shortage orders",
      error: error.message,
    });
  }
};

const getSupervisorMaterialShortages = async (req, res) => {
  try {
    if (!ensureSupervisor(req, res)) return;

    const rows = await loadMaterialShortageRows(
      "mr.supervisor_user_id = ? AND mr.status NOT IN ('pending', 'rejected')",
      [req.user.id],
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Get supervisor material shortages error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load supplier shortage deliveries",
      error: error.message,
    });
  }
};

const getClientMaterialShortages = async (req, res) => {
  try {
    if (!ensureClient(req, res)) return;

    const rows = await loadMaterialShortageRows(
      "p.client_id = ? AND mr.status NOT IN ('pending', 'rejected')",
      [req.user.id],
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Get client material shortages error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load project material shortage deliveries",
      error: error.message,
    });
  }
};

const updateSupplierMaterialShortageDelivery = async (req, res) => {
  let connection;

  try {
    if (!ensureSupplier(req, res)) return;

    const requestId = Number(req.params.requestId);
    const supplierStatus = String(req.body?.status || "")
      .trim()
      .toLowerCase();
    const supplierNote = String(req.body?.supplierNote || req.body?.note || "")
      .trim();

    if (!["delivering", "delivered"].includes(supplierStatus)) {
      return res.status(400).json({
        success: false,
        message: "Supplier status must be delivering or delivered",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         mr.*,
         p.request_id AS project_request_id,
         p.client_id,
         p.title AS project_title,
         payment.status AS client_payment_status,
         payment.supplier_payment_status,
         payment.supplier_paid_amount,
         payment.total_amount
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       JOIN material_shortage_payments payment
         ON payment.material_request_id = mr.id
       WHERE mr.id = ?
         AND mr.supplier_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Project material shortage order not found",
      });
    }

    const shortage = rows[0];

    if (
      !["paid", "delivering", "pending_confirmation", "issue_reported"].includes(
        String(shortage.status || "").toLowerCase(),
      )
    ) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "This material shortage order is not open for supplier delivery",
      });
    }

    if (
      String(shortage.client_payment_status || "").toLowerCase() !== "completed" ||
      !["advance_paid", "settled"].includes(
        String(shortage.supplier_payment_status || "").toLowerCase(),
      )
    ) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message:
          "Delivery is locked until the client payment and the construction company 50% supplier advance are completed",
      });
    }

    const overallStatus =
      supplierStatus === "delivered" ? "pending_confirmation" : "delivering";
    const supervisorStatus =
      supplierStatus === "delivered"
        ? "pending_confirmation"
        : "waiting_for_supplier";

    await connection.query(
      `UPDATE material_requests
       SET supplier_status = ?,
           supplier_note = ?,
           status = ?,
           supervisor_confirmation_status = ?,
           supplier_delivered_at = CASE WHEN ? = 'delivered' THEN NOW() ELSE supplier_delivered_at END,
           supervisor_confirmed_quantity = NULL,
           supervisor_confirmation_note = NULL,
           supervisor_issue_note = NULL,
           supervisor_confirmed_by = NULL,
           supervisor_confirmed_at = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [
        supplierStatus,
        supplierNote || null,
        overallStatus,
        supervisorStatus,
        supplierStatus,
        requestId,
      ],
    );

    if (supplierStatus === "delivered") {
      const notificationMessage = `${shortage.project_title}: ${shortage.material_name} ${shortage.quantity} was marked delivered to site by the supplier. Supervisor verification is required.`;

      await createSystemNotification(connection, {
        recipientUserId: shortage.supervisor_user_id,
        projectRequestId: shortage.project_request_id || null,
        notificationType: "material_shortage_delivered",
        title: "Shortage Material Delivered to Site",
        message: notificationMessage,
      });

      await createSystemNotification(connection, {
        recipientUserId: shortage.company_id,
        projectRequestId: shortage.project_request_id || null,
        notificationType: "material_shortage_delivered",
        title: "Shortage Material Delivered to Site",
        message: notificationMessage,
      });

      await createSystemNotification(connection, {
        recipientUserId: shortage.client_id,
        projectRequestId: shortage.project_request_id || null,
        notificationType: "material_shortage_delivered",
        title: "Project Material Delivery Update",
        message: notificationMessage,
      });
    }

    await connection.commit();

    return res.json({
      success: true,
      message:
        supplierStatus === "delivered"
          ? "Material marked delivered to site. Waiting for supervisor verification."
          : "Material delivery is now in progress.",
      data: {
        id: requestId,
        supplierStatus,
        status: overallStatus,
        supervisorConfirmationStatus: supervisorStatus,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Update supplier shortage delivery error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update shortage material delivery",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

const confirmSupervisorMaterialShortage = async (req, res) => {
  let connection;

  try {
    if (!ensureSupervisor(req, res)) return;

    const requestId = Number(req.params.requestId);
    const action = String(req.body?.action || "")
      .trim()
      .toLowerCase();
    const receivedQuantity = Number(req.body?.receivedQuantity);
    const note = String(req.body?.note || req.body?.issueNote || "").trim();

    if (!["confirmed", "issue_reported"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Supervisor action must be confirmed or issue_reported",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
         mr.*,
         p.request_id AS project_request_id,
         p.client_id,
         p.title AS project_title
       FROM material_requests mr
       JOIN projects p ON p.id = mr.project_id
       WHERE mr.id = ?
         AND mr.supervisor_user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [requestId, req.user.id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Material shortage delivery not found for this supervisor",
      });
    }

    const shortage = rows[0];

    if (String(shortage.supplier_status || "") !== "delivered") {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: "Supplier must mark the shortage material as delivered first",
      });
    }

    const expected = Number(shortage.requested_quantity || 0);
    const confirmedQty = Number.isFinite(receivedQuantity)
      ? receivedQuantity
      : expected;

    if (confirmedQty < 0 || (expected > 0 && confirmedQty > expected)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Received quantity is invalid",
      });
    }

    if (action === "confirmed" && expected > 0 && confirmedQty + 0.0001 < expected) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Received quantity is lower than requested. Report an issue instead.",
      });
    }

    if (action === "issue_reported" && !note) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Enter an issue note before reporting a shortage delivery issue",
      });
    }

    const overallStatus = action === "confirmed" ? "verified" : "issue_reported";

    await connection.query(
      `UPDATE material_requests
       SET status = ?,
           supervisor_confirmation_status = ?,
           supervisor_confirmed_quantity = ?,
           supervisor_confirmation_note = ?,
           supervisor_issue_note = ?,
           supervisor_confirmed_by = ?,
           supervisor_confirmed_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [
        overallStatus,
        action,
        confirmedQty,
        action === "confirmed" ? note || "Received and verified" : null,
        action === "issue_reported" ? note : null,
        req.user.id,
        requestId,
      ],
    );

    const successMessage =
      action === "confirmed"
        ? `${shortage.project_title}: ${shortage.material_name} shortage delivery was received and verified by the supervisor.`
        : `${shortage.project_title}: supervisor reported an issue with the ${shortage.material_name} shortage delivery. ${note}`;

    for (const recipientUserId of [
      shortage.company_id,
      shortage.supplier_id,
      shortage.client_id,
    ]) {
      if (!recipientUserId) continue;
      await createSystemNotification(connection, {
        recipientUserId,
        projectRequestId: shortage.project_request_id || null,
        notificationType:
          action === "confirmed"
            ? "material_shortage_verified"
            : "material_shortage_issue",
        title:
          action === "confirmed"
            ? "Shortage Material Delivery Verified"
            : "Shortage Material Delivery Issue",
        message: successMessage,
      });
    }

    if (action === "confirmed") {
      const [[paymentRow]] = await connection.query(
        `SELECT total_amount, supplier_paid_amount, supplier_payment_status
         FROM material_shortage_payments
         WHERE material_request_id = ?
         LIMIT 1`,
        [requestId],
      );

      const pendingSupplierBalance = roundMoney(
        Math.max(
          0,
          toNumber(paymentRow?.total_amount) -
            toNumber(paymentRow?.supplier_paid_amount),
        ),
      );

      if (
        pendingSupplierBalance > 0.01 &&
        String(paymentRow?.supplier_payment_status || "").toLowerCase() !==
          "settled"
      ) {
        await createSystemNotification(connection, {
          recipientUserId: shortage.company_id,
          projectRequestId: shortage.project_request_id || null,
          notificationType: "material_shortage_supplier_balance_due",
          title: "Shortage Supplier Final Payment Due",
          message: `${shortage.project_title}: the ${shortage.material_name} shortage delivery was verified. Pay the remaining supplier balance of LKR ${pendingSupplierBalance.toLocaleString()}.`,
        });
      }
    }

    await connection.commit();

    return res.json({
      success: true,
      message:
        action === "confirmed"
          ? "Shortage material delivery verified"
          : "Shortage material delivery issue reported",
      data: {
        id: requestId,
        status: overallStatus,
        supervisorConfirmationStatus: action,
        receivedQuantity: confirmedQty,
      },
    });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Confirm supervisor shortage delivery error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save shortage material verification",
      error: error.message,
    });
  } finally {
    if (connection) connection.release();
  }
};

module.exports = {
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
};
