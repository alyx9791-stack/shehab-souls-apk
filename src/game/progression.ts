import {
  BuffKind,
  CharacterSkinDef,
  CharacterSkinId,
  QuestId,
  SaveData,
  SwordQuestDef,
  SwordSkinDef,
  SwordSkinId,
  WorldChestDef,
} from './types';

export const MAX_LEVEL = 50;

/** Smooth RPG XP curve: fast early levels (1→5), steady mid-game (~25–30), rewarding endgame. */
export function getXpForLevel(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return Math.round(90 + (level - 1) * 65 + Math.pow(level - 1, 1.55) * 18);
}

export function getLevelBonusHp(level: number): number {
  return Math.max(0, level - 1) * 8;
}

export function getLevelBonusStamina(level: number): number {
  return Math.max(0, level - 1) * 3;
}

export function getLevelBonusDamageMult(level: number): number {
  return 1 + Math.max(0, level - 1) * 0.03;
}

export function computeLevelGain(
  currentLevel: number,
  currentXp: number,
  xpGain: number
): { level: number; xp: number; levelsGained: number } {
  let lvl = Math.max(1, Math.min(MAX_LEVEL, currentLevel));
  let xp = Math.max(0, currentXp) + Math.max(0, Math.round(xpGain));
  let gained = 0;

  while (lvl < MAX_LEVEL) {
    const req = getXpForLevel(lvl);
    if (xp >= req) {
      xp -= req;
      lvl += 1;
      gained += 1;
    } else {
      break;
    }
  }
  if (lvl >= MAX_LEVEL) xp = 0;
  return { level: lvl, xp, levelsGained: gained };
}

export const BUFF_META: Record<BuffKind, { durationSec: number; color: string }> = {
  might: { durationSec: 45, color: '#f07154' },
  haste: { durationSec: 45, color: '#6fd9a4' },
  ward: { durationSec: 45, color: '#79c2f0' },
};

// ==================== 17 DISTINCT CHARACTER SKINS ====================
export const CHARACTER_SKINS: CharacterSkinDef[] = [
  {
    id: 'eclipse_knight',
    helmStyle: 'eclipse_ridged',
    cloakStyle: 'tattered',
    armorColor: '#525c6b',
    trimColor: '#9fb4ce',
    cloakColor: '#162742',
    cloakAccent: '#0c1629',
    eyeColor: '#7dd3fc',
    trailColor: '#38bdf8',
    particleColor: '#67e8f9',
    unlockKind: 'default',
    evolvableStarter: true,
  },
  {
    id: 'ash_knight',
    helmStyle: 'hood_visor',
    cloakStyle: 'tattered',
    armorColor: '#3a342e',
    trimColor: '#c9a66b',
    cloakColor: '#69221d',
    cloakAccent: '#3d120f',
    eyeColor: '#fff2cc',
    trailColor: '#d99b4c',
    particleColor: '#f5b971',
    unlockKind: 'default',
  },
  {
    id: 'penitent_iron',
    helmStyle: 'capirote',
    cloakStyle: 'split',
    armorColor: '#525861',
    trimColor: '#b8c4cf',
    cloakColor: '#5c1820',
    cloakAccent: '#2e0b0f',
    eyeColor: '#f5d29c',
    trailColor: '#a3b3c2',
    particleColor: '#d8e3ed',
    unlockKind: 'level',
    unlockValue: 3,
  },
  {
    id: 'pale_vessel',
    helmStyle: 'horned_mask',
    cloakStyle: 'wing_cape',
    armorColor: '#23252d',
    trimColor: '#eef2f6',
    cloakColor: '#3e4454',
    cloakAccent: '#1f232d',
    eyeColor: '#ffffff',
    trailColor: '#dce8f5',
    particleColor: '#f0f7ff',
    unlockKind: 'token',
    unlockValue: 1,
  },
  {
    id: 'crimson_martyr',
    helmStyle: 'crown_spires',
    cloakStyle: 'flowing_royal',
    armorColor: '#2c1719',
    trimColor: '#d48c57',
    cloakColor: '#9c1c28',
    cloakAccent: '#4a0b11',
    eyeColor: '#ff9e85',
    trailColor: '#e0484f',
    particleColor: '#ff7070',
    unlockKind: 'ash_shards',
    unlockAsh: 900,
    unlockResource: 'boneShards',
    unlockResourceAmount: 4,
  },
  {
    id: 'frost_oracle',
    helmStyle: 'halo_veil',
    cloakStyle: 'mantle',
    armorColor: '#233340',
    trimColor: '#a4d5eb',
    cloakColor: '#34637d',
    cloakAccent: '#162f3d',
    eyeColor: '#aef0ff',
    trailColor: '#75ccf0',
    particleColor: '#c9f3ff',
    unlockKind: 'token',
    unlockValue: 2,
  },
  {
    id: 'gilded_seraph',
    helmStyle: 'seraph_wings',
    cloakStyle: 'wing_cape',
    armorColor: '#45351f',
    trimColor: '#f0cc75',
    cloakColor: '#d9d0bd',
    cloakAccent: '#8c7d62',
    eyeColor: '#fff8d4',
    trailColor: '#f5d273',
    particleColor: '#ffe9a6',
    unlockKind: 'level',
    unlockValue: 8,
  },
  {
    id: 'plague_warden',
    helmStyle: 'plague_beak',
    cloakStyle: 'tattered',
    armorColor: '#262e29',
    trimColor: '#8ba88e',
    cloakColor: '#2b4032',
    cloakAccent: '#162119',
    eyeColor: '#9cf5a4',
    trailColor: '#69b879',
    particleColor: '#92e0a1',
    unlockKind: 'ash_shards',
    unlockAsh: 1100,
    unlockResource: 'ironShards',
    unlockResourceAmount: 4,
  },
  {
    id: 'abyss_wraith',
    helmStyle: 'void_hood',
    cloakStyle: 'shadow_wisps',
    armorColor: '#1b1424',
    trimColor: '#9d74c7',
    cloakColor: '#331e4a',
    cloakAccent: '#140a21',
    eyeColor: '#e2a3ff',
    trailColor: '#9d5ce6',
    particleColor: '#cc99ff',
    unlockKind: 'token',
    unlockValue: 2,
  },
  {
    id: 'bone_reaper',
    helmStyle: 'skull_visage',
    cloakStyle: 'split',
    armorColor: '#2b2824',
    trimColor: '#e3dbc8',
    cloakColor: '#23201c',
    cloakAccent: '#453e35',
    eyeColor: '#7ce8c8',
    trailColor: '#cfc5b0',
    particleColor: '#f0eadb',
    unlockKind: 'level',
    unlockValue: 12,
  },
  {
    id: 'thorn_acolyte',
    helmStyle: 'thorn_wreath',
    cloakStyle: 'mantle',
    armorColor: '#29221d',
    trimColor: '#b59469',
    cloakColor: '#4f3a25',
    cloakAccent: '#21170d',
    eyeColor: '#f2b866',
    trailColor: '#b38b4f',
    particleColor: '#d9b277',
    unlockKind: 'chests',
    unlockValue: 6,
  },
  {
    id: 'sun_emperor',
    helmStyle: 'solar_halo',
    cloakStyle: 'flowing_royal',
    armorColor: '#422c14',
    trimColor: '#f5be4f',
    cloakColor: '#b54d1b',
    cloakAccent: '#5e2007',
    eyeColor: '#fff5bf',
    trailColor: '#ffae42',
    particleColor: '#ffd47a',
    unlockKind: 'level',
    unlockValue: 18,
  },
  {
    id: 'pyre_sovereign',
    helmStyle: 'ember_crown',
    cloakStyle: 'shadow_wisps',
    armorColor: '#1f1512',
    trimColor: '#ff8a47',
    cloakColor: '#781d14',
    cloakAccent: '#2e0704',
    eyeColor: '#ffea80',
    trailColor: '#ff5e2b',
    particleColor: '#ffad5c',
    unlockKind: 'bosses',
    unlockValue: 20,
  },
  {
    id: 'shehab_owner',
    helmStyle: 'blocky_owner',
    cloakStyle: 'flowing_royal',
    armorColor: '#3d2616',
    trimColor: '#e0a96d',
    cloakColor: '#45220f',
    cloakAccent: '#211007',
    eyeColor: '#ffffff',
    trailColor: '#f5be4f',
    particleColor: '#ffd47a',
    unlockKind: 'default',
    owner_only: true,
    portraitUrl: '/assets/aistudio/1798083375776_182c1654.png',
  },
  {
    id: 'anwar_abu_ras',
    helmStyle: 'oversized_iron_head',
    cloakStyle: 'tattered',
    armorColor: '#262426',
    trimColor: '#c99346',
    cloakColor: '#5c1a16',
    cloakAccent: '#240a09',
    eyeColor: '#ffae42',
    trailColor: '#f59e3d',
    particleColor: '#ffbe66',
    unlockKind: 'ash_shards',
    unlockAsh: 3500,
    unlockResource: 'cinderRelics',
    unlockResourceAmount: 3,
    isPaid: true,
    noSword: true,
    combatStyle: 'headbutt',
  },
  {
    id: 'adem_tichach',
    helmStyle: 'athlete_miasma',
    cloakStyle: 'tattered',
    armorColor: '#2a3749',
    trimColor: '#8d9fb4',
    cloakColor: '#1f262e',
    cloakAccent: '#13181e',
    eyeColor: '#d9f99d',
    trailColor: '#a3e635',
    particleColor: '#bef264',
    unlockKind: 'ash_shards',
    unlockAsh: 4000,
    unlockResource: 'cinderRelics',
    unlockResourceAmount: 4,
    isPaid: true,
    noSword: true,
    combatStyle: 'kick_gas',
    portraitUrl: '/assets/aistudio/1798116997615_4403611a.jpg',
  },
  {
    id: 'mohamed_el_muadal',
    helmStyle: 'brawler_cap',
    cloakStyle: 'tattered',
    armorColor: '#2c2f36',
    trimColor: '#c98b49',
    cloakColor: '#2e160c',
    cloakAccent: '#140905',
    eyeColor: '#ffbe66',
    trailColor: '#f59e0b',
    particleColor: '#ff8c3a',
    unlockKind: 'ash_shards',
    unlockAsh: 4500,
    unlockResource: 'cinderRelics',
    unlockResourceAmount: 4,
    isPaid: true,
    noSword: true,
    combatStyle: 'boxing',
    portraitUrl: '/assets/aistudio/1798137127881_c718bb5e.jpg',
  },
];

// ==================== 12 DISTINCT SWORD / BLADE SKINS ====================
export const SWORD_SKINS: SwordSkinDef[] = [
  {
    id: 'eclipse_greatsword',
    bladeStyle: 'cracked_greatsword',
    bladeColor: '#7b8798',
    hiltColor: '#1f2937',
    arcColor: '#38bdf8',
    coreColor: '#e0f2fe',
    sparkColor: '#67e8f9',
    minLevel: 1,
  },
  {
    id: 'pilgrim_nail',
    bladeStyle: 'nail',
    bladeColor: '#d8d4cc',
    hiltColor: '#7d684a',
    arcColor: '#ebe5da',
    coreColor: '#ffffff',
    sparkColor: '#f5e1bf',
    minLevel: 1,
  },
  {
    id: 'iron_cleaver',
    bladeStyle: 'cleaver',
    bladeColor: '#aeb9c4',
    hiltColor: '#4d463f',
    arcColor: '#b8d0e3',
    coreColor: '#f0f8ff',
    sparkColor: '#dceeff',
    minLevel: 2,
    questId: 'q_slay_12',
  },
  {
    id: 'verdigris_fang',
    bladeStyle: 'curved',
    bladeColor: '#8ec499',
    hiltColor: '#3f4f40',
    arcColor: '#69c987',
    coreColor: '#e2ffeb',
    sparkColor: '#82eba1',
    minLevel: 4,
    questId: 'q_chests_4',
  },
  {
    id: 'frost_needle',
    bladeStyle: 'rapier',
    bladeColor: '#bfeaff',
    hiltColor: '#4b6878',
    arcColor: '#6ecdf7',
    coreColor: '#f2fcff',
    sparkColor: '#9ee6ff',
    minLevel: 6,
    questId: 'q_parry_12',
  },
  {
    id: 'gilded_rapier',
    bladeStyle: 'greatsword',
    bladeColor: '#f0cf78',
    hiltColor: '#6e501f',
    arcColor: '#e8b94d',
    coreColor: '#fff9e0',
    sparkColor: '#ffe18c',
    minLevel: 8,
    questId: 'q_boss_5',
  },
  {
    id: 'blood_reaver',
    bladeStyle: 'serrated',
    bladeColor: '#c9404b',
    hiltColor: '#2e1618',
    arcColor: '#e03647',
    coreColor: '#ffe3e6',
    sparkColor: '#ff707c',
    minLevel: 10,
    questId: 'q_boss_no_heal',
  },
  {
    id: 'thorn_lance',
    bladeStyle: 'halberd',
    bladeColor: '#c7a474',
    hiltColor: '#403121',
    arcColor: '#d9a45b',
    coreColor: '#fff2d6',
    sparkColor: '#f2c47c',
    minLevel: 12,
    questId: 'q_secrets_5',
  },
  {
    id: 'void_scythe',
    bladeStyle: 'scythe',
    bladeColor: '#a674d6',
    hiltColor: '#20132e',
    arcColor: '#9b52e0',
    coreColor: '#f5e8ff',
    sparkColor: '#cf9cff',
    minLevel: 15,
    questId: 'q_speed_boss',
  },
  {
    id: 'sun_greatsword',
    bladeStyle: 'flamberge',
    bladeColor: '#ffba52',
    hiltColor: '#5c2c0e',
    arcColor: '#ff962e',
    coreColor: '#fff8db',
    sparkColor: '#ffd46e',
    minLevel: 18,
    questId: 'q_boss_no_hit',
  },
  {
    id: 'cinder_sovereign',
    bladeStyle: 'flamberge',
    bladeColor: '#ff6d3b',
    hiltColor: '#2b0f0a',
    arcColor: '#ff4719',
    coreColor: '#fff1cc',
    sparkColor: '#ffa84a',
    minLevel: 22,
    questId: 'q_boss_15',
  },
  {
    id: 'minecraft_blade',
    bladeStyle: 'minecraft_pixel',
    bladeColor: '#22d3ee',
    hiltColor: '#451a03',
    arcColor: '#06b6d4',
    coreColor: '#e0f2fe',
    sparkColor: '#67e8f9',
    minLevel: 1,
    owner_only: true,
  },
];

// ==================== 10 BLADE QUESTS ====================
export const SWORD_QUESTS: SwordQuestDef[] = [
  {
    id: 'q_slay_12',
    swordReward: 'iron_cleaver',
    minLevel: 2,
    target: 12,
    metric: 'enemies_slain',
    xpReward: 160,
    ashReward: 220,
  },
  {
    id: 'q_chests_4',
    swordReward: 'verdigris_fang',
    minLevel: 4,
    target: 4,
    metric: 'chests_opened',
    xpReward: 220,
    ashReward: 320,
  },
  {
    id: 'q_parry_12',
    swordReward: 'frost_needle',
    minLevel: 6,
    target: 12,
    metric: 'parries',
    xpReward: 260,
    ashReward: 400,
  },
  {
    id: 'q_boss_5',
    swordReward: 'gilded_rapier',
    minLevel: 8,
    target: 5,
    metric: 'bosses_defeated',
    xpReward: 360,
    ashReward: 550,
  },
  {
    id: 'q_boss_no_heal',
    swordReward: 'blood_reaver',
    minLevel: 10,
    target: 1,
    metric: 'boss_no_heal',
    xpReward: 420,
    ashReward: 650,
  },
  {
    id: 'q_secrets_5',
    swordReward: 'thorn_lance',
    minLevel: 12,
    target: 5,
    metric: 'secrets_found',
    xpReward: 480,
    ashReward: 750,
  },
  {
    id: 'q_speed_boss',
    swordReward: 'void_scythe',
    minLevel: 15,
    target: 1,
    metric: 'boss_speed',
    xpReward: 560,
    ashReward: 900,
  },
  {
    id: 'q_boss_no_hit',
    swordReward: 'sun_greatsword',
    minLevel: 18,
    target: 1,
    metric: 'boss_no_hit',
    xpReward: 750,
    ashReward: 1200,
  },
  {
    id: 'q_boss_15',
    swordReward: 'cinder_sovereign',
    minLevel: 22,
    target: 15,
    metric: 'bosses_defeated',
    xpReward: 1100,
    ashReward: 1800,
  },
  {
    id: 'q_ripostes_10',
    minLevel: 5,
    target: 10,
    metric: 'ripostes',
    xpReward: 340,
    ashReward: 500,
    tokenReward: 1,
  },
];

// ==================== 18 WORLD TREASURE CHESTS ====================
export const WORLD_CHESTS: WorldChestDef[] = [
  // Region 1: Ashen Courtyard
  {
    id: 'ch_c_shrine',
    roomId: 'courtyard_shrine',
    x: 260,
    y: 0,
    rarity: 'common',
    loot: { ash: 120, xp: 60, resource: { kind: 'boneShards', amount: 2 }, flaskRefill: 1 },
  },
  {
    id: 'ch_c_gate',
    roomId: 'courtyard_gate',
    x: 340,
    y: 0,
    rarity: 'rare',
    hiddenBehindWallId: 'wall_c_gate',
    loot: { ash: 220, xp: 110, buff: 'might', skinToken: 1 },
  },
  {
    id: 'ch_c_cloister',
    roomId: 'courtyard_cloister',
    x: -340,
    y: 0,
    rarity: 'rare',
    hiddenBehindWallId: 'wall_c_cloister',
    loot: { ash: 240, xp: 120, resource: { kind: 'ironShards', amount: 2 }, skinToken: 1 },
  },
  {
    id: 'ch_c_post_b5',
    roomId: 'courtyard_b5',
    x: 360,
    y: 0,
    rarity: 'epic',
    loot: { ash: 380, xp: 180, resource: { kind: 'shrineOfferings', amount: 1 }, buff: 'ward', skinToken: 1 },
  },
  // Region 2: Bee Catacombs
  {
    id: 'ch_cr_nave',
    roomId: 'crypt_shrine',
    x: -310,
    y: 0,
    rarity: 'common',
    loot: { ash: 240, xp: 110, resource: { kind: 'boneShards', amount: 3 }, flaskRefill: 1 },
  },
  {
    id: 'ch_cr_oss',
    roomId: 'crypt_ossuary',
    x: 650,
    y: 0,
    rarity: 'rare',
    hiddenBehindWallId: 'wall_cr_oss',
    loot: { ash: 360, xp: 165, resource: { kind: 'cinderRelics', amount: 1 }, buff: 'haste', skinToken: 1 },
  },
  {
    id: 'ch_cr_post_b5',
    roomId: 'crypt_b5',
    x: -360,
    y: 0,
    rarity: 'epic',
    loot: { ash: 520, xp: 240, resource: { kind: 'shrineOfferings', amount: 1 }, skinToken: 1 },
  },
  // Region 3: Frostveil Sanctum
  {
    id: 'ch_fr_shrine',
    roomId: 'frost_shrine',
    x: -240,
    y: 0,
    rarity: 'common',
    loot: { ash: 320, xp: 150, resource: { kind: 'ironShards', amount: 3 }, buff: 'ward' },
  },
  {
    id: 'ch_fr_nave',
    roomId: 'frost_nave',
    x: 390,
    y: 0,
    rarity: 'rare',
    hiddenBehindWallId: 'wall_f_nave',
    loot: { ash: 480, xp: 210, resource: { kind: 'cinderRelics', amount: 1 }, skinToken: 1 },
  },
  {
    id: 'ch_fr_post_b5',
    roomId: 'frost_b5',
    x: 360,
    y: 0,
    rarity: 'epic',
    loot: { ash: 680, xp: 300, resource: { kind: 'shrineOfferings', amount: 2 }, buff: 'might' },
  },
  // Region 4: Gilded Foundry
  {
    id: 'ch_fo_shrine',
    roomId: 'foundry_shrine',
    x: 240,
    y: 0,
    rarity: 'common',
    loot: { ash: 420, xp: 190, resource: { kind: 'ironShards', amount: 4 }, flaskRefill: 2 },
  },
  {
    id: 'ch_fo_fur',
    roomId: 'foundry_furnace',
    x: -370,
    y: 0,
    rarity: 'rare',
    hiddenBehindWallId: 'wall_fo_fur',
    loot: { ash: 620, xp: 260, resource: { kind: 'cinderRelics', amount: 2 }, skinToken: 1 },
  },
  {
    id: 'ch_fo_post_b5',
    roomId: 'foundry_b5',
    x: 370,
    y: 0,
    rarity: 'epic',
    loot: { ash: 850, xp: 350, resource: { kind: 'shrineOfferings', amount: 2 }, buff: 'haste' },
  },
  // Region 5: Abyssal Reliquary
  {
    id: 'ch_ab_shrine',
    roomId: 'abyss_shrine',
    x: -240,
    y: 0,
    rarity: 'rare',
    loot: { ash: 580, xp: 240, resource: { kind: 'boneShards', amount: 4 }, buff: 'ward' },
  },
  {
    id: 'ch_ab_cl',
    roomId: 'abyss_cloister',
    x: 360,
    y: 0,
    rarity: 'epic',
    hiddenBehindWallId: 'wall_ab_cl',
    loot: { ash: 820, xp: 340, resource: { kind: 'cinderRelics', amount: 2 }, skinToken: 1 },
  },
  {
    id: 'ch_ab_post_b5',
    roomId: 'abyss_b5',
    x: -360,
    y: 0,
    rarity: 'epic',
    loot: { ash: 1050, xp: 420, resource: { kind: 'shrineOfferings', amount: 2 }, buff: 'might' },
  },
  // Region 6: Crown of Ash
  {
    id: 'ch_cw_st',
    roomId: 'crown_stair',
    x: 340,
    y: 0,
    rarity: 'epic',
    hiddenBehindWallId: 'wall_cw_st',
    loot: { ash: 980, xp: 390, resource: { kind: 'cinderRelics', amount: 2 }, skinToken: 1 },
  },
  {
    id: 'ch_cw_shrine',
    roomId: 'crown_shrine',
    x: 240,
    y: 0,
    rarity: 'epic',
    loot: { ash: 1200, xp: 450, resource: { kind: 'shrineOfferings', amount: 2 }, buff: 'ward', flaskRefill: 2 },
  },
];

// ==================== HELPERS ====================
export function getCharacterSkin(id: CharacterSkinId): CharacterSkinDef {
  return CHARACTER_SKINS.find((s) => s.id === id) ?? CHARACTER_SKINS[0];
}

export function isHeadbuttOnlySkin(id: CharacterSkinId): boolean {
  const skin = getCharacterSkin(id);
  return skin.combatStyle === 'headbutt' || (Boolean(skin.noSword) && !skin.combatStyle);
}

export function isKickGasSkin(id: CharacterSkinId): boolean {
  return getCharacterSkin(id).combatStyle === 'kick_gas';
}

export function isBoxingSkin(id: CharacterSkinId): boolean {
  return getCharacterSkin(id).combatStyle === 'boxing';
}

export function isNoSwordSkin(id: CharacterSkinId): boolean {
  return Boolean(getCharacterSkin(id).noSword);
}

export function getSwordSkin(id: SwordSkinId): SwordSkinDef {
  return SWORD_SKINS.find((s) => s.id === id) ?? SWORD_SKINS[0];
}

export function getChestsInRoom(roomId: string): WorldChestDef[] {
  return WORLD_CHESTS.filter((c) => c.roomId === roomId);
}

export function getQuestProgressValue(save: SaveData, quest: SwordQuestDef): number {
  const qp = save.questProgress;
  switch (quest.metric) {
    case 'enemies_slain':
      return qp.enemiesSlain;
    case 'chests_opened':
      return save.openedChests.length;
    case 'parries':
      return qp.parries;
    case 'ripostes':
      return qp.ripostes;
    case 'bosses_defeated':
      return save.defeatedBosses.length;
    case 'secrets_found':
      return save.brokenWalls.length;
    case 'boss_no_heal':
      return qp.bossNoHeal ? 1 : 0;
    case 'boss_speed':
      return qp.bossSpeed ? 1 : 0;
    case 'boss_no_hit':
      return qp.bossNoHit ? 1 : 0;
  }
}

export function isQuestReadyToClaim(save: SaveData, quest: SwordQuestDef): boolean {
  if (save.claimedQuests.includes(quest.id)) return false;
  return save.level >= quest.minLevel && getQuestProgressValue(save, quest) >= quest.target;
}

export function isCharacterSkinUnlockable(save: SaveData, skin: CharacterSkinDef): boolean {
  if (skin.owner_only) return false;
  if (save.unlockedSkins.includes(skin.id)) return false;
  switch (skin.unlockKind) {
    case 'default':
      return true;
    case 'level':
      return save.level >= (skin.unlockValue ?? 1);
    case 'chests':
      return save.openedChests.length >= (skin.unlockValue ?? 1);
    case 'bosses':
      return save.defeatedBosses.length >= (skin.unlockValue ?? 1);
    case 'token':
      return save.skinTokens >= (skin.unlockValue ?? 1);
    case 'ash_shards':
      if (save.embers < (skin.unlockAsh ?? 0)) return false;
      if (skin.unlockResource && skin.unlockResourceAmount) {
        return save.resources[skin.unlockResource] >= skin.unlockResourceAmount;
      }
      return true;
  }
}
