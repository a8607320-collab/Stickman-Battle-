import type { PlayerProfile, GameSettings } from '../types/game';

const PROFILE_KEY = 'stickman_battle_profile_v1';
const SETTINGS_KEY = 'stickman_battle_settings_v1';

export const DEFAULT_PROFILE: PlayerProfile = {
  name: `FIGHTER_${Math.floor(100 + Math.random() * 899)}`,
  characterId: 'red',
  skinId: 'classic',
  hatId: 'crown',
  accessoryId: 'none',
  coins: 1200,
  ownedCharacters: ['blue', 'red', 'green', 'yellow'],
  ownedSkins: ['classic'],
  ownedHats: ['none', 'crown'],
  ownedAccessories: ['none'],
  ownedMaps: [
    'green_forest',
    'lava_castle',
    'snow_mountain',
    'desert_arena',
    'cyber_city',
    'space_station',
    'haunted_castle',
    'jungle_temple',
    'underground_factory',
    'sky_islands',
  ],
  wins: 0,
  kills: 0,
  matchesPlayed: 0,
  bestSurvivalWave: 0,
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.3,
  sfxVolume: 0.75,
  graphics: 'high',
  language: 'en',
  controls: 'auto',
  touchControls: 'auto',
  screenShake: true,
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_PROFILE, ...parsed };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_PROFILE };
}

export function saveProfile(profile: PlayerProfile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
