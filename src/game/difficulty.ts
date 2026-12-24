import { DifficultyConfig, DifficultyId } from './types';

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  {
    id: 'pilgrim',
    hpMult: 0.68,
    damageMult: 0.65,
    aggressionMult: 0.85,
    telegraphMult: 1.32,
    dropMult: 1.25,
    deathAshLossPct: 0,
    badgeColor: '#7bd39c',
  },
  {
    id: 'penitent',
    hpMult: 1.0,
    damageMult: 1.0,
    aggressionMult: 1.0,
    telegraphMult: 1.0,
    dropMult: 1.0,
    deathAshLossPct: 0.25,
    badgeColor: '#d99b4c',
  },
  {
    id: 'zealot',
    hpMult: 1.32,
    damageMult: 1.32,
    aggressionMult: 1.15,
    telegraphMult: 0.88,
    dropMult: 1.22,
    deathAshLossPct: 0.6,
    badgeColor: '#d45a2a',
  },
  {
    id: 'torment',
    hpMult: 1.68,
    damageMult: 1.65,
    aggressionMult: 1.26,
    telegraphMult: 0.78,
    dropMult: 1.5,
    deathAshLossPct: 1.0,
    badgeColor: '#d13d4c',
  },
];

export const DIFFICULTY_ORDER: Record<DifficultyId, number> = {
  pilgrim: 0,
  penitent: 1,
  zealot: 2,
  torment: 3,
};

export function getDifficultyConfig(id: DifficultyId): DifficultyConfig {
  return DIFFICULTY_LIST.find((d) => d.id === id) ?? DIFFICULTY_LIST[1];
}

export function isDifficultyLower(next: DifficultyId, current: DifficultyId): boolean {
  return DIFFICULTY_ORDER[next] < DIFFICULTY_ORDER[current];
}
