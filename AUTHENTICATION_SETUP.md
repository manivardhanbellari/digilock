# How login works

- Passwords have at least 8 characters and are stored as bcrypt hashes.
- Login creates a random session, kept for 7 days in an `HttpOnly` cookie that scripts can't read. The database stores only its hash. Nothing about login is kept in `localStorage`.
- Requests that change something need the `X-Requested-With: DigiNest` header, which other websites can't send. This blocks cross-site request forgery.
- Login, password and code attempts are rate limited.
- **Two-step login** uses an authenticator app. Each code works once, and there are 8 single-use recovery codes. With it on, sharing, deleting and exporting ask for a fresh code.
- **Email links** for verification and password reset work once and expire. A reset logs out all devices.
- **Devices** can be seen and logged out in Settings. A login from a new device sends an email.
- Family, requests and emergency access need a verified email, so nobody can claim an invitation sent to someone else.

The code is in `backend/routes/auth.js`, `backend/routes/account.js` and `backend/middleware/auth.js`. In the frontend it is `src/context/AuthContext.jsx` and `src/services/api.js`.
