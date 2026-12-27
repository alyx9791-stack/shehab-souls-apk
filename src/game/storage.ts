import { VALID_BOSS_IDS } from './bosses';
import {
  AshSpellId,
  BossId,
  CharacterSkinId,
  CharmId,
  DifficultyId,
  GraphicsQualityId,
  KeyId,
  LanguageCode,
  NpcId,
  OrientationMode,
  PerkId,
  QuestId,
  QuestProgress,
  RelicId,
  ResourceBag,
  SaveData,
  ShrineId,
  SkillNodeId,
  StatKey,
  STAT_META,
  SwordSkinId,
  TouchButtonLayout,
  TouchControlId,
  TouchHudConfig,
  TraversalAbilityId,
} from './types';
import { ASH_SPELLS, CHARMS, MAX_CHARM_NOTCHES, MAX_NAIL_LEVEL, SKILL_NODES } from './expansions';
import { CHARACTER_SKINS, MAX_LEVEL, SWORD_QUESTS, SWORD_SKINS } from './progression';
import { normalizeStarterStage } from './skinTraits';
import { normalizeStarterSwordStage } from './swordTraits';
import { DEFAULT_UI_THEME_ID } from './themes';

const STORAGE_KEY = 'shehab_souls_save_v1';
const BACKUP_STORAGE_KEY = 'shehab_souls_save_backup_v1';
const LEGACY_STORAGE_KEY = 'cinderfall_save_v1';
const TOUCH_HUD_PREF_KEY = 'shehab_souls_touch_hud_v1';

export type TouchHudPresetId = 'default' | 'compact' | 'pro_claw';

export const TOUCH_CONTROL_IDS: TouchControlId[] = [
  'joystick',
  'sprint',
  'slide',
  'roll',
  'jump',
  'attack',
  'heavy',
  'parry',
  'heal',
  'spells',
];

export const DEFAULT_TOUCH_HUD: TouchHudConfig = {
  joystick: { xPct: 12, yPct: 76, scale: 1, visible: true },
  sprint: { xPct: 26, yPct: 80, scale: 0.94, visible: true },
  slide: { xPct: 56, yPct: 85, scale: 0.92, visible: true },
  roll: { xPct: 67, yPct: 85, scale: 0.98, visible: true },
  jump: { xPct: 79, yPct: 85, scale: 1, visible: true },
  attack: { xPct: 91, yPct: 82, scale: 1.04, visible: true },
  heavy: { xPct: 91, yPct: 59, scale: 0.96, visible: true },
  parry: { xPct: 80, yPct: 60, scale: 0.96, visible: true },
  heal: { xPct: 68, yPct: 60, scale: 0.92, visible: true },
  spells: { xPct: 81, yPct: 39, scale: 0.94, visible: true },
};

export const TOUCH_HUD_PRESETS: Record<TouchHudPresetId, { hud: TouchHudConfig; opacity: number; compact: boolean }> = {
  default: {
    hud: DEFAULT_TOUCH_HUD,
    opacity: 0.92,
    compact: false,
  },
  compact: {
    hud: {
      joystick: { xPct: 11, yPct: 78, scale: 0.92, visible: true },
      sprint: { xPct: 24, yPct: 82, scale: 0.88, visible: true },
      slide: { xPct: 60, yPct: 87, scale: 0.86, visible: true },
      roll: { xPct: 70, yPct: 87, scale: 0.92, visible: true },
      jump: { xPct: 81, yPct: 87, scale: 0.94, visible: true },
      attack: { xPct: 92, yPct: 82, scale: 0.98, visible: true },
      heavy: { xPct: 92, yPct: 61, scale: 0.9, visible: true },
      parry: { xPct: 82, yPct: 63, scale: 0.9, visible: true },
      heal: { xPct: 72, yPct: 63, scale: 0.86, visible: true },
      spells: { xPct: 84, yPct: 43, scale: 0.86, visible: true },
    },
    opacity: 0.84,
    compact: true,
  },
  pro_claw: {
    hud: {
      joystick: { xPct: 13, yPct: 76, scale: 1.04, visible: true },
      sprint: { xPct: 12, yPct: 51, scale: 0.92, visible: true },
      slide: { xPct: 58, yPct: 84, scale: 0.94, visible: true },
      roll: { xPct: 69, yPct: 84, scale: 1.02, visible: true },
      jump: { xPct: 81, yPct: 84, scale: 1.06, visible: true },
      attack: { xPct: 91, yPct: 74, scale: 1.08, visible: true },
      heavy: { xPct: 80, yPct: 52, scale: 0.98, visible: true },
      parry: { xPct: 91, yPct: 46, scale: 1.0, visible: true },
      heal: { xPct: 68, yPct: 60, scale: 0.94, visible: true },
      spells: { xPct: 74, yPct: 33, scale: 0.92, visible: true },
    },
    opacity: 0.9,
    compact: false,
  },
};

export function cloneDefaultTouchHud(): TouchHudConfig {
  const out = {} as TouchHudConfig;
  for (const id of TOUCH_CONTROL_IDS) {
    out[id] = { ...DEFAULT_TOUCH_HUD[id] };
  }
  return out;
}

export function getTouchHudPreset(id: TouchHudPresetId): { hud: TouchHudConfig; opacity: number; compact: boolean } {
  const preset = TOUCH_HUD_PRESETS[id] ?? TOUCH_HUD_PRESETS.default;
  const hud = {} as TouchHudConfig;
  for (const ctrlId of TOUCH_CONTROL_IDS) {
    hud[ctrlId] = { ...preset.hud[ctrlId] };
  }
  return { hud: sanitizeTouchHud(hud), opacity: preset.opacity, compact: preset.compact };
}

export function sanitizeTouchHud(raw: unknown): TouchHudConfig {
  const defaults = cloneDefaultTouchHud();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<Record<TouchControlId, Partial<TouchButtonLayout>>>;
  for (const id of TOUCH_CONTROL_IDS) {
    const item = obj[id];
    if (!item || typeof item !== 'object') continue;
    const minX = id === 'joystick' ? 8 : 6;
    const maxX = id === 'joystick' ? 42 : 95;
    const minY = 25; // Keep clear of top vitals, boss bar, and Online Room badge
    const maxY = 92;
    const xPct =
      typeof item.xPct === 'number' && Number.isFinite(item.xPct)
        ? Math.max(minX, Math.min(maxX, item.xPct))
        : defaults[id].xPct;
    const yPct =
      typeof item.yPct === 'number' && Number.isFinite(item.yPct)
        ? Math.max(minY, Math.min(maxY, item.yPct))
        : defaults[id].yPct;
    const scale =
      typeof item.scale === 'number' && Number.isFinite(item.scale)
        ? Math.max(0.7, Math.min(1.45, item.scale))
        : defaults[id].scale;
    const visible = typeof item.visible === 'boolean' ? item.visible : defaults[id].visible;
    const opacity =
      typeof item.opacity === 'number' && Number.isFinite(item.opacity)
        ? Math.max(0.35, Math.min(1, item.opacity))
        : undefined;
    defaults[id] = opacity !== undefined ? { xPct, yPct, scale, visible, opacity } : { xPct, yPct, scale, visible };
  }
  return defaults;
}

const VALID_LANGUAGES: ReadonlySet<LanguageCode> = new Set([
  'en',
  'ar',
  'fr',
  'es',
  'pt',
  'de',
  'it',
  'ru',
  'tr',
  'zh',
  'ja',
  'ko',
]);

const VALID_DIFFICULTIES: ReadonlySet<DifficultyId> = new Set([
  'pilgrim',
  'penitent',
  'zealot',
  'torment',
]);

const VALID_SHRINES: ReadonlySet<ShrineId> = new Set([
  'shrine_courtyard',
  'shrine_crypt',
  'shrine_frost',
  'shrine_foundry',
  'shrine_abyss',
  'shrine_crown',
]);

const VALID_KEYS: ReadonlySet<KeyId> = new Set([
  'crypt_key',
  'rime_sigil',
  'foundry_key',
  'abyssal_seal',
  'crown_key',
]);

const VALID_PERKS: ReadonlySet<PerkId> = new Set([
  'ember_leech',
  'iron_riposte',
  'ash_collector',
  'hollow_grace',
  'blood_temper',
  'penitent_stride',
]);

const VALID_CHAR_SKINS: ReadonlySet<CharacterSkinId> = new Set(CHARACTER_SKINS.map((s) => s.id));
const VALID_SWORD_SKINS: ReadonlySet<SwordSkinId> = new Set(SWORD_SKINS.map((s) => s.id));
const VALID_QUESTS: ReadonlySet<QuestId> = new Set(SWORD_QUESTS.map((q) => q.id));
const VALID_CHARMS: ReadonlySet<CharmId> = new Set(CHARMS.map((c) => c.id));
const VALID_SKILLS: ReadonlySet<SkillNodeId> = new Set(SKILL_NODES.map((n) => n.id));
const VALID_SPELLS: ReadonlySet<AshSpellId> = new Set(ASH_SPELLS.map((s) => s.id));
const VALID_ABILITIES: ReadonlySet<TraversalAbilityId> = new Set([
  'double_jump',
  'air_dash',
  'ground_slam',
]);
const DEFAULT_NPC_PROGRESS: Record<NpcId, number> = {
  vorr: 0,
  mirel: 0,
  aldric: 0,
  elara: 0,
};

export const DEFAULT_QUEST_PROGRESS: QuestProgress = {
  enemiesSlain: 0,
  parries: 0,
  ripostes: 0,
  bossNoHeal: false,
  bossSpeed: false,
  bossNoHit: false,
};

export const DEFAULT_RESOURCES: ResourceBag = {
  boneShards: 0,
  ironShards: 0,
  cinderRelics: 0,
  shrineOfferings: 0,
};

export const DEFAULT_SAVE: SaveData = {
  embers: 0,
  totalDeaths: 0,
  stats: {
    vigor: 1,
    endurance: 1,
    strength: 1,
    flask: 1,
  },
  defeatedBosses: [],
  bestTimes: {},
  equippedRelic: 'none',
  unlockedRelics: [],
  muted: false,
  showTouchControls: 'auto',
  orientationMode: 'landscape',
  startedWorld: false,
  difficulty: 'penitent',
  startingDifficulty: 'penitent',
  difficultyLockedDown: false,
  playTimeSec: 0,
  currentRoomId: 'courtyard_shrine',
  lastShrineId: 'shrine_courtyard',
  discoveredRooms: ['courtyard_shrine'],
  discoveredShrines: ['shrine_courtyard'],
  collectedNodes: [],
  brokenWalls: [],
  openedShortcuts: [],
  openedDoors: [],
  unlockedKeys: [],
  readLore: [],
  unlockedPerks: [],
  activePerks: [],
  resources: { ...DEFAULT_RESOURCES },
  guilt: null,
  level: 1,
  xp: 0,
  skinTokens: 0,
  unlockedSkins: ['eclipse_knight', 'ash_knight'],
  purchasedPaidSkins: [],
  equippedSkin: 'eclipse_knight',
  starterStage: 1,
  starterSwordStage: 1,
  unlockedSwordSkins: ['eclipse_greatsword', 'pilgrim_nail'],
  equippedSwordSkin: 'eclipse_greatsword',
  openedChests: [],
  questProgress: { ...DEFAULT_QUEST_PROGRESS },
  claimedQuests: [],
  nailLevel: 0,
  charmNotches: 3,
  unlockedCharms: [],
  equippedCharms: [],
  skillNodes: [],
  skillPoints: 1,
  unlockedAbilities: [],
  unlockedSpells: ['vengeful_wave'],
  npcProgress: { ...DEFAULT_NPC_PROGRESS },
  purchasedItems: [],
  ngPlusCycle: 0,
  bossRushCompletedCount: 0,
  activeChallengePreset: 'standard',
  bloodCursed: false,
  cleanKills: {},
  puzzleProgress: [],
  graphicsQuality: 'medium',
  touchHud: cloneDefaultTouchHud(),
  hudOpacity: 0.92,
  hudCompact: false,
  storyTrackerEnabled: true,
  uiTheme: DEFAULT_UI_THEME_ID,
};

export function createFreshSave(
  difficulty: DifficultyId,
  language?: LanguageCode,
  muted = false,
  _orientationMode: OrientationMode = 'landscape',
  graphicsQuality: GraphicsQualityId = 'medium',
  touchHud?: TouchHudConfig,
  uiTheme = DEFAULT_UI_THEME_ID,
  storyTrackerEnabled = true
): SaveData {
  return {
    ...DEFAULT_SAVE,
    stats: { ...DEFAULT_SAVE.stats },
    defeatedBosses: [],
    bestTimes: {},
    startedWorld: true,
    difficulty,
    startingDifficulty: difficulty,
    difficultyLockedDown: false,
    playTimeSec: 0,
    currentRoomId: 'courtyard_shrine',
    lastShrineId: 'shrine_courtyard',
    discoveredRooms: ['courtyard_shrine'],
    discoveredShrines: ['shrine_courtyard'],
    collectedNodes: [],
    brokenWalls: [],
    openedShortcuts: [],
    openedDoors: [],
    unlockedKeys: [],
    readLore: [],
    unlockedPerks: [],
    activePerks: [],
    resources: { ...DEFAULT_RESOURCES },
    guilt: null,
    level: 1,
    xp: 0,
    skinTokens: 0,
    unlockedSkins: ['eclipse_knight', 'ash_knight'],
    purchasedPaidSkins: [],
    equippedSkin: 'eclipse_knight',
    starterStage: 1,
    starterSwordStage: 1,
    unlockedSwordSkins: ['eclipse_greatsword', 'pilgrim_nail'],
    equippedSwordSkin: 'eclipse_greatsword',
    openedChests: [],
    questProgress: { ...DEFAULT_QUEST_PROGRESS },
    claimedQuests: [],
    unlockedRelics: [],
    nailLevel: 0,
    charmNotches: 3,
    unlockedCharms: [],
    equippedCharms: [],
    skillNodes: [],
    skillPoints: 1,
    unlockedAbilities: [],
    unlockedSpells: ['vengeful_wave'],
    npcProgress: { ...DEFAULT_NPC_PROGRESS },
    purchasedItems: [],
    ngPlusCycle: 0,
    bossRushCompletedCount: 0,
    activeChallengePreset: 'standard',
    bloodCursed: false,
    cleanKills: {},
    puzzleProgress: [],
    language,
    muted,
    orientationMode: 'landscape',
    graphicsQuality,
    touchHud: touchHud ? sanitizeTouchHud(touchHud) : cloneDefaultTouchHud(),
    hudOpacity: 0.92,
    hudCompact: false,
    storyTrackerEnabled,
    uiTheme,
  };
}

function tryParseSave(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    return sanitizeSaveData(parsed);
  } catch {
    return null;
  }
}

export function exportSaveJson(data: SaveData): string {
  return JSON.stringify(sanitizeSaveData(data), null, 2);
}

export function importSaveJson(raw: string): SaveData | null {
  return tryParseSave(raw);
}

export function loadSaveData(): SaveData {
  try {
    const primary = tryParseSave(window.localStorage.getItem(STORAGE_KEY));
    if (primary) return primary;

    const backup = tryParseSave(window.localStorage.getItem(BACKUP_STORAGE_KEY));
    if (backup) {
      // Auto-heal corrupted primary slot from verified backup
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(backup));
      } catch {
        // ignore quota errors
      }
      return backup;
    }

    const legacy = tryParseSave(window.localStorage.getItem(LEGACY_STORAGE_KEY));
    if (legacy) return legacy;
  } catch {
    // Fall through to clean default save
  }

  return {
    ...DEFAULT_SAVE,
    stats: { ...DEFAULT_SAVE.stats },
    defeatedBosses: [],
    bestTimes: {},
    discoveredRooms: ['courtyard_shrine'],
    discoveredShrines: ['shrine_courtyard'],
    collectedNodes: [],
    brokenWalls: [],
    openedShortcuts: [],
    openedDoors: [],
    unlockedKeys: [],
    readLore: [],
    unlockedPerks: [],
    activePerks: [],
    resources: { ...DEFAULT_RESOURCES },
    unlockedSkins: ['eclipse_knight', 'ash_knight'],
    purchasedPaidSkins: [],
    unlockedSwordSkins: ['eclipse_greatsword', 'pilgrim_nail'],
    openedChests: [],
    questProgress: { ...DEFAULT_QUEST_PROGRESS },
    claimedQuests: [],
    unlockedRelics: [],
    npcProgress: { ...DEFAULT_NPC_PROGRESS },
  };
}

export function sanitizeSaveData(parsedRaw: unknown): SaveData {
    const parsed = (
      parsedRaw && typeof parsedRaw === 'object' ? parsedRaw : {}
    ) as Partial<SaveData>;
    const stats: Record<StatKey, number> = {
      vigor: clampInt(parsed.stats?.vigor, 1, STAT_META.vigor.maxLevel),
      endurance: clampInt(parsed.stats?.endurance, 1, STAT_META.endurance.maxLevel),
      strength: clampInt(parsed.stats?.strength, 1, STAT_META.strength.maxLevel),
      flask: clampInt(parsed.stats?.flask, 1, STAT_META.flask.maxLevel),
    };

    // Safely migrate & deduplicate existing defeatedBosses across all 30 IDs
    const defeatedBosses: BossId[] = Array.isArray(parsed.defeatedBosses)
      ? Array.from(
          new Set(
            parsed.defeatedBosses.filter((b): b is BossId => VALID_BOSS_IDS.has(b as BossId))
          )
        )
      : [];

    // Preserve valid bestTimes across all 30 bosses
    const bestTimes: Partial<Record<BossId, number>> = {};
    if (parsed.bestTimes && typeof parsed.bestTimes === 'object') {
      for (const [k, v] of Object.entries(parsed.bestTimes)) {
        if (VALID_BOSS_IDS.has(k as BossId) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
          bestTimes[k as BossId] = v;
        }
      }
    }

    const validRelics: RelicId[] = ['none', 'wardens_iron', 'choirs_step', 'pyres_heart'];
    const equippedRelic: RelicId =
      parsed.equippedRelic && validRelics.includes(parsed.equippedRelic) ? parsed.equippedRelic : 'none';
    const unlockedRelics: RelicId[] = Array.isArray(parsed.unlockedRelics)
      ? Array.from(
          new Set(
            parsed.unlockedRelics.filter(
              (r): r is RelicId => r !== 'none' && validRelics.includes(r as RelicId)
            )
          )
        )
      : [];

    const showTouchControls =
      parsed.showTouchControls === 'always' || parsed.showTouchControls === 'hidden'
        ? parsed.showTouchControls
        : 'auto';

    const orientationMode: OrientationMode = 'landscape';

    const graphicsQuality: GraphicsQualityId =
      parsed.graphicsQuality === 'low' || parsed.graphicsQuality === 'high' || parsed.graphicsQuality === 'medium'
        ? parsed.graphicsQuality
        : 'medium';

    const language: LanguageCode | undefined =
      parsed.language && VALID_LANGUAGES.has(parsed.language) ? parsed.language : undefined;

    const difficulty: DifficultyId =
      parsed.difficulty && VALID_DIFFICULTIES.has(parsed.difficulty) ? parsed.difficulty : 'penitent';
    const startingDifficulty: DifficultyId =
      parsed.startingDifficulty && VALID_DIFFICULTIES.has(parsed.startingDifficulty)
        ? parsed.startingDifficulty
        : difficulty;

    const lastShrineId: ShrineId =
      parsed.lastShrineId && VALID_SHRINES.has(parsed.lastShrineId)
        ? parsed.lastShrineId
        : 'shrine_courtyard';

    const discoveredShrines: ShrineId[] = Array.isArray(parsed.discoveredShrines)
      ? Array.from(
          new Set([
            'shrine_courtyard' as ShrineId,
            ...parsed.discoveredShrines.filter((s): s is ShrineId => VALID_SHRINES.has(s as ShrineId)),
          ])
        )
      : ['shrine_courtyard'];

    // Derive unlocked progression keys safely from defeated guardian bosses on legacy migration
    const derivedKeys = new Set<KeyId>(
      Array.isArray(parsed.unlockedKeys)
        ? parsed.unlockedKeys.filter((k): k is KeyId => VALID_KEYS.has(k as KeyId))
        : []
    );
    if (defeatedBosses.includes('bellkeeper')) derivedKeys.add('crypt_key');
    if (defeatedBosses.includes('catacomb')) derivedKeys.add('rime_sigil');
    if (defeatedBosses.includes('wintersire')) derivedKeys.add('foundry_key');
    if (defeatedBosses.includes('anvilemp')) derivedKeys.add('abyssal_seal');
    if (defeatedBosses.includes('abysslord')) derivedKeys.add('crown_key');

    const safeDiscoveredRooms =
      Array.isArray(parsed.discoveredRooms) && parsed.discoveredRooms.length > 0
        ? Array.from(new Set(parsed.discoveredRooms.filter((r): r is string => typeof r === 'string')))
        : ['courtyard_shrine'];

    // Migrate legacy Bee Catacombs door states cleanly so old saves never soft-lock
    const migratedDoors = new Set<string>(
      Array.isArray(parsed.openedDoors)
        ? parsed.openedDoors.filter((d): d is string => typeof d === 'string')
        : []
    );
    const visitedAnyCrypt = safeDiscoveredRooms.some((r) => r.startsWith('crypt_'));
    if (visitedAnyCrypt || derivedKeys.has('crypt_key')) migratedDoors.add('door_bee_entrance');
    if (safeDiscoveredRooms.includes('crypt_ossuary')) migratedDoors.add('door_bee_shrine_oss');
    if (safeDiscoveredRooms.includes('crypt_b1')) migratedDoors.add('door_bee_oss_b1');
    if (safeDiscoveredRooms.includes('crypt_b3')) migratedDoors.add('door_bee_mire_b3');
    if (safeDiscoveredRooms.includes('crypt_b4')) migratedDoors.add('door_bee_mire_b4');
    if (safeDiscoveredRooms.includes('crypt_b5') || defeatedBosses.includes('catacomb')) {
      migratedDoors.add('door_bee_b3_b5');
      migratedDoors.add('door_bee_b4_b5');
    }
    const visitedAnyFrost = safeDiscoveredRooms.some((r) => r.startsWith('frost_'));
    const visitedAnyFoundry = safeDiscoveredRooms.some((r) => r.startsWith('foundry_'));
    if (
      visitedAnyFrost ||
      visitedAnyFoundry ||
      safeDiscoveredRooms.includes('crypt_b5') ||
      defeatedBosses.includes('catacomb') ||
      derivedKeys.has('rime_sigil')
    ) {
      migratedDoors.add('door_bee_frost');
    }
    if (
      visitedAnyFrost ||
      visitedAnyFoundry ||
      defeatedBosses.includes('wintersire') ||
      derivedKeys.has('foundry_key')
    ) {
      migratedDoors.add('door_frost_foundry_hub');
      migratedDoors.add('door_frost_exit_foundry');
    }

    const unlockedPerks: PerkId[] = Array.isArray(parsed.unlockedPerks)
      ? Array.from(new Set(parsed.unlockedPerks.filter((p): p is PerkId => VALID_PERKS.has(p as PerkId))))
      : [];

    const activePerks: PerkId[] = Array.isArray(parsed.activePerks)
      ? Array.from(
          new Set(
            parsed.activePerks.filter(
              (p): p is PerkId => VALID_PERKS.has(p as PerkId) && unlockedPerks.includes(p as PerkId)
            )
          )
        )
      : [];

    const resources: ResourceBag = {
      boneShards: Math.max(0, Math.floor(Number(parsed.resources?.boneShards) || 0)),
      ironShards: Math.max(0, Math.floor(Number(parsed.resources?.ironShards) || 0)),
      cinderRelics: Math.max(0, Math.floor(Number(parsed.resources?.cinderRelics) || 0)),
      shrineOfferings: Math.max(0, Math.floor(Number(parsed.resources?.shrineOfferings) || 0)),
    };

    const legacyProgress = defeatedBosses.length > 0 || (Number(parsed.embers) || 0) > 0;

    return {
      embers: Math.max(0, Math.floor(Number(parsed.embers) || 0)),
      totalDeaths: Math.max(0, Math.floor(Number(parsed.totalDeaths) || 0)),
      stats,
      defeatedBosses,
      bestTimes,
      equippedRelic,
      unlockedRelics,
      muted: Boolean(parsed.muted),
      showTouchControls,
      orientationMode,
      language,
      startedWorld: parsed.startedWorld !== undefined ? Boolean(parsed.startedWorld) : legacyProgress,
      difficulty,
      startingDifficulty,
      difficultyLockedDown: Boolean(parsed.difficultyLockedDown),
      playTimeSec: Math.max(0, Number(parsed.playTimeSec) || 0),
      currentRoomId:
        typeof parsed.currentRoomId === 'string' && parsed.currentRoomId.length > 0
          ? parsed.currentRoomId
          : 'courtyard_shrine',
      lastShrineId,
      discoveredRooms: safeDiscoveredRooms,
      discoveredShrines,
      collectedNodes: Array.isArray(parsed.collectedNodes)
        ? Array.from(new Set(parsed.collectedNodes.filter((n): n is string => typeof n === 'string')))
        : [],
      brokenWalls: Array.isArray(parsed.brokenWalls)
        ? Array.from(new Set(parsed.brokenWalls.filter((w): w is string => typeof w === 'string')))
        : [],
      openedShortcuts: Array.isArray(parsed.openedShortcuts)
        ? Array.from(new Set(parsed.openedShortcuts.filter((s): s is string => typeof s === 'string')))
        : [],
      openedDoors: Array.from(migratedDoors),
      unlockedKeys: Array.from(derivedKeys),
      readLore: Array.isArray(parsed.readLore)
        ? Array.from(new Set(parsed.readLore.filter((l): l is string => typeof l === 'string')))
        : [],
      unlockedPerks,
      activePerks,
      resources,
      guilt:
        parsed.guilt &&
        typeof parsed.guilt.roomId === 'string' &&
        typeof parsed.guilt.x === 'number' &&
        typeof parsed.guilt.y === 'number' &&
        typeof parsed.guilt.embers === 'number' &&
        parsed.guilt.embers > 0
          ? parsed.guilt
          : null,
      level: clampInt(parsed.level ?? 1, 1, MAX_LEVEL),
      xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
      skinTokens: Math.max(0, Math.floor(Number(parsed.skinTokens) || 0)),
      ...(() => {
        const PAID_SKIN_IDS = new Set<CharacterSkinId>([
          'anwar_abu_ras',
          'adem_tichach',
          'mohamed_el_muadal',
        ]);
        const purchasedPaidSkins = Array.isArray(parsed.purchasedPaidSkins)
          ? Array.from(
              new Set<CharacterSkinId>(
                parsed.purchasedPaidSkins.filter(
                  (s): s is CharacterSkinId =>
                    VALID_CHAR_SKINS.has(s as CharacterSkinId) &&
                    PAID_SKIN_IDS.has(s as CharacterSkinId)
                )
              )
            )
          : [];
        const purchasedSet = new Set<CharacterSkinId>(purchasedPaidSkins);
        const unlockedSkins = Array.isArray(parsed.unlockedSkins)
          ? Array.from(
              new Set<CharacterSkinId>([
                'eclipse_knight',
                'ash_knight',
                ...parsed.unlockedSkins.filter((s): s is CharacterSkinId => {
                  const id = s as CharacterSkinId;
                  if (!VALID_CHAR_SKINS.has(id)) return false;
                  if (PAID_SKIN_IDS.has(id) && !purchasedSet.has(id)) return false;
                  return true;
                }),
              ])
            )
          : (['eclipse_knight', 'ash_knight'] as CharacterSkinId[]);
        const unlockedSet = new Set<CharacterSkinId>(unlockedSkins);
        const equippedSkin: CharacterSkinId =
          parsed.equippedSkin &&
          VALID_CHAR_SKINS.has(parsed.equippedSkin) &&
          unlockedSet.has(parsed.equippedSkin)
            ? parsed.equippedSkin
            : 'eclipse_knight';
        return { purchasedPaidSkins, unlockedSkins, equippedSkin };
      })(),
      starterStage: normalizeStarterStage(parsed.starterStage),
      starterSwordStage: normalizeStarterSwordStage(parsed.starterSwordStage),
      checkpointRoomId:
        typeof parsed.checkpointRoomId === 'string' && parsed.checkpointRoomId.length > 0
          ? parsed.checkpointRoomId
          : undefined,
      checkpointX:
        typeof parsed.checkpointX === 'number' && Number.isFinite(parsed.checkpointX)
          ? parsed.checkpointX
          : undefined,
      unlockedTitles: Array.isArray(parsed.unlockedTitles)
        ? Array.from(
            new Set<string>([
              'pilgrim_initiate',
              ...parsed.unlockedTitles.filter((id): id is string => typeof id === 'string' && id.length > 0),
            ])
          )
        : ['pilgrim_initiate'],
      equippedTitle:
        typeof parsed.equippedTitle === 'string' && parsed.equippedTitle.length > 0
          ? parsed.equippedTitle
          : 'pilgrim_initiate',
      trackedObjective:
        parsed.trackedObjective &&
        typeof parsed.trackedObjective.targetRoomId === 'string' &&
        (parsed.trackedObjective.kind === 'key' ||
          parsed.trackedObjective.kind === 'boss' ||
          parsed.trackedObjective.kind === 'door')
          ? parsed.trackedObjective
          : null,
      unlockedSwordSkins: Array.isArray(parsed.unlockedSwordSkins)
        ? Array.from(
            new Set<SwordSkinId>([
              'eclipse_greatsword',
              'pilgrim_nail',
              ...parsed.unlockedSwordSkins.filter((s): s is SwordSkinId =>
                VALID_SWORD_SKINS.has(s as SwordSkinId)
              ),
            ])
          )
        : ['eclipse_greatsword', 'pilgrim_nail'],
      equippedSwordSkin:
        parsed.equippedSwordSkin && VALID_SWORD_SKINS.has(parsed.equippedSwordSkin)
          ? parsed.equippedSwordSkin
          : 'eclipse_greatsword',
      openedChests: Array.isArray(parsed.openedChests)
        ? Array.from(new Set(parsed.openedChests.filter((c): c is string => typeof c === 'string')))
        : [],
      questProgress: {
        enemiesSlain: Math.max(0, Math.floor(Number(parsed.questProgress?.enemiesSlain) || 0)),
        parries: Math.max(0, Math.floor(Number(parsed.questProgress?.parries) || 0)),
        ripostes: Math.max(0, Math.floor(Number(parsed.questProgress?.ripostes) || 0)),
        bossNoHeal: Boolean(parsed.questProgress?.bossNoHeal),
        bossSpeed: Boolean(parsed.questProgress?.bossSpeed),
        bossNoHit: Boolean(parsed.questProgress?.bossNoHit),
      },
      claimedQuests: Array.isArray(parsed.claimedQuests)
        ? Array.from(
            new Set(
              parsed.claimedQuests.filter((q): q is QuestId => VALID_QUESTS.has(q as QuestId))
            )
          )
        : [],
      nailLevel: clampInt(parsed.nailLevel ?? 0, 0, MAX_NAIL_LEVEL),
      charmNotches: clampInt(parsed.charmNotches ?? 3, 3, MAX_CHARM_NOTCHES),
      unlockedCharms: Array.isArray(parsed.unlockedCharms)
        ? Array.from(new Set(parsed.unlockedCharms.filter((c): c is CharmId => VALID_CHARMS.has(c as CharmId))))
        : [],
      equippedCharms: Array.isArray(parsed.equippedCharms)
        ? Array.from(
            new Set(
              parsed.equippedCharms.filter(
                (c): c is CharmId =>
                  VALID_CHARMS.has(c as CharmId) &&
                  (Array.isArray(parsed.unlockedCharms) ? parsed.unlockedCharms.includes(c as CharmId) : false)
              )
            )
          )
        : [],
      skillNodes: Array.isArray(parsed.skillNodes)
        ? Array.from(new Set(parsed.skillNodes.filter((n): n is SkillNodeId => VALID_SKILLS.has(n as SkillNodeId))))
        : [],
      skillPoints:
        parsed.skillPoints !== undefined
          ? Math.max(0, Math.floor(Number(parsed.skillPoints) || 0))
          : Math.max(1, clampInt(parsed.level ?? 1, 1, MAX_LEVEL)),
      unlockedAbilities: Array.isArray(parsed.unlockedAbilities)
        ? Array.from(
            new Set(
              parsed.unlockedAbilities.filter((a): a is TraversalAbilityId =>
                VALID_ABILITIES.has(a as TraversalAbilityId)
              )
            )
          )
        : [],
      unlockedSpells: Array.isArray(parsed.unlockedSpells)
        ? Array.from(
            new Set<AshSpellId>([
              'vengeful_wave',
              ...parsed.unlockedSpells.filter((s): s is AshSpellId => VALID_SPELLS.has(s as AshSpellId)),
            ])
          )
        : ['vengeful_wave'],
      npcProgress: {
        vorr: Math.max(0, Math.floor(Number(parsed.npcProgress?.vorr) || 0)),
        mirel: Math.max(0, Math.floor(Number(parsed.npcProgress?.mirel) || 0)),
        aldric: Math.max(0, Math.floor(Number(parsed.npcProgress?.aldric) || 0)),
        elara: Math.max(0, Math.floor(Number(parsed.npcProgress?.elara) || 0)),
      },
      purchasedItems: Array.isArray(parsed.purchasedItems)
        ? Array.from(new Set(parsed.purchasedItems.filter((i): i is string => typeof i === 'string')))
        : [],
      ngPlusCycle: Math.max(0, Math.floor(Number(parsed.ngPlusCycle) || 0)),
      bossRushBestSec:
        typeof parsed.bossRushBestSec === 'number' && Number.isFinite(parsed.bossRushBestSec) && parsed.bossRushBestSec > 0
          ? parsed.bossRushBestSec
          : undefined,
      bossRushCompletedCount: Math.max(0, Math.floor(Number(parsed.bossRushCompletedCount) || 0)),
      activeChallengePreset:
        parsed.activeChallengePreset === 'mortal' ||
        parsed.activeChallengePreset === 'ascetic' ||
        parsed.activeChallengePreset === 'speedrun'
          ? parsed.activeChallengePreset
          : 'standard',
      bloodCursed: Boolean(parsed.bloodCursed),
      cleanKills: typeof parsed.cleanKills === 'object' && parsed.cleanKills !== null ? parsed.cleanKills : {},
      puzzleProgress: Array.isArray(parsed.puzzleProgress)
        ? Array.from(new Set(parsed.puzzleProgress.filter((p): p is string => typeof p === 'string')))
        : [],
      graphicsQuality,
      touchHud: sanitizeTouchHud(parsed.touchHud),
      hudOpacity:
        typeof parsed.hudOpacity === 'number' && Number.isFinite(parsed.hudOpacity)
          ? Math.max(0.35, Math.min(1, parsed.hudOpacity))
          : 0.92,
      hudCompact: Boolean(parsed.hudCompact),
      storyTrackerEnabled: parsed.storyTrackerEnabled !== false,
      uiTheme: typeof parsed.uiTheme === 'string' && parsed.uiTheme.length > 0 ? parsed.uiTheme : DEFAULT_UI_THEME_ID,
    };
}

let pendingSaveData: SaveData | null = null;
let persistTimerId: number | null = null;
let flushListenersAttached = false;

type CapPrefsWindow = Window & {
  Capacitor?: {
    Plugins?: {
      Preferences?: {
        get?: (opts: { key: string }) => Promise<{ value: string | null }>;
        set?: (opts: { key: string; value: string }) => Promise<void>;
      };
    };
  };
};

export async function hydrateTouchHudFromCapacitor(): Promise<TouchHudConfig | null> {
  if (typeof window === 'undefined') return null;
  try {
    const prefs = (window as CapPrefsWindow).Capacitor?.Plugins?.Preferences;
    if (!prefs || typeof prefs.get !== 'function') return null;
    const res = await prefs.get({ key: TOUCH_HUD_PREF_KEY });
    if (!res?.value) return null;
    return sanitizeTouchHud(JSON.parse(res.value));
  } catch {
    return null;
  }
}

export function flushPendingSaveData(): void {
  if (persistTimerId !== null) {
    window.clearTimeout(persistTimerId);
    persistTimerId = null;
  }
  const toWrite = pendingSaveData;
  if (!toWrite) return;
  pendingSaveData = null;
  try {
    const prevRaw = window.localStorage.getItem(STORAGE_KEY);
    if (prevRaw && prevRaw.startsWith('{') && tryParseSave(prevRaw)) {
      window.localStorage.setItem(BACKUP_STORAGE_KEY, prevRaw);
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toWrite));
    const prefs = (window as CapPrefsWindow).Capacitor?.Plugins?.Preferences;
    if (prefs && typeof prefs.set === 'function' && toWrite.touchHud) {
      void prefs.set({ key: TOUCH_HUD_PREF_KEY, value: JSON.stringify(toWrite.touchHud) }).catch(() => {});
    }
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

function attachPersistFlushListeners(): void {
  if (flushListenersAttached || typeof window === 'undefined') return;
  flushListenersAttached = true;
  window.addEventListener('pagehide', flushPendingSaveData);
  window.addEventListener('beforeunload', flushPendingSaveData);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPendingSaveData();
    }
  });
}

export function persistSaveData(data: SaveData): void {
  if (typeof window === 'undefined') return;
  attachPersistFlushListeners();
  pendingSaveData = data;
  if (persistTimerId !== null) return;
  persistTimerId = window.setTimeout(() => {
    persistTimerId = null;
    flushPendingSaveData();
  }, 0);
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}
