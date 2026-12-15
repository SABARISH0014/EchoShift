import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Box,
  Clock,
  Copy,
  Eye,
  HelpCircle,
  Home,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Undo2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../game/audio';
import {
  calculateStars,
  computeGhostTrajectories,
  countLevelEnergyCells,
  createInitialGameState,
  stepTurn,
  triggerEchoShift,
  undoLastAction,
} from '../game/engine';
import { LEVELS, SECTORS } from '../game/levels';
import { ACHIEVEMENTS } from '../game/storage';
import { ActionMove, AchievementId, GameState, LevelDef, PlayerProfile } from '../game/types';
import { CyberStage3D } from './CyberStage3D';
import { MobileTouchPad } from './MobileTouchPad';
import { PuzzleArena } from './PuzzleArena';

interface GameplayViewProps {
  level: LevelDef;
  profile: PlayerProfile;
  onCompleteLevel: (level: LevelDef, state: GameState, stars: number) => AchievementId[];
  onNextLevel: () => void;
  onSelectLevels: () => void;
  onMainMenu: () => void;
  onHowToPlay: () => void;
  onToggleMute: () => void;
  onToggleGhostPaths: () => void;
  onToggleView3D: () => void;
}

const MOVE_SYMBOLS: Record<ActionMove, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  wait: '•',
};

export const GameplayView: React.FC<GameplayViewProps> = ({
  level,
  profile,
  onCompleteLevel,
  onNextLevel,
  onSelectLevels,
  onMainMenu,
  onHowToPlay,
  onToggleMute,
  onToggleGhostPaths,
  onToggleView3D,
}) => {
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState(level));
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  const [newlyUnlockedAchievements, setNewlyUnlockedAchievements] = useState<AchievementId[]>([]);
  const [ghostReplayStep, setGhostReplayStep] = useState<number | null>(null);
  const completionRecordedRef = useRef<boolean>(false);
  const replayTimerRef = useRef<number | null>(null);

  // Reset state whenever level changes
  useEffect(() => {
    setGameState(createInitialGameState(level));
    setHintTier(0);
    setNewlyUnlockedAchievements([]);
    setGhostReplayStep(null);
    completionRecordedRef.current = false;
    if (replayTimerRef.current !== null) {
      window.clearInterval(replayTimerRef.current);
      replayTimerRef.current = null;
    }
  }, [level]);

  // Play Web Audio SFX for newly emitted simulation events
  useEffect(() => {
    if (gameState.lastEvents.length === 0) return;
    const played = new Set<string>();
    for (const ev of gameState.lastEvents) {
      if (!played.has(ev.kind)) {
        played.add(ev.kind);
        audioEngine.playFx(ev.kind);
      }
    }
  }, [gameState.lastEvents]);

  // Record Victory & Achievements once per win
  useEffect(() => {
    if (gameState.status === 'VICTORY' && !completionRecordedRef.current) {
      completionRecordedRef.current = true;
      const stars = calculateStars(gameState.totalMoves, level);
      const unlocked = onCompleteLevel(level, gameState, stars);
      setNewlyUnlockedAchievements(unlocked);
    }
  }, [gameState, level, onCompleteLevel]);

  // Stop Ghost Replay interval cleanly on unmount
  useEffect(() => {
    return () => {
      if (replayTimerRef.current !== null) {
        window.clearInterval(replayTimerRef.current);
      }
    };
  }, []);

  const stopGhostReplay = useCallback(() => {
    if (replayTimerRef.current !== null) {
      window.clearInterval(replayTimerRef.current);
      replayTimerRef.current = null;
    }
    setGhostReplayStep(null);
  }, []);

  const handleMove = useCallback(
    (move: ActionMove) => {
      audioEngine.unlockFromGesture();
      stopGhostReplay();
      setGameState((prev) => stepTurn(prev, level, move));
    },
    [level, stopGhostReplay]
  );

  const handleEchoShift = useCallback(() => {
    audioEngine.unlockFromGesture();
    stopGhostReplay();
    setGameState((prev) => triggerEchoShift(prev, level));
  }, [level, stopGhostReplay]);

  const handleUndo = useCallback(() => {
    audioEngine.unlockFromGesture();
    stopGhostReplay();
    setGameState((prev) => undoLastAction(prev));
  }, [stopGhostReplay]);

  const handleRestart = useCallback(() => {
    audioEngine.unlockFromGesture();
    audioEngine.playUiClick();
    stopGhostReplay();
    completionRecordedRef.current = false;
    setNewlyUnlockedAchievements([]);
    setGameState(createInitialGameState(level));
  }, [level, stopGhostReplay]);

  const handleTogglePause = useCallback(() => {
    audioEngine.playUiClick();
    stopGhostReplay();
    setGameState((prev) => {
      if (prev.status === 'PLAYING') return { ...prev, status: 'PAUSED' };
      if (prev.status === 'PAUSED') return { ...prev, status: 'PLAYING' };
      return prev;
    });
  }, [stopGhostReplay]);

  const handleStartGhostReplay = useCallback(() => {
    audioEngine.playUiClick();
    if (ghostReplayStep !== null) {
      stopGhostReplay();
      return;
    }
    const trajectories = computeGhostTrajectories(gameState, level);
    const maxLen = trajectories.reduce((m, t) => Math.max(m, t.points.length), 0);
    if (maxLen <= 1) {
      onToggleGhostPaths();
      return;
    }

    let step = 0;
    setGhostReplayStep(0);
    replayTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step >= maxLen) {
        stopGhostReplay();
      } else {
        setGhostReplayStep(step);
      }
    }, 340);
  }, [gameState, ghostReplayStep, level, onToggleGhostPaths, stopGhostReplay]);

  const handleRevealHint = useCallback(() => {
    audioEngine.playUiClick();
    setHintTier((prev) => (prev === 0 ? 1 : prev === 1 ? 2 : 0));
  }, []);

  // Desktop Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (key === 'escape') {
        e.preventDefault();
        handleTogglePause();
        return;
      }

      if (key === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleRestart();
        return;
      }

      if (key === 'z' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (gameState.status !== 'PLAYING') return;

      if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        handleMove('up');
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        handleMove('down');
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        handleMove('left');
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        handleMove('right');
      } else if (key === 'e' || key === '.') {
        e.preventDefault();
        handleMove('wait');
      } else if (e.code === 'Space' || key === ' ') {
        e.preventDefault();
        handleEchoShift();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.status, handleEchoShift, handleMove, handleRestart, handleTogglePause, handleUndo]);

  const totalEnergyCells = useMemo(() => countLevelEnergyCells(level), [level]);
  const remainingEnergy = Math.max(0, level.energyLimit - gameState.totalMoves);
  const echoesRemaining = Math.max(0, level.maxEchoes - gameState.echoes.length);
  const canEchoShift =
    gameState.status === 'PLAYING' &&
    level.maxEchoes > 0 &&
    echoesRemaining > 0 &&
    gameState.currentRecording.length > 0;
  const muted = !profile.settings.sfxEnabled && !profile.settings.ambientEnabled;
  const earnedStars = calculateStars(gameState.totalMoves, level);
  const hasNextLevel = level.id < LEVELS.length;
  const energyPct = Math.max(0, Math.min(100, Math.round((remainingEnergy / level.energyLimit) * 100)));
  const sectorMeta = SECTORS.find((s) => s.id === level.sector);
  const stageAccent = (level.boss
    ? level.boss.isFinalBoss
      ? 'fuchsia'
      : 'rose'
    : sectorMeta?.accent ?? 'cyan') as
    | 'cyan'
    | 'fuchsia'
    | 'rose'
    | 'amber'
    | 'emerald'
    | 'blue'
    | 'violet'
    | 'orange'
    | 'sky';

  return (
    <div className="relative min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <CyberStage3D
        accent={stageAccent}
        reducedMotion={profile.settings.reducedMotion}
        intense={Boolean(level.boss)}
      />

      {/* Sleek 3D Gamified Top Cockpit HUD */}
      <header className="relative z-20 w-full border-b border-slate-800/80 bg-[#080E1D]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Chamber identity */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onSelectLevels}
              className="btn-3d-slate min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-200 cursor-pointer shrink-0"
              aria-label="Back to Level Select"
              title="Campaign Map"
            >
              <Home className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono text-cyan-400">
                <span className={level.boss ? 'text-rose-400 font-bold' : 'text-cyan-400 font-semibold'}>
                  {level.boss?.isFinalBoss
                    ? 'FINAL BOSS · 100'
                    : level.boss
                      ? `BOSS · ${String(level.id).padStart(2, '0')}`
                      : `S${String(level.sector).padStart(2, '0')} · #${String(level.id).padStart(2, '0')}`}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400 truncate">{level.mechanicLabel}</span>
              </div>
              <h1 className="font-display text-sm sm:text-lg font-extrabold text-white truncate">
                {level.title}
              </h1>
            </div>
          </div>

          {/* Core Metrics + Energy Core Gauge */}
          <div className="flex items-center gap-3.5 sm:gap-5 font-mono text-xs sm:text-sm tabular-nums">
            <div className="flex flex-col">
              <span className="text-[10px] sm:text-[11px] font-sans text-slate-400">Moves / Par</span>
              <span className="font-bold text-white">
                {gameState.totalMoves} <span className="text-slate-500">/ {level.par3}</span>
              </span>
            </div>

            <div className="flex flex-col min-w-[68px] sm:min-w-[84px]">
              <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-sans">
                <span className="text-slate-400">Energy</span>
                <span
                  className={`font-mono font-bold ${
                    remainingEnergy <= 5 ? 'text-rose-400' : 'text-cyan-300'
                  }`}
                >
                  {remainingEnergy}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    remainingEnergy <= 5
                      ? 'bg-rose-500'
                      : remainingEnergy <= Math.floor(level.energyLimit * 0.35)
                        ? 'bg-amber-400'
                        : 'bg-cyan-400'
                  }`}
                  style={{ width: `${energyPct}%` }}
                />
              </div>
            </div>

            {level.maxEchoes > 0 && (
              <div className="flex flex-col">
                <span className="text-[10px] sm:text-[11px] font-sans text-slate-400">Echoes</span>
                <span className="font-bold text-fuchsia-300">
                  {echoesRemaining} <span className="text-slate-500">/ {level.maxEchoes}</span>
                </span>
              </div>
            )}

            {totalEnergyCells > 0 && (
              <div className="flex flex-col">
                <span className="text-[10px] sm:text-[11px] font-sans text-slate-400">Cells</span>
                <span className="font-bold text-amber-300">
                  {gameState.collectedEnergy.length} <span className="text-slate-500">/ {totalEnergyCells}</span>
                </span>
              </div>
            )}

            {gameState.jammerTurnsLeft > 0 && (
              <div className="flex flex-col">
                <span className="text-[10px] sm:text-[11px] font-sans text-blue-300">EMP</span>
                <span className="font-bold text-blue-300">{gameState.jammerTurnsLeft}T</span>
              </div>
            )}
          </div>

          {/* Utility Controls including 3D / 2D Camera Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleView3D}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                profile.settings.view3D
                  ? 'btn-3d-cyan'
                  : 'btn-3d-slate text-slate-200'
              }`}
              title="Toggle 3D Perspective / 2D Flat View"
              aria-pressed={profile.settings.view3D}
            >
              <Box className="w-4 h-4" />
              <span>{profile.settings.view3D ? '3D' : '2D'}</span>
            </button>

            <button
              type="button"
              onClick={handleUndo}
              disabled={gameState.undoStack.length === 0}
              className="hidden sm:inline-flex btn-3d-slate min-h-[40px] items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-amber-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              title="Time Rewind / Undo (Z)"
            >
              <Undo2 className="w-4 h-4" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="hidden sm:inline-flex btn-3d-slate min-h-[40px] items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
              title="Restart Chamber (R)"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={handleStartGhostReplay}
              className={`btn-3d-slate min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap ${
                ghostReplayStep !== null ? 'border-fuchsia-400 text-fuchsia-200' : 'text-slate-200'
              }`}
              title="Play Ghost Replay of Echo Paths"
            >
              <Eye className="w-4 h-4" />
              <span className="hidden md:inline">
                {ghostReplayStep !== null ? 'Stop' : 'Replay'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleRevealHint}
              className={`btn-3d-slate min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap ${
                hintTier > 0 ? 'border-amber-400 text-amber-200' : 'text-slate-200'
              }`}
              title="Toggle Hint"
            >
              <Lightbulb className="w-4 h-4" />
              <span className="hidden md:inline">Hint</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="btn-3d-slate min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-200 cursor-pointer"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            </button>

            <button
              type="button"
              onClick={handleTogglePause}
              className="btn-3d-slate min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-200 cursor-pointer"
              aria-label="Pause Game"
              title="Pause (Esc)"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace: 3D Holographic Arena + Laptop Console Dock / Mobile 3D Gamepad */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Center: Focal 3D Holographic Arena */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          {/* Concise Chamber Briefing */}
          <div className="flex items-start justify-between gap-4 px-1">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {level.briefing}
            </p>
            <span className="shrink-0 font-mono text-xs tabular-nums text-cyan-300/80">
              Loop {gameState.loopCount} · T{gameState.turn}
            </span>
          </div>

          <PuzzleArena
            level={level}
            gameState={gameState}
            showGhostPaths={profile.settings.showGhostPaths}
            ghostReplayStep={ghostReplayStep}
            reducedMotion={profile.settings.reducedMotion}
            view3D={profile.settings.view3D}
            onMoveInput={handleMove}
          />

          {/* Ergonomic 3D Two-Thumb Mobile Gamepad */}
          <MobileTouchPad
            disabled={gameState.status !== 'PLAYING'}
            canEchoShift={canEchoShift}
            showEchoShift={level.maxEchoes > 0}
            recordedSteps={gameState.currentRecording.length}
            echoesRemaining={echoesRemaining}
            canUndo={gameState.undoStack.length > 0}
            onMove={handleMove}
            onEchoShift={handleEchoShift}
            onUndo={handleUndo}
            onRestart={handleRestart}
          />

          {/* Tiered Non-Spoiler Hint Drawer */}
          {hintTier > 0 && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-950/20 px-4 py-3.5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-amber-200">
                    Hint {hintTier} of 2
                  </p>
                  <p className="mt-0.5 text-slate-200 leading-relaxed">
                    {level.hints[hintTier - 1]}
                  </p>
                </div>
              </div>
              {hintTier === 1 ? (
                <button
                  type="button"
                  onClick={() => setHintTier(2)}
                  className="shrink-0 text-xs font-medium text-amber-300 hover:text-amber-200 underline cursor-pointer whitespace-nowrap"
                >
                  More detail
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setHintTier(0)}
                  className="shrink-0 text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  Hide
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right/Bottom: 3D Console Deck & Laptop Arcade Pad */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          {/* Echo Shift Action Card */}
          <div className="panel-3d rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-white">
                Time-Loop Console
              </h2>
              <span className="font-mono text-xs tabular-nums text-cyan-300/90">
                {level.maxEchoes > 0
                  ? `${echoesRemaining} shift${echoesRemaining === 1 ? '' : 's'} left`
                  : 'Training Chamber'}
              </span>
            </div>

            {level.maxEchoes > 0 ? (
              <button
                type="button"
                onClick={handleEchoShift}
                disabled={!canEchoShift}
                className={`w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl font-display font-extrabold text-sm whitespace-nowrap ${
                  canEchoShift
                    ? 'btn-3d-fuchsia cursor-pointer'
                    : 'bg-slate-900/90 text-slate-500 border border-slate-800 cursor-not-allowed'
                }`}
              >
                <Copy className="w-4 h-4" />
                <span>
                  Echo Shift (Space)
                  {gameState.currentRecording.length > 0 &&
                    ` · ${gameState.currentRecording.length} step${gameState.currentRecording.length === 1 ? '' : 's'}`}
                </span>
              </button>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">
                Echo Shift unlocks in Chamber 04. Focus on movement, switches, and Energy Cells here.
              </p>
            )}

            {/* Current Recording Sequence Strip */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Current Loop Tape</span>
                <span className="font-mono tabular-nums text-cyan-300">
                  {gameState.currentRecording.length} moves
                </span>
              </div>
              <div className="min-h-[36px] rounded-xl bg-[#050914] border border-slate-800/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.7)] px-3 py-1.5 flex items-center flex-wrap gap-1.5 font-mono text-xs text-cyan-300">
                {gameState.currentRecording.length === 0 ? (
                  <span className="text-slate-500 font-sans">Move to record steps...</span>
                ) : (
                  gameState.currentRecording.slice(-18).map((m, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center justify-center w-5 h-5 rounded bg-cyan-500/15 text-cyan-200"
                    >
                      {MOVE_SYMBOLS[m]}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Active Echo Clones List */}
            {gameState.echoes.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Active Echo Clones</span>
                  <button
                    type="button"
                    onClick={onToggleGhostPaths}
                    className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    {profile.settings.showGhostPaths ? 'Hide paths' : 'Show paths'}
                  </button>
                </div>
                <div className="space-y-2">
                  {gameState.echoes.map((echo) => {
                    const progress = Math.min(gameState.turn, echo.moves.length);
                    return (
                      <div
                        key={echo.id}
                        className="rounded-xl bg-[#050914] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-mono font-semibold text-fuchsia-300">
                          Echo E{echo.loopNumber}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          Step {progress}/{echo.moves.length} ·{' '}
                          <span className={echo.finished ? 'text-emerald-400' : 'text-fuchsia-300'}>
                            {echo.finished ? 'Holding' : 'Replaying'}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Laptop 3D Tactile Arcade D-Pad */}
          <div className="hidden lg:block panel-3d rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3.5">
              <span className="text-xs font-semibold text-slate-300">
                Arcade Control Deck
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                WASD · Arrows · E Wait
              </span>
            </div>

            <div className="p-2.5 rounded-2xl bg-[#050914] border border-slate-800/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.85)] max-w-[238px] mx-auto">
              <div className="grid grid-cols-3 gap-2">
                <div />
                <button
                  type="button"
                  onClick={() => handleMove('up')}
                  disabled={gameState.status !== 'PLAYING'}
                  className="btn-3d-slate min-h-[54px] rounded-xl flex items-center justify-center text-slate-100 cursor-pointer disabled:opacity-40"
                  aria-label="Move Up"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
                <div />

                <button
                  type="button"
                  onClick={() => handleMove('left')}
                  disabled={gameState.status !== 'PLAYING'}
                  className="btn-3d-slate min-h-[54px] rounded-xl flex items-center justify-center text-slate-100 cursor-pointer disabled:opacity-40"
                  aria-label="Move Left"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleMove('wait')}
                  disabled={gameState.status !== 'PLAYING'}
                  className="btn-3d-slate min-h-[54px] rounded-xl flex flex-col items-center justify-center text-[11px] font-mono text-cyan-200 cursor-pointer disabled:opacity-40"
                  aria-label="Wait one turn"
                  title="Hold position for 1 turn (E)"
                >
                  <Clock className="w-4 h-4 mb-0.5 text-cyan-300" />
                  <span>WAIT</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMove('right')}
                  disabled={gameState.status !== 'PLAYING'}
                  className="btn-3d-slate min-h-[54px] rounded-xl flex items-center justify-center text-slate-100 cursor-pointer disabled:opacity-40"
                  aria-label="Move Right"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>

                <div />
                <button
                  type="button"
                  onClick={() => handleMove('down')}
                  disabled={gameState.status !== 'PLAYING'}
                  className="btn-3d-slate min-h-[54px] rounded-xl flex items-center justify-center text-slate-100 cursor-pointer disabled:opacity-40"
                  aria-label="Move Down"
                >
                  <ArrowDown className="w-5 h-5" />
                </button>
                <div />
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* PAUSE MODAL */}
      {gameState.status === 'PAUSED' && (
        <div
          className="fixed inset-0 z-50 bg-[#04070E]/82 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
        >
          <div className="panel-3d w-full max-w-sm rounded-2xl p-6 space-y-5">
            <div className="text-center">
              <h2 className="font-display text-2xl font-extrabold text-white">Paused</h2>
              <p className="mt-1 text-sm text-slate-400">
                Chamber {String(level.id).padStart(2, '0')} · {level.title}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="btn-3d-cyan w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl font-display font-bold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Resume Game</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="btn-3d-slate w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Chamber</span>
              </button>
              <button
                type="button"
                onClick={onHowToPlay}
                className="btn-3d-slate w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-200 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>How to Play</span>
              </button>
              <button
                type="button"
                onClick={onSelectLevels}
                className="btn-3d-slate w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-300 cursor-pointer"
              >
                <span>100-Level Campaign</span>
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 text-sm font-medium text-slate-400 hover:text-white cursor-pointer"
              >
                <span>Exit to Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {gameState.status === 'VICTORY' && (
        <div
          className="fixed inset-0 z-50 bg-[#04070E]/82 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Level Completed"
        >
          <div className="panel-3d w-full max-w-md rounded-2xl border border-emerald-400/50 p-7 shadow-[0_14px_0_#062620,0_0_65px_rgba(16,185,129,0.28)] text-center space-y-6">
            <div>
              <p
                className={`text-xs font-mono font-bold tracking-wider ${
                  level.boss?.isFinalBoss ? 'text-fuchsia-300' : 'text-emerald-400'
                }`}
              >
                {level.boss?.isFinalBoss
                  ? 'FINAL BOSS DEFEATED · INFINITY UNBOUND'
                  : level.boss
                    ? 'SECTOR BOSS SHATTERED'
                    : 'CHAMBER COMPLETED'}
              </p>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                {level.title}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {level.boss?.isFinalBoss
                  ? 'All 100 Chambers conquered. You shattered INFINITY PRIME!'
                  : `Chamber ${String(level.id).padStart(2, '0')} stabilized`}
              </p>
            </div>

            {/* Star Rating Reveal */}
            <div className="flex items-center justify-center gap-3 py-2" aria-label={`${earnedStars} out of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`w-11 h-11 transition-transform ${
                    idx <= earnedStars
                      ? 'text-amber-400 fill-amber-400 scale-110 drop-shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            {/* Moves & Par Breakdown */}
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#050914] border border-slate-800 p-4 font-mono tabular-nums">
              <div>
                <p className="text-[11px] font-sans text-slate-400">Moves</p>
                <p className="mt-0.5 text-lg font-bold text-white">{gameState.totalMoves}</p>
              </div>
              <div>
                <p className="text-[11px] font-sans text-slate-400">3-Star Par</p>
                <p className="mt-0.5 text-lg font-bold text-cyan-300">{level.par3}</p>
              </div>
              <div>
                <p className="text-[11px] font-sans text-slate-400">Loops</p>
                <p className="mt-0.5 text-lg font-bold text-fuchsia-300">{gameState.loopCount}</p>
              </div>
            </div>

            {/* Newly Unlocked Achievements */}
            {newlyUnlockedAchievements.length > 0 && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-left space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <Award className="w-4 h-4" />
                  <span>Achievement Unlocked</span>
                </div>
                {newlyUnlockedAchievements.map((achId) => {
                  const def = ACHIEVEMENTS.find((a) => a.id === achId);
                  if (!def) return null;
                  return (
                    <p key={achId} className="text-sm text-amber-100">
                      <span className="font-semibold">{def.title}</span> — {def.description}
                    </p>
                  );
                })}
              </div>
            )}

            {/* Victory Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleRestart}
                className="btn-3d-slate flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay</span>
              </button>

              {hasNextLevel ? (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="btn-3d-emerald flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-display font-extrabold text-sm cursor-pointer whitespace-nowrap"
                >
                  <span>Next Level</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSelectLevels}
                  className="btn-3d-cyan flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-display font-extrabold text-sm cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-4 h-4" />
                  <span>All 100 Cleared</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {gameState.status === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-50 bg-[#04070E]/82 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Timeline Disrupted"
        >
          <div className="panel-3d w-full max-w-sm rounded-2xl border border-rose-500/55 p-6 shadow-[0_12px_0_#2c0a18,0_0_55px_rgba(244,63,94,0.28)] text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h2 className="font-display text-2xl font-extrabold text-white">
                Timeline Disrupted
              </h2>
              <p className="mt-1.5 text-sm text-rose-200/90">
                {gameState.gameOverReason ?? 'Your robot could not complete the sequence.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {gameState.undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="btn-3d-amber w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl font-display font-bold text-sm cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" />
                  <span>Time Rewind (Undo)</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRestart}
                className="btn-3d-rose w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl font-display font-bold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Chamber</span>
              </button>
              <button
                type="button"
                onClick={onSelectLevels}
                className="btn-3d-slate w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-300 cursor-pointer"
              >
                <span>Campaign Map</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
