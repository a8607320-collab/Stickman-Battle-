import { useState } from 'react';
import { ArrowLeft, Coins, Check } from 'lucide-react';
import { ALL_SHOP_ITEMS } from '../data/shop';
import { StickmanPreview } from './StickmanPreview';
import type { AccessoryId, CharacterId, HatId, PlayerProfile, SkinId } from '../types/game';
import { arcadeAudio } from '../utils/audio';

interface Props {
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}

export function ShopScreen({ profile, onUpdateProfile, onBack }: Props) {
  const [cat, setCat] = useState<'all' | 'characters' | 'skins' | 'hats' | 'accessories'>('all');
  const [toast, setToast] = useState<string | null>(null);

  const items = cat === 'all' ? ALL_SHOP_ITEMS : ALL_SHOP_ITEMS.filter((i) => i.category === cat);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1600);
  };

  const isOwned = (category: string, itemId: string) => {
    if (category === 'characters') return profile.ownedCharacters.includes(itemId as CharacterId);
    if (category === 'skins') return profile.ownedSkins.includes(itemId as SkinId);
    if (category === 'hats') return profile.ownedHats.includes(itemId as HatId);
    if (category === 'accessories') return profile.ownedAccessories.includes(itemId as AccessoryId);
    return false;
  };

  const isEquipped = (category: string, itemId: string) => {
    if (category === 'characters') return profile.characterId === itemId;
    if (category === 'skins') return profile.skinId === itemId;
    if (category === 'hats') return profile.hatId === itemId;
    if (category === 'accessories') return profile.accessoryId === itemId;
    return false;
  };

  const handleAction = (category: string, itemId: string, price: number, name: string) => {
    if (isOwned(category, itemId)) {
      arcadeAudio.playClick();
      if (category === 'characters') onUpdateProfile({ ...profile, characterId: itemId as CharacterId });
      if (category === 'skins') onUpdateProfile({ ...profile, skinId: itemId as SkinId });
      if (category === 'hats') onUpdateProfile({ ...profile, hatId: itemId as HatId });
      if (category === 'accessories') onUpdateProfile({ ...profile, accessoryId: itemId as AccessoryId });
      showToast(`Equipped ${name}!`);
      return;
    }

    if (profile.coins < price) {
      arcadeAudio.playHit();
      showToast('Not enough coins! Win matches to earn more.');
      return;
    }

    arcadeAudio.playPickup();
    const next = { ...profile, coins: profile.coins - price };
    if (category === 'characters') {
      next.ownedCharacters = [...profile.ownedCharacters, itemId as CharacterId];
      next.characterId = itemId as CharacterId;
    } else if (category === 'skins') {
      next.ownedSkins = [...profile.ownedSkins, itemId as SkinId];
      next.skinId = itemId as SkinId;
    } else if (category === 'hats') {
      next.ownedHats = [...profile.ownedHats, itemId as HatId];
      next.hatId = itemId as HatId;
    } else if (category === 'accessories') {
      next.ownedAccessories = [...profile.ownedAccessories, itemId as AccessoryId];
      next.accessoryId = itemId as AccessoryId;
    }
    onUpdateProfile(next);
    showToast(`Unlocked ${name}!`);
  };

  return (
    <div className="w-full h-full bg-[#090f29] flex flex-col overflow-hidden animate-screen-in">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b-4 border-[#090a10] bg-[#10183d]">
        <button
          onClick={() => {
            arcadeAudio.playClick();
            onBack();
          }}
          className="arcade-btn arcade-btn-slate px-3 py-2 rounded-lg font-arcade text-xs text-white flex items-center gap-1.5"
        >
          <ArrowLeft size={16} /> BACK
        </button>
        <h1 className="font-pixel text-sm sm:text-xl text-[#d67eff] pixel-text-shadow">
          ITEM SHOP
        </h1>
        <div className="flex items-center gap-2 bg-[#090d1f] border-3 border-[#090a10] px-3 py-1.5 rounded-lg">
          <Coins size={16} className="text-[#ffd229]" />
          <span className="font-pixel text-xs text-[#ffe978] tabular-nums">
            {profile.coins.toLocaleString()}
          </span>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#10183d] border-3 border-[#35f2ff] px-5 py-2.5 rounded-lg font-arcade text-xs text-white shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-4">
          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {(['all', 'characters', 'skins', 'hats', 'accessories'] as const).map((c) => (
              <button
                key={c}
                onClick={() => {
                  arcadeAudio.playClick();
                  setCat(c);
                }}
                className={`arcade-btn px-4 py-2 rounded-lg font-arcade text-[11px] text-white uppercase ${
                  cat === c ? 'arcade-btn-purple' : 'arcade-btn-slate'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => {
              const owned = isOwned(item.category, item.itemId);
              const equipped = isEquipped(item.category, item.itemId);
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl flex flex-col items-center justify-between gap-3 ${
                    equipped ? 'arcade-card arcade-card-selected' : 'arcade-card'
                  }`}
                >
                  <div className="w-full flex flex-col items-center">
                    <div className="bg-[#060a18] border-2 border-white/10 rounded-lg p-2">
                      <StickmanPreview
                        characterId={item.category === 'characters' ? (item.itemId as CharacterId) : profile.characterId}
                        skinId={item.category === 'skins' ? (item.itemId as SkinId) : profile.skinId}
                        hatId={item.category === 'hats' ? (item.itemId as HatId) : profile.hatId}
                        accessoryId={item.category === 'accessories' ? (item.itemId as AccessoryId) : profile.accessoryId}
                        scale={1.35}
                        width={96}
                        height={110}
                      />
                    </div>
                    <div className="font-arcade text-xs text-white mt-2.5 text-center">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-400 text-center mt-1 line-clamp-2">
                      {item.description}
                    </div>
                  </div>

                  <button
                    onClick={() => handleAction(item.category, item.itemId, item.price, item.name)}
                    className={`arcade-btn w-full py-2.5 rounded-lg font-arcade text-xs text-white flex items-center justify-center gap-1.5 ${
                      equipped
                        ? 'arcade-btn-green'
                        : owned
                        ? 'arcade-btn-blue'
                        : profile.coins >= item.price
                        ? 'arcade-btn-orange'
                        : 'arcade-btn-slate'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check size={14} /> EQUIPPED
                      </>
                    ) : owned ? (
                      'EQUIP'
                    ) : (
                      <>
                        <Coins size={14} className="text-[#ffe978]" /> {item.price}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
