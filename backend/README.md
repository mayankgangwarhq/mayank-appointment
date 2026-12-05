# Meet Mayank Gangwar — Backend API (Cloudflare Workers)

Standalone Cloudflare Workers REST API built with **Hono**, **Zod**, **XLSX**, and the official **MongoDB Node.js Driver** (`nodejs_compat`) connected directly to MongoDB Atlas (`meet_mayank_gangwar`).

## Folder Structure

```text
backend/
├── src/
│   ├── config/          # Environment validation, constants, request-scoped MongoClient
│   ├── controllers/     # HTTP handlers for appointments, admin, settings, health
│   ├── middleware/      # Strict CORS allowlist, HS256 JWT + PBKDF2/timing-safe auth, rate limiter
│   ├── models/          # TypeScript schemas & serializers for MongoDB documents
│   ├── routes/          # Hono routers mounted under /api/*
│   ├── services/        # MongoDB Atlas CRUD, Live Camera persistence, Resend emails
│   ├── utils/           # Booking ID generator, Excel workbook builder, image validation
│   └── index.ts         # Worker Fetch entrypoint
├── .dev.vars.example    # Local Wrangler secrets template (never commit .dev.vars)
├── package.json
├── tsconfig.json
└── wrangler.jsonc
```

## Preserved MongoDB Collections

- `appointments` — Appointment requests (`bookingId`, visitor info, purpose, mode, schedule, `PENDING`/`CONFIRMED`/`DECLINED` status, `adminNotes`, photo metadata, timestamps)
- `appointment_photos` — Private binary images (`Binary`) captured with explicit visitor consent
- `app_settings` — Persisted configuration (`live_camera_enabled` boolean)

## API Endpoints

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Live MongoDB Atlas ping and configuration readiness check |
| `GET` | `/api/settings/camera` | Public | Current Live Camera ON/OFF toggle |
| `POST` | `/api/appointments` | Public | Create appointment (JSON or `multipart/form-data` with optional photo) |
| `GET` | `/api/appointments/status/:id` | Public | Non-PII appointment status lookup by Booking ID |
| `POST` | `/api/admin/login` | Public | Verify admin credentials and issue HS256 token + HttpOnly cookie |
| `POST` | `/api/admin/logout` | Public | Clear session cookie |
| `GET` | `/api/admin/session` | Admin | Verify current admin session |
| `GET` | `/api/appointments` | Admin | List filtered appointments (`search`, `status`, `date`) + stats |
| `GET` | `/api/appointments/:id` | Admin | Fetch single appointment detail |
| `PATCH` | `/api/appointments/:id` | Admin | Update status (`PENDING`/`CONFIRMED`/`DECLINED`) and/or `adminNotes` |
| `DELETE` | `/api/appointments/:id` | Admin | Delete appointment and any attached photo |
| `GET` | `/api/appointments/:id/photo` | Admin | Stream private visitor photo binary |
| `GET` | `/api/admin/stats` | Admin | Dashboard appointment metrics (IST date aware) |
| `GET` | `/api/admin/settings` | Admin | Read persisted Live Camera setting |
| `PATCH` | `/api/admin/settings` | Admin | Toggle Live Camera ON/OFF in MongoDB |
| `GET` | `/api/admin/export` | Admin | Download real `.xlsx` workbook matching active filters |

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.dev.vars.example` to `.dev.vars` and fill in your real values:
   ```bash
   cp .dev.vars.example .dev.vars
   ```
   Required keys in `.dev.vars`:
   - `MONGODB_URI`
   - `MONGODB_DB_NAME` (`meet_mayank_gangwar`)
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD` (plain string or `pbkdf2_sha256$<iterations>$<saltHex>$<hashHex>`)
   - `ADMIN_SESSION_SECRET` (at least 16 characters, 32+ recommended)
   - `ALLOWED_ORIGINS` (comma-separated frontend URLs, e.g. `http://localhost:3000,https://your-site.pages.dev`)
3. Typecheck and run local Wrangler development server:
   ```bash
   npm run typecheck
   npm run dev
   ```
   *(Note on Windows 11: if Smart App Control is enabled, ensure your policy permits local execution of `workerd.exe`, or deploy directly to a Cloudflare staging/production Worker.)*

## Deploying to Cloudflare Workers

1. Configure `ALLOWED_ORIGINS` and `MONGODB_DB_NAME` in `wrangler.jsonc`.
2. Push production secrets via Wrangler (never commit secrets):
   ```bash
   npx wrangler secret put MONGODB_URI
   npx wrangler secret put ADMIN_EMAIL
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put ADMIN_SESSION_SECRET
   # Optional Resend notifications:
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put EMAIL_FROM
   npx wrangler secret put ADMIN_NOTIFICATION_EMAIL
   ```
3. Deploy:
   ```bash
   npm run deploy
   ```
   Copy the deployed `https://<worker>.<subdomain>.workers.dev` URL for `VITE_API_URL` in the frontend.
