# Backend integration notes

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and configure MySQL credentials plus a strong `JWT_SECRET`.
3. Ensure the configured MySQL database and the tables expected by the existing services are present.
4. Start with `npm run dev` or `npm start`; the API listens on port 5000 by default.
5. Health check: `GET /api/health`.
6. Login: `POST /api/auth/login`.
7. Food endpoints: `/api/food` (single canonical food router).
8. Donor dashboard: `GET /api/donor/dashboard` (JWT required).

The backend ZIP intentionally excludes `.env` because it can contain private credentials. Never commit your real `.env` file.
