# Cryptocurrency Tracker

A full-stack cryptocurrency portfolio tracker, market analysis dashboard, price alert monitor, and crypto news aggregator built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Chart.js**, **Firebase (Auth & Firestore Spark Plan)**, and the **CoinGecko Demo API** — designed to run entirely on free tiers (**Firebase Spark**, **CoinGecko Demo**, **Vercel Hobby**, and **cron-job.org**).

> **Disclaimer:** Market indicators (moving averages, RSI) and portfolio analytics are provided for informational purposes only and are **not financial advice**. Market data is powered by [CoinGecko](https://www.coingecko.com).

---

## Features

- **Authentication & Security**
  - Google Sign-In and Email/Password authentication (with sign-up and password reset) powered by Firebase Auth.
  - Protected dashboard routes, responsive desktop sidebar + mobile drawer, and persistent Light/Dark mode.
  - Strict Firestore security rules: users can read only their own documents; all mutations pass through server-side Next.js API routes validated with **Zod** and Firebase Admin SDK token verification.
  - Shared cache documents (`cache/**`) are strictly server-only — never writable by clients.
- **Portfolio Tracker (USD)**
  - Search the top 250 cryptocurrencies instantaneously from cache, with an on-demand CoinGecko `/search` fallback for other coins.
  - Add, edit, and delete `buy` and `sell` transactions with client- and server-side validation that blocks selling more than held across your full chronological transaction history.
  - Average-cost accounting for holdings, cost basis, average cost, unrealized P&L ($ and %), realized P&L ($), and 24-hour portfolio change.
  - Interactive **Allocation Doughnut** chart and **7-Day Holdings Value** chart (powered by cached CoinGecko sparklines with zero extra API calls).
  - Unit-tested portfolio accounting engine (`Vitest`).
- **Market Analysis**
  - Global market stats bar: Total Market Cap, 24h change, 24h Global Volume, and BTC/ETH Dominance.
  - Searchable, sortable Top 250 market table with **All**, **Top Gainers**, **Top Losers**, and personal **Watchlist** tabs.
  - Dedicated Coin Detail pages (`/coins/[id]`) featuring `7D / 30D / 90D` price charts, toggleable **7-day & 30-day Simple Moving Averages (SMA)**, and a **14-day Wilder RSI** sub-chart with 30/70 reference bands — fetched with extra historical warmup days so every indicator is accurate from day 1 of the chart.
- **Price Alerts**
  - Create above/below USD price alerts for any tracked coin.
  - Protected `/api/cron/check-alerts` endpoint secured with `CRON_SECRET` and powered by Firebase Admin SDK for scheduled polling every 15 minutes via `cron-job.org`.
  - Single-trigger alerts that record triggered price/time and can be re-armed at any time, paired with live in-app notifications and optional Browser Notifications while the app is open.
- **Crypto News**
  - Server-side RSS aggregator merging live headlines from **CoinDesk** (`https://www.coindesk.com/arc/outboundfeeds/rss/`), **Cointelegraph** (`https://cointelegraph.com/rss`), and **Decrypt** (`https://decrypt.co/feed`), cached 15 minutes in Firestore, displaying headline, source, timestamp, and link only, with coin-name and publisher filtering.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, Lucide Icons |
| Charts | Chart.js & `react-chartjs-2` |
| Auth & Database | Firebase Authentication & Cloud Firestore (free Spark plan), Firebase Admin SDK |
| Validation | Zod (shared client & server schemas) |
| Market Data | CoinGecko Demo API (server-side only) |
| News Feeds | `rss-parser` (CoinDesk, Cointelegraph, Decrypt) |
| Testing | Vitest |
| Hosting & Cron | Vercel Free (Hobby) tier + `cron-job.org` |

---

## CoinGecko Quota & Caching Architecture

CoinGecko's free Demo tier provides **10,000 API calls per month** (all requests, including errors, count toward quota). This app is architected to stay comfortably within quota even with multiple users and a 15-minute alert cron job:

- **Server-only calls**: `COINGECKO_API_KEY` is never exposed to the browser and is sent strictly from Next.js server routes via the `x-cg-demo-api-key` header.
- **Shared Firestore cache**: All users and `/api/cron/check-alerts` read from the same Firestore `cache/*` documents:
  - Top 250 markets (`/coins/markets?per_page=250&sparkline=true`): **5 minutes** (`cache/markets_top250`)
  - Non-top-250 held/watchlisted/alerted coins (batched into **one** extra `/coins/markets?ids=...` call): **5 minutes** (`cache/markets_extra`)
  - Global market stats (`/global`): **15 minutes** (`cache/global`)
  - Coin historical charts (single `days=135` daily call serving 7D, 30D, and 90D views + 45-day indicator warmup): **1 hour** (`cache/chart_{coinId}`)
  - Merged RSS news feed: **15 minutes** (`cache/news_feed`)
- **Stale-on-error fallback**: If CoinGecko returns `429` (rate limit), times out, or encounters an error, the server serves the most recent cached Firestore snapshot along with a `"Showing cached market data · Last updated ..."` banner.
- **Monthly API call counter**: Every outbound CoinGecko call atomically increments `cache/api_usage_YYYY-MM` in Firestore (`FieldValue.increment(1)`), with an automatic safety cap at `9,950 / 10,000` calls to prevent hard overages and a live `Monthly CoinGecko calls: X / 10,000` readout in the dashboard footer.

---

## Project Structure

```text
Cryptocurrency-Tracker/
├── firestore.rules               # Firestore security rules (owner read-only, server-only cache)
├── firestore.indexes.json        # Firestore collection-group index for alerts.status
├── .env.example                  # Environment variable template
├── next.config.ts                # Next.js configuration & remote image hosts
├── vitest.config.mts             # Vitest test configuration
└── src/
    ├── app/
    │   ├── (auth)/               # /login and /signup pages
    │   ├── (dashboard)/          # Auth-guarded pages: /portfolio, /markets, /coins/[id], /alerts, /news
    │   └── api/                  # Server routes: coins/*, portfolio/*, watchlist, alerts, cron, news, health, usage
    ├── components/               # Modular UI components (auth, layout, portfolio, markets, coin, alerts, news, ui)
    ├── contexts/                 # AuthContext, ThemeContext (dark mode) & NotificationsContext (live onSnapshot)
    └── lib/
        ├── alerts/               # Alert trigger evaluation, constant-time CRON_SECRET verifier & unit tests
        ├── calculations/         # Pure average-cost portfolio math, SMA/RSI indicators & Vitest unit tests
        ├── coingecko/            # Server-only CoinGecko client, monthly counter & Firestore caching layer
        ├── firebase/             # Firebase Web SDK, Firebase Admin SDK & Bearer token verification
        ├── rss/                  # RSS feed merging, coin filtering, 15-min caching & unit tests
        ├── types/                # Shared TypeScript models
        └── validation/           # Shared Zod schemas & unit tests
```

---

## Local Development Setup

### Prerequisites
- **Node.js 20+** and **npm 10+**
- A free **Firebase** account (Spark plan)
- A free **CoinGecko Demo API** key

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd Cryptocurrency-Tracker
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Follow the setup sections below to populate every variable in `.env.local`. Never commit `.env.local` to version control.

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You can verify that all server environment groups are detected (booleans only, no secrets exposed) at `http://localhost:3000/api/health`.

---

## Step-by-Step Service Setup

### 1. Firebase Setup (Free Spark Plan)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add project** (keep the free **Spark** plan).
2. **Enable Authentication**:
   - Navigate to **Build → Authentication → Get started**.
   - Under **Sign-in method**, enable **Email/Password**.
   - Enable **Google**, choose a project support email, and click **Save**.
3. **Create Cloud Firestore**:
   - Navigate to **Build → Firestore Database → Create database**.
   - Select your preferred region and start in **Production mode**.
4. **Publish Security Rules**:
   - Open **Firestore Database → Rules**.
   - Paste the contents of [`firestore.rules`](./firestore.rules) and click **Publish**.
5. **Optional — Create the Collection-Group Index for Price Alerts (Recommended for Scale)**:
   - `/api/cron/check-alerts` works out of the box (automatically falling back to an unfiltered `collectionGroup("alerts")` scan if no index exists), and automatically uses the indexed query once created:
   - Open **Firestore Database → Indexes → Single field**.
   - Click **Add exemption**, set Collection ID to `alerts`, Field path to `status`, and enable **Collection group** (Ascending).
   - *(Alternatively, with the Firebase CLI, run `firebase deploy --only firestore:rules,firestore:indexes` using [`firestore.indexes.json`](./firestore.indexes.json).)*
6. **Get Web SDK Keys (`NEXT_PUBLIC_FIREBASE_*`)**:
   - Open **Project Settings (gear icon) → General → Your apps**.
   - Click the Web icon **`</>`**, register your app, and copy the 6 config fields (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) into `.env.local`.
7. **Get Admin SDK Credentials (`FIREBASE_*`)**:
   - Open **Project Settings → Service accounts → Firebase Admin SDK**.
   - Click **Generate new private key** to download the JSON credentials file (store it outside this repository).
   - Copy `"project_id"` → `FIREBASE_PROJECT_ID`, `"client_email"` → `FIREBASE_CLIENT_EMAIL`, and `"private_key"` → `FIREBASE_PRIVATE_KEY` (keep double quotes and literal `\n` characters on a single line).

---

### 2. CoinGecko Demo API Setup (Free — 10,000 Calls/Month)

1. Sign up or log in at the [CoinGecko Developer Dashboard](https://www.coingecko.com/en/developers/dashboard).
2. Ensure you are on the free **Demo** plan (no credit card required).
3. Click **+ Add New Key**, give it a name (e.g., `cryptocurrency-tracker`), and copy the generated `CG-...` key.
4. Set `COINGECKO_API_KEY=<your-key>` in `.env.local`.

---

### 3. Vercel Deployment Setup (Free Hobby Tier)

1. Push your repository to GitHub, GitLab, or Bitbucket.
2. Go to [vercel.com](https://vercel.com/) → **Add New → Project** and import your repository.
3. In **Environment Variables**, add every key from `.env.example`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY` *(paste the full private key value including `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----`)*
   - `COINGECKO_API_KEY`
   - `CRON_SECRET` *(generate via `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`, and use the exact same secret in `cron-job.org`)*
4. Click **Deploy**.
5. **Add your Vercel domain to Firebase Authorized Domains** (required for Google Sign-In in production):
   - In Firebase Console → **Authentication → Settings → Authorized domains** → **Add domain** → add `<your-project>.vercel.app` (and your custom domain if applicable).

---

### 4. cron-job.org Setup (Free 15-Minute Price Alert Checks)

1. Create a free account at [cron-job.org](https://cron-job.org/).
2. Click **Create cronjob**:
   - **Title**: `Cryptocurrency Tracker - Check Price Alerts`
   - **URL**: `https://<your-project>.vercel.app/api/cron/check-alerts`
   - **Execution schedule**: Every **15 minutes** (`*/15 * * * *`)
3. Open the **Advanced** tab:
   - **Request method**: `GET` (or `POST`)
   - **Headers**: Add a custom header:
     - Key: `Authorization`
     - Value: `Bearer <your-CRON_SECRET>`
   - **Request timeout**: `30` seconds
4. Click **Test Run** to verify a `200 OK` JSON response (`{ checked, triggered, ... }`), then **Create** to enable the schedule.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server at `http://localhost:3000` |
| `npm run build` | Build optimized production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint across the project |
| `npm test` | Run all Vitest unit tests once |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Testing

Run the Vitest unit test suite (27 tests across 5 files):

```bash
npm test
```

Coverage includes:
- `src/lib/calculations/portfolio.test.ts` — Average-cost accounting, weighted buys, partial/full sells, re-entry cost basis reset, oversell blocking (including out-of-order dates and floating-point precision), 24h change, allocation %, and 7-day sparkline alignment.
- `src/lib/calculations/indicators.test.ts` — 7D/30D SMA, 14D Wilder RSI boundary/smoothing cases, and day-1 warmup verification on 7/30/90-day windows.
- `src/lib/alerts/evaluate.test.ts` — Above/below threshold triggering, notification formatting, and constant-time `CRON_SECRET` Bearer verification.
- `src/lib/rss/feeds.test.ts` — URL sanitization/UTM stripping, headline deduplication & chronological sorting, and coin-name filtering without false ticker matches.
- `src/lib/validation/schemas.test.ts` — Client/server Zod schemas for auth, transactions, and price alerts.

---

## API Routes Reference

| Route | Auth | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Returns non-secret booleans indicating configured env groups |
| `GET /api/usage` | Firebase ID Token | Current month's CoinGecko API call counter |
| `GET /api/coins/markets` | Firebase ID Token | Top 250 coins + batched `extraIds` (5-min Firestore cache) |
| `GET /api/coins/search` | Firebase ID Token | Local Top 250 search + optional cached `/search` fallback |
| `GET /api/coins/global` | Firebase ID Token | Total market cap, 24h volume & BTC/ETH dominance (15-min cache) |
| `GET /api/coins/[id]/chart` | Firebase ID Token | 7/30/90-day prices + warmed-up SMA-7, SMA-30 & RSI-14 (1-hr cache) |
| `GET, POST /api/portfolio/transactions` | Firebase ID Token | List & create transactions (blocks overselling) |
| `PATCH, DELETE /api/portfolio/transactions/[id]` | Firebase ID Token | Edit & delete transactions (validates full chronological history) |
| `GET, POST, DELETE /api/watchlist` | Firebase ID Token | Manage user's coin watchlist |
| `GET, POST /api/alerts` | Firebase ID Token | List & create price alerts |
| `PATCH, DELETE /api/alerts/[id]` | Firebase ID Token | Edit, re-arm, or delete a price alert |
| `PATCH, DELETE /api/notifications/[id]` | Firebase ID Token | Mark notification(s) as read or delete |
| `GET, POST /api/cron/check-alerts` | `Bearer CRON_SECRET` | Evaluates active alerts across all users using cached prices |
| `GET /api/news` | Firebase ID Token | Merged CoinDesk, Cointelegraph & Decrypt RSS headlines (15-min cache) |

---

## Known Limitations

1. **API Quota & Update Cadence**: Prices are cached for 5 minutes and price alerts are evaluated every 15 minutes via `cron-job.org` to stay well inside CoinGecko's free 10,000 calls/month Demo quota and Vercel's free tier. Brief intraday price spikes occurring between cron runs will not trigger alerts.
2. **Historical Depth**: CoinGecko's Demo API restricts historical chart data to the past 365 days; this app fetches 135 daily points per coin to cover 7/30/90-day windows plus indicator warmup.
3. **7-Day Portfolio Chart Approximation**: The portfolio 7-day line chart plots the trailing 7-day value of your **current** holdings quantities using CoinGecko's hourly sparklines rather than reconstructing day-by-day historical share balances across past trades.
4. **Average Cost Accounting Only**: Realized and unrealized P&L strictly use the **average cost method** in **USD** (FIFO, LIFO, HIFO, transaction fees, and multi-currency fiat conversion are out of scope for the MVP).
5. **Browser Notifications Require an Open Tab**: Desktop browser alerts use the standard Web Notifications API triggered by live Firestore listeners while the app is open — background push notifications (FCM / service workers) and email/SMS delivery are not included on the Spark free-tier MVP.
6. **RSS News Feed Availability & Filtering**: News aggregation relies on public RSS feeds from CoinDesk, Cointelegraph, and Decrypt. Coin filtering performs case-insensitive headline matching and does not index full article bodies.
7. **Manual Transaction Entry Only**: Exchange API connections, on-chain wallet syncing, order execution, payments, and AI price predictions are intentionally out of scope.
8. **Firestore Spark Limits**: Heavy concurrent usage is subject to Firebase Spark free-tier daily read/write quotas (50k reads / 20k writes per day) and Firestore's 1 MiB per-document limit (mitigated by storing a lean coin projection in `cache/markets_top250`).

---

## Attribution

- Cryptocurrency prices, market capitalizations, sparklines, global stats, and historical chart data are provided by **[Data by CoinGecko](https://www.coingecko.com)**.
- News headlines link directly to their respective publishers (**CoinDesk**, **Cointelegraph**, and **Decrypt**).
