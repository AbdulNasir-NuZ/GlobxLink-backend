# GlobxLink Backend

Backend-only Next.js application for public enquiries and the GlobxLink internal operations workspace.

## Setup

1. Create a Supabase project.
2. In the project root, copy `.env.example` to `.env.local`.
3. In Supabase, open **Project Settings → API** and replace the example values with the project URL, anon/public key, and service-role key. The service-role key is server-only and must never be exposed in frontend code.
4. Run `supabase/migrations/202611290001_initial_backend.sql` in the Supabase SQL Editor.
5. Create team users in Supabase Authentication, then set their `profiles.role` and `profiles.active` values.
6. Restart the Next.js server after changing `.env.local`; run `npm install` and `npm run dev`.

The app shows a setup guide instead of crashing if Supabase credentials are missing or still contain the example placeholders. `GET /api` reports whether the backend has its required configuration. Database-backed pages and submissions remain unavailable until real credentials are provided and the migration has run.

The admin workspace is available in English, Arabic, Turkish, and French. The language selector changes the interface language only; authentication and Supabase data remain unchanged.

## Standalone tools

- `/sector-inquiry` — sector-based supplier inquiry builder. The generated inquiry stays in the browser and is not submitted.
- `/signature-studio` — employee email signature editor in English, Arabic, French, and Turkish. **New employee** starts with a blank profile; resume uploads (PDF, DOCX, or TXT) fill the same editable fields and update the preview. Files are read in the browser, and employee records and customizations remain in the browser, not in Supabase.

## Internal routes

- `/login`
- `/admin`
- `/admin/enquiries`
- `/admin/organizations`
- `/admin/transactions`
- `/admin/transactions/[id]`
- `/admin/requirements`
- `/admin/evidence`
- `/admin/documents`
- `/admin/checklists`
- `/admin/milestones`
- `/admin/tasks`
- `/admin/timeline`
- `/admin/inspections`
- `/admin/issues`
- `/admin/decisions`
- `/admin/audit`

## Public and internal API routes

- `POST /api/enquiries`
- `GET /api/enquiries`
- `GET|POST /api/transactions`
- `GET|PATCH /api/transactions/[id]`
- `POST /api/documents/signed-url`

Set `PUBLIC_API_ALLOWED_ORIGIN` to the frontend deployment origin. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code.
