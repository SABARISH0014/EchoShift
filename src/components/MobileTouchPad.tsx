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
    'btn-3d-slate min-h-[52px] min-w-[52px] rounded-xl flex items-center justify-center text-slate-100 active:border-cyan-400 active:text-cyan-200 select-none touch-manipulation disabled:opacity-40 cursor-pointer';

  return (
    <div
      className="lg:hidden w-full panel-3d rounded-2xl px-3.5 py-3.5 select-none"
      aria-label="3D Mobile Handheld Gamepad"
    >
      <div className="flex items-center justify-between gap-3.5">
        {/* Left Thumb Zone: Recessed 3D D-Pad Cavity */}
        <div className="p-1.5 rounded-2xl bg-[#050914] border border-slate-800/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.85)] shrink-0">
          <div className="grid grid-cols-3 gap-1.5 w-[166px]">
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
              className="btn-3d-slate min-h-[52px] min-w-[52px] rounded-xl flex flex-col items-center justify-center text-[10px] font-mono text-cyan-200 active:border-fuchsia-400 select-none touch-manipulation disabled:opacity-40 cursor-pointer"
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
        </div>

        {/* Right Thumb Zone: 3D Tactile Echo Shift Trigger + Shoulder Buttons */}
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
              className={`w-full min-h-[62px] rounded-2xl px-3.5 py-2.5 flex flex-col items-center justify-center gap-0.5 font-display font-extrabold select-none touch-manipulation ${
                canEchoShift
                  ? 'btn-3d-fuchsia cursor-pointer'
                  : 'bg-slate-900/90 text-slate-500 border border-slate-800 cursor-not-allowed'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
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
            <div className="rounded-xl border border-slate-800 bg-[#050914] px-3 py-3 text-center">
              <p className="text-xs font-semibold text-cyan-200">Swipe 3D Board</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Or tap adjacent tile</p>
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
              className="btn-3d-slate min-h-[48px] rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-200 select-none touch-manipulation disabled:opacity-40 cursor-pointer whitespace-nowrap"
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
              className="btn-3d-slate min-h-[48px] rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-cyan-200 select-none touch-manipulation cursor-pointer whitespace-nowrap"
              aria-label="Restart chamber"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          <p className="text-center text-[11px] text-slate-400">
            Swipe 3D grid or tap adjacent tile
          </p>
        </div>
      </div>
    </div>
  );
};
