import { useState } from 'react';
import { Eye, History, Lock, Plus, Swords } from 'lucide-react';
import type { DelayType } from '../../../shared/protocol';

interface LobbyProps {
  onEnterRoom: (opts: {
    roomCode: string;
    password: string;
    name: string;
    spectate: boolean;
  }) => void;
  onOpenHistory: () => void;
}

const API_URL = (import.meta.env.VITE_WORKER_API_URL || 'http://127.0.0.1:8787')
  .trim()
  .replace(/\/+$/, '');

const TIME_PRESETS = [
  { label: '3 + 2 Blitz', initialMs: 180_000, incrementMs: 2_000 },
  { label: '5 + 0 Blitz', initialMs: 300_000, incrementMs: 0 },
  { label: '5 + 3 Blitz', initialMs: 300_000, incrementMs: 3_000 },
  { label: '10 + 0 Rapid', initialMs: 600_000, incrementMs: 0 },
  { label: '15 + 10 Rapid', initialMs: 900_000, incrementMs: 10_000 },
];

export function Lobby({ onEnterRoom, onOpenHistory }: LobbyProps) {
  const [name, setName] = useState(() => localStorage.getItem('chess_username') || 'Oyuncu');
  const [presetIdx, setPresetIdx] = useState(2);
  const [delayType, setDelayType] = useState<DelayType>('fischer');
  const [createPassword, setCreatePassword] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const saveName = (val: string) => {
    setName(val);
    localStorage.setItem('chess_username', val);
  };

  const handleCreate = async () => {
    setCreating(true);
    setErr(null);
    try {
      const preset = TIME_PRESETS[presetIdx];
      const res = await fetch(`${API_URL}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: createPassword,
          initialMs: preset.initialMs,
          incrementMs: preset.incrementMs,
          delayType,
        }),
      });
      if (!res.ok) throw new Error('Oda olusturulamadi (Worker adresi ayarli mi?)');
      const data = (await res.json()) as { roomCode: string };
      onEnterRoom({
        roomCode: data.roomCode,
        password: createPassword,
        name: name.trim() || 'Oyuncu',
        spectate: false,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Sunucu baglanti hatasi');
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = (spectate: boolean) => {
    const code = joinCode.trim().toUpperCase();
    if (code.length < 5) {
      setErr('5-6 karakterlik oda kodunu girin.');
      return;
    }
    onEnterRoom({
      roomCode: code,
      password: joinPassword,
      name: name.trim() || 'Oyuncu',
      spectate,
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Swords className="w-7 h-7 text-amber-400" />
            <h1 className="text-2xl font-bold tracking-tight">CloudChess</h1>
          </div>
          <button
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800"
          >
            <History className="w-4 h-4 text-amber-400" /> Gecmis
          </button>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-2">
          <label className="text-xs text-zinc-400">Gorunen Adin</label>
          <input
            value={name}
            onChange={(e) => saveName(e.target.value)}
            maxLength={20}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-200">Ozel Oda Olustur</h2>

          <div className="grid grid-cols-3 gap-1.5">
            {TIME_PRESETS.map((p, idx) => (
              <button
                key={p.label}
                onClick={() => setPresetIdx(idx)}
                className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors ${
                  presetIdx === idx
                    ? 'bg-amber-500 text-zinc-950 border-amber-400'
                    : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['fischer', 'Fischer Artis'],
                ['bronstein', 'Bronstein Delay'],
                ['simple', 'Simple Delay'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setDelayType(val)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors ${
                  delayType === val
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="password"
              value={createPassword}
              onChange={(e) => setCreatePassword(e.target.value)}
              placeholder="Oda sifresi (istege bagli)"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            disabled={creating}
            onClick={handleCreate}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 font-semibold text-sm text-white"
          >
            <Plus className="w-4 h-4" />
            {creating ? 'Oda Olusturuluyor...' : 'Oda Olustur'}
          </button>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-200">Odaya Katil</h2>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="Oda Kodu"
              className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm uppercase tracking-wider focus:outline-none focus:border-amber-500"
            />
            <input
              type="password"
              value={joinPassword}
              onChange={(e) => setJoinPassword(e.target.value)}
              placeholder="Sifre (varsa)"
              className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleJoin(false)}
              className="py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm"
            >
              Oyuncu Gir
            </button>
            <button
              onClick={() => handleJoin(true)}
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium text-sm"
            >
              <Eye className="w-4 h-4" /> Izleyici Gir
            </button>
          </div>
        </div>

        {err && <p className="text-center text-xs text-rose-400">{err}</p>}
      </div>
    </div>
  );
}
