import {
  ActionMove,
  BossDef,
  BossState,
  Direction,
  DroneState,
  EchoClone,
  FxEvent,
  GameSnapshot,
  GameState,
  GhostStepNode,
  GhostTrajectory,
  LaserBeamSegment,
  LevelDef,
  Pos,
  TileDef,
} from './types';

export function posKey(pos: Pos): string {
  return `${pos.x},${pos.y}`;
}

export function samePos(a: Pos, b: Pos): boolean {
  return a.x === b.x && a.y === b.y;
}

export function applyDirection(pos: Pos, move: ActionMove): Pos {
  switch (move) {
    case 'up':
      return { x: pos.x, y: pos.y - 1 };
    case 'down':
      return { x: pos.x, y: pos.y + 1 };
    case 'left':
      return { x: pos.x - 1, y: pos.y };
    case 'right':
      return { x: pos.x + 1, y: pos.y };
    case 'wait':
      return { x: pos.x, y: pos.y };
  }
}

export function getTile(level: LevelDef, pos: Pos): TileDef | null {
  if (pos.x < 0 || pos.y < 0 || pos.x >= level.width || pos.y >= level.height) {
    return null;
  }
  return level.tiles[pos.y][pos.x];
}

export function countLevelEnergyCells(level: LevelDef): number {
  let count = 0;
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (level.tiles[y][x].kind === 'energy') {
        count++;
      }
    }
  }
  return count;
}

function findPortalPartner(level: LevelDef, sourcePos: Pos, pairId: string): Pos | null {
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const tile = level.tiles[y][x];
      if (tile.kind === 'portal' && tile.id === pairId && !(x === sourcePos.x && y === sourcePos.y)) {
        return { x, y };
      }
    }
  }
  return null;
}

function buildInitialDrones(level: LevelDef): DroneState[] {
  return level.drones.map((d) => {
    const idx = d.startIndex ?? 0;
    const nextIdx = (idx + 1) % d.path.length;
    return {
      id: d.id,
      pathIndex: idx,
      pos: { ...d.path[idx] },
      nextPos: { ...d.path[nextIdx] },
    };
  });
}

function buildInitialBossState(boss?: BossDef): BossState | null {
  if (!boss) return null;
  const firstAttack = boss.attacks[0];
  return {
    hp: boss.maxHp,
    maxHp: boss.maxHp,
    defeated: false,
    triggeredNodes: [],
    attackIndex: 0,
    phase: firstAttack ? 'TELEGRAPH' : 'IDLE',
    telegraphTiles: firstAttack ? firstAttack.tiles.map((p) => ({ ...p })) : [],
    firingTiles: [],
    currentAttackLabel: firstAttack ? firstAttack.label : 'Standby',
    lastDamagedTurn: null,
  };
}

function evaluateSwitchesAndDoors(
  level: LevelDef,
  occupants: Pos[],
  prevLatched: string[],
  prevTimedCounters: Record<string, number>,
  decrementTimed: boolean
): {
  latchedSwitches: string[];
  activeSwitches: string[];
  timedGateCounters: Record<string, number>;
  openDoorKeys: string[];
  openTimedGateKeys: string[];
  newlyActivatedPlates: Pos[];
} {
  const latched = new Set<string>(prevLatched);
  const active = new Set<string>(prevLatched);
  const nextTimed: Record<string, number> = {};
  const triggeredTimedThisTurn = new Set<string>();
  const newlyActivatedPlates: Pos[] = [];

  for (const [switchId, value] of Object.entries(prevTimedCounters)) {
    const decayed = decrementTimed ? Math.max(0, value - 1) : value;
    if (decayed > 0) {
      nextTimed[switchId] = decayed;
    }
  }

  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const tile = level.tiles[y][x];
      if (tile.kind !== 'plate' || !tile.switchId) continue;

      const isOccupied = occupants.some((p) => p.x === x && p.y === y);
      if (isOccupied) {
        if (tile.plateMode === 'latch') {
          if (!latched.has(tile.switchId)) {
            newlyActivatedPlates.push({ x, y });
          }
          latched.add(tile.switchId);
          active.add(tile.switchId);
        } else if (tile.plateMode === 'timed') {
          const dur = tile.duration ?? 5;
          if ((prevTimedCounters[tile.switchId] ?? 0) < dur) {
            newlyActivatedPlates.push({ x, y });
          }
          nextTimed[tile.switchId] = dur;
          triggeredTimedThisTurn.add(tile.switchId);
          active.add(tile.switchId);
        } else {
          active.add(tile.switchId);
          newlyActivatedPlates.push({ x, y });
        }
      }
    }
  }

  for (const [switchId, value] of Object.entries(nextTimed)) {
    if (value > 0) {
      active.add(switchId);
    }
  }

  const openDoorKeys: string[] = [];
  const openTimedGateKeys: string[] = [];

  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const tile = level.tiles[y][x];
      if (tile.kind === 'door') {
        const reqs = tile.requiredSwitches ?? (tile.switchId ? [tile.switchId] : []);
        const isOpen = reqs.length > 0 && reqs.every((id) => active.has(id));
        if (isOpen) {
          openDoorKeys.push(`${x},${y}`);
        }
      } else if (tile.kind === 'timed_gate' && tile.switchId) {
        if ((nextTimed[tile.switchId] ?? 0) > 0 || triggeredTimedThisTurn.has(tile.switchId)) {
          openTimedGateKeys.push(`${x},${y}`);
        }
      }
    }
  }

  return {
    latchedSwitches: Array.from(latched),
    activeSwitches: Array.from(active),
    timedGateCounters: nextTimed,
    openDoorKeys,
    openTimedGateKeys,
    newlyActivatedPlates,
  };
}

function computeLaserBeams(
  level: LevelDef,
  turn: number,
  activeSwitches: string[],
  openDoorKeys: string[],
  openTimedGateKeys: string[],
  echoPositions: Pos[],
  jammed: boolean
): LaserBeamSegment[] {
  const activeSet = new Set(activeSwitches);
  const openDoorSet = new Set(openDoorKeys);
  const openTimedSet = new Set(openTimedGateKeys);
  const segments: LaserBeamSegment[] = [];

  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const tile = level.tiles[y][x];
      if (tile.kind !== 'laser_emitter' || !tile.laserDir) continue;

      let active = !jammed;
      // Switch disables emitter when active
      if (active && tile.switchId && activeSet.has(tile.switchId)) {
        active = false;
      }
      // Pulsing cycle check
      if (active && tile.cycleOn && tile.cycleOff) {
        const period = tile.cycleOn + tile.cycleOff;
        const phase = (turn + (tile.cycleOffset ?? 0)) % period;
        if (phase >= tile.cycleOn) {
          active = false;
        }
      }

      const cells: Pos[] = [];
      let blockedByEcho = false;

      if (active) {
        let cur = applyDirection({ x, y }, tile.laserDir);
        while (cur.x >= 0 && cur.y >= 0 && cur.x < level.width && cur.y < level.height) {
          const targetTile = level.tiles[cur.y][cur.x];
          const k = posKey(cur);
          if (
            targetTile.kind === 'wall' ||
            targetTile.kind === 'laser_emitter' ||
            targetTile.kind === 'boss_core'
          ) {
            break;
          }
          if (targetTile.kind === 'door' && !openDoorSet.has(k)) {
            break;
          }
          if (targetTile.kind === 'timed_gate' && !openTimedSet.has(k)) {
            break;
          }
          // Holographic Echo shields and stops the beam!
          if (echoPositions.some((e) => e.x === cur.x && e.y === cur.y)) {
            blockedByEcho = true;
            break;
          }
          cells.push({ ...cur });
          cur = applyDirection(cur, tile.laserDir);
        }
      }

      segments.push({
        emitterPos: { x, y },
        dir: tile.laserDir,
        cells,
        blockedByEcho,
        active,
      });
    }
  }

  return segments;
}

function isTilePassable(
  level: LevelDef,
  pos: Pos,
  openDoorSet: Set<string>,
  openTimedGateSet: Set<string>,
  brokenPhaseSet: Set<string>
): boolean {
  const tile = getTile(level, pos);
  if (!tile) return false;
  if (tile.kind === 'wall' || tile.kind === 'laser_emitter' || tile.kind === 'boss_core') {
    return false;
  }
  const key = posKey(pos);
  if (tile.kind === 'phase' && brokenPhaseSet.has(key)) return false;
  if (tile.kind === 'door' && !openDoorSet.has(key)) return false;
  if (tile.kind === 'timed_gate' && !openTimedGateSet.has(key)) return false;
  return true;
}

function createSnapshot(state: GameSnapshot): GameSnapshot {
  return {
    turn: state.turn,
    totalMoves: state.totalMoves,
    loopCount: state.loopCount,
    playerPos: { ...state.playerPos },
    playerFacing: state.playerFacing,
    currentRecording: [...state.currentRecording],
    echoes: state.echoes.map((e) => ({ ...e, pos: { ...e.pos }, moves: [...e.moves] })),
    drones: state.drones.map((d) => ({ ...d, pos: { ...d.pos }, nextPos: { ...d.nextPos } })),
    latchedSwitches: [...state.latchedSwitches],
    activeSwitches: [...state.activeSwitches],
    timedGateCounters: { ...state.timedGateCounters },
    collectedEnergy: [...state.collectedEnergy],
    brokenPhaseTiles: [...state.brokenPhaseTiles],
    openDoorKeys: [...state.openDoorKeys],
    openTimedGateKeys: [...state.openTimedGateKeys],
    jammerTurnsLeft: state.jammerTurnsLeft,
    usedJammerKeys: [...state.usedJammerKeys],
    laserBeams: state.laserBeams.map((b) => ({
      ...b,
      emitterPos: { ...b.emitterPos },
      cells: b.cells.map((c) => ({ ...c })),
    })),
    bossState: state.bossState
      ? {
          ...state.bossState,
          triggeredNodes: [...state.bossState.triggeredNodes],
          telegraphTiles: state.bossState.telegraphTiles.map((p) => ({ ...p })),
          firingTiles: state.bossState.firingTiles.map((p) => ({ ...p })),
        }
      : null,
  };
}

export function createInitialGameState(level: LevelDef): GameState {
  const drones = buildInitialDrones(level);
  const evalResult = evaluateSwitchesAndDoors(level, [level.spawn], [], {}, false);
  const laserBeams = computeLaserBeams(
    level,
    0,
    evalResult.activeSwitches,
    evalResult.openDoorKeys,
    evalResult.openTimedGateKeys,
    [],
    false
  );
  const bossState = buildInitialBossState(level.boss);

  return {
    levelId: level.id,
    status: 'PLAYING',
    gameOverReason: null,
    turn: 0,
    totalMoves: 0,
    loopCount: 1,
    playerPos: { ...level.spawn },
    playerFacing: 'right',
    currentRecording: [],
    echoes: [],
    drones,
    latchedSwitches: evalResult.latchedSwitches,
    activeSwitches: evalResult.activeSwitches,
    timedGateCounters: evalResult.timedGateCounters,
    collectedEnergy: [],
    brokenPhaseTiles: [],
    openDoorKeys: evalResult.openDoorKeys,
    openTimedGateKeys: evalResult.openTimedGateKeys,
    jammerTurnsLeft: 0,
    usedJammerKeys: [],
    laserBeams,
    bossState,
    undoStack: [],
    usedUndo: false,
    hadGameOver: false,
    blockedLaserWithEcho: false,
    echoShiftsUsed: 0,
    lastEvents: [],
    eventCounter: 1,
  };
}

export function isExitUnlocked(state: GameSnapshot, level: LevelDef): boolean {
  if (state.bossState && !state.bossState.defeated) return false;
  const totalEnergy = countLevelEnergyCells(level);
  if (state.collectedEnergy.length < totalEnergy) return false;
  const exitTile = getTile(level, level.exit);
  if (exitTile?.requiredSwitches && exitTile.requiredSwitches.length > 0) {
    return exitTile.requiredSwitches.every((id) => state.activeSwitches.includes(id));
  }
  return true;
}

export function calculateStars(totalMoves: number, level: LevelDef): number {
  if (totalMoves <= level.par3) return 3;
  if (totalMoves <= level.par2) return 2;
  return 1;
}

export function stepTurn(state: GameState, level: LevelDef, move: ActionMove): GameState {
  if (state.status !== 'PLAYING') return state;

  let nextEventId = state.eventCounter;
  const events: FxEvent[] = [];
  const pushEvent = (kind: FxEvent['kind'], pos?: Pos, color?: string) => {
    events.push({ id: nextEventId++, kind, pos: pos ? { ...pos } : undefined, color });
  };

  const openDoorSet = new Set(state.openDoorKeys);
  const openTimedGateSet = new Set(state.openTimedGateKeys);
  const brokenPhaseSet = new Set(state.brokenPhaseTiles);

  const intendedPlayerPos = applyDirection(state.playerPos, move);
  const nextFacing: Direction = move === 'wait' ? state.playerFacing : move;

  if (
    move !== 'wait' &&
    !isTilePassable(level, intendedPlayerPos, openDoorSet, openTimedGateSet, brokenPhaseSet)
  ) {
    pushEvent('blocked', intendedPlayerPos);
    return {
      ...state,
      playerFacing: nextFacing,
      lastEvents: events,
      eventCounter: nextEventId,
    };
  }

  const snapshot = createSnapshot(state);
  const nextUndoStack = [...state.undoStack, snapshot];

  const prevPlayerPos = { ...state.playerPos };
  let newPlayerPos = { ...intendedPlayerPos };
  pushEvent('move', newPlayerPos);

  const prevEchoPositions: Pos[] = state.echoes.map((e) => ({ ...e.pos }));
  const newEchoes: EchoClone[] = state.echoes.map((echo) => {
    if (state.turn >= echo.moves.length) {
      return { ...echo, finished: true };
    }
    const eMove = echo.moves[state.turn];
    const eFacing: Direction = eMove === 'wait' ? echo.facing : eMove;
    const target = applyDirection(echo.pos, eMove);
    const canMove =
      eMove === 'wait' || isTilePassable(level, target, openDoorSet, openTimedGateSet, brokenPhaseSet);
    const nextPos = canMove ? target : { ...echo.pos };
    return {
      ...echo,
      pos: nextPos,
      facing: eFacing,
      finished: state.turn + 1 >= echo.moves.length,
    };
  });

  // Resolve fragile phase tiles stepped OFF
  const nextBrokenPhase = new Set(state.brokenPhaseTiles);
  const checkSteppedOffPhase = (from: Pos, to: Pos) => {
    if (!samePos(from, to)) {
      const fromTile = getTile(level, from);
      if (fromTile?.kind === 'phase') {
        const key = posKey(from);
        if (!nextBrokenPhase.has(key)) {
          nextBrokenPhase.add(key);
          pushEvent('phase_break', from);
        }
      }
    }
  };
  checkSteppedOffPhase(prevPlayerPos, newPlayerPos);
  newEchoes.forEach((echo, idx) => {
    checkSteppedOffPhase(prevEchoPositions[idx], echo.pos);
  });

  // Resolve boost tiles and portal warps
  const resolveSpecialTileLanding = (pos: Pos, prevPos: Pos): Pos => {
    let current = { ...pos };
    if (samePos(current, prevPos)) return current;

    const landedTile = getTile(level, current);
    if (landedTile?.kind === 'boost' && landedTile.boostDir) {
      const boosted = applyDirection(current, landedTile.boostDir);
      if (isTilePassable(level, boosted, openDoorSet, openTimedGateSet, nextBrokenPhase)) {
        pushEvent('boost', current);
        current = boosted;
      }
    }

    const afterBoostTile = getTile(level, current);
    if (afterBoostTile?.kind === 'portal' && afterBoostTile.pairId) {
      const partner = findPortalPartner(level, current, afterBoostTile.pairId);
      if (partner) {
        pushEvent('portal', current, afterBoostTile.color);
        pushEvent('portal', partner, afterBoostTile.color);
        current = partner;
      }
    }

    return current;
  };

  newPlayerPos = resolveSpecialTileLanding(newPlayerPos, prevPlayerPos);
  for (let i = 0; i < newEchoes.length; i++) {
    newEchoes[i] = {
      ...newEchoes[i],
      pos: resolveSpecialTileLanding(newEchoes[i].pos, prevEchoPositions[i]),
    };
  }

  const allActors = [newPlayerPos, ...newEchoes.map((e) => e.pos)];

  // Collect Energy Cells
  const collectedEnergySet = new Set(state.collectedEnergy);
  for (const actorPos of allActors) {
    const t = getTile(level, actorPos);
    if (t?.kind === 'energy' && t.id && !collectedEnergySet.has(t.id)) {
      collectedEnergySet.add(t.id);
      pushEvent('energy', actorPos);
    }
  }

  // Trigger EMP Jammer Pads (freezes drones, lasers, and boss attacks for 2 turns!)
  const usedJammerSet = new Set(state.usedJammerKeys);
  let nextJammerTurns = Math.max(0, state.jammerTurnsLeft - 1);
  for (const actorPos of allActors) {
    const t = getTile(level, actorPos);
    const k = posKey(actorPos);
    if (t?.kind === 'jammer' && !usedJammerSet.has(k)) {
      usedJammerSet.add(k);
      nextJammerTurns = 2;
      pushEvent('jammer', actorPos);
    }
  }
  const isJammed = nextJammerTurns > 0;

  // Advance Patrol Drones (paused while EMP Jammer active or Boss defeated? Only while Jammer active!)
  const prevDrones = state.drones;
  const newDrones: DroneState[] = level.drones.map((def, i) => {
    const prev = prevDrones[i];
    if (isJammed) {
      return { ...prev, pos: { ...prev.pos }, nextPos: { ...prev.nextPos } };
    }
    const nextIdx = (prev.pathIndex + 1) % def.path.length;
    const afterNextIdx = (nextIdx + 1) % def.path.length;
    return {
      id: def.id,
      pathIndex: nextIdx,
      pos: { ...def.path[nextIdx] },
      nextPos: { ...def.path[afterNextIdx] },
    };
  });

  // Evaluate Pressure Plates, Switches, Timed Gates & Doors
  const evalResult = evaluateSwitchesAndDoors(
    level,
    allActors,
    state.latchedSwitches,
    state.timedGateCounters,
    true
  );

  const prevActiveSet = new Set(state.activeSwitches);
  for (const switchId of evalResult.activeSwitches) {
    if (!prevActiveSet.has(switchId)) {
      pushEvent('plate', evalResult.newlyActivatedPlates[0]);
      break;
    }
  }

  const prevOpenDoors = new Set([...state.openDoorKeys, ...state.openTimedGateKeys]);
  const nextOpenDoors = new Set([...evalResult.openDoorKeys, ...evalResult.openTimedGateKeys]);
  let openedAny = false;
  let closedAny = false;
  for (const k of nextOpenDoors) {
    if (!prevOpenDoors.has(k)) openedAny = true;
  }
  for (const k of prevOpenDoors) {
    if (!nextOpenDoors.has(k)) closedAny = true;
  }
  if (openedAny) pushEvent('door_open');
  if (closedAny) pushEvent('door_close');

  const nextTotalMoves = state.totalMoves + 1;
  const nextTurn = state.turn + 1;
  const nextRecording = [...state.currentRecording, move];

  // Compute Laser Beams (with Echo beam-blocking!)
  const newLaserBeams = computeLaserBeams(
    level,
    nextTurn,
    evalResult.activeSwitches,
    evalResult.openDoorKeys,
    evalResult.openTimedGateKeys,
    newEchoes.map((e) => e.pos),
    isJammed
  );

  let blockedLaserWithEcho = state.blockedLaserWithEcho;
  if (newLaserBeams.some((b) => b.active && b.blockedByEcho)) {
    if (!state.laserBeams.some((b) => b.active && b.blockedByEcho)) {
      pushEvent('laser_block');
    }
    blockedLaserWithEcho = true;
  }

  // Evaluate Boss Overload Nodes & Boss Attack Cycle
  let nextBossState: BossState | null = state.bossState
    ? {
        ...state.bossState,
        triggeredNodes: [...state.bossState.triggeredNodes],
        telegraphTiles: state.bossState.telegraphTiles.map((p) => ({ ...p })),
        firingTiles: [],
      }
    : null;

  if (level.boss && nextBossState && !nextBossState.defeated) {
    // 1. Check if Player or any Echo activates an Overload Node
    const triggeredSet = new Set(nextBossState.triggeredNodes);
    let hitsThisTurn = 0;
    for (const actorPos of allActors) {
      const tile = getTile(level, actorPos);
      if (tile?.kind === 'boss_node' && tile.id && !triggeredSet.has(tile.id)) {
        const reqs = tile.requiredSwitches ?? [];
        const switchesSatisfied = reqs.every((sw) => evalResult.activeSwitches.includes(sw));
        if (switchesSatisfied) {
          triggeredSet.add(tile.id);
          hitsThisTurn++;
          pushEvent('boss_hit', actorPos);
        }
      }
    }

    if (hitsThisTurn > 0) {
      nextBossState.triggeredNodes = Array.from(triggeredSet);
      nextBossState.hp = Math.max(0, nextBossState.maxHp - nextBossState.triggeredNodes.length);
      nextBossState.lastDamagedTurn = nextTurn;
      if (nextBossState.hp <= 0) {
        nextBossState.defeated = true;
        nextBossState.phase = 'IDLE';
        nextBossState.telegraphTiles = [];
        nextBossState.firingTiles = [];
        nextBossState.currentAttackLabel = 'Core Shattered';
        pushEvent('boss_defeat', level.boss.pos);
      }
    }

    // 2. Advance Boss Attack Telegraph -> Fire Cycle (if still alive and not jammed)
    if (!nextBossState.defeated && level.boss.attacks.length > 0) {
      if (isJammed) {
        nextBossState.firingTiles = [];
        nextBossState.currentAttackLabel = 'EMP Jammed';
      } else if (nextBossState.phase === 'TELEGRAPH') {
        // Fire previously telegraphed tiles this turn!
        nextBossState.phase = 'FIRING';
        nextBossState.firingTiles = nextBossState.telegraphTiles.map((p) => ({ ...p }));
        nextBossState.telegraphTiles = [];
        pushEvent('boss_fire', level.boss.pos);
      } else {
        // Transition from FIRING or IDLE -> TELEGRAPH next attack
        const nextAttackIdx = (nextBossState.attackIndex + 1) % level.boss.attacks.length;
        const atk = level.boss.attacks[nextAttackIdx];
        nextBossState.attackIndex = nextAttackIdx;
        nextBossState.phase = 'TELEGRAPH';
        nextBossState.telegraphTiles = atk.tiles.map((p) => ({ ...p }));
        nextBossState.firingTiles = [];
        nextBossState.currentAttackLabel = atk.label;
        pushEvent('boss_telegraph', level.boss.pos);
      }
    }
  }

  // Check Game Over conditions
  let status: GameState['status'] = 'PLAYING';
  let gameOverReason: string | null = null;

  // 1. Sentinel Patrol Drone collision
  for (let i = 0; i < newDrones.length; i++) {
    const drone = newDrones[i];
    const prevDrone = prevDrones[i];
    const hitSameTile = samePos(newPlayerPos, drone.pos);
    const swappedWithDrone =
      !isJammed && samePos(newPlayerPos, prevDrone.pos) && samePos(prevPlayerPos, drone.pos);
    if (hitSameTile || swappedWithDrone) {
      status = 'GAME_OVER';
      gameOverReason = 'Intercepted by a Sentinel Patrol Drone.';
      pushEvent('gameover', newPlayerPos);
      break;
    }
  }

  // 2. Active Laser Beam hit
  if (status === 'PLAYING') {
    for (const beam of newLaserBeams) {
      if (beam.active && beam.cells.some((c) => samePos(c, newPlayerPos))) {
        status = 'GAME_OVER';
        gameOverReason = 'Vaporized by a live security laser beam.';
        pushEvent('gameover', newPlayerPos);
        break;
      }
    }
  }

  // 3. Boss Active Strike hit
  if (status === 'PLAYING' && nextBossState && !nextBossState.defeated) {
    if (nextBossState.firingTiles.some((t) => samePos(t, newPlayerPos))) {
      status = 'GAME_OVER';
      gameOverReason = `Struck by ${level.boss?.name ?? 'Boss'} energy surge.`;
      pushEvent('gameover', newPlayerPos);
    }
  }

  // 4. Closed Door / Timed Gate crush
  if (status === 'PLAYING') {
    const playerTile = getTile(level, newPlayerPos);
    const key = posKey(newPlayerPos);
    if (
      (playerTile?.kind === 'door' && !evalResult.openDoorKeys.includes(key)) ||
      (playerTile?.kind === 'timed_gate' && !evalResult.openTimedGateKeys.includes(key))
    ) {
      status = 'GAME_OVER';
      gameOverReason = 'Trapped inside a closed energy barrier.';
      pushEvent('gameover', newPlayerPos);
    }
  }

  const nextStateBase: GameSnapshot = {
    turn: nextTurn,
    totalMoves: nextTotalMoves,
    loopCount: state.loopCount,
    playerPos: newPlayerPos,
    playerFacing: nextFacing,
    currentRecording: nextRecording,
    echoes: newEchoes,
    drones: newDrones,
    latchedSwitches: evalResult.latchedSwitches,
    activeSwitches: evalResult.activeSwitches,
    timedGateCounters: evalResult.timedGateCounters,
    collectedEnergy: Array.from(collectedEnergySet),
    brokenPhaseTiles: Array.from(nextBrokenPhase),
    openDoorKeys: evalResult.openDoorKeys,
    openTimedGateKeys: evalResult.openTimedGateKeys,
    jammerTurnsLeft: nextJammerTurns,
    usedJammerKeys: Array.from(usedJammerSet),
    laserBeams: newLaserBeams,
    bossState: nextBossState,
  };

  // 5. Check Victory Condition
  if (status === 'PLAYING' && samePos(newPlayerPos, level.exit) && isExitUnlocked(nextStateBase, level)) {
    status = 'VICTORY';
    pushEvent('victory', newPlayerPos);
  }

  // 6. Check Chrono Energy Depletion
  if (status === 'PLAYING' && nextTotalMoves >= level.energyLimit) {
    status = 'GAME_OVER';
    gameOverReason = 'Chrono energy depleted before reaching the exit.';
    pushEvent('gameover', newPlayerPos);
  }

  return {
    ...state,
    ...nextStateBase,
    status,
    gameOverReason,
    undoStack: nextUndoStack,
    hadGameOver: state.hadGameOver || status === 'GAME_OVER',
    blockedLaserWithEcho,
    lastEvents: events,
    eventCounter: nextEventId,
  };
}

export function triggerEchoShift(state: GameState, level: LevelDef): GameState {
  if (state.status !== 'PLAYING') return state;
  if (state.currentRecording.length === 0) return state;
  if (state.echoes.length >= level.maxEchoes) return state;

  const snapshot = createSnapshot(state);
  const nextUndoStack = [...state.undoStack, snapshot];

  const newEcho: EchoClone = {
    id: `echo-${state.echoes.length + 1}`,
    loopNumber: state.echoes.length + 1,
    moves: [...state.currentRecording],
    pos: { ...level.spawn },
    facing: 'right',
    finished: false,
    variant: state.echoes.length % 3,
  };

  const resetEchoes: EchoClone[] = [
    ...state.echoes.map((e) => ({
      ...e,
      pos: { ...level.spawn },
      facing: 'right' as Direction,
      finished: false,
    })),
    newEcho,
  ];

  const resetDrones = buildInitialDrones(level);
  const evalResult = evaluateSwitchesAndDoors(level, [level.spawn], [], {}, false);
  const resetLasers = computeLaserBeams(
    level,
    0,
    evalResult.activeSwitches,
    evalResult.openDoorKeys,
    evalResult.openTimedGateKeys,
    resetEchoes.map((e) => e.pos),
    false
  );
  const resetBoss = buildInitialBossState(level.boss);

  let nextEventId = state.eventCounter;
  const events: FxEvent[] = [{ id: nextEventId++, kind: 'echo_shift', pos: { ...level.spawn } }];

  return {
    ...state,
    turn: 0,
    loopCount: state.loopCount + 1,
    playerPos: { ...level.spawn },
    playerFacing: 'right',
    currentRecording: [],
    echoes: resetEchoes,
    drones: resetDrones,
    latchedSwitches: evalResult.latchedSwitches,
    activeSwitches: evalResult.activeSwitches,
    timedGateCounters: evalResult.timedGateCounters,
    collectedEnergy: [],
    brokenPhaseTiles: [],
    openDoorKeys: evalResult.openDoorKeys,
    openTimedGateKeys: evalResult.openTimedGateKeys,
    jammerTurnsLeft: 0,
    usedJammerKeys: [],
    laserBeams: resetLasers,
    bossState: resetBoss,
    undoStack: nextUndoStack,
    echoShiftsUsed: state.echoShiftsUsed + 1,
    lastEvents: events,
    eventCounter: nextEventId,
  };
}

export function undoLastAction(state: GameState): GameState {
  if (state.undoStack.length === 0) return state;
  const previous = state.undoStack[state.undoStack.length - 1];
  const remainingStack = state.undoStack.slice(0, -1);

  let nextEventId = state.eventCounter;
  const events: FxEvent[] = [{ id: nextEventId++, kind: 'undo', pos: { ...previous.playerPos } }];

  return {
    ...state,
    ...createSnapshot(previous),
    status: 'PLAYING',
    gameOverReason: null,
    undoStack: remainingStack,
    usedUndo: true,
    lastEvents: events,
    eventCounter: nextEventId,
  };
}

export function computeGhostTrajectories(state: GameState, level: LevelDef): GhostTrajectory[] {
  const trajectories: GhostTrajectory[] = [];

  const simulatePath = (moves: ActionMove[]): GhostStepNode[] => {
    const points: GhostStepNode[] = [{ pos: { ...level.spawn }, step: 0 }];
    let cur = { ...level.spawn };
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      const next = applyDirection(cur, m);
      const tile = getTile(level, next);
      if (tile && tile.kind !== 'wall' && tile.kind !== 'laser_emitter' && tile.kind !== 'boss_core') {
        cur = next;
        if (tile.kind === 'boost' && tile.boostDir) {
          const boosted = applyDirection(cur, tile.boostDir);
          const bt = getTile(level, boosted);
          if (bt && bt.kind !== 'wall' && bt.kind !== 'laser_emitter' && bt.kind !== 'boss_core') {
            cur = boosted;
          }
        }
        const afterTile = getTile(level, cur);
        if (afterTile?.kind === 'portal' && afterTile.pairId) {
          const partner = findPortalPartner(level, cur, afterTile.pairId);
          if (partner) cur = partner;
        }
      }
      points.push({ pos: { ...cur }, step: i + 1 });
    }
    return points;
  };

  state.echoes.forEach((echo) => {
    trajectories.push({
      id: echo.id,
      label: `Echo ${echo.loopNumber}`,
      variant: echo.variant,
      points: simulatePath(echo.moves),
    });
  });

  if (state.currentRecording.length > 0) {
    trajectories.push({
      id: 'recording-current',
      label: 'Current Loop',
      variant: 99,
      points: simulatePath(state.currentRecording),
    });
  }

  return trajectories;
}
