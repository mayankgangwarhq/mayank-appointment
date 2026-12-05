# Deploying the Backend to Render (Node.js Web Service)

This guide explains how to deploy `backend/` (`Meet Mayank Gangwar — Appointment API`) as a Node.js Web Service on **Render**, connected to your **MongoDB Atlas** cluster (`meet_mayank_gangwar`) and consumed by your **Vercel** Next.js 15 frontend.

---

## 1. Render Service Configuration

Create a new **Web Service** in Render connected to `https://github.com/mayankgangwarhq/mayank-appointment` (branch `main`):

| Setting | Value |
| :--- | :--- |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | `Free` (or paid tier for zero cold-sleep) |
| **Health Check Path** | `/api/health` |

> **Why `Build Command: npm install` works with `NODE_ENV=production`:**
> `typescript` and `@types/node` are listed under `dependencies` in `backend/package.json`, and `"postinstall": "tsc -p tsconfig.json"` compiles `src/` into `dist/` automatically at install time. `npm start` then runs `node dist/server.js` directly with a low memory footprint suitable for Render Free instances.

---

## 2. Environment Variables (Render Dashboard -> Environment)

Set these variables on your Render Web Service:

| Key | Required | Example / Notes |
| :--- | :--- | :--- |
| `NODE_ENV` | Yes | `production` |
| `PORT` | Optional (Auto-set by Render) | `10000` (Render injects `PORT` automatically; fallback is `8787`) |
| `MONGODB_URI` | **Yes** | Your real MongoDB Atlas `mongodb+srv://...` URI |
| `MONGODB_DB_NAME` | Yes | `meet_mayank_gangwar` |
| `SITE_NAME` | Yes | `Meet Mayank Gangwar` |
| `ALLOWED_ORIGINS` | **Yes** | Exact Vercel production origin(s), comma-separated without trailing slashes (e.g. `https://your-site.vercel.app`) |
| `ADMIN_EMAIL` | **Yes** | Admin login email |
| `ADMIN_PASSWORD` | **Yes** | Admin password (plain secret or `pbkdf2_sha256$<iterations>$<saltHex>$<hashHex>`) |
| `ADMIN_SESSION_SECRET` | **Yes** | Strong random secret (at least 16 chars; 32+ recommended) |
| `RESEND_API_KEY` | Optional | Resend API key for confirmation/notification emails |
| `EMAIL_FROM` | Optional | Verified sender email address in Resend |
| `ADMIN_NOTIFICATION_EMAIL` | Optional | Recipient email for new booking alerts (defaults to `ADMIN_EMAIL`) |
| `WHATSAPP_VERIFY_TOKEN` | Yes (for Meta Webhook) | Secret verify token matching your Meta WhatsApp Webhook configuration |
| `WHATSAPP_APP_SECRET` | Optional | Meta App Secret for `X-Hub-Signature-256` HMAC-SHA256 verification |

Never commit `.env` or paste production credentials into GitHub.

---

## 3. Configuring CORS for Vercel Frontend

1. Deploy your Next.js 15 frontend on Vercel and copy its exact origin (for example `https://meet-mayank-gangwar.vercel.app` — **no trailing `/`!**).
2. In Render **Environment Variables**, set:
   ```text
   ALLOWED_ORIGINS=https://meet-mayank-gangwar.vercel.app,https://your-custom-domain.com
   ```
   Include every exact Vercel production or custom-domain origin you want to authorize (no wildcard `*`, no trailing `/`).
3. On Vercel (**Settings -> Environment Variables**), set:
   ```text
   NEXT_PUBLIC_API_URL=https://mayank-appointment.onrender.com
   ```
   *(Compatibility alias `VITE_API_URL` is also supported if set, and `frontend/next.config.ts` defaults to `https://mayank-appointment.onrender.com` in production.)* Redeploy Vercel after updating environment variables so the production bundle points to Render.

---

## 4. MongoDB Atlas Network Access Requirements

Render Web Services use dynamic outbound IP addresses unless using static outbound IPs on paid plans.

1. Log in to **MongoDB Atlas** -> **Security** -> **Network Access**.
2. Click **Add IP Address** -> **Allow Access from Anywhere** (`0.0.0.0/0`).
   *(Protected by strong MongoDB database user credentials and TLS encryption.)*
3. Confirm database name in `MONGODB_URI` or `MONGODB_DB_NAME` is **`meet_mayank_gangwar`**.

---

## 5. Health Check & Verification

- **Health Check URL Path:** `/api/health`
- Healthy response (`200 OK`):
  ```json
  {
    "ok": true,
    "status": "healthy",
    "runtime": "nodejs",
    "databaseProvider": "mongodb",
    "database": "meet_mayank_gangwar",
    "adminAuthConfigured": true,
    "emailNotificationConfigured": false,
    "timestamp": "..."
  }
  ```

---

## 6. Troubleshooting

- **`503` / `MongoServerSelectionError` on `/api/health`:**
  - Verify `0.0.0.0/0` is active under Atlas Network Access.
  - Check `MONGODB_URI` has URL-encoded special characters in the password and no `<...>` placeholders.
- **CORS blocked in browser from Vercel:**
  - Confirm `ALLOWED_ORIGINS` contains your exact Vercel `https://...` URL with no trailing `/`.
- **Admin login cookie / session issues across domains:**
  - Behind Render HTTPS (`X-Forwarded-Proto: https`), login sets `SameSite=None; Secure; HttpOnly` cookies **and** returns a signed Bearer `token` in JSON (`sessionStorage` + `Authorization: Bearer ...`), so cross-origin Vercel -> Render requests authenticate reliably even when third-party cookies are disabled by the browser.
- **Render Free tier cold starts:**
  - Render Free instances spin down after 15 minutes of inactivity and take ~20–50 seconds on the first cold request. Render's `/api/health` check keeps deployments verified during startup.
