import { useState } from 'react';
import { ArrowLeft, Check, Lock, Coins } from 'lucide-react';
import { CHARACTERS, getCharacter } from '../data/characters';
import { SKINS, HATS, ACCESSORIES } from '../data/shop';
import { StickmanPreview } from './StickmanPreview';
import type { CharacterId, HatId, SkinId, AccessoryId, PlayerProfile } from '../types/game';
import { arcadeAudio } from '../utils/audio';

interface Props {
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
  onConfirm?: () => void;
}

export function CharacterSelect({ profile, onUpdateProfile, onBack, onConfirm }: Props) {
  const [tab, setTab] = useState<'characters' | 'skins' | 'hats' | 'accessories'>('characters');
  const [nameDraft, setNameDraft] = useState(profile.name);
  const selectedChar = getCharacter(profile.characterId);

  const commitName = (val: string) => {
    const clean = val.replace(/[^a-zA-Z0-9_\-\s]/g, '').slice(0, 16);
    setNameDraft(clean);
    if (clean.trim()) {
      onUpdateProfile({ ...profile, name: clean.trim() });
    }
  };

  const selectOrBuyChar = (id: CharacterId, price: number) => {
    const owned = profile.ownedCharacters.includes(id);
    if (owned) {
      arcadeAudio.playClick();
      onUpdateProfile({ ...profile, characterId: id });
    } else if (profile.coins >= price) {
      arcadeAudio.playPickup();
      onUpdateProfile({
        ...profile,
        coins: profile.coins - price,
        ownedCharacters: [...profile.ownedCharacters, id],
        characterId: id,
      });
    } else {
      arcadeAudio.playHit();
    }
  };

  const selectOrBuySkin = (id: SkinId, price: number) => {
    if (profile.ownedSkins.includes(id)) {
      arcadeAudio.playClick();
      onUpdateProfile({ ...profile, skinId: id });
    } else if (profile.coins >= price) {
      arcadeAudio.playPickup();
      onUpdateProfile({
        ...profile,
        coins: profile.coins - price,
        ownedSkins: [...profile.ownedSkins, id],
        skinId: id,
      });
    }
  };

  const selectOrBuyHat = (id: HatId, price: number) => {
    if (profile.ownedHats.includes(id)) {
      arcadeAudio.playClick();
      onUpdateProfile({ ...profile, hatId: id });
    } else if (profile.coins >= price) {
      arcadeAudio.playPickup();
      onUpdateProfile({
        ...profile,
        coins: profile.coins - price,
        ownedHats: [...profile.ownedHats, id],
        hatId: id,
      });
    }
  };

  const selectOrBuyAcc = (id: AccessoryId, price: number) => {
    if (profile.ownedAccessories.includes(id)) {
      arcadeAudio.playClick();
      onUpdateProfile({ ...profile, accessoryId: id });
    } else if (profile.coins >= price) {
      arcadeAudio.playPickup();
      onUpdateProfile({
        ...profile,
        coins: profile.coins - price,
        ownedAccessories: [...profile.ownedAccessories, id],
        accessoryId: id,
      });
    }
  };

  return (
    <div className="w-full h-full bg-[#090f29] flex flex-col overflow-hidden animate-screen-in">
      {/* Header */}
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
        <h1 className="font-pixel text-sm sm:text-xl text-white pixel-text-shadow tracking-wider">
          SELECT FIGHTER
        </h1>
        <div className="flex items-center gap-2 bg-[#090d1f] border-3 border-[#090a10] px-3 py-1.5 rounded-lg">
          <Coins size={16} className="text-[#ffd229]" />
          <span className="font-pixel text-xs text-[#ffe978] tabular-nums">
            {profile.coins.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Main Split */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 sm:p-6 overflow-hidden">
        {/* Left Live Preview Stage */}
        <div className="arcade-panel p-4 sm:p-5 lg:w-[320px] shrink-0 flex flex-col items-center justify-between">
          <div className="w-full">
            <label className="block font-arcade text-[10px] text-[#8ab4ff] mb-1.5">
              PLAYER NAME
            </label>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => commitName(e.target.value)}
              maxLength={16}
              className="w-full bg-[#090d1f] border-3 border-[#2f4b8c] focus:border-[#35f2ff] outline-none px-3 py-2 font-arcade text-sm text-white rounded"
              placeholder="FIGHTER"
            />
          </div>

          <div className="my-2 flex flex-col items-center">
            <div className="relative bg-[#070b1a] border-3 border-[#2b3f73] rounded-lg px-6 py-2">
              <StickmanPreview
                characterId={profile.characterId}
                skinId={profile.skinId}
                hatId={profile.hatId}
                accessoryId={profile.accessoryId}
                weapon="pistol"
                anim="idle"
                scale={2.05}
                width={170}
                height={185}
              />
            </div>
            <div className="font-pixel text-xs sm:text-sm text-white mt-3 text-center">
              {selectedChar.name}
            </div>
            <div className="font-arcade text-[11px] text-[#35f2ff] mt-1">
              {selectedChar.specialName}
            </div>
            <p className="text-xs text-slate-300 text-center mt-1 max-w-[230px]">
              {selectedChar.specialDesc}
            </p>
          </div>

          <div className="w-full flex flex-col gap-2">
            <div className="flex justify-between font-arcade text-[11px] text-slate-300">
              <span>SPEED</span>
              <span className="text-[#3ef086] tabular-nums">{Math.round(selectedChar.speedBonus * 100)}%</span>
            </div>
            <div className="flex justify-between font-arcade text-[11px] text-slate-300">
              <span>POWER</span>
              <span className="text-[#ffcf1f] tabular-nums">{Math.round(selectedChar.powerBonus * 100)}%</span>
            </div>
            <button
              onClick={() => {
                arcadeAudio.playConfirm();
                if (onConfirm) onConfirm();
                else onBack();
              }}
              className="arcade-btn arcade-btn-green py-3 mt-2 rounded-lg font-pixel text-sm text-white"
            >
              OK
            </button>
          </div>
        </div>

        {/* Right Tabs & Grid */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Category Segmented Bar */}
          <div className="grid grid-cols-4 gap-2 mb-3">
            {(['characters', 'skins', 'hats', 'accessories'] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  arcadeAudio.playClick();
                  setTab(t);
                }}
                className={`arcade-btn py-2 px-2 rounded-lg font-arcade text-[10px] sm:text-xs text-white uppercase ${
                  tab === t ? 'arcade-btn-blue' : 'arcade-btn-slate'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Scrollable Card Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            {tab === 'characters' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {CHARACTERS.map((ch) => {
                  const owned = profile.ownedCharacters.includes(ch.id);
                  const selected = profile.characterId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => selectOrBuyChar(ch.id, ch.price)}
                      className={`p-3 rounded-xl flex flex-col items-center cursor-pointer ${
                        selected ? 'arcade-card arcade-card-selected' : 'arcade-card hover:border-[#5f82db]'
                      }`}
                    >
                      <StickmanPreview
                        characterId={ch.id}
                        skinId={selected ? profile.skinId : 'classic'}
                        hatId={selected ? profile.hatId : 'none'}
                        accessoryId={selected ? profile.accessoryId : 'none'}
                        scale={1.35}
                        width={96}
                        height={112}
                      />
                      <span className="font-arcade text-[11px] text-white mt-1 text-center leading-tight">
                        {ch.name.split(' ')[0]}
                      </span>
                      <span className="font-arcade text-[10px] mt-1 flex items-center gap-1">
                        {selected ? (
                          <span className="text-[#35f2ff] flex items-center gap-1">
                            <Check size={12} /> EQUIPPED
                          </span>
                        ) : owned ? (
                          <span className="text-[#3ef086]">OWNED</span>
                        ) : (
                          <span className="text-[#ffe04a] flex items-center gap-1">
                            <Lock size={11} /> {ch.price}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'skins' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SKINS.map((sk) => {
                  const owned = profile.ownedSkins.includes(sk.id);
                  const selected = profile.skinId === sk.id;
                  return (
                    <button
                      key={sk.id}
                      onClick={() => selectOrBuySkin(sk.id, sk.price)}
                      className={`p-3 rounded-xl flex flex-col items-center cursor-pointer ${
                        selected ? 'arcade-card arcade-card-selected' : 'arcade-card hover:border-[#5f82db]'
                      }`}
                    >
                      <StickmanPreview
                        characterId={profile.characterId}
                        skinId={sk.id}
                        hatId={profile.hatId}
                        accessoryId={profile.accessoryId}
                        scale={1.35}
                        width={96}
                        height={112}
                      />
                      <span className="font-arcade text-xs text-white mt-1">{sk.name}</span>
                      <span className="text-[11px] text-slate-400 text-center mt-0.5">{sk.desc}</span>
                      <span className="font-arcade text-[10px] mt-1.5">
                        {selected ? (
                          <span className="text-[#35f2ff]">EQUIPPED</span>
                        ) : owned ? (
                          <span className="text-[#3ef086]">OWNED</span>
                        ) : (
                          <span className="text-[#ffe04a]">{sk.price} COINS</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'hats' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {HATS.map((ht) => {
                  const owned = profile.ownedHats.includes(ht.id);
                  const selected = profile.hatId === ht.id;
                  return (
                    <button
                      key={ht.id}
                      onClick={() => selectOrBuyHat(ht.id, ht.price)}
                      className={`p-3 rounded-xl flex flex-col items-center cursor-pointer ${
                        selected ? 'arcade-card arcade-card-selected' : 'arcade-card hover:border-[#5f82db]'
                      }`}
                    >
                      <StickmanPreview
                        characterId={profile.characterId}
                        skinId={profile.skinId}
                        hatId={ht.id}
                        accessoryId={profile.accessoryId}
                        scale={1.35}
                        width={96}
                        height={112}
                      />
                      <span className="font-arcade text-xs text-white mt-1">{ht.name}</span>
                      <span className="font-arcade text-[10px] mt-1">
                        {selected ? (
                          <span className="text-[#35f2ff]">EQUIPPED</span>
                        ) : owned ? (
                          <span className="text-[#3ef086]">OWNED</span>
                        ) : (
                          <span className="text-[#ffe04a]">{ht.price} COINS</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'accessories' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ACCESSORIES.map((ac) => {
                  const owned = profile.ownedAccessories.includes(ac.id);
                  const selected = profile.accessoryId === ac.id;
                  return (
                    <button
                      key={ac.id}
                      onClick={() => selectOrBuyAcc(ac.id, ac.price)}
                      className={`p-3 rounded-xl flex flex-col items-center cursor-pointer ${
                        selected ? 'arcade-card arcade-card-selected' : 'arcade-card hover:border-[#5f82db]'
                      }`}
                    >
                      <StickmanPreview
                        characterId={profile.characterId}
                        skinId={profile.skinId}
                        hatId={profile.hatId}
                        accessoryId={ac.id}
                        scale={1.35}
                        width={96}
                        height={112}
                      />
                      <span className="font-arcade text-xs text-white mt-1">{ac.name}</span>
                      <span className="font-arcade text-[10px] mt-1">
                        {selected ? (
                          <span className="text-[#35f2ff]">EQUIPPED</span>
                        ) : owned ? (
                          <span className="text-[#3ef086]">OWNED</span>
                        ) : (
                          <span className="text-[#ffe04a]">{ac.price} COINS</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
