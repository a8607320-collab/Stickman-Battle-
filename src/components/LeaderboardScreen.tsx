import { useEffect, useState } from 'react';
import { ArrowLeft, Trophy, RefreshCw } from 'lucide-react';
import type { LeaderboardEntry, PlayerProfile } from '../types/game';
import { getCharacter } from '../data/characters';
import { arcadeAudio } from '../utils/audio';

interface Props {
  profile: PlayerProfile;
  onBack: () => void;
}

export function LeaderboardScreen({ profile, onBack }: Props) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBoard = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaderboard');
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
  }, []);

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
        <h1 className="font-pixel text-sm sm:text-xl text-[#ffe04a] pixel-text-shadow flex items-center gap-2">
          <Trophy size={20} className="text-[#ffd229]" /> LEADERBOARD
        </h1>
        <button
          onClick={fetchBoard}
          aria-label="Refresh Leaderboard"
          className="arcade-btn arcade-btn-slate px-3 py-2 rounded-lg text-white"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          {/* Your Stats Summary */}
          <div className="arcade-panel p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div>
              <div className="font-arcade text-[10px] text-[#8ab4ff]">YOUR WINS</div>
              <div className="font-pixel text-lg text-[#3ef086] tabular-nums mt-1">{profile.wins}</div>
            </div>
            <div>
              <div className="font-arcade text-[10px] text-[#8ab4ff]">TOTAL KOs</div>
              <div className="font-pixel text-lg text-[#ff6b6b] tabular-nums mt-1">{profile.kills}</div>
            </div>
            <div>
              <div className="font-arcade text-[10px] text-[#8ab4ff]">MATCHES</div>
              <div className="font-pixel text-lg text-white tabular-nums mt-1">{profile.matchesPlayed}</div>
            </div>
            <div>
              <div className="font-arcade text-[10px] text-[#8ab4ff]">BEST WAVE</div>
              <div className="font-pixel text-lg text-[#ffe04a] tabular-nums mt-1">{profile.bestSurvivalWave}</div>
            </div>
          </div>

          <div className="arcade-panel overflow-hidden">
            <div className="grid grid-cols-12 gap-2 px-4 py-3 bg-[#090d1f] border-b-3 border-[#2b3f73] font-arcade text-[10px] sm:text-xs text-[#8ab4ff]">
              <div className="col-span-2 sm:col-span-1">RANK</div>
              <div className="col-span-5 sm:col-span-5">PLAYER</div>
              <div className="col-span-2 text-right">WINS</div>
              <div className="col-span-3 sm:col-span-2 text-right">KOs</div>
              <div className="hidden sm:block sm:col-span-2 text-right">SCORE</div>
            </div>

            {loading ? (
              <div className="py-10 text-center font-arcade text-xs text-slate-400">
                Loading rankings...
              </div>
            ) : entries.length === 0 ? (
              <div className="py-10 text-center font-arcade text-xs text-slate-400">
                No scores yet. Win a match to claim #1!
              </div>
            ) : (
              entries.map((entry, i) => {
                const ch = getCharacter(entry.characterId);
                const rankColor =
                  i === 0 ? '#ffd229' : i === 1 ? '#e2e8f0' : i === 2 ? '#fb923c' : '#8ab4ff';
                return (
                  <div
                    key={entry.id}
                    className={`grid grid-cols-12 gap-2 px-4 py-3 items-center border-b border-white/10 ${
                      entry.name.toLowerCase() === profile.name.toLowerCase() ? 'bg-[#173069]' : ''
                    }`}
                  >
                    <div className="col-span-2 sm:col-span-1 font-pixel text-xs tabular-nums" style={{ color: rankColor }}>
                      #{i + 1}
                    </div>
                    <div className="col-span-5 sm:col-span-5 flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border-2 border-[#090a10] shrink-0"
                        style={{ backgroundColor: ch.body }}
                      />
                      <span className="font-arcade text-xs text-white truncate">{entry.name}</span>
                    </div>
                    <div className="col-span-2 text-right font-arcade text-xs text-[#3ef086] tabular-nums">
                      {entry.wins}
                    </div>
                    <div className="col-span-3 sm:col-span-2 text-right font-arcade text-xs text-[#ff8787] tabular-nums">
                      {entry.kills}
                    </div>
                    <div className="hidden sm:block sm:col-span-2 text-right font-pixel text-xs text-[#ffe04a] tabular-nums">
                      {entry.score}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
