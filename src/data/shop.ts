import type { ShopItem, SkinId, HatId, AccessoryId } from '../types/game';
import { CHARACTERS } from './characters';

export const SKINS: Array<{ id: SkinId; name: string; desc: string; price: number; color: string }> = [
  { id: 'classic', name: 'Classic Ink', desc: 'Crisp arcade outline and vibrant core.', price: 0, color: '#38bdf8' },
  { id: 'cyber', name: 'Cyber Armor', desc: 'Tech seams with glowing chest core.', price: 250, color: '#22d3ee' },
  { id: 'knight', name: 'Battle Plate', desc: 'Forged shoulder pauldrons & emblem.', price: 300, color: '#cbd5e1' },
  { id: 'shadow', name: 'Shadow Glow', desc: 'Darkened edge with fierce eye flare.', price: 350, color: '#a855f7' },
  { id: 'blaze', name: 'Solar Blaze', desc: 'Fiery chest crest and warm rim light.', price: 400, color: '#f97316' },
  { id: 'frost', name: 'Glacier Coat', desc: 'Icy faceted trim across body limbs.', price: 400, color: '#67e8f9' },
];

export const HATS: Array<{ id: HatId; name: string; desc: string; price: number; color: string }> = [
  { id: 'none', name: 'No Hat', desc: 'Clean bare stickman silhouette.', price: 0, color: '#64748b' },
  { id: 'crown', name: 'Gold Crown', desc: 'Classic Stickman Battle champion crown.', price: 0, color: '#facc15' },
  { id: 'ninja', name: 'Ninja Band', desc: 'Flowing headband with trailing ribbons.', price: 150, color: '#22c55e' },
  { id: 'cap', name: 'Arcade Cap', desc: 'Backward snapback battle cap.', price: 120, color: '#3b82f6' },
  { id: 'sunglasses', name: 'Pixel Shades', desc: 'Sharp dark shades for stylish KOs.', price: 140, color: '#0f172a' },
  { id: 'helmet', name: 'Knight Helm', desc: 'Heavy visor helm with steel crest.', price: 260, color: '#94a3b8' },
  { id: 'wizard', name: 'Star Hat', desc: 'Tall pointed mage hat with gold band.', price: 280, color: '#9333ea' },
  { id: 'halo', name: 'Golden Halo', desc: 'Floating bright ring above your head.', price: 360, color: '#fde047' },
  { id: 'horns', name: 'Lava Horns', desc: 'Curved obsidian & flame horns.', price: 320, color: '#ef4444' },
];

export const ACCESSORIES: Array<{ id: AccessoryId; name: string; desc: string; price: number; color: string }> = [
  { id: 'none', name: 'None', desc: 'No back accessory.', price: 0, color: '#64748b' },
  { id: 'scarf', name: 'Hero Scarf', desc: 'Windswept cloth scarf trailing behind.', price: 150, color: '#f43f5e' },
  { id: 'cape', name: 'Royal Cape', desc: 'Fluttering battle cape on every jump.', price: 240, color: '#dc2626' },
  { id: 'jetpack', name: 'Turbo Pack', desc: 'Twin thruster pack with spark exhaust.', price: 380, color: '#fb923c' },
  { id: 'wings', name: 'Pixel Wings', desc: 'Wide angelic battle wings.', price: 420, color: '#e2e8f0' },
  { id: 'aura', name: 'Power Aura', desc: 'Crackling energy halo around fighter.', price: 500, color: '#38bdf8' },
  { id: 'shield_belt', name: 'Iron Belt', desc: 'Champion buckle with side plates.', price: 200, color: '#eab308' },
];

export const ALL_SHOP_ITEMS: ShopItem[] = [
  ...CHARACTERS.filter((c) => c.price > 0).map((c) => ({
    id: `char_${c.id}`,
    category: 'characters' as const,
    itemId: c.id,
    name: c.name,
    description: c.specialDesc,
    price: c.price,
    previewColor: c.body,
  })),
  ...SKINS.filter((s) => s.price > 0).map((s) => ({
    id: `skin_${s.id}`,
    category: 'skins' as const,
    itemId: s.id,
    name: s.name,
    description: s.desc,
    price: s.price,
    previewColor: s.color,
  })),
  ...HATS.filter((h) => h.price > 0).map((h) => ({
    id: `hat_${h.id}`,
    category: 'hats' as const,
    itemId: h.id,
    name: h.name,
    description: h.desc,
    price: h.price,
    previewColor: h.color,
  })),
  ...ACCESSORIES.filter((a) => a.price > 0).map((a) => ({
    id: `acc_${a.id}`,
    category: 'accessories' as const,
    itemId: a.id,
    name: a.name,
    description: a.desc,
    price: a.price,
    previewColor: a.color,
  })),
];
