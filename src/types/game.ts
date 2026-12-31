export type ScreenName =
  | 'loading'
  | 'menu'
  | 'play_mode'
  | 'multiplayer'
  | 'create_room'
  | 'join_room'
  | 'lobby'
  | 'characters'
  | 'maps'
  | 'shop'
  | 'leaderboard'
  | 'settings'
  | 'playing'
  | 'results';

export type GameMode =
  | 'ffa'        // Free For All
  | 'team'       // Team Battle (2v2: Slot 0/1 vs 2/3)
  | 'survival'   // Survival waves
  | 'practice'   // Practice solo with sparring dummies/bots
  | 'private'    // Private Online Match
  | 'public';    // Public Online Match

export type CharacterId =
  | 'blue'
  | 'red'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'black'
  | 'white'
  | 'pink'
  | 'cyan'
  | 'gold'
  | 'silver';

export type HatId =
  | 'none'
  | 'crown'
  | 'ninja'
  | 'helmet'
  | 'wizard'
  | 'cap'
  | 'halo'
  | 'horns'
  | 'sunglasses';

export type SkinId =
  | 'classic'
  | 'cyber'
  | 'knight'
  | 'shadow'
  | 'blaze'
  | 'frost';

export type AccessoryId =
  | 'none'
  | 'cape'
  | 'scarf'
  | 'wings'
  | 'jetpack'
  | 'aura'
  | 'shield_belt';

export type WeaponId = 'pistol' | 'sword' | 'blaster' | 'shotgun';

export type GraphicsQuality = 'high' | 'medium' | 'low';
export type LanguageCode = 'en' | 'es' | 'fr' | 'ar';
export type ControlScheme = 'wasd' | 'arrows' | 'auto';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  body: string;
  shade: string;
  highlight: string;
  visor?: string;
  specialName: string;
  specialDesc: string;
  price: number;
  speedBonus: number;
  powerBonus: number;
}

export interface ShopItem {
  id: string;
  category: 'skins' | 'hats' | 'accessories' | 'characters';
  itemId: string;
  name: string;
  description: string;
  price: number;
  previewColor: string;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'bridge' | 'floating' | 'hanging' | 'bouncy';
  hazardStripe?: boolean;
  moving?: { axis: 'x' | 'y'; amp: number; speed: number; phase: number };
}

export interface DecorationDef {
  x: number;
  y: number;
  kind: 'tree' | 'crate' | 'torch' | 'cactus' | 'pillar' | 'crystal' | 'barrel' | 'tomb' | 'banner' | 'bush' | 'lamp' | 'pipe' | 'antenna' | 'ruin';
  scale?: number;
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'lava' | 'spikes' | 'void' | 'acid' | 'laser';
  damage: number;
}

export interface MapDef {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  theme:
    | 'forest'
    | 'lava'
    | 'snow'
    | 'desert'
    | 'cyber'
    | 'space'
    | 'haunted'
    | 'jungle'
    | 'factory'
    | 'sky';
  unlockedByDefault: boolean;
  unlockPrice: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  accentColor: string;
  groundTop: string;
  groundMain: string;
  groundShade: string;
  platforms: PlatformDef[];
  decorations: DecorationDef[];
  hazards: HazardDef[];
  spawns: Array<{ x: number; y: number }>;
}

export interface PlayerCustomization {
  name: string;
  characterId: CharacterId;
  skinId: SkinId;
  hatId: HatId;
  accessoryId: AccessoryId;
}

export interface PlayerProfile extends PlayerCustomization {
  coins: number;
  ownedCharacters: CharacterId[];
  ownedSkins: SkinId[];
  ownedHats: HatId[];
  ownedAccessories: AccessoryId[];
  ownedMaps: string[];
  wins: number;
  kills: number;
  matchesPlayed: number;
  bestSurvivalWave: number;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  graphics: GraphicsQuality;
  language: LanguageCode;
  controls: ControlScheme;
  touchControls: 'auto' | 'on' | 'off';
  screenShake: boolean;
}

export interface LobbyPlayer {
  id: string;
  slot: number; // 0..3
  name: string;
  characterId: CharacterId;
  skinId: SkinId;
  hatId: HatId;
  accessoryId: AccessoryId;
  ready: boolean;
  isOwner: boolean;
  team: 0 | 1;
  connected: boolean;
}

export interface RoomInfo {
  code: string;
  isPrivate: boolean;
  mapId: string;
  mode: GameMode;
  ownerId: string;
  status: 'lobby' | 'playing' | 'results';
  players: LobbyPlayer[];
  maxPlayers: number;
  matchDuration: number;
  createdAt: number;
}

export interface NetPlayerState {
  id: string;
  slot: number;
  name: string;
  characterId: CharacterId;
  skinId: SkinId;
  hatId: HatId;
  accessoryId: AccessoryId;
  team: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  kills: number;
  deaths: number;
  score: number;
  alive: boolean;
  respawnTimer: number;
  weapon: WeaponId;
  attackAnim: number;
  specialCooldown: number;
  grounded: boolean;
  invulnTimer: number;
  dashTimer: number;
}

export interface MatchCrate {
  id: string;
  x: number;
  y: number;
  kind: 'health' | 'weapon_blaster' | 'weapon_shotgun' | 'weapon_sword' | 'coin' | 'shield';
  spawnedAt: number;
}

export interface MatchResultEntry {
  id: string;
  name: string;
  characterId: CharacterId;
  team: 0 | 1;
  kills: number;
  deaths: number;
  score: number;
  isWinner: boolean;
  coinsEarned: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  characterId: CharacterId;
  wins: number;
  kills: number;
  score: number;
  mode: string;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  characterId: CharacterId;
  text: string;
  timestamp: number;
}

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const PLAYER_WIDTH = 34;
export const PLAYER_HEIGHT = 56;
