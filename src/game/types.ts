export type GameScreen =
  | 'TITLE'
  | 'DIFFICULTY'
  | 'FIGHTING'
  | 'SHRINE'
  | 'MAP'
  | 'LORE'
  | 'NPC'
  | 'BOSS_RUSH_VICTORY'
  | 'PAUSED'
  | 'VICTORY'
  | 'DEFEAT';

export type DifficultyId = 'pilgrim' | 'penitent' | 'zealot' | 'torment';

export type OrientationMode = 'auto' | 'landscape' | 'portrait';

export type TouchControlId =
  | 'joystick'
  | 'sprint'
  | 'slide'
  | 'roll'
  | 'jump'
  | 'attack'
  | 'heavy'
  | 'parry'
  | 'heal'
  | 'spells';

export interface TouchButtonLayout {
  xPct: number;
  yPct: number;
  scale: number;
  visible: boolean;
  opacity?: number;
}

export type TouchHudConfig = Record<TouchControlId, TouchButtonLayout>;

export type GraphicsQualityId = 'low' | 'medium' | 'high';

export type BuffKind = 'might' | 'haste' | 'ward';

export type ChallengePresetId = 'standard' | 'mortal' | 'ascetic' | 'speedrun';

export interface CleanKillRecord {
  noHeal: boolean;
  noHit: boolean;
  highDeflect: boolean;
}

export type StarterEvolutionStage = 1 | 2 | 3;

export type CharacterSkinId =
  | 'eclipse_knight'
  | 'ash_knight'
  | 'penitent_iron'
  | 'pale_vessel'
  | 'crimson_martyr'
  | 'frost_oracle'
  | 'gilded_seraph'
  | 'plague_warden'
  | 'abyss_wraith'
  | 'bone_reaper'
  | 'thorn_acolyte'
  | 'sun_emperor'
  | 'pyre_sovereign'
  | 'shehab_owner'
  | 'anwar_abu_ras'
  | 'adem_tichach'
  | 'mohamed_el_muadal';

export type SwordSkinId =
  | 'eclipse_greatsword'
  | 'pilgrim_nail'
  | 'iron_cleaver'
  | 'verdigris_fang'
  | 'frost_needle'
  | 'gilded_rapier'
  | 'blood_reaver'
  | 'thorn_lance'
  | 'void_scythe'
  | 'sun_greatsword'
  | 'cinder_sovereign'
  | 'minecraft_blade';

export type QuestId =
  | 'q_slay_12'
  | 'q_chests_4'
  | 'q_parry_12'
  | 'q_boss_5'
  | 'q_boss_no_heal'
  | 'q_secrets_5'
  | 'q_speed_boss'
  | 'q_boss_no_hit'
  | 'q_boss_15'
  | 'q_ripostes_10';

export type ResourceKey = 'boneShards' | 'ironShards' | 'cinderRelics' | 'shrineOfferings';

export type KeyId =
  | 'crypt_key'
  | 'rime_sigil'
  | 'foundry_key'
  | 'abyssal_seal'
  | 'crown_key';

export type PerkId =
  | 'ember_leech'
  | 'iron_riposte'
  | 'ash_collector'
  | 'hollow_grace'
  | 'blood_temper'
  | 'penitent_stride';

export type TraversalAbilityId = 'double_jump' | 'air_dash' | 'ground_slam';

export type SkillBranchId = 'mobility' | 'blade' | 'focus';

export type SkillNodeId =
  | 'double_jump'
  | 'air_dash'
  | 'ground_slam'
  | 'shadow_step'
  | 'quick_slash'
  | 'nail_arts'
  | 'counter_deflect'
  | 'crimson_edge'
  | 'spell_weaver'
  | 'focus_mastery'
  | 'soul_vessel'
  | 'phoenix_ember';

export type CharmId =
  | 'longnail'
  | 'quick_focus'
  | 'mark_of_pride'
  | 'soul_catcher'
  | 'thorns_of_agony'
  | 'steady_body'
  | 'fragile_strength'
  | 'stalwart_shell'
  | 'shaman_stone'
  | 'grim_harvester';

export type AshSpellId = 'vengeful_wave' | 'ember_burst' | 'mending_focus';

export type NpcId = 'vorr' | 'mirel' | 'aldric' | 'elara';

export type ShrineId =
  | 'shrine_courtyard'
  | 'shrine_crypt'
  | 'shrine_frost'
  | 'shrine_foundry'
  | 'shrine_abyss'
  | 'shrine_crown';

export type EnemyKind =
  | 'acolyte'
  | 'penitent_guard'
  | 'crypt_hound'
  | 'cinder_wisp'
  | 'sentinel_knight';

export type LanguageCode =
  | 'en'
  | 'ar'
  | 'fr'
  | 'es'
  | 'pt'
  | 'de'
  | 'it'
  | 'ru'
  | 'tr'
  | 'zh'
  | 'ja'
  | 'ko';

export type BossTierId = 1 | 2 | 3 | 4 | 5 | 6;

export type BossId =
  // Tier 1: Ashen Courtyard
  | 'warden'
  | 'saint'
  | 'behemoth'
  | 'gravemaw'
  | 'bellkeeper'
  // Tier 2: Weeping Crypts
  | 'osseous'
  | 'rotweaver'
  | 'shackle'
  | 'lantern'
  | 'catacomb'
  // Tier 3: Frostveil Sanctum
  | 'frostfang'
  | 'mirror'
  | 'glacier'
  | 'choirmaster'
  | 'wintersire'
  // Tier 4: Gilded Foundry
  | 'smelter'
  | 'automaton'
  | 'cinderlash'
  | 'crucible'
  | 'anvilemp'
  // Tier 5: Abyssal Reliquary
  | 'penitent'
  | 'bleedmoon'
  | 'voidstalk'
  | 'reliquary'
  | 'abysslord'
  // Tier 6: Crown of Ash
  | 'ashenknight'
  | 'sunbreaker'
  | 'dreadwyrm'
  | 'paleking'
  | 'cinderlord';

export type RelicId = 'none' | 'wardens_iron' | 'choirs_step' | 'pyres_heart';

export type StatKey = 'vigor' | 'endurance' | 'strength' | 'flask';

export type BossSilhouette =
  | 'knight'
  | 'valkyrie'
  | 'golem'
  | 'beast'
  | 'bell'
  | 'serpent'
  | 'specter'
  | 'oracle';

export type BossWeaponStyle =
  | 'greatsword_shield'
  | 'twin_glaives'
  | 'gauntlets'
  | 'great_axe'
  | 'censer_bell'
  | 'scythe'
  | 'spear'
  | 'whip'
  | 'halberd'
  | 'claws'
  | 'flail'
  | 'scepter';

export type BossArchetype =
  | 'standard'
  | 'scarlet_duelist'
  | 'starscourge'
  | 'golden_sovereign'
  | 'omen_king'
  | 'flame_praetor';

export type BossIntroStyle =
  | 'anvil_kneel'
  | 'petal_descent'
  | 'meteor_crater'
  | 'feast_devour'
  | 'bell_toll'
  | 'soul_harvest'
  | 'bloom_cocoon'
  | 'chain_shatter'
  | 'wisp_coalesce'
  | 'throne_ascent'
  | 'blizzard_prowl'
  | 'prism_shatter'
  | 'monolith_crack'
  | 'rime_chorus'
  | 'whiteout_crown'
  | 'slag_forge'
  | 'clockwork_boot'
  | 'whip_spiral'
  | 'lava_geyser'
  | 'gilded_anvil'
  | 'thorn_crown'
  | 'eclipse_tear'
  | 'shadow_blink'
  | 'seal_unbinding'
  | 'scarlet_duelist_bloom'
  | 'oath_salute'
  | 'orbital_blades'
  | 'serpent_coil'
  | 'starscourge_gravity'
  | 'zenith_throne_eclipse';

export type ArenaThemeId = 'stone' | 'crypt' | 'frost' | 'foundry' | 'abyss' | 'crown';

export type BossMoveId =
  | 'cleave'
  | 'triple_combo'
  | 'slam'
  | 'charge'
  | 'fire_wave'
  | 'lunge'
  | 'flurry'
  | 'boomerang'
  | 'blink_strike'
  | 'frost_ring'
  | 'judgment_lance'
  | 'fist_slam'
  | 'chain_cleave'
  | 'magma_lob'
  | 'supernova'
  | 'molten_beam'
  | 'cinder_rain'
  | 'shock_cross'
  | 'triple_lunge'
  | 'ember_spiral'
  | 'abyss_vortex';

export interface BossDefinition {
  id: BossId;
  index: number; // 1..30
  tier: BossTierId;
  numeral: string;
  name: string;
  title: string;
  epithet: string;
  phaseTwoCaption: string;
  maxHp: number;
  maxPosture: number;
  rewardEmbers: number;
  relicId?: RelicId;
  accentHex: string;
  accentSoft: string;
  bodyColor: string;
  armorTrim: string;
  cloakColor: string;
  eyeColor: string;
  particleColor: string;
  brazierColor: string;
  portraitUrl?: string;
  silhouette: BossSilhouette;
  weapon: BossWeaponStyle;
  archetype?: BossArchetype;
  introStyle?: BossIntroStyle;
  scale?: number;
  arenaTheme: ArenaThemeId;
  arenaTint: string;
  damageScale: number;
  speedScale: number;
  phaseTwoThreshold: number;
  radius: number;
  phase1Moves: BossMoveId[];
  phase2Moves: BossMoveId[];
  crestIcon:
    | 'sword'
    | 'wing'
    | 'flame'
    | 'fang'
    | 'bell'
    | 'skull'
    | 'web'
    | 'chain'
    | 'lantern'
    | 'crown'
    | 'snowflake'
    | 'diamond'
    | 'mountain'
    | 'moon'
    | 'anvil'
    | 'gear'
    | 'whip'
    | 'hammer'
    | 'thorn'
    | 'eclipse'
    | 'eye'
    | 'key'
    | 'sun'
    | 'wyrm';
}

export interface BossTierDefinition {
  id: BossTierId;
  numeral: string;
  accentHex: string;
  theme: ArenaThemeId;
}

export interface RelicDefinition {
  id: RelicId;
  unlockedBy?: BossId;
}

export interface DifficultyConfig {
  id: DifficultyId;
  hpMult: number;
  damageMult: number;
  aggressionMult: number;
  telegraphMult: number; // >1 gives longer parry/telegraph windows
  dropMult: number;
  deathAshLossPct: number; // 0..1
  badgeColor: string;
}

export interface ResourceBag {
  boneShards: number;
  ironShards: number;
  cinderRelics: number;
  shrineOfferings: number;
}

export interface PerkDefinition {
  id: PerkId;
  costRelics: number;
  costOfferings: number;
  costAsh: number;
}

export interface GuiltEffigy {
  roomId: string;
  x: number;
  y: number;
  embers: number;
  xp?: number;
}

export interface SaveData {
  embers: number;
  totalDeaths: number;
  stats: Record<StatKey, number>;
  defeatedBosses: BossId[];
  bestTimes: Partial<Record<BossId, number>>;
  equippedRelic: RelicId;
  unlockedRelics?: RelicId[];
  muted: boolean;
  showTouchControls: 'auto' | 'always' | 'hidden';
  orientationMode?: OrientationMode;
  language?: LanguageCode;
  // Continuous world progression fields (safely defaulted on migration)
  startedWorld: boolean;
  difficulty: DifficultyId;
  startingDifficulty: DifficultyId;
  difficultyLockedDown: boolean;
  playTimeSec: number;
  currentRoomId: string;
  lastShrineId: ShrineId;
  discoveredRooms: string[];
  discoveredShrines: ShrineId[];
  collectedNodes: string[];
  brokenWalls: string[];
  openedShortcuts: string[];
  openedDoors?: string[];
  unlockedKeys: KeyId[];
  readLore: string[];
  unlockedPerks: PerkId[];
  activePerks: PerkId[];
  resources: ResourceBag;
  guilt: GuiltEffigy | null;
  // Progression, Loot Chests, Skins & Quests (safely migrated)
  level: number;
  xp: number;
  skinTokens: number;
  unlockedSkins: CharacterSkinId[];
  purchasedPaidSkins?: CharacterSkinId[];
  equippedSkin: CharacterSkinId;
  unlockedSwordSkins: SwordSkinId[];
  equippedSwordSkin: SwordSkinId;
  openedChests: string[];
  questProgress: QuestProgress;
  claimedQuests: QuestId[];
  // Expansions: Nail Forge, Charms/Notches, Skill Tree, Traversal, Ash Spells, NPCs, Boss Rush & NG+
  nailLevel: number;
  charmNotches: number;
  unlockedCharms: CharmId[];
  equippedCharms: CharmId[];
  skillNodes: SkillNodeId[];
  skillPoints: number;
  unlockedAbilities: TraversalAbilityId[];
  unlockedSpells: AshSpellId[];
  npcProgress: Record<NpcId, number>;
  purchasedItems: string[];
  ngPlusCycle: number;
  bossRushBestSec?: number;
  bossRushCompletedCount: number;
  // Replayability, Challenges, Curses & Clean Kills
  activeChallengePreset?: ChallengePresetId;
  bloodCursed?: boolean;
  cleanKills?: Partial<Record<BossId, CleanKillRecord>>;
  puzzleProgress?: string[];
  graphicsQuality: GraphicsQualityId;
  unlockedTitles?: string[];
  equippedTitle?: string;
  trackedObjective?: {
    kind: 'key' | 'boss' | 'door';
    targetRoomId: string;
    labelAr: string;
    labelEn: string;
    gateKey?: KeyId | 'boss_seal' | `shortcut:${string}`;
  } | null;
  touchHud?: TouchHudConfig;
  hudOpacity?: number;
  hudCompact?: boolean;
  storyTrackerEnabled?: boolean;
  uiTheme?: string;
  starterStage?: StarterEvolutionStage;
  starterSwordStage?: StarterEvolutionStage;
  checkpointRoomId?: string;
  checkpointX?: number;
}

export type SkinRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic' | 'legendary';
export type SkinTierRank = 'D' | 'C' | 'B' | 'A' | 'S';

export interface SkinTraits {
  rarity: SkinRarity;
  tierRank: SkinTierRank;
  /** Strictly ascending overall ranking score (1 = lowest/starter -> 16 = highest) */
  powerScore: number;
  hpBonus: number;
  staminaBonus: number;
  damagePct: number;
  speedPct: number;
  ashPct: number;
  parryBonusMs: number;
  perkAr: string;
  perkEn: string;
}

export interface QuestProgress {
  enemiesSlain: number;
  parries: number;
  ripostes: number;
  bossNoHeal: boolean;
  bossSpeed: boolean;
  bossNoHit: boolean;
}

export interface ActiveBuff {
  kind: BuffKind;
  remainingSec: number;
  durationSec: number;
}

export interface CharacterSkinDef {
  id: CharacterSkinId;
  helmStyle:
    | 'eclipse_ridged'
    | 'hood_visor'
    | 'capirote'
    | 'horned_mask'
    | 'crown_spires'
    | 'halo_veil'
    | 'seraph_wings'
    | 'plague_beak'
    | 'void_hood'
    | 'skull_visage'
    | 'thorn_wreath'
    | 'solar_halo'
    | 'ember_crown'
    | 'blocky_owner'
    | 'oversized_iron_head'
    | 'athlete_miasma'
    | 'brawler_cap';
  cloakStyle: 'tattered' | 'split' | 'wing_cape' | 'flowing_royal' | 'mantle' | 'shadow_wisps';
  armorColor: string;
  trimColor: string;
  cloakColor: string;
  cloakAccent: string;
  eyeColor: string;
  trailColor: string;
  particleColor: string;
  unlockKind: 'default' | 'level' | 'token' | 'chests' | 'bosses' | 'ash_shards';
  unlockValue?: number;
  unlockAsh?: number;
  unlockResource?: ResourceKey;
  unlockResourceAmount?: number;
  owner_only?: boolean;
  isPaid?: boolean;
  noSword?: boolean;
  evolvableStarter?: boolean;
  combatStyle?: 'sword' | 'headbutt' | 'kick_gas' | 'boxing';
  portraitUrl?: string;
  traits?: SkinTraits;
}

export interface SwordSkinDef {
  id: SwordSkinId;
  bladeStyle:
    | 'cracked_greatsword'
    | 'nail'
    | 'cleaver'
    | 'curved'
    | 'rapier'
    | 'greatsword'
    | 'serrated'
    | 'halberd'
    | 'scythe'
    | 'flamberge'
    | 'minecraft_pixel';
  bladeColor: string;
  hiltColor: string;
  arcColor: string;
  coreColor: string;
  sparkColor: string;
  minLevel: number;
  questId?: QuestId;
  owner_only?: boolean;
}

export interface SwordQuestDef {
  id: QuestId;
  swordReward?: SwordSkinId;
  minLevel: number;
  target: number;
  metric:
    | 'enemies_slain'
    | 'chests_opened'
    | 'parries'
    | 'ripostes'
    | 'bosses_defeated'
    | 'secrets_found'
    | 'boss_no_heal'
    | 'boss_speed'
    | 'boss_no_hit';
  xpReward: number;
  ashReward: number;
  tokenReward?: number;
}

export interface ChestLoot {
  ash: number;
  xp: number;
  resource?: { kind: ResourceKey; amount: number };
  flaskRefill?: number;
  buff?: BuffKind;
  skinToken?: number;
}

export interface WorldChestDef {
  id: string;
  roomId: string;
  x: number;
  y: number;
  rarity: 'common' | 'rare' | 'epic';
  hiddenBehindWallId?: string;
  loot: ChestLoot;
}

export interface WorldPlatformDef {
  x: number;
  y: number;
  w: number;
  solid?: boolean; // default one-way drop-through
}

export interface RoomExitDef {
  id: string;
  side: 'left' | 'right' | 'top' | 'bottom';
  x: number;
  y: number;
  w: number;
  h: number;
  toRoomId: string;
  spawnX: number;
  spawnY: number;
  requiresKey?: KeyId;
  shortcutId?: string;
  doorId?: string;
  directOpen?: boolean;
}

export interface RoomEnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolSpan: number;
  tier: BossTierId;
  elite?: boolean;
}

export interface RoomPropDef {
  id: string;
  kind: 'urn' | 'reliquary' | 'crate' | 'candelabra' | 'puzzle_torch' | 'curse_altar';
  x: number;
  y: number;
}

export interface BreakableWallDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  kind?: 'wall' | 'floor';
}

export interface ResourceNodeDef {
  id: string;
  kind: ResourceKey | 'ash_cache';
  amount: number;
  x: number;
  y: number;
  hiddenBehindWallId?: string;
}

export interface LoreNoteDef {
  id: string;
  x: number;
  y: number;
  titleKey: string;
  bodyKey: string;
  title: string;
  text: string;
  hiddenBehindWallId?: string;
}

export interface ShortcutLeverDef {
  id: string;
  shortcutId: string;
  x: number;
  y: number;
  label?: string;
}

export interface CrawlArchDef {
  id: string;
  x: number;
  w: number;
  /** Clearance height above ground (negative Y, e.g., -34 means 34px clearance — standing is 54px, crawling is 26px). */
  bottomY: number;
  /** Top edge of the masonry lintel/arch overhang (negative Y, e.g., -210). */
  topY: number;
  style?: 'arch' | 'bridge' | 'rubble';
}

export interface TerrainSlopeDef {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind?: 'ramp' | 'terrace' | 'steps';
}

export type TrapKind = 'spikes' | 'pendulum' | 'ember_vent' | 'pressure_plate';

export interface RoomTrapDef {
  id: string;
  kind: TrapKind;
  x: number;
  y: number;
  w?: number;
  h?: number;
  cycleSec?: number;
  phaseOffset?: number;
  length?: number;
  swingAmp?: number;
  damage?: number;
}

export interface RoomDef {
  id: string;
  regionTier: BossTierId;
  theme: ArenaThemeId;
  name: string;
  mapX: number;
  mapY: number;
  left: number;
  right: number;
  groundY: number;
  ceilY: number;
  platforms: WorldPlatformDef[];
  slopes?: TerrainSlopeDef[];
  hasTraps?: boolean;
  traps?: RoomTrapDef[];
  exits: RoomExitDef[];
  enemies: RoomEnemyDef[];
  props: RoomPropDef[];
  breakableWalls: BreakableWallDef[];
  resources: ResourceNodeDef[];
  loreNotes: LoreNoteDef[];
  levers: ShortcutLeverDef[];
  crawlArches?: CrawlArchDef[];
  shrineId?: ShrineId;
  shrineX?: number;
  checkpointX?: number;
  checkpointLabelEn?: string;
  checkpointLabelAr?: string;
  bossId?: BossId;
  bossSpawnX?: number;
  bossGrantKey?: KeyId;
  bossBonusResource?: { kind: ResourceKey; amount: number };
  isSecret?: boolean;
  isHub?: boolean;
}

export interface WorldInteractPrompt {
  kind:
    | 'shrine'
    | 'lore'
    | 'lever'
    | 'locked_gate'
    | 'guilt'
    | 'chest'
    | 'npc'
    | 'door'
    | 'curse_altar'
    | 'puzzle_torch'
    | 'finisher';
  id: string;
  label: string;
  sublabel?: string;
}

export interface ResourceToast {
  id: number;
  kind:
    | ResourceKey
    | 'ash'
    | 'key'
    | 'xp'
    | 'skin'
    | 'buff'
    | 'flask'
    | 'quest'
    | 'charm'
    | 'notch'
    | 'ability'
    | 'spell'
    | 'shade'
    | 'checkpoint';
  amount: number;
  label?: string;
}

export interface PlayerInputState {
  moveX: number;
  moveY: number;
  guardHeld: boolean;
  jumpHeld: boolean;
  crawlHeld?: boolean;
  sprintHeld?: boolean;
}

export type PlayerAction =
  | 'attack'
  | 'heavy'
  | 'roll'
  | 'jump'
  | 'parry'
  | 'heal'
  | 'interact'
  | 'slide'
  | 'slam'
  | 'spell_wave'
  | 'spell_burst'
  | 'spell_mend';

export type StatusNoteKey =
  | 'note_parried'
  | 'note_perfect_dodge'
  | 'note_staggered'
  | 'note_riposte'
  | 'note_pogo'
  | 'note_wall_broken'
  | 'note_floor_broken'
  | 'note_shortcut'
  | 'note_door_opened'
  | 'note_key_found'
  | 'note_guilt_reclaimed'
  | 'note_shade_lost'
  | 'note_shrine_lit'
  | 'note_locked'
  | 'note_level_up'
  | 'note_chest_opened'
  | 'note_quest_ready'
  | 'note_spell_cast'
  | 'note_ability_unlocked'
  | 'note_charm_found'
  | 'note_crown_deflect'
  | 'note_guard_break'
  | 'note_daze_ko'
  | 'note_gas_burst'
  | 'note_knuckle_parry'
  | 'note_unblockable_dodged'
  | 'note_finisher_executed'
  | 'note_clean_kill'
  | 'note_curse_bound'
  | 'note_curse_cleansed'
  | 'note_puzzle_solved'
  | 'note_new_record';

export interface FloatingEvent {
  id: number;
  key: StatusNoteKey;
  tone: 'amber' | 'silver' | 'crimson' | 'emerald';
}

export type BossBannerState =
  | { kind: 'intro'; bossId: BossId; tone: 'amber' | 'silver' | 'crimson' }
  | { kind: 'phase2'; bossId: BossId; tone: 'amber' | 'silver' | 'crimson' }
  | { kind: 'victory'; bossId?: BossId; tone: 'amber' }
  | { kind: 'defeat'; tone: 'crimson' }
  | { kind: 'region'; regionTier: BossTierId; tone: 'amber' | 'silver' | 'crimson' };

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  hpTrail: number;
  stamina: number;
  maxStamina: number;
  staminaTrail: number;
  flasks: number;
  maxFlasks: number;
  roomId: string;
  roomName: string;
  regionTier: BossTierId;
  completionPct: number;
  playTimeSec: number;
  difficulty: DifficultyId;
  bossActive: boolean;
  bossId: BossId;
  bossHp: number;
  bossMaxHp: number;
  bossHpTrail: number;
  bossPosture: number;
  bossMaxPosture: number;
  bossPhase: 1 | 2;
  bossStaggered: boolean;
  bossParryWindow: boolean;
  bossBanner: BossBannerState | null;
  bossCanRiposte: boolean;
  bossIntroActive?: boolean;
  bossIntroProgress?: number;
  bossIntroStyle?: BossIntroStyle;
  bossArchetype?: BossArchetype;
  bossIntroBossId?: BossId;
  elapsedSec: number;
  playerCombo: number;
  perfectDodges: number;
  parriesLanded: number;
  ripostesLanded: number;
  damageDealt: number;
  lastRewardEmbers: number;
  lastIsNewBest: boolean;
  lastUnlockedRelic: RelicId | null;
  lastGrantedKey: KeyId | null;
  statusNote: FloatingEvent | null;
  interactPrompt: WorldInteractPrompt | null;
  toast: ResourceToast | null;
  guarding: boolean;
  isSprinting?: boolean;
  isCrawling?: boolean;
  transitionActive?: boolean;
  lowStamina: boolean;
  isHealing: boolean;
  comboStep: number;
  isGrounded: boolean;
  dashReady: boolean;
  level: number;
  xp: number;
  xpToNext: number;
  activeBuff: ActiveBuff | null;
  deathLifecycle?: DeathLifecycle;
  focus: number;
  maxFocus: number;
  spellCooldowns: Record<AshSpellId, number>;
  unlockedAbilities: TraversalAbilityId[];
  unlockedSpells: AshSpellId[];
  ngPlusCycle: number;
  bossRushActive?: boolean;
  bossRushIndex?: number;
  bossRushTotal?: number;
  bossRushElapsedSec?: number;
  isHeadbuttOnly?: boolean;
  isKickGas?: boolean;
  isBoxing?: boolean;
  knuckleCounterReady?: boolean;
  gasCooldownPct?: number;
  bossDazePct?: number;
  bossFainted?: boolean;
  bossUnblockableWarning?: boolean;
  bossCounterHint?: 'jump' | 'slide' | 'dash';
  bossFakeoutActive?: boolean;
  activeChallengePreset?: ChallengePresetId;
  bloodCursed?: boolean;
  fighterBanter?: { text: string; speaker: string; timeout: number } | null;
  cleanKillActive?: boolean;
  staminaExhausted?: boolean;
  bossParryPunish?: boolean;
  checkpointRoomId?: string;
}

export type DeathLifecycle = 'alive' | 'dying' | 'dead' | 'respawning';

export const TITLE_KEY_ART = '/src/assets/images/title_key_art_1798068962234.jpg';
export const ARENA_FLOOR_TEXTURE = '/src/assets/images/arena_stone_floor_1798068962752.jpg';

export const RELICS: RelicDefinition[] = [
  { id: 'none' },
  { id: 'wardens_iron', unlockedBy: 'warden' },
  { id: 'choirs_step', unlockedBy: 'saint' },
  { id: 'pyres_heart', unlockedBy: 'behemoth' },
];

export const PERKS: PerkDefinition[] = [
  { id: 'ember_leech', costRelics: 1, costOfferings: 0, costAsh: 400 },
  { id: 'iron_riposte', costRelics: 1, costOfferings: 0, costAsh: 550 },
  { id: 'ash_collector', costRelics: 1, costOfferings: 1, costAsh: 700 },
  { id: 'hollow_grace', costRelics: 2, costOfferings: 1, costAsh: 900 },
  { id: 'blood_temper', costRelics: 2, costOfferings: 1, costAsh: 1200 },
  { id: 'penitent_stride', costRelics: 1, costOfferings: 2, costAsh: 1000 },
];

export const STAT_META: Record<StatKey, { maxLevel: number }> = {
  vigor: { maxLevel: 15 },
  endurance: { maxLevel: 15 },
  strength: { maxLevel: 15 },
  flask: { maxLevel: 8 },
};

export interface UpgradeRequirement {
  embers: number;
  resource?: ResourceKey;
  resourceAmount?: number;
}

export function getUpgradeCost(stat: StatKey, currentLevel: number): number {
  const base = stat === 'flask' ? 320 : 200;
  return Math.round(base * Math.pow(1.36, currentLevel - 1));
}

export function getUpgradeRequirement(stat: StatKey, currentLevel: number): UpgradeRequirement {
  const embers = getUpgradeCost(stat, currentLevel);
  if (stat === 'strength' && currentLevel >= 2) {
    return { embers, resource: 'ironShards', resourceAmount: Math.max(1, Math.floor(currentLevel / 2)) };
  }
  if (stat === 'vigor' && currentLevel >= 2) {
    return { embers, resource: 'boneShards', resourceAmount: Math.max(1, Math.floor(currentLevel / 2)) };
  }
  if (stat === 'flask' && currentLevel >= 2) {
    return { embers, resource: 'shrineOfferings', resourceAmount: currentLevel >= 5 ? 2 : 1 };
  }
  return { embers };
}

export function canAffordUpgrade(
  stat: StatKey,
  currentLevel: number,
  embers: number,
  resources: ResourceBag
): boolean {
  if (currentLevel >= STAT_META[stat].maxLevel) return false;
  const req = getUpgradeRequirement(stat, currentLevel);
  if (embers < req.embers) return false;
  if (req.resource && req.resourceAmount && resources[req.resource] < req.resourceAmount) {
    return false;
  }
  return true;
}

export function getPlayerMaxHp(stats: Record<StatKey, number>): number {
  return 110 + (stats.vigor - 1) * 28;
}

export function getPlayerMaxStamina(stats: Record<StatKey, number>): number {
  return 100 + (stats.endurance - 1) * 18;
}

export function getPlayerStaminaRegen(stats: Record<StatKey, number>): number {
  return 38 + (stats.endurance - 1) * 4.2;
}

export function getPlayerAttackPower(stats: Record<StatKey, number>): number {
  return 1 + (stats.strength - 1) * 0.17;
}

export function getPlayerMaxFlasks(stats: Record<StatKey, number>, activePerks: PerkId[] = []): number {
  const perkBonus = activePerks.includes('hollow_grace') ? 1 : 0;
  return 3 + Math.floor(stats.flask / 2) + perkBonus;
}

export function getPlayerHealAmount(stats: Record<StatKey, number>, maxHp: number): number {
  return Math.round(maxHp * (0.44 + (stats.flask - 1) * 0.055));
}
