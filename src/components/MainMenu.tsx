import React, { useState } from 'react';
import { Award, BookOpen, Grid, Play, Settings, Volume2, VolumeX } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { ACHIEVEMENTS } from '../game/storage';
import { PlayerProfile, ScreenId } from '../game/types';

interface MainMenuProps {
  profile: PlayerProfile;
  onPlay: () => void;
  onNavigate: (screen: ScreenId) => void;
  onToggleMute: () => void;
}

const BACKDROP_URL = '/src/assets/images/echo_shift_chamber_backdrop_1797237698601.jpg';

export const MainMenu: React.FC<MainMenuProps> = ({
  profile,
  onPlay,
  onNavigate,
  onToggleMute,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const completedCount = Object.values(profile.levels).filter((l) => l.completed).length;
  const totalStars = Object.values(profile.levels).reduce((acc, l) => acc + (l.stars ?? 0), 0);
  const maxStars = LEVELS.length * 3;
  const muted = !profile.settings.sfxEnabled && !profile.settings.ambientEnabled;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#070B14] flex flex-col">
      {/* Subtle animated background grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(34, 211, 238, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(168, 85, 247, 0.14) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Clean 3-Zone Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between gap-8 px-6 py-5 border-b border-slate-800/80">
        <span className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
          ECHO SHIFT
        </span>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => onNavigate('LEVELS')}
            className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Levels
          </button>
          <button
            type="button"
            onClick={() => onNavigate('HOW_TO_PLAY')}
            className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            How to Play
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ACHIEVEMENTS')}
            className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Achievements
          </button>
          <button
            type="button"
            onClick={() => onNavigate('SETTINGS')}
            className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Settings
          </button>
        </nav>

        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700/80 bg-slate-900/70 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-cyan-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          <span>{muted ? 'Audio Off' : 'Audio On'}</span>
        </button>
      </header>

      {/* Hero Split Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Title, Subtitle & Actions */}
        <div className="lg:col-span-5 flex flex-col items-start">
          <p className="text-sm font-medium text-cyan-400 mb-3">
            Time-Loop Puzzle Adventure
          </p>

          <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
            ECHO SHIFT
          </h1>

          <p className="mt-4 text-xl font-medium text-fuchsia-300">
            Every Move Leaves a Memory.
          </p>

          <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-md">
            Guide an autonomous robot across 50 precision chambers and 5 Sector Boss battles. Record your path, loop time to spawn holographic echoes, shield laser beams, and shatter OMEGA-ZERO.
          </p>

          {/* Quiet Unboxed Progress Metadata */}
          <div className="mt-6 flex flex-wrap items-center gap-2.5 text-sm font-mono tabular-nums text-slate-400">
            <span>
              {completedCount}/{LEVELS.length} Chambers
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalStars}/{maxStars} Stars
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {profile.achievements.length}/{ACHIEVEMENTS.length} Trophies
            </span>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="mt-8 w-full max-w-sm flex flex-col gap-3">
            <button
              type="button"
              onClick={onPlay}
              className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-base shadow-[0_0_28px_rgba(6,182,212,0.38)] hover:bg-cyan-400 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>
                {completedCount > 0 && completedCount < LEVELS.length
                  ? `Continue Chamber ${String(profile.unlockedLevel).padStart(2, '0')}`
                  : 'Play Game'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('LEVELS')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700/80 bg-slate-900/75 text-sm font-medium text-slate-100 hover:border-cyan-500/60 hover:bg-slate-800/80 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Grid className="w-4 h-4 text-cyan-400" />
                <span>Level Select</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('HOW_TO_PLAY')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700/80 bg-slate-900/75 text-sm font-medium text-slate-100 hover:border-fuchsia-500/60 hover:bg-slate-800/80 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-fuchsia-400" />
                <span>How to Play</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('ACHIEVEMENTS')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900/50 text-sm font-medium text-slate-300 hover:border-amber-400/50 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-amber-400" />
                <span>Achievements</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('SETTINGS')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900/50 text-sm font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Generated Key Art Showcase */}
        <div className="lg:col-span-7">
          <div className="relative rounded-2xl overflow-hidden border border-slate-700/70 bg-slate-900 aspect-[16/9] shadow-[0_24px_80px_rgba(2,6,23,0.85)]">
            {!imgFailed ? (
              <img
                src={BACKDROP_URL}
                alt="Futuristic robot standing on a glowing cyberpunk puzzle grid with holographic magenta echo clones trailing behind it"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0E172A] via-[#131C3A] to-[#1D1038] flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-2xl border border-cyan-400/50 bg-cyan-500/10 flex items-center justify-center mb-4">
                  <Play className="w-8 h-8 text-cyan-300" />
                </div>
                <p className="font-display text-2xl font-bold text-white">ECHO SHIFT</p>
                <p className="text-sm text-slate-400 mt-1">10 Time-Loop Puzzle Chambers</p>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B14]/85 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span className="font-medium text-slate-100">
                Record movements · Rewind the loop · Cooperate with your Echoes
              </span>
              <span className="font-mono text-cyan-300 tabular-nums">
                WASD / Arrows · Space to Shift
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
