# WalkSafe backend

The API uses Express. Local development works without database credentials using persistent SQLite. Production requires PostgreSQL.

## Setup

1. Copy `.env.example` to `.env` (or use defaults).
2. Start the API with `npm run backend`.
3. Register in the app. Development accounts are saved in `server/data/walksafe.sqlite` and remain after restarting the API.

The development backend generates a random JWT key on first launch and stores it in the ignored `server/data` folder.

## Production setup

Set `NODE_ENV=production`, `DATABASE_URL` to a PostgreSQL database, and `JWT_SECRET` to a private random secret of at least 32 characters. Then run `npm run backend:migrate` and `npm run backend`. Never commit `.env` or use development SQLite in production.

The API listens on `http://localhost:4000` by default.

## Expo API URL

Set `EXPO_PUBLIC_API_URL` for deployment, for example:

`EXPO_PUBLIC_API_URL=https://api.example.com/api`

The app uses `localhost` on web and `10.0.2.2` on Android emulator by default. For a physical phone, set `EXPO_PUBLIC_API_URL` to the computer's LAN IP and ensure both devices can reach the API port.

On Windows PowerShell, copy the example with `Copy-Item .env.example .env`, then edit the database URL and secret. Create the `walksafe` database in PostgreSQL before running migrations. Keep the Expo API URL in the same `.env`; for physical devices set it to `http://<computer-LAN-IP>:4000/api`.

The PostgreSQL backend runs migrations transactionally with an advisory lock and connection pooling. Both storage modes hash passwords, rate-limit registration/login, and save each new account with default preferences and an optional emergency contact atomically. Native sessions are persisted in SecureStore; web sessions use browser local storage.

## Main endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/sightings`
- `POST /api/sightings`
- `GET /api/alerts`
- `GET /api/routes`
- `POST /api/routes`
- `GET /api/notifications`
- `POST /api/emergency-reports`
- `GET /api/preferences`
- `PUT /api/preferences`

All write and preference endpoints that identify a user require a Bearer token returned by login or registration.
