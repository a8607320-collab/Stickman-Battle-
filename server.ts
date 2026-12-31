import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import type {
  CharacterId,
  GameMode,
  HatId,
  SkinId,
  AccessoryId,
  LobbyPlayer,
  RoomInfo,
  NetPlayerState,
  MatchCrate,
  MatchResultEntry,
  LeaderboardEntry,
  ChatMessage,
  WeaponId,
} from './src/types/game.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Persistent JSON leaderboard file
const DATA_DIR = path.resolve(__dirname, 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'seed-1', name: 'RED_FIGHTER', characterId: 'red', wins: 14, kills: 86, score: 4280, mode: 'Free For All', updatedAt: Date.now() - 86400000 * 2 },
  { id: 'seed-2', name: 'BLUE_STRIKER', characterId: 'blue', wins: 11, kills: 71, score: 3550, mode: 'Free For All', updatedAt: Date.now() - 86400000 },
  { id: 'seed-3', name: 'GREEN_NINJA', characterId: 'green', wins: 9, kills: 64, score: 3190, mode: 'Team Battle', updatedAt: Date.now() - 3600000 * 14 },
  { id: 'seed-4', name: 'YELLOW_SPARK', characterId: 'yellow', wins: 7, kills: 49, score: 2470, mode: 'Survival', updatedAt: Date.now() - 3600000 * 6 },
  { id: 'seed-5', name: 'GOLD_KING', characterId: 'gold', wins: 5, kills: 38, score: 1920, mode: 'Free For All', updatedAt: Date.now() - 3600000 * 3 },
];

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to default
  }
  return [...DEFAULT_LEADERBOARD];
}

function saveLeaderboard(entries: LeaderboardEntry[]) {
  try {
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(entries.slice(0, 50), null, 2), 'utf-8');
  } catch {
    // Non-fatal
  }
}

let leaderboard: LeaderboardEntry[] = loadLeaderboard();

function recordLeaderboardEntry(entry: Omit<LeaderboardEntry, 'id' | 'updatedAt'>) {
  const cleanName = sanitizeName(entry.name);
  const existing = leaderboard.find(
    (e) => e.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) {
    existing.wins += Math.max(0, entry.wins);
    existing.kills += Math.max(0, entry.kills);
    existing.score = Math.max(existing.score, entry.score);
    existing.score += Math.max(0, Math.round(entry.kills * 15 + entry.wins * 100));
    existing.characterId = entry.characterId;
    existing.mode = entry.mode;
    existing.updatedAt = Date.now();
  } else {
    leaderboard.push({
      id: `lb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      characterId: entry.characterId,
      wins: Math.max(0, entry.wins),
      kills: Math.max(0, entry.kills),
      score: Math.max(0, entry.score),
      mode: entry.mode,
      updatedAt: Date.now(),
    });
  }
  leaderboard.sort((a, b) => b.score - a.score || b.wins - a.wins || b.kills - a.kills);
  leaderboard = leaderboard.slice(0, 50);
  saveLeaderboard(leaderboard);
}

// Utilities
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function sanitizeName(raw: unknown): string {
  const s = String(raw || 'FIGHTER').trim().replace(/[^a-zA-Z0-9_\-\s]/g, '').slice(0, 16);
  return s || 'FIGHTER';
}

function sanitizeText(raw: unknown, maxLen = 120): string {
  return String(raw || '').trim().slice(0, maxLen);
}

const VALID_CHARACTERS = new Set<CharacterId>([
  'blue', 'red', 'green', 'yellow', 'purple', 'orange',
  'black', 'white', 'pink', 'cyan', 'gold', 'silver',
]);
const VALID_MODES = new Set<GameMode>(['ffa', 'team', 'survival', 'practice', 'private', 'public']);

const MAP_SPAWNS: Record<string, Array<{ x: number; y: number }>> = {
  green_forest: [{ x: 160, y: 380 }, { x: 1080, y: 380 }, { x: 500, y: 460 }, { x: 760, y: 240 }],
  lava_castle: [{ x: 170, y: 340 }, { x: 1090, y: 340 }, { x: 460, y: 430 }, { x: 800, y: 430 }],
  snow_mountain: [{ x: 180, y: 410 }, { x: 1060, y: 410 }, { x: 620, y: 210 }, { x: 400, y: 300 }],
  desert_arena: [{ x: 150, y: 440 }, { x: 1100, y: 440 }, { x: 470, y: 320 }, { x: 790, y: 320 }],
  cyber_city: [{ x: 160, y: 360 }, { x: 1080, y: 360 }, { x: 420, y: 220 }, { x: 820, y: 220 }],
  space_station: [{ x: 190, y: 400 }, { x: 1060, y: 400 }, { x: 620, y: 170 }, { x: 620, y: 480 }],
  haunted_castle: [{ x: 160, y: 440 }, { x: 1090, y: 440 }, { x: 380, y: 270 }, { x: 860, y: 270 }],
  jungle_temple: [{ x: 170, y: 420 }, { x: 1080, y: 420 }, { x: 520, y: 260 }, { x: 740, y: 260 }],
  underground_factory: [{ x: 160, y: 380 }, { x: 1080, y: 380 }, { x: 450, y: 250 }, { x: 810, y: 250 }],
  sky_islands: [{ x: 200, y: 350 }, { x: 1040, y: 350 }, { x: 620, y: 190 }, { x: 620, y: 440 }],
};

interface ActiveRoom extends RoomInfo {
  playerStates: Map<string, NetPlayerState>;
  sockets: Map<string, WebSocket>;
  chat: ChatMessage[];
  crates: MatchCrate[];
  matchEndsAt: number;
  timerInterval?: ReturnType<typeof setInterval>;
  crateInterval?: ReturnType<typeof setInterval>;
  lastTickAt: number;
}

const rooms = new Map<string, ActiveRoom>();
const socketToRoom = new Map<WebSocket, { roomCode: string; playerId: string }>();

function toPublicRoomInfo(room: ActiveRoom): RoomInfo {
  return {
    code: room.code,
    isPrivate: room.isPrivate,
    mapId: room.mapId,
    mode: room.mode,
    ownerId: room.ownerId,
    status: room.status,
    players: room.players.map((p) => ({ ...p })),
    maxPlayers: room.maxPlayers,
    matchDuration: room.matchDuration,
    createdAt: room.createdAt,
  };
}

function broadcastToRoom(room: ActiveRoom, payload: object, excludeId?: string) {
  const data = JSON.stringify(payload);
  for (const [pid, ws] of room.sockets.entries()) {
    if (excludeId && pid === excludeId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  }
}

function sendJson(ws: WebSocket, payload: object) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function clearRoomTimers(room: ActiveRoom) {
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = undefined;
  }
  if (room.crateInterval) {
    clearInterval(room.crateInterval);
    room.crateInterval = undefined;
  }
}

function getNextSlot(room: ActiveRoom): number {
  const used = new Set(room.players.map((p) => p.slot));
  for (let s = 0; s < 4; s++) {
    if (!used.has(s)) return s;
  }
  return -1;
}

function spawnCrate(room: ActiveRoom) {
  if (room.crates.length >= 4) return;
  const kinds: MatchCrate['kind'][] = ['health', 'weapon_blaster', 'weapon_shotgun', 'weapon_sword', 'coin', 'shield'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const x = 160 + Math.random() * 960;
  const y = 130 + Math.random() * 240;
  const crate: MatchCrate = {
    id: `cr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    x,
    y,
    kind,
    spawnedAt: Date.now(),
  };
  room.crates.push(crate);
  broadcastToRoom(room, { type: 'crate_spawned', crate });
}

function computeResults(room: ActiveRoom): MatchResultEntry[] {
  const states = Array.from(room.playerStates.values());
  if (room.mode === 'team') {
    const team0Score = states.filter((p) => p.team === 0).reduce((s, p) => s + p.kills, 0);
    const team1Score = states.filter((p) => p.team === 1).reduce((s, p) => s + p.kills, 0);
    const winningTeam = team0Score > team1Score ? 0 : team1Score > team0Score ? 1 : -1;
    return states
      .sort((a, b) => b.score - a.score || b.kills - a.kills)
      .map((p) => {
        const isWinner = winningTeam === -1 ? p.score === Math.max(...states.map((x) => x.score)) : p.team === winningTeam;
        return {
          id: p.id,
          name: p.name,
          characterId: p.characterId,
          team: p.team,
          kills: p.kills,
          deaths: p.deaths,
          score: p.score,
          isWinner,
          coinsEarned: Math.max(25, p.kills * 20 + (isWinner ? 120 : 35)),
        };
      });
  }

  const sorted = [...states].sort((a, b) => b.kills - a.kills || b.score - a.score || a.deaths - b.deaths);
  const topKills = sorted[0]?.kills ?? 0;
  return sorted.map((p, idx) => {
    const isWinner = idx === 0 && (topKills > 0 || sorted.length === 1);
    return {
      id: p.id,
      name: p.name,
      characterId: p.characterId,
      team: p.team,
      kills: p.kills,
      deaths: p.deaths,
      score: p.score,
      isWinner,
      coinsEarned: Math.max(25, p.kills * 25 + (isWinner ? 150 : 40)),
    };
  });
}

function endMatch(room: ActiveRoom) {
  if (room.status !== 'playing') return;
  clearRoomTimers(room);
  room.status = 'results';
  const results = computeResults(room);
  for (const r of results) {
    recordLeaderboardEntry({
      name: r.name,
      characterId: r.characterId,
      wins: r.isWinner ? 1 : 0,
      kills: r.kills,
      score: r.score + (r.isWinner ? 250 : 50),
      mode: room.mode === 'team' ? 'Team Battle' : room.isPrivate ? 'Private Match' : 'Public Match',
    });
  }
  broadcastToRoom(room, {
    type: 'match_ended',
    results,
    room: toPublicRoomInfo(room),
  });
}

function startMatch(room: ActiveRoom) {
  clearRoomTimers(room);
  room.status = 'playing';
  room.crates = [];
  room.playerStates.clear();
  const spawns = MAP_SPAWNS[room.mapId] || MAP_SPAWNS.green_forest;
  const durationSec = room.matchDuration || 90;
  room.matchEndsAt = Date.now() + durationSec * 1000;

  for (const lp of room.players) {
    const sp = spawns[lp.slot % spawns.length];
    const pState: NetPlayerState = {
      id: lp.id,
      slot: lp.slot,
      name: lp.name,
      characterId: lp.characterId,
      skinId: lp.skinId,
      hatId: lp.hatId,
      accessoryId: lp.accessoryId,
      team: lp.team,
      x: sp.x,
      y: sp.y,
      vx: 0,
      vy: 0,
      facing: lp.slot % 2 === 0 ? 1 : -1,
      hp: 100,
      maxHp: 100,
      kills: 0,
      deaths: 0,
      score: 0,
      alive: true,
      respawnTimer: 0,
      weapon: 'pistol',
      attackAnim: 0,
      specialCooldown: 0,
      grounded: false,
      invulnTimer: 1.5,
      dashTimer: 0,
    };
    room.playerStates.set(lp.id, pState);
  }

  broadcastToRoom(room, {
    type: 'match_started',
    room: toPublicRoomInfo(room),
    players: Array.from(room.playerStates.values()),
    timeLeft: durationSec,
    crates: room.crates,
  });

  // Match timer tick (1s) + respawn check
  room.timerInterval = setInterval(() => {
    const timeLeft = Math.max(0, Math.ceil((room.matchEndsAt - Date.now()) / 1000));
    broadcastToRoom(room, { type: 'timer_tick', timeLeft });
    if (timeLeft <= 0) {
      endMatch(room);
    }
  }, 1000);

  // Crate spawner every 10 seconds
  spawnCrate(room);
  room.crateInterval = setInterval(() => {
    if (room.status === 'playing') spawnCrate(room);
  }, 10000);
}

function removePlayerFromRoom(ws: WebSocket) {
  const link = socketToRoom.get(ws);
  if (!link) return;
  socketToRoom.delete(ws);

  const room = rooms.get(link.roomCode);
  if (!room) return;

  room.sockets.delete(link.playerId);
  room.players = room.players.filter((p) => p.id !== link.playerId);
  room.playerStates.delete(link.playerId);

  if (room.players.length === 0) {
    clearRoomTimers(room);
    rooms.delete(room.code);
    return;
  }

  // Reassign owner if owner disconnected
  if (room.ownerId === link.playerId) {
    room.ownerId = room.players[0].id;
    room.players.forEach((p, idx) => {
      p.isOwner = idx === 0;
    });
  }

  broadcastToRoom(room, {
    type: 'player_left',
    playerId: link.playerId,
    room: toPublicRoomInfo(room),
  });

  // If playing and only 1 player remains, end match if it was >= 2 players before
  if (room.status === 'playing' && room.players.length === 1) {
    // Give the remaining player victory notification cleanly
    endMatch(room);
  }
}

async function createApp() {
  const app = express();
  app.use(express.json());

  // REST API: Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // REST API: Leaderboard
  app.get('/api/leaderboard', (_req, res) => {
    res.json({ entries: leaderboard.slice(0, 30) });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = req.body || {};
    const name = sanitizeName(body.name);
    const characterId = VALID_CHARACTERS.has(body.characterId) ? body.characterId : 'red';
    const wins = Number(body.wins) || 0;
    const kills = Number(body.kills) || 0;
    const score = Number(body.score) || 0;
    const mode = sanitizeText(body.mode || 'Free For All', 32);
    recordLeaderboardEntry({ name, characterId, wins, kills, score, mode });
    res.json({ ok: true, entries: leaderboard.slice(0, 30) });
  });

  // REST API: Public Rooms browser
  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => !r.isPrivate && r.status === 'lobby' && r.players.length < r.maxPlayers)
      .map((r) => ({
        code: r.code,
        mapId: r.mapId,
        mode: r.mode,
        playerCount: r.players.length,
        maxPlayers: r.maxPlayers,
        ownerName: r.players.find((p) => p.isOwner)?.name || 'HOST',
      }));
    res.json({ rooms: list });
  });

  // Vite middleware in dev, static dist in prod
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const playerId = `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sendJson(ws, { type: 'connected', playerId });

    ws.on('message', (raw) => {
      let msg: any;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      // CREATE ROOM
      if (msg.type === 'create_room') {
        removePlayerFromRoom(ws);
        let code = generateRoomCode();
        while (rooms.has(code)) code = generateRoomCode();

        const isPrivate = Boolean(msg.isPrivate);
        const mode: GameMode = VALID_MODES.has(msg.mode) ? msg.mode : (isPrivate ? 'private' : 'public');
        const mapId = sanitizeText(msg.mapId || 'green_forest', 40) || 'green_forest';
        const matchDuration = Math.min(300, Math.max(45, Number(msg.matchDuration) || 90));
        const characterId: CharacterId = VALID_CHARACTERS.has(msg.characterId) ? msg.characterId : 'red';

        const ownerPlayer: LobbyPlayer = {
          id: playerId,
          slot: 0,
          name: sanitizeName(msg.name),
          characterId,
          skinId: (sanitizeText(msg.skinId || 'classic', 20) as SkinId) || 'classic',
          hatId: (sanitizeText(msg.hatId || 'none', 20) as HatId) || 'none',
          accessoryId: (sanitizeText(msg.accessoryId || 'none', 20) as AccessoryId) || 'none',
          ready: true,
          isOwner: true,
          team: 0,
          connected: true,
        };

        const room: ActiveRoom = {
          code,
          isPrivate,
          mapId,
          mode,
          ownerId: playerId,
          status: 'lobby',
          players: [ownerPlayer],
          maxPlayers: 4,
          matchDuration,
          createdAt: Date.now(),
          playerStates: new Map(),
          sockets: new Map([[playerId, ws]]),
          chat: [],
          crates: [],
          matchEndsAt: 0,
          lastTickAt: Date.now(),
        };

        rooms.set(code, room);
        socketToRoom.set(ws, { roomCode: code, playerId });
        sendJson(ws, { type: 'room_joined', room: toPublicRoomInfo(room), playerId, chat: room.chat });
        return;
      }

      // JOIN ROOM BY CODE
      if (msg.type === 'join_room') {
        const code = String(msg.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Room "${code}" not found. Check the 6-character code.` });
          return;
        }
        if (room.players.length >= room.maxPlayers) {
          sendJson(ws, { type: 'error', message: 'This room is full (4/4 players).' });
          return;
        }
        if (room.status === 'playing') {
          sendJson(ws, { type: 'error', message: 'Match already in progress in this room.' });
          return;
        }

        removePlayerFromRoom(ws);
        const slot = getNextSlot(room);
        const characterId: CharacterId = VALID_CHARACTERS.has(msg.characterId) ? msg.characterId : (['red', 'blue', 'yellow', 'green'][slot] as CharacterId);

        const newPlayer: LobbyPlayer = {
          id: playerId,
          slot,
          name: sanitizeName(msg.name),
          characterId,
          skinId: (sanitizeText(msg.skinId || 'classic', 20) as SkinId) || 'classic',
          hatId: (sanitizeText(msg.hatId || 'none', 20) as HatId) || 'none',
          accessoryId: (sanitizeText(msg.accessoryId || 'none', 20) as AccessoryId) || 'none',
          ready: false,
          isOwner: false,
          team: slot < 2 ? 0 : 1,
          connected: true,
        };

        room.players.push(newPlayer);
        room.sockets.set(playerId, ws);
        socketToRoom.set(ws, { roomCode: room.code, playerId });

        sendJson(ws, { type: 'room_joined', room: toPublicRoomInfo(room), playerId, chat: room.chat });
        broadcastToRoom(room, { type: 'room_updated', room: toPublicRoomInfo(room) }, playerId);
        return;
      }

      // QUICK MATCH (public matchmaking)
      if (msg.type === 'quick_match') {
        const openRoom = Array.from(rooms.values()).find(
          (r) => !r.isPrivate && r.status === 'lobby' && r.players.length < r.maxPlayers
        );
        if (openRoom) {
          removePlayerFromRoom(ws);
          const slot = getNextSlot(openRoom);
          const characterId: CharacterId = VALID_CHARACTERS.has(msg.characterId) ? msg.characterId : 'blue';
          const newPlayer: LobbyPlayer = {
            id: playerId,
            slot,
            name: sanitizeName(msg.name),
            characterId,
            skinId: (sanitizeText(msg.skinId || 'classic', 20) as SkinId) || 'classic',
            hatId: (sanitizeText(msg.hatId || 'none', 20) as HatId) || 'none',
            accessoryId: (sanitizeText(msg.accessoryId || 'none', 20) as AccessoryId) || 'none',
            ready: false,
            isOwner: false,
            team: slot < 2 ? 0 : 1,
            connected: true,
          };
          openRoom.players.push(newPlayer);
          openRoom.sockets.set(playerId, ws);
          socketToRoom.set(ws, { roomCode: openRoom.code, playerId });
          sendJson(ws, { type: 'room_joined', room: toPublicRoomInfo(openRoom), playerId, chat: openRoom.chat });
          broadcastToRoom(openRoom, { type: 'room_updated', room: toPublicRoomInfo(openRoom) }, playerId);
          return;
        } else {
          // Create a brand new public room
          removePlayerFromRoom(ws);
          let code = generateRoomCode();
          while (rooms.has(code)) code = generateRoomCode();
          const characterId: CharacterId = VALID_CHARACTERS.has(msg.characterId) ? msg.characterId : 'red';
          const ownerPlayer: LobbyPlayer = {
            id: playerId,
            slot: 0,
            name: sanitizeName(msg.name),
            characterId,
            skinId: (sanitizeText(msg.skinId || 'classic', 20) as SkinId) || 'classic',
            hatId: (sanitizeText(msg.hatId || 'none', 20) as HatId) || 'none',
            accessoryId: (sanitizeText(msg.accessoryId || 'none', 20) as AccessoryId) || 'none',
            ready: true,
            isOwner: true,
            team: 0,
            connected: true,
          };
          const room: ActiveRoom = {
            code,
            isPrivate: false,
            mapId: sanitizeText(msg.mapId || 'green_forest', 40) || 'green_forest',
            mode: 'public',
            ownerId: playerId,
            status: 'lobby',
            players: [ownerPlayer],
            maxPlayers: 4,
            matchDuration: 90,
            createdAt: Date.now(),
            playerStates: new Map(),
            sockets: new Map([[playerId, ws]]),
            chat: [],
            crates: [],
            matchEndsAt: 0,
            lastTickAt: Date.now(),
          };
          rooms.set(code, room);
          socketToRoom.set(ws, { roomCode: code, playerId });
          sendJson(ws, { type: 'room_joined', room: toPublicRoomInfo(room), playerId, chat: room.chat });
          return;
        }
      }

      const link = socketToRoom.get(ws);
      if (!link) return;
      const room = rooms.get(link.roomCode);
      if (!room) return;
      const me = room.players.find((p) => p.id === link.playerId);
      if (!me) return;

      // LEAVE ROOM
      if (msg.type === 'leave_room') {
        removePlayerFromRoom(ws);
        sendJson(ws, { type: 'left_room' });
        return;
      }

      // TOGGLE READY
      if (msg.type === 'toggle_ready') {
        me.ready = !me.ready;
        broadcastToRoom(room, { type: 'room_updated', room: toPublicRoomInfo(room) });
        return;
      }

      // UPDATE CHARACTER / LOADOUT IN LOBBY
      if (msg.type === 'update_profile') {
        if (msg.name) me.name = sanitizeName(msg.name);
        if (VALID_CHARACTERS.has(msg.characterId)) me.characterId = msg.characterId;
        if (msg.skinId) me.skinId = sanitizeText(msg.skinId, 20) as SkinId;
        if (msg.hatId) me.hatId = sanitizeText(msg.hatId, 20) as HatId;
        if (msg.accessoryId) me.accessoryId = sanitizeText(msg.accessoryId, 20) as AccessoryId;
        broadcastToRoom(room, { type: 'room_updated', room: toPublicRoomInfo(room) });
        return;
      }

      // UPDATE ROOM SETTINGS (Owner only)
      if (msg.type === 'update_room' && room.ownerId === me.id) {
        if (msg.mapId) room.mapId = sanitizeText(msg.mapId, 40);
        if (VALID_MODES.has(msg.mode)) room.mode = msg.mode;
        if (typeof msg.isPrivate === 'boolean') room.isPrivate = msg.isPrivate;
        if (msg.matchDuration) room.matchDuration = Math.min(300, Math.max(45, Number(msg.matchDuration) || 90));
        broadcastToRoom(room, { type: 'room_updated', room: toPublicRoomInfo(room) });
        return;
      }

      // LOBBY CHAT
      if (msg.type === 'chat_message') {
        const text = sanitizeText(msg.text, 100);
        if (!text) return;
        const chatMsg: ChatMessage = {
          id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderName: me.name,
          characterId: me.characterId,
          text,
          timestamp: Date.now(),
        };
        room.chat.push(chatMsg);
        if (room.chat.length > 40) room.chat.shift();
        broadcastToRoom(room, { type: 'chat_message', message: chatMsg });
        return;
      }

      // START GAME (Owner only)
      if (msg.type === 'start_match') {
        if (room.ownerId !== me.id) {
          sendJson(ws, { type: 'error', message: 'Only the room owner can start the match.' });
          return;
        }
        startMatch(room);
        return;
      }

      // RETURN TO LOBBY (Owner or after results)
      if (msg.type === 'return_to_lobby') {
        clearRoomTimers(room);
        room.status = 'lobby';
        room.players.forEach((p) => {
          p.ready = p.isOwner;
        });
        broadcastToRoom(room, { type: 'room_updated', room: toPublicRoomInfo(room) });
        return;
      }

      // REAL-TIME PLAYER STATE UPDATE
      if (msg.type === 'player_state' && room.status === 'playing') {
        const ps = room.playerStates.get(me.id);
        if (!ps) return;
        const x = Number(msg.x);
        const y = Number(msg.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        ps.x = Math.max(-40, Math.min(1320, x));
        ps.y = Math.max(-120, Math.min(840, y));
        ps.vx = Number(msg.vx) || 0;
        ps.vy = Number(msg.vy) || 0;
        ps.facing = msg.facing === -1 ? -1 : 1;
        ps.grounded = Boolean(msg.grounded);
        ps.weapon = (['pistol', 'sword', 'blaster', 'shotgun'].includes(msg.weapon) ? msg.weapon : ps.weapon) as WeaponId;
        ps.attackAnim = Number(msg.attackAnim) || 0;
        ps.dashTimer = Number(msg.dashTimer) || 0;
        ps.specialCooldown = Number(msg.specialCooldown) || 0;
        broadcastToRoom(room, {
          type: 'remote_state',
          player: {
            id: ps.id,
            x: ps.x,
            y: ps.y,
            vx: ps.vx,
            vy: ps.vy,
            facing: ps.facing,
            grounded: ps.grounded,
            weapon: ps.weapon,
            attackAnim: ps.attackAnim,
            dashTimer: ps.dashTimer,
            hp: ps.hp,
            alive: ps.alive,
          },
        }, me.id);
        return;
      }

      // REAL-TIME COMBAT ACTIONS
      if (msg.type === 'combat_action' && room.status === 'playing') {
        broadcastToRoom(room, {
          type: 'remote_action',
          playerId: me.id,
          action: msg.action,
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
          facing: msg.facing === -1 ? -1 : 1,
          weapon: msg.weapon || 'pistol',
          characterId: me.characterId,
        }, me.id);
        return;
      }

      // DAMAGE REPORT (from attacker client, validated against room state)
      if (msg.type === 'hit_event' && room.status === 'playing') {
        const victim = room.playerStates.get(String(msg.victimId || ''));
        const attacker = room.playerStates.get(me.id);
        if (!victim || !victim.alive || !attacker || victim.id === attacker.id) return;
        if (room.mode === 'team' && victim.team === attacker.team) return;
        if (victim.invulnTimer > 0 && Date.now() - victim.invulnTimer < 1200) return;

        const dmg = Math.max(1, Math.min(45, Number(msg.damage) || 15));
        victim.hp = Math.max(0, victim.hp - dmg);

        if (victim.hp <= 0) {
          victim.alive = false;
          victim.deaths += 1;
          attacker.kills += 1;
          attacker.score += 100;
          broadcastToRoom(room, {
            type: 'player_eliminated',
            victimId: victim.id,
            killerId: attacker.id,
            killerName: attacker.name,
            victimName: victim.name,
            killerKills: attacker.kills,
            killerScore: attacker.score,
            victimDeaths: victim.deaths,
          });
          // Schedule authoritative respawn
          setTimeout(() => {
            if (room.status !== 'playing') return;
            const current = room.playerStates.get(victim.id);
            if (!current) return;
            const spawns = MAP_SPAWNS[room.mapId] || MAP_SPAWNS.green_forest;
            const sp = spawns[Math.floor(Math.random() * spawns.length)];
            current.hp = current.maxHp;
            current.alive = true;
            current.x = sp.x;
            current.y = sp.y;
            current.invulnTimer = Date.now();
            broadcastToRoom(room, {
              type: 'player_respawned',
              playerId: current.id,
              x: current.x,
              y: current.y,
              hp: current.hp,
            });
          }, 2200);
        } else {
          broadcastToRoom(room, {
            type: 'player_damaged',
            victimId: victim.id,
            attackerId: attacker.id,
            hp: victim.hp,
            damage: dmg,
          });
        }
        return;
      }

      // SELF HAZARD DEATH
      if (msg.type === 'hazard_death' && room.status === 'playing') {
        const victim = room.playerStates.get(me.id);
        if (!victim || !victim.alive) return;
        victim.hp = 0;
        victim.alive = false;
        victim.deaths += 1;
        broadcastToRoom(room, {
          type: 'player_eliminated',
          victimId: victim.id,
          killerId: null,
          killerName: 'ARENA',
          victimName: victim.name,
          victimDeaths: victim.deaths,
        });
        setTimeout(() => {
          if (room.status !== 'playing') return;
          const current = room.playerStates.get(victim.id);
          if (!current) return;
          const spawns = MAP_SPAWNS[room.mapId] || MAP_SPAWNS.green_forest;
          const sp = spawns[Math.floor(Math.random() * spawns.length)];
          current.hp = current.maxHp;
          current.alive = true;
          current.x = sp.x;
          current.y = sp.y;
          current.invulnTimer = Date.now();
          broadcastToRoom(room, {
            type: 'player_respawned',
            playerId: current.id,
            x: current.x,
            y: current.y,
            hp: current.hp,
          });
        }, 2000);
        return;
      }

      // CRATE PICKUP
      if (msg.type === 'pickup_crate' && room.status === 'playing') {
        const idx = room.crates.findIndex((c) => c.id === msg.crateId);
        if (idx === -1) return;
        const [crate] = room.crates.splice(idx, 1);
        const ps = room.playerStates.get(me.id);
        if (ps) {
          if (crate.kind === 'health') ps.hp = Math.min(ps.maxHp, ps.hp + 45);
          if (crate.kind === 'shield') ps.hp = Math.min(ps.maxHp + 25, ps.hp + 30);
          if (crate.kind === 'coin') ps.score += 50;
          if (crate.kind === 'weapon_blaster') ps.weapon = 'blaster';
          if (crate.kind === 'weapon_shotgun') ps.weapon = 'shotgun';
          if (crate.kind === 'weapon_sword') ps.weapon = 'sword';
        }
        broadcastToRoom(room, {
          type: 'crate_collected',
          crateId: crate.id,
          playerId: me.id,
          kind: crate.kind,
          hp: ps?.hp,
          score: ps?.score,
          weapon: ps?.weapon,
        });
      }
    });

    ws.on('close', () => {
      removePlayerFromRoom(ws);
    });

    ws.on('error', () => {
      removePlayerFromRoom(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Stickman Battle server running at http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start Stickman Battle server:', err);
  process.exit(1);
});
