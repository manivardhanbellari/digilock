# DigiNest

A prototype personal and family document vault, with consent-based sharing, reminders, a life timeline and several languages.

- **Frontend:** React, Vite and Tailwind CSS (`src/`)
- **Backend:** Express and MongoDB (`backend/`)

## Run it

You need Node.js 22 or higher and a MongoDB database (local or Atlas).

1. In `backend/`, copy `.env.example` to `.env` and set `MONGODB_URI` and `JWT_SECRET`.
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

Login needs the backend running. See [BACKEND_SETUP.md](./BACKEND_SETUP.md) for details.

## Checks

- Frontend: `npm test`, `npm run lint`, `npm run build`
- Backend: `npm test` in `backend/`

## What is real and what is mocked

Registration and login use the backend. Documents, sharing, consents, family, reminders, access history, the AI summary and the voice assistant use sample data and do not save changes.
