# CloudWise – Cloud Service Model & Cost Advisor

A modern dark-navy & purple cloud management dashboard built for a college cloud computing hackathon. It helps evaluate **IaaS vs PaaS vs SaaS**, **Public / Private / Hybrid deployment models**, **monthly cost comparisons**, and **24-hour auto-scaling behavior**.

## Tech Stack (100% Free Tier — No Credit Card Required)
- **Next.js (App Router, JavaScript)**
- **Tailwind CSS v4**
- **Recharts** (interactive responsive charts)
- **Neon PostgreSQL** (`@neondatabase/serverless`)
- **Next.js Route Handlers** (`POST /api/estimate`, `GET /health`, `/api/scenarios`)
- **Vercel Hobby** (free deployment)

---

## Features Implemented
1. **Cloud Usage Dashboard (`/`)** — KPI summary cards, service model & deployment mix charts, recent saved scenarios table.
2. **Workload Input Form (`/advisor`)** — Users, 24-hour traffic profile (24 editable hourly points + shape presets), storage (GB), data-out (GB), OS-level control toggle, campus data residency toggle.
3. **Recommendation Engine (`src/lib/recommendations.js`)** — Transparent point-based rules recommending **IaaS / PaaS / SaaS** and **Public / Private / Hybrid Cloud** with plain-English reasoning for viva explanations.
4. **Monthly Cost Calculator (`src/lib/costCalculator.js`)** — Itemized comparison across On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise.
5. **24-Hour Auto-Scaling Simulator (`/simulator` & `/advisor`)** — Hourly traffic area chart, active instance bar chart, utilization metrics, and scale-out / scale-in event log.
6. **Saved Scenarios (`/scenarios`)** — Persisted in Neon PostgreSQL (`db/schema.sql`).
7. **Shareable Scenario URLs (`/share/[code]`)** — Unique short share code link loading a read-only report.
8. **Side-by-Side Scenario Comparison (`/compare`)** — Compare any two saved scenarios with cost delta cards, specs table, cost bar chart, and 24-hour traffic overlay.
9. **`POST /api/estimate`** — Stateless JSON estimation endpoint.
10. **`GET /health`** — Service health, Neon connectivity, and rate card status endpoint.

---

## Official ABES Cloud Rate Card & System Parameters
All official rates live in one central configuration file: [`src/config/rateCard.js`](src/config/rateCard.js).

- **Billing Month:** 30 days (720 hours), Currency: INR (`₹`)
- **IaaS Small:** ₹4/hr · 100 req/s | **Medium:** ₹8/hr · 200 req/s | **Large:** ₹16/hr · 400 req/s
- **Reserved IaaS:** 40% discount · charged for all 720 hours/month · same capacity as On-Demand IaaS
- **PaaS:** ₹6/hr per instance · 150 req/s · scales 1 instance at a time
- **SaaS:** ₹150/user/month · unlimited capacity
- **On-Premise:** ₹2,40,000 one-time (amortized over 36 months = ₹6,666.67/mo) + ₹3,000/mo power & maintenance · 400 req/s per server
- **Storage:** ₹2/GB/month | **Data Transfer Out:** ₹5/GB
- **Scaling:** 70% target utilization · min 1 instance/hour · 1-hour scale-up delay · `ceil(req/s / (capacity × 0.70))`
- **SLA Breach Detection:** Logged whenever incoming traffic exceeds 100% of currently serving capacity during the 1-hour scale-up delay.

All recommendation rules and formulas are documented in-app on **`/how-we-decide`**.

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Paste your free Neon PostgreSQL connection string into .env.local
#    DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require

# 4. Run db/schema.sql once in the Neon SQL Editor

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## API Reference

### `GET /health`
Checks server health, Neon DB connectivity, and whether the official rate card is loaded.

### `POST /api/estimate`
```json
{
  "users": 250,
  "traffic24h": [15,12,10,8,10,18,35,60,95,130,150,145,120,135,155,160,140,110,85,65,50,38,26,18],
  "storageGb": 100,
  "dataOutGb": 50,
  "osLevelControl": false,
  "campusDataRequired": false
}
```

### Scenarios API
- `GET /api/scenarios` — List all saved scenarios + dashboard aggregates
- `POST /api/scenarios` — Validate, compute server-side, save to Neon PostgreSQL
- `GET /api/scenarios/[id]` — Fetch by UUID or `share_code`
- `PATCH /api/scenarios/[id]` — Update name/description (and optionally re-estimate)
- `DELETE /api/scenarios/[id]` — Delete scenario

---

## Free Deployment on Vercel + Neon
1. Create a free project at **console.neon.tech** (no credit card).
2. Open the **SQL Editor** in Neon and run `db/schema.sql`.
3. Copy the pooled connection string (`DATABASE_URL`).
4. Push this repository to GitHub.
5. Import the repo into **vercel.com** (Hobby free plan).
6. Add environment variable `DATABASE_URL` in Vercel Project Settings.
7. Click **Deploy**.

---

## Viva-Friendly Architecture Guide
Every core algorithm lives in plain JavaScript under `src/lib/`:
- `src/config/rateCard.js` — Single source of truth for ABES Cloud rates & scaling rules.
- `src/lib/validation.js` — Input sanitization & error checking.
- `src/lib/recommendations.js` — Rule-based scoring for IaaS / PaaS / SaaS & deployment model.
- `src/lib/autoScaler.js` — Hour-by-hour scaling loop checking scale-out / scale-in thresholds & cooldown.
- `src/lib/costCalculator.js` — Formula-by-formula monthly billing for all 5 models.
- `src/lib/estimator.js` — Unified pipeline used by both the UI and API routes.
