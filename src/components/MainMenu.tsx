import { Play, Users, ShoppingBag, Trophy, Settings, Map as MapIcon, User, Coins, Crown } from 'lucide-react';
import { MenuBackground } from './MenuBackground';
import type { LanguageCode, PlayerProfile, ScreenName } from '../types/game';
import { tr } from '../data/i18n';
import { arcadeAudio } from '../utils/audio';

interface Props {
  profile: PlayerProfile;
  language: LanguageCode;
  onNavigate: (screen: ScreenName) => void;
}

export function MainMenu({ profile, language, onNavigate }: Props) {
  const go = (screen: ScreenName) => {
    arcadeAudio.unlock();
    arcadeAudio.startMusic();
    arcadeAudio.playClick();
    onNavigate(screen);
  };

  return (
    <div className="w-full h-full bg-[#050819] flex items-center justify-center overflow-hidden">
      {/* Centered 16:9 landscape stage */}
      <div className="relative w-full max-w-[177.78vh] aspect-video max-h-full overflow-hidden bg-[#091142] shadow-[0_0_50px_rgba(0,0,0,0.85)] border-y-2 border-[#16275e]">
        <MenuBackground />

        {/* Subtle vignette for button legibility */}
        <div className="absolute inset-0 bg-gradient-to-l from-black/35 via-transparent to-black/25 pointer-events-none" />

        {/* Top HUD Bar */}
        <div className="absolute top-2.5 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex items-center justify-between z-20">
          <div className="flex items-center gap-2">
            <button
              onClick={() => go('settings')}
              aria-label={tr(language, 'settings')}
              className="arcade-btn arcade-btn-slate w-9 h-9 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center text-white"
            >
              <Settings size={18} />
            </button>
            <button
              onClick={() => go('leaderboard')}
              aria-label={tr(language, 'leaderboard')}
              className="arcade-btn arcade-btn-slate w-9 h-9 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center text-[#ffe04a]"
            >
              <Trophy size={18} />
            </button>
            <button
              onClick={() => go('characters')}
              className="arcade-btn arcade-btn-slate h-9 sm:h-11 px-3 rounded-lg items-center gap-2 text-white font-arcade text-[11px] hidden sm:flex"
            >
              <User size={15} />
              <span className="max-w-[110px] truncate">{profile.name}</span>
            </button>
          </div>

          {/* Coins display */}
          <button
            onClick={() => go('shop')}
            className="arcade-btn arcade-btn-slate h-9 sm:h-11 px-3 rounded-lg flex items-center gap-2 text-white"
          >
            <Coins size={18} className="text-[#ffd229]" />
            <span className="font-pixel text-[11px] sm:text-xs tabular-nums text-[#ffe978]">
              {profile.coins.toLocaleString()}
            </span>
          </button>
        </div>

        {/* Main Content inside 16:9 frame: Title Left + 16:9 Wall Poster Center + Arcade Buttons Right */}
        <div className="relative z-10 w-full h-full flex flex-row items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-10 pt-12 sm:pt-14 pb-3 sm:pb-5">
          {/* Left: Iconic Title Lockup */}
          <div className="flex flex-col items-start -mt-12 sm:-mt-20 lg:-mt-24 animate-float-slow select-none shrink-0 z-10 max-w-[34%]">
            <div className="relative flex flex-col items-center">
              <Crown
                size={44}
                className="text-[#ffd229] fill-[#ffaa00] drop-shadow-[0_4px_0_#090a10] -mb-2 rotate-[-4deg] hidden sm:block"
                strokeWidth={2.5}
              />
              <h1 className="font-pixel text-base sm:text-2xl md:text-3xl xl:text-5xl text-white title-shadow tracking-wider leading-tight text-center">
                STICKMAN
              </h1>
              <h2 className="font-pixel text-base sm:text-2xl md:text-3xl xl:text-5xl text-[#ffcf1f] title-shadow tracking-wider leading-tight mt-0.5 text-center">
                BATTLE
              </h2>
            </div>
            <div className="mt-2 bg-[#090d1f]/85 border-2 sm:border-3 border-[#090a10] px-2.5 sm:px-3 py-1 font-arcade text-[9px] sm:text-[11px] text-[#e2e8f0] shadow-[0_3px_0_#090a10] whitespace-nowrap hidden md:block">
              12 Fighters · 10 Arenas · Live Online
            </div>
          </div>

          {/* Center: Decorative Framed 16:9 Wall Poster */}
          <div className="pointer-events-none select-none flex flex-col items-center justify-center -mt-10 sm:-mt-16 lg:-mt-20 flex-1 max-w-[36%] min-w-[140px] z-0">
            {/* Hanging wall nail + pixel cords */}
            <div className="relative flex flex-col items-center w-full">
              <div className="w-3 h-3 sm:w-4 sm:h-4 bg-[#e2e8f0] border-2 sm:border-3 border-[#090a10] shadow-[0_2px_0_#090a10] z-10" />
              <svg
                className="w-28 sm:w-44 lg:w-52 h-5 sm:h-7 -mt-1 overflow-visible"
                viewBox="0 0 220 32"
                fill="none"
                aria-hidden="true"
              >
                <path d="M110 2 L24 32" stroke="#090a10" strokeWidth="7" strokeLinecap="square" />
                <path d="M110 2 L196 32" stroke="#090a10" strokeWidth="7" strokeLinecap="square" />
                <path d="M110 2 L24 32" stroke="#d9a13b" strokeWidth="3" strokeLinecap="square" />
                <path d="M110 2 L196 32" stroke="#d9a13b" strokeWidth="3" strokeLinecap="square" />
              </svg>
            </div>

            {/* Stepped Pixel-Art Picture Frame */}
            <div
              className="relative w-full p-1.5 sm:p-2.5 bg-gradient-to-b from-[#9c5a24] via-[#7a4116] to-[#4f270b] border-3 sm:border-4 border-[#090a10] -mt-0.5"
              style={{
                boxShadow:
                  'inset 0 3px 0 rgba(255, 224, 150, 0.45), inset 0 -4px 0 rgba(20, 8, 2, 0.6), 0 0 0 3px #f2b729, 0 0 0 6px #090a10, 0 16px 30px rgba(0, 0, 0, 0.72)',
              }}
            >
              {/* Corner pixel brass studs */}
              <span className="absolute top-1 left-1 w-2 h-2 bg-[#ffd447] border border-[#090a10]" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-[#ffd447] border border-[#090a10]" />
              <span className="absolute bottom-1 left-1 w-2 h-2 bg-[#ffd447] border border-[#090a10]" />
              <span className="absolute bottom-1 right-1 w-2 h-2 bg-[#ffd447] border border-[#090a10]" />

              {/* Warm matte border around exact 16:9 uploaded photo */}
              <div className="bg-[#f5ebd6] p-1 sm:p-1.5 border-2 sm:border-3 border-[#090a10]">
                <div className="relative w-full aspect-video overflow-hidden bg-[#161c33] border-2 border-[#090a10]">
                  <img
                    src="/assets/aistudio/IMG_20261231_120844_09f28d2a.jpg"
                    alt="Wall poster portrait"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[center_45%] block"
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      boxShadow: 'inset 0 0 14px rgba(0, 0, 0, 0.28)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Chunky Arcade Menu Stack */}
          <div className="flex flex-col gap-1.5 sm:gap-2 w-[30%] min-w-[165px] max-w-[285px] mt-auto mb-0.5 sm:mb-2 shrink-0 z-10">
            <button
              onClick={() => go('play_mode')}
              className="arcade-btn arcade-btn-green py-2 sm:py-3 px-3 sm:px-4 rounded-lg sm:rounded-xl font-pixel text-xs sm:text-sm md:text-base text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Play size={16} className="fill-white shrink-0" />
              {tr(language, 'play')}
            </button>

            <button
              onClick={() => go('multiplayer')}
              className="arcade-btn arcade-btn-blue py-1.5 sm:py-2.5 px-3 sm:px-4 rounded-lg sm:rounded-xl font-pixel text-[10px] sm:text-xs text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Users size={15} className="shrink-0" />
              {tr(language, 'multiplayer')}
            </button>

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                onClick={() => go('characters')}
                className="arcade-btn arcade-btn-slate py-1.5 sm:py-2 px-1.5 rounded-lg sm:rounded-xl font-arcade text-[9px] sm:text-[11px] text-white flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <User size={13} className="shrink-0" />
                <span className="truncate">{tr(language, 'characters')}</span>
              </button>
              <button
                onClick={() => go('maps')}
                className="arcade-btn arcade-btn-slate py-1.5 sm:py-2 px-1.5 rounded-lg sm:rounded-xl font-arcade text-[9px] sm:text-[11px] text-white flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <MapIcon size={13} className="shrink-0" />
                <span className="truncate">{tr(language, 'maps')}</span>
              </button>
            </div>

            <button
              onClick={() => go('shop')}
              className="arcade-btn arcade-btn-purple py-1.5 sm:py-2.5 px-3 sm:px-4 rounded-lg sm:rounded-xl font-pixel text-[10px] sm:text-xs text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <ShoppingBag size={15} className="shrink-0" />
              {tr(language, 'shop')}
            </button>

            <button
              onClick={() => go('leaderboard')}
              className="arcade-btn arcade-btn-orange py-1.5 sm:py-2.5 px-3 sm:px-4 rounded-lg sm:rounded-xl font-pixel text-[10px] sm:text-xs text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Trophy size={15} className="shrink-0" />
              {tr(language, 'leaderboard')}
            </button>

            <button
              onClick={() => go('settings')}
              className="arcade-btn arcade-btn-red py-1.5 sm:py-2.5 px-3 sm:px-4 rounded-lg sm:rounded-xl font-pixel text-[10px] sm:text-xs text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Settings size={15} className="shrink-0" />
              {tr(language, 'settings')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
