# Pikud Ha'Oref Alert Email Bot — Implementation Plan

A Node.js bot that continuously polls the Pikud Ha'Oref (Israel Home Front Command) API for real-time missile/rocket alerts, filters for **South District** and **Central Israel** regions, and sends email notifications to `lovabaleuser917@gmail.com`.

## Architecture Overview

```mermaid
flowchart LR
    A["Pikud Ha'Oref API<br/>(alerts.json)"] -->|Poll every 5s| B["Alert Client"]
    B --> C["Region Filter"]
    C -->|South/Center alerts| D["Alert Tracker<br/>(dedup)"]
    D -->|New alerts only| E["Email Sender<br/>(Nodemailer + Gmail)"]
    E -->|SMTP| F["lovabaleuser917@gmail.com"]
```

## User Review Required

> [!IMPORTANT]
> **Gmail SMTP credentials needed.** The bot uses Nodemailer with Gmail SMTP. You will need to provide:
> 1. A Gmail account to **send from** (e.g. the same `lovabaleuser917@gmail.com` or a different one)
> 2. A **Gmail App Password** (not your regular Gmail password). Generate at: https://myaccount.google.com/apppasswords
>
> These go in the `.env` file as `SMTP_USER` and `SMTP_PASS`.

> [!NOTE]
> The Pikud Ha'Oref API requires specific HTTP headers (`Referer: https://www.oref.org.il/`, `X-Requested-With: XMLHttpRequest`) to return data. The bot handles this automatically.

---

## Proposed Changes

### Project Setup

#### [NEW] [package.json](file:///c:/Users/noamk/Desktop/alerts/package.json)
- Node.js project with dependencies: `node-fetch`, `nodemailer`, `dotenv`, `winston`
- Scripts: `start`, `dev`

#### [NEW] [.env.example](file:///c:/Users/noamk/Desktop/alerts/.env.example)
- Template for required environment variables

#### [NEW] [.gitignore](file:///c:/Users/noamk/Desktop/alerts/.gitignore)
- Ignore `node_modules`, `.env`, logs

---

### Core Modules

#### [NEW] [src/config.js](file:///c:/Users/noamk/Desktop/alerts/src/config.js)
Configuration module loading from `.env`:
- `POLL_INTERVAL_MS` — polling frequency (default: 5000ms)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` — Gmail SMTP credentials
- `EMAIL_TO` — recipient (default: `lovabaleuser917@gmail.com`)
- `EMAIL_FROM` — sender address
- `ALERT_COOLDOWN_MS` — minimum time between duplicate alert emails (default: 5 min)

#### [NEW] [src/alertClient.js](file:///c:/Users/noamk/Desktop/alerts/src/alertClient.js)
Pikud Ha'Oref API client:
- Polls `https://www.oref.org.il/WarningMessages/alert/alerts.json` with correct headers
- Handles BOM-prefixed UTF-8 responses (common from this API)
- Returns parsed JSON: `{ id, cat, title, data (array of city names), desc }`
- Retry logic with exponential backoff (2 retries)
- Graceful error handling for network/HTTP failures

#### [NEW] [src/regionFilter.js](file:///c:/Users/noamk/Desktop/alerts/src/regionFilter.js)
Filters alerts by region. Contains a curated list of cities/areas belonging to:

**South District:**
- אשקלון (Ashkelon), אשדוד (Ashdod), באר שבע (Be'er Sheva), שדרות, נתיבות, אופקים, קריית גת, ערד, דימונה, ירוחם, and surrounding areas

**Center (Gush Dan + surrounding):**
- תל אביב, רמת גן, גבעתיים, בני ברק, חולון, בת ים, ראשון לציון, פתח תקווה, רחובות (Rehovot), יבנה (Yavne), בן זכאי (Ben Zakay), בניה (Bnaya), ראש העין, כפר סבא, רעננה, הרצליה, נתניה, לוד, רמלה, and surrounding areas

The filter checks if any city in the alert's `data` array matches the monitored cities list. Uses Hebrew names as returned by the API, with normalization (strip parentheses/quotes).

#### [NEW] [src/alertTracker.js](file:///c:/Users/noamk/Desktop/alerts/src/alertTracker.js)
Prevents duplicate email notifications:
- Tracks alert IDs (`id` field from API) with timestamps
- Configurable cooldown window (default: 5 min)
- Auto-cleans old entries to prevent memory growth

#### [NEW] [src/emailSender.js](file:///c:/Users/noamk/Desktop/alerts/src/emailSender.js)
Email sending via Nodemailer:
- Configures Gmail SMTP transport (`smtp.gmail.com:587` with TLS)
- Sends HTML-formatted emails with:
  - Alert type (rocket fire, etc.) as subject
  - Cities affected, region, timestamp
  - Alert description/instructions
- Connection verification on startup

#### [NEW] [src/logger.js](file:///c:/Users/noamk/Desktop/alerts/src/logger.js)
Winston-based structured logger:
- Console + file output
- Timestamps, log levels

#### [NEW] [src/index.js](file:///c:/Users/noamk/Desktop/alerts/src/index.js)
Main entry point — orchestrates the polling loop:
1. Load config and initialize all modules
2. Verify SMTP connection
3. Start polling loop (every 5s):
   - Fetch live alerts from API
   - Filter for South/Center regions
   - Check deduplication tracker
   - Send email for new matching alerts
4. Graceful shutdown on SIGINT/SIGTERM

---

## API Details (from RedAlert repo research)

| Endpoint | URL |
|---|---|
| Live Alerts | `https://www.oref.org.il/WarningMessages/alert/alerts.json` |
| Alert History | `https://www.oref.org.il/WarningMessages/alert/History/AlertsHistory.json` |

**Required HTTP Headers:**
```
User-Agent: Mozilla/5.0 ...
Referer: https://www.oref.org.il/
X-Requested-With: XMLHttpRequest
Accept: application/json
```

**Live Alert JSON Response:**
```json
{
  "id": "133456789012345678",
  "cat": "1",
  "title": "ירי רקטות וטילים",
  "data": ["אשקלון", "שדרות - ספר", "אשקלון - דרום"],
  "desc": "היכנסו למרחב המוגן ושהו בו 10 דקות"
}
```

When no alerts are active, the endpoint returns an empty body or empty JSON.

---

## Verification Plan

### Automated Tests

There are no existing tests in this project (greenfield). We will verify through:

1. **Dry-run test script** — `node src/index.js` with mock env variables to confirm the bot starts, connects to SMTP, and polls the API without crashing
2. **Unit test for region filter**: `node test/regionFilter.test.js` — tests city matching, normalization, edge cases

### Manual Verification

1. **Start the bot**: `npm start` and observe console logs showing:
   - ✅ Config loaded
   - ✅ SMTP connection verified  
   - ✅ Polling started (logs each poll cycle)
2. **Trigger a test**: Send a test email by setting `SEND_TEST_EMAIL=true` in `.env`, then run `npm start`. Verify the test email arrives at `lovabaleuser917@gmail.com`.
3. **Live alert response**: When a real alert fires in South/Center Israel, the bot should send an email within seconds. (This depends on actual alerts occurring, which we obviously can't trigger.)

> [!TIP]
> The bot includes a `--test` CLI flag that sends a sample alert email on startup so you can verify the email pipeline without waiting for a real alert.
