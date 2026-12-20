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
| GET | /parts/mine | my parts |
| POST | /parts | `name` required; `partNumber, category, quantity, condition (new/used/refurbished), price` |
| PUT | /parts/:id | any of the same fields |
| DELETE | /parts/:id | |
| POST | /parts/upload | multipart form-data, field name `file` (.xlsx, .xls or .csv). Returns `{ inserted, skipped }` |

Upload column names are flexible: name/part/item/description, part no/code/pn, qty/quantity/stock, rate/price, category, condition.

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
| POST | /requests | body: `partName` (required), `partNumber, quantity, urgency (low/medium/high/critical), neededBy (ISO date), note`. Returns `{ request, matches }`, where `matches` is up to 5 nearby in-stock parts found instantly |
| GET | /requests/mine | my requests, each with `responseCount` |
| GET | /requests/nearby?radius=50 | open requests from others near me, critical first. Each has `distanceKm`, `alreadyResponded`, and `requester` contact |
| GET | /requests/:id | `{ request, responses }`. The requester sees all responses (with supplier phone); a supplier only sees their own |
| POST | /requests/:id/respond | `partId (optional), note, price`. This is the "I have it" button. One response per supplier |
| PATCH | /requests/:id/status | requester only: `{ "status": "open" / "matched" / "fulfilled" / "cancelled" }` |

Contact buttons: use the supplier's `phone` for `tel:` and `https://wa.me/91<phone>` links.

## Dashboard (public)
`GET /stats` returns `{ totalRequests, openRequests, fulfilledRequests, avgFirstResponseMinutes, estimatedHoursSaved, baselineHours }`.
`estimatedHoursSaved` is an estimate against an assumed baseline search time (default 48 h). Label it as an estimate in the UI.

## Demo logins (after `npm run seed`)
Password for all: `demo1234`. `factory1@demo.com` to `factory6@demo.com`, `supplier1@demo.com` to `supplier14@demo.com` spanning Central, West, East, North, South Nagpur and industrial belts (Hingna MIDC, Butibori MIDC, MIHAN, Kalmeshwar, Kamptee, Wadi, etc.).
`factory1` (Hingna MIDC) has one open critical request and `factory4` (Kalamna Market) has one open high request. Seed data is fake and coordinates are approximate.
