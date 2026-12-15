import React, { useState } from 'react';
import { Award, BookOpen, Crown, Grid, Play, Settings, Star, Volume2, VolumeX } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { ACHIEVEMENTS, getPlayerRank } from '../game/storage';
import { PlayerProfile, ScreenId } from '../game/types';
import { CyberStage3D } from './CyberStage3D';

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
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });

  const completedCount = Object.values(profile.levels).filter((l) => l.completed).length;
  const totalStars = Object.values(profile.levels).reduce((acc, l) => acc + (l.stars ?? 0), 0);
  const bossesCleared = LEVELS.filter((l) => l.boss && profile.levels[l.id]?.completed).length;
  const maxStars = LEVELS.length * 3;
  const muted = !profile.settings.sfxEnabled && !profile.settings.ambientEnabled;
  const rank = getPlayerRank(completedCount, totalStars);
  const campaignPct = Math.round((completedCount / LEVELS.length) * 100);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (profile.settings.reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setCardTilt({ rx: -ny * 10, ry: nx * 12 });
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#050811] flex flex-col">
      <CyberStage3D accent="cyan" reducedMotion={profile.settings.reducedMotion} />

      {/* Clean 3-Zone Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between gap-6 px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-800/70">
        <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
          ECHO SHIFT
        </span>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => onNavigate('LEVELS')}
            className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Campaign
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
          className="btn-3d-slate min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          <span>{muted ? 'Audio Off' : 'Audio On'}</span>
        </button>
      </header>

      {/* Hero Split Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Title, Rank Progress & Tactile 3D Arcade Actions */}
        <div className="lg:col-span-5 flex flex-col items-start">
          <p className="text-sm font-semibold text-cyan-400 mb-2">
            100-Chamber 3D Time-Loop Puzzle Game
          </p>

          <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.03] drop-shadow-[0_6px_24px_rgba(6,182,212,0.28)]">
            ECHO SHIFT
          </h1>

          <p className="mt-3 text-lg sm:text-xl font-medium text-fuchsia-300">
            Every Move Leaves a Memory.
          </p>

          <p className="mt-3.5 text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
            Guide your robot through 100 handcrafted chambers across 10 Sectors and 10 Boss Battles. Record your moves, rewind time to deploy holographic Echo Clones, and shatter INFINITY PRIME on Chamber 100.
          </p>

          {/* 3D Console Mastery Meter */}
          <div className="mt-5 w-full max-w-sm panel-3d rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-display font-bold text-white flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>{rank.title}</span>
              </span>
              <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                {campaignPct}% Clear
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-950/90 overflow-hidden border border-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-fuchsia-400 transition-all duration-300"
                style={{ width: `${Math.max(campaignPct, completedCount > 0 ? 4 : 0)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-400">
              <span>{completedCount}/100 Chambers</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 inline-flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {totalStars}/{maxStars}
              </span>
              <span aria-hidden="true">·</span>
              <span>{bossesCleared}/10 Bosses</span>
            </div>
          </div>

          {/* Primary & Secondary 3D Tactile Actions */}
          <div className="mt-6 w-full max-w-sm flex flex-col gap-3">
            <button
              type="button"
              onClick={onPlay}
              className="btn-3d-cyan w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl font-display font-extrabold text-base cursor-pointer whitespace-nowrap"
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
                className="btn-3d-slate min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              >
                <Grid className="w-4 h-4 text-cyan-400" />
                <span>100 Levels</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('HOW_TO_PLAY')}
                className="btn-3d-slate min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-fuchsia-400" />
                <span>How to Play</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('ACHIEVEMENTS')}
                className="btn-3d-slate min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-amber-400" />
                <span>Trophies ({profile.achievements.length}/{ACHIEVEMENTS.length})</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('SETTINGS')}
                className="btn-3d-slate min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-4 h-4 text-slate-300" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive 3D Tilt Key-Art Deck Showcase */}
        <div className="lg:col-span-7 stage-3d-perspective">
          <div
            onPointerMove={handleCardPointerMove}
            onPointerLeave={() => setCardTilt({ rx: 0, ry: 0 })}
            className="relative rounded-2xl overflow-hidden border border-cyan-400/40 bg-slate-900 aspect-[16/9] shadow-[0_14px_0_#0b152a,0_30px_80px_rgba(2,6,23,0.92)] transition-transform duration-200 ease-out"
            style={{
              transform: `rotateX(${cardTilt.rx + 4}deg) rotateY(${cardTilt.ry - 4}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Specular Top Edge Rim */}
            <div
              className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px] z-20 opacity-85"
              style={{
                background: 'linear-gradient(90deg, transparent, #67E8F9, #E879F9, transparent)',
              }}
            />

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
                <p className="text-sm text-slate-400 mt-1">100 Time-Loop Puzzle Chambers</p>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050811]/92 via-[#050811]/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 sm:left-5 sm:right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span className="font-medium text-slate-100">
                10 Sectors · 10 Boss Arenas · 3D & Touch Ready
              </span>
              <span className="font-mono text-cyan-300 tabular-nums">
                WASD / Swipe / Touch Gamepad
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
