# PartFinder Nagpur

A spare-parts emergency finder and local surplus marketplace for factories, workshops, dealers, and repair shops across **all areas of Nagpur** (Central, West, East, North, South Nagpur, and surrounding industrial belts).

Find stocked parts with typo-tolerant fuzzy search, broadcast urgent breakdown requests for instant nearby matches, and call or WhatsApp local dealers in one tap.

---

## Key Features

- **Nagpur-wide coverage:** Directory of **34 localities across 6 zones** (Central, West, East, North, South, and Industrial Belts & Outskirts), plus custom locality entry and browser GPS coordinates.
- **Typo-tolerant fuzzy search:** Backed by Fuse.js with normalized part-number matching, shorthand tolerance (e.g., `6204 brg`, `Vbelt B 52`), radius filtering (`5`, `10`, `25`, `50`, `100` km, or `0` for all Nagpur/anywhere), optional `?area=` locality filtering, and distance sorting.
- **Authentication & roles:** JWT-based login and registration (`factory` and `supplier` roles) with session hydration (`GET /api/auth/me`), protected routes, `401` auto-redirect, and demo quick-login buttons on `/login`. Both roles can search, manage stock, post requests, and respond to others' requests.
- **Stock management & bulk upload:** Add, edit, and delete parts manually or import `.xlsx`, `.xls`, and `.csv` sheets (max 5 MB, flexible column header aliases, sample CSV download included).
- **Urgent requests & "I have it" responses:** Posting an urgent request immediately returns up to 5 nearby in-stock matches (excluding your own stock) and lists the request in the critical-first nearby queue. Suppliers can respond once with an optional linked stock part, quoted price, and pickup note.
- **Direct contact:** One-tap `tel:` and pre-filled `https://wa.me/91...` WhatsApp links wherever phone numbers appear.
- **Minimal industrial UI:** Flat, mobile-responsive React + Tailwind interface with an interactive precision dot-matrix hero background on `/` (no live stats banner on the homepage; `GET /api/stats` remains available on the backend).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend (`frontend/`)** | React 19, Vite 6, Tailwind CSS v4, React Router v7, Lucide React, Sonner (toasts) |
| **Backend (`backend/`)** | Node.js (ESM), Express 5, MongoDB + Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, Fuse.js, Multer, SheetJS (`xlsx`), CORS, dotenv |

---

## Repository Structure

```text
partfinder/
├── backend/
│   ├── middleware/
│   │   ├── auth.js                 # protect & optionalAuth JWT middleware
│   │   └── security.js             # security headers, CORS matching, rate limiters
│   ├── models/                     # User, Part, Request, Response schemas + indexes
│   ├── routes/                     # auth, parts, search, requests, stats
│   ├── utils/                      # geo.js (haversineKm), search.js (Fuse.js + area filter)
│   ├── .env.example                # Backend env template
│   ├── API.md                      # Detailed API contract
│   ├── seed.js                     # Seeds 20 demo users, 110 parts, 2 open requests
│   └── server.js                   # Express entry point (default port 5000)
├── frontend/
│   ├── src/
│   │   ├── api/client.js           # Fetch wrapper, JWT attach, 401 handling
│   │   ├── components/             # Layout, Logo, Badges, PartCard, NagpurAreaPicker, modals
│   │   ├── context/AuthContext.jsx # Session state, login/register/logout, /auth/me hydration
│   │   ├── data/nagpurAreas.js     # 34 Nagpur localities grouped by 6 zones
│   │   ├── pages/                  # Home, Login, Register, Search, Inventory, Requests, 404
│   │   └── utils/                  # contact.js (tel/WhatsApp), format.js (INR, distance, dates)
│   ├── .env.example                # Frontend env template
│   ├── vercel.json                 # Vercel SPA rewrites & security headers
│   └── vite.config.js              # Vite + Tailwind config (default port 5173)
├── render.yaml                     # Render Blueprint for backend deployment
└── README.md                       # This file
```

---

## Getting Started (PowerShell)

### 1. Start the Backend

```powershell
cd backend
copy .env.example .env      # fill in MONGODB_URI and JWT_SECRET
npm install
npm run seed                # optional: wipes collections & loads Nagpur demo data
npm run dev                 # runs at http://localhost:5000/api/health
```

**Environment variables (`backend/.env`):**

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP port for the Express server | `5000` |
| `NODE_ENV` | Set to `production` on Render (enables HSTS & hides 500 details) | `development` |
| `MONGODB_URI` | MongoDB connection string (include `/partfinder` before `?` in Atlas) | required |
| `JWT_SECRET` | Secret string used to sign 7-day JWT tokens | required |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins (supports `https://*.vercel.app`) | localhost in dev |
| `BASELINE_DOWNTIME_HOURS` | Assumed baseline search time used by `GET /api/stats` | `48` |
| `USE_PUBLIC_DNS` | Set `true` only if your local ISP blocks MongoDB Atlas SRV lookups | `false` |
| `REQUIRE_AUTH_FOR_CONTACTS` | Set `true` to hide supplier phone numbers from logged-out `/api/search` callers | `false` |

> In MongoDB Atlas, whitelist your IP under **Network Access**. Local devs behind ISPs that block Atlas SRV records can set `USE_PUBLIC_DNS=true` in `backend/.env` (leave it `false` on Render).

### 2. Start the Frontend

In a second terminal:

```powershell
cd frontend
copy .env.example .env      # defaults to VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # runs at http://localhost:5173
```

**Production build:**

```powershell
cd frontend
npm run build
npm run preview
```

---

## Frontend Routes

| Route | Access | Description |
|---|---|---|
| `/` | Public | Utilitarian landing page with interactive dot-matrix hero, quick search, popular terms, and full Nagpur area directory |
| `/search` | Public (token optional) | Fuzzy stock search with radius selector (`5`–`100` km / All Nagpur), Nagpur area filter (`?area=`), GPS/area distance override, and client-side category/condition filters |
| `/login` | Guest only | Email/password sign-in with demo quick-login cards |
| `/register` | Guest only | Business registration with role cards, Nagpur locality autocomplete/picker, and optional GPS coordinates |
| `/inventory` | Protected | Manage own stock (create, edit, delete) and bulk upload `.xlsx` / `.xls` / `.csv` |
| `/requests/new` | Protected | Post an urgent request and immediately inspect up to 5 nearby instant stock matches |
| `/requests/mine` | Protected | View your posted requests and response counts |
| `/requests/nearby` | Protected | Open requests from other businesses sorted critical-first, with radius & area filters and "I have it" modal |
| `/requests/:id` | Protected | Role-aware request detail view, supplier offers (requester sees all; suppliers see only their own), and status updates |
| `*` | Public | 404 page |

---

## Backend API Overview

Base URL: `http://localhost:5000/api` (full contract in [backend/API.md](backend/API.md)).

| Group | Endpoints |
|---|---|
| **Health** | `GET /health` |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` (protected) |
| **Parts / Stock** | `GET /parts/mine`, `POST /parts`, `PUT /parts/:id`, `DELETE /parts/:id`, `POST /parts/upload` (all protected) |
| **Search** | `GET /search?q=&lat=&lng=&radius=50&area=` (token optional; `radius=0` = no limit) |
| **Requests** | `POST /requests`, `GET /requests/mine`, `GET /requests/nearby?radius=50`, `GET /requests/:id`, `POST /requests/:id/respond`, `PATCH /requests/:id/status` (all protected) |
| **Stats** | `GET /stats` (public; `estimatedHoursSaved` is an estimate against `BASELINE_DOWNTIME_HOURS`) |

---

## Nagpur Areas Covered

Pre-configured in `frontend/src/data/nagpurAreas.js` (and users can still type any unlisted locality on signup):

- **Central Nagpur:** Sitabuldi, Gandhibagh, Itwari, Cotton Market, Mahal, Ramdaspeth
- **West Nagpur:** Dharampeth, Sadar, Pratap Nagar, Trimurti Nagar, Khamla, Jaitala, Wadi
- **East Nagpur:** Central Avenue (CA Road), Lakadganj, Wardhaman Nagar, Nandanvan, Pardi, Kalamna Market
- **North Nagpur:** Mankapur, Jaripatka, Zingabai Takli, Koradi, Kamptee
- **South Nagpur:** Ajni, Somalwada, Manish Nagar, Besa, Hudkeshwar
- **Industrial Belts & Outskirts:** Hingna MIDC, Hingna, MIHAN, Butibori MIDC, Kalmeshwar

The furthest pair across these 34 localities is ~37.3 km (`Kamptee` to `Butibori MIDC`), so the default `50 km` radius covers all of Nagpur.

---

## Demo Accounts (after `npm run seed`)

> `npm run seed` **deletes existing documents** in `User`, `Part`, `Request`, and `Response` before inserting fake demo data (20 users, 110 parts, 2 open requests).

- **Password for all accounts:** `demo1234`
- **Factories:** `factory1@demo.com` to `factory6@demo.com` (Hingna MIDC, Butibori MIDC, MIHAN, Kalamna Market, Kalmeshwar, Kamptee)
- **Suppliers:** `supplier1@demo.com` to `supplier14@demo.com` (Hingna MIDC, Gandhibagh, Butibori MIDC, MIHAN, Sitabuldi, Itwari, Lakadganj, Dharampeth, Wardhaman Nagar, Wadi, Manish Nagar, Mankapur, Besa, Koradi)
- **Seeded open requests:**
  - `factory1@demo.com` (Hingna MIDC): critical request for `Proximity Sensor M18` (`PRX-M18`), qty `2`
  - `factory4@demo.com` (Kalamna Market): high request for `Bearing 6204 2RS` (`6204-2RS`), qty `4`

Demo businesses and coordinates are fake/approximate.

---

## Deploy on Render + Vercel

### 1. Deploy Backend on Render
1. Push this repo to GitHub.
2. In Render, create a **Blueprint** from the repo (uses [`render.yaml`](render.yaml)) or create a **Web Service** with:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set environment variables in Render:
   - `MONGODB_URI` — your MongoDB Atlas connection string (with `/partfinder` before `?`)
   - `JWT_SECRET` — auto-generated by `render.yaml` (or a strong random secret)
   - `CORS_ORIGINS` — set after Step 2 to your Vercel URL (e.g., `https://your-app.vercel.app` or comma-separated with `https://*.vercel.app` for preview deploys)
   - `NODE_ENV=production`, `USE_PUBLIC_DNS=false`
4. In **MongoDB Atlas -> Network Access**, allow Render's outbound IPs (or `0.0.0.0/0` with strong DB credentials).
5. Copy the live backend URL (e.g., `https://partfinder-api.onrender.com`) and verify `https://partfinder-api.onrender.com/api/health` returns `{ "ok": true }`.

### 2. Deploy Frontend on Vercel
1. In Vercel, import the same GitHub repository.
2. Set **Root Directory** to `frontend` (uses [`frontend/vercel.json`](frontend/vercel.json) for SPA rewrites & security headers).
3. Add environment variables in Vercel:
   - `VITE_API_URL=https://partfinder-api.onrender.com/api`
   - `VITE_ENABLE_DEMO_LOGIN=false` (set `true` only for demo/staging deployments with seeded accounts)
4. Deploy, then copy the Vercel domain back into `CORS_ORIGINS` on Render and redeploy/restart the backend service.

---

## Important Implementation Notes

- **Security & validation:** `backend/middleware/security.js` enforces security headers, CORS allowlisting, and IP rate limiting (auth, uploads, and general API). `POST /api/requests/:id/respond` verifies that any linked `partId` belongs to the caller, and `Response` enforces a unique `{ request, supplier }` index to prevent duplicate responses under concurrency.
- **Startup & error handling:** `server.js` validates `MONGODB_URI` and `JWT_SECRET` on boot, supports graceful `SIGTERM`/`SIGINT` shutdown, maps `CastError`/`ValidationError`/`SyntaxError` to `400`, duplicate keys (`11000`) to `409`, and `LIMIT_FILE_SIZE` to `413`, while hiding raw `500` error messages in production.
- **CSV / Excel upload:** Only `.xlsx`, `.xls`, and `.csv` files up to `5 MB` and `5,000` rows are accepted (first worksheet only). Blank `Qty` cells default to `1`, while explicit `0` hides parts from `GET /api/search`. Consider running `npm audit` on `backend/` before public launch (or upgrading `xlsx` from SheetJS CDN).
- **Nested Git directory:** `backend/.git` exists separately inside the repo root—you can remove it safely if you want a single unified repository.
