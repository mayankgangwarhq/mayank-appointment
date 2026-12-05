# Meet Mayank Gangwar — Appointment Booking & Admin System

Personal 1-on-1 appointment booking portal and private admin dashboard separated into two independently deployable Cloudflare projects backed by MongoDB Atlas.

## Architecture

```text
appointment-booking-system/
├── frontend/      # Next.js 15 static export (output: "export") for Cloudflare Pages / Static Assets
├── backend/       # Cloudflare Workers API (Hono + Official MongoDB Driver + Zod + XLSX)
├── .gitignore     # Excludes node_modules, build artifacts, .env*, and .dev.vars
└── README.md
```

```
Browser (Cloudflare Pages / Workers Assets)
   │  HTTPS REST API (VITE_API_URL) + CORS Allowlist
   ▼
Cloudflare Worker API (Hono + nodejs_compat)
   │  Official mongodb Node.js driver
   ▼
MongoDB Atlas (Cluster0 / meet_mayank_gangwar)
   ├── appointments
   ├── appointment_photos
   └── app_settings
```

## Key Features Preserved

- **Public Booking Portal:** Clean meeting request form (Personal, Business, Startup, Collaboration, Partnership, Networking, Other), Online/Offline modes, IST slots, duplicate-booking protection, unique Booking ID (`MG-YYYYMMDD-XXXXXX`), Booking Status lookup, and direct WhatsApp follow-up (`+919105539049`).
- **Live Camera / Photo Capture:** Admin-controlled ON/OFF toggle persisted in MongoDB `app_settings`; captures visitor photo strictly with explicit consent and stores encrypted binary in `appointment_photos`.
- **Private Admin Dashboard:** Protected via timing-safe/PBKDF2 credential check + HS256 JWT bearer token & HTTP-only cookie, live MongoDB statistics (Total, Pending, Confirmed, Declined, Today's), search/status/date filtering, detail & photo viewer, admin notes, deletion, and `.xlsx` Excel workbook export.

## Quick Setup Guide

1. **Backend (`backend/README.md`):**
   - `cd backend && npm install`
   - Configure `backend/.dev.vars` from `backend/.dev.vars.example` (local) or run `npx wrangler secret put ...` (production).
   - Run `npm run typecheck` and deploy with `npm run deploy`.
2. **Frontend (`frontend/README.md`):**
   - `cd frontend && npm install`
   - Configure `VITE_API_URL` (pointing to your backend Worker URL) in `frontend/.env.local` or Cloudflare Pages environment variables.
   - Build static bundle with `npm run build` (`frontend/out/`) and deploy via Cloudflare Pages or `npx wrangler deploy`.
3. **CORS Connection:**
   - Ensure `ALLOWED_ORIGINS` in `backend/wrangler.jsonc` (or Worker env) includes your deployed frontend origin (no trailing slash).

## Security Notes

- Frontend code contains zero database URIs, passwords, or signing keys.
- Never commit `.env.local` or `backend/.dev.vars`.
- Rotate credentials immediately if they were ever exposed outside secure Worker secrets.
