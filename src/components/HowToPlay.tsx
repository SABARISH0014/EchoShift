import React from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import {
  BossCoreSprite,
  GlyphIcon,
  LaserEmitterSprite,
  RobotSprite,
  SentinelDroneSprite,
} from './Sprites';

interface HowToPlayProps {
  onBack: () => void;
  onStartPlay: () => void;
}

export const HowToPlay: React.FC<HowToPlayProps> = ({ onBack, onStartPlay }) => {
  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-6 py-5 border-b border-slate-800/80 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h1 className="font-display text-lg font-bold text-white whitespace-nowrap">
          How to Play
        </h1>

        <button
          type="button"
          onClick={onStartPlay}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5 fill-slate-950" />
          <span>Play Now</span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-8 space-y-10">
        <div>
          <h2 className="font-display text-3xl font-bold text-white">
            Mastering the 50-Chamber Time Loop
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">
            Every step you take is recorded into your timeline. Trigger Echo Shift to rewind the chamber and spawn holographic clones that replay your moves, hold switches, block lasers, and overload Sector Boss cores.
          </p>
        </div>

        {/* Illustrated Visual Guide Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 1. Movement & Turns */}
          <section className="rounded-xl border border-slate-800 bg-[#0D1426] p-6 flex gap-5 items-start">
            <div className="shrink-0 w-20 h-20 rounded-xl bg-[#070B14] border border-slate-800 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-16 h-16">
                <RobotSprite facing="right" size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                1. Move Turn by Turn
              </h3>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                Use Arrow Keys, WASD, or the mobile D-pad to move one tile per turn. Press <span className="font-mono text-cyan-300">E</span> (or Wait) to hold position for one turn.
              </p>
            </div>
          </section>

          {/* 2. Echo Shift Clones */}
          <section className="rounded-xl border border-slate-800 bg-[#0D1426] p-6 flex gap-5 items-start">
            <div className="shrink-0 w-20 h-20 rounded-xl bg-[#070B14] border border-fuchsia-500/30 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-16 h-16">
                <RobotSprite facing="right" isEcho echoVariant={0} label="E1" size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                2. Create Echo Clones (Up to 3!)
              </h3>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                Press <span className="font-mono text-fuchsia-300">Space</span> (Echo Shift) to rewind the chamber and materialize a clone that replays your path, holds switches, collects cells, and survives hazards.
              </p>
            </div>
          </section>

          {/* 3. Switches & Energy Doors */}
          <section className="rounded-xl border border-slate-800 bg-[#0D1426] p-6 flex gap-5 items-start">
            <div className="shrink-0 w-20 h-20 rounded-xl bg-[#070B14] border border-slate-800 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-16 h-16">
                <rect x="10" y="10" width="44" height="44" rx="10" fill="rgba(217,70,239,0.16)" stroke="#E879F9" strokeWidth="2" strokeDasharray="5 3" />
                <GlyphIcon glyph="diamond" cx={32} cy={32} size={10} color="#E879F9" filled />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                3. Switches, Portals & Special Tiles
              </h3>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                <strong>LATCH</strong> plates stay on; <strong>HOLD</strong> plates need weight; <strong>TIMED</strong> plates open gates for N turns. Portals warp across walls, Boosts surge +1 tile, and Phase Tiles shatter behind you.
              </p>
            </div>
          </section>

          {/* 4. Lasers & Echo Phase-Shielding */}
          <section className="rounded-xl border border-slate-800 bg-[#0D1426] p-6 flex gap-5 items-start">
            <div className="shrink-0 w-20 h-20 rounded-xl bg-[#070B14] border border-rose-500/30 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-16 h-16">
                <LaserEmitterSprite dir="right" active size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                4. Laser Beams & Echo Shielding
              </h3>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                Crimson laser beams vaporize your robot on contact—but <strong>Holographic Echo Clones block beams</strong>, casting a safe shadow behind them! Switches and EMP Jammers also disable emitters.
              </p>
            </div>
          </section>

          {/* 5. Drones & EMP Jammers */}
          <section className="rounded-xl border border-slate-800 bg-[#0D1426] p-6 flex gap-5 items-start">
            <div className="shrink-0 w-20 h-20 rounded-xl bg-[#070B14] border border-blue-500/30 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-16 h-16">
                <SentinelDroneSprite nextDx={1} nextDy={0} size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                5. Patrol Drones & EMP Jammers
              </h3>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                Sentinel Drones step one tile per turn toward their red arrow. Stepping onto a blue <strong>EMP Jammer Pad</strong> freezes all Drones, Lasers, and Boss Attacks for 2 turns!
              </p>
            </div>
          </section>

          {/* 6. Sector Boss Battles */}
          <section className="rounded-xl border border-fuchsia-500/35 bg-[#140C24] p-6 flex gap-5 items-start">
            <div className="shrink-0 w-20 h-20 rounded-xl bg-[#070B14] border border-fuchsia-500/40 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-16 h-16">
                <BossCoreSprite defeated={false} firing={false} isFinalBoss hp={4} maxHp={4} size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-fuchsia-200">
                6. Sector Boss Battles (10, 20, 30, 40, 50)
              </h3>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                Every 10th chamber is a Boss Arena! Bosses telegraph red <span className="font-mono text-rose-300">!</span> strike tiles one turn before firing. Activate every <strong>Core Node</strong> (with yourself or Echoes) to shatter the Boss and unlock the Exit—culminating in <strong>OMEGA-ZERO</strong> on Chamber 50!
              </p>
            </div>
          </section>
        </div>

        {/* Desktop & Mobile Controls */}
        <section className="rounded-xl border border-slate-800 bg-[#0D1426] p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-display text-lg font-bold text-white mb-3">
                Mobile & Touch Controls
              </h3>
              <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
                <dt className="font-mono text-cyan-300">Swipe Board</dt>
                <dd className="text-slate-300">Slide up, down, left, or right</dd>
                <dt className="font-mono text-cyan-300">Tap Tile</dt>
                <dd className="text-slate-300">Step to adjacent tile (or tap robot to Wait)</dd>
                <dt className="font-mono text-fuchsia-300">Touch Gamepad</dt>
                <dd className="text-slate-300">Hold-to-repeat D-Pad + Echo Shift button</dd>
                <dt className="font-mono text-amber-300">Undo / Reset</dt>
                <dd className="text-slate-300">Right-thumb quick rewind buttons</dd>
              </dl>
              <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                Tip: Enable <strong className="text-cyan-300">Free Play Unlock</strong> in Settings anytime to practice any of the 50 chambers or 5 Boss Arenas immediately.
              </p>
            </div>

            <div>
              <h3 className="font-display text-lg font-bold text-white mb-3">
                Desktop Shortcuts
              </h3>
              <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
                <dt className="font-mono text-cyan-300">WASD / Arrows</dt>
                <dd className="text-slate-300">Move robot</dd>
                <dt className="font-mono text-fuchsia-300">Spacebar</dt>
                <dd className="text-slate-300">Trigger Echo Shift</dd>
                <dt className="font-mono text-cyan-300">E / Period</dt>
                <dd className="text-slate-300">Wait one turn</dd>
                <dt className="font-mono text-amber-300">Z</dt>
                <dd className="text-slate-300">Time Rewind (Undo)</dd>
                <dt className="font-mono text-slate-200">R</dt>
                <dd className="text-slate-300">Restart chamber</dd>
                <dt className="font-mono text-slate-200">Escape</dt>
                <dd className="text-slate-300">Pause game</dd>
              </dl>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
