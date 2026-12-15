# DigiNest

A private vault for personal and family documents, with consent-based sharing, reminders, emergency access and English, Hindi and Telugu.

- **Frontend:** React, Vite and Tailwind CSS (`src/`)
- **Backend:** Express and MongoDB (`backend/`)

## Run it

You need Node.js 22 or higher and a MongoDB database (local or Atlas).

1. In `backend/`, copy `.env.example` to `.env` and set `MONGODB_URI` and `ENCRYPTION_KEY`.
2. Start the backend:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. In a second terminal, start the frontend from the project folder:
   ```bash
   npm install
   npm run dev
   ```
4. Open http://localhost:5173

See [BACKEND_SETUP.md](./BACKEND_SETUP.md) for settings, email, AI and deployment, and [AUTHENTICATION_SETUP.md](./AUTHENTICATION_SETUP.md) for how login works.

## Checks

- Frontend: `npm test`, `npm run lint`, `npm run build`
- Backend: `npm test` in `backend/`

## Good to know

- **Keep a copy of `ENCRYPTION_KEY`.** Files, document numbers, custom fields and life events are encrypted with it. If it is lost, they can't be recovered. Titles, categories, dates and sharing records are not encrypted.
- Emails are printed in the backend terminal until you set `SMTP_URL`.
- AI features are off until you set `ANTHROPIC_API_KEY` and each person turns them on in Settings. They then agree each time before a document is sent to Anthropic.
- Offline copies are encrypted with a passphrase in the browser. The app opens offline only from a production build served over HTTPS (or `localhost`).
- DigiLocker import is not included. It needs approval and credentials from DigiLocker's partner programme.
