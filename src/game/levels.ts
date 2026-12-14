import { SECTORS } from './levelBuilder';
import { SECTOR_1_LEVELS } from './sectors/sector1';
import { SECTOR_2_LEVELS } from './sectors/sector2';
import { SECTOR_3_LEVELS } from './sectors/sector3';
import { SECTOR_4_LEVELS } from './sectors/sector4';
import { SECTOR_5_LEVELS } from './sectors/sector5';
import { LevelDef } from './types';

export { SECTORS };

export const LEVELS: LevelDef[] = [
  ...SECTOR_1_LEVELS,
  ...SECTOR_2_LEVELS,
  ...SECTOR_3_LEVELS,
  ...SECTOR_4_LEVELS,
  ...SECTOR_5_LEVELS,
];
