import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Plus,
  LogIn,
  Globe,
  Lock,
  Copy,
  Check,
  Crown,
  Send,
  RefreshCw,
  LogOut,
  Users,
  ChevronRight,
} from 'lucide-react';
import type { ChatMessage, GameMode, PlayerProfile, RoomInfo } from '../types/game';
import { MAPS, getMap } from '../data/maps';
import { StickmanPreview } from './StickmanPreview';
import { MapPreview } from './MapPreview';
import { arcadeAudio } from '../utils/audio';

interface PublicRoomSummary {
  code: string;
  mapId: string;
  mode: string;
  playerCount: number;
  maxPlayers: number;
  ownerName: string;
}

interface MultiplayerHubProps {
  profile: PlayerProfile;
  selectedMapId: string;
  errorMsg: string | null;
  connecting: boolean;
  onBack: () => void;
  onCreateRoom: (isPrivate: boolean, mode: GameMode, mapId: string, duration: number) => void;
  onJoinRoom: (code: string) => void;
  onQuickMatch: () => void;
  onClearError: () => void;
}

export function MultiplayerHub({
  selectedMapId,
  errorMsg,
  connecting,
  onBack,
  onCreateRoom,
  onJoinRoom,
  onQuickMatch,
  onClearError,
}: MultiplayerHubProps) {
  const [subView, setSubView] = useState<'hub' | 'create' | 'join'>('hub');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [createPrivate, setCreatePrivate] = useState(true);
  const [createMode, setCreateMode] = useState<GameMode>('ffa');
  const [createMapId, setCreateMapId] = useState(selectedMapId);
  const [createDuration, setCreateDuration] = useState(90);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const fetchRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = await res.json();
        setPublicRooms(data.rooms || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  return (
    <div className="w-full h-full bg-[#070d24] flex flex-col overflow-hidden animate-screen-in">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b-4 border-[#090a10] bg-[#10183d]">
        <button
          onClick={() => {
            arcadeAudio.playClick();
            onClearError();
            if (subView !== 'hub') setSubView('hub');
            else onBack();
          }}
          className="arcade-btn arcade-btn-slate px-3 py-2 rounded-lg font-arcade text-xs text-white flex items-center gap-1.5"
        >
          <ArrowLeft size={16} /> BACK
        </button>
        <h1 className="font-pixel text-sm sm:text-xl text-[#35f2ff] pixel-text-shadow">
          {subView === 'create' ? 'CREATE ROOM' : subView === 'join' ? 'JOIN ROOM' : 'ONLINE MULTIPLAYER'}
        </h1>
        <button
          onClick={fetchRooms}
          className="arcade-btn arcade-btn-slate px-3 py-2 rounded-lg font-arcade text-xs text-white flex items-center gap-1"
          aria-label="Refresh Rooms"
        >
          <RefreshCw size={14} className={loadingRooms ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-4xl mx-auto flex flex-col gap-5">
          {errorMsg && (
            <div className="border-3 border-[#ff404c] bg-[#450a0a] px-4 py-3 rounded-lg font-arcade text-xs text-[#fecaca] flex items-center justify-between">
              <span>{errorMsg}</span>
              <button onClick={onClearError} className="text-white underline ml-4">
                OK
              </button>
            </div>
          )}

          {subView === 'hub' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  disabled={connecting}
                  onClick={() => {
                    arcadeAudio.playClick();
                    setSubView('create');
                  }}
                  className="arcade-btn arcade-btn-green p-6 rounded-xl flex flex-col items-center gap-3 text-white"
                >
                  <Plus size={36} />
                  <span className="font-pixel text-sm">CREATE ROOM</span>
                  <span className="font-arcade text-[10px] text-white/90 text-center">
                    Private 6-Char Code or Public
                  </span>
                </button>

                <button
                  disabled={connecting}
                  onClick={() => {
                    arcadeAudio.playClick();
                    setSubView('join');
                  }}
                  className="arcade-btn arcade-btn-blue p-6 rounded-xl flex flex-col items-center gap-3 text-white"
                >
                  <LogIn size={36} />
                  <span className="font-pixel text-sm">JOIN BY CODE</span>
                  <span className="font-arcade text-[10px] text-white/90 text-center">
                    Enter Friend's Room Code
                  </span>
                </button>

                <button
                  disabled={connecting}
                  onClick={() => {
                    arcadeAudio.playConfirm();
                    onQuickMatch();
                  }}
                  className="arcade-btn arcade-btn-orange p-6 rounded-xl flex flex-col items-center gap-3 text-white"
                >
                  <Globe size={36} />
                  <span className="font-pixel text-sm">QUICK MATCH</span>
                  <span className="font-arcade text-[10px] text-white/90 text-center">
                    Public Online Matchmaking
                  </span>
                </button>
              </div>

              {/* Open Public Rooms */}
              <div className="arcade-panel p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-pixel text-xs sm:text-sm text-[#ffe04a] flex items-center gap-2">
                    <Users size={16} /> OPEN PUBLIC ROOMS
                  </h2>
                  <button
                    onClick={fetchRooms}
                    className="font-arcade text-[11px] text-[#35f2ff] hover:underline"
                  >
                    Refresh
                  </button>
                </div>

                {publicRooms.length === 0 ? (
                  <div className="py-8 text-center font-arcade text-xs text-slate-400">
                    No open public rooms right now. Click QUICK MATCH or CREATE ROOM to start one!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {publicRooms.map((r) => (
                      <button
                        key={r.code}
                        onClick={() => {
                          arcadeAudio.playConfirm();
                          onJoinRoom(r.code);
                        }}
                        className="arcade-card p-3 rounded-lg flex items-center justify-between hover:border-[#35f2ff] text-left cursor-pointer"
                      >
                        <div>
                          <div className="font-pixel text-xs text-white">
                            {r.code} · {getMap(r.mapId).name}
                          </div>
                          <div className="font-arcade text-[10px] text-slate-300 mt-1">
                            Host: {r.ownerName} · {r.mode.toUpperCase()}
                          </div>
                        </div>
                        <div className="font-arcade text-xs text-[#3ef086]">
                          {r.playerCount}/{r.maxPlayers}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-2 border-[#2b3f73] bg-[#0b122b] p-3.5 rounded-lg text-xs text-slate-300">
                <strong className="text-[#35f2ff] font-arcade text-[11px]">Live Online Sync:</strong>{' '}
                Rooms run over real-time WebSockets on this server — share your 6-character code so up to 4 friends on phones, tablets, or PCs join the exact same match.
              </div>
            </>
          )}

          {subView === 'create' && (
            <div className="arcade-panel p-5 sm:p-6 flex flex-col gap-5 max-w-2xl mx-auto w-full">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setCreatePrivate(true)}
                  className={`arcade-btn py-3 rounded-lg font-arcade text-xs text-white flex items-center justify-center gap-2 ${
                    createPrivate ? 'arcade-btn-purple' : 'arcade-btn-slate'
                  }`}
                >
                  <Lock size={16} /> PRIVATE ROOM
                </button>
                <button
                  onClick={() => setCreatePrivate(false)}
                  className={`arcade-btn py-3 rounded-lg font-arcade text-xs text-white flex items-center justify-center gap-2 ${
                    !createPrivate ? 'arcade-btn-blue' : 'arcade-btn-slate'
                  }`}
                >
                  <Globe size={16} /> PUBLIC ROOM
                </button>
              </div>

              <div>
                <label className="block font-arcade text-[11px] text-[#8ab4ff] mb-2">GAME MODE</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setCreateMode('ffa')}
                    className={`arcade-btn py-2.5 rounded-lg font-arcade text-xs text-white ${
                      createMode === 'ffa' ? 'arcade-btn-orange' : 'arcade-btn-slate'
                    }`}
                  >
                    FREE FOR ALL
                  </button>
                  <button
                    onClick={() => setCreateMode('team')}
                    className={`arcade-btn py-2.5 rounded-lg font-arcade text-xs text-white ${
                      createMode === 'team' ? 'arcade-btn-orange' : 'arcade-btn-slate'
                    }`}
                  >
                    TEAM BATTLE (2v2)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-arcade text-[11px] text-[#8ab4ff] mb-2">ARENA</label>
                <select
                  value={createMapId}
                  onChange={(e) => setCreateMapId(e.target.value)}
                  className="w-full bg-[#090d1f] border-3 border-[#2f4b8c] px-3 py-2.5 rounded-lg font-arcade text-xs text-white outline-none focus:border-[#35f2ff]"
                >
                  {MAPS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.subtitle}
                    </option>
                  ))}
                </select>
                <div className="mt-2.5 rounded-lg overflow-hidden border-3 border-[#090a10] max-w-xs">
                  <MapPreview mapId={createMapId} />
                </div>
              </div>

              <div>
                <label className="block font-arcade text-[11px] text-[#8ab4ff] mb-2">
                  MATCH TIMER: {createDuration}s
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[60, 90, 180].map((d) => (
                    <button
                      key={d}
                      onClick={() => setCreateDuration(d)}
                      className={`arcade-btn py-2 rounded-lg font-arcade text-xs text-white ${
                        createDuration === d ? 'arcade-btn-blue' : 'arcade-btn-slate'
                      }`}
                    >
                      {d}s
                    </button>
                  ))}
                </div>
              </div>

              <button
                disabled={connecting}
                onClick={() => {
                  arcadeAudio.playConfirm();
                  onCreateRoom(createPrivate, createMode, createMapId, createDuration);
                }}
                className="arcade-btn arcade-btn-green py-3.5 rounded-xl font-pixel text-sm text-white"
              >
                {connecting ? 'CONNECTING...' : 'CREATE & OPEN LOBBY'}
              </button>
            </div>
          )}

          {subView === 'join' && (
            <div className="arcade-panel p-6 sm:p-8 max-w-md mx-auto w-full flex flex-col gap-5 text-center">
              <div className="font-arcade text-xs text-[#8ab4ff]">
                Enter the 6-character code shared by the room host
              </div>
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                placeholder="AB12CD"
                maxLength={6}
                className="w-full text-center tracking-[0.35em] bg-[#070b1a] border-4 border-[#35f2ff] py-4 rounded-xl font-pixel text-2xl text-white outline-none uppercase"
              />
              <button
                disabled={connecting || roomCodeInput.length < 4}
                onClick={() => {
                  arcadeAudio.playConfirm();
                  onJoinRoom(roomCodeInput);
                }}
                className="arcade-btn arcade-btn-green py-3.5 rounded-xl font-pixel text-sm text-white"
              >
                {connecting ? 'JOINING...' : 'JOIN ROOM'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface LobbyProps {
  room: RoomInfo;
  myPlayerId: string;
  chat: ChatMessage[];
  onToggleReady: () => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onUpdateRoom: (updates: { mapId?: string; mode?: GameMode }) => void;
  onSendChat: (text: string) => void;
}

const SLOT_THEME = [
  { border: '#ef2626', text: '#ff6666', btn: 'arcade-btn-red' },
  { border: '#1685ff', text: '#66b8ff', btn: 'arcade-btn-blue' },
  { border: '#facc15', text: '#ffe566', btn: 'arcade-btn-orange' },
  { border: '#1ed929', text: '#6dff75', btn: 'arcade-btn-green' },
];

export function MultiplayerLobby({
  room,
  myPlayerId,
  chat,
  onToggleReady,
  onStartMatch,
  onLeaveRoom,
  onUpdateRoom,
  onSendChat,
}: LobbyProps) {
  const [copied, setCopied] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const isOwner = room.ownerId === myPlayerId;
  const me = room.players.find((p) => p.id === myPlayerId);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      arcadeAudio.playClick();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  return (
    <div className="w-full h-full bg-[#070b1a] flex flex-col overflow-hidden animate-screen-in border-4 border-[#13325e]">
      {/* Top arcade header matching reference lobby */}
      <div className="px-4 py-3 bg-[#090f26] border-b-3 border-[#21c8ff]/50 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="font-pixel text-base sm:text-xl text-[#ffcf1f] title-shadow tracking-wider">
          STICKMAN BATTLE
        </div>

        <button
          onClick={copyCode}
          className="flex items-center gap-3 bg-[#0d1838] border-3 border-[#35f2ff] px-4 py-1.5 rounded-lg cursor-pointer hover:brightness-110"
        >
          <span className="font-arcade text-xs sm:text-sm text-[#35f2ff]">
            ROOM CODE: <span className="font-pixel text-white tracking-widest">{room.code}</span>
          </span>
          {copied ? <Check size={16} className="text-[#3ef086]" /> : <Copy size={16} className="text-[#35f2ff]" />}
        </button>

        <div className="flex items-center gap-2 font-arcade text-[11px] text-slate-300">
          <span>{room.isPrivate ? 'PRIVATE' : 'PUBLIC'}</span>
          <span>·</span>
          <span>{room.players.length}/4</span>
        </div>
      </div>

      {/* 4 Vertical Player Cards matching reference artwork */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-5 flex flex-col gap-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-6xl w-full mx-auto flex-1 min-h-[260px]">
          {[0, 1, 2, 3].map((slot) => {
            const p = room.players.find((pl) => pl.slot === slot);
            const th = SLOT_THEME[slot];
            return (
              <div
                key={slot}
                className="rounded-xl border-4 bg-[#0b1024] p-3 flex flex-col justify-between relative"
                style={{
                  borderColor: p ? th.border : '#283354',
                  boxShadow: p ? `0 0 18px ${th.border}33, inset 0 0 20px ${th.border}18` : 'none',
                }}
              >
                <div className="text-center border-b-2 border-white/10 pb-2">
                  <div className="font-pixel text-xs sm:text-sm" style={{ color: p ? th.text : '#5a6b94' }}>
                    PLAYER {slot + 1}
                  </div>
                  <div className={`font-arcade text-[10px] mt-1 ${p ? 'text-[#3ef086]' : 'text-slate-500'}`}>
                    {p ? (p.isOwner ? 'HOST · CONNECTED' : 'CONNECTED') : 'WAITING...'}
                  </div>
                </div>

                <div className="flex-1 flex flex-col items-center justify-center my-2 relative">
                  {p ? (
                    <>
                      {p.isOwner && (
                        <Crown size={20} className="text-[#ffd229] fill-[#ffaa00] absolute top-0 right-1" />
                      )}
                      <div
                        className="absolute top-0 left-1 px-1.5 py-0.5 border border-white/30 font-arcade text-[10px]"
                        style={{ color: th.text }}
                      >
                        P{slot + 1}
                      </div>
                      <StickmanPreview
                        characterId={p.characterId}
                        skinId={p.skinId}
                        hatId={p.hatId}
                        accessoryId={p.accessoryId}
                        anim={p.ready ? 'victory' : 'idle'}
                        scale={1.55}
                        width={120}
                        height={138}
                      />
                    </>
                  ) : (
                    <div className="w-20 h-28 border-2 border-dashed border-slate-700 rounded-lg flex items-center justify-center font-arcade text-[10px] text-slate-600 text-center px-2">
                      OPEN SLOT
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="bg-[#050814] border-2 border-white/15 py-1.5 px-2 text-center font-arcade text-xs text-white truncate rounded">
                    {p ? p.name : '---'}
                  </div>
                  <div
                    className={`py-2 text-center font-pixel text-[10px] rounded border-2 ${
                      p?.ready
                        ? 'bg-[#16a34a] border-[#4ade80] text-white'
                        : p
                        ? 'bg-[#1e293b] border-slate-600 text-slate-300'
                        : 'bg-[#0d1324] border-[#1f293d] text-slate-600'
                    }`}
                  >
                    {p?.ready ? 'READY' : p ? 'NOT READY' : 'EMPTY'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Owner Map & Mode Strip */}
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-3 gap-3 items-center bg-[#0d1633] border-3 border-[#2b3f73] rounded-xl p-3">
          <div className="flex items-center gap-3">
            <div className="w-28 rounded overflow-hidden border-2 border-[#090a10] shrink-0">
              <MapPreview mapId={room.mapId} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-arcade text-[10px] text-[#8ab4ff]">ARENA</div>
              {isOwner ? (
                <select
                  value={room.mapId}
                  onChange={(e) => onUpdateRoom({ mapId: e.target.value })}
                  className="mt-1 w-full bg-[#070b1a] border-2 border-[#35f2ff]/60 rounded px-2 py-1 font-arcade text-xs text-white"
                >
                  {MAPS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="font-pixel text-xs text-white truncate mt-1">{getMap(room.mapId).name}</div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 justify-center">
            {isOwner ? (
              <>
                <button
                  onClick={() => onUpdateRoom({ mode: 'ffa' })}
                  className={`arcade-btn px-3 py-1.5 rounded font-arcade text-[11px] text-white ${
                    room.mode !== 'team' ? 'arcade-btn-orange' : 'arcade-btn-slate'
                  }`}
                >
                  FREE FOR ALL
                </button>
                <button
                  onClick={() => onUpdateRoom({ mode: 'team' })}
                  className={`arcade-btn px-3 py-1.5 rounded font-arcade text-[11px] text-white ${
                    room.mode === 'team' ? 'arcade-btn-orange' : 'arcade-btn-slate'
                  }`}
                >
                  TEAM 2v2
                </button>
              </>
            ) : (
              <div className="font-arcade text-xs text-[#ffe04a]">
                MODE: {room.mode === 'team' ? 'TEAM BATTLE 2v2' : 'FREE FOR ALL'}
              </div>
            )}
          </div>

          {/* Mini lobby chat */}
          <div className="flex flex-col gap-1.5">
            <div className="h-12 overflow-y-auto bg-[#060a17] border border-white/10 rounded px-2 py-1 text-[11px]">
              {chat.length === 0 ? (
                <span className="text-slate-500 font-arcade text-[10px]">Room chat ready...</span>
              ) : (
                chat.slice(-5).map((m) => (
                  <div key={m.id} className="truncate">
                    <span className="text-[#35f2ff] font-bold">{m.senderName}:</span>{' '}
                    <span className="text-slate-200">{m.text}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleChat} className="flex gap-1.5">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Say hi..."
                maxLength={80}
                className="flex-1 bg-[#060a17] border border-[#2f4b8c] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#35f2ff]"
              />
              <button
                type="submit"
                aria-label="Send Message"
                className="arcade-btn arcade-btn-blue px-2.5 py-1 rounded text-white"
              >
                <Send size={13} />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom Controls Bar */}
      <div className="px-4 py-3 bg-[#090f26] border-t-3 border-[#21c8ff]/50 flex items-center justify-between gap-3">
        <button
          onClick={() => {
            arcadeAudio.playClick();
            onLeaveRoom();
          }}
          className="arcade-btn arcade-btn-red px-4 py-2.5 rounded-lg font-arcade text-xs text-white flex items-center gap-2"
        >
          <LogOut size={16} /> LEAVE
        </button>

        <div className="flex items-center gap-3">
          {!isOwner && (
            <button
              onClick={() => {
                arcadeAudio.playClick();
                onToggleReady();
              }}
              className={`arcade-btn px-5 py-2.5 rounded-lg font-pixel text-xs text-white ${
                me?.ready ? 'arcade-btn-green' : 'arcade-btn-blue'
              }`}
            >
              {me?.ready ? 'READY!' : 'READY UP'}
            </button>
          )}

          {isOwner ? (
            <button
              onClick={() => {
                arcadeAudio.playConfirm();
                onStartMatch();
              }}
              className="arcade-btn arcade-btn-green px-6 py-3 rounded-xl font-pixel text-sm sm:text-base text-white flex items-center gap-2"
            >
              START <ChevronRight size={18} />
            </button>
          ) : (
            <div className="font-arcade text-[11px] text-slate-300">
              Waiting for host to start...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
