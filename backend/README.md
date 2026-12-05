# Meet Mayank Gangwar — Backend API (Node.js / Render)

Standalone REST API server built with **Hono**, **`@hono/node-server`**, **Zod**, **XLSX**, and the official **MongoDB Node.js Driver**, ready for deployment on **Render** and connected to MongoDB Atlas (`meet_mayank_gangwar`).

## Folder Structure

```text
backend/
├── src/
│   ├── config/          # Environment parsing, constants, pooled MongoClient (db.ts)
│   ├── controllers/     # HTTP handlers for appointments, admin, settings, health
│   ├── middleware/      # Strict CORS allowlist, HS256 JWT + PBKDF2/timing-safe auth, rate limiter
│   ├── models/          # TypeScript schemas & serializers for MongoDB documents
│   ├── routes/          # Hono routers mounted under /api/*
│   ├── services/        # MongoDB Atlas CRUD, Live Camera persistence, Resend emails
│   ├── utils/           # Booking ID generator, Excel workbook builder, image validation
│   ├── index.ts         # Hono application instance & route registration
│   └── server.ts        # Node.js HTTP server entrypoint (process.env.PORT / 0.0.0.0)
├── .env.example         # Environment variable template (never commit .env)
├── package.json         # postinstall builds dist/, npm start runs node dist/server.js
├── tsconfig.json        # NodeNext TypeScript configuration compiling to ./dist
├── RENDER_DEPLOYMENT.md # Step-by-step Render deployment guide
└── README.md
```

## Preserved MongoDB Collections

- `appointments` — Appointment requests (`bookingId`, visitor details, purpose, mode, schedule, `PENDING`/`CONFIRMED`/`DECLINED`/`CANCELLED` status, `adminNotes`, photo metadata, timestamps)
- `appointment_photos` — Private binary images (`Binary`) captured with explicit visitor consent
- `app_settings` — Persisted configuration (`live_camera_enabled` boolean)

## API Endpoints

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Service status metadata |
| `GET` | `/api/health` | Public | Live MongoDB Atlas ping and configuration readiness check |
| `GET` | `/api/settings/camera` | Public | Current Live Camera ON/OFF toggle |
| `POST` | `/api/appointments` | Public | Create appointment (JSON or `multipart/form-data` with optional photo) |
| `GET` | `/api/appointments/status/:id` | Public | Non-PII appointment status lookup by Booking ID |
| `POST` | `/api/admin/login` | Public | Verify admin credentials and issue HS256 token + HttpOnly cookie |
| `POST` | `/api/admin/logout` | Public | Clear session cookie |
| `GET` | `/api/admin/session` | Admin | Verify current admin session |
| `GET` | `/api/appointments` | Admin | List filtered appointments (`search`, `status`, `date`) + stats |
| `GET` | `/api/appointments/:id` | Admin | Fetch single appointment detail |
| `PATCH` | `/api/appointments/:id` | Admin | Update status (`PENDING`/`CONFIRMED`/`DECLINED`/`CANCELLED`) and/or `adminNotes` |
| `DELETE` | `/api/appointments/:id` | Admin | Delete appointment and any attached photo |
| `GET` | `/api/appointments/:id/photo` | Admin | Stream private visitor photo binary |
| `GET` | `/api/admin/stats` | Admin | Dashboard appointment metrics (IST date aware) |
| `GET` | `/api/admin/settings` | Admin | Read persisted Live Camera setting |
| `PATCH` | `/api/admin/settings` | Admin | Toggle Live Camera ON/OFF in MongoDB |
| `GET` | `/api/admin/export` | Admin | Download real `.xlsx` workbook matching active filters |

## Local Development

1. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies (automatically compiles TypeScript to `dist/`):
   ```bash
   npm install
   ```
3. Run locally:
   - Development watch mode: `npm run dev`
   - Production server test: `npm start`
   - Typecheck only: `npm run typecheck`
   - Compile build manually: `npm run build`

## Deploying to Render

See [RENDER_DEPLOYMENT.md](./RENDER_DEPLOYMENT.md) for Render Root Directory (`backend`), Build Command (`npm install`), Start Command (`npm start`), CORS setup for Vercel, MongoDB Atlas access, and troubleshooting.
