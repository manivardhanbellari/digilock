# DigiNest

A private, encrypted vault for your family's documents: Aadhaar, PAN, passport, driving licence, voter ID, certificates, insurance, property papers and more. It reminds you before things expire, shares exactly the details someone needs for as long as they need them, and gives family and emergency contacts the access you choose. The app is in English, Hindi and Telugu.

## Features

- **Vault:** documents with numbers, dates, custom fields and a PDF or image file. Earlier versions are kept when you renew or edit one. Details are read from scans automatically (PDF text and OCR, or Claude when AI is on), and checked for mistakes and mismatches.
- **Encryption:** files, document numbers, custom fields, life events, profiles and chats are encrypted with AES-256-GCM before they reach the database.
- **Reminders:** automatic reminders before documents expire (emailed at 60, 30 and 7 days), plus your own reminders.
- **Sharing with consent:** time-limited links that show only the fields you pick, with an optional watermarked file. Every view goes into your access history, and you can cancel a link at any time. Organisations can send you document requests to approve or reject.
- **Family:** invite family members with view, add or manage access to your vault.
- **Emergency:** trusted contacts can ask for access, which opens after a waiting period unless you refuse. A public emergency card (blood group, allergies, contacts) can be opened from a link or QR code.
- **Assistant:** answers questions about your documents, deadlines and what to bring for life events. It works on the server without AI, and uses Claude when you turn AI on.
- **Life timeline, checklists and recommendations:** a timeline of life events linked to documents, checklists for events such as buying a vehicle, changing jobs or a death in the family, and suggestions based on your profile.
- **Security:** session cookies that scripts can't read, CSRF protection, two-step login with recovery codes, device list, new-device emails, rate limits, export of all your data, and account deletion.
- **Works offline:** the installed app opens without internet, and copies of documents saved offline are encrypted with a passphrase.

## Quick start

You need **Node.js 22 or newer**. You don't need to install MongoDB.

```bash
npm install                    # frontend packages
npm install --prefix backend   # backend packages
cp backend/.env.example backend/.env
```

In `backend/.env`, set `ENCRYPTION_KEY` to a key made by this command:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start everything with:

```bash
npm run dev          # database, backend and frontend together
npm run db:seed      # optional: add the demo accounts (run it in a second terminal)
```

Open **http://localhost:5173**. API docs are at **http://localhost:5000/api/docs**.

**Demo login:** `demo@diginest.local` / `Demo-pass-123`. This account has 11 Indian documents, reminders, a life timeline, an emergency card and a share link. A second account, `meera@diginest.local` (same password), is a family member with access to the demo vault.

### What `npm run dev` does

It runs `scripts/dev.mjs`, which:

1. **MongoDB:** connects to the database in `MONGODB_URI` if something is already listening there. If nothing is listening and the address is on this computer, it starts an embedded MongoDB (from `mongodb-memory-server`). Its data is kept in `backend/.data/db`, so it is still there after a restart. The first run downloads MongoDB once (about 100 MB). If you set `DEV_EMBEDDED_DB=never`, it fails instead; if you set `always`, it never uses an existing database. If `MONGODB_URI` points at Atlas or another server, it is used as it is.
2. **Backend:** starts `node --watch server.js`, which restarts when you save a file.
3. **Frontend:** starts Vite with hot reload.

Each line of output is prefixed and coloured (`[mongo]`, `[api]`, `[web]`). Ctrl+C stops all three, and the database shuts down cleanly. You can choose other ports with `npm run dev -- --backend-port 5055 --web-port 5180 --mongo-port 27027`. Arguments after a second `--` are passed to Vite, for example `npm run dev -- -- --host`.

## Settings

Backend settings go in **`backend/.env`**. The server checks them when it starts, and if one is wrong it tells you which one and how to fix it.

| Setting | Needed | Purpose |
|---|---|---|
| `ENCRYPTION_KEY` | Yes | 64 hex characters. **Keep a safe copy:** if it is lost, encrypted data can't be recovered. |
| `MONGODB_URI` | Yes | The database. Default: `mongodb://127.0.0.1:27017/diginest` |
| `PORT` | No | Backend port. Default: `5000` |
| `CLIENT_ORIGIN` | For deployment | The frontend's address. Several can be comma-separated. The first one is used in links in emails and shares. |
| `NODE_ENV` | For deployment | Set it to `production` when deployed. Cookies then need HTTPS (or `localhost`), and the built frontend is served. |
| `TRUST_PROXY` | Most hosts | The number of proxies in front of the app, usually `1`. Rate limits need it. |
| `SMTP_URL`, `MAIL_FROM` | For real email | Without them, emails are printed in the backend terminal. |
| `ANTHROPIC_API_KEY` | For AI | Turns on Claude for reading scans, explaining documents and the assistant. Each person must also turn AI on in Settings. Everything works without it. |
| `SERVE_FRONTEND` | No | `true` or `false` overrides whether the backend serves `../dist`. |
| `LOG_REQUESTS` | No | One log line per API request. It is on by default in development. |

Frontend settings are optional. `VITE_API_URL` (in `.env`) sets where the frontend finds the API. Development uses `http://localhost:5000/api`, and production builds use `/api` (see `.env.production`).

Settings for `npm run dev` only: `DEV_EMBEDDED_DB` (`auto`, `always` or `never`), `DEV_DB_PATH`, `DEV_BACKEND_PORT`, `DEV_WEB_PORT` and `DEV_MONGO_PORT`.

## Scripts

Run these in the project folder:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the database (if needed), backend and frontend |
| `npm run dev:web` | Starts only the Vite frontend |
| `npm run build` | Builds the frontend into `dist/` |
| `npm start` | Runs the built site and the API together on one port (production mode) |
| `npm run db:seed` | Adds or replaces the demo accounts in `MONGODB_URI` |
| `npm run db:reset` | Deletes the whole development database. It refuses to run in production or on a remote database. |
| `npm test` | Frontend unit tests (Vitest) |
| `npm run test:backend` | Backend tests (node:test with an in-memory MongoDB) |
| `npm run lint` | ESLint |

In `backend/`, `npm run dev`, `npm start`, `npm test`, `npm run db:seed` and `npm run db:reset` do the same jobs for the backend only.

## API

- **Interactive docs (Swagger UI):** http://localhost:5000/api/docs. Log in with *Try it out* on `POST /api/auth/login`, and the requests after it use that session.
- **OpenAPI 3.1 document:** http://localhost:5000/api/openapi.json
- **Health:** `GET /api/health` returns `{ status, db, ai, version, uptime }`. It returns `503` when the database is down.

Every endpoint is under `/api`. Login is an HttpOnly cookie, `diginest_session`. Requests other than GET need the header `X-Requested-With: DigiNest`, which blocks cross-site request forgery. Errors look like `{ "error": "A message you can show", "code": "OPTIONAL_CODE" }`.

To add an endpoint, describe it in `backend/openapi/paths/<area>.js`. `backend/test/platform.test.js` fails if a route is missing from the docs, or if the docs describe a route that doesn't exist.

## How login works

- Passwords are bcrypt hashes and must be at least 8 characters.
- A login creates a random session that lasts 7 days, kept in an HttpOnly cookie. The database stores only its hash, and nothing about login is kept in `localStorage`.
- **Two-step login** uses an authenticator app. Each code works once, and you get 8 single-use recovery codes. While it is on, sharing, deleting and exporting need a code confirmed in the last 10 minutes.
- Email links for verification and password reset work once and then expire. A password reset logs out every device.
- Family, requests and emergency access match people by email, so they need a verified email address.
- The code is in `backend/routes/auth.js`, `backend/routes/account.js` and `backend/middleware/auth.js`. In the frontend, it is in `src/context/AuthContext.jsx` and `src/services/api.js`.

## Project structure

```
index.html, src/          React 19 + Vite + Tailwind frontend
  pages/                  One file per screen
  components/ui.jsx       Shared design system (buttons, cards, dialogs...)
  context/                Login, language (en/hi/te) and theme
  services/api.js         API client
public/                   Icons, manifest and service worker (offline support)
scripts/dev.mjs           One-command development runner
scripts/start.mjs         Production start (API and built site on one port)
backend/
  server.js, app.js       Startup, middleware and routers
  config/                 Settings checks (env.js) and database connection
  routes/                 One router per area
  models/                 Mongoose models and indexes
  lib/                    Encryption, files, sharing, reminders, AI, document reading
  middleware/             Login, rate limits, security headers, request ids
  openapi/                API description: paths/<area>.js
  scripts/                seed.mjs, reset.mjs, embedded-mongo.mjs
  test/                   node:test suites
```

## Testing

```bash
npm run test:backend   # API tests against an in-memory MongoDB
npm test               # frontend unit tests
npm run lint
npm run build
```

## Deployment

**Step-by-step guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).** It covers MongoDB Atlas, Render, email, a custom domain, backups, scaling, monitoring and a production checklist.

The app ships as one Docker image (`Dockerfile`) that serves the site and the API on `$PORT`:

- **Render:** *New → Blueprint* uses `render.yaml`, with the health check and production settings already set.
- **Your own server:** put `ENCRYPTION_KEY=...` in `.env`, then run `docker compose up -d --build` (app and MongoDB on http://localhost:8080).
- **Without Docker:** `npm ci && npm ci --prefix backend && npm run build && npm start`, with `NODE_ENV=production`, `CLIENT_ORIGIN=https://your-domain` and `TRUST_PROXY=1` in `backend/.env`.

It can run as several instances: sessions, files and rate limits are kept in MongoDB, and reminder emails are claimed before they are sent. Scaling settings (`RATE_LIMIT_STORE`, `RUN_JOBS`, `MONGO_MAX_POOL`...) are listed in the guide. CI (`.github/workflows/ci.yml`) runs lint, tests, the build and a Docker health check on every push.

The server stops cleanly on SIGTERM or SIGINT: it finishes requests in progress and closes the database. Responses are compressed and carry security headers (CSP, `nosniff`, a frame-ancestors block, and HSTS in production). Each response has an `X-Request-Id`.

To host the frontend separately (for example on a static host at `app.example.com`, with the API at `api.example.com`), build with `VITE_API_URL=https://api.example.com/api` in `.env.production.local`, and make the static host serve `index.html` for unknown paths. Both must be on the same site, or the login cookie won't be sent.

## Troubleshooting

- **"DigiNest can't start. Fix these settings":** follow the message. Usually `ENCRYPTION_KEY` is missing.
- **MongoDB connection failed:** use `npm run dev` from the project folder, which starts a database for you. Otherwise, check that MongoDB is running. For Atlas, check that your IP address is allowed.
- **CORS error in the browser:** `CLIENT_ORIGIN` must match the address in the browser exactly.
- **Port already in use:** another copy is running. Stop it, or choose other ports (see above).

## Good to know

- Titles, categories and dates are not encrypted, so lists and reminders stay fast. Numbers, custom fields and files are encrypted.
- Offline copies are encrypted with a passphrase in the browser. The app opens offline only from a production build served over HTTPS (or `localhost`).
- DigiLocker import is not included. It needs approval and credentials from DigiLocker's partner programme.
