# Twilio Time-Based Call Routing Demo

> **⚠️ DISCLAIMER**
> **This repository is for demonstration purposes only. It is not maintained, not officially supported, and is not endorsed by Twilio in any capacity. It is provided as-is with no warranty or guarantee of any kind. Do not use this in a production environment.**

---

A demo application that routes incoming Twilio calls to either an AI voice agent or a staff forwarding number based on configurable time windows. Configuration is stored in Twilio Sync and the UI is hosted as a Twilio Serverless asset.

---

## How It Works

When a call comes in to your Twilio number:

1. The `/voice` function fetches your configured staff bypass hours and forwarding number from a Twilio Sync Map
2. If the current time falls within the configured window, the caller hears a message saying they'll be forwarded to staff
3. Outside that window, the caller hears a message saying they'll be connected to the AI voice agent
4. Every call is logged to a Twilio Sync List and displayed in real time in the UI via the Twilio Sync JS SDK

---

## Prerequisites

- [Node.js](https://nodejs.org) v22 (required by the Twilio Serverless plugin — see note below)
- [Twilio CLI](https://www.twilio.com/docs/twilio-cli/quickstart) installed and authenticated
- A Twilio account with a phone number

> **Node version note:** The Twilio Serverless CLI plugin requires Node 20 or 22. If you're running a newer version, install Node 22 via [nvm](https://github.com/nvm-sh/nvm):
> ```bash
> curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
> nvm install 22
> nvm use 22
> ```

---

## Step 1 — Install the Twilio Serverless CLI Plugin

```bash
twilio plugins:install @twilio-labs/plugin-serverless
```

---

## Step 2 — Create a Twilio Sync Service

1. Go to [Twilio Console → Sync → Services](https://console.twilio.com/us1/develop/sync/services)
2. Click **Create new Service**
3. Give it a name (e.g. `call-routing`)
4. Copy the **Service SID** — it starts with `IS...`

---

## Step 3 — Create a Twilio API Key

The API Key is used to issue short-lived access tokens so the browser can subscribe to the Sync List for real-time call log updates.

1. Go to [Twilio Console → Account → API Keys](https://console.twilio.com/us1/account/keys-credentials/api-keys)
2. Click **Create API Key**
3. Choose **Standard** type, give it a name
4. Copy both the **SID** (`SK...`) and the **Secret** — the secret is only shown once

---

## Step 4 — Configure Environment Variables

Copy the example file:

```bash
cp .env.example .env
```

Then open `.env` and fill in your values:

```env
ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx   # Twilio Console → Account Info
AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx       # Twilio Console → Account Info
SYNC_SERVICE_SID=ISxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx  # From Step 2
TWILIO_API_KEY=SKxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx    # From Step 3 (SID)
TWILIO_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx   # From Step 3 (Secret)
```

---

## Step 5 — Authenticate the Twilio CLI

If you haven't already set up a CLI profile for this account:

```bash
twilio profiles:create --profile my-profile
```

When prompted, enter your Account SID and Auth Token. Then make it active:

```bash
twilio profiles:use my-profile
```

---

## Step 6 — Install Dependencies and Deploy

```bash
# Install client dependencies
npm run install:all

# Build the React app and deploy everything to Twilio Serverless
npm run build
twilio serverless:deploy
```

After deploying you'll see output like:

```
functions
public /calls             https://your-service-1234-dev.twil.io/calls
public /calls-clear       https://your-service-1234-dev.twil.io/calls-clear
public /calls-test        https://your-service-1234-dev.twil.io/calls-test
public /config            https://your-service-1234-dev.twil.io/config
public /config-forwarding https://your-service-1234-dev.twil.io/config-forwarding
public /config-hours      https://your-service-1234-dev.twil.io/config-hours
public /sync-token        https://your-service-1234-dev.twil.io/sync-token
public /voice             https://your-service-1234-dev.twil.io/voice

assets
public /index.html        https://your-service-1234-dev.twil.io/index.html
```

---

## Step 7 — Configure Your Twilio Phone Number

1. Go to [Twilio Console → Phone Numbers](https://console.twilio.com/us1/develop/phone-numbers/manage/incoming)
2. Click your phone number
3. Under **Voice Configuration → A call comes in**, set:
   - **Webhook** → `https://your-service-1234-dev.twil.io/voice`
   - Method: **HTTP POST**
4. Save

---

## Using the UI

Open `https://your-service-1234-dev.twil.io/index.html` in your browser.

### Staff Bypass Hours
Configure the time window during which calls are routed to staff instead of the AI agent:
- **Start / End Time** — the bypass window (e.g. 2:00 PM – 4:00 PM)
- **Timezone** — the timezone these hours apply in
- **Active Days** — which days of the week the bypass is active
- **Enable staff bypass routing** — master on/off switch; uncheck to send all calls to AI without changing the schedule

### Staff Forwarding Number
The phone number and label announced to callers when the bypass is active (e.g. `+15551234567` / `Main Office`).

### Live Status Panel
Shows whether the AI agent or staff bypass is currently active based on the current time, and displays the webhook URL to use for your Twilio phone number.

### Call Log
Real-time log of all incoming calls showing the caller number, timestamp, and routing decision (AI or Staff). Updates live via the Twilio Sync SDK without polling.

- **Simulate AI / Simulate Staff** — fire a test call event to verify the live log is working
- **Clear Logs** — removes all entries from the log

---

## Local Development

To develop the client and server separately:

```bash
# Terminal 1 — run the Twilio Serverless functions locally (port 3000)
twilio serverless:start

# Terminal 2 — run the Vite dev server (port 5173, proxies /api calls to port 3000)
npm run dev --prefix client
```

Open `http://localhost:5173` in your browser. The Vite dev server proxies all function calls (`/config`, `/voice`, `/calls`, `/sync-token`, etc.) to the local serverless runtime on port 3000.

> **Note:** `twilio serverless:start` reads your `.env` file automatically.

---

## Project Structure

```
time-based-call-routing/
  .env                    # Your credentials (never committed)
  .env.example            # Template — copy to .env and fill in values
  package.json            # Serverless service manifest + build scripts
  functions/
    voice.js              # Incoming call webhook — routing logic + TwiML
    config.js             # GET config (hours + forwarding) from Sync Map
    config-hours.js       # POST staff bypass hours to Sync Map
    config-forwarding.js  # POST forwarding number to Sync Map
    calls.js              # GET call history from Sync List
    calls-test.js         # POST a simulated call entry (demo only)
    calls-clear.js        # POST to delete all call log entries
    sync-token.js         # Issues Sync AccessToken for the browser SDK
  assets/                 # Built React app (generated by `npm run build`)
  client/                 # React source
    src/
      App.jsx
      components/
        StoreHoursForm.jsx
        ForwardingForm.jsx
        StatusPanel.jsx
        CallLog.jsx
    vite.config.js
    package.json
```

---

## Environment Variables Reference

| Variable | Where to find it |
|---|---|
| `ACCOUNT_SID` | Twilio Console → Account Info (starts with `AC`) |
| `AUTH_TOKEN` | Twilio Console → Account Info |
| `SYNC_SERVICE_SID` | Twilio Console → Sync → Services (starts with `IS`) |
| `TWILIO_API_KEY` | Twilio Console → Account → API Keys (starts with `SK`) |
| `TWILIO_API_SECRET` | Shown once when creating the API Key |
