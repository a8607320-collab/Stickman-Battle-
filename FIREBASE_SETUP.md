# Stickman Battle — Running, Publishing & Optional Firebase Guide

## Built-in Online Multiplayer (Active Now)
Because Firebase setup was skipped, **Stickman Battle** uses a real-time **Express + WebSocket (`ws`)** server in `server.ts`.
It supports:
- Real 6-character room codes (`CREATE ROOM`, `JOIN BY CODE`)
- Private rooms and public matchmaking (`QUICK MATCH`)
- Up to 4 real connected players per room
- Ready system, room owner privileges, host transfer on disconnect, and live lobby chat
- Real-time player movement, combat sync, crate drops, timers, and persistent leaderboard (`data/leaderboard.json`)

## Running Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server (Express + WebSockets + Vite):
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in two browser tabs or devices on the same network to test live online multiplayer rooms!

## Building & Publishing Online
1. Build frontend and server bundle:
   ```bash
   npm run build
   ```
2. Start production server:
   ```bash
   npm start
   ```
3. Deploy to any Node.js host with WebSocket support (Google Cloud Run, Railway, Render, Fly.io, etc.). Expose port `3000` (or the host's `PORT` env var).

## Optional: Migrating to Firebase Later
If you later decide to switch room management or leaderboards to Firebase:
1. Create a project at https://console.firebase.google.com/
2. Enable **Authentication** (Google Sign-In or Anonymous) and **Realtime Database** or **Firestore**.
3. Copy your public web app config into `.env` using `VITE_FIREBASE_*` keys (never commit private Admin SDK service account keys).
4. Replace `src/game/multiplayerClient.ts` calls with Firebase Realtime Database listeners under `rooms/{roomCode}`.
5. Apply strict security rules requiring `auth != null`, limiting rooms to 4 players, and allowing only the room `ownerId` to mutate match settings or start matches.
