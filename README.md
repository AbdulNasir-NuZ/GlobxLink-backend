# GlobxLink Backend

Backend-only Next.js application for public enquiries and the GlobxLink internal operations workspace.

## Setup

1. Create a Supabase project.
2. In the project root, copy `.env.example` to `.env.local`.
3. In Supabase, open **Project Settings → API** and replace the example values with the project URL, anon/public key, and service-role key. The service-role key is server-only and must never be exposed in frontend code.
4. Run the migrations in order in the Supabase SQL Editor:
   - `supabase/migrations/202611290001_initial_backend.sql`
   - `supabase/migrations/202611300001_phase1_backend.sql`
5. Invite team members from the admin user-management API or Supabase Authentication. Set roles through the admin-only API; profiles are suspended rather than deleted.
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
- `GET|POST|PATCH /api/transactions/[id]/resources/[resource]` — parties, requirements, verifications, checklists, assessments, milestones, dependencies, tasks, events, inspections, issues, and decisions. Hard deletion is disabled.
- `GET|POST /api/transactions/[id]/documents` — private uploads (20 MB maximum; allow-listed file types); `POST /api/documents/signed-url` issues short-lived download URLs.
- `GET /api/transactions/[id]/export` — transaction-linked JSON bundle with normalized CSV and document index; exports are audited.
- `GET|POST /api/organizations`; `GET|PATCH /api/organizations/[id]`; contact routes under `/api/organizations/[id]/contacts`.
- `GET|POST /api/checklist-templates` — template changes create a new version.
- `GET|PATCH /api/notifications` — users can only read or update their own notifications.
- `GET|POST /api/admin/users`; `PATCH /api/admin/users/[id]`; `GET /api/admin/audit` — admin-only user administration and audit history.
- `GET /api/admin/operations-summary` — overdue work, upcoming milestones, outstanding checklist items, high-priority issues, and transaction counts.
- `GET /api/search`

Internal APIs require a bearer access token from Supabase Auth. Write operations require an active `admin` or `operations` profile, except user administration and checklist-template management, which are admin-only. Transaction creation accepts an `Idempotency-Key` header to make retries safe.

Set `PUBLIC_API_ALLOWED_ORIGIN` to the frontend deployment origin. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code.

The transaction export JSON format is `globxlink-phase1-export-v1`. It contains grouped transaction records, a `document_index`, and a `csv` field with the same records in normalized CSV form. It includes metadata only; private file bytes remain in Supabase Storage.
