# SiteFlow — Construction Site ERP

An internal, staff-only ERP for a construction company that runs **many sites/projects** at once.
Manage sites, daily progress, materials & stock, worker attendance, unit bookings & payments,
auto-numbered tax invoices with printable legal drafts, a per-site document vault, and a
company-wide dashboard.

Monorepo:

```
.
├── App.tsx, index.ts, src/     # Mobile app — React Native + Expo (SDK 57) + TypeScript (strict)
├── server/                     # Backend — Node 20 + Express + Mongoose + MongoDB Atlas
└── README.md
```

Roles: **owner | supervisor | office | accountant**
Conventions: money = plain numbers (2-dp rounded, ₹ Indian grouping), dates = `YYYY-MM-DD`, timestamps = ISO.

---

## Mobile app (`/`)

Built with Expo Router-free navigation: `@react-navigation/native` + bottom-tabs + native-stack.
Bottom tabs: **Home · Sites · Progress · Attendance · Materials · Sales · Workers · Docs**.

### Offline-first data layer
The app ships with a fully-typed **local data engine** (`src/localdb.ts`) that implements the exact
same REST contract as the backend and persists to `AsyncStorage`. This means the app is 100%
functional with **no server running** (perfect for the web demo).

To point the app at the real backend instead, set an env var before starting Expo:

```bash
# .env  (mobile, at repo root)
EXPO_PUBLIC_API_BASE_URL=https://your-api-host.com
```

When `EXPO_PUBLIC_API_BASE_URL` is empty the local engine is used; when set, `src/api.ts` performs
real `fetch` calls with the `Authorization: Bearer <token>` header and auto-logs-out on 401.

### Run

```bash
npm install         # or: bun install
npx expo start      # press w (web), i (iOS), a (Android)
```

### Demo login
On the login screen tap **“Load demo data & explore”** (seeds 3 sites, 12 workers, 30 days of
progress + attendance, 6 materials with transactions, 5 bookings with payments, 1 invoice) and
signs you in as the owner. Manual demo accounts (password `demo1234`):

| Role       | Email                     |
|------------|---------------------------|
| owner      | owner@siteflow.app        |
| supervisor | supervisor@siteflow.app   |
| office     | office@siteflow.app       |
| accountant | accountant@siteflow.app   |

### Build / typecheck

```bash
npx tsc --noEmit            # strict, passes clean
npx expo export --platform all
```

---

## Backend (`server/`)

Node 20 + Express + Mongoose (MongoDB Atlas). JWT auth (7-day Bearer token) + bcryptjs hashing.

### Structure
```
server/src/
├── index.ts     # express app, CORS, JSON, error handler, boot
├── db.ts        # mongoose connection (MONGODB_URI)
├── auth.ts      # signJWT + requireAuth + requireRole
├── models.ts    # all Mongoose models (timestamps, indexes)
├── routes.ts    # every /api route, validated + role-guarded
├── seed.ts      # POST /seed/demo (idempotent)
├── util.ts      # round2, todayStr, amountInWords (Indian system)
└── types.ts     # shared enums + AuthUser + Express req.user
```

### Env

```bash
# server/.env
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/siteflow?retryWrites=true&w=majority
JWT_SECRET=change-this-to-a-long-random-secret
PORT=4000
```

### Atlas setup
1. Create a free cluster at https://www.mongodb.com/atlas.
2. **Database Access** → add a user (username + password).
3. **Network Access** → allow your IP (or `0.0.0.0/0` for dev).
4. **Connect → Drivers** → copy the connection string into `MONGODB_URI` (add a db name, e.g. `/siteflow`).

### Run

```bash
cd server
npm install          # or: bun install
cp .env.example .env # fill in MONGODB_URI + JWT_SECRET
npm run dev          # ts-node-dev, http://localhost:4000
# production:
npm run build && npm start
npm run typecheck    # tsc --noEmit, passes clean
```

### API (all JSON, under `/api`; auth-guarded except `/auth/*` and `/health`)

| Area        | Endpoints |
|-------------|-----------|
| Auth        | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Seed        | `POST /seed/demo` |
| Sites       | `GET/POST /sites`, `PATCH/DELETE /sites/:id` (`?force=1` cascade) |
| Workers     | `GET /workers?siteId=&activeOnly=1`, `POST /workers`, `PATCH/DELETE /workers/:id` |
| Progress    | `GET/POST /sites/:siteId/progress` |
| Attendance  | `GET /sites/:siteId/attendance?date=`, `POST /sites/:siteId/attendance`, `POST /sites/:siteId/attendance/bulk` |
| Materials   | `GET/POST /sites/:siteId/materials`, `PATCH/DELETE /materials/:id`, `POST /materials/:id/move` |
| Sales       | `GET/POST /sites/:siteId/bookings`, `PATCH/DELETE /bookings/:id`, `GET/POST /bookings/:id/payments` |
| Invoices    | `GET /sites/:siteId/invoices`, `POST /sites/:siteId/invoices` (auto `INV-YYYY-NNNN`) |
| Documents   | `GET/POST /sites/:siteId/documents`, `GET /documents/:id/download`, `DELETE /documents/:id` |
| Overview    | `GET /overview` (company KPIs), `GET /sites/:siteId/overview` (site KPIs, aggregation pipelines) |

**Write-route roles** (owner can do everything):
supervisor → progress / attendance / materials; office → bookings / documents / materials;
accountant → invoices / payments / bookings.

---

## Design
Light **glassmorphism**: airy gradient background (`#EAF4FF → #F7FAFD`), translucent white cards
(`rgba(255,255,255,0.72)`), soft shadows, 16–20px radii. Accent ocean blue `#0284C7`,
success `#059669`, danger `#DC2626`. Pull-to-refresh, skeletons, empty/error states, and
haptics on attendance taps throughout.
