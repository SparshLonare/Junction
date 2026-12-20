# PartFinder — Frontend Build Guide (Instructions for AI Assistant)

> **Who this file is for:** You are building the **frontend** for **PartFinder**, an industrial spare-parts emergency finder and local surplus marketplace built around Nagpur's industrial belts (**Hingna MIDC, Butibori MIDC, MIHAN**). The backend already exists in `backend/` and is complete—**do not modify `backend/`** unless explicitly asked.

---

## 1. Project Overview & Repository Layout

```text
partfinder/
├── backend/                 # Existing Node.js + Express 5 + MongoDB (Mongoose 9) API
│   ├── API.md               # Brief original API summary
│   ├── README.md            # Backend setup commands
│   ├── .env.example         # Env template (copy to backend/.env)
│   ├── server.js            # Express app entry (default port 5000, CORS open)
│   ├── seed.js              # Seeds 12 demo users, 64 parts, 1 open critical request
│   ├── middleware/auth.js   # protect / optionalAuth JWT middleware
│   ├── models/              # User, Part, Request, Response Mongoose schemas
│   ├── routes/              # auth, parts, search, requests, stats
│   └── utils/               # geo.js (haversineKm), search.js (Fuse.js fuzzy search)
├── FRONTEND_GUIDE.md        # ← This file
└── frontend/                # ← CREATE THE FRONTEND HERE
```

### Tech Stack Recommendation

Create a sibling `frontend/` app using:
- **React + Vite** (TypeScript or JavaScript; React Router v6/v7 for routing)
- **Tailwind CSS** (clean, responsive, mobile-friendly for factory shop floors)
- **Lucide React** (icons)
- **Fetch wrapper or Axios** with automatic JWT header injection and centralized `401` handling
- **Toast notifications** (e.g., `sonner` or `react-hot-toast`) for feedback on mutations/errors
- Optional: **Leaflet / React-Leaflet** (OpenStreetMap) to plot nearby suppliers/requests since every seeded user has `{ lat, lng }`.

### Environment Config

Create `frontend/.env.example` and `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```
Read the API base URL via `import.meta.env.VITE_API_URL || 'http://localhost:5000/api'`.

### Running the Backend Locally (for testing)

```powershell
cd backend
copy .env.example .env      # fill in MONGODB_URI, JWT_SECRET (optional: PORT, BASELINE_DOWNTIME_HOURS)
npm install
npm run seed                # wipes DB collections & seeds demo data
npm run dev                 # http://localhost:5000/api/health -> { "ok": true }
```

> Note: `backend/server.js` and `backend/seed.js` set `dns.setServers(['8.8.8.8', '1.1.1.1'])` for MongoDB Atlas SRV resolution. Do not copy or hardcode any real credentials from `backend/.env` into frontend code or docs.

---

## 2. Core Product Concept & Roles

- **Two user roles:**
  - `factory` — posts urgent spare-part requests when a machine/line stops, reviews supplier responses, marks requests matched/fulfilled/cancelled.
  - `supplier` — dealers, repair shops, and neighbouring factories with spare stock who upload/manage inventory and respond **"I have it"** to nearby urgent requests.
- **Important permission reality:** On the backend, **both roles can** search parts, manage their own stock (factories often hold surplus), post requests, and respond to other users' requests. Emphasize the primary workflow in navigation based on `user.role` without artificially locking either role out of shared features.
- **Locale & currency:** Indian industrial market — display prices in **INR (`₹`)** (e.g., `₹180`, `₹6,800`, or `"Price on request"` when `price == null`).
- **Contact actions:** Whenever a supplier or requester `phone` is displayed, provide one-tap:
  - **Call button:** `tel:<digits>`
  - **WhatsApp button:** `https://wa.me/91<10-digit-number>?text=<URL-encoded message>`
  - Helper rule: strip non-digits from `phone`; if it's 12 digits starting with `91`, use it directly; if it's 11 digits starting with `0`, drop the leading `0` and prepend `91`; otherwise prepend `91`.

---

## 3. Authentication & Login Page (Required)

The app **must include a dedicated Login page** (and Registration page/tab) wired directly to the backend JWT auth endpoints.

### Routes
- `/login` — **Login Page**
- `/register` — **Registration Page** (can also be linked via tabs inside the same auth layout)

### Login Page (`/login`) Requirements
1. Clean, branded split-panel or centered card layout (PartFinder logo, tagline about cutting factory downtime via nearby spare stock).
2. Form fields:
   - `email` (required, email input)
   - `password` (required, password input with show/hide visibility toggle)
3. States & UX:
   - Client-side validation for empty email/password before submit.
   - Loading spinner & disabled submit button while calling `POST /api/auth/login`.
   - Inline error banner displaying the backend's `{ message }` (e.g., `"Invalid email or password"`).
   - Link to `/register` ("New business? Create an account").
   - Redirect after login: go back to the originally requested protected route (`location.state?.from`) if present, otherwise:
     - `factory` → `/requests/mine` (or `/search`)
     - `supplier` → `/requests/nearby` (or `/inventory`)
   - If an already-authenticated user visits `/login` or `/register`, redirect them into the app.
4. **Demo Quick-Login Panel (helpful for testing/demos):**
   - Include a subtle, clearly labeled collapsible/compact "Demo Accounts" helper section with one-click autofill or login buttons for at least:
     - Factory demo: `factory1@demo.com` / `demo1234` (Patil Auto Components — has 1 open critical request)
     - Supplier demo: `supplier1@demo.com` / `demo1234` (Jain Bearing House — Hingna MIDC)
   - Clearly label these as fake seeded demo accounts.

### Register Page (`/register`) Requirements
Form fields matching `POST /api/auth/register`:
- **Required:**
  - `name` (Contact person name)
  - `businessName` (Company / shop name)
  - `email`
  - `password` (recommend min 6 chars client-side; backend checks non-empty)
  - `role` — visual radio cards:
    - `factory` — "Factory (Post urgent part requests)"
    - `supplier` — "Supplier / Dealer / Surplus Stock (List stock & respond)"
  - `phone` (10-digit mobile number for Call/WhatsApp links)
- **Optional:**
  - `area` (e.g. `Hingna MIDC`, `Butibori MIDC`, `MIHAN`)
  - `lat` & `lng`: include a **"Use my current location"** button (`navigator.geolocation`) and quick preset buttons for Nagpur MIDC hubs:
    - Hingna MIDC (`21.092`, `78.985`)
    - Butibori MIDC (`20.970`, `78.930`)
    - MIHAN (`21.030`, `79.030`)
- **Critical bug to avoid:** If the user leaves `lat` or `lng` blank, **OMIT those keys** (do NOT send `""` or `null`). In the backend, `lat != null` is `true` for `""`, and `Number("")` evaluates to `0`, which saves `{ lat: 0, lng: 0 }`!

### Session Management (`AuthContext`)
- Store the JWT in `localStorage` under a dedicated key (e.g., `partfinder_token`).
- Attach `Authorization: Bearer <token>` on every API request whenever a token is present (including optional-auth `GET /api/search` so the user's saved coordinates are used automatically).
- On app initialization:
  - If a token exists in `localStorage`, call `GET /api/auth/me` to hydrate `user`.
  - Keep `authLoading = true` while checking; render a full-page loader inside protected route guards so `/login` doesn't flash briefly on refresh.
  - If `/auth/me` fails (401/expired/invalid), clear the token, set `user = null`, and show logged-out state.
- On **any `401`** response from protected endpoints, clear the token, reset `user`, show a brief toast (`"Session expired, please log in again"`), and redirect to `/login`.
- Provide a **Logout** button in the persistent navigation bar/sidebar that clears the token, clears user state, and navigates to `/login`.
- Token lifetime is **7 days** (`expiresIn: '7d'`). There is no refresh-token endpoint.

---

## 4. Recommended App Pages & Route Map

| Route | Auth | Purpose |
|---|---|---|
| `/` | Public | Landing/overview: hero CTA, live `/api/stats` impact cards, embedded quick fuzzy search bar, prominent **Login** / **Register** buttons (or links to dashboard when logged in). |
| `/login` | Public (guest) | Email + password login page + Demo quick-login helper. |
| `/register` | Public (guest) | Account creation with role cards + optional GPS/MIDC location picker. |
| `/search` | Public (token optional) | Full fuzzy part search with radius selector (`10`, `25`, `50`, `100`, `0` = Anywhere), optional GPS override, client-side condition/category filters, distance badges, Call & WhatsApp buttons, `"Your stock"` badge if owned by current user. |
| `/inventory` | Protected | Manage own parts (`GET /parts/mine`): table/cards, search/filter locally, Add/Edit part modal (`POST`/`PUT`), Delete with confirm (`DELETE`), and **Bulk Excel/CSV Upload** dropzone (`POST /parts/upload`). |
| `/requests/new` | Protected | Post an urgent request (`POST /requests`) with urgency selector (`critical`/`high`/`medium`/`low`), `neededBy` date/time picker, notes. **Immediately display the returned `matches` (up to 5 nearby in-stock parts)** with Call/WhatsApp buttons! |
| `/requests/mine` | Protected | List of user's own requests (`GET /requests/mine`) with `responseCount` badge, urgency & status pills, quick link to detail view, and CTA to post a new request. |
| `/requests/nearby` | Protected | Nearby open urgent requests (`GET /requests/nearby?radius=...`), sorted critical-first, showing `distanceKm`, requester info, `alreadyResponded` pill, and quick **"I have it"** modal trigger (`POST /requests/:id/respond`). |
| `/requests/:id` | Protected | Request detail (`GET /requests/:id`). Shows full request info, requester contact. **If viewer is requester:** status transition controls (`PATCH /requests/:id/status`) + list of ALL supplier responses with Call/WhatsApp & linked part details. **If viewer is another user:** shows only their own response (if any) or the **"I have it"** form (`POST /requests/:id/respond`) if open/matched. |
| `*` | — | Clean 404 Not Found page with links back to `/` and `/search`. |

### Suggested Navigation Bar
- Logged out: `Search Parts`, `Log in`, `Register` (primary button)
- Logged in (role-aware ordering):
  - `factory`: `Search`, `My Requests`, `Post Urgent`, `Nearby Requests`, `My Stock` + user badge (`businessName`, `role`, `area`) + `Logout`
  - `supplier`: `Nearby Requests`, `My Stock`, `Search`, `My Requests`, `Post Urgent` + user badge (`businessName`, `role`, `area`) + `Logout`
- Note: Keep a compact mobile bottom bar or hamburger drawer so factory/shop users on phones can navigate effortlessly.

---

## 5. Exact Backend API Contract

**Base URL:** `http://localhost:5000/api`
**Content-Type:** `application/json` (except `POST /parts/upload`, which uses `multipart/form-data`)
**Auth Header:** `Authorization: Bearer <token>`
**Error Shape:** `{ "message": "Human readable reason" }` with 4xx/5xx status.

### 5.1 Health
- **`GET /health`** (public) → `200 { "ok": true }`

### 5.2 Auth
- **`POST /auth/register`** (public)
  - Body: `{ name, businessName, email, password, role, phone, area?, lat?, lng? }`
  - `role`: `"factory" | "supplier"`
  - Statuses: `201 { token, user }` | `400` missing/invalid fields | `409` email already registered
- **`POST /auth/login`** (public)
  - Body: `{ email, password }`
  - Statuses: `200 { token, user }` | `401` invalid credentials
- **`GET /auth/me`** (protected)
  - Statuses: `200 { user }` | `401` missing/invalid/expired token

`user` shape (`passwordHash` and `__v` are stripped by Mongoose `toJSON`):
```json
{
  "_id": "660...",
  "name": "Rakesh Patil",
  "businessName": "Patil Auto Components",
  "email": "factory1@demo.com",
  "role": "factory",
  "phone": "9890000010",
  "area": "Hingna MIDC",
  "location": { "lat": 21.092, "lng": 78.985 },
  "createdAt": "2026-...",
  "updatedAt": "2026-..."
}
```
> `location` may be absent if omitted during registration.

### 5.3 Stock / Parts (ALL protected)
- **`GET /parts/mine`**
  - Returns **`Part[]` directly** (a top-level JSON array, NOT `{ parts: [] }`), sorted by `updatedAt: -1`.
- **`POST /parts`**
  - Body: `{ name (required), partNumber?, category?, quantity? (default 1, min 0), condition? ("new"|"used"|"refurbished", default "new"), price? (number|null) }`
  - Returns `201 Part` | `400` if `name` missing.
- **`PUT /parts/:id`**
  - Body: any subset of `name, partNumber, category, quantity, condition, price`.
  - Returns `200 Part` | `404` if not found or owned by someone else.
- **`DELETE /parts/:id`**
  - Returns `200 { "message": "Deleted" }` | `404` if not found or owned by someone else.
- **`POST /parts/upload`**
  - `multipart/form-data` with field name **exact string `"file"`**.
  - Accepts `.xlsx`, `.xls`, `.csv`, max **5 MB**.
  - **Do NOT manually set `Content-Type: multipart/form-data`** in `fetch`/`axios`; let the browser generate the multipart boundary.
  - Only the **first worksheet** of an Excel file is parsed.
  - Column header aliases (case-insensitive, punctuation/spaces stripped):
    - `name`: `name`, `partname`, `part`, `item`, `itemname`, `description`, `material`
    - `partNumber`: `partnumber`, `partno`, `partcode`, `code`, `pn`, `modelno`, `sku`
    - `quantity`: `quantity`, `qty`, `stock`, `available` (⚠️ if the cell is blank/missing, `Number("")` becomes `0`, which hides the part from search! Tell users to fill a numeric quantity)
    - `price`: `price`, `rate`, `unitprice`, `cost` (values `<= 0` or invalid → `null`)
    - `category`: `category`, `type`, `group`
    - `condition`: `condition`, `status` (contains `refurb` → `refurbished`; `used`/`second` → `used`; else `new`)
  - Rows missing a resolved `name` are skipped.
  - Returns `201 { "inserted": 12, "skipped": 1 }` | `400` missing/unreadable file.
  - Nice UX touch: include a **"Download sample CSV"** button with columns `Name, Part No, Category, Qty, Condition, Price`.

`Part` shape:
```json
{
  "_id": "660...",
  "owner": "660...",
  "name": "Bearing 6204 2RS",
  "partNumber": "6204-2RS",
  "category": "Bearings",
  "quantity": 12,
  "condition": "new",
  "price": 180,
  "createdAt": "2026-...",
  "updatedAt": "2026-..."
}
```

### 5.4 Fuzzy Search (token optional)
- **`GET /search?q=<text>&lat=<num>&lng=<num>&radius=<km>`**
  - Send `Authorization: Bearer <token>` if logged in so `lat`/`lng` default to the user's saved location.
  - Omit `q` to browse all in-stock parts within radius (sorted by distance).
  - `radius` defaults to `50` km; pass `radius=0` for **no distance limit**.
  - Parts with `quantity === 0` are excluded.
  - **Does NOT exclude the logged-in user's own parts** (unlike instant request matches). Show a `"Your stock"` indicator if `supplier._id === user._id`.
  - Fuzzy matching tolerates typos (e.g., `beairng 6204` finds `6204 brg`). Capped at 50 results, sorted by relevance bucket then distance.
  - `score`: `0` is exact match; higher is fuzzier.
  - `distanceKm`: `null` if origin or supplier lacks coordinates (items with `null` distance are still returned even when `radius > 0`).
  - `supplier` includes `role` (in addition to `_id`, `businessName`, `phone`, `area`, `location`).
  - Response `200`:
```json
{
  "count": 2,
  "results": [
    {
      "_id": "660...",
      "name": "6204 brg",
      "partNumber": "6204-2RS",
      "category": "Bearings",
      "quantity": 12,
      "condition": "new",
      "price": 180,
      "distanceKm": 4.2,
      "score": 0.1,
      "supplier": {
        "_id": "660...",
        "businessName": "Jain Bearing House",
        "phone": "9890000014",
        "area": "Hingna MIDC",
        "location": { "lat": 21.089, "lng": 78.99 },
        "role": "supplier"
      }
    }
  ]
}
```
  - Backend has no `category` or `condition` query params — implement those filters client-side over the returned `results` if desired.

### 5.5 Urgent Requests & Responses (ALL protected)
- **`POST /requests`**
  - Body: `{ partName (required), partNumber?, quantity? (default 1, min 1), urgency? ("low"|"medium"|"high"|"critical", default "high"), neededBy? (ISO date string or null), note? }`
  - Returns `201 { request, matches }` where `matches` is up to **5** instant nearby in-stock `SearchResult[]` (within 50 km of requester, excluding requester's own stock, matched by `partNumber` then `partName`, deduplicated).
- **`GET /requests/mine`**
  - Returns **`RequestWithCount[]` directly** (top-level JSON array), sorted newest first.
  - Each item includes all `Request` fields plus `responseCount: number`.
- **`GET /requests/nearby?radius=50`**
  - Returns **`NearbyRequest[]` directly** (top-level JSON array).
  - Contains ONLY `status: "open"` requests from **other** users (does NOT include `matched`, `fulfilled`, or `cancelled`).
  - Sorted by urgency (`critical` → `high` → `medium` → `low`), then newest first.
  - `radius`: default `50`; `0` = no limit.
  - Each item includes:
    - `requester`: `{ _id, businessName, phone, area, location, role }`
    - `distanceKm`: `number | null`
    - `alreadyResponded`: `boolean`
  - Note: `responseCount` is **not** returned here.
- **`GET /requests/:id`**
  - Returns `200 { request, responses }`.
  - `request.requester` is populated (`_id, businessName, phone, area, location, role`).
  - Visibility rule enforced by backend:
    - Requester sees **all** responses.
    - Everyone else sees **only their own** response (`[]` if they haven't responded).
  - Each response is populated with `supplier` (`_id, businessName, phone, area, location, role`) and `part` (`{ _id, name, partNumber, quantity, condition, price } | null`), sorted oldest first (`createdAt: 1`).
- **`POST /requests/:id/respond`** ("I have it" action)
  - Body: `{ partId? (optional Part _id), note?, price? (number|null) }`
  - UX tip: when opening the respond modal, fetch `GET /api/parts/mine` so the supplier can optionally select one of their parts (auto-filling `price` if available).
  - Errors: `404` not found | `400` own request or closed status (only `open` or `matched` accept responses) | `409` already responded.
  - Returns `201 Response` with **unpopulated ObjectIds** for `request`, `supplier`, and `part`. Refetch `GET /requests/:id` (or update local `alreadyResponded`) after success!
- **`PATCH /requests/:id/status`** (requester only)
  - Body: `{ status: "open" | "matched" | "fulfilled" | "cancelled" }`
  - Sets `fulfilledAt = new Date()` when status becomes `"fulfilled"`, otherwise resets `fulfilledAt = null`.
  - Errors: `400` invalid status | `404` not found or not requester.
  - Returns `200 Request` with **unpopulated** `requester` ObjectId. Don't blindly overwrite a populated `request.requester` object in local state—merge fields or refetch `GET /requests/:id`.

### 5.6 Public Dashboard Stats
- **`GET /stats`** (public)
  - Returns:
```json
{
  "totalRequests": 1,
  "openRequests": 1,
  "fulfilledRequests": 0,
  "avgFirstResponseMinutes": null,
  "estimatedHoursSaved": 0,
  "baselineHours": 48
}
```
  - **UI Rules:**
    - When `avgFirstResponseMinutes === null`, show `"—"` or `"No responses yet"` (never `"null min"`).
    - **Explicitly label `estimatedHoursSaved` as an estimate** (e.g., `"Estimated hours saved"` with helper text `"vs. ${baselineHours}h assumed baseline search time"`).

---

## 6. Backend Gotchas to Handle Defensively in the Frontend

1. **Never send empty strings for numeric query params (`lat`, `lng`, `radius`).**
   In `routes/search.js`, `lat ?? loc?.lat` treats `""` as defined, and `Number("") === 0`. Passing `radius=` silently turns into `radius=0` (unlimited). Always omit blank params from `URLSearchParams`.
2. **Never send empty strings for `lat`/`lng` on `/auth/register`.**
   Same issue: `"" != null` is `true`, saving coordinates `(0, 0)`. Omit them when empty.
3. **Top-level array vs wrapped object responses:**
   - Arrays directly: `GET /parts/mine`, `GET /requests/mine`, `GET /requests/nearby`
   - Wrapped objects: `GET /search` (`{ count, results }`), `GET /requests/:id` (`{ request, responses }`), `POST /requests` (`{ request, matches }`), `GET /auth/me` (`{ user }`)
4. **Client-side validation prevents raw 500s:**
   `backend/server.js` handles `CastError` (400) but does **not** explicitly map Mongoose `ValidationError` or Multer `LIMIT_FILE_SIZE` to 400/413—they return `500 { message }`. Validate:
   - `quantity >= 0` for parts, `>= 1` for requests
   - `condition` in `['new', 'used', 'refurbished']`
   - `urgency` in `['low', 'medium', 'high', 'critical']`
   - Upload file size `<= 5 MB` and extension in `.xlsx`, `.xls`, `.csv`
5. **Unpopulated mutation responses:**
   `POST /requests/:id/respond` and `PATCH /requests/:id/status` return raw ObjectIds for referenced docs. Refetch `GET /requests/:id` or merge carefully instead of replacing populated UI state.
6. **Status badge flexibility:**
   Backend allows any valid status transition on `PATCH /requests/:id/status`. Show clear context-appropriate buttons (e.g., `open` → *Mark Matched*, *Mark Fulfilled*, *Cancel*; `matched` → *Mark Fulfilled*, *Reopen*, *Cancel*; `fulfilled`/`cancelled` → *Reopen*).
7. **Empty `price` & `partNumber`:**
   `price` can be `null` (render `"Price on request"`); `partNumber`, `category`, `area`, `note`, `neededBy` can be `""` or `null` (hide cleanly or show `"—"`).
8. **Invalid `:id` URLs:**
   Navigating to `/requests/bad-id` returns `400 { message: "Invalid id" }`. Show a clean error state with a back link.
9. **Blank quantity cells in CSV/Excel upload become `0`:**
   In `routes/parts.js`, `pick()` returns `""` for missing cells and `Number("")` is `0`, which passes `qty >= 0`—saving `quantity: 0` and hiding the uploaded part from search (which filters `quantity > 0`). Remind users in the upload modal to include a positive `Qty` column, and populate it in the sample CSV.

---

## 7. Seeded Demo Accounts & Sample Data (`backend/seed.js`)

Password for **all** accounts: **`demo1234`**

| Email | Role | Contact | Business | Area | Coords |
|---|---|---|---|---|---|
| `factory1@demo.com` | `factory` | Rakesh Patil | Patil Auto Components | Hingna MIDC | `21.092, 78.985` |
| `factory2@demo.com` | `factory` | Sunita Rao | Rao Packaging Industries | Butibori MIDC | `20.970, 78.930` |
| `factory3@demo.com` | `factory` | Imran Sheikh | Sheikh Steel Works | MIHAN | `21.030, 79.030` |
| `factory4@demo.com` | `factory` | Anil Deshmukh | Deshmukh Food Processing | Hingna MIDC | `21.098, 78.995` |
| `supplier1@demo.com` | `supplier` | Vikas Jain | Jain Bearing House | Hingna MIDC | `21.089, 78.990` |
| `supplier2@demo.com` | `supplier` | Mohan Gupta | Gupta Industrial Traders | Hingna Road | `21.105, 79.000` |
| `supplier3@demo.com` | `supplier` | Prakash Wagh | Wagh Hydraulics & Pneumatics | Butibori MIDC | `20.975, 78.940` |
| `supplier4@demo.com` | `supplier` | Salim Khan | Khan Motor Rewinding & Repairs | MIHAN | `21.035, 79.040` |
| `supplier5@demo.com` | `supplier` | Deepa Kulkarni | Kulkarni Electricals | Hingna MIDC | `21.095, 78.975` |
| `supplier6@demo.com` | `supplier` | Ramesh Thakur | Thakur Machine Spares | Butibori MIDC | `20.965, 78.925` |
| `supplier7@demo.com` | `supplier` | Neha Bhoyar | Bhoyar Automation Surplus | MIHAN | `21.025, 79.020` |
| `supplier8@demo.com` | `supplier` | Ganesh Mate | Mate Tools & Fasteners | Hingna MIDC | `21.101, 78.980` |

- `seed.js` creates **64 parts** (7 per supplier, 2 surplus per factory) across 14 catalogue items (bearings, belts, sensors, valves, pneumatics, electrical, seals, couplings, hydraulics, motors), with intentionally messy real-world names (e.g., `6204 brg`, `Vbelt B 52`, `M18 prox sensor`).
- `factory1@demo.com` already starts with **1 open `critical` request**: `Proximity Sensor M18` (`PRX-M18`), qty `2`, note `"Conveyor line stopped, need today"`.
- Demo coordinates and businesses are fake/approximate.

---

## 8. Visual & UX Direction

- **Aesthetic:** Industrial-modern, crisp, high-contrast, fast to scan under factory-floor pressure. Neutral slate/cool-gray surfaces, bold deep navy/slate primary, energetic amber/orange accent for urgent actions.
- **Urgency badges:**
  - `critical` — red (high visibility)
  - `high` — orange
  - `medium` — amber/yellow
  - `low` — slate/blue
- **Status pills:** `open` (blue/emerald), `matched` (purple/indigo), `fulfilled` (green), `cancelled` (gray).
- **Condition pills:** `new` (emerald), `refurbished` (sky), `used` (amber).
- **States on every view:** loading skeletons/spinners, meaningful empty states with next-action CTAs, inline API error messages (never silent failures or raw alerts).
- **Responsive:** Works smoothly at 375px mobile width through 1440px desktop (tables collapse to cards on mobile).

---

## 9. Suggested Frontend File Structure

```text
frontend/
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx                   # Router + AuthProvider + Toast provider
    ├── index.css                 # Tailwind directives & theme tokens
    ├── api/
    │   └── client.js             # Fetch/Axios wrapper, JWT attach, 401 handler, endpoint helpers
    ├── context/
    │   └── AuthContext.jsx       # user, token, loading, login, register, logout, refreshMe
    ├── utils/
    │   ├── contact.js            # tel: and wa.me/91... link builders
    │   └── format.js             # INR price, distance km, relative time, safe fallbacks
    ├── components/
    │   ├── Layout.jsx            # Header/nav, role badge, mobile menu, logout
    │   ├── ProtectedRoute.jsx    # Redirects to /login preserving state.from
    │   ├── Badges.jsx            # UrgencyBadge, StatusBadge, ConditionBadge
    │   ├── PartCard.jsx          # Search result / instant match card w/ Call & WhatsApp
    │   ├── PartFormModal.jsx     # Add/edit part modal
    │   ├── UploadStockModal.jsx  # Drag-drop .xlsx/.xls/.csv uploader + sample CSV download
    │   ├── RespondModal.jsx      # "I have it" modal (optional partId picker from /parts/mine)
    │   └── StatsStrip.jsx        # Public /stats cards with estimate disclaimer
    └── pages/
        ├── HomePage.jsx          # Landing + live stats + quick search + Login CTA
        ├── LoginPage.jsx         # Login form + Demo quick-login panel
        ├── RegisterPage.jsx      # Registration form + role cards + location presets/GPS
        ├── SearchPage.jsx        # Full fuzzy search + radius + client-side filters
        ├── InventoryPage.jsx     # Own parts table/cards + add/edit/delete/bulk upload
        ├── NewRequestPage.jsx    # Urgent request form + instant matches panel
        ├── MyRequestsPage.jsx    # Own requests list + responseCount
        ├── NearbyRequestsPage.jsx# Open requests near me + "I have it" trigger
        ├── RequestDetailPage.jsx # Full request view, responses, status actions
        └── NotFoundPage.jsx
```

---

## 10. Step-by-Step Build Checklist & Verification

1. Scaffold `frontend/` with Vite + React + Tailwind + React Router + Lucide + toast library.
2. Add `frontend/.env.example` and configure `src/api/client.js` (token header, `401` auto-logout + redirect, safe query param omitting blanks, no manual multipart `Content-Type`).
3. Build `AuthContext` + `ProtectedRoute` + **`LoginPage`** (with demo quick-login) + **`RegisterPage`** (with role cards, GPS button, Nagpur MIDC presets, omitting empty `lat`/`lng`).
4. Build shared `Layout` (responsive navbar, role badge, logout), `Badges`, `PartCard` (Call + WhatsApp + `"Your stock"` pill), `StatsStrip` (estimate label + `null` handling).
5. Build `HomePage` and `SearchPage` (test typo query `beairng 6204` and radius `0` vs `10` vs `50`).
6. Build `InventoryPage` with add/edit/delete and Excel/CSV upload (test both valid file and >5MB / wrong-extension client-side validation + sample CSV download).
7. Build `NewRequestPage` (verify instant `matches` panel shows up to 5 nearby parts), `MyRequestsPage`, `NearbyRequestsPage`, and `RequestDetailPage` (including `RespondModal` with optional part selector and requester status updates).
8. **End-to-end manual verification against running backend (`npm run seed` + `npm run dev`):**
   - [ ] Unauthenticated visit to `/inventory` redirects to `/login` and returns to `/inventory` after signing in.
   - [ ] Invalid login shows backend error message; valid login persists across page refresh via `GET /auth/me`.
   - [ ] Logout clears `localStorage` token and redirects to `/login`.
   - [ ] Registering a new user without `lat`/`lng` succeeds without setting coordinates to `(0, 0)`.
   - [ ] Duplicate email registration shows `409` message inline.
   - [ ] Search `beairng 6204` returns bearing matches sorted by relevance & distance with working `tel:` and `wa.me/91...` links.
   - [ ] Login as `factory1@demo.com` (`demo1234`): sees existing critical `Proximity Sensor M18` request in `/requests/mine`.
   - [ ] Login as `supplier1@demo.com` (`demo1234`): sees `factory1`'s critical request in `/requests/nearby`, responds **"I have it"** (linking a part if desired), sees `alreadyResponded` flip to true, and cannot respond twice (`409` prevented/handled).
   - [ ] Switch back to `factory1@demo.com`: opens `/requests/:id`, sees supplier's response with phone/WhatsApp, marks request `fulfilled`, and verifies `/stats` updates (`fulfilledRequests`, `avgFirstResponseMinutes`, `estimatedHoursSaved` labeled as estimate).
   - [ ] Upload a `.csv` or `.xlsx` file on `/inventory` and verify `{ inserted, skipped }` toast & table refresh.
   - [ ] Verify mobile viewport (375px) has no horizontal overflow or unusable controls.
   - [ ] Run `npm run build` inside `frontend/` with zero errors.
