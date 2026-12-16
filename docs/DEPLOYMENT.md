# Deploying DigiNest

This guide puts DigiNest on the internet for real users. You need about 30 minutes and no server experience. The result:

- **MongoDB Atlas** keeps the data. It has a free tier and handles backups.
- **Render** runs the app from this repository's `Dockerfile`, with HTTPS included.
- The site and the API run together at one address, such as `https://diginest.onrender.com` or your own domain.

Other hosts work the same way, because the app is a single Docker image. See [Other hosts](#other-hosts).

---

## 1. Create the database (MongoDB Atlas)

1. Sign up at <https://www.mongodb.com/cloud/atlas/register>.
2. **Create a cluster.** For testing, choose **M0 (free)**. Pick the region nearest your users, such as Mumbai (`ap-south-1`) for India. For real users, choose **M10 or above** later (see [Scaling](#7-scaling)).
3. **Database Access → Add New Database User.** Choose *Password*, give the user a name such as `diginest`, and click *Autogenerate Secure Password*. Copy the password. Give the user the role *Read and write to any database*.
4. **Network Access → Add IP Address.** Render doesn't have fixed outgoing addresses on its cheaper plans, so choose **Allow access from anywhere** (`0.0.0.0/0`). The database is still protected by the password. On paid plans, add only the host's outgoing IP addresses instead.
5. **Database → Connect → Drivers.** Copy the connection string. It looks like:

   ```
   mongodb+srv://diginest:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
   ```

   Replace `<password>` with the password from step 3. If the password has symbols such as `@`, `/` or `:`, replace them with their URL codes (`@` → `%40`, `/` → `%2F`, `:` → `%3A`). Then add the database name `diginest` after `.net/`:

   ```
   mongodb+srv://diginest:PASSWORD@cluster0.abcde.mongodb.net/diginest?retryWrites=true&w=majority
   ```

   This is your **`MONGODB_URI`**.

## 2. Make an encryption key

Every document is encrypted with `ENCRYPTION_KEY`. It must be exactly 64 hex characters. On any computer with Node.js, run:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

(Or `openssl rand -hex 32`.)

> **Keep a copy in a password manager, separate from the database.** If the key is lost, nobody can read the saved documents, not even you. If someone gets both the key and a database backup, they can read everything. Never change the key on a running site: documents saved with the old key can't be opened with a new one.

## 3. Deploy on Render

1. Push this repository to GitHub (or GitLab).
2. Sign up at <https://render.com> and connect your GitHub account.
3. Click **New → Blueprint** and pick the repository. Render reads `render.yaml` and shows one web service, `diginest`.
4. Render asks for the values marked `sync: false`:

   | Setting | What to enter |
   |---|---|
   | `MONGODB_URI` | The connection string from step 1 |
   | `ENCRYPTION_KEY` | The key from step 2 |
   | `CLIENT_ORIGIN` | The site's address. On the first deploy, use `https://diginest.onrender.com` (Render shows the real one after the service is created; fix it then). |
   | `SMTP_URL`, `MAIL_FROM` | Leave empty for now (see step 4) |
   | `ANTHROPIC_API_KEY` | Optional (see step 5) |

5. Click **Apply**. The first build takes about 5 minutes. When it finishes, open the address Render shows. The DigiNest home page should load.
6. If the address differs from what you entered in `CLIENT_ORIGIN`, go to the service's **Environment** tab, fix `CLIENT_ORIGIN`, and save. Render redeploys by itself.

The Blueprint already sets `NODE_ENV=production`, `TRUST_PROXY=1` and the health check (`/api/health`). Every push to the main branch deploys again. Render waits until the new version's health check passes before it switches traffic over, so deploys have no downtime.

**Plan:** `render.yaml` uses the *Starter* plan. The *Free* plan also works for trying things out, but it sleeps after 15 minutes without visitors. Waking up takes about a minute, and reminder emails aren't sent while it sleeps. To use it, change `plan: starter` to `plan: free`.

**Check it:** open `https://YOUR-ADDRESS/api/health`. It should show `{"status":"ok","db":"ok",...}`. If `db` is `down`, check `MONGODB_URI` and Atlas *Network Access*.

## 4. Real emails (SMTP)

Without `SMTP_URL`, emails such as verification, password reset and reminders are only written to the log, so people can't verify their email address. Pick any provider:

| Provider | Free tier | `SMTP_URL` |
|---|---|---|
| **Brevo** | 300 emails/day | `smtp://LOGIN:SMTP_KEY@smtp-relay.brevo.com:587` (login and key are under *SMTP & API*) |
| **Resend** | 3,000 emails/month | `smtps://resend:API_KEY@smtp.resend.com:465` |
| **Gmail** | about 500/day, for small sites | `smtps://you%40gmail.com:APP_PASSWORD@smtp.gmail.com:465` (needs 2-Step Verification and an [app password](https://myaccount.google.com/apppasswords)) |

Set `MAIL_FROM` to the sender, such as `DigiNest <no-reply@yourdomain.com>`. With Brevo or Resend, first verify your domain in their dashboard (they give you DNS records to add). Otherwise many emails land in spam. In an address, write `@` inside the user name as `%40`.

## 5. Claude features (optional)

Everything works without AI. To turn on Claude for reading scans, explaining documents and the assistant:

1. Create a key at <https://console.anthropic.com> → *API Keys*, and add billing.
2. Set `ANTHROPIC_API_KEY` in Render's Environment tab.
3. Each person still chooses to turn on AI in *Settings*. Their documents are only sent to Claude after they do.

AI requests are rate limited per account. Set a monthly spending limit in the Anthropic console.

## 6. Your own domain and HTTPS

1. In Render, open the service → **Settings → Custom Domains → Add**, and enter for example `app.yourdomain.com`.
2. At your domain registrar, add the DNS record Render shows (a `CNAME` to `diginest.onrender.com`, or for a bare domain, the `A` record it gives).
3. Render issues a free HTTPS certificate within a few minutes.
4. Set `CLIENT_ORIGIN=https://app.yourdomain.com`. To keep the old address working too, list both, separated by a comma. **The first one is used in email links.**

HTTPS is required: login cookies are `Secure` in production, so login fails over plain `http://` (except on `localhost`). The app also sends HSTS in production.

## 7. Scaling

DigiNest is built to run as several identical instances behind one address:

- **Sessions** are stored in MongoDB, so any instance can serve any request.
- **Files** are stored in MongoDB (up to 10 MB each), not on the server's disk, so instances need no shared storage.
- **Rate limits** are counted in MongoDB (`RATE_LIMIT_STORE=mongo`, the default in production). A visitor can't get around the limits by landing on a different instance. Expired counts are deleted automatically by a TTL index.
- **Reminder emails** are claimed in the database before each one is sent, so running the job on every instance never sends duplicates. Instances start the job at random times. To run it on one place only, set `RUN_JOBS=false` on the web service and run a second service (a Render *Background Worker* with the same image and settings, `RUN_JOBS=true`).
- **Reading scans (OCR)** runs inside each instance, one page at a time, and uses about 100 MB of memory while active. Give each instance at least 1 GB of memory.

**How to scale:**

1. **More instances:** in Render, open the service → *Scaling*, and set the number of instances or turn on autoscaling (the commented `scaling:` block in `render.yaml`). This needs a paid plan.
2. **Database:** the M0 free cluster has 512 MB of storage and shared CPU. That is enough for testing and a few hundred users with small files. Move to **M10 or above** for real use: it adds dedicated resources, continuous backups and point-in-time restore. You can upgrade in Atlas without changing the address.
3. **Connections:** each instance opens up to `MONGO_MAX_POOL` (default 20) database connections. Keep *instances × MONGO_MAX_POOL* below your Atlas tier's limit (500 on M0, 1,500 on M10).

**Settings for scaling** (all optional):

| Setting | Default | Purpose |
|---|---|---|
| `RATE_LIMIT_STORE` | `mongo` in production, `memory` otherwise | Where rate limit counts are kept. `memory` counts per instance. |
| `RUN_JOBS` | `true` | Run the reminder email job in this instance |
| `JOB_INTERVAL_MINUTES` | `60` | How often the job runs (±10%) |
| `MONGO_MAX_POOL` / `MONGO_MIN_POOL` | `20` / `0` | Database connections per instance |
| `MONGO_TIMEOUT_MS` | `8000` | How long to wait to find the database |
| `MONGO_SOCKET_TIMEOUT_MS` | `45000` | How long one database operation may take |
| `MONGO_RETRY_WRITES` | `true` | Retry a write once if the database switches primary |

## 8. Backups

- **Atlas M10 and above:** backups are on by default. Check *Backup* in Atlas and choose how long to keep them. Test a restore once into a new cluster.
- **Atlas M0 (free):** has no automatic backups. Use `mongodump` on a schedule:

  ```bash
  mongodump --uri="$MONGODB_URI" --archive=diginest-$(date +%F).gz --gzip
  ```

- Keep `ENCRYPTION_KEY` in a different place from the backups. A backup is useless without the key, and dangerous if stored together with it.
- People can also download all of their own data from *Settings*.

## 9. Monitoring

- **Health:** `GET /api/health` returns `200` with `{"status":"ok","db":"ok"}`, or `503` when the database can't be reached. Render uses it to restart broken instances and to hold back bad deploys. For alerts, add the same address to a free uptime monitor such as UptimeRobot or Better Stack.
- **Logs:** Render → service → *Logs*. Startup prints the settings in use (`Rate limits: mongo; background jobs: on`) and warns about risky settings, such as a missing `SMTP_URL` or `CLIENT_ORIGIN`. Unexpected errors are logged as `Unhandled error:`. Every response carries an `X-Request-Id` header, which you can use to find a request's log lines. To log every request, set `LOG_REQUESTS=true`.
- **Atlas:** *Metrics* shows connections, operations and storage. Set alerts for disk use and connections.

## Production checklist

- [ ] `NODE_ENV=production` (the Blueprint and Docker image set it)
- [ ] `ENCRYPTION_KEY` is new (not the development one), 64 hex characters, and saved in a password manager
- [ ] `MONGODB_URI` uses its own database user with a strong password; Atlas network access is set
- [ ] `CLIENT_ORIGIN` is the exact `https://` address people use, with no trailing slash. Only your own addresses are listed, because it controls which sites may call the API with cookies (CORS).
- [ ] `TRUST_PROXY=1` on Render, Railway, Fly and behind nginx. With `0` behind a proxy, every visitor shares one rate limit. With a number that is too high, visitors can fake their IP address.
- [ ] Site served over HTTPS. Session cookies are `HttpOnly`, `Secure` and `SameSite=Lax` in production, so they are only sent over HTTPS.
- [ ] `SMTP_URL` and `MAIL_FROM` are set, the sending domain is verified, and a test email (register a new account) arrives
- [ ] `/api/health` returns `ok` and an uptime monitor watches it
- [ ] Backups are on, and a restore has been tested
- [ ] Optional: `ANTHROPIC_API_KEY` is set with a spending limit
- [ ] Secrets are only in the host's environment settings, never committed to git (`.env` files are ignored)

## Other hosts

The app is one Docker image that listens on `$PORT`, so most hosts work. Use the same settings as above.

- **Railway:** *New Project → Deploy from GitHub repo*. Railway finds the `Dockerfile`. Add the variables in *Variables*, set the health check path to `/api/health` in *Settings*, and set up a domain under *Networking*. Railway can also add a MongoDB service, but Atlas has better backups.
- **Fly.io:** run `fly launch` (it finds the `Dockerfile`, and you should choose not to add a database), then `fly secrets set MONGODB_URI=... ENCRYPTION_KEY=... CLIENT_ORIGIN=https://yourapp.fly.dev TRUST_PROXY=1`, and `fly deploy`. In `fly.toml`, set `internal_port = 8080` and add an HTTP check on `/api/health`. Scale with `fly scale count 2`.
- **Your own server (VPS):** install Docker, then put `ENCRYPTION_KEY=...` in `.env` and run `docker compose up -d --build`. This runs the app and MongoDB together on port 8080. Put Caddy or nginx with HTTPS in front, and set `TRUST_PROXY=1` and `CLIENT_ORIGIN=https://your-domain`. `docker-compose.yml` has a commented nginx example for running several app instances.
- **Without Docker:** `npm ci && npm ci --prefix backend && npm run build && npm start`, with the settings in `backend/.env`. Use Node.js 22 or newer.

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request. It runs lint, the frontend tests, the backend tests (with an in-memory MongoDB) and the build. It then builds the Docker image, starts it with MongoDB and checks `/api/health`. In Render, you can turn on *Auto-Deploy: After CI checks pass* so that a failing build is never deployed.
