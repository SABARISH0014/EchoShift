import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeGhostTrajectories,
  isExitUnlocked,
  posKey,
} from '../game/engine';
import { ActionMove, FxEvent, GameState, LevelDef, Pos } from '../game/types';
import {
  BossCoreSprite,
  COLOR_PALETTE,
  ECHO_PALETTES,
  GlyphIcon,
  LaserEmitterSprite,
  RobotSprite,
  SentinelDroneSprite,
} from './Sprites';

interface PuzzleArenaProps {
  level: LevelDef;
  gameState: GameState;
  showGhostPaths: boolean;
  ghostReplayStep: number | null;
  reducedMotion: boolean;
  view3D?: boolean;
  onMoveInput?: (move: ActionMove) => void;
}

const CELL = 64;

interface ActiveBurst {
  id: number;
  x: number;
  y: number;
  color: string;
}

export const PuzzleArena: React.FC<PuzzleArenaProps> = ({
  level,
  gameState,
  showGhostPaths,
  ghostReplayStep,
  reducedMotion,
  view3D = true,
  onMoveInput,
}) => {
  const [bumpAnim, setBumpAnim] = useState(false);
  const [bursts, setBursts] = useState<ActiveBurst[]>([]);
  const [hoverTilt, setHoverTilt] = useState({ rx: 0, ry: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const hadSwipeInGestureRef = useRef(false);

  const svgWidth = level.width * CELL;
  const svgHeight = level.height * CELL;

  const clientToGrid = (clientX: number, clientY: number): Pos | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    // Use inverse screen CTM so tap coordinates stay 100% pixel-accurate even under 3D CSS perspective tilt!
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const local = pt.matrixTransform(ctm.inverse());
      return {
        x: Math.floor(local.x / CELL),
        y: Math.floor(local.y / CELL),
      };
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.floor(((clientX - rect.left) / rect.width) * level.width),
      y: Math.floor(((clientY - rect.top) / rect.height) * level.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!onMoveInput || gameState.status !== 'PLAYING') return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    hadSwipeInGestureRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    // Subtle laptop mouse 3D tilt parallax when hovering
    if (view3D && !reducedMotion && e.pointerType === 'mouse' && svgRef.current && !pointerStartRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setHoverTilt({ rx: -ny * 4.5, ry: nx * 5.5 });
      }
    }

    if (!onMoveInput || gameState.status !== 'PLAYING') return;
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = 24;

    if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
      hadSwipeInGestureRef.current = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        onMoveInput(dx > 0 ? 'right' : 'left');
      } else {
        onMoveInput(dy > 0 ? 'down' : 'up');
      }
      // Reset anchor to support continuous multi-tile swipe chaining
      pointerStartRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!onMoveInput || gameState.status !== 'PLAYING') return;
    const start = pointerStartRef.current;
    const didSwipe = hadSwipeInGestureRef.current;
    pointerStartRef.current = null;
    hadSwipeInGestureRef.current = false;
    if (!start || start.pointerId !== e.pointerId || didSwipe) return;

    // Clean tap: move toward tapped adjacent tile, or wait when tapping the robot
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist < 14) {
      const grid = clientToGrid(e.clientX, e.clientY);
      if (!grid) return;
      const dx = grid.x - gameState.playerPos.x;
      const dy = grid.y - gameState.playerPos.y;
      if (dx === 0 && dy === 0) {
        onMoveInput('wait');
      } else if (Math.abs(dx) + Math.abs(dy) === 1) {
        if (dx === 1) onMoveInput('right');
        else if (dx === -1) onMoveInput('left');
        else if (dy === 1) onMoveInput('down');
        else if (dy === -1) onMoveInput('up');
      }
    }
  };

  const openDoorSet = useMemo(() => new Set(gameState.openDoorKeys), [gameState.openDoorKeys]);
  const openTimedSet = useMemo(
    () => new Set(gameState.openTimedGateKeys),
    [gameState.openTimedGateKeys]
  );
  const activeSwitchSet = useMemo(() => new Set(gameState.activeSwitches), [gameState.activeSwitches]);
  const latchedSwitchSet = useMemo(
    () => new Set(gameState.latchedSwitches),
    [gameState.latchedSwitches]
  );
  const collectedEnergySet = useMemo(
    () => new Set(gameState.collectedEnergy),
    [gameState.collectedEnergy]
  );
  const brokenPhaseSet = useMemo(
    () => new Set(gameState.brokenPhaseTiles),
    [gameState.brokenPhaseTiles]
  );
  const usedJammerSet = useMemo(() => new Set(gameState.usedJammerKeys), [gameState.usedJammerKeys]);
  const triggeredBossNodeSet = useMemo(
    () => new Set(gameState.bossState?.triggeredNodes ?? []),
    [gameState.bossState?.triggeredNodes]
  );
  const exitReady = useMemo(() => isExitUnlocked(gameState, level), [gameState, level]);

  const ghostTrajectories = useMemo(
    () => computeGhostTrajectories(gameState, level),
    [gameState, level]
  );

  // Trigger visual bursts & screen shake from simulation events
  useEffect(() => {
    if (gameState.lastEvents.length === 0) return;

    const newBursts: ActiveBurst[] = [];
    let shouldBump = false;

    gameState.lastEvents.forEach((ev: FxEvent) => {
      if (ev.kind === 'blocked' || ev.kind === 'boss_hit' || ev.kind === 'boss_defeat') {
        shouldBump = true;
      }
      if (
        ev.pos &&
        (ev.kind === 'portal' ||
          ev.kind === 'energy' ||
          ev.kind === 'echo_shift' ||
          ev.kind === 'plate' ||
          ev.kind === 'phase_break' ||
          ev.kind === 'jammer' ||
          ev.kind === 'boss_hit' ||
          ev.kind === 'boss_defeat' ||
          ev.kind === 'victory')
      ) {
        const color =
          ev.kind === 'echo_shift'
            ? '#E879F9'
            : ev.kind === 'energy'
              ? '#FBBF24'
              : ev.kind === 'victory' || ev.kind === 'boss_defeat'
                ? '#10B981'
                : ev.kind === 'jammer'
                  ? '#60A5FA'
                  : ev.kind === 'boss_hit'
                    ? '#F43F5E'
                    : ev.kind === 'phase_break'
                      ? '#94A3B8'
                      : '#22D3EE';
        newBursts.push({
          id: ev.id,
          x: ev.pos.x * CELL + CELL / 2,
          y: ev.pos.y * CELL + CELL / 2,
          color,
        });
      }
    });

    if (shouldBump) {
      setBumpAnim(true);
      const t = window.setTimeout(() => setBumpAnim(false), 180);
      if (newBursts.length === 0) return () => window.clearTimeout(t);
    }

    if (newBursts.length > 0 && !reducedMotion) {
      setBursts((prev) => [...prev.slice(-10), ...newBursts]);
      const ids = new Set(newBursts.map((b) => b.id));
      const t = window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => !ids.has(b.id)));
      }, 600);
      return () => window.clearTimeout(t);
    }
  }, [gameState.lastEvents, reducedMotion]);

  const transitionStyle = reducedMotion
    ? 'none'
    : 'transform 145ms cubic-bezier(0.16, 1, 0.3, 1)';

  const isOccupied = (x: number, y: number): boolean => {
    if (gameState.playerPos.x === x && gameState.playerPos.y === y) return true;
    return gameState.echoes.some((e) => e.pos.x === x && e.pos.y === y);
  };

  const boss = level.boss;
  const bossState = gameState.bossState;

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center gap-3 select-none ${
        bumpAnim ? 'animate-bump' : ''
      }`}
    >
      {/* Boss Integrity Bar (shown on Boss Chambers 10, 20, 30, 40, 50) */}
      {boss && bossState && (
        <div
          className={`w-full rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
            bossState.defeated
              ? 'border-emerald-500/40 bg-emerald-950/20'
              : boss.isFinalBoss
                ? 'border-fuchsia-500/50 bg-[#160B24]'
                : 'border-rose-500/45 bg-[#190B17]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`font-display text-sm sm:text-base font-extrabold tracking-tight ${
                bossState.defeated
                  ? 'text-emerald-300'
                  : boss.isFinalBoss
                    ? 'text-fuchsia-300'
                    : 'text-rose-300'
              }`}
            >
              {boss.name}
            </span>
            <span className="text-xs text-slate-400 truncate">
              {boss.subtitle}
            </span>
          </div>

          {/* Segmented Core HP Bar */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-label={`Boss HP ${bossState.hp} of ${bossState.maxHp}`}>
              {Array.from({ length: bossState.maxHp }).map((_, idx) => {
                const intact = idx < bossState.hp;
                return (
                  <span
                    key={idx}
                    className={`h-2.5 w-8 sm:w-10 rounded-sm transition-colors ${
                      intact
                        ? boss.isFinalBoss
                          ? 'bg-fuchsia-500 shadow-[0_0_10px_rgba(217,70,239,0.7)]'
                          : 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.7)]'
                        : 'bg-slate-800 border border-slate-700'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
              {bossState.defeated
                ? 'CORE SHATTERED'
                : `${bossState.phase === 'FIRING' ? 'FIRING' : 'NEXT'}: ${bossState.currentAttackLabel}`}
            </span>
          </div>
        </div>
      )}

      {/* Luminous 3D Holographic Deck Stage */}
      <div className="stage-3d-perspective relative w-full flex flex-col items-center justify-center py-1 sm:py-2">
        {/* Ambient Holographic Deck Floor Reflection Glow */}
        {view3D && (
          <div
            className="pointer-events-none absolute -bottom-2 w-[88%] h-10 rounded-full blur-2xl opacity-55"
            style={{
              background:
                boss && !bossState?.defeated
                  ? boss.isFinalBoss
                    ? 'radial-gradient(ellipse at center, rgba(217,70,239,0.7), transparent 72%)'
                    : 'radial-gradient(ellipse at center, rgba(244,63,94,0.65), transparent 72%)'
                  : 'radial-gradient(ellipse at center, rgba(6,182,212,0.55), transparent 72%)',
            }}
          />
        )}

        <div
          className={`relative w-full max-w-full flex flex-col items-center justify-center rounded-2xl border bg-gradient-to-b from-[#0E182E] via-[#0A1121] to-[#070C18] p-2 sm:p-3 transition-transform duration-200 ease-out ${
            boss && !bossState?.defeated
              ? boss.isFinalBoss
                ? 'border-fuchsia-400/60 shadow-[0_14px_0_#2b0d42,0_28px_70px_rgba(217,70,239,0.32)]'
                : 'border-rose-400/55 shadow-[0_14px_0_#3a0e21,0_28px_70px_rgba(244,63,94,0.28)]'
              : view3D
                ? 'border-cyan-400/45 shadow-[0_13px_0_#0b162d,0_28px_75px_rgba(2,6,23,0.92),inset_0_1px_0_rgba(103,232,249,0.35)]'
                : 'border-slate-700/60 shadow-[0_24px_80px_rgba(2,6,23,0.85)]'
          }`}
          style={{
            aspectRatio: `${svgWidth} / ${svgHeight}`,
            maxHeight: view3D ? 'min(58vh, 540px)' : 'min(62vh, 560px)',
            transform: view3D
              ? `rotateX(${16 + hoverTilt.rx}deg) rotateY(${hoverTilt.ry}deg)`
              : 'none',
            transformStyle: 'preserve-3d',
          }}
          onPointerLeave={() => setHoverTilt({ rx: 0, ry: 0 })}
        >
          {/* Specular Top Rim Light Strip */}
          {view3D && (
            <div
              className="pointer-events-none absolute top-0 inset-x-8 h-[1.5px] opacity-80"
              style={{
                background:
                  boss && !bossState?.defeated
                    ? 'linear-gradient(90deg, transparent, #FB7185, #F0ABFC, transparent)'
                    : 'linear-gradient(90deg, transparent, #67E8F9, #E879F9, transparent)',
              }}
            />
          )}

          <svg
            ref={svgRef}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              pointerStartRef.current = null;
              hadSwipeInGestureRef.current = false;
            }}
            className="w-full h-full block overflow-visible touch-none cursor-pointer"
            role="img"
            aria-label={`Chamber ${level.id}: ${level.title} puzzle grid`}
          >
          <defs>
            <pattern id="floor-subgrid" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
              <rect width={CELL} height={CELL} fill="#0B1221" />
              <path
                d={`M ${CELL} 0 L 0 0 0 ${CELL}`}
                fill="none"
                stroke="#16223A"
                strokeWidth="1"
              />
              <circle cx="0" cy="0" r="1.5" fill="#233659" />
            </pattern>
            <radialGradient id="exit-glow-on" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.6" />
              <stop offset="65%" stopColor="#10B981" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="spawn-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
            </radialGradient>
            <filter id="neon-soft" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x={0} y={0} width={svgWidth} height={svgHeight} rx={10} fill="url(#floor-subgrid)" />

          {/* Patrol drone track guidelines */}
          {level.drones.map((drone) => {
            const uniquePts: Pos[] = [];
            const seen = new Set<string>();
            for (const p of drone.path) {
              const k = posKey(p);
              if (!seen.has(k)) {
                seen.add(k);
                uniquePts.push(p);
              }
            }
            const dStr = uniquePts
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * CELL + CELL / 2} ${p.y * CELL + CELL / 2}`)
              .join(' ');
            return (
              <g key={`track-${drone.id}`} opacity={0.45}>
                <path
                  d={dStr}
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth={2.5}
                  strokeDasharray="5 6"
                  strokeLinecap="round"
                />
                {uniquePts.map((p) => (
                  <circle
                    key={`node-${drone.id}-${p.x}-${p.y}`}
                    cx={p.x * CELL + CELL / 2}
                    cy={p.y * CELL + CELL / 2}
                    r={3.2}
                    fill="#F43F5E"
                    opacity={0.7}
                  />
                ))}
              </g>
            );
          })}

          {/* Static & Dynamic Tile Layer */}
          {level.tiles.map((row, y) =>
            row.map((tile, x) => {
              const px = x * CELL;
              const py = y * CELL;
              const cx = px + CELL / 2;
              const cy = py + CELL / 2;
              const key = `${x},${y}`;

              if (tile.kind === 'wall') {
                if (view3D) {
                  return (
                    <g key={key}>
                      {/* Ground cast ambient shadow */}
                      <rect
                        x={px + 3}
                        y={py + 9}
                        width={CELL - 4}
                        height={CELL - 4}
                        rx={7}
                        fill="rgba(2, 6, 23, 0.72)"
                      />
                      {/* Extruded 3D South Wall Front Face */}
                      <rect
                        x={px + 2}
                        y={py + 4}
                        width={CELL - 4}
                        height={CELL - 4}
                        rx={7}
                        fill="#0C1426"
                        stroke="#1E2F50"
                        strokeWidth={1.2}
                      />
                      {/* Elevated 3D Top Block Cap */}
                      <rect
                        x={px + 2}
                        y={py - 4}
                        width={CELL - 4}
                        height={CELL - 6}
                        rx={7}
                        fill="#1A2946"
                        stroke="#334E7B"
                        strokeWidth={1.5}
                      />
                      {/* Top Bevel Specular Highlight */}
                      <line
                        x1={px + 8}
                        y1={py - 2.5}
                        x2={px + CELL - 8}
                        y2={py - 2.5}
                        stroke="#67E8F9"
                        strokeOpacity={0.28}
                        strokeWidth={1.4}
                        strokeLinecap="round"
                      />
                      {/* Inner Recessed Tech Core */}
                      <rect
                        x={px + 10}
                        y={py + 4}
                        width={CELL - 20}
                        height={CELL - 22}
                        rx={4}
                        fill="#101B31"
                        stroke="#263B63"
                        strokeWidth={1}
                      />
                    </g>
                  );
                }
                return (
                  <g key={key}>
                    <rect
                      x={px + 2}
                      y={py + 2}
                      width={CELL - 4}
                      height={CELL - 4}
                      rx={7}
                      fill="#152036"
                      stroke="#253658"
                      strokeWidth={1.5}
                    />
                    <rect
                      x={px + 9}
                      y={py + 9}
                      width={CELL - 18}
                      height={CELL - 18}
                      rx={4}
                      fill="#10192B"
                      stroke="#1F2F4F"
                      strokeWidth={1}
                    />
                  </g>
                );
              }

              if (tile.kind === 'spawn') {
                return (
                  <g key={key}>
                    <circle cx={cx} cy={cy} r={26} fill="url(#spawn-glow)" />
                    <polygon
                      points={`${cx},${cy - 21} ${cx + 19},${cy - 10} ${cx + 19},${cy + 10} ${cx},${cy + 21} ${cx - 19},${cy + 10} ${cx - 19},${cy - 10}`}
                      fill="rgba(6, 182, 212, 0.08)"
                      stroke="#22D3EE"
                      strokeWidth={1.5}
                      strokeOpacity={0.7}
                    />
                    <text
                      x={cx}
                      y={py + CELL - 6}
                      textAnchor="middle"
                      fill="#67E8F9"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      opacity={0.75}
                    >
                      SPAWN
                    </text>
                  </g>
                );
              }

              if (tile.kind === 'exit') {
                return (
                  <g key={key}>
                    {exitReady && <circle cx={cx} cy={cy} r={30} fill="url(#exit-glow-on)" />}
                    <g className={exitReady ? 'animate-portal-spin' : ''}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={21}
                        fill="none"
                        stroke={exitReady ? '#10B981' : '#475569'}
                        strokeWidth={2.4}
                        strokeDasharray={exitReady ? '10 5' : '4 5'}
                      />
                    </g>
                    <g className={exitReady ? 'animate-portal-spin-reverse' : ''}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={13}
                        fill={exitReady ? 'rgba(16, 185, 129, 0.22)' : 'rgba(51, 65, 85, 0.25)'}
                        stroke={exitReady ? '#6EE7B7' : '#64748B'}
                        strokeWidth={1.6}
                      />
                    </g>
                    <text
                      x={cx}
                      y={cy + 3.5}
                      textAnchor="middle"
                      fill={exitReady ? '#ECFDF5' : '#94A3B8'}
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      {exitReady ? 'EXIT' : 'LOCK'}
                    </text>
                  </g>
                );
              }

              if (tile.kind === 'plate') {
                const pal = COLOR_PALETTE[tile.color ?? 'cyan'];
                const pressed =
                  isOccupied(x, y) ||
                  (tile.switchId ? latchedSwitchSet.has(tile.switchId) : false) ||
                  (tile.plateMode === 'timed' &&
                    tile.switchId &&
                    (gameState.timedGateCounters[tile.switchId] ?? 0) > 0);
                const timedCount =
                  tile.plateMode === 'timed' && tile.switchId
                    ? gameState.timedGateCounters[tile.switchId] ?? 0
                    : 0;

                return (
                  <g key={key}>
                    <rect
                      x={px + 8}
                      y={py + 8}
                      width={CELL - 16}
                      height={CELL - 16}
                      rx={10}
                      fill={pressed ? pal.soft : 'rgba(15, 23, 42, 0.8)'}
                      stroke={pal.stroke}
                      strokeWidth={pressed ? 2.4 : 1.6}
                      strokeDasharray={tile.plateMode === 'momentary' ? '5 3' : undefined}
                      filter={pressed ? 'url(#neon-soft)' : undefined}
                    />
                    <GlyphIcon
                      glyph={tile.glyph}
                      cx={cx}
                      cy={cy}
                      size={8.5}
                      color={pal.stroke}
                      filled={Boolean(pressed)}
                    />
                    <text
                      x={cx}
                      y={py + CELL - 10}
                      textAnchor="middle"
                      fill={pal.text}
                      fontSize="7.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                      opacity={0.9}
                    >
                      {tile.plateMode === 'timed'
                        ? timedCount > 0
                          ? `${timedCount}T`
                          : `${tile.duration ?? 6}T`
                        : tile.plateMode === 'latch'
                          ? 'LATCH'
                          : 'HOLD'}
                    </text>
                  </g>
                );
              }

              if (tile.kind === 'door') {
                const isOpen = openDoorSet.has(key);
                const pal = COLOR_PALETTE[tile.color ?? 'cyan'];
                const reqs = tile.requiredSwitches ?? [];
                return (
                  <g key={key}>
                    <rect
                      x={px + 4}
                      y={py + 4}
                      width={CELL - 8}
                      height={CELL - 8}
                      rx={7}
                      fill={isOpen ? 'rgba(15, 23, 42, 0.35)' : pal.soft}
                      stroke={pal.stroke}
                      strokeWidth={isOpen ? 1.2 : 2.2}
                      strokeOpacity={isOpen ? 0.38 : 0.95}
                    />
                    {!isOpen && (
                      <g filter="url(#neon-soft)">
                        <line
                          x1={px + 10}
                          y1={cy - 10}
                          x2={px + CELL - 10}
                          y2={cy - 10}
                          stroke={pal.stroke}
                          strokeWidth={2.5}
                          strokeLinecap="round"
                        />
                        <line
                          x1={px + 10}
                          y1={cy}
                          x2={px + CELL - 10}
                          y2={cy}
                          stroke={pal.fill}
                          strokeWidth={3.5}
                          strokeLinecap="round"
                        />
                        <line
                          x1={px + 10}
                          y1={cy + 10}
                          x2={px + CELL - 10}
                          y2={cy + 10}
                          stroke={pal.stroke}
                          strokeWidth={2.5}
                          strokeLinecap="round"
                        />
                        <rect
                          x={cx - 14}
                          y={cy - 11}
                          width={28}
                          height={22}
                          rx={5}
                          fill="#090F1D"
                          stroke={pal.stroke}
                          strokeWidth={1.4}
                        />
                        {reqs.length <= 1 ? (
                          <GlyphIcon
                            glyph={tile.glyph}
                            cx={cx}
                            cy={cy}
                            size={6}
                            color={pal.stroke}
                            filled={false}
                          />
                        ) : (
                          <g>
                            {reqs.map((swId, idx) => {
                              const lit = activeSwitchSet.has(swId);
                              const spacing = reqs.length === 3 ? 7.5 : 10;
                              const offsetX = (idx - (reqs.length - 1) / 2) * spacing;
                              return (
                                <circle
                                  key={swId}
                                  cx={cx + offsetX}
                                  cy={cy}
                                  r={reqs.length === 3 ? 3.1 : 3.8}
                                  fill={lit ? '#34D399' : '#1E293B'}
                                  stroke={lit ? '#6EE7B7' : pal.stroke}
                                  strokeWidth={1.3}
                                />
                              );
                            })}
                          </g>
                        )}
                      </g>
                    )}
                    {isOpen && (
                      <text
                        x={cx}
                        y={cy + 3}
                        textAnchor="middle"
                        fill={pal.text}
                        fontSize="8"
                        fontFamily="JetBrains Mono, monospace"
                        opacity={0.5}
                      >
                        OPEN
                      </text>
                    )}
                  </g>
                );
              }

              if (tile.kind === 'timed_gate') {
                const isOpen = openTimedSet.has(key);
                const remaining = tile.switchId
                  ? gameState.timedGateCounters[tile.switchId] ?? 0
                  : 0;
                const pal = COLOR_PALETTE[tile.color ?? 'amber'];
                return (
                  <g key={key}>
                    <rect
                      x={px + 4}
                      y={py + 4}
                      width={CELL - 8}
                      height={CELL - 8}
                      rx={7}
                      fill={isOpen ? 'rgba(245, 158, 11, 0.08)' : pal.soft}
                      stroke={pal.stroke}
                      strokeWidth={isOpen ? 1.5 : 2.2}
                      strokeDasharray={isOpen ? '6 4' : undefined}
                    />
                    {!isOpen ? (
                      <g>
                        <line
                          x1={px + 10}
                          y1={py + 12}
                          x2={px + CELL - 10}
                          y2={py + CELL - 12}
                          stroke={pal.stroke}
                          strokeWidth={2.2}
                          opacity={0.75}
                        />
                        <line
                          x1={px + CELL - 10}
                          y1={py + 12}
                          x2={px + 10}
                          y2={py + CELL - 12}
                          stroke={pal.stroke}
                          strokeWidth={2.2}
                          opacity={0.75}
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={11}
                          fill="#090F1D"
                          stroke={pal.stroke}
                          strokeWidth={1.5}
                        />
                        <GlyphIcon glyph={tile.glyph ?? 'star'} cx={cx} cy={cy} size={5.5} color={pal.stroke} />
                      </g>
                    ) : (
                      <g>
                        <rect
                          x={cx - 12}
                          y={cy - 10}
                          width={24}
                          height={20}
                          rx={5}
                          fill="rgba(15, 23, 42, 0.85)"
                          stroke={pal.stroke}
                          strokeWidth={1.2}
                        />
                        <text
                          x={cx}
                          y={cy + 4}
                          textAnchor="middle"
                          fill="#FDE68A"
                          fontSize="11"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="700"
                        >
                          {remaining}
                        </text>
                      </g>
                    )}
                  </g>
                );
              }

              if (tile.kind === 'portal') {
                const pal = COLOR_PALETTE[tile.color ?? 'cyan'];
                return (
                  <g key={key}>
                    <circle cx={cx} cy={cy} r={22} fill={pal.soft} />
                    <g className="animate-portal-spin">
                      <circle
                        cx={cx}
                        cy={cy}
                        r={19}
                        fill="none"
                        stroke={pal.stroke}
                        strokeWidth={2.2}
                        strokeDasharray="9 5"
                      />
                    </g>
                    <g className="animate-portal-spin-reverse">
                      <circle
                        cx={cx}
                        cy={cy}
                        r={12}
                        fill="none"
                        stroke={pal.text}
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                      />
                    </g>
                    <GlyphIcon glyph={tile.glyph ?? 'circle'} cx={cx} cy={cy} size={5} color={pal.text} filled />
                  </g>
                );
              }

              if (tile.kind === 'energy') {
                const collected = tile.id ? collectedEnergySet.has(tile.id) : false;
                if (collected) {
                  return (
                    <circle
                      key={key}
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth={1.2}
                      strokeOpacity={0.35}
                    />
                  );
                }
                return (
                  <g key={key} className="animate-robot-hover" filter="url(#neon-soft)">
                    <circle cx={cx} cy={cy} r={16} fill="rgba(245, 158, 11, 0.16)" />
                    <polygon
                      points={`${cx},${cy - 13} ${cx + 10},${cy} ${cx},${cy + 13} ${cx - 10},${cy}`}
                      fill="#F59E0B"
                      stroke="#FEF3C7"
                      strokeWidth={1.6}
                    />
                    <polygon
                      points={`${cx},${cy - 6} ${cx + 4.5},${cy} ${cx},${cy + 6} ${cx - 4.5},${cy}`}
                      fill="#FFFBEB"
                    />
                  </g>
                );
              }

              if (tile.kind === 'boost') {
                const rot =
                  tile.boostDir === 'right'
                    ? 0
                    : tile.boostDir === 'down'
                      ? 90
                      : tile.boostDir === 'left'
                        ? 180
                        : 270;
                return (
                  <g key={key}>
                    <rect
                      x={px + 6}
                      y={py + 6}
                      width={CELL - 12}
                      height={CELL - 12}
                      rx={8}
                      fill="rgba(6, 182, 212, 0.12)"
                      stroke="#22D3EE"
                      strokeWidth={1.4}
                      strokeOpacity={0.7}
                    />
                    <g transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
                      <polyline
                        points="-9,-9 0,0 -9,9"
                        fill="none"
                        stroke="#67E8F9"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points="1,-9 10,0 1,9"
                        fill="none"
                        stroke="#22D3EE"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                );
              }

              if (tile.kind === 'phase') {
                const broken = brokenPhaseSet.has(key);
                return (
                  <g key={key}>
                    {broken ? (
                      <g>
                        <rect
                          x={px + 4}
                          y={py + 4}
                          width={CELL - 8}
                          height={CELL - 8}
                          rx={6}
                          fill="#050810"
                          stroke="#334155"
                          strokeWidth={1.2}
                          strokeDasharray="4 4"
                        />
                        <line
                          x1={px + 14}
                          y1={py + 14}
                          x2={px + CELL - 14}
                          y2={py + CELL - 14}
                          stroke="#475569"
                          strokeWidth={1.5}
                        />
                        <line
                          x1={px + CELL - 14}
                          y1={py + 14}
                          x2={px + 14}
                          y2={py + CELL - 14}
                          stroke="#475569"
                          strokeWidth={1.5}
                        />
                      </g>
                    ) : (
                      <g>
                        <rect
                          x={px + 6}
                          y={py + 6}
                          width={CELL - 12}
                          height={CELL - 12}
                          rx={7}
                          fill="rgba(148, 163, 184, 0.14)"
                          stroke="#94A3B8"
                          strokeWidth={1.6}
                          strokeDasharray="6 3"
                        />
                        <path
                          d={`M ${px + 14} ${py + 16} L ${cx} ${cy} L ${px + CELL - 14} ${py + 22} M ${cx} ${cy} L ${px + 20} ${py + CELL - 14}`}
                          fill="none"
                          stroke="#CBD5E1"
                          strokeWidth={1.2}
                          opacity={0.7}
                        />
                      </g>
                    )}
                  </g>
                );
              }

              if (tile.kind === 'jammer') {
                const used = usedJammerSet.has(key);
                return (
                  <g key={key}>
                    <rect
                      x={px + 7}
                      y={py + 7}
                      width={CELL - 14}
                      height={CELL - 14}
                      rx={10}
                      fill={used ? 'rgba(30, 41, 59, 0.35)' : 'rgba(59, 130, 246, 0.2)'}
                      stroke={used ? '#475569' : '#60A5FA'}
                      strokeWidth={used ? 1.3 : 2.1}
                      filter={used ? undefined : 'url(#neon-soft)'}
                    />
                    <circle
                      cx={cx}
                      cy={cy - 3}
                      r={9}
                      fill="none"
                      stroke={used ? '#64748B' : '#93C5FD'}
                      strokeWidth={1.6}
                      strokeDasharray="3 2"
                    />
                    <text
                      x={cx}
                      y={py + CELL - 11}
                      textAnchor="middle"
                      fill={used ? '#64748B' : '#BFDBFE'}
                      fontSize="8"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      {used ? 'USED' : 'EMP'}
                    </text>
                  </g>
                );
              }

              if (tile.kind === 'laser_emitter' && tile.laserDir) {
                const beam = gameState.laserBeams.find(
                  (b) => b.emitterPos.x === x && b.emitterPos.y === y
                );
                return (
                  <g key={key} transform={`translate(${px}, ${py})`}>
                    <LaserEmitterSprite
                      dir={tile.laserDir}
                      active={Boolean(beam?.active)}
                      switchColor={tile.color}
                      size={CELL}
                    />
                  </g>
                );
              }

              if (tile.kind === 'boss_node') {
                const triggered = tile.id ? triggeredBossNodeSet.has(tile.id) : false;
                const pal = COLOR_PALETTE[tile.color ?? 'cyan'];
                return (
                  <g key={key}>
                    {/* Conduit tether line toward Boss Core when triggered */}
                    {triggered && boss && (
                      <line
                        x1={cx}
                        y1={cy}
                        x2={boss.pos.x * CELL + CELL / 2}
                        y2={boss.pos.y * CELL + CELL / 2}
                        stroke="#10B981"
                        strokeWidth={2}
                        strokeDasharray="6 4"
                        opacity={0.55}
                      />
                    )}
                    <rect
                      x={px + 6}
                      y={py + 6}
                      width={CELL - 12}
                      height={CELL - 12}
                      rx={12}
                      fill={triggered ? 'rgba(16, 185, 129, 0.22)' : pal.soft}
                      stroke={triggered ? '#34D399' : pal.stroke}
                      strokeWidth={2.2}
                      filter="url(#neon-soft)"
                    />
                    <g className={triggered ? '' : 'animate-portal-spin'}>
                      <circle
                        cx={cx}
                        cy={cy - 2}
                        r={12}
                        fill="none"
                        stroke={triggered ? '#6EE7B7' : pal.stroke}
                        strokeWidth={1.7}
                        strokeDasharray="5 4"
                      />
                    </g>
                    <GlyphIcon
                      glyph={tile.glyph ?? 'diamond'}
                      cx={cx}
                      cy={cy - 2}
                      size={6}
                      color={triggered ? '#34D399' : pal.text}
                      filled={triggered}
                    />
                    <text
                      x={cx}
                      y={py + CELL - 9}
                      textAnchor="middle"
                      fill={triggered ? '#6EE7B7' : pal.text}
                      fontSize="7.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      {triggered ? 'HIT' : 'CORE'}
                    </text>
                  </g>
                );
              }

              if (tile.kind === 'boss_core' && boss && bossState) {
                return (
                  <g key={key} transform={`translate(${px}, ${py})`}>
                    <BossCoreSprite
                      defeated={bossState.defeated}
                      firing={bossState.phase === 'FIRING'}
                      isFinalBoss={boss.isFinalBoss}
                      hp={bossState.hp}
                      maxHp={bossState.maxHp}
                      size={CELL}
                    />
                  </g>
                );
              }

              return null;
            })
          )}

          {/* Boss Telegraph Warning Zones (next-turn strike indicators!) */}
          {bossState &&
            !bossState.defeated &&
            bossState.telegraphTiles.map((pt, idx) => {
              const t = level.tiles[pt.y]?.[pt.x];
              if (!t || t.kind === 'wall' || t.kind === 'boss_core') return null;
              const px = pt.x * CELL;
              const py = pt.y * CELL;
              return (
                <g key={`tel-${idx}-${pt.x}-${pt.y}`} pointerEvents="none">
                  <rect
                    x={px + 4}
                    y={py + 4}
                    width={CELL - 8}
                    height={CELL - 8}
                    rx={6}
                    fill="rgba(244, 63, 94, 0.14)"
                    stroke="#FB7185"
                    strokeWidth={1.8}
                    strokeDasharray="6 4"
                  />
                  <text
                    x={px + CELL - 12}
                    y={py + 16}
                    textAnchor="middle"
                    fill="#FDA4AF"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="800"
                  >
                    !
                  </text>
                </g>
              );
            })}

          {/* Boss Active Firing Plasma Strikes */}
          {bossState &&
            !bossState.defeated &&
            bossState.firingTiles.map((pt, idx) => {
              const t = level.tiles[pt.y]?.[pt.x];
              if (!t || t.kind === 'wall' || t.kind === 'boss_core') return null;
              const px = pt.x * CELL;
              const py = pt.y * CELL;
              return (
                <g key={`fire-${idx}-${pt.x}-${pt.y}`} pointerEvents="none" filter="url(#neon-soft)">
                  <rect
                    x={px + 3}
                    y={py + 3}
                    width={CELL - 6}
                    height={CELL - 6}
                    rx={6}
                    fill="rgba(244, 63, 94, 0.48)"
                    stroke="#FFE4E6"
                    strokeWidth={2}
                  />
                  <line
                    x1={px + 12}
                    y1={py + 12}
                    x2={px + CELL - 12}
                    y2={py + CELL - 12}
                    stroke="#FFE4E6"
                    strokeWidth={2.5}
                    opacity={0.75}
                  />
                  <line
                    x1={px + CELL - 12}
                    y1={py + 12}
                    x2={px + 12}
                    y2={py + CELL - 12}
                    stroke="#FFE4E6"
                    strokeWidth={2.5}
                    opacity={0.75}
                  />
                </g>
              );
            })}

          {/* Live Laser Beams Layer */}
          {gameState.laserBeams.map((beam, idx) => {
            if (!beam.active) return null;
            const startX = beam.emitterPos.x * CELL + CELL / 2;
            const startY = beam.emitterPos.y * CELL + CELL / 2;
            const lastCell =
              beam.cells.length > 0 ? beam.cells[beam.cells.length - 1] : beam.emitterPos;
            const dx =
              beam.dir === 'right' ? 1 : beam.dir === 'left' ? -1 : 0;
            const dy =
              beam.dir === 'down' ? 1 : beam.dir === 'up' ? -1 : 0;
            const endX =
              lastCell.x * CELL + CELL / 2 + dx * (beam.blockedByEcho ? CELL * 0.65 : CELL * 0.45);
            const endY =
              lastCell.y * CELL + CELL / 2 + dy * (beam.blockedByEcho ? CELL * 0.65 : CELL * 0.45);

            return (
              <g key={`beam-${idx}`} pointerEvents="none" filter="url(#neon-soft)">
                <line
                  x1={startX + dx * 22}
                  y1={startY + dy * 22}
                  x2={endX}
                  y2={endY}
                  stroke="#F43F5E"
                  strokeWidth={9}
                  strokeOpacity={0.35}
                  strokeLinecap="round"
                />
                <line
                  x1={startX + dx * 22}
                  y1={startY + dy * 22}
                  x2={endX}
                  y2={endY}
                  stroke="#FB7185"
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <line
                  x1={startX + dx * 22}
                  y1={startY + dy * 22}
                  x2={endX}
                  y2={endY}
                  stroke="#FFF1F2"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
                {beam.blockedByEcho && (
                  <circle cx={endX} cy={endY} r={8} fill="#E879F9" opacity={0.85} />
                )}
              </g>
            );
          })}

          {/* Ghost Replay Trajectory Lines */}
          {(showGhostPaths || ghostReplayStep !== null) &&
            ghostTrajectories.map((traj) => {
              if (traj.points.length < 2) return null;
              const isCurrent = traj.variant === 99;
              const pal = ECHO_PALETTES[traj.variant % ECHO_PALETTES.length];
              const strokeColor = isCurrent ? '#22D3EE' : pal.primary;
              const pathD = traj.points
                .map((pt, i) => {
                  const px = pt.pos.x * CELL + CELL / 2;
                  const py = pt.pos.y * CELL + CELL / 2;
                  return `${i === 0 ? 'M' : 'L'} ${px} ${py}`;
                })
                .join(' ');

              const phantomPoint =
                ghostReplayStep !== null
                  ? traj.points[Math.min(ghostReplayStep, traj.points.length - 1)]
                  : null;

              return (
                <g key={traj.id} pointerEvents="none">
                  <path
                    d={pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={ghostReplayStep !== null ? 3 : 2}
                    strokeDasharray={isCurrent ? '3 5' : '6 5'}
                    strokeOpacity={ghostReplayStep !== null ? 0.85 : isCurrent ? 0.35 : 0.52}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {!isCurrent && (
                    <circle
                      cx={traj.points[traj.points.length - 1].pos.x * CELL + CELL / 2}
                      cy={traj.points[traj.points.length - 1].pos.y * CELL + CELL / 2}
                      r={5}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={1.6}
                      opacity={0.75}
                    />
                  )}
                  {phantomPoint && (
                    <g
                      style={{
                        transform: `translate(${phantomPoint.pos.x * CELL + CELL / 2}px, ${phantomPoint.pos.y * CELL + CELL / 2}px)`,
                        transition: transitionStyle,
                      }}
                    >
                      <circle r={12} fill={strokeColor} opacity={0.28} />
                      <circle r={6} fill={strokeColor} stroke="#FFFFFF" strokeWidth={1.5} />
                    </g>
                  )}
                </g>
              );
            })}

          {/* Patrol Drones Layer */}
          {gameState.drones.map((drone) => (
            <g
              key={drone.id}
              style={{
                transform: `translate(${drone.pos.x * CELL}px, ${drone.pos.y * CELL}px)`,
                transition: transitionStyle,
              }}
            >
              {view3D && (
                <ellipse cx={CELL / 2} cy={CELL - 8} rx={16} ry={6} fill="rgba(2, 6, 23, 0.65)" />
              )}
              <g transform={view3D ? 'translate(0, -6)' : undefined}>
                <SentinelDroneSprite
                  nextDx={drone.nextPos.x - drone.pos.x}
                  nextDy={drone.nextPos.y - drone.pos.y}
                  jammed={gameState.jammerTurnsLeft > 0}
                  size={CELL}
                />
              </g>
            </g>
          ))}

          {/* Holographic Echo Clones Layer */}
          {gameState.echoes.map((echo) => (
            <g
              key={echo.id}
              style={{
                transform: `translate(${echo.pos.x * CELL}px, ${echo.pos.y * CELL}px)`,
                transition: transitionStyle,
              }}
            >
              {view3D && (
                <ellipse cx={CELL / 2} cy={CELL - 7} rx={17} ry={6.5} fill="rgba(217, 70, 239, 0.28)" />
              )}
              <g transform={view3D ? 'translate(0, -7)' : undefined}>
                <RobotSprite
                  facing={echo.facing}
                  isEcho
                  echoVariant={echo.variant}
                  label={`E${echo.loopNumber}`}
                  size={CELL}
                />
              </g>
            </g>
          ))}

          {/* Player Robot Layer */}
          <g
            style={{
              transform: `translate(${gameState.playerPos.x * CELL}px, ${gameState.playerPos.y * CELL}px)`,
              transition: transitionStyle,
            }}
          >
            {view3D && (
              <ellipse cx={CELL / 2} cy={CELL - 7} rx={18} ry={7} fill="rgba(6, 182, 212, 0.34)" />
            )}
            <g transform={view3D ? 'translate(0, -8)' : undefined}>
              <RobotSprite facing={gameState.playerFacing} size={CELL} />
            </g>
          </g>

          {/* Ripple & Particle FX Layer */}
          {bursts.map((burst) => (
            <g key={burst.id} transform={`translate(${burst.x}, ${burst.y})`} pointerEvents="none">
              <circle
                cx={0}
                cy={0}
                r={18}
                fill="none"
                stroke={burst.color}
                strokeWidth={2.5}
                className="animate-ripple-burst"
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const tx = `${Math.round(Math.cos(rad) * 28)}px`;
                const ty = `${Math.round(Math.sin(rad) * 28)}px`;
                return (
                  <circle
                    key={deg}
                    cx={0}
                    cy={0}
                    r={3}
                    fill={burst.color}
                    className="animate-particle"
                    style={{ ['--tx' as string]: tx, ['--ty' as string]: ty }}
                  />
                );
              })}
            </g>
          ))}
        </svg>
        </div>
      </div>
    </div>
  );
};
