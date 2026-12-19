# DriveIQ

> **Smart Vehicle Ownership Tracker, EV vs ICE TCO Analytics & AI Maintenance Assistant**

DriveIQ is a modern, mobile-friendly web application (PWA-ready) that helps car and motorcycle owners track fuel/EV charging efficiency, monitor maintenance schedules with dual-trigger logic (KM vs time), simulate Total Cost of Ownership (ICE vs EV break-even point), and get AI-powered maintenance insights.

---

## Key Features

- **Multi-Vehicle Garage (ICE, Hybrid & EV)** — Manage cars and motorcycles in one dashboard with automatic unit switching (`L` / `km/L` vs `kWh` / `km/kWh`).
- **Accurate Full-to-Full Efficiency Engine** — Handles partial fills between full tanks without skewing `km/L` or `km/kWh` statistics, plus automatic **anomaly alerts** when efficiency drops ≥12% below baseline.
- **Smart Dual-Trigger Service Reminders** — Tracks intervals by **distance (KM) OR time (days)**, whichever hits first, and predicts the next due date using the driver's rolling average `km/day`.
- **Interactive ICE vs EV TCO Comparator** — Real-time sliders for annual distance, fuel price, electricity tariff, and purchase price with a cumulative cost curve and **break-even year** calculation.
- **AI Maintenance Analyst & Quick Log** — Powered by **Google Gemini API (Free Tier)** with server-side security and graceful local fallback (works 100% even without an API key).
- **Demo Mode + Firebase Sync** — Recruiter-friendly Demo Mode persisted in `localStorage`, plus seamless upgrade to **Firebase Auth + Cloud Firestore** with strict per-user security rules.

---

## Architecture

```mermaid
flowchart LR
    U[User / Browser / PWA] --> FE["Next.js 15 + Tailwind v4 + Recharts"]
    FE --> DEMO["Demo Mode (localStorage)"]
    FE --> FB["Firebase Auth + Firestore"]
    FE --> API["Next.js Server API Routes"]
    API --> AI["Google Gemini 2.0 Flash (Free Tier)"]
```

### Firestore Data Model

```text
users/{userId}
  └── vehicles/{vehicleId}
        ├── energyLogs/{logId}
        ├── expenseLogs/{logId}
        └── maintenanceRules/{ruleId}
```

Security rules are included in [`firestore.rules`](./firestore.rules) to enforce strict user isolation (`request.auth.uid == userId`).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Lucide Icons
- **Charts:** Recharts
- **Database & Auth:** Firebase (Cloud Firestore + Google Auth)
- **AI:** Google Gemini API (`@google/generative-ai`) with rule-based fallback
- **Validation & Testing:** Zod, Vitest

---

## Getting Started (Local)

### Prerequisites
- [Node.js LTS](https://nodejs.org/) (v20 or v22 recommended)
- Git

### 1. Install Dependencies
```bash
npm install
```

### 2. Run in Demo Mode (No API Key Required)
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). DriveIQ automatically loads realistic demo vehicles (**Toyota Avanza 1.5 G**, **Hyundai Ioniq 5**, and **Honda PCX 160**).

### 3. Enable Firebase & Gemini AI (Optional)
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Add your **Firebase** web app config (`NEXT_PUBLIC_FIREBASE_*`) from Firebase Console.
3. Deploy [`firestore.rules`](./firestore.rules) to your Firestore database.
4. Add your free **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey) into `GEMINI_API_KEY` (server-only, never use `NEXT_PUBLIC_`).

### 4. Run Tests & Type Check
```bash
npm test
npm run typecheck
npm run build
```

---

## Project Structure

```text
driveiq/
├── firestore.rules               # Per-user Firestore security rules
├── public/icon.svg               # PWA app icon
└── src/
    ├── app/
    │   ├── api/ai/
    │   │   ├── insight/route.ts  # Gemini AI maintenance analyst (+ local fallback)
    │   │   └── parse-log/route.ts# Natural-language Quick Log parser
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── manifest.ts           # PWA manifest
    │   └── page.tsx
    ├── components/
    │   ├── ai-insight-panel.tsx
    │   ├── driveiq-app.tsx
    │   ├── garage-provider.tsx   # Demo + Firebase state sync
    │   ├── logs-tab.tsx
    │   ├── maintenance-tab.tsx
    │   ├── overview-tab.tsx
    │   └── tco-comparator-tab.tsx
    └── lib/
        ├── calculations.ts       # Full-to-full, dual-trigger & TCO algorithms
        ├── calculations.test.ts  # Vitest unit tests
        ├── demo-data.ts          # Realistic Indonesian garage seed data
        ├── format.ts
        ├── types.ts
        ├── validation.ts         # Zod schemas
        └── firebase/
            ├── config.ts
            └── repository.ts
```

---

## Git Commit History (Learning Roadmap)

1. `chore: scaffold Next.js, TypeScript, Tailwind, and env template`
2. `feat: add TCO/efficiency calculation engine, validation, demo data, and GarageProvider`
3. `feat: add DriveIQ dashboard UI, charts, TCO comparator, and Gemini AI routes`
4. `docs: add portfolio README with architecture diagram and setup guide`
