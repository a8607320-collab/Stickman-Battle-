import { Trophy, RotateCcw, Home, Coins, Users } from 'lucide-react';
import type { MatchResultEntry } from '../types/game';
import { StickmanPreview } from './StickmanPreview';
import { getCharacter } from '../data/characters';
import { arcadeAudio } from '../utils/audio';

interface Props {
  results: MatchResultEntry[];
  localPlayerId: string;
  isOnline: boolean;
  onRematch: () => void;
  onReturnLobby?: () => void;
  onMainMenu: () => void;
}

export function ResultsScreen({
  results,
  localPlayerId,
  isOnline,
  onRematch,
  onReturnLobby,
  onMainMenu,
}: Props) {
  const me = results.find((r) => r.id === localPlayerId) || results[0];
  const won = Boolean(me?.isWinner);
  const top = results[0];

  return (
    <div className="w-full h-full bg-[#090f29] flex items-center justify-center p-4 overflow-y-auto animate-screen-in">
      <div className="arcade-panel p-6 sm:p-8 max-w-2xl w-full flex flex-col items-center gap-5">
        <div className="flex flex-col items-center text-center">
          <Trophy
            size={48}
            className={won ? 'text-[#ffd229] fill-[#ffaa00] mb-2' : 'text-slate-400 mb-2'}
          />
          <h1
            className={`font-pixel text-2xl sm:text-4xl pixel-text-shadow ${
              won ? 'text-[#ffe04a]' : 'text-[#ff6b6b]'
            }`}
          >
            {won ? 'VICTORY!' : 'DEFEAT'}
          </h1>
          {top && (
            <div className="font-arcade text-xs text-slate-300 mt-2">
              Champion: <span className="text-[#35f2ff]">{top.name}</span> ({top.kills} KOs)
            </div>
          )}
        </div>

        {me && (
          <div className="flex items-center gap-6 bg-[#070b1a] border-3 border-[#2b3f73] rounded-xl px-6 py-3">
            <StickmanPreview
              characterId={me.characterId}
              hatId={won ? 'crown' : 'none'}
              anim={won ? 'victory' : 'idle'}
              scale={1.45}
              width={100}
              height={118}
            />
            <div className="flex flex-col gap-1.5 font-arcade text-xs">
              <div className="text-white text-sm">{me.name}</div>
              <div className="text-[#3ef086]">KOs: {me.kills} · DEATHS: {me.deaths}</div>
              <div className="text-[#ffe04a] flex items-center gap-1.5">
                <Coins size={15} /> +{me.coinsEarned} COINS EARNED
              </div>
            </div>
          </div>
        )}

        {/* Match Standings */}
        <div className="w-full border-3 border-[#2b3f73] rounded-xl overflow-hidden bg-[#070b1a]">
          <div className="grid grid-cols-12 px-3 py-2 bg-[#10183d] font-arcade text-[10px] text-[#8ab4ff]">
            <div className="col-span-2">RANK</div>
            <div className="col-span-5">PLAYER</div>
            <div className="col-span-2 text-right">KOs</div>
            <div className="col-span-3 text-right">SCORE</div>
          </div>
          {results.map((r, i) => (
            <div
              key={r.id}
              className={`grid grid-cols-12 px-3 py-2.5 items-center border-t border-white/10 font-arcade text-xs ${
                r.id === localPlayerId ? 'bg-[#173069]' : ''
              }`}
            >
              <div className="col-span-2 text-[#ffe04a]">#{i + 1}</div>
              <div className="col-span-5 flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: getCharacter(r.characterId).body }}
                />
                <span className="truncate text-white">{r.name}</span>
              </div>
              <div className="col-span-2 text-right text-[#3ef086] tabular-nums">{r.kills}</div>
              <div className="col-span-3 text-right text-[#ffe04a] tabular-nums">{r.score}</div>
            </div>
          ))}
        </div>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
          {isOnline && onReturnLobby ? (
            <button
              onClick={() => {
                arcadeAudio.playConfirm();
                onReturnLobby();
              }}
              className="arcade-btn arcade-btn-green py-3 rounded-xl font-pixel text-xs text-white flex items-center justify-center gap-2"
            >
              <Users size={16} /> RETURN TO LOBBY
            </button>
          ) : (
            <button
              onClick={() => {
                arcadeAudio.playConfirm();
                onRematch();
              }}
              className="arcade-btn arcade-btn-green py-3 rounded-xl font-pixel text-xs text-white flex items-center justify-center gap-2"
            >
              <RotateCcw size={16} /> REMATCH
            </button>
          )}

          <button
            onClick={() => {
              arcadeAudio.playClick();
              onMainMenu();
            }}
            className="arcade-btn arcade-btn-blue py-3 rounded-xl font-pixel text-xs text-white flex items-center justify-center gap-2"
          >
            <Home size={16} /> MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
}
