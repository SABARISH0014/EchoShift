import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Crown, Lock, Play, ShieldAlert, Star } from 'lucide-react';
import { LEVELS, SECTORS } from '../game/levels';
import { PlayerProfile } from '../game/types';

interface LevelSelectProps {
  profile: PlayerProfile;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({
  profile,
  onSelectLevel,
  onBack,
}) => {
  const initialSector = useMemo(() => {
    const target = Math.min(50, Math.max(1, profile.unlockedLevel));
    return Math.ceil(target / 10);
  }, [profile.unlockedLevel]);

  const [activeSector, setActiveSector] = useState<number>(initialSector);

  const totalStars = Object.values(profile.levels).reduce((s, r) => s + (r.stars ?? 0), 0);
  const sectorInfo = SECTORS.find((s) => s.id === activeSector) ?? SECTORS[0];
  const sectorLevels = useMemo(
    () => LEVELS.filter((l) => l.sector === activeSector),
    [activeSector]
  );

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 border-b border-slate-800/80 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Main Menu</span>
        </button>

        <h1 className="font-display text-lg font-bold text-white whitespace-nowrap">
          Campaign Sectors
        </h1>

        <span className="font-mono text-sm tabular-nums text-amber-300 whitespace-nowrap">
          {totalStars} / {LEVELS.length * 3} Stars
        </span>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Sector Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-[#0C1324] border border-slate-800">
          {SECTORS.map((sec) => {
            const secLevels = LEVELS.filter((l) => l.sector === sec.id);
            const secCleared = secLevels.filter((l) => profile.levels[l.id]?.completed).length;
            const isSelected = sec.id === activeSector;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSector(sec.id)}
                className={`flex-1 min-w-[130px] px-3.5 py-2.5 rounded-lg text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500/15 border border-cyan-400/60 text-white'
                    : 'border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <span className={isSelected ? 'text-cyan-300 font-semibold' : 'text-slate-500'}>
                    Sector 0{sec.id}
                  </span>
                  <span className="text-slate-400">{secCleared}/10</span>
                </div>
                <p className="mt-0.5 text-sm font-semibold truncate">{sec.name}</p>
              </button>
            );
          })}
        </div>

        {/* Sector Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Sector 0{sectorInfo.id}: {sectorInfo.name}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {sectorInfo.subtitle}
              {profile.settings.unlockAllLevels && ' · Free Play Unlock Active'}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
            Chambers {String(sectorInfo.levelRange[0]).padStart(2, '0')}–{String(sectorInfo.levelRange[1]).padStart(2, '0')}
          </span>
        </div>

        {/* 10 Chambers Grid for Active Sector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {sectorLevels.map((level) => {
            const unlocked =
              profile.settings.unlockAllLevels || level.id <= profile.unlockedLevel;
            const record = profile.levels[level.id];
            const completed = Boolean(record?.completed);
            const stars = record?.stars ?? 0;
            const isBoss = Boolean(level.boss);
            const isFinalBoss = Boolean(level.boss?.isFinalBoss);

            return (
              <button
                key={level.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectLevel(level.id)}
                className={`group text-left rounded-xl border p-5 flex flex-col justify-between min-h-[200px] transition-all ${
                  unlocked
                    ? isFinalBoss
                      ? 'border-fuchsia-500/60 bg-[#170C26] hover:border-fuchsia-400 hover:bg-[#1E1032] cursor-pointer shadow-[0_0_24px_rgba(217,70,239,0.16)]'
                      : isBoss
                        ? 'border-rose-500/50 bg-[#1A0D19] hover:border-rose-400 hover:bg-[#221020] cursor-pointer'
                        : 'border-slate-700/80 bg-[#0E1629] hover:border-cyan-400/70 hover:bg-[#121D35] cursor-pointer'
                    : 'border-slate-800/70 bg-[#0A101E]/70 opacity-60 cursor-not-allowed'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isFinalBoss
                          ? 'text-fuchsia-300'
                          : isBoss
                            ? 'text-rose-400'
                            : 'text-cyan-400'
                      }`}
                    >
                      {isFinalBoss
                        ? `FINAL BOSS · 50`
                        : isBoss
                          ? `BOSS · ${String(level.id).padStart(2, '0')}`
                          : `Chamber ${String(level.id).padStart(2, '0')}`}
                    </span>
                    {!unlocked ? (
                      <Lock className="w-4 h-4 text-slate-500" />
                    ) : completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : isFinalBoss ? (
                      <Crown className="w-4 h-4 text-amber-300" />
                    ) : isBoss ? (
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Play className="w-4 h-4 text-cyan-400 opacity-75 group-hover:opacity-100" />
                    )}
                  </div>

                  <h3 className="font-display text-base font-bold text-white group-hover:text-cyan-200 transition-colors leading-snug">
                    {level.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">{level.mechanicLabel}</p>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1" aria-label={`${stars} of 3 stars`}>
                    {[1, 2, 3].map((idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {record?.bestMoves !== undefined && record.bestMoves !== null
                      ? `${record.bestMoves}m`
                      : `Par ${level.par3}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
};
