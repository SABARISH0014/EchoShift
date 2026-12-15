import { BossDef, Direction, LevelDef, PatrolDroneDef, Pos, SectorInfo, SwitchColor, SwitchGlyph, TileDef } from './types';

export const SECTORS: SectorInfo[] = [
  {
    id: 1,
    name: 'Awakening Grid',
    subtitle: 'Core loops, switches, drones, portals & Gatekeeper Boss',
    accent: 'cyan',
    levelRange: [1, 10],
  },
  {
    id: 2,
    name: 'Laser Sanctum',
    subtitle: 'Pulsing beams, Echo phase-shielding & Beam Sovereign Boss',
    accent: 'rose',
    levelRange: [11, 20],
  },
  {
    id: 3,
    name: 'Chrono Fracture',
    subtitle: 'EMP Jammers, 3-Echo chains, timed gates & Time Warden Boss',
    accent: 'amber',
    levelRange: [21, 30],
  },
  {
    id: 4,
    name: 'Quantum Labyrinth',
    subtitle: 'Multi-portal vaults, boost chutes, tri-locks & Hydra Boss',
    accent: 'blue',
    levelRange: [31, 40],
  },
  {
    id: 5,
    name: 'Omega Singularity',
    subtitle: 'Mid-campaign gauntlet & OMEGA-ZERO Sector Boss',
    accent: 'fuchsia',
    levelRange: [41, 50],
  },
  {
    id: 6,
    name: 'Prism Relay',
    subtitle: 'Portal-boost slingshots, twin-laser shields & Prism Warden Boss',
    accent: 'emerald',
    levelRange: [51, 60],
  },
  {
    id: 7,
    name: 'Null Horizon',
    subtitle: 'Phase-bridge vaults, EMP timing chains & Null Sentinel Boss',
    accent: 'violet',
    levelRange: [61, 70],
  },
  {
    id: 8,
    name: 'Flux Citadel',
    subtitle: 'High-speed timed blitzes, tri-locks & Flux Leviathan Boss',
    accent: 'orange',
    levelRange: [71, 80],
  },
  {
    id: 9,
    name: 'Aether Core',
    subtitle: '3-Echo precision sync, tight energy & Aether Archon Boss',
    accent: 'sky',
    levelRange: [81, 90],
  },
  {
    id: 10,
    name: 'Infinity Apex',
    subtitle: 'Grandmaster gauntlet & Final Boss INFINITY PRIME',
    accent: 'fuchsia',
    levelRange: [91, 100],
  },
];

export type LegendMap = Record<string, () => TileDef>;

// Concise tile helper factories
export const latchPlate = (switchId: string, color: SwitchColor, glyph: SwitchGlyph): (() => TileDef) => () => ({
  kind: 'plate',
  id: `plate-${switchId}`,
  switchId,
  plateMode: 'latch',
  color,
  glyph,
});

export const holdPlate = (switchId: string, color: SwitchColor, glyph: SwitchGlyph): (() => TileDef) => () => ({
  kind: 'plate',
  id: `plate-${switchId}`,
  switchId,
  plateMode: 'momentary',
  color,
  glyph,
});

export const timedPlate = (switchId: string, duration: number, color: SwitchColor = 'amber', glyph: SwitchGlyph = 'star'): (() => TileDef) => () => ({
  kind: 'plate',
  id: `plate-${switchId}`,
  switchId,
  plateMode: 'timed',
  duration,
  color,
  glyph,
});

export const doorTile = (
  id: string,
  requiredSwitches: string[],
  color: SwitchColor,
  glyph: SwitchGlyph
): (() => TileDef) => () => ({
  kind: 'door',
  id,
  requiredSwitches,
  color,
  glyph,
});

export const timedGate = (switchId: string, color: SwitchColor = 'amber', glyph: SwitchGlyph = 'star'): (() => TileDef) => () => ({
  kind: 'timed_gate',
  id: `gate-${switchId}`,
  switchId,
  color,
  glyph,
});

export const portalTile = (
  id: string,
  pairId: string,
  color: SwitchColor,
  glyph: SwitchGlyph
): (() => TileDef) => () => ({
  kind: 'portal',
  id,
  pairId,
  color,
  glyph,
});

export const energyCell = (id: string): (() => TileDef) => () => ({
  kind: 'energy',
  id,
  color: 'amber',
});

export const boostTile = (boostDir: Direction): (() => TileDef) => () => ({
  kind: 'boost',
  boostDir,
  color: 'cyan',
});

export const phaseTile = (): (() => TileDef) => () => ({
  kind: 'phase',
});

export const jammerTile = (id = 'jammer-1'): (() => TileDef) => () => ({
  kind: 'jammer',
  id,
  color: 'blue',
});

export const laserEmitter = (
  laserDir: Direction,
  opts?: { switchId?: string; cycleOn?: number; cycleOff?: number; cycleOffset?: number; color?: SwitchColor }
): (() => TileDef) => () => ({
  kind: 'laser_emitter',
  laserDir,
  switchId: opts?.switchId,
  cycleOn: opts?.cycleOn,
  cycleOff: opts?.cycleOff,
  cycleOffset: opts?.cycleOffset,
  color: opts?.color,
});

export const bossNode = (
  id: string,
  requiredSwitches?: string[],
  color: SwitchColor = 'cyan',
  glyph: SwitchGlyph = 'diamond'
): (() => TileDef) => () => ({
  kind: 'boss_node',
  id,
  requiredSwitches,
  color,
  glyph,
});

export const bossCore = (): (() => TileDef) => () => ({
  kind: 'boss_core',
});

export function parseGrid(
  rows: string[],
  legend: LegendMap
): { tiles: TileDef[][]; spawn: Pos; exit: Pos; width: number; height: number } {
  const height = rows.length;
  const width = rows[0].length;
  let spawn: Pos = { x: 1, y: 1 };
  let exit: Pos = { x: width - 2, y: height - 2 };

  const tiles: TileDef[][] = rows.map((row, y) => {
    if (row.length !== width) {
      throw new Error(`Row ${y} width mismatch (${row.length} vs ${width})`);
    }
    return row.split('').map((ch, x) => {
      if (ch === '#') return { kind: 'wall' };
      if (ch === '.') return { kind: 'floor' };
      if (ch === 'S') {
        spawn = { x, y };
        return { kind: 'spawn' };
      }
      if (ch === 'E') {
        exit = { x, y };
        return { kind: 'exit' };
      }
      const factory = legend[ch];
      if (!factory) {
        throw new Error(`Unknown tile symbol "${ch}" at (${x},${y})`);
      }
      const tile = factory();
      if (tile.kind === 'spawn') spawn = { x, y };
      if (tile.kind === 'exit') exit = { x, y };
      if (tile.kind === 'energy') {
        tile.id = `cell-${x}-${y}`;
      }
      return tile;
    });
  });

  return { tiles, spawn, exit, width, height };
}

export function buildLevel(config: {
  id: number;
  sector: number;
  title: string;
  mechanicLabel: string;
  briefing: string;
  rows: string[];
  legend?: LegendMap;
  drones?: PatrolDroneDef[];
  boss?: BossDef;
  maxEchoes: number;
  energyLimit: number;
  par3: number;
  par2: number;
  hints: [string, string];
  hasTimingMechanic?: boolean;
}): LevelDef {
  const parsed = parseGrid(config.rows, config.legend ?? {});
  return {
    id: config.id,
    sector: config.sector,
    title: config.title,
    mechanicLabel: config.mechanicLabel,
    briefing: config.briefing,
    width: parsed.width,
    height: parsed.height,
    spawn: parsed.spawn,
    exit: parsed.exit,
    tiles: parsed.tiles,
    drones: config.drones ?? [],
    boss: config.boss,
    maxEchoes: config.maxEchoes,
    energyLimit: config.energyLimit,
    par3: config.par3,
    par2: config.par2,
    hints: config.hints,
    hasTimingMechanic: config.hasTimingMechanic,
  };
}

/** Utility to generate row or column coordinate arrays for boss attacks */
export function rowTiles(y: number, xStart: number, xEnd: number): Pos[] {
  const res: Pos[] = [];
  for (let x = xStart; x <= xEnd; x++) res.push({ x, y });
  return res;
}

export function colTiles(x: number, yStart: number, yEnd: number): Pos[] {
  const res: Pos[] = [];
  for (let y = yStart; y <= yEnd; y++) res.push({ x, y });
  return res;
}

export function ringTiles(cx: number, cy: number, radius: number): Pos[] {
  const res: Pos[] = [];
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === radius) {
        res.push({ x, y });
      }
    }
  }
  return res;
}
