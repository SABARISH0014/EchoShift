import React, { useState } from 'react';
import { ArrowLeft, Award, Check, Lock, RotateCcw, Sparkles, Unlock, Volume2, Waves } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/storage';
import { GameSettings, PlayerProfile } from '../game/types';

interface SettingsScreenProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onResetProgress,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleItems: Array<{
    key: keyof GameSettings;
    title: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'sfxEnabled',
      title: 'Synthesized Sound Effects',
      description: 'Tactile Web Audio feedback for movement, lasers, boss strikes, warps, and echoes.',
      icon: <Volume2 className="w-5 h-5 text-cyan-400" />,
    },
    {
      key: 'ambientEnabled',
      title: 'Ambient Synth Pulse',
      description: 'Subtle atmospheric low-pass synthesizer drone while exploring chambers.',
      icon: <Waves className="w-5 h-5 text-fuchsia-400" />,
    },
    {
      key: 'showGhostPaths',
      title: 'Show Echo Path Traces',
      description: 'Display translucent trajectory lines showing where active Echo Clones travel.',
      icon: <Sparkles className="w-5 h-5 text-blue-400" />,
    },
    {
      key: 'unlockAllLevels',
      title: 'Unlock All 50 Chambers (Free Play)',
      description: 'Open all 5 Sectors and all 5 Boss Battles immediately so you can practice any chamber.',
      icon: <Unlock className="w-5 h-5 text-amber-400" />,
    },
    {
      key: 'reducedMotion',
      title: 'Reduced Motion',
      description: 'Minimize hovering animations, particle bursts, and portal rotation effects.',
      icon: <RotateCcw className="w-5 h-5 text-slate-300" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      <header className="w-full max-w-3xl mx-auto px-6 py-5 border-b border-slate-800/80 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Main Menu</span>
        </button>
        <h1 className="font-display text-lg font-bold text-white">Settings</h1>
        <div className="w-20" />
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-6 py-8 space-y-6">
        <div className="space-y-3">
          {toggleItems.map((item) => {
            const active = settings[item.key];
            return (
              <div
                key={item.key}
                className="rounded-xl border border-slate-800 bg-[#0D1426] p-5 flex items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  <div className="mt-0.5 shrink-0">{item.icon}</div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-white">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-400">{item.description}</p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => onUpdateSettings({ [item.key]: !active })}
                  className={`relative shrink-0 w-12 h-7 rounded-full transition-colors cursor-pointer ${
                    active ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      active ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* Safe Inline Progress Reset */}
        <section className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-rose-200">
              Reset Saved Progress
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Clears unlocked chambers, star ratings, best moves, and earned achievements from this browser.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="shrink-0 min-h-[42px] px-4 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-sm font-medium text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset Progress
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 text-xs font-medium text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-rose-600 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap"
              >
                Confirm Erase
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

interface AchievementsScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({
  profile,
  onBack,
}) => {
  const owned = new Set(profile.achievements);

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      <header className="w-full max-w-4xl mx-auto px-6 py-5 border-b border-slate-800/80 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Main Menu</span>
        </button>
        <h1 className="font-display text-lg font-bold text-white">Achievements</h1>
        <span className="font-mono text-sm tabular-nums text-amber-300 whitespace-nowrap">
          {profile.achievements.length} / {ACHIEVEMENTS.length}
        </span>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h2 className="font-display text-3xl font-bold text-white">
            Chrono Commendations
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Unlock all five achievements by mastering time loops, precision timing, and zero-mistake escapes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = owned.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-5 flex items-start gap-4 ${
                  unlocked
                    ? 'border-amber-400/50 bg-[#121A2E]'
                    : 'border-slate-800/80 bg-[#0B1120] opacity-75'
                }`}
              >
                <div
                  className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center border ${
                    unlocked
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                      : 'border-slate-800 bg-slate-900 text-slate-500'
                  }`}
                >
                  {unlocked ? <Award className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-white">
                      {ach.title}
                    </h3>
                    {unlocked && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 whitespace-nowrap">
                        <Check className="w-3.5 h-3.5" />
                        Unlocked
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-300 leading-snug">
                    {ach.description}
                  </p>
                  <p className="mt-2 font-mono text-xs text-slate-500">
                    Goal: {ach.criteria}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
