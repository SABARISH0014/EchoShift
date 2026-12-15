import React from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { CyberStage3D } from './CyberStage3D';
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
    <div className="relative min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <CyberStage3D accent="cyan" />

      <header className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 border-b border-slate-800/80 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="btn-3d-slate min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-200 cursor-pointer whitespace-nowrap"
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
          className="btn-3d-cyan min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5 fill-slate-950" />
          <span>Play Now</span>
        </button>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-7 space-y-8">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Mastering the 100-Chamber Time Loop
          </h2>
          <p className="mt-2 text-sm text-slate-300 max-w-2xl">
            Every step you take is recorded into your timeline. Trigger Echo Shift to rewind the 3D chamber and spawn holographic clones that replay your moves, hold switches, block lasers, and overload all 10 Sector Bosses.
          </p>
        </div>

        {/* Illustrated Visual Guide Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* 1. Movement & Turns */}
          <section className="panel-3d rounded-2xl p-5 flex gap-4 items-start">
            <div className="shrink-0 w-18 h-18 rounded-xl bg-[#050914] border border-slate-800 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-15 h-15">
                <RobotSprite facing="right" size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                1. Move Turn by Turn
              </h3>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                Use Arrow Keys, WASD, board swipes, tile taps, or the 3D mobile D-pad to move one tile per turn. Press <span className="font-mono text-cyan-300">E</span> (or Wait) to hold position.
              </p>
            </div>
          </section>

          {/* 2. Echo Shift Clones */}
          <section className="panel-3d rounded-2xl p-5 flex gap-4 items-start">
            <div className="shrink-0 w-18 h-18 rounded-xl bg-[#050914] border border-fuchsia-500/30 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-15 h-15">
                <RobotSprite facing="right" isEcho echoVariant={0} label="E1" size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                2. Create Echo Clones (Up to 3)
              </h3>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                Press <span className="font-mono text-fuchsia-300">Space</span> (Echo Shift) to rewind the chamber and materialize a clone that replays your path, holds switches, collects cells, and survives hazards.
              </p>
            </div>
          </section>

          {/* 3. Switches & Energy Doors */}
          <section className="panel-3d rounded-2xl p-5 flex gap-4 items-start">
            <div className="shrink-0 w-18 h-18 rounded-xl bg-[#050914] border border-slate-800 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-15 h-15">
                <rect x="10" y="10" width="44" height="44" rx="10" fill="rgba(217,70,239,0.16)" stroke="#E879F9" strokeWidth="2" strokeDasharray="5 3" />
                <GlyphIcon glyph="diamond" cx={32} cy={32} size={10} color="#E879F9" filled />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                3. Switches, Portals & Special Tiles
              </h3>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                <strong>LATCH</strong> plates stay on; <strong>HOLD</strong> plates need weight; <strong>TIMED</strong> plates open gates for N turns. Portals warp across walls, Boosts surge +1 tile, and Phase Tiles shatter behind you.
              </p>
            </div>
          </section>

          {/* 4. Lasers & Echo Phase-Shielding */}
          <section className="panel-3d rounded-2xl p-5 flex gap-4 items-start">
            <div className="shrink-0 w-18 h-18 rounded-xl bg-[#050914] border border-rose-500/30 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-15 h-15">
                <LaserEmitterSprite dir="right" active size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                4. Laser Beams & Echo Shielding
              </h3>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                Crimson laser beams vaporize your robot on contact—but <strong>Holographic Echo Clones block beams</strong>, casting a safe shadow behind them! Switches and EMP Jammers also disable emitters.
              </p>
            </div>
          </section>

          {/* 5. Drones & EMP Jammers */}
          <section className="panel-3d rounded-2xl p-5 flex gap-4 items-start">
            <div className="shrink-0 w-18 h-18 rounded-xl bg-[#050914] border border-blue-500/30 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-15 h-15">
                <SentinelDroneSprite nextDx={1} nextDy={0} size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                5. Patrol Drones & EMP Jammers
              </h3>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                Sentinel Drones step one tile per turn toward their red arrow. Stepping onto a blue <strong>EMP Jammer Pad</strong> freezes all Drones, Lasers, and Boss Attacks for 2 turns!
              </p>
            </div>
          </section>

          {/* 6. 10 Sector Boss Battles */}
          <section className="panel-3d rounded-2xl border border-fuchsia-500/40 p-5 flex gap-4 items-start">
            <div className="shrink-0 w-18 h-18 rounded-xl bg-[#050914] border border-fuchsia-500/40 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-15 h-15">
                <BossCoreSprite defeated={false} firing={false} isFinalBoss hp={5} maxHp={5} size={64} />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-fuchsia-200">
                6. 10 Boss Battles (10, 20 ... 100)
              </h3>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                Every 10th chamber is a Boss Arena! Bosses telegraph red <span className="font-mono text-rose-300">!</span> strike tiles one turn before firing. Overload every <strong>Core Node</strong> to shatter the Boss—culminating in <strong>INFINITY PRIME</strong> on Chamber 100!
              </p>
            </div>
          </section>
        </div>

        {/* Desktop & Mobile Controls */}
        <section className="panel-3d rounded-2xl p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-display text-lg font-bold text-white mb-3">
                Mobile & Touch Controls
              </h3>
              <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
                <dt className="font-mono text-cyan-300">Swipe 3D Board</dt>
                <dd className="text-slate-300">Slide continuously in any direction</dd>
                <dt className="font-mono text-cyan-300">Tap Tile</dt>
                <dd className="text-slate-300">Step to adjacent tile (or tap robot to Wait)</dd>
                <dt className="font-mono text-fuchsia-300">3D Gamepad</dt>
                <dd className="text-slate-300">Hold-to-repeat D-Pad + Echo Shift button</dd>
                <dt className="font-mono text-amber-300">3D / 2D Camera</dt>
                <dd className="text-slate-300">Switch 3D deck & flat view anytime in HUD</dd>
              </dl>
              <p className="mt-4 text-xs text-slate-400 leading-relaxed">
                Tip: Enable <strong className="text-cyan-300">Free Play Unlock</strong> in Settings anytime to jump straight into any of the 100 chambers or 10 Boss Arenas.
              </p>
            </div>

            <div>
              <h3 className="font-display text-lg font-bold text-white mb-3">
                Laptop & Keyboard Shortcuts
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
