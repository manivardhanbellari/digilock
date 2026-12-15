# Backend setup

## Settings (`backend/.env`)

| Setting | Needed | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | Database address, local or Atlas |
| `ENCRYPTION_KEY` | Yes | 64 hex characters. `.env.example` has the command that makes one. Keep a safe copy. |
| `CLIENT_ORIGIN` | For deployment | Frontend address, used for access and for links in emails and shares |
| `NODE_ENV` | For deployment | `production` makes session cookies need HTTPS |
| `TRUST_PROXY` | Most hosts | Number of proxies in front of the app, usually `1` |
| `SMTP_URL`, `MAIL_FROM` | For real email | Without them, emails are printed in the terminal |
| `ANTHROPIC_API_KEY` | For AI | Auto-fill from a scan, summaries and questions |

Don't commit `.env`.

## Start

```bash
cd backend
npm install
npm run dev
```

Expiry reminders are checked every hour while the server is running.

## API

Everything is under `/api`. Requests other than GET need the header `X-Requested-With: DigiNest`. Login is a session cookie. Errors look like `{ "error": "message", "code": "OPTIONAL_CODE" }`.

| Path | What it does | Code |
|---|---|---|
| `/auth` | Register, login, email verification, password reset | `routes/auth.js` |
| `/account` | Settings, devices, two-step login, export, deletion | `routes/account.js` |
| `/documents` | Documents, files, versions, AI | `routes/documents.js` |
| `/shares`, `/public` | Links, access history, pages opened from links | `routes/shares.js`, `routes/public.js` |
| `/requests`, `/family`, `/emergency` | Consent requests, family, emergency access | `routes/people.js` |
| `/reminders`, `/search` | Reminders and search | `routes/reminders.js` |
| `/life-events` | Life events | `routes/lifeEvents.js` |

## Deploying

1. Serve the frontend and backend over HTTPS on the same site, such as `app.example.com` and `api.example.com`. The login cookie isn't sent between unrelated domains.
2. Set `NODE_ENV=production`, `CLIENT_ORIGIN`, `TRUST_PROXY` and `SMTP_URL`.
3. Build the frontend with `VITE_API_URL=https://api.example.com/api`.
4. Make the frontend host serve `index.html` for unknown paths.
5. Back up the database, and keep `ENCRYPTION_KEY` somewhere separate.

## Problems

- **MongoDB connection failed:** check that MongoDB is running, and for Atlas that your IP address is allowed.
- **CORS error:** `CLIENT_ORIGIN` must match the address in the browser exactly.
- **An old account doesn't work:** accounts and documents from before encryption was added use a different format. Register again.
