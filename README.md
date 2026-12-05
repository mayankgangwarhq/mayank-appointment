# Meet Mayank Gangwar — Appointment Booking & Admin System

Personal 1-on-1 appointment booking portal and private admin dashboard separated into independent **Vercel (Next.js 15 Frontend)** and **Render (Node.js Backend API)** services backed by **MongoDB Atlas** (`meet_mayank_gangwar`).

## Architecture

```text
mayank-appointment/
├── frontend/      # Next.js 15 frontend (deployed on Vercel)
├── backend/       # Node.js + Hono REST API server (ready for Render)
├── .gitignore     # Excludes node_modules, .next, out, dist, and .env* secrets
└── README.md
```

```
Browser (Vercel Next.js 15 Frontend)
   │  HTTPS REST API (VITE_API_URL / NEXT_PUBLIC_API_URL) + CORS Allowlist
   ▼
Render Node.js Web Service (Hono + @hono/node-server)
   │  Official mongodb Node.js driver (pooled MongoClient)
   ▼
MongoDB Atlas (Cluster0 / meet_mayank_gangwar)
   ├── appointments
   ├── appointment_photos
   └── app_settings
```

## Key Features Preserved

- **Public Booking Portal:** Clean meeting request form (Business Meeting, Startup Discussion, Collaboration, Partnership, Networking, Personal Meeting, Other), Online/Offline modes, IST slots, duplicate-booking protection, unique Booking ID (`MG-YYYYMMDD-XXXXXX`), Booking Status lookup, and direct WhatsApp follow-up.
- **Live Camera / Photo Capture:** Admin-controlled ON/OFF toggle persisted in MongoDB `app_settings`; captures visitor photo strictly with explicit consent and stores binary image data in `appointment_photos`.
- **Private Admin Dashboard:** Protected via timing-safe/PBKDF2 credential verification + HS256 JWT bearer token & HTTP-only cookie, live MongoDB statistics (Total, Pending, Confirmed, Declined, Today's), search/status/date filtering, detail & photo viewer, admin notes, deletion, and `.xlsx` Excel workbook export.

## Setup & Deployment Guides

- **Backend (Render Node.js):** See [backend/README.md](./backend/README.md) and [backend/RENDER_DEPLOYMENT.md](./backend/RENDER_DEPLOYMENT.md).
- **Frontend (Vercel / Static Export):** See [frontend/README.md](./frontend/README.md).
