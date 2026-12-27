import {
  ArenaThemeId,
  BossId,
  BossTierId,
  KeyId,
  ResourceKey,
  RoomDef,
  RoomExitDef,
  SaveData,
  ShrineId,
} from './types';

export interface ShrineInfo {
  id: ShrineId;
  roomId: string;
  regionTier: BossTierId;
  name: string;
}

export const SHRINES: ShrineInfo[] = [
  { id: 'shrine_courtyard', roomId: 'courtyard_shrine', regionTier: 1, name: 'Courtyard Altar' },
  { id: 'shrine_crypt', roomId: 'crypt_shrine', regionTier: 2, name: 'Sepulcher Flame' },
  { id: 'shrine_frost', roomId: 'frost_shrine', regionTier: 3, name: 'Rime Sanctuary' },
  { id: 'shrine_foundry', roomId: 'foundry_shrine', regionTier: 4, name: 'Crucible Hearth' },
  { id: 'shrine_abyss', roomId: 'abyss_shrine', regionTier: 5, name: 'Vigil of Thorns' },
  { id: 'shrine_crown', roomId: 'crown_shrine', regionTier: 6, name: 'Zenith Pyre' },
];

export const KEY_DISPLAY_NAMES: Record<KeyId, string> = {
  crypt_key: 'Crypt Key',
  rime_sigil: 'Rime Sigil',
  foundry_key: 'Foundry Key',
  abyssal_seal: 'Abyssal Seal',
  crown_key: 'Crown Key',
};

function doorExit(
  id: string,
  side: RoomExitDef['side'],
  roomLeft: number,
  roomRight: number,
  toRoomId: string,
  spawnX: number,
  spawnY = 0,
  opts?: {
    requiresKey?: KeyId;
    shortcutId?: string;
    doorId?: string;
    directOpen?: boolean;
    xOffset?: number;
    y?: number;
    w?: number;
    h?: number;
  }
): RoomExitDef {
  if (side === 'left') {
    return {
      id,
      side,
      x: roomLeft + 26,
      y: opts?.y ?? -165,
      w: opts?.w ?? 54,
      h: opts?.h ?? 165,
      toRoomId,
      spawnX,
      spawnY,
      requiresKey: opts?.requiresKey,
      shortcutId: opts?.shortcutId,
      doorId: opts?.doorId,
      directOpen: opts?.directOpen,
    };
  }
  if (side === 'right') {
    return {
      id,
      side,
      x: roomRight - 80,
      y: opts?.y ?? -165,
      w: opts?.w ?? 54,
      h: opts?.h ?? 165,
      toRoomId,
      spawnX,
      spawnY,
      requiresKey: opts?.requiresKey,
      shortcutId: opts?.shortcutId,
      doorId: opts?.doorId,
      directOpen: opts?.directOpen,
    };
  }
  // All interior/mid-room exits standardize to the uniform elevated Y-band (-345 top, 145 height, -200 bottom threshold)
  return {
    id,
    side,
    x: (opts?.xOffset ?? 0) - 52,
    y: opts?.y ?? -345,
    w: opts?.w ?? 104,
    h: opts?.h ?? 145,
    toRoomId,
    spawnX,
    spawnY,
    requiresKey: opts?.requiresKey,
    shortcutId: opts?.shortcutId,
    doorId: opts?.doorId,
    directOpen: opts?.directOpen,
  };
}

function bossRoom(params: {
  id: string;
  tier: BossTierId;
  theme: ArenaThemeId;
  name: string;
  mapX: number;
  mapY: number;
  bossId: BossId;
  exits: RoomExitDef[];
  bossGrantKey?: KeyId;
  bossBonusResource?: { kind: ResourceKey; amount: number };
  extraPlatforms?: RoomDef['platforms'];
}): RoomDef {
  return {
    id: params.id,
    regionTier: params.tier,
    theme: params.theme,
    name: params.name,
    mapX: params.mapX,
    mapY: params.mapY,
    left: -580,
    right: 580,
    groundY: 0,
    ceilY: -460,
    platforms: params.extraPlatforms ?? [
      { x: -330, y: -128, w: 170 },
      { x: 160, y: -128, w: 170 },
      { x: -95, y: -225, w: 190 },
    ],
    exits: params.exits,
    enemies: [],
    props: [
      { id: `${params.id}_u1`, kind: 'urn', x: -495, y: 0 },
      { id: `${params.id}_u2`, kind: 'urn', x: 495, y: 0 },
    ],
    breakableWalls: [],
    resources: [],
    loreNotes: [],
    levers: [],
    bossId: params.bossId,
    bossSpawnX: 250,
    bossGrantKey: params.bossGrantKey,
    bossBonusResource: params.bossBonusResource,
  };
}

export const WORLD_ROOMS: RoomDef[] = [
  // ==================== REGION I: ASHEN COURTYARD (TIER 1) ====================
  {
    id: 'courtyard_shrine',
    regionTier: 1,
    theme: 'stone',
    name: 'Courtyard Altar',
    mapX: 0,
    mapY: 2,
    left: -640,
    right: 640,
    groundY: 0,
    ceilY: -450,
    shrineId: 'shrine_courtyard',
    shrineX: -120,
    isHub: true,
    platforms: [
      { x: -420, y: -125, w: 180 },
      { x: 140, y: -120, w: 160 },
      { x: 200, y: -200, w: 200 },
      { x: -80, y: -225, w: 160 },
    ],
    exits: [
      doorExit('e_cs_gate', 'right', -640, 640, 'courtyard_gate', -690),
      doorExit('e_cs_sc', 'top', -640, 640, 'courtyard_cloister', 0, -200, {
        xOffset: 300,
        shortcutId: 'sc_courtyard_1',
        y: -345,
        h: 145,
      }),
    ],
    enemies: [],
    props: [
      { id: 'cs_urn1', kind: 'urn', x: -390, y: 0 },
      { id: 'cs_urn2', kind: 'reliquary', x: 350, y: 0 },
      { id: 'cs_cnd1', kind: 'candelabra', x: 265, y: -125 },
    ],
    breakableWalls: [],
    resources: [
      { id: 'res_cs_bone', kind: 'boneShards', amount: 1, x: -330, y: -125 },
    ],
    loreNotes: [
      {
        id: 'lore_oath',
        x: 90,
        y: 0,
        titleKey: 'lore_oath_t',
        bodyKey: 'lore_oath_b',
        title: 'Inscription of Penance',
        text: 'Thirty wardens bear the cooling cinders of the First Flame. Kindle the Ashen Shrines, shatter hollow seals, and claim what was forged in ash.',
      },
    ],
    levers: [],
  },
  {
    id: 'courtyard_gate',
    regionTier: 1,
    theme: 'stone',
    name: 'Pilgrim Gate',
    mapX: 1,
    mapY: 2,
    left: -780,
    right: 780,
    groundY: 0,
    ceilY: -470,
    platforms: [
      { x: -540, y: -150, w: 190 },
      { x: -175, y: -205, w: 230 },
      { x: 240, y: -145, w: 190 },
      { x: -460, y: -275, w: 200 },
    ],
    slopes: [
      { id: 'sl_cg_1', x1: -440, y1: 0, x2: -210, y2: -54, kind: 'ramp' },
      { id: 'sl_cg_2', x1: -210, y1: -54, x2: 110, y2: -54, kind: 'terrace' },
      { id: 'sl_cg_3', x1: 110, y1: -54, x2: 330, y2: 0, kind: 'ramp' },
    ],
    hasTraps: false,
    exits: [
      doorExit('e_cg_shrine', 'left', -780, 780, 'courtyard_shrine', 530),
      doorExit('e_cg_b1', 'right', -780, 780, 'courtyard_b1', -470),
    ],
    enemies: [
      { id: 'en_cg_1', kind: 'acolyte', x: -110, y: 0, patrolSpan: 150, tier: 1 },
      { id: 'en_cg_2', kind: 'penitent_guard', x: 340, y: 0, patrolSpan: 160, tier: 1 },
      { id: 'en_cg_3', kind: 'cinder_wisp', x: -60, y: -230, patrolSpan: 140, tier: 1 },
    ],
    props: [
      { id: 'cg_u1', kind: 'urn', x: -340, y: 0 },
      { id: 'cg_u2', kind: 'crate', x: 140, y: 0 },
      { id: 'cg_u3', kind: 'reliquary', x: 520, y: 0 },
    ],
    breakableWalls: [
      { id: 'wall_c_gate', x: -590, y: -380, w: 48, h: 120, hp: 3 },
    ],
    resources: [
      { id: 'res_cg_iron', kind: 'ironShards', amount: 1, x: -40, y: -155 },
      {
        id: 'res_cg_relic',
        kind: 'cinderRelics',
        amount: 1,
        x: -690,
        y: -260,
        hiddenBehindWallId: 'wall_c_gate',
      },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'courtyard_b1',
    tier: 1,
    theme: 'stone',
    name: 'Iron Ward',
    mapX: 2,
    mapY: 2,
    bossId: 'warden',
    bossBonusResource: { kind: 'ironShards', amount: 2 },
    exits: [
      doorExit('e_cb1_prev', 'left', -580, 580, 'courtyard_gate', 660),
      doorExit('e_cb1_next', 'right', -580, 580, 'courtyard_b2', -470),
    ],
  }),
  bossRoom({
    id: 'courtyard_b2',
    tier: 1,
    theme: 'frost',
    name: 'Choir Cloister',
    mapX: 3,
    mapY: 2,
    bossId: 'saint',
    bossBonusResource: { kind: 'shrineOfferings', amount: 1 },
    exits: [
      doorExit('e_cb2_prev', 'left', -580, 580, 'courtyard_b1', 460),
      doorExit('e_cb2_next', 'right', -580, 580, 'courtyard_cloister', -740),
    ],
  }),
  {
    id: 'courtyard_cloister',
    regionTier: 1,
    theme: 'stone',
    name: 'Bell Cloister',
    mapX: 4,
    mapY: 2,
    left: -840,
    right: 840,
    groundY: 0,
    ceilY: -500,
    platforms: [
      { x: -540, y: -130, w: 190 },
      { x: -280, y: -150, w: 160 },
      { x: -110, y: -200, w: 220 },
      { x: 120, y: -150, w: 160 },
      { x: 340, y: -130, w: 190 },
    ],
    slopes: [
      { id: 'sl_cc_1', x1: -520, y1: 0, x2: -320, y2: -48, kind: 'ramp' },
      { id: 'sl_cc_2', x1: -320, y1: -48, x2: -140, y2: -48, kind: 'terrace' },
      { id: 'sl_cc_3', x1: -140, y1: -48, x2: 40, y2: 0, kind: 'ramp' },
      { id: 'sl_cc_4', x1: 180, y1: 0, x2: 360, y2: -42, kind: 'ramp' },
      { id: 'sl_cc_5', x1: 360, y1: -42, x2: 510, y2: -42, kind: 'terrace' },
      { id: 'sl_cc_6', x1: 510, y1: -42, x2: 660, y2: 0, kind: 'ramp' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_cc_1', kind: 'spikes', x: 82, y: 0, w: 72, h: 20, cycleSec: 3.4, phaseOffset: 0, damage: 16 },
      { id: 'tr_cc_2', kind: 'pendulum', x: -230, y: -420, length: 240, swingAmp: 0.62, cycleSec: 2.8, phaseOffset: 0.4, damage: 22 },
    ],
    exits: [
      doorExit('e_cc_b2', 'left', -840, 840, 'courtyard_b2', 460),
      doorExit('e_cc_b3', 'right', -840, 840, 'courtyard_b3', -470),
      doorExit('e_cc_b4', 'top', -840, 840, 'courtyard_b4', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
    enemies: [
      { id: 'en_cc_1', kind: 'penitent_guard', x: -300, y: 0, patrolSpan: 170, tier: 1 },
      { id: 'en_cc_2', kind: 'crypt_hound', x: 220, y: 0, patrolSpan: 190, tier: 1 },
      { id: 'en_cc_3', kind: 'acolyte', x: 520, y: 0, patrolSpan: 130, tier: 1 },
      { id: 'en_cc_4', kind: 'cinder_wisp', x: 0, y: -280, patrolSpan: 160, tier: 1 },
    ],
    props: [
      { id: 'cc_u1', kind: 'urn', x: -640, y: 0 },
      { id: 'cc_u2', kind: 'crate', x: -40, y: -150 },
      { id: 'cc_u3', kind: 'reliquary', x: 460, y: 0 },
      { id: 'cc_c1', kind: 'candelabra', x: 10, y: 0 },
    ],
    breakableWalls: [
      { id: 'wall_c_cloister', x: 580, y: -140, w: 48, h: 140, hp: 3, kind: 'wall' },
      { id: 'floor_c_cloister', x: -65, y: -156, w: 130, h: 18, hp: 1, kind: 'floor' },
    ],
    resources: [
      { id: 'res_cc_ash', kind: 'ash_cache', amount: 380, x: -160, y: -265 },
      {
        id: 'res_cc_floor_ash',
        kind: 'ash_cache',
        amount: 420,
        x: 55,
        y: 0,
        hiddenBehindWallId: 'floor_c_cloister',
      },
      {
        id: 'res_cc_offer',
        kind: 'shrineOfferings',
        amount: 1,
        x: 690,
        y: 0,
        hiddenBehindWallId: 'wall_c_cloister',
      },
    ],
    loreNotes: [
      {
        id: 'lore_bellkeeper',
        x: 330,
        y: -265,
        titleKey: 'lore_bell_t',
        bodyKey: 'lore_bell_b',
        title: 'Hymn of the Hollow Bell',
        text: 'Above the cloister tolls Morvain. Below Cinderheart lie the waxen doors of the Bee Catacombs — unsealed to any pilgrim bold enough to open them.',
      },
    ],
    levers: [
      {
        id: 'lev_c_1',
        shortcutId: 'sc_courtyard_1',
        x: 420,
        y: -130,
        label: 'Courtyard Arch Lever',
      },
    ],
  },
  bossRoom({
    id: 'courtyard_b4',
    tier: 1,
    theme: 'stone',
    name: 'Hound Watchtower',
    mapX: 4,
    mapY: 1,
    bossId: 'gravemaw',
    bossBonusResource: { kind: 'boneShards', amount: 2 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_cb4_down', 'left', -580, 580, 'courtyard_cloister', 0, -200),
      doorExit('e_cb4_b5', 'right', -580, 580, 'courtyard_b5', -470),
    ],
  }),
  bossRoom({
    id: 'courtyard_b5',
    tier: 1,
    theme: 'stone',
    name: 'Belfry of Ash',
    mapX: 5,
    mapY: 1,
    bossId: 'bellkeeper',
    bossBonusResource: { kind: 'cinderRelics', amount: 1 },
    exits: [
      doorExit('e_cb5_prev', 'left', -580, 580, 'courtyard_b4', 460),
      doorExit('e_cb5_b3', 'right', -580, 580, 'courtyard_b3', 420, -130),
    ],
  }),
  bossRoom({
    id: 'courtyard_b3',
    tier: 1,
    theme: 'foundry',
    name: 'Pyre Nave',
    mapX: 5,
    mapY: 2,
    bossId: 'behemoth',
    bossBonusResource: { kind: 'ironShards', amount: 2 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 50, y: -130, w: 160 },
      { x: 140, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_cb3_prev', 'left', -580, 580, 'courtyard_cloister', 710),
      doorExit('e_cb3_b5', 'top', -580, 580, 'courtyard_b5', 0, -225, { xOffset: 240, y: -345, h: 145 }),
      doorExit('e_cb3_crypt', 'right', -580, 580, 'crypt_shrine', -520, 0, {
        doorId: 'door_bee_entrance',
        directOpen: true,
      }),
    ],
  }),

  // ==================== REGION II: BEE CATACOMBS (TIER 2) ====================
  {
    id: 'crypt_shrine',
    regionTier: 2,
    theme: 'crypt',
    name: 'Honeycomb Sanctum',
    mapX: 5,
    mapY: 3,
    left: -640,
    right: 640,
    groundY: 0,
    ceilY: -470,
    shrineId: 'shrine_crypt',
    shrineX: 0,
    isHub: true,
    platforms: [
      { x: 180, y: -120, w: 180 },
      { x: -100, y: -130, w: 160 },
      { x: -355, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_crs_prev', 'left', -640, 640, 'crypt_ossuary', 720, 0, {
        doorId: 'door_bee_shrine_oss',
        directOpen: true,
      }),
      doorExit('e_crs_up', 'top', -640, 640, 'courtyard_b3', 450, 0, { xOffset: -255, y: -345, h: 145 }),
      doorExit('e_crs_frost', 'right', -640, 640, 'frost_shrine', -520, 0, {
        doorId: 'door_bee_frost',
        directOpen: true,
      }),
    ],
    enemies: [],
    props: [
      { id: 'crs_u1', kind: 'urn', x: -165, y: 0 },
      { id: 'crs_u2', kind: 'candelabra', x: -320, y: -120 },
      { id: 'crs_u3', kind: 'reliquary', x: 185, y: 0 },
      { id: 'crs_u4', kind: 'candelabra', x: 315, y: -120 },
    ],
    breakableWalls: [],
    resources: [
      { id: 'res_crs_bone', kind: 'boneShards', amount: 2, x: 300, y: -120 },
    ],
    loreNotes: [
      {
        id: 'lore_crypt',
        x: -20,
        y: -130,
        titleKey: 'lore_crypt_t',
        bodyKey: 'lore_crypt_b',
        title: 'Waxen Epitaph',
        text: 'Beneath golden comb and amber lantern wait the Bee Catacombs. All waxen doors here yield directly to your hand — follow the low crawl tunnels and cracked walls to uncover buried relics.',
      },
    ],
    levers: [],
  },
  {
    id: 'crypt_ossuary',
    regionTier: 2,
    theme: 'crypt',
    name: 'Waxen Gallery',
    mapX: 4,
    mapY: 3,
    left: -860,
    right: 860,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -560, y: -130, w: 195 },
      { x: -195, y: -185, w: 250 },
      { x: 225, y: -134, w: 210 },
      { x: -310, y: -275, w: 195 },
      { x: 120, y: -275, w: 195 },
    ],
    slopes: [
      { id: 'sl_cro_1', x1: -440, y1: 0, x2: -190, y2: -62, kind: 'ramp' },
      { id: 'sl_cro_2', x1: -190, y1: -62, x2: 140, y2: -62, kind: 'terrace' },
      { id: 'sl_cro_3', x1: 140, y1: -62, x2: 390, y2: 0, kind: 'ramp' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_cro_1', kind: 'spikes', x: -30, y: -62, w: 76, h: 20, cycleSec: 3.1, phaseOffset: 0.3, damage: 20 },
      { id: 'tr_cro_2', kind: 'pendulum', x: 250, y: -430, length: 260, swingAmp: 0.66, cycleSec: 2.5, phaseOffset: 1.0, damage: 26 },
    ],
    exits: [
      doorExit('e_cro_shrine', 'right', -860, 860, 'crypt_shrine', -510),
      doorExit('e_cro_b1', 'left', -860, 860, 'crypt_b1', 460, 0, {
        doorId: 'door_bee_oss_b1',
        directOpen: true,
      }),
    ],
    enemies: [
      { id: 'en_cro_1', kind: 'crypt_hound', x: -320, y: 0, patrolSpan: 170, tier: 2 },
      { id: 'en_cro_2', kind: 'penitent_guard', x: 190, y: 0, patrolSpan: 165, tier: 2 },
      { id: 'en_cro_3', kind: 'cinder_wisp', x: -30, y: -265, patrolSpan: 165, tier: 2 },
    ],
    props: [
      { id: 'cro_u1', kind: 'urn', x: -460, y: 0 },
      { id: 'cro_u2', kind: 'candelabra', x: -75, y: -136 },
      { id: 'cro_u3', kind: 'reliquary', x: 330, y: -124 },
      { id: 'cro_u4', kind: 'crate', x: 470, y: 0 },
    ],
    breakableWalls: [
      { id: 'wall_cr_oss', x: 560, y: -148, w: 48, h: 148, hp: 3 },
    ],
    resources: [
      { id: 'res_cro_iron', kind: 'ironShards', amount: 2, x: -460, y: -124 },
      { id: 'res_cro_ash', kind: 'ash_cache', amount: 420, x: 215, y: -248 },
      {
        id: 'res_cro_rel',
        kind: 'cinderRelics',
        amount: 1,
        x: 710,
        y: 0,
        hiddenBehindWallId: 'wall_cr_oss',
      },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'crypt_b1',
    tier: 2,
    theme: 'crypt',
    name: 'Amber Choir',
    mapX: 3,
    mapY: 3,
    bossId: 'osseous',
    bossBonusResource: { kind: 'boneShards', amount: 2 },
    extraPlatforms: [
      { x: -325, y: -124, w: 175 },
      { x: 150, y: -124, w: 175 },
      { x: -92, y: -226, w: 184 },
    ],
    exits: [
      doorExit('e_crb1_r', 'right', -580, 580, 'crypt_ossuary', -700),
      doorExit('e_crb1_l', 'left', -580, 580, 'crypt_b2', 460),
    ],
  }),
  bossRoom({
    id: 'crypt_b2',
    tier: 2,
    theme: 'crypt',
    name: 'Honeycomb Web',
    mapX: 2,
    mapY: 3,
    bossId: 'rotweaver',
    bossBonusResource: { kind: 'shrineOfferings', amount: 1 },
    extraPlatforms: [
      { x: -345, y: -122, w: 180 },
      { x: 165, y: -122, w: 180 },
      { x: -95, y: -228, w: 190 },
    ],
    exits: [
      doorExit('e_crb2_r', 'right', -580, 580, 'crypt_b1', -460),
      doorExit('e_crb2_l', 'left', -580, 580, 'crypt_mire', 700),
    ],
  }),
  {
    id: 'crypt_mire',
    regionTier: 2,
    theme: 'crypt',
    name: 'Nectar Cistern',
    mapX: 1,
    mapY: 3,
    left: -860,
    right: 860,
    groundY: 0,
    ceilY: -495,
    platforms: [
      { x: -550, y: -135, w: 190 },
      { x: -280, y: -155, w: 170 },
      { x: -110, y: -200, w: 220 },
      { x: 120, y: -155, w: 170 },
      { x: 340, y: -135, w: 190 },
    ],
    slopes: [
      { id: 'sl_crm_1', x1: -620, y1: 0, x2: -400, y2: -50, kind: 'ramp' },
      { id: 'sl_crm_2', x1: -400, y1: -50, x2: -220, y2: -50, kind: 'terrace' },
      { id: 'sl_crm_3', x1: -220, y1: -50, x2: -60, y2: 0, kind: 'ramp' },
      { id: 'sl_crm_4', x1: 120, y1: 0, x2: 310, y2: -58, kind: 'steps' },
      { id: 'sl_crm_5', x1: 310, y1: -58, x2: 500, y2: 0, kind: 'ramp' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_crm_1', kind: 'pressure_plate', x: -320, y: -50, w: 92, h: 10, cycleSec: 2.2, damage: 22 },
      { id: 'tr_crm_2', kind: 'spikes', x: 35, y: 0, w: 68, h: 20, cycleSec: 2.9, phaseOffset: 0.7, damage: 20 },
    ],
    exits: [
      doorExit('e_crm_r', 'right', -860, 860, 'crypt_b2', -460),
      doorExit('e_crm_l', 'left', -860, 860, 'crypt_b3', 460, 0, {
        doorId: 'door_bee_mire_b3',
        directOpen: true,
      }),
      doorExit('e_crm_d', 'top', -860, 860, 'crypt_b4', 0, -200, {
        xOffset: 0,
        y: -345,
        h: 145,
        doorId: 'door_bee_mire_b4',
        directOpen: true,
      }),
    ],
    enemies: [
      { id: 'en_crm_1', kind: 'crypt_hound', x: -360, y: 0, patrolSpan: 170, tier: 2 },
      { id: 'en_crm_2', kind: 'sentinel_knight', x: 195, y: 0, patrolSpan: 145, tier: 2, elite: true },
      { id: 'en_crm_3', kind: 'cinder_wisp', x: 0, y: -265, patrolSpan: 165, tier: 2 },
    ],
    props: [
      { id: 'crm_u1', kind: 'urn', x: -495, y: 0 },
      { id: 'crm_u2', kind: 'candelabra', x: -245, y: -124 },
      { id: 'crm_u3', kind: 'candelabra', x: 390, y: -124 },
      { id: 'crm_u4', kind: 'crate', x: 470, y: 0 },
    ],
    breakableWalls: [
      { id: 'floor_cr_mire', x: -72, y: -152, w: 144, h: 18, hp: 1, kind: 'floor' },
      { id: 'wall_cr_mire', x: -615, y: -148, w: 48, h: 148, hp: 3, kind: 'wall' },
    ],
    resources: [
      { id: 'res_crm_ash', kind: 'ash_cache', amount: 650, x: -255, y: -252 },
      { id: 'res_crm_iron', kind: 'ironShards', amount: 2, x: 235, y: -252 },
      {
        id: 'res_crm_floor_bone',
        kind: 'boneShards',
        amount: 2,
        x: 68,
        y: 0,
        hiddenBehindWallId: 'floor_cr_mire',
      },
      {
        id: 'res_crm_secret_ash',
        kind: 'ash_cache',
        amount: 850,
        x: -725,
        y: 0,
        hiddenBehindWallId: 'wall_cr_mire',
      },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'crypt_b3',
    tier: 2,
    theme: 'crypt',
    name: 'Royal Cell',
    mapX: 0,
    mapY: 3,
    bossId: 'shackle',
    bossBonusResource: { kind: 'ironShards', amount: 2 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_crb3_r', 'right', -580, 580, 'crypt_mire', -700),
      doorExit('e_crb3_d', 'top', -580, 580, 'crypt_b5', 0, -200, {
        xOffset: 0,
        y: -345,
        h: 145,
        doorId: 'door_bee_b3_b5',
        directOpen: true,
      }),
    ],
  }),
  bossRoom({
    id: 'crypt_b4',
    tier: 2,
    theme: 'crypt',
    name: 'Lantern Vigil',
    mapX: 1,
    mapY: 4,
    bossId: 'lantern',
    bossBonusResource: { kind: 'shrineOfferings', amount: 1 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_crb4_u', 'top', -580, 580, 'crypt_mire', 0, -200, { xOffset: 0, y: -345, h: 145 }),
      doorExit('e_crb4_l', 'left', -580, 580, 'crypt_b5', 460, 0, {
        doorId: 'door_bee_b4_b5',
        directOpen: true,
      }),
      doorExit('e_crb4_r', 'right', -580, 580, 'crypt_mire', -700, 0, {
        doorId: 'door_crypt_b4_east',
        directOpen: true,
      }),
    ],
  }),
  bossRoom({
    id: 'crypt_b5',
    tier: 2,
    theme: 'crypt',
    name: 'Hive Monarch Throne',
    mapX: 0,
    mapY: 4,
    bossId: 'catacomb',
    bossBonusResource: { kind: 'cinderRelics', amount: 1 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_crb5_r', 'right', -580, 580, 'crypt_b4', -460),
      doorExit('e_crb5_u', 'top', -580, 580, 'crypt_b3', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
  }),

  // ==================== REGION III: FROSTVEIL SANCTUM (TIER 3) ====================
  {
    id: 'frost_shrine',
    regionTier: 3,
    theme: 'frost',
    name: 'Rime Sanctuary',
    mapX: 6,
    mapY: 2,
    left: -620,
    right: 620,
    groundY: 0,
    ceilY: -450,
    shrineId: 'shrine_frost',
    shrineX: -100,
    isHub: true,
    platforms: [
      { x: -380, y: -125, w: 180 },
      { x: 50, y: -130, w: 160 },
      { x: 140, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_frs_l', 'left', -620, 620, 'crypt_shrine', 500),
      doorExit('e_frs_r', 'right', -620, 620, 'frost_nave', -700),
      doorExit('e_frs_d', 'top', -620, 620, 'foundry_shrine', -200, -200, {
        xOffset: 240,
        y: -345,
        h: 145,
        doorId: 'door_frost_foundry_hub',
        directOpen: true,
      }),
    ],
    enemies: [],
    props: [
      { id: 'frs_u1', kind: 'reliquary', x: -330, y: 0 },
      { id: 'frs_u2', kind: 'candelabra', x: 310, y: -125 },
    ],
    breakableWalls: [],
    resources: [
      { id: 'res_frs_iron', kind: 'ironShards', amount: 2, x: -300, y: -125 },
    ],
    loreNotes: [
      {
        id: 'lore_frost',
        x: 110,
        y: 0,
        titleKey: 'lore_frost_t',
        bodyKey: 'lore_frost_b',
        title: 'Glass Canticle',
        text: 'Thaelor froze the high nave in eternal solstice. The frosted gate below now yields freely, and the eastern Solstice Gate beyond his throne opens into the Gilded Foundry.',
      },
    ],
    levers: [],
  },
  {
    id: 'frost_nave',
    regionTier: 3,
    theme: 'frost',
    name: 'Stained Nave',
    mapX: 7,
    mapY: 2,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -500, y: -145, w: 200 },
      { x: -100, y: -195, w: 220 },
      { x: 320, y: -145, w: 200 },
      { x: -250, y: -295, w: 180 },
    ],
    slopes: [
      { id: 'sl_frn_1', x1: -480, y1: 0, x2: -220, y2: -68, kind: 'ramp' },
      { id: 'sl_frn_2', x1: -220, y1: -68, x2: 180, y2: -68, kind: 'terrace' },
      { id: 'sl_frn_3', x1: 180, y1: -68, x2: 430, y2: 0, kind: 'ramp' },
    ],
    hasTraps: false,
    exits: [
      doorExit('e_frn_l', 'left', -820, 820, 'frost_shrine', 500),
      doorExit('e_frn_r', 'right', -820, 820, 'frost_b1', -460),
    ],
    enemies: [
      { id: 'en_frn_1', kind: 'penitent_guard', x: -240, y: 0, patrolSpan: 170, tier: 3 },
      { id: 'en_frn_2', kind: 'sentinel_knight', x: 260, y: 0, patrolSpan: 150, tier: 3, elite: true },
      { id: 'en_frn_3', kind: 'cinder_wisp', x: 80, y: -260, patrolSpan: 160, tier: 3 },
    ],
    props: [
      { id: 'frn_u1', kind: 'urn', x: -540, y: 0 },
      { id: 'frn_u2', kind: 'reliquary', x: 460, y: 0 },
    ],
    breakableWalls: [
      { id: 'wall_f_nave', x: -620, y: -390, w: 48, h: 120, hp: 3 },
    ],
    resources: [
      { id: 'res_frn_bone', kind: 'boneShards', amount: 2, x: -180, y: -275 },
      {
        id: 'res_frn_rel',
        kind: 'cinderRelics',
        amount: 1,
        x: -720,
        y: -275,
        hiddenBehindWallId: 'wall_f_nave',
      },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'frost_b1',
    tier: 3,
    theme: 'frost',
    name: 'Rime Kennel',
    mapX: 8,
    mapY: 2,
    bossId: 'frostfang',
    bossBonusResource: { kind: 'boneShards', amount: 2 },
    exits: [
      doorExit('e_frb1_l', 'left', -580, 580, 'frost_nave', 700),
      doorExit('e_frb1_r', 'right', -580, 580, 'frost_b2', -460),
    ],
  }),
  bossRoom({
    id: 'frost_b2',
    tier: 3,
    theme: 'frost',
    name: 'Hall of Mirrors',
    mapX: 9,
    mapY: 2,
    bossId: 'mirror',
    bossBonusResource: { kind: 'ironShards', amount: 2 },
    exits: [
      doorExit('e_frb2_l', 'left', -580, 580, 'frost_b1', 460),
      doorExit('e_frb2_r', 'right', -580, 580, 'frost_gallery', -700),
    ],
  }),
  {
    id: 'frost_gallery',
    regionTier: 3,
    theme: 'frost',
    name: 'Mirrored Gallery',
    mapX: 10,
    mapY: 2,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -500, y: -145, w: 200 },
      { x: -110, y: -200, w: 220 },
      { x: 300, y: -145, w: 200 },
      { x: 20, y: -295, w: 200 },
    ],
    slopes: [
      { id: 'sl_frg_1', x1: -560, y1: 0, x2: -320, y2: -56, kind: 'ramp' },
      { id: 'sl_frg_2', x1: -320, y1: -56, x2: -100, y2: 0, kind: 'ramp' },
      { id: 'sl_frg_3', x1: 120, y1: 0, x2: 340, y2: -60, kind: 'steps' },
      { id: 'sl_frg_4', x1: 340, y1: -60, x2: 560, y2: 0, kind: 'ramp' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_frg_1', kind: 'pendulum', x: -120, y: -430, length: 270, swingAmp: 0.68, cycleSec: 2.4, phaseOffset: 0.2, damage: 28 },
      { id: 'tr_frg_2', kind: 'spikes', x: 305, y: -60, w: 72, h: 20, cycleSec: 2.8, phaseOffset: 1.1, damage: 24 },
    ],
    exits: [
      doorExit('e_frg_l', 'left', -820, 820, 'frost_b2', 460),
      doorExit('e_frg_r', 'right', -820, 820, 'frost_b3', -460),
      doorExit('e_frg_u', 'top', -820, 820, 'frost_b4', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
    enemies: [
      { id: 'en_frg_1', kind: 'sentinel_knight', x: -240, y: 0, patrolSpan: 150, tier: 3, elite: true },
      { id: 'en_frg_2', kind: 'acolyte', x: 260, y: 0, patrolSpan: 160, tier: 3 },
      { id: 'en_frg_3', kind: 'cinder_wisp', x: 180, y: -260, patrolSpan: 150, tier: 3 },
    ],
    props: [
      { id: 'frg_u1', kind: 'reliquary', x: -460, y: 0 },
      { id: 'frg_u2', kind: 'urn', x: 480, y: 0 },
    ],
    breakableWalls: [
      { id: 'floor_fr_gallery', x: -45, y: -162, w: 130, h: 18, hp: 1, kind: 'floor' },
    ],
    resources: [
      { id: 'res_frg_offer', kind: 'shrineOfferings', amount: 1, x: 120, y: -275 },
      { id: 'res_frg_ash', kind: 'ash_cache', amount: 950, x: -400, y: -130 },
      {
        id: 'res_frg_floor_ash',
        kind: 'ash_cache',
        amount: 850,
        x: -38,
        y: 0,
        hiddenBehindWallId: 'floor_fr_gallery',
      },
    ],
    loreNotes: [],
    levers: [
      { id: 'lev_fr_1', shortcutId: 'sc_frost_1', x: 380, y: -130, label: 'Sanctum Arch Lever' },
    ],
  },
  bossRoom({
    id: 'frost_b3',
    tier: 3,
    theme: 'frost',
    name: 'Glacial Keep',
    mapX: 11,
    mapY: 2,
    bossId: 'glacier',
    bossBonusResource: { kind: 'ironShards', amount: 3 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_frb3_l', 'left', -580, 580, 'frost_gallery', 700),
      doorExit('e_frb3_u', 'top', -580, 580, 'frost_b5', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
  }),
  bossRoom({
    id: 'frost_b4',
    tier: 3,
    theme: 'frost',
    name: 'Boreal Loft',
    mapX: 10,
    mapY: 1,
    bossId: 'choirmaster',
    bossBonusResource: { kind: 'boneShards', amount: 2 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_frb4_d', 'top', -580, 580, 'frost_gallery', 0, -200, { xOffset: 0, y: -345, h: 145 }),
      doorExit('e_frb4_r', 'right', -580, 580, 'frost_b5', -460),
    ],
  }),
  bossRoom({
    id: 'frost_b5',
    tier: 3,
    theme: 'frost',
    name: 'Solstice Throne',
    mapX: 11,
    mapY: 1,
    bossId: 'wintersire',
    bossGrantKey: 'foundry_key',
    bossBonusResource: { kind: 'cinderRelics', amount: 1 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_frb5_l', 'left', -580, 580, 'frost_b4', 460),
      doorExit('e_frb5_d', 'top', -580, 580, 'frost_b3', 0, -200, { xOffset: 0, y: -345, h: 145 }),
      doorExit('e_frb5_foundry', 'right', -580, 580, 'foundry_shrine', -500, 0, {
        doorId: 'door_frost_exit_foundry',
        directOpen: true,
      }),
    ],
  }),

  // ==================== REGION IV: GILDED FOUNDRY (TIER 4) ====================
  {
    id: 'foundry_shrine',
    regionTier: 4,
    theme: 'foundry',
    name: 'Crucible Hearth',
    mapX: 6,
    mapY: 3,
    left: -620,
    right: 620,
    groundY: 0,
    ceilY: -450,
    shrineId: 'shrine_foundry',
    shrineX: -110,
    isHub: true,
    platforms: [
      { x: 180, y: -125, w: 180 },
      { x: -50, y: -130, w: 160 },
      { x: -300, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_fos_l', 'left', -620, 620, 'frost_b5', 460, 0, {
        doorId: 'door_frost_exit_foundry',
        directOpen: true,
      }),
      doorExit('e_fos_u', 'top', -620, 620, 'frost_shrine', 240, -200, { xOffset: -200, y: -345, h: 145 }),
      doorExit('e_fos_r', 'right', -620, 620, 'foundry_furnace', -700),
    ],
    enemies: [],
    props: [
      { id: 'fos_u1', kind: 'crate', x: 300, y: 0 },
      { id: 'fos_u2', kind: 'reliquary', x: -320, y: 0 },
    ],
    breakableWalls: [],
    resources: [
      { id: 'res_fos_iron', kind: 'ironShards', amount: 3, x: 290, y: -125 },
    ],
    loreNotes: [
      {
        id: 'lore_foundry',
        x: 110,
        y: 0,
        titleKey: 'lore_foundry_t',
        bodyKey: 'lore_foundry_b',
        title: 'Foundry Ledger',
        text: 'Emperor Solmar smelted relic and bone alike to feed the dying sun. Break his seal to descend into the Abyssal Reliquary.',
      },
    ],
    levers: [],
  },
  {
    id: 'foundry_furnace',
    regionTier: 4,
    theme: 'foundry',
    name: 'Slag Catwalk',
    mapX: 7,
    mapY: 3,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -520, y: -155, w: 200 },
      { x: -100, y: -205, w: 230 },
      { x: 300, y: -155, w: 200 },
    ],
    slopes: [
      { id: 'sl_fof_1', x1: -500, y1: 0, x2: -280, y2: -58, kind: 'ramp' },
      { id: 'sl_fof_2', x1: -280, y1: -58, x2: 180, y2: -58, kind: 'terrace' },
      { id: 'sl_fof_3', x1: 180, y1: -58, x2: 410, y2: 0, kind: 'ramp' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_fof_1', kind: 'ember_vent', x: -120, y: -58, w: 54, h: 110, cycleSec: 3.0, phaseOffset: 0, damage: 28 },
      { id: 'tr_fof_2', kind: 'ember_vent', x: 90, y: -58, w: 54, h: 110, cycleSec: 3.0, phaseOffset: 1.5, damage: 28 },
      { id: 'tr_fof_3', kind: 'pressure_plate', x: -240, y: -58, w: 84, h: 10, cycleSec: 2.0, damage: 24 },
    ],
    exits: [
      doorExit('e_fof_l', 'left', -820, 820, 'foundry_shrine', 500),
      doorExit('e_fof_r', 'right', -820, 820, 'foundry_b1', -460),
    ],
    enemies: [
      { id: 'en_fof_1', kind: 'sentinel_knight', x: -240, y: 0, patrolSpan: 150, tier: 4, elite: true },
      { id: 'en_fof_2', kind: 'penitent_guard', x: 220, y: 0, patrolSpan: 170, tier: 4 },
      { id: 'en_fof_3', kind: 'cinder_wisp', x: 0, y: -255, patrolSpan: 170, tier: 4 },
    ],
    props: [
      { id: 'fof_u1', kind: 'crate', x: -500, y: 0 },
      { id: 'fof_u2', kind: 'reliquary', x: 460, y: 0 },
    ],
    breakableWalls: [
      { id: 'wall_fo_fur', x: 560, y: -145, w: 48, h: 145, hp: 3 },
    ],
    resources: [
      {
        id: 'res_fof_offer',
        kind: 'shrineOfferings',
        amount: 1,
        x: 690,
        y: 0,
        hiddenBehindWallId: 'wall_fo_fur',
      },
      { id: 'res_fof_bone', kind: 'boneShards', amount: 3, x: -420, y: -130 },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'foundry_b1',
    tier: 4,
    theme: 'foundry',
    name: 'Slag Forge',
    mapX: 8,
    mapY: 3,
    bossId: 'smelter',
    bossBonusResource: { kind: 'ironShards', amount: 3 },
    exits: [
      doorExit('e_fob1_l', 'left', -580, 580, 'foundry_furnace', 700),
      doorExit('e_fob1_r', 'right', -580, 580, 'foundry_b2', -460),
    ],
  }),
  bossRoom({
    id: 'foundry_b2',
    tier: 4,
    theme: 'foundry',
    name: 'Clockwork Hall',
    mapX: 9,
    mapY: 3,
    bossId: 'automaton',
    bossBonusResource: { kind: 'ironShards', amount: 3 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_fob2_l', 'left', -580, 580, 'foundry_b1', 460),
      doorExit('e_fob2_r', 'right', -580, 580, 'foundry_bridge', -700),
      doorExit('e_fob2_abyss', 'top', -580, 580, 'abyss_shrine', 240, -200, {
        xOffset: 0,
        y: -345,
        h: 145,
        requiresKey: 'abyssal_seal',
      }),
    ],
  }),
  {
    id: 'foundry_bridge',
    regionTier: 4,
    theme: 'foundry',
    name: 'Molten Span',
    mapX: 10,
    mapY: 3,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -500, y: -150, w: 190 },
      { x: -120, y: -200, w: 240 },
      { x: 310, y: -150, w: 190 },
    ],
    slopes: [
      { id: 'sl_fobr_1', x1: -540, y1: 0, x2: -260, y2: -72, kind: 'steps' },
      { id: 'sl_fobr_2', x1: -260, y1: -72, x2: 260, y2: -72, kind: 'terrace' },
      { id: 'sl_fobr_3', x1: 260, y1: -72, x2: 520, y2: 0, kind: 'steps' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_fobr_1', kind: 'pendulum', x: -160, y: -440, length: 265, swingAmp: 0.72, cycleSec: 2.3, phaseOffset: 0, damage: 30 },
      { id: 'tr_fobr_2', kind: 'pendulum', x: 160, y: -440, length: 265, swingAmp: 0.72, cycleSec: 2.3, phaseOffset: 1.15, damage: 30 },
      { id: 'tr_fobr_3', kind: 'ember_vent', x: 0, y: -72, w: 62, h: 120, cycleSec: 2.8, phaseOffset: 0.6, damage: 28 },
    ],
    exits: [
      doorExit('e_fobr_l', 'left', -820, 820, 'foundry_b2', 460),
      doorExit('e_fobr_r', 'right', -820, 820, 'foundry_b3', -460),
      doorExit('e_fobr_d', 'top', -820, 820, 'foundry_b4', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
    enemies: [
      { id: 'en_fobr_1', kind: 'sentinel_knight', x: -240, y: 0, patrolSpan: 150, tier: 4, elite: true },
      { id: 'en_fobr_2', kind: 'crypt_hound', x: 240, y: 0, patrolSpan: 190, tier: 4 },
    ],
    props: [
      { id: 'fobr_u1', kind: 'crate', x: -560, y: 0 },
      { id: 'fobr_u2', kind: 'urn', x: 460, y: 0 },
    ],
    breakableWalls: [
      { id: 'floor_fo_bridge', x: -65, y: -156, w: 130, h: 18, hp: 1, kind: 'floor' },
    ],
    resources: [
      { id: 'res_fobr_rel', kind: 'cinderRelics', amount: 1, x: 0, y: -150 },
      { id: 'res_fobr_ash', kind: 'ash_cache', amount: 1250, x: 400, y: -130 },
      {
        id: 'res_fobr_floor_iron',
        kind: 'ironShards',
        amount: 2,
        x: 60,
        y: 0,
        hiddenBehindWallId: 'floor_fo_bridge',
      },
    ],
    loreNotes: [],
    levers: [
      { id: 'lev_fo_1', shortcutId: 'sc_foundry_1', x: -390, y: -130, label: 'Crucible Lever' },
    ],
  },
  bossRoom({
    id: 'foundry_b3',
    tier: 4,
    theme: 'foundry',
    name: 'Tempest Kiln',
    mapX: 11,
    mapY: 3,
    bossId: 'cinderlash',
    bossBonusResource: { kind: 'boneShards', amount: 3 },
    exits: [
      doorExit('e_fob3_l', 'left', -580, 580, 'foundry_bridge', 700),
      doorExit('e_fob3_r', 'right', -580, 580, 'foundry_b5', -460),
    ],
  }),
  bossRoom({
    id: 'foundry_b4',
    tier: 4,
    theme: 'foundry',
    name: 'Crucible Pit',
    mapX: 10,
    mapY: 4,
    bossId: 'crucible',
    bossBonusResource: { kind: 'shrineOfferings', amount: 1 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_fob4_u', 'top', -580, 580, 'foundry_bridge', 0, -200, { xOffset: 0, y: -345, h: 145 }),
      doorExit('e_fob4_r', 'right', -580, 580, 'foundry_b5', -460),
    ],
  }),
  bossRoom({
    id: 'foundry_b5',
    tier: 4,
    theme: 'foundry',
    name: 'Golden Furnace',
    mapX: 11,
    mapY: 4,
    bossId: 'anvilemp',
    bossGrantKey: 'abyssal_seal',
    bossBonusResource: { kind: 'cinderRelics', amount: 2 },
    exits: [
      doorExit('e_fob5_l', 'left', -580, 580, 'foundry_b4', 460),
      doorExit('e_fob5_r', 'right', -580, 580, 'abyss_shrine', -500, 0, {
        requiresKey: 'abyssal_seal',
      }),
    ],
  }),

  // ==================== REGION V: ABYSSAL RELIQUARY (TIER 5) ====================
  {
    id: 'abyss_shrine',
    regionTier: 5,
    theme: 'abyss',
    name: 'Vigil of Thorns',
    mapX: 8,
    mapY: 4,
    left: -620,
    right: 620,
    groundY: 0,
    ceilY: -450,
    shrineId: 'shrine_abyss',
    shrineX: 0,
    isHub: true,
    platforms: [
      { x: -380, y: -125, w: 180 },
      { x: 50, y: -130, w: 160 },
      { x: 140, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_abs_u', 'top', -620, 620, 'foundry_b2', 0, -200, { xOffset: 240, y: -345, h: 145 }),
      doorExit('e_abs_l', 'left', -620, 620, 'abyss_cloister', 700),
      doorExit('e_abs_crown', 'right', -620, 620, 'crown_shrine', -500, 0, { requiresKey: 'crown_key' }),
    ],
    enemies: [],
    props: [
      { id: 'abs_u1', kind: 'reliquary', x: -290, y: 0 },
      { id: 'abs_u2', kind: 'candelabra', x: 290, y: -125 },
    ],
    breakableWalls: [],
    resources: [
      { id: 'res_abs_bone', kind: 'boneShards', amount: 3, x: -300, y: -125 },
    ],
    loreNotes: [
      {
        id: 'lore_abyss',
        x: 240,
        y: 0,
        titleKey: 'lore_abyss_t',
        bodyKey: 'lore_abyss_b',
        title: 'Crimson Covenant',
        text: 'Below the gilded furnace waits Vespera, Regent of the Night Eternal. Her Crown Key opens the ascent to Azaroth.',
      },
    ],
    levers: [],
  },
  {
    id: 'abyss_cloister',
    regionTier: 5,
    theme: 'abyss',
    name: 'Thorned Corridor',
    mapX: 7,
    mapY: 4,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -500, y: -155, w: 200 },
      { x: -100, y: -200, w: 220 },
      { x: 300, y: -155, w: 200 },
    ],
    slopes: [
      { id: 'sl_abc_1', x1: -500, y1: 0, x2: -240, y2: -64, kind: 'ramp' },
      { id: 'sl_abc_2', x1: -240, y1: -64, x2: 0, y2: -28, kind: 'ramp' },
      { id: 'sl_abc_3', x1: 0, y1: -28, x2: 240, y2: -68, kind: 'ramp' },
      { id: 'sl_abc_4', x1: 240, y1: -68, x2: 490, y2: 0, kind: 'ramp' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_abc_1', kind: 'spikes', x: -35, y: -28, w: 72, h: 22, cycleSec: 2.6, phaseOffset: 0, damage: 30 },
      { id: 'tr_abc_2', kind: 'pendulum', x: 240, y: -440, length: 270, swingAmp: 0.72, cycleSec: 2.2, phaseOffset: 0.8, damage: 34 },
    ],
    exits: [
      doorExit('e_abc_r', 'right', -820, 820, 'abyss_shrine', -500),
      doorExit('e_abc_l', 'left', -820, 820, 'abyss_b1', 460),
    ],
    enemies: [
      { id: 'en_abc_1', kind: 'sentinel_knight', x: -250, y: 0, patrolSpan: 150, tier: 5, elite: true },
      { id: 'en_abc_2', kind: 'crypt_hound', x: 220, y: 0, patrolSpan: 200, tier: 5 },
      { id: 'en_abc_3', kind: 'cinder_wisp', x: 0, y: -255, patrolSpan: 160, tier: 5 },
    ],
    props: [
      { id: 'abc_u1', kind: 'urn', x: -460, y: 0 },
      { id: 'abc_u2', kind: 'reliquary', x: 420, y: 0 },
    ],
    breakableWalls: [
      { id: 'wall_ab_cl', x: 560, y: -145, w: 48, h: 145, hp: 3 },
    ],
    resources: [
      {
        id: 'res_abc_rel',
        kind: 'cinderRelics',
        amount: 2,
        x: 690,
        y: 0,
        hiddenBehindWallId: 'wall_ab_cl',
      },
      { id: 'res_abc_iron', kind: 'ironShards', amount: 3, x: -410, y: -130 },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'abyss_b1',
    tier: 5,
    theme: 'abyss',
    name: 'Sanctum of Thorns',
    mapX: 6,
    mapY: 4,
    bossId: 'penitent',
    bossBonusResource: { kind: 'ironShards', amount: 3 },
    exits: [
      doorExit('e_abb1_r', 'right', -580, 580, 'abyss_cloister', -700),
      doorExit('e_abb1_l', 'left', -580, 580, 'abyss_b2', 460),
    ],
  }),
  bossRoom({
    id: 'abyss_b2',
    tier: 5,
    theme: 'abyss',
    name: 'Blood Eclipse',
    mapX: 5,
    mapY: 4,
    bossId: 'bleedmoon',
    bossBonusResource: { kind: 'boneShards', amount: 3 },
    exits: [
      doorExit('e_abb2_r', 'right', -580, 580, 'abyss_b1', -460),
      doorExit('e_abb2_l', 'left', -580, 580, 'abyss_vault', 700),
    ],
  }),
  {
    id: 'abyss_vault',
    regionTier: 5,
    theme: 'abyss',
    name: 'Reliquary Vault',
    mapX: 4,
    mapY: 4,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -500, y: -150, w: 190 },
      { x: -110, y: -200, w: 220 },
      { x: 310, y: -150, w: 190 },
    ],
    slopes: [
      { id: 'sl_abv_1', x1: -560, y1: 0, x2: -320, y2: -70, kind: 'steps' },
      { id: 'sl_abv_2', x1: -320, y1: -70, x2: 320, y2: -70, kind: 'terrace' },
      { id: 'sl_abv_3', x1: 320, y1: -70, x2: 560, y2: 0, kind: 'steps' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_abv_1', kind: 'ember_vent', x: -180, y: -70, w: 58, h: 120, cycleSec: 2.7, phaseOffset: 0, damage: 34 },
      { id: 'tr_abv_2', kind: 'ember_vent', x: 180, y: -70, w: 58, h: 120, cycleSec: 2.7, phaseOffset: 1.35, damage: 34 },
      { id: 'tr_abv_3', kind: 'spikes', x: -40, y: -70, w: 80, h: 22, cycleSec: 2.4, phaseOffset: 0.6, damage: 32 },
    ],
    exits: [
      doorExit('e_abv_r', 'right', -820, 820, 'abyss_b2', -460),
      doorExit('e_abv_l', 'left', -820, 820, 'abyss_b3', 460),
      doorExit('e_abv_d', 'top', -820, 820, 'abyss_b4', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
    enemies: [
      { id: 'en_abv_1', kind: 'sentinel_knight', x: -240, y: 0, patrolSpan: 150, tier: 5, elite: true },
      { id: 'en_abv_2', kind: 'sentinel_knight', x: 260, y: 0, patrolSpan: 150, tier: 5 },
    ],
    props: [
      { id: 'abv_u1', kind: 'reliquary', x: -500, y: 0 },
      { id: 'abv_u2', kind: 'urn', x: 460, y: 0 },
    ],
    breakableWalls: [
      { id: 'floor_ab_vault', x: -65, y: -162, w: 130, h: 18, hp: 1, kind: 'floor' },
    ],
    resources: [
      { id: 'res_abv_offer', kind: 'shrineOfferings', amount: 2, x: 0, y: -155 },
      { id: 'res_abv_ash', kind: 'ash_cache', amount: 1850, x: 400, y: -130 },
      {
        id: 'res_abv_floor_rel',
        kind: 'cinderRelics',
        amount: 1,
        x: 60,
        y: 0,
        hiddenBehindWallId: 'floor_ab_vault',
      },
    ],
    loreNotes: [],
    levers: [
      { id: 'lev_ab_1', shortcutId: 'sc_abyss_1', x: -400, y: -130, label: 'Vault Lever' },
    ],
  },
  bossRoom({
    id: 'abyss_b3',
    tier: 5,
    theme: 'abyss',
    name: 'Shadow Well',
    mapX: 3,
    mapY: 4,
    bossId: 'voidstalk',
    bossBonusResource: { kind: 'ironShards', amount: 3 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_abb3_r', 'right', -580, 580, 'abyss_vault', -700),
      doorExit('e_abb3_d', 'top', -580, 580, 'abyss_b5', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
  }),
  bossRoom({
    id: 'abyss_b4',
    tier: 5,
    theme: 'abyss',
    name: 'Sealed Choir',
    mapX: 4,
    mapY: 5,
    bossId: 'reliquary',
    bossBonusResource: { kind: 'shrineOfferings', amount: 1 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_abb4_u', 'top', -580, 580, 'abyss_vault', 0, -200, { xOffset: 0, y: -345, h: 145 }),
      doorExit('e_abb4_l', 'left', -580, 580, 'abyss_b5', 460),
      doorExit('e_abb4_r', 'right', -580, 580, 'abyss_vault', -700, 0, {
        doorId: 'door_abyss_b4_east',
        directOpen: true,
      }),
    ],
  }),
  bossRoom({
    id: 'abyss_b5',
    tier: 5,
    theme: 'abyss',
    name: 'Lunar Sanctum',
    mapX: 3,
    mapY: 5,
    bossId: 'abysslord',
    bossGrantKey: 'crown_key',
    bossBonusResource: { kind: 'cinderRelics', amount: 2 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_abb5_r', 'right', -580, 580, 'abyss_b4', -460),
      doorExit('e_abb5_u', 'top', -580, 580, 'abyss_b3', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
  }),

  // ==================== REGION VI: CROWN OF ASH (TIER 6) ====================
  {
    id: 'crown_shrine',
    regionTier: 6,
    theme: 'crown',
    name: 'Zenith Pyre',
    mapX: 7,
    mapY: 1,
    left: -620,
    right: 620,
    groundY: 0,
    ceilY: -460,
    shrineId: 'shrine_crown',
    shrineX: 0,
    isHub: true,
    platforms: [
      { x: 180, y: -125, w: 180 },
      { x: -50, y: -130, w: 160 },
      { x: -280, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_cws_l', 'left', -620, 620, 'crown_steps', 680),
      doorExit('e_cws_u', 'top', -620, 620, 'crown_b1', 0, -200, { xOffset: -180, y: -345, h: 145 }),
      doorExit('e_cws_ab', 'right', -620, 620, 'abyss_shrine', 500),
    ],
    enemies: [],
    props: [
      { id: 'cws_u1', kind: 'reliquary', x: -300, y: 0 },
      { id: 'cws_u2', kind: 'candelabra', x: 300, y: -125 },
    ],
    breakableWalls: [],
    resources: [
      { id: 'res_cws_offer', kind: 'shrineOfferings', amount: 2, x: -300, y: -125 },
    ],
    loreNotes: [
      {
        id: 'lore_crown',
        x: 220,
        y: 0,
        titleKey: 'lore_crown_t',
        bodyKey: 'lore_crown_b',
        title: 'Final Mandate',
        text: 'Five sovereigns bar the eclipsed throne of Azaroth. Strike true, for the First Flame awaits judgment.',
      },
    ],
    levers: [],
  },
  {
    id: 'crown_steps',
    regionTier: 6,
    theme: 'crown',
    name: 'Oathkeeper Steps',
    mapX: 6,
    mapY: 1,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -500, y: -150, w: 190 },
      { x: -110, y: -200, w: 220 },
      { x: 310, y: -150, w: 190 },
    ],
    slopes: [
      { id: 'sl_cwst_1', x1: -560, y1: 0, x2: -220, y2: -76, kind: 'steps' },
      { id: 'sl_cwst_2', x1: -220, y1: -76, x2: 220, y2: -76, kind: 'terrace' },
      { id: 'sl_cwst_3', x1: 220, y1: -76, x2: 560, y2: 0, kind: 'steps' },
    ],
    hasTraps: false,
    exits: [
      doorExit('e_cwst_r', 'right', -820, 820, 'crown_shrine', -500),
      doorExit('e_cwst_u', 'top', -820, 820, 'crown_bridge', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
    enemies: [
      { id: 'en_cwst_1', kind: 'sentinel_knight', x: -240, y: 0, patrolSpan: 150, tier: 6, elite: true },
      { id: 'en_cwst_2', kind: 'penitent_guard', x: 240, y: 0, patrolSpan: 170, tier: 6 },
      { id: 'en_cwst_3', kind: 'cinder_wisp', x: 100, y: -255, patrolSpan: 160, tier: 6 },
    ],
    props: [
      { id: 'cwst_u1', kind: 'reliquary', x: -460, y: 0 },
      { id: 'cwst_u2', kind: 'urn', x: 460, y: 0 },
    ],
    breakableWalls: [
      { id: 'wall_cw_st', x: -620, y: -145, w: 48, h: 145, hp: 3 },
    ],
    resources: [
      {
        id: 'res_cwst_rel',
        kind: 'cinderRelics',
        amount: 2,
        x: -730,
        y: 0,
        hiddenBehindWallId: 'wall_cw_st',
      },
      { id: 'res_cwst_iron', kind: 'ironShards', amount: 4, x: 400, y: -130 },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'crown_b1',
    tier: 6,
    theme: 'crown',
    name: 'Oathkeeper Court',
    mapX: 7,
    mapY: 0,
    bossId: 'ashenknight',
    bossBonusResource: { kind: 'ironShards', amount: 3 },
    extraPlatforms: [
      { x: -330, y: -125, w: 170 },
      { x: 160, y: -125, w: 170 },
      { x: -100, y: -200, w: 200 },
    ],
    exits: [
      doorExit('e_cwb1_d', 'top', -580, 580, 'crown_shrine', -180, -200, { xOffset: 0, y: -345, h: 145 }),
      doorExit('e_cwb1_r', 'right', -580, 580, 'crown_b2', -460),
      doorExit('e_cwb1_l', 'left', -580, 580, 'crown_bridge', 680),
    ],
  }),
  bossRoom({
    id: 'crown_b2',
    tier: 6,
    theme: 'crown',
    name: 'Dawn Bastion',
    mapX: 8,
    mapY: 0,
    bossId: 'sunbreaker',
    bossBonusResource: { kind: 'cinderRelics', amount: 2 },
    exits: [
      doorExit('e_cwb2_l', 'left', -580, 580, 'crown_b1', 460),
      doorExit('e_cwb2_r', 'right', -580, 580, 'crown_bridge', -700, 0, {
        doorId: 'door_dawn_to_nave',
        directOpen: true,
      }),
    ],
  }),
  {
    id: 'crown_bridge',
    regionTier: 6,
    theme: 'crown',
    name: 'Scorched Nave',
    mapX: 6,
    mapY: 0,
    left: -820,
    right: 820,
    groundY: 0,
    ceilY: -490,
    platforms: [
      { x: -500, y: -150, w: 190 },
      { x: -110, y: -200, w: 220 },
      { x: 310, y: -150, w: 190 },
    ],
    slopes: [
      { id: 'sl_cwbr_1', x1: -540, y1: 0, x2: -280, y2: -62, kind: 'ramp' },
      { id: 'sl_cwbr_2', x1: -280, y1: -62, x2: 0, y2: -86, kind: 'ramp' },
      { id: 'sl_cwbr_3', x1: 0, y1: -86, x2: 280, y2: -62, kind: 'ramp' },
      { id: 'sl_cwbr_4', x1: 280, y1: -62, x2: 540, y2: 0, kind: 'ramp' },
    ],
    hasTraps: true,
    traps: [
      { id: 'tr_cwbr_1', kind: 'pendulum', x: -180, y: -440, length: 265, swingAmp: 0.72, cycleSec: 2.2, phaseOffset: 0, damage: 38 },
      { id: 'tr_cwbr_2', kind: 'pendulum', x: 180, y: -440, length: 265, swingAmp: 0.72, cycleSec: 2.2, phaseOffset: 1.1, damage: 38 },
      { id: 'tr_cwbr_3', kind: 'ember_vent', x: 0, y: -86, w: 62, h: 120, cycleSec: 2.5, phaseOffset: 0.5, damage: 36 },
    ],
    exits: [
      doorExit('e_cwbr_r', 'right', -820, 820, 'crown_b1', -460),
      doorExit('e_cwbr_l', 'left', -820, 820, 'crown_b3', 460),
      doorExit('e_cwbr_d', 'top', -820, 820, 'crown_steps', 0, -200, { xOffset: 0, y: -345, h: 145 }),
    ],
    enemies: [
      { id: 'en_cwbr_1', kind: 'sentinel_knight', x: -240, y: 0, patrolSpan: 150, tier: 6, elite: true },
      { id: 'en_cwbr_2', kind: 'sentinel_knight', x: 240, y: 0, patrolSpan: 150, tier: 6, elite: true },
    ],
    props: [
      { id: 'cwbr_u1', kind: 'reliquary', x: -460, y: 0 },
      { id: 'cwbr_u2', kind: 'urn', x: 480, y: 0 },
    ],
    breakableWalls: [
      { id: 'floor_cw_bridge', x: -55, y: -162, w: 130, h: 18, hp: 1, kind: 'floor' },
    ],
    resources: [
      { id: 'res_cwbr_bone', kind: 'boneShards', amount: 4, x: 0, y: -155 },
      { id: 'res_cwbr_ash', kind: 'ash_cache', amount: 2600, x: -400, y: -130 },
      {
        id: 'res_cwbr_floor_ash',
        kind: 'ash_cache',
        amount: 2000,
        x: -50,
        y: 0,
        hiddenBehindWallId: 'floor_cw_bridge',
      },
    ],
    loreNotes: [],
    levers: [],
  },
  bossRoom({
    id: 'crown_b3',
    tier: 6,
    theme: 'crown',
    name: 'Wyrm Perch',
    mapX: 5,
    mapY: 0,
    bossId: 'dreadwyrm',
    bossBonusResource: { kind: 'boneShards', amount: 4 },
    exits: [
      doorExit('e_cwb3_r', 'right', -580, 580, 'crown_bridge', -700),
      doorExit('e_cwb3_l', 'left', -580, 580, 'crown_b4', 460),
    ],
  }),
  bossRoom({
    id: 'crown_b4',
    tier: 6,
    theme: 'crown',
    name: 'Fallen Throne',
    mapX: 4,
    mapY: 0,
    bossId: 'paleking',
    bossBonusResource: { kind: 'shrineOfferings', amount: 2 },
    exits: [
      doorExit('e_cwb4_r', 'right', -580, 580, 'crown_b3', -460),
      doorExit('e_cwb4_l', 'left', -580, 580, 'crown_b5', 460),
    ],
  }),
  bossRoom({
    id: 'crown_b5',
    tier: 6,
    theme: 'crown',
    name: 'Crown of Ash',
    mapX: 3,
    mapY: 0,
    bossId: 'cinderlord',
    bossBonusResource: { kind: 'cinderRelics', amount: 3 },
    exits: [
      doorExit('e_cwb5_r', 'right', -580, 580, 'crown_b4', -460),
    ],
  }),
];

// ==================== SPACED-OUT WORLD EXPANSION & CRAWL PASSAGES ====================
const CRAWL_ARCH_LAYOUTS: Record<string, NonNullable<RoomDef['crawlArches']>> = {
  // Region I: Ashen Courtyard
  courtyard_shrine: [
    { id: 'ca_cs_right', x: 520, w: 155, bottomY: -35, topY: -175, style: 'arch' },
  ],
  courtyard_gate: [
    { id: 'ca_cg_west', x: -940, w: 185, bottomY: -35, topY: -190, style: 'rubble' },
    { id: 'ca_cg_east', x: 840, w: 175, bottomY: -34, topY: -180, style: 'bridge' },
  ],
  courtyard_cloister: [
    { id: 'ca_cc_west', x: -980, w: 190, bottomY: -34, topY: -200, style: 'arch' },
    { id: 'ca_cc_east', x: 920, w: 175, bottomY: -35, topY: -185, style: 'rubble' },
  ],
  // Region II: Bee Catacombs
  crypt_ossuary: [
    { id: 'ca_cro_west', x: -1020, w: 205, bottomY: -36, topY: -195, style: 'rubble' },
    { id: 'ca_cro_east', x: 920, w: 190, bottomY: -36, topY: -185, style: 'arch' },
  ],
  crypt_mire: [
    { id: 'ca_crm_west', x: -1020, w: 200, bottomY: -36, topY: -190, style: 'bridge' },
    { id: 'ca_crm_east_mid', x: 300, w: 195, bottomY: -36, topY: -124, style: 'arch' },
    { id: 'ca_crm_east', x: 930, w: 190, bottomY: -36, topY: -195, style: 'arch' },
  ],
  // Region III: Frostveil Sanctum
  frost_nave: [
    { id: 'ca_frn_west', x: -960, w: 185, bottomY: -34, topY: -195, style: 'arch' },
    { id: 'ca_frn_east', x: 910, w: 175, bottomY: -35, topY: -180, style: 'bridge' },
  ],
  frost_gallery: [
    { id: 'ca_frg_west', x: -950, w: 180, bottomY: -35, topY: -190, style: 'arch' },
  ],
  // Region IV: Gilded Foundry
  foundry_furnace: [
    { id: 'ca_fof_west', x: -960, w: 190, bottomY: -34, topY: -185, style: 'bridge' },
    { id: 'ca_fof_east', x: 920, w: 185, bottomY: -34, topY: -195, style: 'rubble' },
  ],
  foundry_bridge: [
    { id: 'ca_fobr_west', x: -940, w: 175, bottomY: -35, topY: -185, style: 'bridge' },
    { id: 'ca_fobr_east', x: 920, w: 175, bottomY: -35, topY: -185, style: 'arch' },
  ],
  // Region V: Abyssal Reliquary
  abyss_cloister: [
    { id: 'ca_abc_west', x: -960, w: 190, bottomY: -34, topY: -195, style: 'arch' },
    { id: 'ca_abc_east', x: 920, w: 180, bottomY: -34, topY: -190, style: 'rubble' },
  ],
  abyss_vault: [
    { id: 'ca_abv_east', x: 920, w: 185, bottomY: -35, topY: -190, style: 'arch' },
  ],
  // Region VI: Crown of Ash
  crown_steps: [
    { id: 'ca_cwst_west', x: -960, w: 190, bottomY: -34, topY: -190, style: 'rubble' },
    { id: 'ca_cwst_east', x: 900, w: 175, bottomY: -34, topY: -190, style: 'arch' },
  ],
  crown_bridge: [
    { id: 'ca_cwbr_west', x: -950, w: 185, bottomY: -35, topY: -195, style: 'bridge' },
    { id: 'ca_cwbr_east', x: 920, w: 180, bottomY: -34, topY: -190, style: 'arch' },
  ],
};

// Track original bounds before expanding so incoming exit spawnX values shift cleanly
const ORIG_BOUNDS = new Map<string, { left: number; right: number }>();
for (const room of WORLD_ROOMS) {
  ORIG_BOUNDS.set(room.id, { left: room.left, right: room.right });
  // Double map grid coordinates so buffer exploration chambers sit cleanly on integer midpoints
  room.mapX *= 2;
  room.mapY *= 2;

  // Massive ~3x world expansion: spacious cathedrals, monumental hubs, sprawling ruin corridors
  const pad = room.bossId ? 760 : room.isHub ? 1160 : 2450;
  room.left -= pad;
  room.right += pad;

  // Move left/right exit archways cleanly inside the room interior (never buried in walls or clipped at edges)
  for (const ex of room.exits) {
    if (ex.side === 'left') {
      ex.w = Math.max(ex.w, 54);
      ex.x = room.left + 26;
    } else if (ex.side === 'right') {
      ex.w = Math.max(ex.w, 54);
      ex.x = room.right - ex.w - 26;
    }
  }

  // Enrich expanded wings with multi-tier platforms, props, and patrol encounters
  if (room.bossId) {
    // Monumental boss arena flanking elevated stone ledges (never blocking center or spawn runway)
    const westLedge = room.left + 210;
    const eastLedge = room.right - 390;
    room.platforms.push({ x: westLedge, y: -128, w: 180 });
    room.platforms.push({ x: eastLedge, y: -128, w: 180 });
    room.props.push(
      { id: `${room.id}_b_cnd_l`, kind: 'candelabra', x: room.left + 150, y: 0 },
      { id: `${room.id}_b_cnd_r`, kind: 'candelabra', x: room.right - 150, y: 0 },
      { id: `${room.id}_b_urn_l`, kind: 'urn', x: room.left + 320, y: 0 },
      { id: `${room.id}_b_urn_r`, kind: 'urn', x: room.right - 320, y: 0 }
    );
  } else if (room.isHub) {
    const westEdge = room.left + 190;
    const eastEdge = room.right - 370;
    room.platforms.push(
      { x: westEdge, y: -128, w: 180 },
      { x: westEdge + 360, y: -140, w: 190 },
      { x: eastEdge - 360, y: -140, w: 190 },
      { x: eastEdge, y: -128, w: 180 }
    );
    room.props.push(
      { id: `${room.id}_hub_cnd_l`, kind: 'candelabra', x: room.left + 260, y: 0 },
      { id: `${room.id}_hub_rel_l`, kind: 'reliquary', x: room.left + 640, y: 0 },
      { id: `${room.id}_hub_rel_r`, kind: 'reliquary', x: room.right - 640, y: 0 },
      { id: `${room.id}_hub_cnd_r`, kind: 'candelabra', x: room.right - 260, y: 0 }
    );
  } else {
    const tier = room.regionTier;
    const westSpan = [room.left + 220, room.left + 760, room.left + 1320, room.left + 1880];
    const eastSpan = [room.right - 400, room.right - 940, room.right - 1500, room.right - 2060];
    westSpan.forEach((px, i) => {
      const py = i % 2 === 0 ? -128 : -224;
      room.platforms.push({ x: px, y: py, w: 195 });
    });
    eastSpan.forEach((px, i) => {
      const py = i % 2 === 0 ? -128 : -224;
      room.platforms.push({ x: px, y: py, w: 195 });
    });
    // Populate expanded exploration wings with rich environmental props
    room.props.push(
      { id: `${room.id}_wx_urn1`, kind: 'urn', x: room.left + 160, y: 0 },
      { id: `${room.id}_wx_cnd1`, kind: 'candelabra', x: room.left + 490, y: 0 },
      { id: `${room.id}_wx_cr1`, kind: 'crate', x: room.left + 1040, y: 0 },
      { id: `${room.id}_wx_rel1`, kind: 'reliquary', x: room.left + 1620, y: 0 },
      { id: `${room.id}_ex_rel1`, kind: 'reliquary', x: room.right - 1620, y: 0 },
      { id: `${room.id}_ex_cr1`, kind: 'crate', x: room.right - 1040, y: 0 },
      { id: `${room.id}_ex_cnd1`, kind: 'candelabra', x: room.right - 490, y: 0 },
      { id: `${room.id}_ex_urn1`, kind: 'urn', x: room.right - 160, y: 0 }
    );
    // Add flanking patrol enemies so the 3x longer corridors stay tense and rewarding
    room.enemies.push(
      { id: `${room.id}_wx_e1`, kind: tier >= 4 ? 'sentinel_knight' : 'penitent_guard', x: room.left + 640, y: 0, patrolSpan: 220, tier },
      { id: `${room.id}_wx_e2`, kind: 'acolyte', x: room.left + 1460, y: 0, patrolSpan: 190, tier },
      { id: `${room.id}_ex_e1`, kind: tier >= 3 ? 'crypt_hound' : 'acolyte', x: room.right - 1460, y: 0, patrolSpan: 210, tier },
      { id: `${room.id}_ex_e2`, kind: tier >= 4 ? 'sentinel_knight' : 'penitent_guard', x: room.right - 640, y: 0, patrolSpan: 220, tier },
      { id: `${room.id}_wx_wisp`, kind: 'cinder_wisp', x: room.left + 1180, y: -265, patrolSpan: 180, tier }
    );
  }

  // Inject curated crawl-required passages (collapsed arches, under-bridge tunnels, rubble gaps)
  const arches = CRAWL_ARCH_LAYOUTS[room.id];
  if (arches) {
    room.crawlArches = arches;
  }
}

// Re-align left/right entrance spawnX positions to match widened room walls (with generous runway)
const ROOM_MAP = new Map<string, RoomDef>(WORLD_ROOMS.map((r) => [r.id, r]));
for (const room of WORLD_ROOMS) {
  for (const ex of room.exits) {
    const target = ROOM_MAP.get(ex.toRoomId);
    const orig = ORIG_BOUNDS.get(ex.toRoomId);
    if (!target || !orig) continue;
    if (ex.side === 'right' && ex.spawnX <= orig.left + 180) {
      ex.spawnX = target.left + 122;
    } else if (ex.side === 'left' && ex.spawnX >= orig.right - 180) {
      ex.spawnX = target.right - 122;
    }
  }
}

// ==================== BOSS SPACING: 18 DEDICATED EXPLORATION BUFFER CORRIDORS ====================
interface BossBufferSpec {
  id: string;
  aId: string;
  bId: string;
  name: string;
  checkpointEn: string;
  checkpointAr: string;
  crawlStyle?: 'arch' | 'bridge' | 'rubble';
}

const BOSS_BUFFER_SPECS: BossBufferSpec[] = [
  // Tier 1: Ashen Courtyard
  { id: 'buf_cb1_cb2', aId: 'courtyard_b1', bId: 'courtyard_b2', name: 'Ashfall Rampart', checkpointEn: 'Rampart Brazier', checkpointAr: 'موقد المتراس', crawlStyle: 'arch' },
  { id: 'buf_cb4_cb5', aId: 'courtyard_b4', bId: 'courtyard_b5', name: 'Pilgrim Boneyard', checkpointEn: 'Boneyard Cairn', checkpointAr: 'رجم المقبرة', crawlStyle: 'rubble' },
  { id: 'buf_cb3_cb5', aId: 'courtyard_b3', bId: 'courtyard_b5', name: 'Belfry Ascent', checkpointEn: 'Belfry Landing', checkpointAr: 'منصة برج الجرس', crawlStyle: 'bridge' },
  // Tier 2: Bee Catacombs
  { id: 'buf_crb1_crb2', aId: 'crypt_b1', bId: 'crypt_b2', name: 'Marrow Causeway', checkpointEn: 'Tallow Vigil', checkpointAr: 'مراقب الشحم', crawlStyle: 'arch' },
  { id: 'buf_crb3_crb5', aId: 'crypt_b3', bId: 'crypt_b5', name: 'Waxen Shaft', checkpointEn: 'Comb Threshold', checkpointAr: 'عتبة الشمع', crawlStyle: 'rubble' },
  { id: 'buf_crb4_crb5', aId: 'crypt_b4', bId: 'crypt_b5', name: 'Lantern Colonnade', checkpointEn: 'Moth Lantern', checkpointAr: 'فانوس العث', crawlStyle: 'bridge' },
  // Tier 3: Frostveil Sanctum
  { id: 'buf_frb1_frb2', aId: 'frost_b1', bId: 'frost_b2', name: 'Rimewind Cloister', checkpointEn: 'Rime Cairn', checkpointAr: 'رجم الصقيع', crawlStyle: 'arch' },
  { id: 'buf_frb3_frb5', aId: 'frost_b3', bId: 'frost_b5', name: 'Glacial Stair', checkpointEn: 'Icicle Landing', checkpointAr: 'درج الجليد', crawlStyle: 'bridge' },
  { id: 'buf_frb4_frb5', aId: 'frost_b4', bId: 'frost_b5', name: 'Shattered Chorus Hall', checkpointEn: 'Choir Hearth', checkpointAr: 'موقد الجوقة', crawlStyle: 'rubble' },
  // Tier 4: Gilded Foundry
  { id: 'buf_fob1_fob2', aId: 'foundry_b1', bId: 'foundry_b2', name: 'Slag Conveyor Span', checkpointEn: 'Boiler Valve', checkpointAr: 'صمام المرجل', crawlStyle: 'bridge' },
  { id: 'buf_fob3_fob5', aId: 'foundry_b3', bId: 'foundry_b5', name: 'Cinder Pipeline', checkpointEn: 'Steam Vent', checkpointAr: 'منفذ البخار', crawlStyle: 'rubble' },
  { id: 'buf_fob4_fob5', aId: 'foundry_b4', bId: 'foundry_b5', name: 'Imperial Anvil Walk', checkpointEn: 'Foundry Anvil', checkpointAr: 'سندان المسبك', crawlStyle: 'arch' },
  // Tier 5: Abyssal Reliquary
  { id: 'buf_abb1_abb2', aId: 'abyss_b1', bId: 'abyss_b2', name: 'Briar Cloister', checkpointEn: 'Thorn Altar', checkpointAr: 'مذبح الشوك', crawlStyle: 'rubble' },
  { id: 'buf_abb3_abb5', aId: 'abyss_b3', bId: 'abyss_b5', name: 'Void Gallery', checkpointEn: 'Umbral Beacon', checkpointAr: 'منارة الظلال', crawlStyle: 'arch' },
  { id: 'buf_abb4_abb5', aId: 'abyss_b4', bId: 'abyss_b5', name: 'Reliquary Bridge', checkpointEn: 'Seal Watch', checkpointAr: 'حراسة الختم', crawlStyle: 'bridge' },
  // Tier 6: Crown of Ash
  { id: 'buf_cwb1_cwb2', aId: 'crown_b1', bId: 'crown_b2', name: 'Oathkeepers Causeway', checkpointEn: 'Gilded Cairn', checkpointAr: 'رجم المذهب', crawlStyle: 'arch' },
  { id: 'buf_cwb3_cwb4', aId: 'crown_b3', bId: 'crown_b4', name: 'Wyrmbone Terrace', checkpointEn: 'Ash Terrace', checkpointAr: 'شرفة الرماد', crawlStyle: 'rubble' },
  { id: 'buf_cwb4_cwb5', aId: 'crown_b4', bId: 'crown_b5', name: 'First Flame Approach', checkpointEn: 'Zenith Vigil', checkpointAr: 'مراقب الذروة', crawlStyle: 'bridge' },
];

const BUFFER_HALF_W = 2400; // 4,800px expansive ruin corridors between every boss pair
const BUFFER_RESOURCE_BY_TIER: Record<BossTierId, ResourceKey> = {
  1: 'ironShards',
  2: 'boneShards',
  3: 'ironShards',
  4: 'cinderRelics',
  5: 'boneShards',
  6: 'shrineOfferings',
};

for (let i = 0; i < BOSS_BUFFER_SPECS.length; i++) {
  const spec = BOSS_BUFFER_SPECS[i];
  const roomA = ROOM_MAP.get(spec.aId);
  const roomB = ROOM_MAP.get(spec.bId);
  if (!roomA || !roomB) continue;

  const exAB = roomA.exits.find((e) => e.toRoomId === roomB.id);
  const exBA = roomB.exits.find((e) => e.toRoomId === roomA.id);
  if (!exAB && !exBA) continue;

  const tier = roomA.regionTier;
  const theme = roomA.theme;
  const left = -BUFFER_HALF_W;
  const right = BUFFER_HALF_W;
  const returnToAX = roomA.left + 125;
  const returnToBX = roomB.right - 125;

  // Choose clean return spawn coords in each boss room (match ground or balcony platform)
  const spawnInA = exBA ? { x: exBA.spawnX, y: exBA.spawnY } : { x: returnToAX, y: 0 };
  const spawnInB = exAB ? { x: exAB.spawnX, y: exAB.spawnY } : { x: returnToBX, y: 0 };

  // Build connecting exits inside the new buffer corridor
  const bufExits: RoomExitDef[] = [
    doorExit(`${spec.id}_to_a`, 'left', left, right, roomA.id, spawnInA.x, spawnInA.y),
    doorExit(`${spec.id}_to_b`, 'right', left, right, roomB.id, spawnInB.x, spawnInB.y),
  ];

  // Redirect original boss-room exits to route cleanly through the buffer corridor
  if (exAB) {
    exAB.toRoomId = spec.id;
    exAB.spawnX = left + 122;
    exAB.spawnY = 0;
  }
  if (exBA) {
    exBA.toRoomId = spec.id;
    exBA.spawnX = right - 122;
    exBA.spawnY = 0;
  }

  const bufferRoom: RoomDef = {
    id: spec.id,
    regionTier: tier,
    theme,
    name: spec.name,
    mapX: Math.round((roomA.mapX + roomB.mapX) * 0.5),
    mapY: Math.round((roomA.mapY + roomB.mapY) * 0.5),
    left,
    right,
    groundY: 0,
    ceilY: -440,
    checkpointX: 0,
    checkpointLabelEn: spec.checkpointEn,
    checkpointLabelAr: spec.checkpointAr,
    platforms: [
      { x: -2060, y: -124, w: 200 },
      { x: -1620, y: -214, w: 220 },
      { x: -1160, y: -130, w: 210 },
      { x: -640, y: -222, w: 220 },
      { x: -140, y: -128, w: 280 },
      { x: 420, y: -222, w: 220 },
      { x: 960, y: -130, w: 210 },
      { x: 1420, y: -214, w: 220 },
      { x: 1860, y: -124, w: 200 },
    ],
    slopes: [
      { id: `${spec.id}_sl1`, x1: -1020, y1: 0, x2: -820, y2: -46, kind: 'ramp' },
      { id: `${spec.id}_sl2`, x1: -820, y1: -46, x2: -480, y2: -46, kind: 'terrace' },
      { id: `${spec.id}_sl3`, x1: -480, y1: -46, x2: -280, y2: 0, kind: 'ramp' },
    ],
    exits: bufExits,
    enemies: [
      { id: `${spec.id}_e1`, kind: tier >= 4 ? 'sentinel_knight' : 'penitent_guard', x: -1580, y: 0, patrolSpan: 240, tier },
      { id: `${spec.id}_e2`, kind: 'acolyte', x: -920, y: 0, patrolSpan: 220, tier },
      { id: `${spec.id}_e3`, kind: 'cinder_wisp', x: -460, y: -270, patrolSpan: 200, tier },
      { id: `${spec.id}_e4`, kind: tier >= 3 ? 'crypt_hound' : 'penitent_guard', x: 760, y: 0, patrolSpan: 260, tier },
      { id: `${spec.id}_e5`, kind: tier >= 2 ? 'sentinel_knight' : 'acolyte', x: 1580, y: 0, patrolSpan: 240, tier },
    ],
    props: [
      { id: `${spec.id}_p1`, kind: 'urn', x: -2180, y: 0 },
      { id: `${spec.id}_p2`, kind: 'candelabra', x: -1820, y: 0 },
      { id: `${spec.id}_p3`, kind: 'reliquary', x: -1240, y: 0 },
      { id: `${spec.id}_p4`, kind: 'crate', x: -720, y: -46 },
      { id: `${spec.id}_p5`, kind: 'candelabra', x: -210, y: 0 },
      { id: `${spec.id}_p6`, kind: 'candelabra', x: 210, y: 0 },
      { id: `${spec.id}_p7`, kind: 'reliquary', x: 720, y: 0 },
      { id: `${spec.id}_p8`, kind: 'crate', x: 1240, y: 0 },
      { id: `${spec.id}_p9`, kind: 'candelabra', x: 1820, y: 0 },
      { id: `${spec.id}_p10`, kind: 'urn', x: 2180, y: 0 },
    ],
    breakableWalls: [],
    resources: [
      {
        id: `res_${spec.id}_cache`,
        kind: i % 2 === 0 ? BUFFER_RESOURCE_BY_TIER[tier] : 'ash_cache',
        amount: i % 2 === 0 ? 1 : 220 + tier * 95,
        x: i % 2 === 0 ? -1510 : 1530,
        y: -254,
      },
    ],
    loreNotes: [],
    levers: [],
    crawlArches: spec.crawlStyle
      ? [
          {
            id: `ca_${spec.id}`,
            x: i % 2 === 0 ? -1290 : 1140,
            w: 185,
            bottomY: -35,
            topY: -188,
            style: spec.crawlStyle,
          },
        ]
      : undefined,
  };

  WORLD_ROOMS.push(bufferRoom);
  ROOM_MAP.set(bufferRoom.id, bufferRoom);
}

export function getRoomById(id: string): RoomDef {
  return ROOM_MAP.get(id) ?? WORLD_ROOMS[0];
}

export function getShrineById(id: ShrineId): ShrineInfo {
  return SHRINES.find((s) => s.id === id) ?? SHRINES[0];
}

export function getTotalSecretWalls(): number {
  return WORLD_ROOMS.reduce((acc, r) => acc + r.breakableWalls.length, 0);
}

export function getTotalLoreNotes(): number {
  return WORLD_ROOMS.reduce((acc, r) => acc + r.loreNotes.length, 0);
}

export function getTotalResourceNodes(): number {
  return WORLD_ROOMS.reduce((acc, r) => acc + r.resources.length, 0);
}

export function getWorldCompletionPct(save: SaveData): number {
  const bossPct = (save.defeatedBosses.length / 30) * 50;
  const roomPct = (Math.min(save.discoveredRooms.length, WORLD_ROOMS.length) / WORLD_ROOMS.length) * 20;
  const shrinePct = (Math.min(save.discoveredShrines.length, SHRINES.length) / SHRINES.length) * 10;
  const wallTotal = Math.max(1, getTotalSecretWalls());
  const wallPct = (Math.min(save.brokenWalls.length, wallTotal) / wallTotal) * 10;
  const loreTotal = Math.max(1, getTotalLoreNotes());
  const lorePct = (Math.min(save.readLore.length, loreTotal) / loreTotal) * 10;
  return Math.min(100, Math.round(bossPct + roomPct + shrinePct + wallPct + lorePct));
}

export function getBossRoomId(bossId: BossId): string | undefined {
  return WORLD_ROOMS.find((r) => r.bossId === bossId)?.id;
}
