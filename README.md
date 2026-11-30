# SiteFlow — Construction & Real Estate Site ERP

<p align="center">
  <img src="frontend/assets/icon-transparent.png" alt="SiteFlow Logo" width="96" />
</p>

<p align="center">
  <strong>An all-in-one, role-based mobile &amp; web ERP for construction developers managing multiple active sites, unit inventory, bookings, legal documentation, field progress, labor, and materials.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React%20Native-0.88.1-61DAFB?logo=react&logoColor=white" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-Express%204-339933?logo=nodedotjs&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas%20%2B%20Mongoose%208-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
</p>

---

## Overview

Construction teams often juggle spreadsheets, paper muster rolls, scattered PDFs, and WhatsApp chats across multiple active projects. **SiteFlow** consolidates site operations, sales & CRM, accounting, and legal paperwork into a single mobile-first platform with **strict role-based access control (RBAC)** and an **offline-capable local data engine**.

### Highlights
- **Multi-Project & Site Portfolio** — Switch seamlessly across active construction sites with company-wide KPIs and per-site metrics.
- **Executive Dashboard** — Live booked value, collections, receivables, labor attendance rate, active construction phase, critical low-stock alerts, and quick-action shortcuts.
- **Sales & Interactive Unit Floor Plan** — Visual block/floor inventory grid (flats & shops) with status filters (`Available`, `Booked`, `Registered`, `Blocked`), unit measurements, and instant booking creation.
- **Bookings & Flexible Payment Plans** — Supports General, Down Payment, Semi-Down Payment, Installment schedules (6/12/24/36 months), and Construction-Linked Plans (CLP), with automated 10% Sale Agreement milestone alerts.
- **Receipts, Invoices & Gujarati Legal Drafts** — Auto-numbered payment receipts, `INV-YYYY-NNNN` tax invoices, and printable/shareable **27-page Gujarati Sale Agreements (Banakhat)** and **17-page Sale Deeds** populated directly from booking & KYC data (PAN/Aadhaar).
- **Leads CRM & Broker Commission Pipeline** — Track inquiries by source/interest/stage, convert leads into bookings, link deals to brokers, calculate 2% commissions automatically, and record/manage broker payouts.
- **Project Reports (PDF & Excel)** — Date-range filtered reports exporting bookings, payment history, invoices, leads, progress, attendance, stock movements, and documents to **PDF** and **`.xlsx`**.
- **Daily Progress & GPS Evidence** — Log work stages and completion percentages with camera photo/video capture, gallery uploads, and **tagged GPS coordinates** that open directly in Google Maps.
- **Labor Attendance & Workforce Management** — Manage masons/workers with daily wages, pause/reactivate status, and bulk daily muster roll (`Present`, `Half-Day`, `Leave`, `Absent`).
- **Material Stock & Low-Stock Alerts** — Track inward/outward stock movements, filter stock history, and trigger automatic low-stock reorder alerts.
- **Per-Site Document Vault & Dark Mode** — Categorized file storage (`Approval`, `Drawing`, `Legal`, `Finance`, `General`) with native sharing and full **Light / Dark** blueprint themes.

---

## Architecture & Monorepo Structure

```text
.
├── frontend/                   # Mobile & Web App (React Native + Expo SDK 58 + Expo Router)
│   ├── assets/                 # App icons, splash screens, brand logos
│   ├── src/
│   │   ├── app/                # Expo Router screens (dashboard, sites, sales, brokers, reports, progress, attendance, materials, workers, docs, login)
│   │   ├── components/         # Reusable UI, floor plan grid, attendance calendar, document preview, drawer
│   │   ├── constants/          # Theme tokens (light/dark), receipt artwork, brand assets
│   │   ├── context/            # Auth store, drawer state, theme context
│   │   ├── data/               # Pre-seeded unit inventory data
│   │   ├── services/           # API client (api.ts), offline AsyncStorage engine (localdb.ts), PDF & XLSX generators
│   │   ├── types/              # Shared TypeScript interfaces & DTOs
│   │   └── utils/              # Formatting (₹ Indian grouping), permissions, Gujarati legal document templates
│   ├── app.json                # Expo config & native permissions (Camera, Location, Media)
│   ├── eas.json                # EAS Build profiles (Android APK / AAB)
│   └── vercel.json             # Web deployment config
│
├── backend/                    # REST API Server (Node.js + Express + Mongoose + MongoDB Atlas)
│   ├── api/                    # Serverless entry point (Vercel)
│   ├── src/
│   │   ├── index.ts            # Express app setup, CORS, JSON parsing, error handling
│   │   ├── db.ts               # Mongoose MongoDB Atlas connection
│   │   ├── auth.ts             # JWT signing (7-day Bearer), requireAuth & requireRole middleware
│   │   ├── models.ts           # Mongoose schemas, indexes, timestamps
│   │   ├── routes.ts           # Role-guarded /api REST endpoints
│   │   ├── seed.ts             # Idempotent demo seeder (POST /api/seed/demo)
│   │   ├── util.ts             # Rounding, date helpers, Indian currency words
│   │   └── types.ts            # AuthUser & Express Request extensions
│   └── vercel.json             # Backend Vercel routing
│
├── LICENSE
└── README.md
```

### Offline-First & Live Backend Modes
The mobile app includes a typed local data engine ([frontend/src/services/localdb.ts](frontend/src/services/localdb.ts)) backed by `AsyncStorage` that mirrors the REST API contract:
- When `EXPO_PUBLIC_API_BASE_URL` is **empty**, the app runs completely offline using `localdb.ts`.
- When `EXPO_PUBLIC_API_BASE_URL` is **set**, [frontend/src/services/api.ts](frontend/src/services/api.ts) sends authenticated `Authorization: Bearer <token>` requests to the Express backend and automatically clears the session on `401`.

---

## Role-Based Access Control (RBAC)

SiteFlow enforces strict permissions across **4 staff roles** both in the UI and on backend routes:

| Module / Capability | `owner` | `office` | `supervisor` | `accountant` |
|---|:---:|:---:|:---:|:---:|
| **Company & Site Overview** | Full | Read | Read | Read |
| **Sites & Unit Inventory CRUD** | Full | Read | Read | Read |
| **Bookings, Leads & Buyer KYC** | Full | Read / Write | — | Read |
| **Payments, Receipts & Invoices** | Full | Read / Write | — | Read / Write |
| **Brokers & Commission Payouts** | Full | Read / Write | — | Read / Write |
| **Monthly Reports (PDF / Excel)** | Full | Read | — | Read |
| **Daily Progress & GPS Logs** | Full | Read / Write | Read / Write | — |
| **Workers & Labor Attendance** | Full | Read / Write | Read / Write | — |
| **Material Stock & Movements** | Full | Read / Write | Read / Write | — |
| **Site Document Vault** | Full | Read / Write | Read / Write | — |
| **Destructive Deletes** | Full | — | — | — |

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `20+` and **npm**
- **MongoDB Atlas** cluster (free M0 tier works) — or run the frontend in offline demo mode
- **Expo Go** (physical device) or **Android Studio Emulator** / **Xcode Simulator**

### 1. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```env
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/siteflow?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret
PORT=4000
```

Run the backend in development or production mode:

```bash
npm run dev         # ts-node-dev with hot reload on http://localhost:4000
npm run typecheck   # tsc --noEmit
npm run build       # compiles TypeScript to dist/
npm start           # runs compiled dist/index.js
```

### 2. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `frontend/.env` to match your target environment:

```env
# Web:              http://localhost:4000
# Android Emulator: http://10.0.2.2:4000
# Physical Device:  http://<YOUR_LAN_IP>:4000
# Production:       https://your-backend.vercel.app
EXPO_PUBLIC_API_BASE_URL=http://localhost:4000
```

Start Expo:

```bash
npx expo start      # press 'a' (Android), 'i' (iOS), or 'w' (Web)
```

### Demo Accounts
You can tap **“Load demo data & explore”** on the login screen (or trigger `POST /api/seed/demo`) to seed sample sites, inventory, workers, attendance, materials, bookings, and receipts.

| Role | Email | Password |
|---|---|---|
| **Owner** | `owner@siteflow.app` | `demo1234` |
| **Supervisor** | `supervisor@siteflow.app` | `demo1234` |
| **Office Staff** | `office@siteflow.app` | `demo1234` |
| **Accountant** | `accountant@siteflow.app` | `demo1234` |

---

## REST API Reference

All endpoints are served under `/api` (JSON) and guarded by `requireAuth` + `requireRole` (except `/api/auth/*` and `/api/seed/*`):

| Domain | Endpoints |
|---|---|
| **Auth** | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| **Seed** | `POST /seed`, `POST /seed/demo` |
| **Overview** | `GET /overview`, `GET /sites/:siteId/overview` |
| **Sites & Inventory** | `GET/POST /sites`, `PATCH/DELETE /sites/:id`, `GET/POST /sites/:siteId/inventory`, `PATCH/DELETE /inventory/:id`, `POST /sites/:siteId/import/inventory` |
| **Sales & Bookings** | `GET/POST /sites/:siteId/bookings`, `PATCH/DELETE /bookings/:id`, `GET/POST/PATCH/PUT /bookings/:id/contact` |
| **Payments & Receipts** | `GET /sites/:siteId/payments`, `GET/POST /bookings/:bookingId/payments`, `POST /payments/:id/reverse`, `DELETE /payments/:id/receipt`, `POST /receipt-serial` |
| **Invoices** | `GET/POST /sites/:siteId/invoices` |
| **Leads & Customers** | `GET/POST /sites/:siteId/customers`, `PATCH/DELETE /customers/:id` |
| **Brokers** | `GET/POST/PUT /brokers`, `GET/POST/PUT /sites/:siteId/brokers`, `PATCH/DELETE /brokers/:id` |
| **Reports** | `GET /sites/:siteId/monthly-report` |
| **Daily Progress** | `GET/POST /sites/:siteId/progress`, `PATCH/DELETE /sites/:siteId/progress/:id` |
| **Workers & Attendance** | `GET/POST /workers`, `PATCH/DELETE /workers/:id`, `GET/POST /sites/:siteId/attendance`, `POST /sites/:siteId/attendance/bulk` |
| **Materials** | `GET/POST /sites/:siteId/materials`, `PATCH/DELETE /materials/:id`, `POST /materials/:id/move` |
| **Documents** | `GET/POST /sites/:siteId/documents`, `GET /documents/:id/download`, `DELETE /documents/:id` |

---

## Building & Deployment

### Android APK / Production Build (EAS)
Configured via `frontend/eas.json`:

```bash
cd frontend
npx eas build -p android --profile preview      # Installable APK
npx eas build -p android --profile production   # Play Store AAB
```

### Vercel Deployment
Both `backend/` and `frontend/` include `vercel.json` configurations:
- **Backend:** Deploy `backend/` to Vercel with `MONGODB_URI` and `JWT_SECRET` set in Environment Variables.
- **Frontend Web:** Export static web bundle with `npx expo export --platform web` (or deploy `frontend/` to Vercel with `EXPO_PUBLIC_API_BASE_URL` pointing to your deployed backend URL).

---

## Tech Stack

- **Mobile & Web:** React Native `0.88.1`, React `19.3.0`, Expo `~58.0.25`, Expo Router `~58.0.33`, TypeScript, `expo-print`, `expo-sharing`, `expo-image-picker`, `expo-document-picker`, `expo-location`, `expo-secure-store`, `xlsx`
- **Backend:** Node.js `20+`, Express `^4.19.2`, Mongoose `^8.5.0`, MongoDB Atlas, `jsonwebtoken`, `bcryptjs`, `cors`

---

## License

Licensed under the terms of the [LICENSE](LICENSE) file in this repository.
