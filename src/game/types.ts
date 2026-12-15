export type Direction = 'up' | 'down' | 'left' | 'right';
export type ActionMove = Direction | 'wait';

export interface Pos {
  x: number;
  y: number;
}

export type SwitchColor = 'cyan' | 'magenta' | 'amber' | 'blue';
export type SwitchGlyph = 'diamond' | 'triangle' | 'circle' | 'star';

export type TileKind =
  | 'floor'
  | 'wall'
  | 'spawn'
  | 'exit'
  | 'plate'
  | 'door'
  | 'timed_gate'
  | 'portal'
  | 'energy'
  | 'boost'
  | 'phase'
  | 'laser_emitter'
  | 'jammer'
  | 'boss_node'
  | 'boss_core';

export type PlateMode = 'momentary' | 'latch' | 'timed';

export interface TileDef {
  kind: TileKind;
  /** Identifier for plates, doors, timed gates, portals, energy cells, emitters, or boss nodes */
  id?: string;
  /** Switch channel id for plate -> door / timed_gate / laser_emitter disabling */
  switchId?: string;
  /** Door or boss_node may require one or multiple switch channels to activate */
  requiredSwitches?: string[];
  /** Plate activation behavior */
  plateMode?: PlateMode;
  /** Number of turns a timed plate keeps its gate open */
  duration?: number;
  /** Color theme for linked mechanics */
  color?: SwitchColor;
  /** Shape glyph for color-blind accessibility */
  glyph?: SwitchGlyph;
  /** Paired portal destination id */
  pairId?: string;
  /** Direction for relay boost tiles or laser emitters */
  boostDir?: Direction;
  /** Direction a laser emitter fires */
  laserDir?: Direction;
  /** Optional turn cycle for pulsing lasers (active for cycleOn turns, off for cycleOff turns) */
  cycleOn?: number;
  cycleOff?: number;
  cycleOffset?: number;
}

export interface PatrolDroneDef {
  id: string;
  /** Deterministic patrol route coordinates */
  path: Pos[];
  /** Starting index in path at Turn 0 */
  startIndex?: number;
}

export type BossAttackPatternKind =
  | 'row_sweep'
  | 'col_sweep'
  | 'cross_blast'
  | 'ring_surge'
  | 'checker_pulse';

export interface BossAttackPattern {
  kind: BossAttackPatternKind;
  label: string;
  /** Explicit tile coordinates targeted by this strike */
  tiles: Pos[];
}

export interface BossDef {
  id: string;
  name: string;
  subtitle: string;
  /** Center position of the boss core in the arena */
  pos: Pos;
  /** Total Overload Nodes required to shatter the boss */
  maxHp: number;
  /** Repeating deterministic attack patterns (telegraphed 1 turn, fired next turn) */
  attacks: BossAttackPattern[];
  /** Number of turns between attacks (default 2: turn A telegraph, turn B fire) */
  cadence?: number;
  isFinalBoss?: boolean;
}

export interface SectorInfo {
  id: number;
  name: string;
  subtitle: string;
  accent: string;
  levelRange: [number, number];
}

export interface LevelDef {
  id: number;
  sector: number;
  title: string;
  mechanicLabel: string;
  briefing: string;
  width: number;
  height: number;
  spawn: Pos;
  exit: Pos;
  /** Grid indexed as tiles[y][x] */
  tiles: TileDef[][];
  drones: PatrolDroneDef[];
  boss?: BossDef;
  /** Maximum number of echo clones allowed in this level */
  maxEchoes: number;
  /** Total move energy budget across all loops */
  energyLimit: number;
  /** Cumulative move thresholds for 3-star and 2-star ratings */
  par3: number;
  par2: number;
  /** Tiered non-spoiler hints */
  hints: [string, string];
  /** Whether level features timed gates, lasers, or patrol drones */
  hasTimingMechanic?: boolean;
}

export interface EchoClone {
  id: string;
  loopNumber: number;
  moves: ActionMove[];
  pos: Pos;
  facing: Direction;
  finished: boolean;
  /** 0 = magenta, 1 = electric blue, 2 = emerald-violet */
  variant: number;
}

export interface DroneState {
  id: string;
  pathIndex: number;
  pos: Pos;
  nextPos: Pos;
}

export interface LaserBeamSegment {
  emitterPos: Pos;
  dir: Direction;
  cells: Pos[];
  blockedByEcho: boolean;
  active: boolean;
}

export interface BossState {
  hp: number;
  maxHp: number;
  defeated: boolean;
  triggeredNodes: string[];
  attackIndex: number;
  /** 'IDLE' -> 'TELEGRAPH' -> 'FIRING' */
  phase: 'IDLE' | 'TELEGRAPH' | 'FIRING';
  telegraphTiles: Pos[];
  firingTiles: Pos[];
  currentAttackLabel: string;
  lastDamagedTurn: number | null;
}

export type GameStatus = 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type FxEventKind =
  | 'move'
  | 'blocked'
  | 'plate'
  | 'door_open'
  | 'door_close'
  | 'portal'
  | 'energy'
  | 'boost'
  | 'phase_break'
  | 'echo_shift'
  | 'undo'
  | 'laser_block'
  | 'jammer'
  | 'boss_telegraph'
  | 'boss_fire'
  | 'boss_hit'
  | 'boss_defeat'
  | 'victory'
  | 'gameover';

export interface FxEvent {
  id: number;
  kind: FxEventKind;
  pos?: Pos;
  color?: string;
}

export interface GameSnapshot {
  turn: number;
  totalMoves: number;
  loopCount: number;
  playerPos: Pos;
  playerFacing: Direction;
  currentRecording: ActionMove[];
  echoes: EchoClone[];
  drones: DroneState[];
  latchedSwitches: string[];
  activeSwitches: string[];
  timedGateCounters: Record<string, number>;
  collectedEnergy: string[];
  brokenPhaseTiles: string[];
  openDoorKeys: string[];
  openTimedGateKeys: string[];
  jammerTurnsLeft: number;
  usedJammerKeys: string[];
  laserBeams: LaserBeamSegment[];
  bossState: BossState | null;
}

export interface GameState extends GameSnapshot {
  levelId: number;
  status: GameStatus;
  gameOverReason: string | null;
  undoStack: GameSnapshot[];
  usedUndo: boolean;
  hadGameOver: boolean;
  blockedLaserWithEcho: boolean;
  echoShiftsUsed: number;
  lastEvents: FxEvent[];
  eventCounter: number;
}

export type ScreenId = 'MENU' | 'LEVELS' | 'HOW_TO_PLAY' | 'PLAYING' | 'SETTINGS' | 'ACHIEVEMENTS';

export interface LevelProgress {
  completed: boolean;
  bestMoves: number | null;
  stars: number;
}

export type AchievementId =
  | 'first_escape'
  | 'perfect_timing'
  | 'master_of_echoes'
  | 'no_mistakes'
  | 'time_strategist'
  | 'boss_slayer'
  | 'laser_shield'
  | 'omega_victor'
  | 'century_strategist'
  | 'infinity_sovereign';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  criteria: string;
}

export interface GameSettings {
  sfxEnabled: boolean;
  ambientEnabled: boolean;
  reducedMotion: boolean;
  showGhostPaths: boolean;
  unlockAllLevels: boolean;
  view3D: boolean;
}

export interface PlayerProfile {
  unlockedLevel: number;
  levels: Record<number, LevelProgress>;
  achievements: AchievementId[];
  settings: GameSettings;
}

export interface GhostStepNode {
  pos: Pos;
  step: number;
}

export interface GhostTrajectory {
  id: string;
  label: string;
  variant: number;
  points: GhostStepNode[];
}
