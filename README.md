# GlobxLink Backend

GlobxLink Backend is a dedicated backend application built with Next.js to support the core functionality, data management, and internal operations of the GlobxLink platform.

It provides a centralised infrastructure for handling public enquiries, managing trade coordination requests, processing transaction records, and supporting secure internal workspace operations.

The application is designed with a structured API architecture to enable reliable communication between the GlobxLink frontend and backend services. It handles incoming requests, data processing, authentication, access control, and secure file operations.

Built to support GlobxLink's global cross-border trade coordination ecosystem, the backend provides a scalable foundation for managing business enquiries, service requests, provider information, and operational workflows.

## Core Features

- **Public Enquiry Management:** Receive, validate, process, and store enquiries submitted through the GlobxLink website.
- **API Infrastructure:** Provide structured REST API endpoints for frontend and backend communication.
- **Internal Operations Workspace:** Support internal teams with centralised access to operational records and trade coordination activities.
- **Authentication & Access Control:** Manage authorised access to protected resources and internal workspace functionality.
- **Transaction Management:** Create, retrieve, update, and manage transaction records.
- **Secure File Handling:** Support controlled file access and signed URL generation.
- **Database Integration:** Store and retrieve application data through a connected database.
- **Environment Configuration:** Manage application settings, API access, and service integrations through environment variables.

## Technology Stack

- Next.js
- TypeScript
- REST API
- Database Integration
- Authentication & Authorisation
- Vercel Deployment
- Hostinger Infrastructure

## Project Purpose

The GlobxLink Backend serves as the operational and technical foundation of the GlobxLink platform. It separates backend services from the public-facing website, enabling independent development, deployment, maintenance, and future expansion.

The architecture is intended to support additional integrations, improved data management, and new operational capabilities as the GlobxLink platform evolves.

## Setup

1. Create a Supabase project.
2. In the project root, create `.env.local` with `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Add `SUPABASE_SECRET_KEY` for protected internal APIs, admin setup, and the public workspace's aggregate counts; it is server-only and must never be exposed in frontend code. The legacy `SUPABASE_SERVICE_ROLE_KEY` is also accepted.
3. Run the migrations in order in the Supabase SQL Editor:
   - `supabase/migrations/202611290001_initial_backend.sql`
   - `supabase/migrations/202611300001_phase1_backend.sql`
   - `supabase/migrations/202612010001_review_fixes.sql`
   - `supabase/migrations/202612040001_auth_security.sql`
4. In Supabase **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. New accounts start as inactive viewers either way; an administrator activates them.
5. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (and optionally `USER_EMAIL` and `USER_PASSWORD` for a read-only viewer) in `.env.local` and in Vercel. These are the only logins `/login` accepts: the email and password are checked against these values, not against the database. On a successful login the server creates or updates the matching Supabase account itself (same password, admin or viewer role, active), because the database rules and audit log identify people by that account. Changing a password in the env takes effect at the next login. `npm run setup:users` does the same sync ahead of time and is optional.
6. Restart the Next.js server after changing `.env.local`; run `npm install` and `npm run dev`.

The app shows a setup guide instead of crashing if Supabase credentials are missing or still contain the example placeholders. `GET /api` reports whether the backend has its required configuration. The signed-out `/workspace` view requires no visitor credentials and returns only aggregate transaction and organization counts; record-level information remains hidden. Signed-in authorized users continue to see workspace records under database row-level security. Protected internal APIs additionally require the server-only secret key. Database-backed pages and submissions remain unavailable until real credentials are provided and the migration has run.

The admin workspace is available in English, Arabic, Turkish, and French. The language selector changes the interface language only; authentication and Supabase data remain unchanged.

The coordination workspace is available at `/workspace`. Signed-out visitors receive a read-only public summary in the multilingual interface. Signed-in admins, operations staff, and viewers retain their authenticated workspace data; public visitors do not receive transaction, organization, enquiry, milestone, document, issue, or requirement details.

## Checks

- `npm run check` — lint, typecheck and unit/route tests.
- `npm run test:db` — needs Docker. Upgrades a database that already has the earlier migrations and data, then applies every migration to an empty Postgres 17, and checks the database rules: lifecycle, checklists, issues, parties, documents and row-level security.
- `npm run build` — production build.

`.github/workflows/ci.yml` runs all of these, plus a production dependency audit, on every pull request and on `main`.

## GitHub to Vercel deployment

`.github/workflows/deploy-vercel.yml` deploys `main` to Vercel after the CI workflow passes for that commit. Add `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as GitHub Actions repository variables and `VERCEL_TOKEN` as a repository secret. Keep Supabase values in the Vercel project's Environment Variables, not GitHub: use `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` for the relevant Production/Preview environments. The deployment uploads source to Vercel for remote building; `.env.local` is git-ignored and is not included.

## Standalone tools

- `/sector-inquiry` — sector-based supplier inquiry builder. The generated inquiry stays in the browser and is not submitted.
- `/signature-studio` — employee email signature editor in English, Arabic, French, and Turkish. **New employee** starts with a blank profile; resume uploads (PDF, DOCX, or TXT) fill the same editable fields and update the preview. Files are read in the browser, and employee records and customizations remain in the browser, not in Supabase.

## Internal routes

- `/login`
- `/workspace`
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
- `/admin/reports`
- `/admin/guides/checks`, `/admin/guides/changes`, `/admin/guides/fees`, `/admin/guides/corridors` — reference guides from the V1.2 admin design
- `POST /logout` — ends the session and returns to `/login`
- `scripts/apply-migrations.sh check|apply <file>` — runs migrations against the linked Supabase database with `psql` in Docker; needs `SUPABASE_DB_PASSWORD` in `.env.local`

`src/proxy.ts` (Next 16's name for middleware) refreshes the Supabase session and sends signed-out visitors of `/admin` to `/login?next=…`. `/workspace` is public: signed-out visitors see aggregate counts and public reference content, while signed-in authorized viewers retain live records. The landing, login, admin and workspace pages share one language choice (English, Arabic, Turkish, French), stored in the `gxl-language` cookie. The landing page offers **User login** (returns to `/workspace`) and **Admin login** (returns to `/admin`).

## Public and internal API routes

- `POST /api/enquiries`
- `GET /api/enquiries`
- `GET|POST /api/transactions`
- `GET|PATCH /api/transactions/[id]`
- `GET|POST|PATCH /api/transactions/[id]/resources/[resource]` — parties, requirements, verifications, checklists, assessments, milestones, dependencies, tasks, events, inspections, issues, and decisions. Parties are archived with `PATCH ...?record_id=<id>` and `{ "archived": true }`; adding the same organisation and role again restores it. A wrong milestone dependency can be removed with `DELETE .../resources/dependencies?milestone_id=<id>&depends_on_id=<id>`. Other hard deletion is disabled.
- `GET|POST /api/transactions/[id]/documents` — private documents (allow-listed file types, 20 MB maximum). Files up to 4 MB can be sent directly as `multipart/form-data`. Larger files: `POST /api/transactions/[id]/documents/upload-url` with `file_name`, `mime_type` and `size_bytes`, `PUT` the file to the returned `upload_url`, then `POST /api/transactions/[id]/documents` as JSON with the returned `storage_key` and the document metadata. `POST /api/documents/signed-url` issues short-lived download URLs.
- `GET /api/transactions/[id]/export` — transaction-linked JSON bundle with normalized CSV and document index; exports are audited.
- `GET|POST /api/organizations`; `GET|PATCH /api/organizations/[id]`; contact routes under `/api/organizations/[id]/contacts`.
- `GET|POST /api/checklist-templates` — template changes create a new version.
- `GET|PATCH /api/notifications` — users can only read or update their own notifications.
- `GET|POST /api/admin/users`; `PATCH /api/admin/users/[id]`; `GET /api/admin/audit` — admin-only user administration and audit history.
- `GET /api/admin/operations-summary` — overdue work, upcoming milestones, outstanding checklist items, high-priority issues, and transaction counts.
- `GET /api/search`

Internal APIs require a bearer access token from Supabase Auth. Write operations require an active `admin` or `operations` profile, except user administration and checklist-template management, which are admin-only. Transaction creation accepts an `Idempotency-Key` header to make retries safe.

Transactions start as `draft` or `active` and follow a fixed lifecycle, enforced in the database: draft → active or cancelled; active → on hold, completed or cancelled; on hold → active or cancelled; completed → closed or back to active. Cancelled and closed are final, and a closed transaction is read-only. Completing or closing requires every mandatory checklist item to be done or marked not applicable; an active transaction needs a buyer; completion needs a completion date and cancellation a reason. Setting a buyer or supplier on the transaction and adding one as a party keep each other in step.

Public enquiries are limited to five per source address per ten minutes, counted in the database.

Set `PUBLIC_API_ALLOWED_ORIGIN` to the frontend deployment origin. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code.

The transaction export JSON format is `globxlink-phase1-export-v1`. It contains grouped transaction records, a `document_index`, and a `csv` field with the same records in normalized CSV form. It includes metadata only; private file bytes remain in Supabase Storage.


globxlink --- Turkey

https://globxlink-backend.vercel.app/
