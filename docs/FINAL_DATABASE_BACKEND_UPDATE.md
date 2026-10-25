# Final Database and Backend Alignment

The backend has been aligned with the final 27-table `construction_db` schema.

## Merged-schema mappings

| Previous structure | Final structure used by backend |
|---|---|
| `supervisors` | `users` with `role = 'supervisor'` and `employer_company_id` |
| `project_request_supervisors` and `project_supervisors` | `supervisor_assignments` |
| `project_request_images` and `project_request_message_attachments` | `project_attachments` |
| `request_approvals` | approval fields in `project_requests` |
| `project_progress_updates` | `project_updates` |
| `project_start_schedules` | start-date fields in `client_material_reports` |

## Updated backend areas

- Authentication and supervisor login
- Project request creation, confirmation, rejection, and acceptance
- Project request messages and attachments
- Client and company project/payment queries
- Supervisor creation, assignment, site visits, progress, labour, materials, and safety
- Supplier quotation requests, quotations, item decisions, client reports, final orders, and delivery dates
- Report charge normalization (`jcb` is stored as the database-supported `equipment` charge type)

## Verification completed

- All backend JavaScript files pass `node --check`.
- The Express application starts successfully on port 5000.
- Main protected routes are registered and return authentication responses rather than 404 responses.
- No backend query references the removed legacy tables.
- SQL table names, qualified columns, INSERT columns, and UPDATE columns were checked against the final schema.
- The included SQL contains 27 tables, 27 clean-reset statements, valid enum sample values, and no sample-data foreign-key violations.

## Local schema verification

After importing the database, run:

```bash
cd backend
npm install
npm run verify:schema
```

A successful result is:

```text
SiteVision database schema verified successfully (27 required tables).
```
