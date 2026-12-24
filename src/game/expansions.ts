import {
  AshSpellId,
  CharmId,
  NpcId,
  ResourceKey,
  SaveData,
  SkillBranchId,
  SkillNodeId,
  TraversalAbilityId,
} from './types';

export const MAX_CHARM_NOTCHES = 10;
export const MAX_NAIL_LEVEL = 5;

export interface CharmDef {
  id: CharmId;
  cost: number;
  color: string;
  accent: string;
}

export const CHARMS: CharmDef[] = [
  { id: 'longnail', cost: 2, color: '#9ab7c9', accent: '#d8edf7' },
  { id: 'quick_focus', cost: 2, color: '#e8b95b', accent: '#fff2cc' },
  { id: 'mark_of_pride', cost: 3, color: '#7ce2ff', accent: '#e0f8ff' },
  { id: 'soul_catcher', cost: 2, color: '#d4d8e0', accent: '#ffffff' },
  { id: 'thorns_of_agony', cost: 1, color: '#84b572', accent: '#d4f5c6' },
  { id: 'steady_body', cost: 1, color: '#9c8a78', accent: '#e6dcd1' },
  { id: 'fragile_strength', cost: 3, color: '#d9543f', accent: '#ffb5a8' },
  { id: 'stalwart_shell', cost: 1, color: '#7d8a9c', accent: '#d1dce8' },
  { id: 'shaman_stone', cost: 2, color: '#b56fe8', accent: '#eed6ff' },
  { id: 'grim_harvester', cost: 2, color: '#e07b38', accent: '#ffd4a3' },
];

export interface SkillNodeDef {
  id: SkillNodeId;
  branch: SkillBranchId;
  tier: 1 | 2 | 3 | 4;
  prereq?: SkillNodeId;
  spCost: number;
  ashCost: number;
  resource?: { kind: ResourceKey; amount: number };
  grantsAbility?: TraversalAbilityId;
  grantsSpell?: AshSpellId;
  color: string;
}

export const SKILL_NODES: SkillNodeDef[] = [
  // Mobility & Traversal
  {
    id: 'double_jump',
    branch: 'mobility',
    tier: 1,
    spCost: 1,
    ashCost: 120,
    grantsAbility: 'double_jump',
    color: '#e8f4fc',
  },
  {
    id: 'air_dash',
    branch: 'mobility',
    tier: 2,
    prereq: 'double_jump',
    spCost: 1,
    ashCost: 260,
    grantsAbility: 'air_dash',
    color: '#8bd3f2',
  },
  {
    id: 'ground_slam',
    branch: 'mobility',
    tier: 3,
    prereq: 'air_dash',
    spCost: 1,
    ashCost: 420,
    resource: { kind: 'boneShards', amount: 1 },
    grantsAbility: 'ground_slam',
    color: '#f5b971',
  },
  {
    id: 'shadow_step',
    branch: 'mobility',
    tier: 4,
    prereq: 'ground_slam',
    spCost: 2,
    ashCost: 650,
    resource: { kind: 'ironShards', amount: 2 },
    color: '#b894e8',
  },

  // Blade & Parry
  {
    id: 'quick_slash',
    branch: 'blade',
    tier: 1,
    spCost: 1,
    ashCost: 150,
    color: '#d8e3ed',
  },
  {
    id: 'nail_arts',
    branch: 'blade',
    tier: 2,
    prereq: 'quick_slash',
    spCost: 1,
    ashCost: 320,
    resource: { kind: 'ironShards', amount: 1 },
    color: '#f5c784',
  },
  {
    id: 'counter_deflect',
    branch: 'blade',
    tier: 3,
    prereq: 'nail_arts',
    spCost: 1,
    ashCost: 520,
    resource: { kind: 'ironShards', amount: 2 },
    color: '#a4e3be',
  },
  {
    id: 'crimson_edge',
    branch: 'blade',
    tier: 4,
    prereq: 'counter_deflect',
    spCost: 2,
    ashCost: 820,
    resource: { kind: 'cinderRelics', amount: 1 },
    color: '#e05347',
  },

  // Ash & Focus
  {
    id: 'spell_weaver',
    branch: 'focus',
    tier: 1,
    spCost: 1,
    ashCost: 160,
    grantsSpell: 'ember_burst',
    color: '#ff964f',
  },
  {
    id: 'focus_mastery',
    branch: 'focus',
    tier: 2,
    prereq: 'spell_weaver',
    spCost: 1,
    ashCost: 360,
    color: '#d29ef5',
  },
  {
    id: 'soul_vessel',
    branch: 'focus',
    tier: 3,
    prereq: 'focus_mastery',
    spCost: 1,
    ashCost: 540,
    resource: { kind: 'shrineOfferings', amount: 1 },
    grantsSpell: 'mending_focus',
    color: '#7ce2ff',
  },
  {
    id: 'phoenix_ember',
    branch: 'focus',
    tier: 4,
    prereq: 'soul_vessel',
    spCost: 2,
    ashCost: 920,
    resource: { kind: 'cinderRelics', amount: 1 },
    color: '#ffcf6e',
  },
];

export interface AshSpellDef {
  id: AshSpellId;
  focusCost: number;
  cooldownSec: number;
  hotkey: string;
  color: string;
}

export const ASH_SPELLS: AshSpellDef[] = [
  { id: 'vengeful_wave', focusCost: 30, cooldownSec: 2.2, hotkey: '1', color: '#f5b971' },
  { id: 'ember_burst', focusCost: 42, cooldownSec: 4.5, hotkey: '2', color: '#ff6e42' },
  { id: 'mending_focus', focusCost: 48, cooldownSec: 6.0, hotkey: '3', color: '#7ce2ff' },
];

export interface NpcPlacementDef {
  id: NpcId;
  roomId: string;
  x: number;
  y: number;
  cloakColor: string;
  accentColor: string;
  role: 'blacksmith' | 'merchant' | 'pilgrim' | 'keeper';
}

export const WORLD_NPCS: NpcPlacementDef[] = [
  {
    id: 'vorr',
    roomId: 'courtyard_shrine',
    x: -360,
    y: 0,
    cloakColor: '#5c3224',
    accentColor: '#f5a641',
    role: 'blacksmith',
  },
  {
    id: 'aldric',
    roomId: 'courtyard_gate',
    x: -410,
    y: 0,
    cloakColor: '#2d3b4d',
    accentColor: '#9ed2f0',
    role: 'pilgrim',
  },
  {
    id: 'mirel',
    roomId: 'crypt_shrine',
    x: 340,
    y: 0,
    cloakColor: '#3e2d4a',
    accentColor: '#e8c682',
    role: 'merchant',
  },
  {
    id: 'elara',
    roomId: 'frost_shrine',
    x: -340,
    y: 0,
    cloakColor: '#2b4754',
    accentColor: '#7ce2ff',
    role: 'keeper',
  },
];

export interface NailForgeStep {
  level: number;
  ashCost: number;
  ironCost: number;
  relicCost: number;
  offeringCost: number;
  damageMult: number;
}

export const NAIL_FORGE_STEPS: NailForgeStep[] = [
  { level: 1, ashCost: 220, ironCost: 1, relicCost: 0, offeringCost: 0, damageMult: 1.12 },
  { level: 2, ashCost: 480, ironCost: 2, relicCost: 0, offeringCost: 0, damageMult: 1.24 },
  { level: 3, ashCost: 850, ironCost: 3, relicCost: 1, offeringCost: 0, damageMult: 1.38 },
  { level: 4, ashCost: 1400, ironCost: 4, relicCost: 2, offeringCost: 0, damageMult: 1.54 },
  { level: 5, ashCost: 2200, ironCost: 5, relicCost: 2, offeringCost: 1, damageMult: 1.72 },
];

export function getNailForgeDamageMult(nailLevel: number): number {
  if (nailLevel <= 0) return 1;
  const found = NAIL_FORGE_STEPS.find((s) => s.level === nailLevel);
  return found ? found.damageMult : 1 + Math.min(MAX_NAIL_LEVEL, nailLevel) * 0.14;
}

export interface MerchantWareDef {
  id: string;
  kind: 'notch' | 'charm' | 'spell' | 'token' | 'offering' | 'skill_point';
  ashCost: number;
  resource?: { kind: ResourceKey; amount: number };
  charmId?: CharmId;
  spellId?: AshSpellId;
  oneTime: boolean;
}

export const MERCHANT_WARES: MerchantWareDef[] = [
  { id: 'merch_notch_1', kind: 'notch', ashCost: 450, oneTime: true },
  {
    id: 'merch_notch_2',
    kind: 'notch',
    ashCost: 1100,
    resource: { kind: 'ironShards', amount: 2 },
    oneTime: true,
  },
  {
    id: 'merch_notch_3',
    kind: 'notch',
    ashCost: 1950,
    resource: { kind: 'shrineOfferings', amount: 1 },
    oneTime: true,
  },
  { id: 'merch_charm_longnail', kind: 'charm', charmId: 'longnail', ashCost: 340, oneTime: true },
  {
    id: 'merch_charm_soul',
    kind: 'charm',
    charmId: 'soul_catcher',
    ashCost: 420,
    oneTime: true,
  },
  {
    id: 'merch_charm_shell',
    kind: 'charm',
    charmId: 'stalwart_shell',
    ashCost: 380,
    oneTime: true,
  },
  {
    id: 'merch_charm_fragile',
    kind: 'charm',
    charmId: 'fragile_strength',
    ashCost: 920,
    resource: { kind: 'boneShards', amount: 2 },
    oneTime: true,
  },
  {
    id: 'merch_spell_burst',
    kind: 'spell',
    spellId: 'ember_burst',
    ashCost: 500,
    oneTime: true,
  },
  {
    id: 'merch_spell_mend',
    kind: 'spell',
    spellId: 'mending_focus',
    ashCost: 680,
    resource: { kind: 'shrineOfferings', amount: 1 },
    oneTime: true,
  },
  { id: 'merch_skill_pt', kind: 'skill_point', ashCost: 550, oneTime: false },
  { id: 'merch_token', kind: 'token', ashCost: 750, oneTime: false },
];

export function getCharmUsedNotches(equipped: CharmId[]): number {
  return equipped.reduce((acc, id) => {
    const def = CHARMS.find((c) => c.id === id);
    return acc + (def ? def.cost : 0);
  }, 0);
}

export function canEquipCharm(save: SaveData, charmId: CharmId): boolean {
  if (!save.unlockedCharms.includes(charmId)) return false;
  if (save.equippedCharms.includes(charmId)) return true;
  const def = CHARMS.find((c) => c.id === charmId);
  if (!def) return false;
  return getCharmUsedNotches(save.equippedCharms) + def.cost <= save.charmNotches;
}

export function canUnlockSkillNode(save: SaveData, node: SkillNodeDef): boolean {
  if (save.skillNodes.includes(node.id)) return false;
  if (node.prereq && !save.skillNodes.includes(node.prereq)) return false;
  if (save.skillPoints < node.spCost) return false;
  if (save.embers < node.ashCost) return false;
  if (node.resource && save.resources[node.resource.kind] < node.resource.amount) return false;
  return true;
}

export function getMaxFocus(save: SaveData): number {
  return save.skillNodes.includes('soul_vessel') ? 130 : 100;
}

export function getNgPlusModifiers(cycle: number): {
  hpMult: number;
  damageMult: number;
  rewardMult: number;
} {
  const c = Math.max(0, Math.floor(cycle));
  return {
    hpMult: 1 + c * 0.45,
    damageMult: 1 + c * 0.22,
    rewardMult: 1 + c * 0.65,
  };
}

export function getNpcsInRoom(roomId: string): NpcPlacementDef[] {
  return WORLD_NPCS.filter((n) => n.roomId === roomId);
}

export function getCharmDef(id: CharmId): CharmDef {
  return CHARMS.find((c) => c.id === id) ?? CHARMS[0];
}

export interface SecretPickupDef {
  id: string;
  roomId: string;
  x: number;
  y: number;
  hiddenBehindWallId: string;
  kind: 'charm' | 'notch';
  charmId?: CharmId;
  notchAmount?: number;
}

export const SECRET_PICKUPS: SecretPickupDef[] = [
  {
    id: 'sec_charm_quick_focus',
    roomId: 'courtyard_cloister',
    x: 0,
    y: -14,
    hiddenBehindWallId: 'floor_c_cloister',
    kind: 'charm',
    charmId: 'quick_focus',
  },
  {
    id: 'sec_charm_steady_body',
    roomId: 'crypt_mire',
    x: 0,
    y: -14,
    hiddenBehindWallId: 'floor_cr_mire',
    kind: 'charm',
    charmId: 'steady_body',
  },
  {
    id: 'sec_charm_mark_pride',
    roomId: 'frost_gallery',
    x: 20,
    y: -14,
    hiddenBehindWallId: 'floor_fr_gallery',
    kind: 'charm',
    charmId: 'mark_of_pride',
  },
  {
    id: 'sec_charm_shaman',
    roomId: 'foundry_bridge',
    x: 0,
    y: -14,
    hiddenBehindWallId: 'floor_fo_bridge',
    kind: 'charm',
    charmId: 'shaman_stone',
  },
  {
    id: 'sec_charm_harvester',
    roomId: 'abyss_vault',
    x: 0,
    y: -14,
    hiddenBehindWallId: 'floor_ab_vault',
    kind: 'charm',
    charmId: 'grim_harvester',
  },
  {
    id: 'sec_notch_crown',
    roomId: 'crown_bridge',
    x: 10,
    y: -14,
    hiddenBehindWallId: 'floor_cw_bridge',
    kind: 'notch',
    notchAmount: 1,
  },
];

export function getSecretPickupsInRoom(roomId: string): SecretPickupDef[] {
  return SECRET_PICKUPS.filter((s) => s.roomId === roomId);
}

export interface NpcQuestStatus {
  stage: number;
  maxStage: number;
  completed: boolean;
  readyToClaim: boolean;
  progressLabel: string;
}

export function getNpcQuestStatus(save: SaveData, npcId: NpcId): NpcQuestStatus {
  const stage = save.npcProgress[npcId] ?? 0;
  if (npcId === 'vorr') {
    const slainWarden = save.defeatedBosses.includes('warden');
    const walls = save.brokenWalls.length;
    const done = stage >= 1;
    const ready = !done && slainWarden && walls >= 2;
    return {
      stage,
      maxStage: 1,
      completed: done,
      readyToClaim: ready,
      progressLabel: `${slainWarden ? 1 : 0}/1 · ${Math.min(2, walls)}/2`,
    };
  }
  if (npcId === 'mirel') {
    const chests = save.openedChests.length;
    const done = stage >= 1;
    const ready = !done && chests >= 5;
    return {
      stage,
      maxStage: 1,
      completed: done,
      readyToClaim: ready,
      progressLabel: `${Math.min(5, chests)}/5`,
    };
  }
  if (npcId === 'aldric') {
    const targets = ['bellkeeper', 'catacomb', 'abysslord'] as const;
    const done = stage >= 3;
    const nextBoss = stage < 3 ? targets[stage] : null;
    const ready = Boolean(nextBoss && save.defeatedBosses.includes(nextBoss));
    return {
      stage,
      maxStage: 3,
      completed: done,
      readyToClaim: ready,
      progressLabel: `${Math.min(3, stage)}/3`,
    };
  }
  // elara
  const shrines = save.discoveredShrines.length;
  const done = stage >= 2;
  const req = stage === 0 ? 3 : 6;
  const ready = !done && shrines >= req;
  return {
    stage,
    maxStage: 2,
    completed: done,
    readyToClaim: ready,
    progressLabel: `${Math.min(req, shrines)}/${req}`,
  };
}

