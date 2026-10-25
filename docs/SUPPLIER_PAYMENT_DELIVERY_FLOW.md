# SiteVision Supplier Payment & Delivery Flow

This build uses a strict 50/50 supplier payment workflow after a client-funded project is approved.

## Runtime flow

1. Client submits a project request and the company accepts it.
2. Supervisor completes the site visit and sends the required-material report.
3. Suppliers submit material quotations.
4. Company selects the primary supplier and any backup allocations, builds the final material report, and sends it to the client/supervisor.
5. Client accepts the final report and completes at least one payment.
6. Company approves the project. Only then can supplier final orders be created.
7. Company creates the supplier final orders and pays exactly 50% of each order as the supplier advance.
8. Supplier receives a payment notification; delivery controls are locked before this advance and unlock after it.
9. Supplier progresses items through Preparing Materials -> Out for Delivery -> Delivered to Site.
10. When Delivered to Site is saved, Company, Client, and Supervisor receive a project/order notification and all delivery trackers update from the database.
11. Supervisor checks the physical delivery and chooses Received & Verified or Report Issue.
12. Verified/issue status propagates to Supplier, Company, and Client. After all active items in an order are verified with no open issue, the company can pay the remaining supplier balance.
13. The final 50% payment marks the supplier order fully paid.

## Database setup

- Fresh/clean setup: import `database/construction_db.sql` only. It recreates `construction_db` and includes all current schema/data.
- Existing database upgrade: back up the database, then run `database/supplier_payment_delivery_migration.sql` once. Do not run the migration after importing the full SQL file.

## New persistence

- `supplier_order_payments`: advance/final supplier payment records and transaction references.
- `system_notifications`: database-backed notifications for supplier payment, delivery, supervisor verification/issues, and final-payment due events.
- `supplier_final_orders.payment_status`, `advance_paid_at`, `fully_paid_at`.
- `supplier_final_order_items.supplier_delivered_at`.
