import { AchievementDef, AchievementId, GameSettings, GameState, LevelDef, PlayerProfile } from './types';

const STORAGE_KEY = 'echo_shift_profile_v2';
const LEGACY_KEY = 'echo_shift_profile_v1';

export const TOTAL_LEVELS = 100;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_escape',
    title: 'First Escape',
    description: 'Complete Chamber 01 and step through your first Exit Portal.',
    criteria: 'Complete Chamber 01',
  },
  {
    id: 'boss_slayer',
    title: 'Gatekeeper Down',
    description: 'Overload every Core Node and shatter your first Sector Boss.',
    criteria: 'Defeat any Sector Boss (10–100)',
  },
  {
    id: 'laser_shield',
    title: 'Phase Shield',
    description: 'Use a holographic Echo Clone to block a live security laser beam.',
    criteria: 'Block a laser beam with an Echo and clear the chamber',
  },
  {
    id: 'perfect_timing',
    title: 'Perfect Timing',
    description: 'Earn 3 stars on any chamber with Sentinel Drones, Lasers, or Timed Gates.',
    criteria: '3 stars on any timing or hazard chamber',
  },
  {
    id: 'master_of_echoes',
    title: 'Master of Echoes',
    description: 'Complete a chamber coordinating two or more simultaneous Echo Clones.',
    criteria: 'Clear any level using 2+ Echo Clones',
  },
  {
    id: 'no_mistakes',
    title: 'No Mistakes',
    description: 'Solve any Echo chamber (Chamber 04+) without Undo or Game Over.',
    criteria: 'Zero undos & zero fails on Chamber 04+',
  },
  {
    id: 'time_strategist',
    title: 'Time Strategist',
    description: 'Achieve 3-star par efficiency on at least 10 distinct chambers.',
    criteria: 'Earn 3 stars on 10+ chambers',
  },
  {
    id: 'omega_victor',
    title: 'Omega Breaker',
    description: 'Shatter OMEGA-ZERO on Chamber 50 to breach the outer singularity.',
    criteria: 'Defeat the Sector 5 Boss on Chamber 50',
  },
  {
    id: 'century_strategist',
    title: 'Century Grandmaster',
    description: 'Achieve 3-star par efficiency on at least 30 distinct chambers.',
    criteria: 'Earn 3 stars on 30+ chambers',
  },
  {
    id: 'infinity_sovereign',
    title: 'Infinity Unbound',
    description: 'Shatter INFINITY PRIME on Chamber 100 and transcend the Time Loop forever.',
    criteria: 'Defeat the Final Boss on Chamber 100',
  },
];

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  ambientEnabled: true,
  reducedMotion: false,
  showGhostPaths: true,
  unlockAllLevels: false,
  view3D: true,
};

export function createDefaultProfile(): PlayerProfile {
  return {
    unlockedLevel: 1,
    levels: {},
    achievements: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number'
          ? Math.max(1, Math.min(TOTAL_LEVELS, parsed.unlockedLevel))
          : 1,
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      },
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPlayerRank(completedCount: number, totalStars: number): {
  title: string;
  tier: number;
  nextMilestone: number;
} {
  if (completedCount >= 100 || totalStars >= 260) {
    return { title: 'Infinity Architect', tier: 6, nextMilestone: 100 };
  }
  if (completedCount >= 75 || totalStars >= 190) {
    return { title: 'Apex Chrono-Lord', tier: 5, nextMilestone: 100 };
  }
  if (completedCount >= 50 || totalStars >= 120) {
    return { title: 'Omega Commander', tier: 4, nextMilestone: 75 };
  }
  if (completedCount >= 25 || totalStars >= 60) {
    return { title: 'Phase Tactician', tier: 3, nextMilestone: 50 };
  }
  if (completedCount >= 10 || totalStars >= 20) {
    return { title: 'Loop Runner', tier: 2, nextMilestone: 25 };
  }
  return { title: 'Grid Initiate', tier: 1, nextMilestone: 10 };
}

export function recordLevelCompletion(
  profile: PlayerProfile,
  level: LevelDef,
  gameState: GameState,
  stars: number
): { nextProfile: PlayerProfile; newlyUnlocked: AchievementId[] } {
  const prevRecord = profile.levels[level.id];
  const bestMoves =
    prevRecord?.bestMoves !== null && prevRecord?.bestMoves !== undefined
      ? Math.min(prevRecord.bestMoves, gameState.totalMoves)
      : gameState.totalMoves;
  const bestStars = Math.max(prevRecord?.stars ?? 0, stars);

  const nextLevels = {
    ...profile.levels,
    [level.id]: {
      completed: true,
      bestMoves,
      stars: bestStars,
    },
  };

  const nextUnlocked = Math.min(TOTAL_LEVELS, Math.max(profile.unlockedLevel, level.id + 1));

  const owned = new Set<AchievementId>(profile.achievements);
  const newlyUnlocked: AchievementId[] = [];
  const grant = (id: AchievementId) => {
    if (!owned.has(id)) {
      owned.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (level.id === 1) {
    grant('first_escape');
  }
  if (level.boss && gameState.bossState?.defeated) {
    grant('boss_slayer');
    if (level.id === 50) {
      grant('omega_victor');
    }
    if (level.boss.isFinalBoss || level.id === 100) {
      grant('infinity_sovereign');
    }
  }
  if (gameState.blockedLaserWithEcho) {
    grant('laser_shield');
  }
  if (level.hasTimingMechanic && stars === 3) {
    grant('perfect_timing');
  }
  if (gameState.echoes.length >= 2 || (level.maxEchoes >= 2 && gameState.echoShiftsUsed >= 2)) {
    grant('master_of_echoes');
  }
  if (level.id >= 4 && !gameState.usedUndo && !gameState.hadGameOver) {
    grant('no_mistakes');
  }
  const threeStarCount = Object.values(nextLevels).filter((r) => r.stars >= 3).length;
  if (threeStarCount >= 10) {
    grant('time_strategist');
  }
  if (threeStarCount >= 30) {
    grant('century_strategist');
  }

  const nextProfile: PlayerProfile = {
    ...profile,
    unlockedLevel: nextUnlocked,
    levels: nextLevels,
    achievements: Array.from(owned),
  };

  saveProfile(nextProfile);
  return { nextProfile, newlyUnlocked };
}
