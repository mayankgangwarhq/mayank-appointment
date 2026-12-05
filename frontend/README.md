# Meet Mayank Gangwar — Frontend (Cloudflare Static Export)

Static Next.js 15 App Router frontend (`output: "export"`) for the **Meet Mayank Gangwar** Personal Appointment Portal & Admin Dashboard.

All database access, secrets, and Excel generation live in the separate `backend/` Cloudflare Worker API. The frontend communicates exclusively with that Worker over HTTPS using `VITE_API_URL`.

## Folder Structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── admin/
│   │   │   ├── dashboard/page.tsx   # Private Admin Dashboard page
│   │   │   └── login/page.tsx       # Admin login page
│   │   ├── globals.css              # Tailwind v4 design tokens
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
│   │   └── api.ts                   # Centralized API client (VITE_API_URL)
│   └── types/
├── .env.example
├── next.config.ts                   # Configured with output: "export" & images.unoptimized: true
├── package.json
├── tsconfig.json
└── wrangler.jsonc                   # Cloudflare Workers Static Assets config (./out)
```

## Environment Variables

Copy `.env.example` to `.env.local` for local builds:

```env
VITE_API_URL=http://127.0.0.1:8787
NEXT_PUBLIC_WHATSAPP_NUMBER=+919105539049
```

For production builds, set `VITE_API_URL` to your deployed Cloudflare Worker API URL (for example `https://meet-mayank-gangwar-api.<subdomain>.workers.dev`).

## Build & Local Verification

```bash
npm install
npm run typecheck
npm run build
```

`npm run build` outputs a static bundle to `frontend/out/`.

## Deploying to Cloudflare

### Option A: Cloudflare Workers Static Assets (`wrangler.jsonc`)

```bash
VITE_API_URL=https://meet-mayank-gangwar-api.<subdomain>.workers.dev npm run build
npx wrangler deploy
```

### Option B: Cloudflare Pages

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Build output directory:** `out`
- **Environment variables:** `VITE_API_URL=https://meet-mayank-gangwar-api.<subdomain>.workers.dev` and `NEXT_PUBLIC_WHATSAPP_NUMBER=+919105539049`

Finally, add your deployed frontend origin (for example `https://meet-mayank-gangwar.pages.dev`) to `ALLOWED_ORIGINS` on the backend Worker.
