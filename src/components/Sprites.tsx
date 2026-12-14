import React from 'react';
import { Direction, SwitchColor, SwitchGlyph } from '../game/types';

export const COLOR_PALETTE: Record<
  SwitchColor,
  { stroke: string; fill: string; glow: string; soft: string; text: string }
> = {
  cyan: {
    stroke: '#22D3EE',
    fill: '#06B6D4',
    glow: 'rgba(6, 182, 212, 0.55)',
    soft: 'rgba(6, 182, 212, 0.16)',
    text: '#67E8F9',
  },
  magenta: {
    stroke: '#E879F9',
    fill: '#D946EF',
    glow: 'rgba(217, 70, 239, 0.55)',
    soft: 'rgba(217, 70, 239, 0.16)',
    text: '#F0ABFC',
  },
  amber: {
    stroke: '#FBBF24',
    fill: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.55)',
    soft: 'rgba(245, 158, 11, 0.18)',
    text: '#FDE68A',
  },
  blue: {
    stroke: '#60A5FA',
    fill: '#3B82F6',
    glow: 'rgba(59, 130, 246, 0.55)',
    soft: 'rgba(59, 130, 246, 0.18)',
    text: '#93C5FD',
  },
};

export const ECHO_PALETTES = [
  {
    primary: '#E879F9',
    secondary: '#A855F7',
    visor: '#FDF4FF',
    glow: 'rgba(217, 70, 239, 0.55)',
    stroke: '#F0ABFC',
  },
  {
    primary: '#60A5FA',
    secondary: '#6366F1',
    visor: '#EFF6FF',
    glow: 'rgba(96, 165, 250, 0.55)',
    stroke: '#93C5FD',
  },
  {
    primary: '#34D399',
    secondary: '#059669',
    visor: '#ECFDF5',
    glow: 'rgba(52, 211, 153, 0.55)',
    stroke: '#6EE7B7',
  },
];

export const GlyphIcon: React.FC<{
  glyph?: SwitchGlyph;
  cx: number;
  cy: number;
  size?: number;
  color: string;
  filled?: boolean;
}> = ({ glyph = 'diamond', cx, cy, size = 7, color, filled = false }) => {
  const fill = filled ? color : 'none';
  switch (glyph) {
    case 'diamond':
      return (
        <polygon
          points={`${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`}
          fill={fill}
          stroke={color}
          strokeWidth={1.7}
        />
      );
    case 'triangle':
      return (
        <polygon
          points={`${cx},${cy - size} ${cx + size * 0.95},${cy + size * 0.8} ${cx - size * 0.95},${cy + size * 0.8}`}
          fill={fill}
          stroke={color}
          strokeWidth={1.7}
          strokeLinejoin="round"
        />
      );
    case 'circle':
      return (
        <circle cx={cx} cy={cy} r={size * 0.82} fill={fill} stroke={color} strokeWidth={1.7} />
      );
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI / 4) * i - Math.PI / 2;
        const r = i % 2 === 0 ? size : size * 0.44;
        pts.push(`${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`);
      }
      return (
        <polygon
          points={pts.join(' ')}
          fill={fill}
          stroke={color}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      );
    }
  }
};

export const RobotSprite: React.FC<{
  facing: Direction;
  isEcho?: boolean;
  echoVariant?: number;
  label?: string;
  size?: number;
}> = ({ facing, isEcho = false, echoVariant = 0, label, size = 64 }) => {
  const palette = ECHO_PALETTES[echoVariant % ECHO_PALETTES.length];
  const visorShift =
    facing === 'left'
      ? { x: -3.2, y: 0 }
      : facing === 'right'
        ? { x: 3.2, y: 0 }
        : facing === 'up'
          ? { x: 0, y: -2.5 }
          : { x: 0, y: 2.2 };

  const bodyFill = isEcho ? 'rgba(20, 14, 38, 0.74)' : '#E2E8F0';
  const bodyStroke = isEcho ? palette.primary : '#22D3EE';
  const chassisAccent = isEcho ? palette.secondary : '#0F172A';
  const eyeColor = isEcho ? palette.visor : '#22D3EE';
  const glowColor = isEcho ? palette.primary : '#06B6D4';

  return (
    <g className={isEcho ? 'animate-echo-flicker' : 'animate-robot-hover'}>
      <ellipse
        cx={size / 2}
        cy={size * 0.84}
        rx={size * 0.27}
        ry={size * 0.085}
        fill={glowColor}
        opacity={isEcho ? 0.3 : 0.34}
      />

      {isEcho && (
        <ellipse
          cx={size / 2}
          cy={size * 0.83}
          rx={size * 0.32}
          ry={size * 0.11}
          fill="none"
          stroke={palette.stroke}
          strokeWidth={1.2}
          strokeDasharray="4 3"
          opacity={0.75}
        />
      )}

      <line
        x1={size / 2}
        y1={size * 0.19}
        x2={size / 2}
        y2={size * 0.1}
        stroke={bodyStroke}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <circle cx={size / 2} cy={size * 0.09} r={2.8} fill={glowColor} />

      <rect
        x={size * 0.3}
        y={size * 0.67}
        width={size * 0.4}
        height={size * 0.11}
        rx={4}
        fill={chassisAccent}
        stroke={bodyStroke}
        strokeWidth={1.4}
      />

      <rect
        x={size * 0.21}
        y={size * 0.2}
        width={size * 0.58}
        height={size * 0.49}
        rx={12}
        fill={bodyFill}
        stroke={bodyStroke}
        strokeWidth={isEcho ? 2 : 2.2}
      />

      {isEcho && (
        <g opacity={0.35} stroke={palette.stroke} strokeWidth={1}>
          <line x1={size * 0.25} y1={size * 0.32} x2={size * 0.75} y2={size * 0.32} />
          <line x1={size * 0.25} y1={size * 0.45} x2={size * 0.75} y2={size * 0.45} />
          <line x1={size * 0.25} y1={size * 0.58} x2={size * 0.75} y2={size * 0.58} />
        </g>
      )}

      <rect
        x={size * 0.14}
        y={size * 0.36}
        width={size * 0.07}
        height={size * 0.17}
        rx={2.5}
        fill={glowColor}
        opacity={isEcho ? 0.75 : 0.92}
      />
      <rect
        x={size * 0.79}
        y={size * 0.36}
        width={size * 0.07}
        height={size * 0.17}
        rx={2.5}
        fill={glowColor}
        opacity={isEcho ? 0.75 : 0.92}
      />

      <rect
        x={size * 0.27}
        y={size * 0.29}
        width={size * 0.46}
        height={size * 0.27}
        rx={7}
        fill={isEcho ? 'rgba(9, 7, 22, 0.85)' : '#0B1324'}
        stroke={isEcho ? palette.stroke : '#38BDF8'}
        strokeWidth={1.1}
        strokeOpacity={0.65}
      />

      <g transform={`translate(${visorShift.x}, ${visorShift.y})`}>
        <rect
          x={size * 0.36}
          y={size * 0.375}
          width={size * 0.09}
          height={size * 0.1}
          rx={2.5}
          fill={eyeColor}
        />
        <rect
          x={size * 0.55}
          y={size * 0.375}
          width={size * 0.09}
          height={size * 0.1}
          rx={2.5}
          fill={eyeColor}
        />
      </g>

      {isEcho && label && (
        <g>
          <rect
            x={size * 0.62}
            y={size * 0.04}
            width={20}
            height={14}
            rx={4}
            fill="#0F172A"
            stroke={palette.primary}
            strokeWidth={1.2}
          />
          <text
            x={size * 0.62 + 10}
            y={size * 0.04 + 10.5}
            textAnchor="middle"
            fill={palette.visor}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

export const SentinelDroneSprite: React.FC<{
  nextDx: number;
  nextDy: number;
  jammed?: boolean;
  size?: number;
}> = ({ nextDx, nextDy, jammed = false, size = 64 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const angle = Math.atan2(nextDy, nextDx) * (180 / Math.PI);
  const strokeMain = jammed ? '#60A5FA' : '#F43F5E';
  const coreFill = jammed ? '#3B82F6' : '#F43F5E';

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={size * 0.36}
        fill={jammed ? 'rgba(59, 130, 246, 0.2)' : 'rgba(244, 63, 94, 0.14)'}
      />
      <g className={jammed ? '' : 'animate-portal-spin'}>
        <circle
          cx={cx}
          cy={cy}
          r={size * 0.31}
          fill="none"
          stroke={jammed ? '#93C5FD' : '#FB7185'}
          strokeWidth={1.8}
          strokeDasharray="7 5"
        />
      </g>
      <polygon
        points={`${cx},${cy - 17} ${cx + 12},${cy - 12} ${cx + 17},${cy} ${cx + 12},${cy + 12} ${cx},${cy + 17} ${cx - 12},${cy + 12} ${cx - 17},${cy} ${cx - 12},${cy - 12}`}
        fill={jammed ? '#0F1A2E' : '#1F1020'}
        stroke={strokeMain}
        strokeWidth={2}
      />
      <circle cx={cx} cy={cy} r={6.5} fill={coreFill} />
      <circle cx={cx} cy={cy} r={2.8} fill={jammed ? '#DBEAFE' : '#FFE4E6'} />
      {!jammed && (nextDx !== 0 || nextDy !== 0) && (
        <g transform={`translate(${cx}, ${cy}) rotate(${angle})`}>
          <polygon
            points="25,0 18,-5.5 18,5.5"
            fill="#FDA4AF"
            stroke="#881337"
            strokeWidth={0.8}
          />
        </g>
      )}
    </g>
  );
};

export const LaserEmitterSprite: React.FC<{
  dir: Direction;
  active: boolean;
  switchColor?: SwitchColor;
  size?: number;
}> = ({ dir, active, switchColor, size = 64 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const rot = dir === 'right' ? 0 : dir === 'down' ? 90 : dir === 'left' ? 180 : 270;
  const ringColor = switchColor ? COLOR_PALETTE[switchColor].stroke : active ? '#FB7185' : '#64748B';

  return (
    <g>
      <rect
        x={6}
        y={6}
        width={size - 12}
        height={size - 12}
        rx={9}
        fill="#161224"
        stroke={ringColor}
        strokeWidth={1.8}
      />
      <g transform={`translate(${cx}, ${cy}) rotate(${rot})`}>
        {/* Emitter barrel */}
        <rect
          x={6}
          y={-6}
          width={22}
          height={12}
          rx={3}
          fill="#2A1828"
          stroke={active ? '#F43F5E' : '#475569'}
          strokeWidth={1.5}
        />
        {/* Core diode */}
        <circle
          cx={0}
          cy={0}
          r={10}
          fill={active ? '#F43F5E' : '#334155'}
          stroke={active ? '#FFE4E6' : '#64748B'}
          strokeWidth={1.6}
        />
        <circle cx={0} cy={0} r={4} fill={active ? '#FFFFFF' : '#94A3B8'} />
      </g>
    </g>
  );
};

export const BossCoreSprite: React.FC<{
  defeated: boolean;
  firing: boolean;
  isFinalBoss?: boolean;
  hp: number;
  maxHp: number;
  size?: number;
}> = ({ defeated, firing, isFinalBoss = false, hp, maxHp, size = 64 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const primary = defeated
    ? '#475569'
    : isFinalBoss
      ? firing
        ? '#F43F5E'
        : '#E879F9'
      : firing
        ? '#F43F5E'
        : '#FB7185';
  const secondary = defeated
    ? '#334155'
    : isFinalBoss
      ? '#FBBF24'
      : '#F43F5E';

  return (
    <g>
      {/* Threat aura */}
      {!defeated && (
        <circle
          cx={cx}
          cy={cy}
          r={size * 0.47}
          fill={firing ? 'rgba(244, 63, 94, 0.34)' : isFinalBoss ? 'rgba(217, 70, 239, 0.24)' : 'rgba(244, 63, 94, 0.18)'}
        />
      )}

      {/* Rotating outer dreadnought ring */}
      <g className={defeated ? '' : 'animate-portal-spin'}>
        <polygon
          points={`${cx},${cy - 27} ${cx + 19},${cy - 19} ${cx + 27},${cy} ${cx + 19},${cy + 19} ${cx},${cy + 27} ${cx - 19},${cy + 19} ${cx - 27},${cy} ${cx - 19},${cy - 19}`}
          fill={defeated ? '#0F172A' : '#1E0E24'}
          stroke={primary}
          strokeWidth={isFinalBoss ? 2.6 : 2.2}
          strokeDasharray={defeated ? '5 4' : undefined}
        />
      </g>

      {/* Counter-rotating inner ring */}
      {!defeated && (
        <g className="animate-portal-spin-reverse">
          <circle
            cx={cx}
            cy={cy}
            r={18}
            fill="none"
            stroke={secondary}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
        </g>
      )}

      {/* Boss core eye */}
      <circle
        cx={cx}
        cy={cy}
        r={11}
        fill={defeated ? '#1E293B' : firing ? '#FFF1F2' : primary}
        stroke={defeated ? '#475569' : '#FFFFFF'}
        strokeWidth={1.6}
      />

      {!defeated ? (
        <text
          x={cx}
          y={cy + 3.8}
          textAnchor="middle"
          fill={firing ? '#881337' : '#090D16'}
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="800"
        >
          {hp}/{maxHp}
        </text>
      ) : (
        <text
          x={cx}
          y={cy + 3}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="700"
        >
          OFF
        </text>
      )}
    </g>
  );
};
