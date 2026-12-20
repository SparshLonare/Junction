# PartFinder backend

Node + Express + MongoDB (Mongoose). API contract for the frontend is in `API.md`.

## Run it (PowerShell)
```powershell
cd backend
copy .env.example .env      # then open .env and fill MONGODB_URI and JWT_SECRET
npm install
npm run seed                # loads fake demo data
npm run dev                 # http://localhost:5000/api/health
```
In MongoDB Atlas: allow your IP under Network Access, and use the connection string in `MONGODB_URI`
(add `/partfinder` before the `?` so it uses a database named partfinder).
Frontend (Vite) can call the API directly, CORS is open for development.
