const db = require("./config/db");

const REQUIRED_TABLES = [
  "client_material_reports",
  "client_material_report_charges",
  "client_material_report_items",
  "company_collaborated_suppliers",
  "company_material_advances",
  "company_supplier_quote_item_decisions",
  "contact_inquiries",
  "hardware_items",
  "labor_attendance",
  "material_report_payment_plans",
  "material_report_payments",
  "material_requests",
  "projects",
  "project_attachments",
  "project_payments",
  "project_quotations",
  "project_requests",
  "project_request_messages",
  "project_updates",
  "safety_reports",
  "site_visit_stage_materials",
  "supervisor_assignments",
  "supplier_delivery_batches",
  "supplier_delivery_batch_items",
  "supplier_final_orders",
  "supplier_final_order_items",
  "supplier_order_batches",
  "supplier_order_batch_items",
  "supplier_order_payments",
  "system_notifications",
  "supplier_quotes",
  "supplier_quote_items",
  "supplier_quote_requests",
  "users",
];

const REQUIRED_COLUMNS = {
  users: ["id", "role", "employer_company_id", "status"],
  project_requests: [
    "id",
    "client_id",
    "company_id",
    "status",
    "visit_status",
    "approval_status",
    "confirmed_by",
    "project_accepted_by",
  ],
  project_attachments: [
    "id",
    "request_id",
    "message_id",
    "uploaded_by",
    "attachment_type",
    "file_path",
  ],
  supervisor_assignments: [
    "id",
    "request_id",
    "project_id",
    "supervisor_user_id",
    "company_id",
    "assignment_type",
    "status",
  ],
  project_updates: ["id", "project_id", "supervisor_user_id", "update_type"],
  client_material_reports: [
    "id",
    "project_request_id",
    "supervisor_user_id",
    "status",
    "client_requested_start_date",
    "company_confirmed_start_date",
    "start_schedule_status",
  ],
  company_supplier_quote_item_decisions: [
    "id",
    "stage_material_id",
    "decision",
    "accepted_stage_material_id",
  ],
  supplier_final_orders: [
    "id",
    "order_total",
    "supplier_paid_amount",
    "supplier_pending_amount",
    "payment_status",
    "advance_paid_at",
    "fully_paid_at",
  ],
  supplier_final_order_items: [
    "id",
    "status",
    "supplier_delivered_at",
    "supervisor_confirmation_status",
  ],
  supplier_order_payments: [
    "id",
    "order_id",
    "payment_type",
    "amount",
    "transaction_ref",
    "status",
  ],
  system_notifications: [
    "id",
    "recipient_user_id",
    "notification_type",
    "is_read",
    "created_at",
  ],
};

const normalizeTableName = (row) => Object.values(row)[0];

const main = async () => {
  try {
    const [tableRows] = await db.query("SHOW TABLES");
    const existingTables = new Set(tableRows.map(normalizeTableName));

    const missingTables = REQUIRED_TABLES.filter(
      (table) => !existingTables.has(table),
    );

    const missingColumns = [];

    for (const [table, requiredColumns] of Object.entries(REQUIRED_COLUMNS)) {
      if (!existingTables.has(table)) continue;

      const [columnRows] = await db.query(`SHOW COLUMNS FROM \`${table}\``);
      const existingColumns = new Set(columnRows.map((row) => row.Field));

      for (const column of requiredColumns) {
        if (!existingColumns.has(column)) {
          missingColumns.push(`${table}.${column}`);
        }
      }
    }

    if (missingTables.length || missingColumns.length) {
      console.error("SiteVision database schema verification failed.");

      if (missingTables.length) {
        console.error(`Missing tables: ${missingTables.join(", ")}`);
      }

      if (missingColumns.length) {
        console.error(`Missing columns: ${missingColumns.join(", ")}`);
      }

      process.exitCode = 1;
      return;
    }

    console.log(
      `SiteVision database schema verified successfully (${REQUIRED_TABLES.length} required tables).`,
    );
  } catch (error) {
    console.error("Unable to verify the SiteVision database schema:", error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
};

main();
