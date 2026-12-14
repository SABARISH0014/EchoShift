import React, { useCallback, useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Copy,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { ActionMove } from '../game/types';

interface MobileTouchPadProps {
  disabled: boolean;
  canEchoShift: boolean;
  showEchoShift: boolean;
  recordedSteps: number;
  echoesRemaining: number;
  canUndo: boolean;
  onMove: (move: ActionMove) => void;
  onEchoShift: () => void;
  onUndo: () => void;
  onRestart: () => void;
}

function pulseHaptic(ms = 12): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore vibration permission errors
    }
  }
}

export const MobileTouchPad: React.FC<MobileTouchPadProps> = ({
  disabled,
  canEchoShift,
  showEchoShift,
  recordedSteps,
  echoesRemaining,
  canUndo,
  onMove,
  onEchoShift,
  onUndo,
  onRestart,
}) => {
  const holdDelayRef = useRef<number | null>(null);
  const holdRepeatRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const stopRepeat = useCallback(() => {
    if (holdDelayRef.current !== null) {
      window.clearTimeout(holdDelayRef.current);
      holdDelayRef.current = null;
    }
    if (holdRepeatRef.current !== null) {
      window.clearInterval(holdRepeatRef.current);
      holdRepeatRef.current = null;
    }
  }, []);

  useEffect(() => stopRepeat, [stopRepeat]);

  const startDirectionPress = useCallback(
    (move: ActionMove) => (e: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      e.preventDefault();
      stopRepeat();
      pulseHaptic(10);
      onMoveRef.current(move);

      if (move !== 'wait') {
        holdDelayRef.current = window.setTimeout(() => {
          holdRepeatRef.current = window.setInterval(() => {
            pulseHaptic(8);
            onMoveRef.current(move);
          }, 185);
        }, 280);
      }
    },
    [disabled, stopRepeat]
  );

  const dpadBtnClass =
    'min-h-[52px] min-w-[52px] rounded-xl border border-slate-700/90 bg-slate-900/95 flex items-center justify-center text-slate-100 active:bg-cyan-500/25 active:border-cyan-400 active:scale-95 transition-all select-none touch-manipulation disabled:opacity-40 cursor-pointer';

  return (
    <div
      className="lg:hidden w-full rounded-2xl border border-slate-800/90 bg-[#0B1222]/95 px-4 py-3.5 shadow-[0_12px_36px_rgba(2,6,23,0.75)] select-none"
      aria-label="Mobile Touch Gamepad"
    >
      <div className="flex items-center justify-between gap-4">
        {/* Left Thumb Zone: Tactile Hold-to-Repeat D-Pad */}
        <div className="grid grid-cols-3 gap-1.5 w-[168px] shrink-0">
          <div />
          <button
            type="button"
            disabled={disabled}
            onPointerDown={startDirectionPress('up')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            className={dpadBtnClass}
            aria-label="Move Up"
          >
            <ArrowUp className="w-6 h-6" />
          </button>
          <div />

          <button
            type="button"
            disabled={disabled}
            onPointerDown={startDirectionPress('left')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            className={dpadBtnClass}
            aria-label="Move Left"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          <button
            type="button"
            disabled={disabled}
            onPointerDown={startDirectionPress('wait')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            className="min-h-[52px] min-w-[52px] rounded-xl border border-slate-700/80 bg-slate-950/95 flex flex-col items-center justify-center text-[10px] font-mono text-slate-300 active:border-fuchsia-400 active:bg-fuchsia-500/20 active:scale-95 transition-all select-none touch-manipulation disabled:opacity-40 cursor-pointer"
            aria-label="Wait one turn"
          >
            <Clock className="w-4 h-4 mb-0.5 text-cyan-300" />
            <span>WAIT</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onPointerDown={startDirectionPress('right')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            className={dpadBtnClass}
            aria-label="Move Right"
          >
            <ArrowRight className="w-6 h-6" />
          </button>

          <div />
          <button
            type="button"
            disabled={disabled}
            onPointerDown={startDirectionPress('down')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            className={dpadBtnClass}
            aria-label="Move Down"
          >
            <ArrowDown className="w-6 h-6" />
          </button>
          <div />
        </div>

        {/* Right Thumb Zone: Echo Shift + Undo + Restart */}
        <div className="flex-1 flex flex-col justify-center gap-2.5 min-w-0">
          {showEchoShift ? (
            <button
              type="button"
              disabled={!canEchoShift}
              onPointerDown={(e) => {
                if (!canEchoShift) return;
                e.preventDefault();
                pulseHaptic(24);
                onEchoShift();
              }}
              className={`w-full min-h-[60px] rounded-xl px-3.5 py-2.5 flex flex-col items-center justify-center gap-0.5 font-semibold transition-all select-none touch-manipulation ${
                canEchoShift
                  ? 'bg-fuchsia-500 text-slate-950 shadow-[0_0_24px_rgba(217,70,239,0.45)] active:scale-95 cursor-pointer'
                  : 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-bold whitespace-nowrap">
                <Copy className="w-4 h-4" />
                <span>ECHO SHIFT</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums opacity-85">
                {recordedSteps > 0
                  ? `${recordedSteps} steps · ${echoesRemaining} left`
                  : `${echoesRemaining} shift${echoesRemaining === 1 ? '' : 's'} left`}
              </span>
            </button>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-center">
              <p className="text-xs font-medium text-slate-300">Swipe Grid or Use Pad</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Tap adjacent tiles to step</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!canUndo}
              onPointerDown={(e) => {
                if (!canUndo) return;
                e.preventDefault();
                pulseHaptic(14);
                onUndo();
              }}
              className="min-h-[48px] rounded-xl border border-slate-700/80 bg-slate-900/90 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-200 active:bg-amber-500/20 active:scale-95 transition-all select-none touch-manipulation disabled:opacity-40 cursor-pointer whitespace-nowrap"
              aria-label="Undo last move"
            >
              <Undo2 className="w-4 h-4" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                pulseHaptic(14);
                onRestart();
              }}
              className="min-h-[48px] rounded-xl border border-slate-700/80 bg-slate-900/90 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-cyan-200 active:bg-cyan-500/20 active:scale-95 transition-all select-none touch-manipulation cursor-pointer whitespace-nowrap"
              aria-label="Restart chamber"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          <p className="text-center text-[11px] text-slate-500">
            Swipe board or tap adjacent tile to move
          </p>
        </div>
      </div>
    </div>
  );
};
