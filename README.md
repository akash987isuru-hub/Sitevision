# SiteVision

SiteVision is a construction-management platform for clients, construction companies, supervisors, material suppliers, and administrators.

## Final database

The compatible database dump is included at:

```text
database/construction_db.sql
```

It restores the final 27-table schema inside the existing `construction_db` database. The script disables foreign-key checks only during the clean restore, recreates all tables, restores the included sample hardware catalog data (no user accounts), adds indexes/foreign keys/triggers, and enables foreign-key checks again.

The merged schema uses:

- `users` for clients, companies, suppliers, supervisors, and administrators
- `supervisor_assignments` for site-visit and project-supervision assignments
- `project_attachments` for request images and message attachments
- approval fields directly in `project_requests`
- progress information in `project_updates`
- project-start scheduling fields in `client_material_reports`

## Setup

### 1. Database

Create/select the `construction_db` database, then import `database/construction_db.sql` through phpMyAdmin. The script recreates the SiteVision tables, so back up an existing database before importing it.

### 2. Backend

```bash
cd backend
npm install
npm run verify:schema
npm run dev
```

Default backend URL:

```text
http://localhost:5000
```

Create `backend/.env` by copying `backend/.env.example`, then update the database settings and set a long, random `JWT_SECRET`. Never commit `.env` or mail credentials.

To create a local administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run:

```bash
npm run seed:admin
```

There is deliberately no default admin password in this public repository.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Default frontend URL:

```text
http://localhost:5173
```

## Verification endpoints

```text
GET http://localhost:5000/
GET http://localhost:5000/api/test/health
GET http://localhost:5000/api/test/db-test
```

The database schema can also be checked with:

```bash
cd backend
npm run verify:schema
```

## Primary + Backup Supplier quotation update (18 Aug 2026)

The latest project includes the project-wise Primary Supplier + Backup Supplier quotation flow, project-card Final Report Builder, completed final-report PDF downloads, and supplier-side Final Material Reports. See `docs/PRIMARY_BACKUP_SUPPLIER_FLOW_UPDATE.md` for the complete workflow and database migration instructions.


## GitHub and privacy

The public source package excludes the local `.env`, uploaded project-request photos, historical code backups, and user-account seed data from the SQL dump. The database schema and hardware catalog are retained. The `.gitignore` also keeps any future `.env` files, `node_modules`, frontend build artifacts, user uploads and backup files out of new commits.

If you previously committed credentials, removing `.env` now does not remove them from the commit history: rotate any exposed secrets and rewrite Git history as appropriate.
