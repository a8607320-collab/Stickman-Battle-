import { useEffect, useState, useCallback, useRef } from 'react';
import { Crown } from 'lucide-react';
import type {
  ChatMessage,
  GameMode,
  GameSettings,
  MatchCrate,
  MatchResultEntry,
  NetPlayerState,
  PlayerProfile,
  RoomInfo,
  ScreenName,
} from './types/game';
import { loadProfile, saveProfile, loadSettings, saveSettings } from './utils/storage';
import { arcadeAudio } from './utils/audio';
import { mpClient } from './game/multiplayerClient';
import { MainMenu } from './components/MainMenu';
import { PlayModeScreen } from './components/PlayModeScreen';
import { CharacterSelect } from './components/CharacterSelect';
import { MapSelect } from './components/MapSelect';
import { MultiplayerHub, MultiplayerLobby } from './components/MultiplayerScreens';
import { ShopScreen } from './components/ShopScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { GameCanvas } from './game/GameCanvas';
import { ResultsScreen } from './components/ResultsScreen';

export default function App() {
  const [screen, setScreen] = useState<ScreenName>('loading');
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [selectedMapId, setSelectedMapId] = useState('green_forest');
  const [activeMode, setActiveMode] = useState<GameMode>('ffa');
  const [matchKey, setMatchKey] = useState(0);
  const [loadProgress, setLoadProgress] = useState(12);

  // Online multiplayer state
  const [connecting, setConnecting] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string>('');
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [isOnlineMatch, setIsOnlineMatch] = useState(false);
  const [onlineInitialPlayers, setOnlineInitialPlayers] = useState<NetPlayerState[] | null>(null);
  const [onlineInitialCrates, setOnlineInitialCrates] = useState<MatchCrate[]>([]);
  const [onlineTimeLeft, setOnlineTimeLeft] = useState(90);

  // Results
  const [results, setResults] = useState<MatchResultEntry[]>([]);
  const [mapReturnScreen, setMapReturnScreen] = useState<ScreenName>('menu');

  const profileRef = useRef(profile);
  profileRef.current = profile;

  // Boot loading animation & audio init
  useEffect(() => {
    arcadeAudio.setVolumes(settings.musicVolume, settings.sfxVolume);
    const t1 = setTimeout(() => setLoadProgress(48), 220);
    const t2 = setTimeout(() => setLoadProgress(84), 480);
    const t3 = setTimeout(() => {
      setLoadProgress(100);
      setScreen('menu');
    }, 760);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  // Global WebSocket listeners
  useEffect(() => {
    const unsub = mpClient.onMessage((msg) => {
      if (msg.type === 'connected') {
        setMyPlayerId(msg.playerId);
      } else if (msg.type === 'room_joined') {
        setMyPlayerId(msg.playerId || mpClient.playerId || '');
        setRoom(msg.room);
        setChat(msg.chat || []);
        setMpError(null);
        setConnecting(false);
        setScreen('lobby');
      } else if (msg.type === 'room_updated' && msg.room) {
        setRoom(msg.room);
        if (msg.room.status === 'lobby') {
          setScreen((prev) => (prev === 'results' || prev === 'playing' ? 'lobby' : prev));
        }
      } else if (msg.type === 'player_left') {
        if (msg.room) setRoom(msg.room);
      } else if (msg.type === 'left_room') {
        setRoom(null);
        setChat([]);
        setIsOnlineMatch(false);
        setScreen('multiplayer');
      } else if (msg.type === 'chat_message' && msg.message) {
        setChat((prev) => [...prev.slice(-39), msg.message]);
      } else if (msg.type === 'match_started') {
        setRoom(msg.room);
        setSelectedMapId(msg.room.mapId);
        setActiveMode(msg.room.mode);
        setOnlineInitialPlayers(msg.players || []);
        setOnlineInitialCrates(msg.crates || []);
        setOnlineTimeLeft(msg.timeLeft || 90);
        setIsOnlineMatch(true);
        setMatchKey((k) => k + 1);
        setScreen('playing');
      } else if (msg.type === 'error') {
        setMpError(msg.message || 'Multiplayer error');
        setConnecting(false);
      }
    });
    return unsub;
  }, []);

  const updateProfile = useCallback((next: PlayerProfile) => {
    setProfile(next);
    saveProfile(next);
    if (mpClient.connected) {
      mpClient.send({
        type: 'update_profile',
        name: next.name,
        characterId: next.characterId,
        skinId: next.skinId,
        hatId: next.hatId,
        accessoryId: next.accessoryId,
      });
    }
  }, []);

  const updateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    arcadeAudio.setVolumes(next.musicVolume, next.sfxVolume);
  }, []);

  const toggleMute = useCallback(() => {
    const muted = settings.musicVolume <= 0.01 && settings.sfxVolume <= 0.01;
    updateSettings({
      ...settings,
      musicVolume: muted ? 0.3 : 0,
      sfxVolume: muted ? 0.75 : 0,
    });
  }, [settings, updateSettings]);

  const ensureConnected = async (): Promise<boolean> => {
    setConnecting(true);
    setMpError(null);
    try {
      await mpClient.connect();
      return true;
    } catch {
      setMpError('Could not connect to the multiplayer server. Please try again.');
      setConnecting(false);
      return false;
    }
  };

  const handleCreateRoom = async (isPrivate: boolean, mode: GameMode, mapId: string, matchDuration: number) => {
    const ok = await ensureConnected();
    if (!ok) return;
    mpClient.send({
      type: 'create_room',
      isPrivate,
      mode,
      mapId,
      matchDuration,
      name: profile.name,
      characterId: profile.characterId,
      skinId: profile.skinId,
      hatId: profile.hatId,
      accessoryId: profile.accessoryId,
    });
  };

  const handleJoinRoom = async (code: string) => {
    const ok = await ensureConnected();
    if (!ok) return;
    mpClient.send({
      type: 'join_room',
      code,
      name: profile.name,
      characterId: profile.characterId,
      skinId: profile.skinId,
      hatId: profile.hatId,
      accessoryId: profile.accessoryId,
    });
  };

  const handleQuickMatch = async () => {
    const ok = await ensureConnected();
    if (!ok) return;
    mpClient.send({
      type: 'quick_match',
      mapId: selectedMapId,
      name: profile.name,
      characterId: profile.characterId,
      skinId: profile.skinId,
      hatId: profile.hatId,
      accessoryId: profile.accessoryId,
    });
  };

  const startLocalMatch = (mode: GameMode) => {
    setActiveMode(mode);
    setIsOnlineMatch(false);
    setOnlineInitialPlayers(null);
    setOnlineInitialCrates([]);
    setOnlineTimeLeft(mode === 'survival' ? 180 : 90);
    setMatchKey((k) => k + 1);
    setScreen('playing');
  };

  const handleMatchEnd = useCallback(
    (matchResults: MatchResultEntry[], survivalWave?: number) => {
      setResults(matchResults);
      const localId = isOnlineMatch ? (myPlayerId || mpClient.playerId || 'local') : 'local';
      const me = matchResults.find((r) => r.id === localId);
      if (me) {
        if (me.isWinner) arcadeAudio.playVictory();
        else arcadeAudio.playDefeat();

        const current = profileRef.current;
        const next: PlayerProfile = {
          ...current,
          coins: current.coins + (me.coinsEarned || 0),
          wins: current.wins + (me.isWinner ? 1 : 0),
          kills: current.kills + me.kills,
          matchesPlayed: current.matchesPlayed + 1,
          bestSurvivalWave: survivalWave
            ? Math.max(current.bestSurvivalWave, survivalWave)
            : current.bestSurvivalWave,
        };
        setProfile(next);
        saveProfile(next);

        // Save offline match score to server leaderboard
        if (!isOnlineMatch && activeMode !== 'practice') {
          fetch('/api/leaderboard', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: current.name,
              characterId: current.characterId,
              wins: me.isWinner ? 1 : 0,
              kills: me.kills,
              score: me.score + (me.isWinner ? 200 : 40),
              mode:
                activeMode === 'team'
                  ? 'Team Battle'
                  : activeMode === 'survival'
                  ? 'Survival'
                  : 'Free For All',
            }),
          }).catch(() => {});
        }
      }
      setScreen('results');
    },
    [isOnlineMatch, myPlayerId, activeMode]
  );

  // Loading Screen
  if (screen === 'loading') {
    return (
      <div className="w-full h-full bg-[#091142] flex flex-col items-center justify-center p-6 gap-6">
        <Crown size={58} className="text-[#ffd229] fill-[#ffaa00] animate-bounce" />
        <div className="text-center">
          <h1 className="font-pixel text-3xl sm:text-5xl text-white title-shadow">STICKMAN</h1>
          <h2 className="font-pixel text-3xl sm:text-5xl text-[#ffcf1f] title-shadow mt-1">BATTLE</h2>
        </div>
        <div className="w-full max-w-xs border-4 border-[#090a10] bg-[#070b1a] h-7 p-1 shadow-[0_6px_0_#090a10]">
          <div
            className="h-full bg-gradient-to-r from-[#19b80d] to-[#32eb1a] transition-all duration-200"
            style={{ width: `${loadProgress}%` }}
          />
        </div>
        <div className="font-arcade text-xs text-[#8ab4ff] tracking-widest">
          LOADING ARENAS... {loadProgress}%
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-hidden bg-[#090d1f]">
      {screen === 'menu' && (
        <MainMenu
          profile={profile}
          language={settings.language}
          onNavigate={(s) => {
            if (s === 'maps') setMapReturnScreen('menu');
            setScreen(s);
          }}
        />
      )}

      {screen === 'play_mode' && (
        <PlayModeScreen
          selectedMapId={selectedMapId}
          onSelectLocalMode={startLocalMatch}
          onOpenMultiplayer={() => setScreen('multiplayer')}
          onChangeMap={() => {
            setMapReturnScreen('play_mode');
            setScreen('maps');
          }}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'characters' && (
        <CharacterSelect
          profile={profile}
          onUpdateProfile={updateProfile}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'maps' && (
        <MapSelect
          selectedMapId={selectedMapId}
          onSelectMap={(id) => setSelectedMapId(id)}
          onBack={() => setScreen(mapReturnScreen)}
          onPlayNow={() => startLocalMatch('ffa')}
        />
      )}

      {screen === 'multiplayer' && (
        <MultiplayerHub
          profile={profile}
          selectedMapId={selectedMapId}
          errorMsg={mpError}
          connecting={connecting}
          onBack={() => setScreen('menu')}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onQuickMatch={handleQuickMatch}
          onClearError={() => setMpError(null)}
        />
      )}

      {screen === 'lobby' && room && (
        <MultiplayerLobby
          room={room}
          myPlayerId={myPlayerId || mpClient.playerId || ''}
          chat={chat}
          onToggleReady={() => mpClient.send({ type: 'toggle_ready' })}
          onStartMatch={() => mpClient.send({ type: 'start_match' })}
          onLeaveRoom={() => mpClient.send({ type: 'leave_room' })}
          onUpdateRoom={(updates) => mpClient.send({ type: 'update_room', ...updates })}
          onSendChat={(text) => mpClient.send({ type: 'chat_message', text })}
        />
      )}

      {screen === 'shop' && (
        <ShopScreen
          profile={profile}
          onUpdateProfile={updateProfile}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'leaderboard' && (
        <LeaderboardScreen
          profile={profile}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          settings={settings}
          onUpdateSettings={updateSettings}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'playing' && (
        <GameCanvas
          key={matchKey}
          mode={activeMode}
          mapId={selectedMapId}
          profile={profile}
          settings={settings}
          isOnline={isOnlineMatch}
          onlineRoom={room}
          initialPlayers={onlineInitialPlayers}
          initialCrates={onlineInitialCrates}
          initialTimeLeft={onlineTimeLeft}
          onExitMenu={() => {
            if (isOnlineMatch) {
              mpClient.send({ type: 'leave_room' });
            } else {
              setScreen('menu');
            }
          }}
          onMatchEnd={handleMatchEnd}
          onToggleMute={toggleMute}
          onPlayAgain={() => startLocalMatch(activeMode)}
        />
      )}

      {screen === 'results' && (
        <ResultsScreen
          results={results}
          localPlayerId={isOnlineMatch ? (myPlayerId || mpClient.playerId || 'local') : 'local'}
          isOnline={isOnlineMatch}
          onRematch={() => startLocalMatch(activeMode)}
          onReturnLobby={() => {
            mpClient.send({ type: 'return_to_lobby' });
            setScreen('lobby');
          }}
          onMainMenu={() => {
            if (isOnlineMatch) {
              mpClient.send({ type: 'leave_room' });
            }
            setIsOnlineMatch(false);
            setScreen('menu');
          }}
        />
      )}
    </div>
  );
}
