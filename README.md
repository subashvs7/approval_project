# Enterprise Approval Management System

A production-ready, fully database-driven approval management system.

- **Backend:** Laravel 12 (PHP 8.3), MySQL 8, Laravel Sanctum (token auth)
- **Frontend:** React 19 + Vite, React Router, Axios, Bootstrap 5, React Hook Form + Yup
- **Hosting target:** standard shared hosting (Apache) — no Docker, Redis, queues or websockets required.

This repository is built **module by module**. The status below reflects what is complete and verified.

| Phase | Module | Status |
|------|---------|--------|
| 0 | Foundation (data standard, base model/scopes, API envelope, error handling) | ✅ Done |
| 1 | Authentication + RBAC (login, logout, profile, change/forgot/reset password, roles, permissions) | ✅ Done |
| 2 | Organisation masters — Company, Branch, Department, Designation (full CRUD, reusable engine) | ✅ Done |
| 2B | Employee module — CRUD + org mapping + role + reporting hierarchy + lookups | ✅ Done |
| 3 | Dynamic approval config — categories, types, workflows + ordered steps/approvers | ✅ Done |
| 4 | Requests + dynamic approval engine (submit/approve/reject/return/forward/delegate/cancel/clone, timeline) | ✅ Done |
| 4B | File attachments on requests (multi-upload, private storage, streamed download) | ✅ Done |
| 5 | Dashboards — role-based cards, charts (dependency-free), recent activity, pending-approvals widget | ✅ Done |
| 6 | Notifications — in-app bell + inbox, email, DB-driven templates, engine-triggered | ✅ Done |
| 7 | Reports — group-by dimensions, filters, CSV/PDF export, print | ✅ Done |
| 8 | Access Control — Roles CRUD + permission matrix, Permissions browser | ✅ Done |
| 9 | System Settings — typed key/value config, wired into behaviour | ✅ Done |

**All spec modules are built and verified.** Optional next steps: automated tests, production CORS/.env lockdown, real SMTP mailer, React code-splitting.

---

## Project structure

```
approvel_project/
├── backend/    Laravel 12 API
└── frontend/   React 19 SPA (Vite)
```

## Data standard (applies to every business table)

Every business table carries: `id`, `status` (1=Active, 0=Inactive), `is_deleted`
(0=No, 1=Yes), `created_by`, `updated_by`, `created_at`, `updated_at`.

- **No physical deletes.** Deleting sets `status = 0`, `is_deleted = 1`.
- A global scope (`NotDeletedScope`) filters `is_deleted = 0` on every query.
- Dropdowns use the `active()` scope (`status = 1`, `is_deleted = 0`).
- This is implemented once in `App\Models\Concerns\HasAuditColumns` and
  `App\Models\BaseModel`, reused by every model.

## Standard API response envelope

```json
{ "success": true, "message": "...", "data": {}, "meta": { "pagination": {} } }
```
Errors: `{ "success": false, "message": "...", "errors": { } }` with proper HTTP codes
(401, 403, 404, 422, 429, 500). Implemented in `App\Traits\ApiResponse` and the
exception renderer in `bootstrap/app.php`.

---

## Running locally (Laragon)

Both apps are already configured. Use PHP 8.3 (`C:\laragon\bin\php\php-8.3.30-...`).

### Backend (API → http://127.0.0.1:8000)

```bash
cd backend
php artisan migrate:fresh --seed   # build schema + seed roles/permissions/admin
php artisan serve --host=127.0.0.1 --port=8000
```

`.env` is preconfigured for MySQL `approval_system` (root / no password) and
`MAIL_MAILER=log` (password-reset emails are written to `storage/logs/laravel.log`).

### Frontend (SPA → http://localhost:5173)

```bash
cd frontend
npm run dev
```

`frontend/.env` points `VITE_API_BASE_URL` at the API.

### Seeded accounts

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@approval.test` | `Password@123` |
| Employee | `employee@approval.test` | `Password@123` |

---

## Authentication & authorization

- Token-based (Sanctum personal access tokens), sent as `Authorization: Bearer <token>`.
- Role middleware: `->middleware('role:super-admin|hr')`
- Permission middleware: `->middleware('permission:employees.view|employees.edit')`
- `super-admin` bypasses all permission checks.
- The SPA gates routes and sidebar items by the user's permission list
  (`ProtectedRoute`, `navigation.js`).

### Auth endpoints

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/api/auth/login` | public | Authenticate, returns token + user |
| POST | `/api/auth/forgot-password` | public | Email a reset link |
| POST | `/api/auth/reset-password` | public | Reset password via token |
| GET  | `/api/auth/me` | token | Current user + role + permissions |
| PUT  | `/api/auth/profile` | token | Update own profile |
| POST | `/api/auth/change-password` | token | Change own password |
| POST | `/api/auth/logout` | token | Revoke current token |

---

## Verified (Phase 1)

- Login (valid → 200 + token; invalid → 422), `/me`, profile update, change
  password (wrong current → 422), forgot-password (link logged), logout (token
  revoked → subsequent call 401), unauthenticated access → 401.
- RBAC permission scoping per role (employee sees 8 permissions, super-admin 51).
- CORS preflight + credentials for the SPA origin.
- Frontend production build compiles; full happy-path verified against the API.
