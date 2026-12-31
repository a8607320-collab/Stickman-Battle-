import { ArrowLeft, Volume2, Music, Monitor, Globe, Maximize2, Gamepad2 } from 'lucide-react';
import type { GameSettings, GraphicsQuality, LanguageCode } from '../types/game';
import { arcadeAudio } from '../utils/audio';

interface Props {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onBack: () => void;
}

export function SettingsScreen({ settings, onUpdateSettings, onBack }: Props) {
  const toggleFullscreen = () => {
    arcadeAudio.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const set = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const next = { ...settings, [key]: value };
    onUpdateSettings(next);
    arcadeAudio.setVolumes(next.musicVolume, next.sfxVolume);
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
        <h1 className="font-pixel text-sm sm:text-xl text-white pixel-text-shadow">
          SETTINGS
        </h1>
        <div className="w-16" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-2xl mx-auto flex flex-col gap-4">
          {/* Audio */}
          <div className="arcade-panel p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between font-arcade text-xs text-white">
                <span className="flex items-center gap-2"><Music size={16} className="text-[#35f2ff]" /> MUSIC VOLUME</span>
                <span className="tabular-nums text-[#ffe04a]">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => set('musicVolume', parseFloat(e.target.value))}
                className="w-full accent-[#2799ff] h-2.5 cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between font-arcade text-xs text-white">
                <span className="flex items-center gap-2"><Volume2 size={16} className="text-[#3ef086]" /> SOUND EFFECTS</span>
                <span className="tabular-nums text-[#ffe04a]">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => {
                  set('sfxVolume', parseFloat(e.target.value));
                  arcadeAudio.playClick();
                }}
                className="w-full accent-[#32eb1a] h-2.5 cursor-pointer"
              />
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="arcade-panel p-5 flex flex-col gap-3">
            <div className="font-arcade text-xs text-white flex items-center gap-2">
              <Monitor size={16} className="text-[#ffe04a]" /> GRAPHICS QUALITY
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    arcadeAudio.playClick();
                    set('graphics', q);
                  }}
                  className={`arcade-btn py-2.5 rounded-lg font-arcade text-xs text-white uppercase ${
                    settings.graphics === q ? 'arcade-btn-blue' : 'arcade-btn-slate'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span className="font-arcade text-xs text-slate-300">SCREEN SHAKE</span>
              <button
                onClick={() => {
                  arcadeAudio.playClick();
                  set('screenShake', !settings.screenShake);
                }}
                className={`arcade-btn px-4 py-1.5 rounded-lg font-arcade text-xs text-white ${
                  settings.screenShake ? 'arcade-btn-green' : 'arcade-btn-slate'
                }`}
              >
                {settings.screenShake ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="arcade-panel p-5 flex flex-col gap-3">
            <div className="font-arcade text-xs text-white flex items-center gap-2">
              <Gamepad2 size={16} className="text-[#d67eff]" /> MOBILE TOUCH CONTROLS
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'on', 'off'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    arcadeAudio.playClick();
                    set('touchControls', t);
                  }}
                  className={`arcade-btn py-2.5 rounded-lg font-arcade text-xs text-white uppercase ${
                    settings.touchControls === t ? 'arcade-btn-purple' : 'arcade-btn-slate'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Desktop Keys: <strong>A / D</strong> or <strong>← / →</strong> Move · <strong>W / ↑ / Space</strong> Jump &amp; Double Jump · <strong>J / Z</strong> Attack · <strong>K / X / E</strong> Special · <strong>Q</strong> Switch Weapon
            </p>
          </div>

          {/* Language & Fullscreen */}
          <div className="arcade-panel p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="font-arcade text-xs text-white flex items-center gap-2">
                <Globe size={16} className="text-[#35f2ff]" /> LANGUAGE
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  { code: 'en', label: 'English' },
                  { code: 'es', label: 'Español' },
                  { code: 'fr', label: 'Français' },
                  { code: 'ar', label: 'العربية' },
                ] as Array<{ code: LanguageCode; label: string }>).map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      arcadeAudio.playClick();
                      set('language', l.code);
                    }}
                    className={`arcade-btn py-2 rounded-lg font-arcade text-xs text-white ${
                      settings.language === l.code ? 'arcade-btn-orange' : 'arcade-btn-slate'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={toggleFullscreen}
              className="arcade-btn arcade-btn-green py-3 rounded-lg font-arcade text-xs text-white flex items-center justify-center gap-2"
            >
              <Maximize2 size={16} /> TOGGLE FULLSCREEN
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
