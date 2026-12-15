import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Crown, Lock, Play, ShieldAlert, Star } from 'lucide-react';
import { LEVELS, SECTORS } from '../game/levels';
import { PlayerProfile } from '../game/types';
import { CyberStage3D } from './CyberStage3D';

interface LevelSelectProps {
  profile: PlayerProfile;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

const SECTOR_ACCENT_STYLES: Record<string, { border: string; text: string; bar: string; glow: string }> = {
  cyan: { border: 'border-cyan-400/70', text: 'text-cyan-300', bar: 'bg-cyan-400', glow: 'bg-cyan-500/15' },
  rose: { border: 'border-rose-400/70', text: 'text-rose-300', bar: 'bg-rose-400', glow: 'bg-rose-500/15' },
  amber: { border: 'border-amber-400/70', text: 'text-amber-300', bar: 'bg-amber-400', glow: 'bg-amber-500/15' },
  blue: { border: 'border-blue-400/70', text: 'text-blue-300', bar: 'bg-blue-400', glow: 'bg-blue-500/15' },
  fuchsia: { border: 'border-fuchsia-400/70', text: 'text-fuchsia-300', bar: 'bg-fuchsia-400', glow: 'bg-fuchsia-500/15' },
  emerald: { border: 'border-emerald-400/70', text: 'text-emerald-300', bar: 'bg-emerald-400', glow: 'bg-emerald-500/15' },
  violet: { border: 'border-violet-400/70', text: 'text-violet-300', bar: 'bg-violet-400', glow: 'bg-violet-500/15' },
  orange: { border: 'border-orange-400/70', text: 'text-orange-300', bar: 'bg-orange-400', glow: 'bg-orange-500/15' },
  sky: { border: 'border-sky-400/70', text: 'text-sky-300', bar: 'bg-sky-400', glow: 'bg-sky-500/15' },
};

export const LevelSelect: React.FC<LevelSelectProps> = ({
  profile,
  onSelectLevel,
  onBack,
}) => {
  const initialSector = useMemo(() => {
    const target = Math.min(LEVELS.length, Math.max(1, profile.unlockedLevel));
    return Math.ceil(target / 10);
  }, [profile.unlockedLevel]);

  const [activeSector, setActiveSector] = useState<number>(initialSector);

  const totalStars = Object.values(profile.levels).reduce((s, r) => s + (r.stars ?? 0), 0);
  const completedTotal = Object.values(profile.levels).filter((l) => l.completed).length;
  const sectorInfo = SECTORS.find((s) => s.id === activeSector) ?? SECTORS[0];
  const sectorLevels = useMemo(
    () => LEVELS.filter((l) => l.sector === activeSector),
    [activeSector]
  );

  const activeAccent =
    (sectorInfo.accent as
      | 'cyan'
      | 'fuchsia'
      | 'rose'
      | 'amber'
      | 'emerald'
      | 'blue'
      | 'violet'
      | 'orange'
      | 'sky') ?? 'cyan';

  return (
    <div className="relative min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <CyberStage3D accent={activeAccent} reducedMotion={profile.settings.reducedMotion} />

      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 border-b border-slate-800/80 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="btn-3d-slate min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-200 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Menu</span>
        </button>

        <h1 className="font-display text-base sm:text-lg font-bold text-white whitespace-nowrap">
          100-Chamber Campaign
        </h1>

        <span className="font-mono text-xs sm:text-sm tabular-nums text-amber-300 whitespace-nowrap">
          {totalStars} / {LEVELS.length * 3} Stars
        </span>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
        {/* 10-Sector 3D Console Selector: horizontal snap ribbon on mobile, crisp 5x2 grid on laptops */}
        <section aria-label="Campaign Sectors">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-medium text-slate-400">
              Select Sector (10 Sectors · {completedTotal}/{LEVELS.length} Cleared)
            </span>
            <span className="lg:hidden text-[11px] font-mono text-cyan-400">
              Swipe sectors →
            </span>
          </div>

          <div className="flex lg:grid lg:grid-cols-5 gap-2.5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 snap-x snap-mandatory no-scrollbar">
            {SECTORS.map((sec) => {
              const secLevels = LEVELS.filter((l) => l.sector === sec.id);
              const secCleared = secLevels.filter((l) => profile.levels[l.id]?.completed).length;
              const isSelected = sec.id === activeSector;
              const st = SECTOR_ACCENT_STYLES[sec.accent] ?? SECTOR_ACCENT_STYLES.cyan;

              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSector(sec.id)}
                  className={`snap-start shrink-0 w-[156px] lg:w-auto px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer border ${
                    isSelected
                      ? `${st.glow} ${st.border} text-white shadow-[0_4px_0_rgba(6,10,20,0.95),0_10px_24px_rgba(2,6,23,0.7)] -translate-y-0.5`
                      : 'panel-3d border-slate-800/80 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                    <span className={isSelected ? `${st.text} font-bold` : 'text-slate-400'}>
                      S{String(sec.id).padStart(2, '0')}
                    </span>
                    <span className="text-slate-400">{secCleared}/10</span>
                  </div>
                  <p className="mt-0.5 text-sm font-display font-bold truncate">{sec.name}</p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-950/90 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${st.bar} transition-all`}
                      style={{ width: `${secCleared * 10}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Sector Banner */}
        <div className="panel-3d rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              Sector {String(sectorInfo.id).padStart(2, '0')}: {sectorInfo.name}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
              {sectorInfo.subtitle}
              {profile.settings.unlockAllLevels && ' · Free Play Unlock Active'}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-cyan-300 whitespace-nowrap">
            Chambers {String(sectorInfo.levelRange[0]).padStart(2, '0')}–{String(sectorInfo.levelRange[1]).padStart(2, '0')}
          </span>
        </div>

        {/* 10 Chambers 3D Card Grid (2 cols on mobile, 5 cols on laptops) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 pb-6">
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
                className={`group card-3d text-left rounded-2xl border p-4 sm:p-5 flex flex-col justify-between min-h-[168px] sm:min-h-[196px] ${
                  unlocked
                    ? isFinalBoss
                      ? 'border-fuchsia-400/75 bg-[#1B0D2E] cursor-pointer shadow-[0_6px_0_#2c0b47,0_16px_38px_rgba(217,70,239,0.28)]'
                      : isBoss
                        ? 'border-rose-400/65 bg-[#1D0D1A] cursor-pointer'
                        : completed
                          ? 'border-emerald-500/45 hover:border-cyan-400/80 cursor-pointer'
                          : 'border-slate-700/80 hover:border-cyan-400/80 cursor-pointer'
                    : 'border-slate-800/70 opacity-55 cursor-not-allowed'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`font-mono text-[11px] sm:text-xs font-bold tabular-nums ${
                        isFinalBoss
                          ? 'text-fuchsia-300'
                          : isBoss
                            ? 'text-rose-400'
                            : 'text-cyan-400'
                      }`}
                    >
                      {isFinalBoss
                        ? 'FINAL · 100'
                        : isBoss
                          ? `BOSS · ${String(level.id).padStart(2, '0')}`
                          : `#${String(level.id).padStart(2, '0')}`}
                    </span>
                    {!unlocked ? (
                      <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : isFinalBoss ? (
                      <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                    ) : isBoss ? (
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <Play className="w-4 h-4 text-cyan-400 opacity-80 group-hover:opacity-100 shrink-0" />
                    )}
                  </div>

                  <h3 className="font-display text-sm sm:text-base font-bold text-white group-hover:text-cyan-200 transition-colors leading-snug line-clamp-2">
                    {level.title}
                  </h3>
                  <p className="mt-1 text-[11px] sm:text-xs text-slate-400 truncate">
                    {level.mechanicLabel}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`${stars} of 3 stars`}>
                    {[1, 2, 3].map((idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                          idx <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] sm:text-xs tabular-nums text-slate-400">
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
