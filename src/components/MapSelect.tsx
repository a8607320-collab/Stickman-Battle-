import { ArrowLeft, Check, Play } from 'lucide-react';
import { MAPS } from '../data/maps';
import { MapPreview } from './MapPreview';
import { arcadeAudio } from '../utils/audio';

interface Props {
  selectedMapId: string;
  onSelectMap: (mapId: string) => void;
  onBack: () => void;
  onPlayNow?: () => void;
}

export function MapSelect({ selectedMapId, onSelectMap, onBack, onPlayNow }: Props) {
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
          SELECT ARENA (10)
        </h1>
        {onPlayNow ? (
          <button
            onClick={() => {
              arcadeAudio.playConfirm();
              onPlayNow();
            }}
            className="arcade-btn arcade-btn-green px-4 py-2 rounded-lg font-arcade text-xs text-white flex items-center gap-1.5"
          >
            <Play size={15} className="fill-white" /> FIGHT
          </button>
        ) : (
          <div className="w-16" />
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MAPS.map((map) => {
            const isSelected = map.id === selectedMapId;
            return (
              <div
                key={map.id}
                onClick={() => {
                  arcadeAudio.playClick();
                  onSelectMap(map.id);
                }}
                className={`rounded-xl overflow-hidden cursor-pointer flex flex-col ${
                  isSelected ? 'arcade-card arcade-card-selected' : 'arcade-card hover:border-[#6288eb]'
                }`}
              >
                <div className="relative border-b-3 border-[#090a10] bg-[#0a1026]">
                  <MapPreview mapId={map.id} />
                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-[#16c60c] border-2 border-[#090a10] px-2 py-0.5 font-arcade text-[10px] text-white flex items-center gap-1">
                      <Check size={12} /> SELECTED
                    </div>
                  )}
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="font-pixel text-xs sm:text-sm text-white leading-snug">
                      {map.name}
                    </div>
                    <div className="font-arcade text-[10px] text-[#35f2ff] mt-1">
                      {map.subtitle}
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {map.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="font-arcade text-[10px] text-[#3ef086]">
                      {map.platforms.length} PLATFORMS · {map.hazards.some((h) => h.kind !== 'void') ? 'HAZARDS' : 'OPEN'}
                    </span>
                    <span
                      className={`font-arcade text-[10px] ${
                        isSelected ? 'text-[#35f2ff]' : 'text-[#ffe04a]'
                      }`}
                    >
                      {isSelected ? 'ACTIVE' : 'SELECT'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
