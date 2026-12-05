# Meet Mayank Gangwar — Frontend (Vercel / Next.js 15)

Static Next.js 15 App Router frontend deployed on **Vercel** (`output: "export"`, `images: { unoptimized: true }`) for the **Meet Mayank Gangwar** Personal Appointment Portal & Admin Dashboard.

All database access, authentication secrets, and Excel `.xlsx` generation live in the separate `backend/` Render Node.js service (`https://mayank-appointment.onrender.com`). The frontend communicates exclusively via REST + CORS (`frontend/src/services/api.ts`).

## Folder Structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── admin/
│   │   │   ├── dashboard/page.tsx   # Private Admin Dashboard page
│   │   │   └── login/page.tsx       # Admin login page
│   │   ├── globals.css              # Tailwind v4 styles
│   │   ├── layout.tsx               # Plus Jakarta Sans layout
│   │   └── page.tsx                 # Public appointment booking portal
│   ├── components/
│   │   ├── AdminDashboardClient.tsx # Metrics, filters, photo viewer, camera toggle, XLSX export
│   │   ├── BookingForm.tsx          # Public request form + WhatsApp follow-up
│   │   ├── BookingStatusLookup.tsx  # Public non-PII status lookup by Booking ID
│   │   ├── LiveCameraCapture.tsx    # Browser camera capture + explicit consent checkbox
│   │   └── WhatsAppButton.tsx       # Direct WhatsApp Business trigger
│   ├── lib/
│   │   ├── constants.ts             # Shared enums, time slots, display formatters
│   │   └── whatsapp.ts              # WhatsApp URL builder
│   ├── services/
│   │   └── api.ts                   # Centralized API client (NEXT_PUBLIC_API_URL / VITE_API_URL)
│   └── types/
├── .env.example
├── next.config.ts                   # Static export + API URL mapping
├── package.json
├── tsconfig.json
└── README.md
```

## Vercel Environment Variables

Configure under **Vercel Project Settings -> Environment Variables** (non-secret public config):

| Variable | Required | Value |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | **Yes** | `https://mayank-appointment.onrender.com` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Optional | `+919105539049` |

> **Compatibility Note:** `next.config.ts` and `src/services/api.ts` support both `NEXT_PUBLIC_API_URL` (primary Next.js convention) and `VITE_API_URL` as an alias, falling back to `https://mayank-appointment.onrender.com` in production builds.

## Build & Local Verification

```bash
npm install
npm run typecheck
npm run build
```

## Vercel Deployment Settings

- **Root Directory:** `frontend`
- **Framework Preset:** `Next.js`
- **Build Command:** `npm run build`
- **Output Directory:** `out` *(or leave default; Next.js `output: "export"` emits `./out`)*
- **CORS Sync:** Add your exact Vercel production URL (`https://<your-app>.vercel.app`, no trailing `/`) to `ALLOWED_ORIGINS` in your Render backend environment variables.
