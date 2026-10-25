# Old Data Refresh Fix

This package was updated so deleted database records do not reappear in the UI.

## Changes

- Removed hardcoded demo companies, documents, notifications, and demo chat fallbacks.
- Client dashboard now displays only records returned by the backend/database.
- Removed localStorage fallbacks for supervisor and site-visit assignments.
- Clears only the two legacy assignment cache keys at application startup; login data is preserved.
- Disabled browser and API response caching for `/api` requests.
- Cleaned the SQL dump of old user/transaction records while retaining the hardware item reference catalog.
- Removed orphaned files from `backend/uploads`.

## Run

1. Import `database/construction_db.sql` only when you need a clean database.
2. Start XAMPP MySQL.
3. Restart the backend: `cd backend` then `npm run dev`.
4. Restart the frontend: `cd frontend` then `npm run dev`.
5. Refresh the browser.

The frontend should now show empty states when the corresponding database tables are empty.
