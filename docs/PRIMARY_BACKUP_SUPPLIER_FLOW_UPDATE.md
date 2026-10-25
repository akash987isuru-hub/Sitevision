# SiteVision Primary + Backup Supplier Quotation Flow

Updated: 18 August 2026

## Company Supplier Quotations workflow

1. A supervisor completes the site visit report with the full required-material list.
2. The construction company sends that report to one or more suppliers.
3. Each supplier returns one complete quotation covering the full material list, with availability and unit prices.
4. `Supplier Quotations` shows only new projects that have not selected a primary supplier yet.
5. The company accepts one complete supplier quotation as the **Primary Supplier**.
6. All quotations for that project move to `Accepted Supplier Quotations`.
7. The primary supplier is allocated as much of every required material as it can supply.
8. When the primary supplier has a shortage, the company can use another submitted quotation as a **Backup Supplier** only for the remaining quantity.
9. Backend validation prevents Primary + Backup allocations from exceeding the required material quantity.

## Final Project Report Builder

- Shows only accepted-supplier projects that do not already have a final material report.
- Clicking a project card opens its report builder.
- Project Request and assigned Supervisor are filled automatically.
- Report title is fixed as `Material Quotation Report`.
- Company additional-charge quantity is restricted to whole numbers (1, 2, 3, ...).
- `Material Subtotal` = sum of actual Primary + Backup allocated quantities x their supplier unit prices.
- `Company Charges` = sum of company additional charges.
- `Final Project Total` = Material Subtotal + Company Charges.
- The report cannot be sent while any required material quantity remains uncovered.
- `Send Final Report to Client and Supplier(s)` stores the report for the client and makes the supplier-specific allocations visible to every involved supplier.
- After sending, the project leaves the builder and moves to `Completed Final Reports`.
- `Download Final Report` creates a PDF containing project, supplier allocation, charge, and total details.

## Supplier Dashboard

A new `Final Material Reports` section shows reports in which the logged-in supplier has an allocated material item. It shows only that supplier's allocated items, while also showing the overall project final total.

## Database

The clean `database/construction_db.sql` remains a 27-table schema. The old unique rule that allowed only one accepted supplier row per project material was removed. A normal allocation lookup index is used instead.

For an already-imported older database, run **only once**:

`database/primary_backup_supplier_migration.sql`

Do not run that migration after importing the already-updated clean `construction_db.sql`, because the old unique index is already removed there.

## Existing procurement flow after the final report

Client decision -> Client payment -> Company procurement approval -> Supplier-specific final orders -> Supplier delivery -> Supervisor delivery verification.
