import { SECTORS } from './levelBuilder';
import { SECTOR_1_LEVELS } from './sectors/sector1';
import { SECTOR_2_LEVELS } from './sectors/sector2';
import { SECTOR_3_LEVELS } from './sectors/sector3';
import { SECTOR_4_LEVELS } from './sectors/sector4';
import { SECTOR_5_LEVELS } from './sectors/sector5';
import { SECTOR_6_LEVELS } from './sectors/sector6';
import { SECTOR_7_LEVELS } from './sectors/sector7';
import { SECTOR_8_LEVELS } from './sectors/sector8';
import { SECTOR_9_LEVELS } from './sectors/sector9';
import { SECTOR_10_LEVELS } from './sectors/sector10';
import { LevelDef } from './types';

export { SECTORS };

export const LEVELS: LevelDef[] = [
  ...SECTOR_1_LEVELS,
  ...SECTOR_2_LEVELS,
  ...SECTOR_3_LEVELS,
  ...SECTOR_4_LEVELS,
  ...SECTOR_5_LEVELS,
  ...SECTOR_6_LEVELS,
  ...SECTOR_7_LEVELS,
  ...SECTOR_8_LEVELS,
  ...SECTOR_9_LEVELS,
  ...SECTOR_10_LEVELS,
];
