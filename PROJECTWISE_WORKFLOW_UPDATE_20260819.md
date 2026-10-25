# SiteVision Project-wise Supervisor / Material Workflow Update — 2026-08-19

## Database
If you are keeping your current `construction_db` data, run:

`database/supervisor_projectwise_workflow_migration.sql`

If you are creating a fresh database, import the updated:

`database/construction_db.sql`

The migration extends `material_requests` for the mid-project material shortage → company review → supplier delivery → supervisor verification flow. Existing project progress, labor attendance, safety reports, project updates, final supplier orders, supplier payments, and notification tables are reused.

## Main workflow changes
- Supervisor Dashboard no longer renders Assigned Site Visits inline; Site Visits is project-wise with click-to-view details.
- Progress Updates navigation removed. Supervisor updates progress from each My Projects card. Project progress is saved to `projects` and a dated history row is saved to `project_updates`.
- Labor attendance date uses the browser calendar and one supervisor/project/day record is updated instead of duplicating that day.
- Supervisor Material Requests are now mid-project material shortage requests based on hardware items.
- Company Material Shortages page reviews supervisor requests and sends them to a selected supplier.
- Supplier Final Orders includes project-wise shortage delivery orders. Supplier can mark Out for Delivery and Delivered to Site.
- Supervisor verifies shortage deliveries or reports an issue; company/client/supplier receive the shared status through the database and notifications.
- Supervisor Client Material Reports are project cards with detail popup.
- Supplier Final Material Reports and Final Orders are project cards with detail popup; existing delivery UI is preserved inside the popup.
- Client Material Delivery Tracker `getArrayData` runtime error fixed and shortage deliveries are included.
- Company Supplier Deliveries, Labor Attendance, Safety & Quality, and Material Shortages are project-wise card/detail views.
- Company Active Projects now has View Project Updates instead of Assign Supervisor; the popup displays supervisor daily activity/progress history.
- Company keeps historic Assigned Site Visits after project approval so supervisor assignment history remains manageable.
- Company operational records auto-refresh every 5 seconds; Client project progress/deliveries also auto-refresh every 5 seconds.

## Validation performed
- All backend JavaScript files: `node --check` PASS.
- Backend supplier/supervisor/projectRequest route modules: load PASS.
- All frontend JS/JSX: TypeScript JSX parse PASS (0 syntax diagnostics).
- Target frontend files: no unresolved identifier diagnostics (TS2304/TS2552 = 0).
- Vite build could not run in this Linux validation container because the uploaded Windows `node_modules` did not include Rolldown's Linux native optional binding. This is an environment/node_modules issue, not a JSX parse error. On the user's Windows machine, run `npm install` in `frontend` and then `npm run build`/`npm run dev`.
