# PartFinder API contract (for the frontend)

Base URL (local): `http://localhost:5000/api`
Send JSON. Protected routes need the header: `Authorization: Bearer <token>`
Errors always look like: `{ "message": "what went wrong" }` with a 4xx/5xx status.

Roles: `factory` (posts urgent requests) and `supplier` (dealers, repair shops, factories with spare stock).
Both roles can list stock and search. Locations are `{ lat, lng }`.

## Auth
| Method | Route | Body | Returns |
|---|---|---|---|
| POST | /auth/register | `name, businessName, email, password, role, phone, area, lat, lng` | `{ token, user }` |
| POST | /auth/login | `email, password` | `{ token, user }` |
| GET | /auth/me | - | `{ user }` |

## Stock (protected)
| Method | Route | Notes |
|---|---|---|
| GET | /parts/mine | my parts (includes `visibility`: `public` or `blind`) |
| POST | /parts | `name` required; `partNumber, category, quantity, condition (new/used/refurbished), price, visibility (public/blind, default public)` |
| PUT | /parts/:id | any of the same fields including `visibility` |
| DELETE | /parts/:id | |
| POST | /parts/upload | multipart form-data, field name `file` (.xlsx, .xls or .csv), optional text field `visibility` (`public`/`blind`, applied to all rows). Returns `{ inserted, skipped }` |

Upload column names are flexible: name/part/item/description, part no/code/pn, qty/quantity/stock, rate/price, category, condition.
Parts with `visibility: "blind"` never appear in `/api/search`, public request `matches`, or public responses.

## Search (token optional)
`GET /search?q=beairng 6204&lat=21.147&lng=79.086&radius=50&area=Sitabuldi`
- `lat`/`lng` default to the logged-in user's location. `radius` in km (default 50, `0` = no limit).
- `area` (optional) filters by supplier area/locality (case-insensitive substring match) before the 50-result cap.
- Typos are fine. Results are sorted by relevance, then distance.
```json
{ "count": 2, "results": [
  { "_id": "...", "name": "6204 brg", "partNumber": "6204-2RS", "category": "Bearings",
    "quantity": 12, "condition": "new", "price": 180, "distanceKm": 4.2, "score": 0.1,
    "supplier": { "_id": "...", "businessName": "Jain Bearing House", "phone": "9890000014",
                  "area": "Hingna MIDC", "location": { "lat": 21.089, "lng": 78.99 } } } ] }
```

## Urgent requests (protected)
| Method | Route | Notes |
|---|---|---|
| POST | /requests | body: `partName` (required), `partNumber, quantity, urgency (low/medium/high/critical), neededBy (ISO date), note, blind (boolean), watch (boolean, default true)`. Returns `{ request, matches }` (plus `anonymous: true` when `blind: true`), where `matches` is up to 5 nearby public in-stock parts. Anonymous requests are rate-limited to **6 per hour per user** (`429`) and routed internally with no holder counts returned. Public requests trigger `request_match` notifications to matching public-stock holders; blind requests trigger `blind_invite` notifications (no requester details) |
| GET | /requests/mine | my requests, each with `responseCount`; anonymous (`blind: true`) requests also include `offerCount` (only offered/accepted/dropped/completed) |
| GET | /requests/nearby?radius=50 | open **public** requests from others near me, critical first. Anonymous requests are excluded |
| GET | /requests/:id | `{ request, responses }`. Anonymous requests return `404` to anyone except the owner |
| POST | /requests/:id/respond | `partId (optional, must be public & owned by caller), note, price`. Rejects anonymous requests with `404` |
| PATCH | /requests/:id/status | requester only: `{ "status": "open" / "matched" / "fulfilled" / "cancelled" }` |

Contact buttons: use the supplier's `phone` for `tel:` and `https://wa.me/91<phone>` links.

## Blind Match (protected, anonymous brokered exchange)

### Privacy Rules
1. `visibility: "blind"` parts never appear in `/api/search`, request `matches`, or any response to a non-owner (and cannot be linked on public `POST /requests/:id/respond`).
2. Requesters never receive holder id, name, phone, area, location, holder's part id, holder's total stock quantity, exact distance, or how many holders were invited/matched. Requesters only see offers after a holder chooses to submit one.
3. Holders never receive requester id, name, phone, area, exact location, or the request's free-text `note`. Holders only see a coarse `distanceBand` (`Under 5 km`, `5-15 km`, `15-30 km`, `30+ km`, or `Nearby`).
4. Each `(request, holder)` pair gets a random alias (`Holder-XXXX`) so holders cannot be linked across requests.
5. Hub staff (`isHub: true`, not settable via `/auth/register`) only see `partName`, `quantity`, `status`, and never codes or company identities.
6. Anonymous requests are excluded from `GET /requests/nearby`, return `404` on `GET /requests/:id` for non-owners, and return `404` on `POST /requests/:id/respond`.
7. Rate limit: max **6 anonymous requests per hour** per user (`429`).

### Endpoints (`/api/blind`)
| Method | Route | Access | Notes |
|---|---|---|---|
| GET | /blind/hubs | Any logged-in user | Returns array of `{ _id, businessName, area, location, phone }` for `isHub: true` users |
| GET | /blind/invites | Holder | Returns array of caller's `BlindMatch` invites sorted by urgency then newest. Fields: `_id, status, distanceBand, request: { _id, partName, partNumber, quantity, urgency, neededBy, status }, part: { _id, name, partNumber, quantity }, offer, acceptedAt, droppedAt, completedAt, createdAt, updatedAt` (plus `hub` and `dropCode` only after acceptance) |
| POST | /blind/invites/:id/offer | Holder | Body: `{ price (> 0, required), quantity (1..min(part.quantity, request.quantity)), note (<= 300 chars) }`. Allowed when status is `invited`/`offered` and request is `open`/`matched`. Sets status `offered` |
| POST | /blind/invites/:id/decline | Holder | Allowed when status is `invited`/`offered`. Sets status `declined` |
| GET | /blind/requests/:requestId/offers | Requester (owner) | Returns `{ request: { _id, partName, partNumber, quantity, urgency, status }, offers }` for statuses `offered`/`accepted`/`dropped`/`completed`. Each offer: `_id, alias, status, price, quantity, condition, note, offeredAt, acceptedAt, droppedAt, completedAt, createdAt, updatedAt` (plus `hub` and `pickupCode` after acceptance) |
| POST | /blind/offers/:id/accept | Requester (owner) | Body: `{ hubId }` (must be `isHub: true`, and neither requester nor holder). Status must be `offered`, refuses (`409`) if another offer on the request is already accepted/dropped/completed. Sets `accepted`, creates distinct 6-digit `dropCode` & `pickupCode`, sets request `matched`, marks other `invited`/`offered` matches `rejected` |
| GET | /blind/hub/parcels | Hub staff (`403` else) | Returns array of `{ _id, partName, quantity, status }` for parcels assigned to caller in `accepted`/`dropped` |
| POST | /blind/hub/drop | Hub staff (`403` else) | Body: `{ code }` (6 digits). Marks matching `accepted` parcel `dropped`. Returns `{ partName, quantity }` |
| POST | /blind/hub/pickup | Hub staff (`403` else) | Body: `{ code }` (6 digits). Marks matching `dropped` parcel `completed` and sets request `fulfilled` (`fulfilledAt`). Returns `{ partName, quantity }` |

### Blind Match Demo Flow
1. `factory1@demo.com` posts an anonymous request for `Proximity Sensor M18` (`PRX-M18`, qty `2`).
2. `factory2@demo.com` (also `factory3`/`factory4`) opens **Blind Invites**, sees the coarse distance band and matching private stock, and submits an offer.
3. `factory1@demo.com` opens **View Anonymous Offers**, sees only `Holder-XXXX` offers (no identities), accepts one, and picks `supplier1@demo.com` (Jain Bearing House) as the hub.
4. `factory1@demo.com` sees the **pickup code**; `factory2@demo.com` sees the **drop code** and hub address.
5. `supplier1@demo.com` opens **Hub Desk**, confirms drop-off with the drop code, then confirms pickup with the pickup code. The request becomes `fulfilled`.

## Notifications (protected, user-scoped)
Users can **only** read or mark their own notifications (requests targeting another user's notification ID return `404`).

| Method | Route | Notes |
|---|---|---|
| GET | /notifications?unread=true&limit=30 | Returns `{ items, unreadCount }`, newest first (`limit` clamped 1..100). Each item: `_id, type, title, body, link, data, readAt, createdAt` |
| GET | /notifications/unread-count | Returns `{ unreadCount }` (lightweight endpoint for polling) |
| PATCH | /notifications/:id/read | Marks a single notification owned by the caller as read. Returns `{ item, unreadCount }` |
| POST | /notifications/read-all | Marks all unread notifications of the caller as read. Returns `{ unreadCount: 0 }` |

Notification `type` enum: `request_match`, `response_received`, `part_available`, `offer_received`, `offer_accepted`, `offer_rejected`, `part_at_hub`, `deal_completed`, `blind_invite`.

### Notification Privacy Rules
- `request_match` only runs for non-blind requests against `public` stock.
- `part_available` (watch mode when `watch: true`, `open`, last 7 days, within 50 km) only fires for `public` parts.
- When a `blind` part is added/uploaded/restocked, **no requester is ever notified**; if a matching request is also `blind`, a `BlindMatch` invite is created for the holder and only the holder receives `blind_invite`. Blind parts never trigger notifications for non-blind requests.
- Blind-flow notification text never contains the other party's name, phone, area, part id, stock total, or drop/pickup codes (`offer_accepted` names only the neutral broker hub and directs the holder to Blind Invites for the code).
- Notification failures are caught and logged server-side so primary requests, uploads, and offers never fail.

## Dashboard (public)
`GET /stats` returns `{ totalRequests, openRequests, fulfilledRequests, avgFirstResponseMinutes, estimatedHoursSaved, baselineHours }`.
`estimatedHoursSaved` is an estimate against an assumed baseline search time (default 48 h). Label it as an estimate in the UI.

## Demo logins (after `npm run seed`)
Password for all: `demo1234`. `factory1@demo.com` to `factory6@demo.com`, `supplier1@demo.com` to `supplier14@demo.com` spanning Central, West, East, North, South Nagpur and industrial belts (Hingna MIDC, Butibori MIDC, MIHAN, Kalmeshwar, Kamptee, Wadi, etc.).
- **Hub accounts (`isHub: true`):** `supplier1@demo.com` (Jain Bearing House, Hingna MIDC) and `supplier2@demo.com` (Gupta Industrial Traders, Gandhibagh).
- **Blind demo stock (`visibility: "blind"`):** `factory2@demo.com`, `factory3@demo.com`, and `factory4@demo.com` each hold private `PRX-M18` sensors and `6204-2RS` bearings (qty 4 to 10).
- `factory1` (Hingna MIDC) has one open critical public request and `factory4` (Kalamna Market) has one open high public request. Seed data is fake and coordinates are approximate.
