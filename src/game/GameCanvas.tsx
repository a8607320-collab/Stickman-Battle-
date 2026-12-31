import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Home,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  Zap,
  RefreshCw,
} from 'lucide-react';
import type {
  GameMode,
  GameSettings,
  MatchCrate,
  MatchResultEntry,
  NetPlayerState,
  PlayerProfile,
  RoomInfo,
  WeaponId,
  CharacterId,
} from '../types/game';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
} from '../types/game';
import { getMap } from '../data/maps';
import { getCharacter, CHARACTERS } from '../data/characters';
import { drawMap, getPlatformPos } from './mapRenderer';
import { drawStickman } from './stickmanRenderer';
import { mpClient } from './multiplayerClient';
import { arcadeAudio } from '../utils/audio';

interface Projectile {
  id: string;
  ownerId: string;
  ownerTeam: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  damage: number;
  life: number;
  isLocal: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

interface LocalFighter extends NetPlayerState {
  jumpsLeft: number;
  attackCooldown: number;
  hitFlash: number;
  isBot?: boolean;
  botThinkTimer?: number;
  botTargetX?: number;
  botMoveDir?: number;
  targetX?: number;
  targetY?: number;
  shieldActive: number;
}

interface KillFeedItem {
  id: string;
  killer: string;
  victim: string;
  time: number;
}

interface Props {
  mode: GameMode;
  mapId: string;
  profile: PlayerProfile;
  settings: GameSettings;
  isOnline: boolean;
  onlineRoom: RoomInfo | null;
  initialPlayers: NetPlayerState[] | null;
  initialCrates: MatchCrate[];
  initialTimeLeft: number;
  onExitMenu: () => void;
  onMatchEnd: (results: MatchResultEntry[], survivalWave?: number) => void;
  onToggleMute: () => void;
  onPlayAgain: () => void;
}

const WEAPON_ORDER: WeaponId[] = ['pistol', 'sword', 'blaster', 'shotgun'];

export function GameCanvas({
  mode,
  mapId,
  profile,
  settings,
  isOnline,
  onlineRoom,
  initialPlayers,
  initialCrates,
  initialTimeLeft,
  onExitMenu,
  onMatchEnd,
  onToggleMute,
  onPlayAgain,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [hudPlayers, setHudPlayers] = useState<Array<{ id: string; slot: number; name: string; characterId: CharacterId; kills: number; score: number; hp: number; maxHp: number; alive: boolean; team: 0 | 1 }>>([]);
  const [timeLeft, setTimeLeft] = useState(initialTimeLeft || 90);
  const [myWeapon, setMyWeapon] = useState<WeaponId>('pistol');
  const [myHp, setMyHp] = useState(100);
  const [mySpecialReady, setMySpecialReady] = useState(true);
  const [survivalWave, setSurvivalWave] = useState(1);
  const [killFeed, setKillFeed] = useState<KillFeedItem[]>([]);
  const [showTouch, setShowTouch] = useState(false);

  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const inputRef = useRef({
    left: false,
    right: false,
    jumpPressed: false,
    attackHeld: false,
    specialPressed: false,
    switchWeaponPressed: false,
  });

  useEffect(() => {
    const isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 920);
    setShowTouch(
      settings.touchControls === 'on' || (settings.touchControls === 'auto' && isTouchDevice)
    );
  }, [settings.touchControls]);

  const addKillFeed = useCallback((killer: string, victim: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setKillFeed((prev) => [{ id, killer, victim, time: Date.now() }, ...prev].slice(0, 4));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const map = getMap(mapId);
    const localId = isOnline ? (mpClient.playerId || 'local') : 'local';

    // Initialize fighters
    const fighters = new Map<string, LocalFighter>();
    const projectiles: Projectile[] = [];
    const particles: Particle[] = [];
    const texts: FloatingText[] = [];
    let crates: MatchCrate[] = [...(initialCrates || [])];

    const addFighter = (data: NetPlayerState, isBot = false) => {
      fighters.set(data.id, {
        ...data,
        jumpsLeft: 2,
        attackCooldown: 0,
        hitFlash: 0,
        isBot,
        botThinkTimer: 0,
        botMoveDir: 0,
        targetX: data.x,
        targetY: data.y,
        shieldActive: 0,
      });
    };

    if (isOnline && initialPlayers && initialPlayers.length > 0) {
      for (const p of initialPlayers) {
        addFighter(p, false);
      }
    } else {
      // Offline / Practice / Survival / Local FFA / Team Battle
      const sp0 = map.spawns[0];
      addFighter({
        id: 'local',
        slot: 0,
        name: profile.name,
        characterId: profile.characterId,
        skinId: profile.skinId,
        hatId: profile.hatId,
        accessoryId: profile.accessoryId,
        team: 0,
        x: sp0.x,
        y: sp0.y,
        vx: 0,
        vy: 0,
        facing: 1,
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
      });

      const botCandidates = CHARACTERS.filter((c) => c.id !== profile.characterId);
      const botCount = mode === 'practice' ? 2 : 3;
      for (let i = 0; i < botCount; i++) {
        const ch = botCandidates[i % botCandidates.length];
        const sp = map.spawns[(i + 1) % map.spawns.length];
        addFighter(
          {
            id: `bot-${i + 1}`,
            slot: i + 1,
            name: mode === 'practice' ? `DUMMY_${i + 1}` : ch.name.split(' ')[0] + '_CPU',
            characterId: ch.id,
            skinId: 'classic',
            hatId: i === 0 ? 'ninja' : 'none',
            accessoryId: 'none',
            team: mode === 'team' ? (i === 0 ? 0 : 1) : (1 as 0 | 1),
            x: sp.x,
            y: sp.y,
            vx: 0,
            vy: 0,
            facing: -1,
            hp: mode === 'survival' ? 70 : 100,
            maxHp: mode === 'survival' ? 70 : 100,
            kills: 0,
            deaths: 0,
            score: 0,
            alive: true,
            respawnTimer: 0,
            weapon: i === 1 ? 'sword' : 'pistol',
            attackAnim: 0,
            specialCooldown: 0,
            grounded: false,
            invulnTimer: 1,
            dashTimer: 0,
          },
          true
        );
      }
    }

    let elapsed = 0;
    let remainingSec = initialTimeLeft || (mode === 'survival' ? 180 : 90);
    let lastCrateSpawn = 0;
    let currentWave = 1;
    let shake = 0;
    let matchEnded = false;
    let lastHudSync = 0;
    let lastNetSend = 0;
    let lastTs = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count = 12, speed = 220) => {
      const cap = settings.graphics === 'low' ? 0.5 : 1;
      for (let i = 0; i < Math.round(count * cap); i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 40,
          size: 4 + Math.random() * 5,
          color,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          gravity: 540,
        });
      }
    };

    const spawnText = (x: number, y: number, text: string, color: string) => {
      texts.push({ x, y, vy: -65, text, color, life: 0.85 });
    };

    const fireWeapon = (f: LocalFighter, isLocalOwner: boolean, silent = false) => {
      const ch = getCharacter(f.characterId);
      const dmgMul = ch.powerBonus;
      const sx = f.x + f.facing * 24;
      const sy = f.y - 34;

      if (!silent) arcadeAudio.playShoot(f.weapon);

      if (f.weapon === 'pistol') {
        f.attackCooldown = 0.28;
        f.attackAnim = 0.16;
        projectiles.push({
          id: `pr-${Date.now()}-${Math.random()}`,
          ownerId: f.id,
          ownerTeam: f.team,
          x: sx,
          y: sy,
          vx: f.facing * 720,
          vy: 0,
          color: '#ffe552',
          radius: 5,
          damage: Math.round(16 * dmgMul),
          life: 1.4,
          isLocal: isLocalOwner,
        });
        spawnBurst(sx, sy, '#fff29c', 5, 110);
      } else if (f.weapon === 'blaster') {
        f.attackCooldown = 0.2;
        f.attackAnim = 0.15;
        projectiles.push({
          id: `pr-${Date.now()}-${Math.random()}`,
          ownerId: f.id,
          ownerTeam: f.team,
          x: sx,
          y: sy,
          vx: f.facing * 860,
          vy: (Math.random() - 0.5) * 30,
          color: '#38f8ff',
          radius: 6,
          damage: Math.round(18 * dmgMul),
          life: 1.3,
          isLocal: isLocalOwner,
        });
        spawnBurst(sx, sy, '#38f8ff', 6, 130);
      } else if (f.weapon === 'shotgun') {
        f.attackCooldown = 0.62;
        f.attackAnim = 0.22;
        for (const vy of [-130, 0, 130]) {
          projectiles.push({
            id: `pr-${Date.now()}-${Math.random()}`,
            ownerId: f.id,
            ownerTeam: f.team,
            x: sx,
            y: sy,
            vx: f.facing * 640,
            vy,
            color: '#ff981a',
            radius: 5,
            damage: Math.round(12 * dmgMul),
            life: 0.55,
            isLocal: isLocalOwner,
          });
        }
        spawnBurst(sx, sy, '#ff881a', 10, 180);
        if (isLocalOwner && settings.screenShake) shake = Math.max(shake, 5);
      } else if (f.weapon === 'sword') {
        f.attackCooldown = 0.34;
        f.attackAnim = 0.24;
        if (isLocalOwner) {
          for (const other of fighters.values()) {
            if (other.id === f.id || !other.alive) continue;
            if (mode === 'team' && other.team === f.team) continue;
            const dx = other.x - f.x;
            const dy = other.y - f.y;
            if (Math.abs(dy) < 58 && dx * f.facing > -18 && Math.abs(dx) < 88) {
              applyDamage(other, f, Math.round(28 * dmgMul));
              other.vx += f.facing * 260;
              other.vy = -180;
            }
          }
        }
      }
    };

    const triggerSpecial = (f: LocalFighter, isLocalOwner: boolean, silent = false) => {
      if (f.specialCooldown > 0 && isLocalOwner) return;
      const ch = getCharacter(f.characterId);
      f.specialCooldown = 5.5;
      if (!silent) arcadeAudio.playSpecial();
      spawnBurst(f.x, f.y - 30, ch.highlight, 18, 280);
      if (isLocalOwner && settings.screenShake) shake = Math.max(shake, 7);

      if (f.characterId === 'blue' || f.characterId === 'silver' || f.characterId === 'purple') {
        f.dashTimer = 0.24;
        f.vx = f.facing * 780;
        f.vy = -40;
        if (f.characterId === 'silver') f.invulnTimer = 0.8;
        if (isLocalOwner) {
          for (const other of fighters.values()) {
            if (other.id === f.id || !other.alive) continue;
            if (mode === 'team' && other.team === f.team) continue;
            if (Math.hypot(other.x - f.x, other.y - f.y) < 115) {
              applyDamage(other, f, 28);
            }
          }
        }
      } else if (f.characterId === 'white') {
        f.hp = Math.min(f.maxHp, f.hp + 25);
        spawnText(f.x, f.y - 72, '+25 HP', '#3ef086');
        if (isLocalOwner) {
          for (const other of fighters.values()) {
            if (other.id === f.id || !other.alive) continue;
            if (mode === 'team' && other.team === f.team) continue;
            if (Math.hypot(other.x - f.x, other.y - f.y) < 140) {
              applyDamage(other, f, 18);
              other.vx += Math.sign(other.x - f.x || 1) * 320;
            }
          }
        }
      } else if (f.characterId === 'yellow' || f.characterId === 'green') {
        if (f.characterId === 'green') f.vy = -560;
        if (isLocalOwner) {
          for (const other of fighters.values()) {
            if (other.id === f.id || !other.alive) continue;
            if (mode === 'team' && other.team === f.team) continue;
            if (Math.hypot(other.x - f.x, other.y - f.y) < 155) {
              applyDamage(other, f, 32);
              other.vy = -260;
            }
          }
        }
      } else {
        // Fan projectile special (red, orange, black, pink, cyan, gold)
        for (const vy of [-110, 0, 110]) {
          projectiles.push({
            id: `sp-${Date.now()}-${Math.random()}`,
            ownerId: f.id,
            ownerTeam: f.team,
            x: f.x + f.facing * 26,
            y: f.y - 34,
            vx: f.facing * 790,
            vy,
            color: ch.highlight,
            radius: f.characterId === 'orange' || f.characterId === 'gold' ? 9 : 7,
            damage: Math.round(22 * ch.powerBonus),
            life: 1.4,
            isLocal: isLocalOwner,
          });
        }
      }
    };

    const applyDamage = (victim: LocalFighter, attacker: LocalFighter | null, dmg: number) => {
      if (!victim.alive || victim.invulnTimer > 0) return;

      if (isOnline && attacker && attacker.id === localId) {
        mpClient.send({
          type: 'hit_event',
          victimId: victim.id,
          damage: dmg,
        });
        victim.hitFlash = 0.12;
        spawnBurst(victim.x, victim.y - 30, '#ff8f1f', 8, 180);
        spawnText(victim.x, victim.y - 68, `-${dmg}`, '#ffe04a');
        arcadeAudio.playHit();
        return;
      }

      if (isOnline) return; // Authoritative online damage comes from server events

      // Offline damage handling
      victim.hp = Math.max(0, victim.hp - dmg);
      victim.hitFlash = 0.14;
      spawnBurst(victim.x, victim.y - 30, getCharacter(victim.characterId).body, 9, 190);
      spawnText(victim.x, victim.y - 68, `-${dmg}`, '#ffe04a');
      arcadeAudio.playHit();
      if (settings.screenShake) shake = Math.max(shake, 4);

      if (victim.hp <= 0) {
        victim.alive = false;
        victim.deaths += 1;
        victim.respawnTimer = 2.0;
        spawnBurst(victim.x, victim.y - 28, '#ff5919', 26, 320);
        arcadeAudio.playKO();
        if (attacker) {
          attacker.kills += 1;
          attacker.score += 100;
          addKillFeed(attacker.name, victim.name);
        } else {
          addKillFeed('ARENA', victim.name);
        }

        // Survival wave progression
        if (mode === 'survival' && victim.id === 'local') {
          finishOfflineMatch();
        } else if (mode === 'survival' && victim.isBot) {
          const livingBots = Array.from(fighters.values()).filter((x) => x.isBot && x.alive);
          if (livingBots.length === 0) {
            currentWave += 1;
            setSurvivalWave(currentWave);
            const me = fighters.get('local');
            if (me) {
              me.hp = Math.min(me.maxHp, me.hp + 35);
              me.score += 200;
              spawnText(me.x, me.y - 80, `WAVE ${currentWave}!`, '#3ef086');
            }
            for (const b of fighters.values()) {
              if (b.isBot) {
                const sp = map.spawns[Math.floor(Math.random() * map.spawns.length)];
                b.x = sp.x;
                b.y = sp.y;
                b.maxHp = 65 + currentWave * 15;
                b.hp = b.maxHp;
                b.alive = true;
                b.respawnTimer = 0;
              }
            }
          }
        }
      }
    };

    const finishOfflineMatch = () => {
      if (matchEnded) return;
      matchEnded = true;
      const list = Array.from(fighters.values());
      const sorted = [...list].sort((a, b) => b.kills - a.kills || b.score - a.score || a.deaths - b.deaths);
      const topKills = sorted[0]?.kills ?? 0;

      const results: MatchResultEntry[] = sorted.map((p, idx) => {
        const isWinner =
          mode === 'survival'
            ? p.id === 'local' && p.alive
            : mode === 'team'
            ? p.team === (list.filter((x) => x.team === 0).reduce((s, x) => s + x.kills, 0) >=
                list.filter((x) => x.team === 1).reduce((s, x) => s + x.kills, 0)
                ? 0
                : 1)
            : idx === 0 && (topKills > 0 || p.score >= (sorted[1]?.score ?? 0));
        return {
          id: p.id,
          name: p.name,
          characterId: p.characterId,
          team: p.team,
          kills: p.kills,
          deaths: p.deaths,
          score: p.score,
          isWinner,
          coinsEarned: p.id === 'local' ? Math.max(40, p.kills * 25 + (isWinner ? 140 : 40)) : 0,
        };
      });

      onMatchEnd(results, mode === 'survival' ? currentWave : undefined);
    };

    // Multiplayer event subscription
    const unsubscribe = isOnline
      ? mpClient.onMessage((msg) => {
          if (msg.type === 'remote_state' && msg.player) {
            const rf = fighters.get(msg.player.id);
            if (rf && rf.id !== localId) {
              rf.targetX = msg.player.x;
              rf.targetY = msg.player.y;
              rf.vx = msg.player.vx;
              rf.vy = msg.player.vy;
              rf.facing = msg.player.facing;
              rf.grounded = msg.player.grounded;
              rf.weapon = msg.player.weapon;
              rf.attackAnim = msg.player.attackAnim;
              rf.dashTimer = msg.player.dashTimer;
              rf.hp = msg.player.hp;
              rf.alive = msg.player.alive;
            }
          } else if (msg.type === 'remote_action' && msg.playerId !== localId) {
            const rf = fighters.get(msg.playerId);
            if (!rf) return;
            rf.facing = msg.facing;
            rf.weapon = msg.weapon;
            if (msg.action === 'attack') fireWeapon(rf, false, false);
            if (msg.action === 'special') triggerSpecial(rf, false, false);
          } else if (msg.type === 'player_damaged') {
            const vf = fighters.get(msg.victimId);
            if (vf) {
              vf.hp = msg.hp;
              vf.hitFlash = 0.14;
              spawnBurst(vf.x, vf.y - 30, '#ff8f1f', 8, 170);
              spawnText(vf.x, vf.y - 68, `-${msg.damage}`, '#ffe04a');
              if (vf.id === localId) {
                arcadeAudio.playHit();
                if (settings.screenShake) shake = Math.max(shake, 5);
              }
            }
          } else if (msg.type === 'player_eliminated') {
            const vf = fighters.get(msg.victimId);
            if (vf) {
              vf.alive = false;
              vf.hp = 0;
              vf.deaths = msg.victimDeaths ?? vf.deaths + 1;
              spawnBurst(vf.x, vf.y - 28, '#ff5919', 26, 300);
            }
            if (msg.killerId) {
              const kf = fighters.get(msg.killerId);
              if (kf) {
                kf.kills = msg.killerKills ?? kf.kills + 1;
                kf.score = msg.killerScore ?? kf.score + 100;
              }
            }
            addKillFeed(msg.killerName || 'ARENA', msg.victimName || 'PLAYER');
            arcadeAudio.playKO();
          } else if (msg.type === 'player_respawned') {
            const rf = fighters.get(msg.playerId);
            if (rf) {
              rf.alive = true;
              rf.hp = msg.hp ?? rf.maxHp;
              rf.x = msg.x;
              rf.y = msg.y;
              rf.targetX = msg.x;
              rf.targetY = msg.y;
              rf.invulnTimer = 1.4;
              spawnBurst(rf.x, rf.y - 24, '#38f8ff', 14, 180);
            }
          } else if (msg.type === 'crate_spawned' && msg.crate) {
            if (!crates.some((c) => c.id === msg.crate.id)) {
              crates.push(msg.crate);
            }
          } else if (msg.type === 'crate_collected') {
            crates = crates.filter((c) => c.id !== msg.crateId);
            const pf = fighters.get(msg.playerId);
            if (pf) {
              if (typeof msg.hp === 'number') pf.hp = msg.hp;
              if (typeof msg.score === 'number') pf.score = msg.score;
              if (msg.weapon) pf.weapon = msg.weapon;
              spawnText(pf.x, pf.y - 76, msg.kind.replace('weapon_', '').toUpperCase(), '#3ef086');
              if (pf.id === localId) arcadeAudio.playPickup();
            }
          } else if (msg.type === 'timer_tick') {
            remainingSec = msg.timeLeft;
            setTimeLeft(msg.timeLeft);
          } else if (msg.type === 'player_left') {
            fighters.delete(msg.playerId);
          } else if (msg.type === 'match_ended') {
            matchEnded = true;
            onMatchEnd(msg.results || []);
          }
        })
      : () => {};

    // Keyboard bindings
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!isOnline) setPaused((prev) => !prev);
        return;
      }
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
        if (!e.repeat) inputRef.current.jumpPressed = true;
      }
      if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter') {
        inputRef.current.attackHeld = true;
      }
      if (e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'KeyE') {
        if (!e.repeat) inputRef.current.specialPressed = true;
      }
      if (e.code === 'KeyQ' || e.code === 'ShiftLeft') {
        if (!e.repeat) inputRef.current.switchWeaponPressed = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = false;
      if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter') {
        inputRef.current.attackHeld = false;
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;

    const updatePhysicsForFighter = (f: LocalFighter, dt: number, isLocalUser: boolean) => {
      if (!f.alive) {
        if (!isOnline && !(mode === 'survival' && f.id === 'local')) {
          f.respawnTimer -= dt;
          if (f.respawnTimer <= 0 && !(mode === 'survival' && f.isBot)) {
            const sp = map.spawns[Math.floor(Math.random() * map.spawns.length)];
            f.x = sp.x;
            f.y = sp.y;
            f.vx = 0;
            f.vy = 0;
            f.hp = f.maxHp;
            f.alive = true;
            f.invulnTimer = 1.4;
            spawnBurst(f.x, f.y - 24, '#38f8ff', 14, 180);
          }
        }
        return;
      }

      if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
      if (f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);
      if (f.attackAnim > 0) f.attackAnim = Math.max(0, f.attackAnim - dt);
      if (f.specialCooldown > 0) f.specialCooldown = Math.max(0, f.specialCooldown - dt);
      if (f.dashTimer > 0) f.dashTimer = Math.max(0, f.dashTimer - dt);

      const ch = getCharacter(f.characterId);
      const moveSpeed = 335 * ch.speedBonus;

      if (isLocalUser) {
        const inp = inputRef.current;
        if (inp.switchWeaponPressed) {
          inp.switchWeaponPressed = false;
          const nextIdx = (WEAPON_ORDER.indexOf(f.weapon) + 1) % WEAPON_ORDER.length;
          f.weapon = WEAPON_ORDER[nextIdx];
          arcadeAudio.playClick();
        }
        if (f.dashTimer <= 0) {
          if (inp.left && !inp.right) {
            f.vx = -moveSpeed;
            f.facing = -1;
          } else if (inp.right && !inp.left) {
            f.vx = moveSpeed;
            f.facing = 1;
          } else {
            f.vx *= Math.pow(0.001, dt);
            if (Math.abs(f.vx) < 8) f.vx = 0;
          }
        }
        if (inp.jumpPressed) {
          inp.jumpPressed = false;
          if (f.jumpsLeft > 0) {
            const isDouble = !f.grounded;
            f.vy = isDouble ? -590 : -640;
            f.grounded = false;
            f.jumpsLeft -= 1;
            arcadeAudio.playJump(isDouble);
            spawnBurst(f.x, f.y, isDouble ? '#7df0ff' : '#ffffff', 6, 100);
          }
        }
        if (inp.attackHeld && f.attackCooldown <= 0) {
          fireWeapon(f, true);
          if (isOnline) {
            mpClient.send({
              type: 'combat_action',
              action: 'attack',
              x: f.x,
              y: f.y,
              facing: f.facing,
              weapon: f.weapon,
            });
          }
        }
        if (inp.specialPressed) {
          inp.specialPressed = false;
          if (f.specialCooldown <= 0) {
            triggerSpecial(f, true);
            if (isOnline) {
              mpClient.send({
                type: 'combat_action',
                action: 'special',
                x: f.x,
                y: f.y,
                facing: f.facing,
                weapon: f.weapon,
              });
            }
          }
        }
      } else if (f.isBot) {
        // Smart fun AI for offline modes only
        f.botThinkTimer = (f.botThinkTimer ?? 0) - dt;
        const enemies = Array.from(fighters.values()).filter(
          (o) => o.id !== f.id && o.alive && (mode !== 'team' || o.team !== f.team)
        );
        const target = enemies.sort(
          (a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y)
        )[0];

        if (target && mode !== 'practice') {
          const dx = target.x - f.x;
          const dy = target.y - f.y;
          f.facing = dx >= 0 ? 1 : -1;
          if (f.botThinkTimer <= 0) {
            f.botThinkTimer = 0.28 + Math.random() * 0.25;
            if (Math.abs(dx) > 190) {
              f.botMoveDir = dx > 0 ? 1 : -1;
            } else if (Math.abs(dx) < 85 && f.weapon !== 'sword') {
              f.botMoveDir = dx > 0 ? -1 : 1;
            } else {
              f.botMoveDir = Math.random() > 0.5 ? 1 : -1;
            }
            if ((dy < -75 || Math.random() < 0.22) && f.jumpsLeft > 0) {
              f.vy = -620;
              f.grounded = false;
              f.jumpsLeft -= 1;
            }
          }
          f.vx = (f.botMoveDir ?? 0) * moveSpeed * 0.72;
          if (Math.abs(dy) < 70 && Math.abs(dx) < (f.weapon === 'sword' ? 88 : 560) && f.attackCooldown <= 0) {
            fireWeapon(f, true, true);
          }
        } else {
          // Practice mode dummy paces gently
          f.vx = Math.sin(elapsed * 1.4 + f.slot) * 45;
          f.facing = f.vx >= 0 ? 1 : -1;
        }
      }

      // Gravity & movement
      const prevY = f.y;
      f.vy += 1550 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;

      // Clamp world horizontal edges
      f.x = Math.max(24, Math.min(WORLD_WIDTH - 24, f.x));

      // Platform collisions (top landing)
      f.grounded = false;
      for (const pl of map.platforms) {
        const pos = getPlatformPos(pl, elapsed);
        if (
          f.vy >= 0 &&
          f.x + PLAYER_WIDTH * 0.42 > pos.x &&
          f.x - PLAYER_WIDTH * 0.42 < pos.x + pl.w &&
          prevY <= pos.y + 18 &&
          f.y >= pos.y
        ) {
          f.y = pos.y;
          if (pl.kind === 'bouncy') {
            f.vy = -880;
            f.jumpsLeft = 2;
            f.grounded = false;
            arcadeAudio.playBounce();
            spawnBurst(f.x, pos.y, '#38f8ff', 10, 160);
          } else {
            f.vy = 0;
            f.grounded = true;
            f.jumpsLeft = 2;
          }
        }
      }

      // Hazard checks
      for (const hz of map.hazards) {
        if (
          f.x > hz.x &&
          f.x < hz.x + hz.w &&
          f.y > hz.y &&
          f.y - PLAYER_HEIGHT < hz.y + hz.h
        ) {
          if (isLocalUser && isOnline) {
            mpClient.send({ type: 'hazard_death' });
            f.alive = false;
            f.hp = 0;
            spawnBurst(f.x, f.y - 20, '#ff5919', 24, 280);
          } else if (!isOnline) {
            f.invulnTimer = 0;
            applyDamage(f, null, 999);
          }
        }
      }
      if (f.y > WORLD_HEIGHT + 120) {
        if (isLocalUser && isOnline) {
          mpClient.send({ type: 'hazard_death' });
          f.alive = false;
          f.hp = 0;
        } else if (!isOnline) {
          f.invulnTimer = 0;
          applyDamage(f, null, 999);
        }
      }

      // Crate pickup check
      if (isLocalUser || (!isOnline && f.isBot)) {
        for (let i = crates.length - 1; i >= 0; i--) {
          const c = crates[i];
          if (Math.hypot(f.x - c.x, f.y - 28 - c.y) < 42) {
            if (isOnline && isLocalUser) {
              mpClient.send({ type: 'pickup_crate', crateId: c.id });
              crates.splice(i, 1);
            } else if (!isOnline) {
              crates.splice(i, 1);
              arcadeAudio.playPickup();
              if (c.kind === 'health') {
                f.hp = Math.min(f.maxHp, f.hp + 45);
                spawnText(f.x, f.y - 72, '+45 HP', '#3ef086');
              } else if (c.kind === 'coin') {
                f.score += 60;
                spawnText(f.x, f.y - 72, '+60 PTS', '#ffe04a');
              } else if (c.kind === 'shield') {
                f.invulnTimer = 3.0;
                spawnText(f.x, f.y - 72, 'SHIELD!', '#38f8ff');
              } else if (c.kind === 'weapon_blaster') {
                f.weapon = 'blaster';
                spawnText(f.x, f.y - 72, 'BLASTER', '#38f8ff');
              } else if (c.kind === 'weapon_shotgun') {
                f.weapon = 'shotgun';
                spawnText(f.x, f.y - 72, 'SHOTGUN', '#ff981a');
              } else if (c.kind === 'weapon_sword') {
                f.weapon = 'sword';
                spawnText(f.x, f.y - 72, 'SWORD', '#e2e8f0');
              }
            }
          }
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!pausedRef.current && !matchEnded) {
        elapsed += dt;
        if (shake > 0) shake = Math.max(0, shake - dt * 22);

        // Offline timer & crates
        if (!isOnline) {
          remainingSec = Math.max(0, remainingSec - dt);
          if (remainingSec <= 0 && mode !== 'practice') {
            finishOfflineMatch();
          }
          if (elapsed - lastCrateSpawn > 9 && crates.length < 4) {
            lastCrateSpawn = elapsed;
            const kinds: MatchCrate['kind'][] = ['health', 'weapon_blaster', 'weapon_shotgun', 'weapon_sword', 'coin', 'shield'];
            crates.push({
              id: `cr-${Date.now()}`,
              x: 160 + Math.random() * 960,
              y: 190 + Math.random() * 210,
              kind: kinds[Math.floor(Math.random() * kinds.length)],
              spawnedAt: Date.now(),
            });
          }
        }

        // Update fighters
        for (const f of fighters.values()) {
          if (isOnline && f.id !== localId) {
            // Smooth interpolation for remote players
            if (typeof f.targetX === 'number' && typeof f.targetY === 'number') {
              f.x += (f.targetX - f.x) * Math.min(1, dt * 16);
              f.y += (f.targetY - f.y) * Math.min(1, dt * 16);
            }
            if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
            if (f.attackAnim > 0) f.attackAnim = Math.max(0, f.attackAnim - dt);
          } else {
            updatePhysicsForFighter(f, dt, f.id === localId);
          }
        }

        // Send local state over WebSocket (~30Hz)
        if (isOnline && now - lastNetSend > 33) {
          lastNetSend = now;
          const me = fighters.get(localId);
          if (me) {
            mpClient.send({
              type: 'player_state',
              x: me.x,
              y: me.y,
              vx: me.vx,
              vy: me.vy,
              facing: me.facing,
              grounded: me.grounded,
              weapon: me.weapon,
              attackAnim: me.attackAnim,
              dashTimer: me.dashTimer,
              specialCooldown: me.specialCooldown,
            });
          }
        }

        // Update projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;

          let remove = p.life <= 0 || p.x < -30 || p.x > WORLD_WIDTH + 30 || p.y < -30 || p.y > WORLD_HEIGHT + 30;

          if (!remove) {
            // Check platform collision
            for (const pl of map.platforms) {
              const pos = getPlatformPos(pl, elapsed);
              if (p.x > pos.x && p.x < pos.x + pl.w && p.y > pos.y && p.y < pos.y + pl.h) {
                spawnBurst(p.x, p.y, p.color, 5, 110);
                remove = true;
                break;
              }
            }
          }

          if (!remove) {
            for (const f of fighters.values()) {
              if (!f.alive || f.id === p.ownerId) continue;
              if (mode === 'team' && f.team === p.ownerTeam) continue;
              if (
                p.x > f.x - 20 &&
                p.x < f.x + 20 &&
                p.y > f.y - PLAYER_HEIGHT - 8 &&
                p.y < f.y
              ) {
                const owner = fighters.get(p.ownerId) || null;
                if (p.isLocal) {
                  applyDamage(f, owner, p.damage);
                } else {
                  spawnBurst(p.x, p.y, p.color, 6, 130);
                }
                remove = true;
                break;
              }
            }
          }

          if (remove) projectiles.splice(i, 1);
        }

        // Update particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.vy += pt.gravity * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }

        // Update floating texts
        for (let i = texts.length - 1; i >= 0; i--) {
          const ft = texts[i];
          ft.y += ft.vy * dt;
          ft.life -= dt;
          if (ft.life <= 0) texts.splice(i, 1);
        }

        // Sync React HUD at ~10Hz
        if (now - lastHudSync > 100) {
          lastHudSync = now;
          const me = fighters.get(localId);
          if (me) {
            setMyWeapon(me.weapon);
            setMyHp(Math.round(me.hp));
            setMySpecialReady(me.specialCooldown <= 0);
          }
          if (!isOnline) setTimeLeft(Math.ceil(remainingSec));
          setHudPlayers(
            Array.from(fighters.values())
              .sort((a, b) => a.slot - b.slot)
              .map((p) => ({
                id: p.id,
                slot: p.slot,
                name: p.name,
                characterId: p.characterId,
                kills: p.kills,
                score: p.score,
                hp: Math.round(p.hp),
                maxHp: p.maxHp,
                alive: p.alive,
                team: p.team,
              }))
          );
        }
      }

      // RENDER FRAME
      ctx.save();
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
      }
      drawMap(ctx, map, elapsed, settings.graphics);

      // Draw floating crates
      for (const c of crates) {
        const bob = Math.sin(elapsed * 4 + c.x) * 6;
        const cx = Math.round(c.x);
        const cy = Math.round(c.y + bob);
        ctx.fillStyle = '#090a10';
        ctx.fillRect(cx - 19, cy - 19, 38, 38);
        const col =
          c.kind === 'health'
            ? '#22c55e'
            : c.kind === 'coin'
            ? '#facc15'
            : c.kind === 'shield'
            ? '#38bdf8'
            : '#f97316';
        ctx.fillStyle = col;
        ctx.fillRect(cx - 15, cy - 15, 30, 30);
        ctx.fillStyle = '#090a10';
        ctx.font = 'bold 14px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const glyph =
          c.kind === 'health' ? '+' : c.kind === 'coin' ? '$' : c.kind === 'shield' ? 'S' : 'W';
        ctx.fillText(glyph, cx, cy + 1);
      }

      // Draw fighters
      for (const f of fighters.values()) {
        if (!f.alive) continue;
        const isInvuln = f.invulnTimer > 0 && Math.floor(elapsed * 12) % 2 === 0;
        if (isInvuln) ctx.globalAlpha = 0.65;

        const anim =
          f.dashTimer > 0
            ? 'dash'
            : !f.grounded
            ? f.vy < 0
              ? 'jump'
              : 'fall'
            : Math.abs(f.vx) > 25
            ? 'run'
            : 'idle';

        drawStickman(ctx, {
          x: f.x,
          y: f.y,
          scale: 1.04,
          facing: f.facing,
          characterId: f.characterId,
          skinId: f.skinId,
          hatId: f.hatId,
          accessoryId: f.accessoryId,
          weapon: f.weapon,
          anim,
          time: elapsed,
          attackProgress: f.attackAnim > 0 ? Math.min(1, f.attackAnim * 5) : 0,
          hitFlash: f.hitFlash > 0,
          showShadow: true,
        });
        ctx.globalAlpha = 1;

        // Player tag & compact HP bar overhead
        const label = f.id === localId ? 'YOU' : f.name.slice(0, 8);
        ctx.font = 'bold 10px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090a10';
        ctx.fillText(label, f.x + 1, f.y - 83);
        ctx.fillStyle = f.id === localId ? '#38f8ff' : '#ffffff';
        ctx.fillText(label, f.x, f.y - 84);

        const barW = 42;
        const ratio = Math.max(0, Math.min(1, f.hp / f.maxHp));
        ctx.fillStyle = '#090a10';
        ctx.fillRect(f.x - barW / 2 - 2, f.y - 78, barW + 4, 8);
        ctx.fillStyle = ratio > 0.5 ? '#2be62b' : ratio > 0.25 ? '#ffc414' : '#ff2e2e';
        ctx.fillRect(f.x - barW / 2, f.y - 76, barW * ratio, 4);
      }

      // Draw projectiles
      for (const p of projectiles) {
        ctx.fillStyle = '#090a10';
        ctx.fillRect(p.x - p.radius - 2, p.y - p.radius - 2, (p.radius + 2) * 2, (p.radius + 2) * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
        // Trail spark
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(p.x - Math.sign(p.vx) * 12, p.y - 2, 8, 4);
      }

      // Draw particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = '#090a10';
        ctx.fillRect(pt.x - pt.size / 2 - 1, pt.y - pt.size / 2 - 1, pt.size + 2, pt.size + 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Floating texts
      for (const ft of texts) {
        ctx.globalAlpha = Math.min(1, ft.life * 2);
        ctx.font = 'bold 13px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090a10';
        ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      unsubscribe();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    mapId,
    mode,
    isOnline,
    profile,
    settings.graphics,
    settings.screenShake,
    initialPlayers,
    initialCrates,
    initialTimeLeft,
    addKillFeed,
    onMatchEnd,
  ]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const slotColors = ['#ef2626', '#1685ff', '#1ed929', '#facc15'];

  return (
    <div className="relative w-full h-full bg-[#090d1f] flex items-center justify-center overflow-hidden">
      {/* Full-viewport crisp responsive canvas */}
      <canvas
        ref={canvasRef}
        width={WORLD_WIDTH}
        height={WORLD_HEIGHT}
        className="w-full h-full object-contain pixel-render bg-[#090d1f]"
      />

      {/* TOP HUD (matches reference P1-P4 boxes + timer + pause) */}
      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
        {/* Timer & Mode badge */}
        <div className="flex flex-col gap-1.5">
          <div className="border-4 border-[#090a10] bg-[#131726]/95 px-3 py-1.5 shadow-[0_4px_0_#090a10]">
            <div className="font-arcade text-xs sm:text-sm text-white tracking-wider tabular-nums">
              {mode === 'practice' ? 'PRACTICE' : `TIME: ${formatTimer(timeLeft)}`}
            </div>
          </div>
          {mode === 'survival' && (
            <div className="border-2 border-[#090a10] bg-[#115e59] px-2 py-0.5 font-arcade text-[10px] text-[#a7f3d0]">
              WAVE {survivalWave}
            </div>
          )}
          {isOnline && onlineRoom && (
            <div className="border-2 border-[#090a10] bg-[#0f172a]/90 px-2 py-0.5 font-arcade text-[10px] text-[#38f8ff]">
              ROOM: {onlineRoom.code}
            </div>
          )}
        </div>

        {/* Center P1-P4 Score Boxes */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {hudPlayers.slice(0, 4).map((p, idx) => (
            <div
              key={p.id}
              className="border-3 border-[#090a10] bg-[#0b1021]/95 min-w-[54px] sm:min-w-[74px] text-center shadow-[0_4px_0_#090a10] overflow-hidden"
            >
              <div
                className="font-arcade text-[10px] sm:text-xs font-bold py-0.5 text-white pixel-text-shadow"
                style={{ background: slotColors[idx] || getCharacter(p.characterId).body }}
              >
                P{idx + 1}
              </div>
              <div className="font-pixel text-sm sm:text-base py-1 text-white tabular-nums">
                {p.kills}
              </div>
            </div>
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={onToggleMute}
            aria-label="Toggle Sound"
            className="arcade-btn arcade-btn-slate w-10 h-10 sm:w-11 sm:h-11 rounded-md flex items-center justify-center text-white"
          >
            {settings.musicVolume > 0 || settings.sfxVolume > 0 ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            onClick={() => {
              arcadeAudio.playClick();
              setPaused((v) => !v);
            }}
            aria-label="Pause Game"
            className="arcade-btn arcade-btn-slate w-10 h-10 sm:w-11 sm:h-11 rounded-md flex items-center justify-center text-white"
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      </div>

      {/* Kill feed (top-right beneath pause) */}
      {killFeed.length > 0 && (
        <div className="absolute top-16 right-3 flex flex-col gap-1 items-end pointer-events-none">
          {killFeed.map((kf) => (
            <div
              key={kf.id}
              className="bg-[#090d1f]/85 border-2 border-[#090a10] px-2.5 py-1 font-arcade text-[10px] text-white"
            >
              <span className="text-[#ffe04a]">{kf.killer}</span> KO{' '}
              <span className="text-[#ff6b6b]">{kf.victim}</span>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Desktop Weapon/HP hint */}
      {!showTouch && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-[#090d1f]/85 border-3 border-[#090a10] px-4 py-1.5 pointer-events-none">
          <span className="font-arcade text-[11px] text-[#3ef086] tabular-nums">HP {myHp}</span>
          <span className="text-white/30">·</span>
          <span className="font-arcade text-[11px] text-[#ffe04a]">{myWeapon.toUpperCase()} [Q]</span>
          <span className="text-white/30">·</span>
          <span className={`font-arcade text-[11px] ${mySpecialReady ? 'text-[#38f8ff]' : 'text-white/40'}`}>
            {mySpecialReady ? 'SPECIAL [K]' : 'RECHARGING'}
          </span>
          <span className="text-white/30 hidden md:inline">·</span>
          <span className="font-arcade text-[10px] text-white/70 hidden md:inline">
            A/D MOVE · W/SPACE JUMP · J/Z ATTACK
          </span>
        </div>
      )}

      {/* Mobile Touch Controls */}
      {showTouch && !paused && (
        <>
          {/* Left / Right movement */}
          <div className="absolute bottom-4 left-4 flex items-center gap-3 z-20">
            <button
              type="button"
              className="touch-btn w-16 h-16 rounded-full border-4 border-white/60 bg-black/45 active:bg-white/25 flex items-center justify-center text-white shadow-lg"
              onPointerDown={() => (inputRef.current.left = true)}
              onPointerUp={() => (inputRef.current.left = false)}
              onPointerLeave={() => (inputRef.current.left = false)}
              onPointerCancel={() => (inputRef.current.left = false)}
            >
              <ArrowLeft size={30} />
            </button>
            <button
              type="button"
              className="touch-btn w-16 h-16 rounded-full border-4 border-white/60 bg-black/45 active:bg-white/25 flex items-center justify-center text-white shadow-lg"
              onPointerDown={() => (inputRef.current.right = true)}
              onPointerUp={() => (inputRef.current.right = false)}
              onPointerLeave={() => (inputRef.current.right = false)}
              onPointerCancel={() => (inputRef.current.right = false)}
            >
              <ArrowRight size={30} />
            </button>
          </div>

          {/* Right action buttons */}
          <div className="absolute bottom-4 right-4 flex items-end gap-2.5 z-20">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                className="touch-btn w-12 h-12 rounded-full border-3 border-[#ffe04a] bg-black/50 active:bg-yellow-500/35 flex items-center justify-center text-[#ffe04a]"
                onPointerDown={() => (inputRef.current.switchWeaponPressed = true)}
              >
                <RefreshCw size={20} />
              </button>
              <button
                type="button"
                className={`touch-btn w-14 h-14 rounded-full border-3 ${
                  mySpecialReady ? 'border-[#38f8ff] text-[#38f8ff]' : 'border-white/30 text-white/40'
                } bg-black/50 active:bg-cyan-500/35 flex items-center justify-center`}
                onPointerDown={() => (inputRef.current.specialPressed = true)}
              >
                <Zap size={24} />
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                className="touch-btn w-16 h-16 rounded-full border-4 border-white/70 bg-black/45 active:bg-white/25 flex items-center justify-center text-white"
                onPointerDown={() => (inputRef.current.jumpPressed = true)}
              >
                <ArrowUp size={28} />
              </button>
              <button
                type="button"
                className="touch-btn w-[72px] h-[72px] rounded-full border-4 border-[#ff5252] bg-[#d81b2a]/65 active:bg-[#ff5252]/90 flex items-center justify-center text-white"
                onPointerDown={() => (inputRef.current.attackHeld = true)}
                onPointerUp={() => (inputRef.current.attackHeld = false)}
                onPointerLeave={() => (inputRef.current.attackHeld = false)}
                onPointerCancel={() => (inputRef.current.attackHeld = false)}
              >
                <Crosshair size={30} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Pause Modal */}
      {paused && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 z-30 animate-screen-in">
          <div className="arcade-panel p-6 w-full max-w-sm text-center">
            <h2 className="font-pixel text-2xl text-[#ffe04a] pixel-text-shadow mb-6">
              {isOnline ? 'MENU' : 'PAUSED'}
            </h2>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  arcadeAudio.playClick();
                  setPaused(false);
                }}
                className="arcade-btn arcade-btn-green py-3 px-5 rounded-lg font-pixel text-sm text-white flex items-center justify-center gap-2"
              >
                <Play size={16} /> RESUME
              </button>
              {!isOnline && (
                <button
                  onClick={() => {
                    arcadeAudio.playClick();
                    onPlayAgain();
                  }}
                  className="arcade-btn arcade-btn-blue py-3 px-5 rounded-lg font-pixel text-sm text-white flex items-center justify-center gap-2"
                >
                  <RotateCcw size={16} /> RESTART
                </button>
              )}
              <button
                onClick={() => {
                  arcadeAudio.playClick();
                  onExitMenu();
                }}
                className="arcade-btn arcade-btn-red py-3 px-5 rounded-lg font-pixel text-sm text-white flex items-center justify-center gap-2"
              >
                <Home size={16} /> MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
