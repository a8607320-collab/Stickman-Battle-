import { ArrowLeft, Swords, Users, Shield, Target, Lock, Globe, Play } from 'lucide-react';
import type { GameMode } from '../types/game';
import { getMap } from '../data/maps';
import { MapPreview } from './MapPreview';
import { arcadeAudio } from '../utils/audio';

interface Props {
  selectedMapId: string;
  onSelectLocalMode: (mode: GameMode) => void;
  onOpenMultiplayer: () => void;
  onChangeMap: () => void;
  onBack: () => void;
}

export function PlayModeScreen({
  selectedMapId,
  onSelectLocalMode,
  onOpenMultiplayer,
  onChangeMap,
  onBack,
}: Props) {
  const map = getMap(selectedMapId);

  const localModes: Array<{ id: GameMode; name: string; desc: string; color: string; icon: any }> = [
    {
      id: 'ffa',
      name: 'FREE FOR ALL',
      desc: 'Every stickman for themselves. Most KOs wins!',
      color: 'arcade-btn-red',
      icon: Swords,
    },
    {
      id: 'team',
      name: 'TEAM BATTLE',
      desc: '2v2 squad brawl across the arena.',
      color: 'arcade-btn-blue',
      icon: Users,
    },
    {
      id: 'survival',
      name: 'SURVIVAL',
      desc: 'Fight escalating enemy waves on one life.',
      color: 'arcade-btn-purple',
      icon: Shield,
    },
    {
      id: 'practice',
      name: 'PRACTICE',
      desc: 'Test weapons, jumps, and special moves freely.',
      color: 'arcade-btn-slate',
      icon: Target,
    },
  ];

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
        <h1 className="font-pixel text-sm sm:text-xl text-[#ffe04a] pixel-text-shadow">
          CHOOSE MODE
        </h1>
        <div className="w-16" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto flex flex-col gap-5">
          {/* Active Map Bar */}
          <div className="arcade-panel p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-36 rounded-lg overflow-hidden border-3 border-[#090a10] shrink-0">
                <MapPreview mapId={map.id} />
              </div>
              <div>
                <div className="font-arcade text-[10px] text-[#35f2ff]">SELECTED ARENA</div>
                <div className="font-pixel text-sm sm:text-base text-white mt-1">{map.name}</div>
                <div className="text-xs text-slate-300 mt-1">{map.subtitle}</div>
              </div>
            </div>
            <button
              onClick={() => {
                arcadeAudio.playClick();
                onChangeMap();
              }}
              className="arcade-btn arcade-btn-blue px-4 py-2.5 rounded-lg font-arcade text-xs text-white whitespace-nowrap"
            >
              CHANGE MAP (10)
            </button>
          </div>

          {/* Local / Solo Modes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {localModes.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    arcadeAudio.playConfirm();
                    onSelectLocalMode(m.id);
                  }}
                  className={`arcade-btn ${m.color} p-5 rounded-xl flex items-center justify-between gap-4 text-left text-white`}
                >
                  <div className="flex items-center gap-4">
                    <Icon size={32} className="shrink-0" />
                    <div>
                      <div className="font-pixel text-xs sm:text-sm">{m.name}</div>
                      <div className="font-arcade text-[10px] text-white/85 mt-1.5">{m.desc}</div>
                    </div>
                  </div>
                  <Play size={22} className="fill-white shrink-0" />
                </button>
              );
            })}
          </div>

          {/* Online Multiplayer Modes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => {
                arcadeAudio.playConfirm();
                onOpenMultiplayer();
              }}
              className="arcade-btn arcade-btn-green p-5 rounded-xl flex items-center gap-4 text-left text-white"
            >
              <Lock size={30} className="shrink-0" />
              <div>
                <div className="font-pixel text-xs sm:text-sm">PRIVATE ONLINE MATCH</div>
                <div className="font-arcade text-[10px] text-white/90 mt-1.5">
                  Create or join friends with a 6-character code
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                arcadeAudio.playConfirm();
                onOpenMultiplayer();
              }}
              className="arcade-btn arcade-btn-orange p-5 rounded-xl flex items-center gap-4 text-left text-white"
            >
              <Globe size={30} className="shrink-0" />
              <div>
                <div className="font-pixel text-xs sm:text-sm">PUBLIC ONLINE MATCH</div>
                <div className="font-arcade text-[10px] text-white/90 mt-1.5">
                  Match instantly with live online players
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
