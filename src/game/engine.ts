import { soundEngine } from './audio';
import { BOSSES, getBossById } from './bosses';
import { getDifficultyConfig } from './difficulty';
import { triggerGamepadRumble } from './gamepad';
import {
  ASH_SPELLS,
  getCharmDef,
  getMaxFocus,
  getNailForgeDamageMult,
  getNgPlusModifiers,
  getNpcsInRoom,
  getSecretPickupsInRoom,
  NpcPlacementDef,
  SecretPickupDef,
} from './expansions';
import {
  BUFF_META,
  computeLevelGain,
  getCharacterSkin,
  getChestsInRoom,
  getLevelBonusDamageMult,
  getLevelBonusHp,
  getLevelBonusStamina,
  getSwordSkin,
  getXpForLevel,
  isBoxingSkin,
  isHeadbuttOnlySkin,
  isKickGasSkin,
} from './progression';
import { GateClueInfo, getGateClue, getShortcutShortHint } from './gateGuidance';
import { getSkinBonusMultipliers } from './skinTraits';
import { getSwordTraits } from './swordTraits';
import { drawCharacterHelm, drawHeldBlade, drawWorldChest } from './skinRenderer';
import type {
  BossEventMessage,
  BossHazardSync,
  BossHitMessage,
  BossSyncState,
  PeerAction,
  PeerPlayerState,
} from '../services/rooms';
import {
  ActiveBuff,
  ArenaThemeId,
  AshSpellId,
  BossBannerState,
  BossDefinition,
  BossId,
  BossMoveId,
  BossTierId,
  BuffKind,
  CharacterSkinDef,
  CharmId,
  CrawlArchDef,
  DeathLifecycle,
  EnemyKind,
  FloatingEvent,
  getPlayerAttackPower,
  getPlayerHealAmount,
  getPlayerMaxFlasks,
  getPlayerMaxHp,
  getPlayerMaxStamina,
  getPlayerStaminaRegen,
  GraphicsQualityId,
  GuiltEffigy,
  HudSnapshot,
  KeyId,
  LoreNoteDef,
  NpcId,
  PlayerAction,
  PlayerInputState,
  RelicId,
  ResourceKey,
  ResourceToast,
  RoomDef,
  RoomExitDef,
  RoomTrapDef,
  SaveData,
  ShrineId,
  SkillNodeId,
  StatusNoteKey,
  SwordSkinDef,
  TerrainSlopeDef,
  TraversalAbilityId,
  WorldChestDef,
  WorldInteractPrompt,
} from './types';
import { getBossRoomId, getRoomById, getShrineById, getWorldCompletionPct } from './world';
import { getMenuStrings } from '../i18n/menuTranslations';
import {
  getKeyLabel,
  getLeverLabelLocalized,
  getLoreLocalized,
  getShrineNameLocalized,
} from '../i18n';

interface DoorBiomePalette {
  stone: string;
  stoneLight: string;
  doorA: string;
  doorB: string;
  trim: string;
  sigil: string;
  glow: string;
  lightShaft: string;
}

const DOOR_BIOME_PALETTES: Record<ArenaThemeId, DoorBiomePalette> = {
  stone: {
    stone: '#2d2620',
    stoneLight: '#594b3d',
    doorA: '#3d2c1e',
    doorB: '#21170f',
    trim: '#d99b4c',
    sigil: '#f5b971',
    glow: '#f5a84c',
    lightShaft: '#ffdc9e',
  },
  crypt: {
    stone: '#2a2114',
    stoneLight: '#66502c',
    doorA: '#4a3114',
    doorB: '#241709',
    trim: '#e0a53e',
    sigil: '#ffd97a',
    glow: '#ebb248',
    lightShaft: '#ffe8a8',
  },
  frost: {
    stone: '#1b2633',
    stoneLight: '#49637a',
    doorA: '#22384c',
    doorB: '#121f2b',
    trim: '#9cd6f5',
    sigil: '#d6f2ff',
    glow: '#82d4ff',
    lightShaft: '#d8f3ff',
  },
  foundry: {
    stone: '#2a1e18',
    stoneLight: '#5f4332',
    doorA: '#4d2b1b',
    doorB: '#24130b',
    trim: '#5fa392',
    sigil: '#e89552',
    glow: '#e8863e',
    lightShaft: '#ffcf99',
  },
  abyss: {
    stone: '#1d1421',
    stoneLight: '#4e2f4f',
    doorA: '#2a172b',
    doorB: '#140a15',
    trim: '#c95c8c',
    sigil: '#f08ab5',
    glow: '#cc5485',
    lightShaft: '#f7b2cf',
  },
  crown: {
    stone: '#2c251c',
    stoneLight: '#6b5a42',
    doorA: '#463722',
    doorB: '#1f180e',
    trim: '#edd078',
    sigil: '#fff0ba',
    glow: '#f7dc8d',
    lightShaft: '#fff4cf',
  },
};

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  gravity?: number;
}

interface Afterimage {
  x: number;
  y: number;
  facingDir: 1 | -1;
  life: number;
  maxLife: number;
  color: string;
  w: number;
  h: number;
  isBoss?: boolean;
  isDash?: boolean;
  squashX?: number;
  squashY?: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
  flatY?: boolean;
}

interface SlashEffect {
  x: number;
  y: number;
  facingDir: 1 | -1;
  dir: 'forward' | 'up' | 'down' | 'heavy' | 'riposte' | 'boss_arc' | 'boss_ring';
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  coreColor?: string;
  tier?: number;
}

interface DamageNumber {
  x: number;
  y: number;
  vy: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
  scale: number;
}

interface HazardZone {
  id: number;
  kind: 'wave' | 'ring' | 'pool' | 'meteor' | 'pillar' | 'bolt' | 'boomerang' | 'shock';
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  warmup: number;
  warmupMax?: number;
  tickCooldown?: number;
  damage: number;
  color: string;
  hitPlayer: boolean;
  pogoable?: boolean;
  returnTime?: number;
}

interface BossAttack {
  type: BossMoveId;
  phase: 'windup' | 'active' | 'recover';
  timer: number;
  windup: number;
  active: number;
  recover: number;
  facingDir: 1 | -1;
  rangeX: number;
  rangeY: number;
  innerRadius: number;
  damage: number;
  parryable: boolean;
  unblockable?: boolean;
  redGlintPlayed?: boolean;
  counterHint?: 'jump' | 'slide' | 'dash';
  hitApplied: boolean;
  glintPlayed: boolean;
  comboLeft: number;
  targetX: number;
  targetY: number;
  dashVx: number;
  beamAngle: number;
  sweepDir: 1 | -1;
  spawnedSub: boolean;
  jumpApplied: boolean;
}

interface PlayerProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  hitIds: Set<string>;
}

type PlayerStateKind =
  | 'idle'
  | 'attack'
  | 'heavy'
  | 'dash'
  | 'slide'
  | 'slam'
  | 'parry'
  | 'heal'
  | 'hurt'
  | 'riposte'
  | 'dead';

type SlashDir = 'forward' | 'up' | 'down';

interface PlayerEntity {
  // Position is bottom-center (feet)
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facingDir: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dropThroughTimer: number;
  wallDir: -1 | 0 | 1;
  wallJumpLockTimer: number;
  squashX: number;
  squashY: number;
  runCycle: number;
  crouching: boolean;
  crawlPhase: 'none' | 'entering' | 'crawling' | 'exiting';
  crawlPhaseTimer: number;
  crawlBlend: number;
  crawlCycle: number;
  slideDir: 1 | -1;
  slideCooldown: number;
  airJumpsLeft: number;
  airDashAvailable: boolean;
  focus: number;
  spellCooldowns: Record<AshSpellId, number>;
  phoenixReady: boolean;
  hp: number;
  maxHp: number;
  hpTrail: number;
  stamina: number;
  maxStamina: number;
  staminaTrail: number;
  staminaRegenDelay: number;
  staminaExhaustTimer: number;
  flasks: number;
  maxFlasks: number;
  state: PlayerStateKind;
  stateTimer: number;
  stateDuration: number;
  attackLockoutTimer: number;
  slashDir: SlashDir;
  comboStep: number;
  comboResetTimer: number;
  attackHitApplied: boolean;
  pogoApplied: boolean;
  dashDir: 1 | -1;
  dashCooldown: number;
  iframeTimer: number;
  parryActiveTimer: number;
  perfectDodgeTriggered: boolean;
  healApplied: boolean;
  hitFlash: number;
  bufferedAction: PlayerAction | null;
  bufferTimer: number;
  guarding: boolean;
  isSprinting: boolean;
  swordSheathT: number;
  cloakPoints: Array<{ x: number; y: number }>;
}

interface BossEntity {
  def: BossDefinition;
  // Position is bottom-center (feet/lowest anchor)
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facingDir: 1 | -1;
  grounded: boolean;
  hoverOffset: number;
  hp: number;
  maxHp: number;
  hpTrail: number;
  posture: number;
  maxPosture: number;
  postureDecayDelay: number;
  phase: 1 | 2;
  phaseTransitioning: boolean;
  phaseTimer: number;
  staggerTimer: number;
  attack: BossAttack | null;
  cooldown: number;
  hitFlash: number;
  lastMove: string;
  cloakPhase: number;
  squashX: number;
  squashY: number;
  dead: boolean;
  deathTimer: number;
  daze: number;
  maxDaze: number;
  faintTimer: number;
  faintCount: number;
  parryPunishTimer: number;
  fakeoutDone?: boolean;
  isFakeoutKneeling?: boolean;
  fakeoutTimer?: number;
}

interface EnemyEntity {
  id: string;
  kind: EnemyKind;
  tier: BossTierId;
  elite: boolean;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  patrolSpan: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  baseH: number;
  isCrawling: boolean;
  crawlWaitTimer: number;
  facingDir: 1 | -1;
  hp: number;
  maxHp: number;
  damage: number;
  state: 'patrol' | 'chase' | 'windup' | 'attack' | 'recover' | 'hurt';
  stateTimer: number;
  windupDur: number;
  cooldown: number;
  hitFlash: number;
  hitApplied: boolean;
  glintPlayed: boolean;
  dead: boolean;
  deathTimer: number;
  emberReward: number;
  daze: number;
  maxDaze: number;
  faintTimer: number;
  faintCount: number;
}

interface GasCloudEntity {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  seed: number;
}

interface PropEntity {
  id: string;
  kind: 'urn' | 'reliquary' | 'crate' | 'candelabra' | 'puzzle_torch' | 'curse_altar';
  x: number;
  y: number;
  w: number;
  h: number;
  broken: boolean;
}

interface BreakableWallEntity {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  kind?: 'wall' | 'floor';
  broken: boolean;
  hitFlash: number;
}

interface ResourcePickupEntity {
  id: string;
  kind: ResourceKey | 'ash_cache';
  amount: number;
  x: number;
  y: number;
  hiddenBehindWallId?: string;
  collected: boolean;
}

interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFightEnd: (
    result: 'victory' | 'defeat',
    stats: {
      bossId: BossId;
      elapsedSec: number;
      damageDealt: number;
      rewardEmbers: number;
      perfectDodges: number;
      parriesLanded: number;
      ripostesLanded: number;
      wasBossFight?: boolean;
      roomId?: string;
    }
  ) => void;
  onRoomEnter?: (roomId: string, newlyDiscovered: boolean, regionTier: BossTierId) => void;
  onWallBroken?: (wallId: string) => void;
  onShortcutOpened?: (shortcutId: string) => void;
  onDoorOpened?: (doorId: string) => void;
  onLockedGateInteract?: (clue: GateClueInfo) => void;
  onCollectResource?: (kind: ResourceKey | 'ash_cache', amount: number, nodeId?: string) => void;
  onOpenShrine?: (shrineId: ShrineId, newlyLit: boolean) => void;
  onOpenLore?: (note: LoreNoteDef) => void;
  onGuiltReclaimed?: (embers: number, xp: number) => void;
  onNpcInteract?: (npcId: NpcId) => void;
  onCollectCharm?: (charmId: CharmId, pickupId: string) => void;
  onCollectNotch?: (amount: number, pickupId: string) => void;
  onBossRushComplete?: (elapsedSec: number, mode: 'full' | 'tier', tier?: BossTierId) => void;
  onBossDefeated?: (
    bossId: BossId,
    stats: {
      elapsedSec: number;
      damageDealt: number;
      rewardEmbers: number;
      perfectDodges: number;
      parriesLanded: number;
      ripostesLanded: number;
      isNewBest: boolean;
      relicId: RelicId | null;
      grantedKey: KeyId | null;
      bonusResource?: { kind: ResourceKey; amount: number };
      isFinalBoss: boolean;
      noHeal: boolean;
      noHit: boolean;
      speedClear: boolean;
    }
  ) => void;
  onPlayerDefeat?: (droppedGuilt: GuiltEffigy | null, bossId?: BossId) => void;
  onPlayTimeTick?: (deltaSec: number) => void;
  onOpenChest?: (chest: WorldChestDef) => void;
  onXpGain?: (amount: number) => void;
  onLevelUp?: (newLevel: number) => void;
  onEnemySlain?: () => void;
  onParrySuccess?: () => void;
  onRiposteSuccess?: () => void;
  onCheckpointReached?: (roomId: string, x: number) => void;
}

const AUTO_CHECKPOINTS: Record<string, { x: number; labelEn: string; labelAr: string }> = {
  courtyard_gate: { x: 610, labelEn: "Pilgrim's Gate", labelAr: 'بوابة الحاج' },
  courtyard_cloister: { x: 695, labelEn: 'Bell Cloister Threshold', labelAr: 'عتبة رواق الأجراس' },
  crypt_ossuary: { x: -690, labelEn: 'Ossuary Approach', labelAr: 'مدخل المعظمة' },
  crypt_mire: { x: -540, labelEn: 'Lantern Mire Steps', labelAr: 'عتبة المستنقع المسحور' },
  frost_nave: { x: 640, labelEn: 'Frozen Nave Seal', labelAr: 'ختم الصحن المتجمد' },
  frost_gallery: { x: 640, labelEn: 'Glacial Spire Approach', labelAr: 'مدخل البرج الجليدي' },
  foundry_furnace: { x: 515, labelEn: 'Smeltery Gatehouse', labelAr: 'بوابة المسبك' },
  foundry_bridge: { x: 640, labelEn: 'Molten Span End', labelAr: 'نهاية جسر الحمم' },
  abyss_cloister: { x: -640, labelEn: 'Nether Cloister Seal', labelAr: 'ختم الدير السفلي' },
  abyss_vault: { x: -640, labelEn: 'Shattered Choir Gate', labelAr: 'بوابة الجوقة المحطمة' },
  crown_steps: { x: 625, labelEn: 'Oathbreakers Landing', labelAr: 'مربط حراس القسم' },
  crown_bridge: { x: -640, labelEn: 'Eclipsed Throne Bridge', labelAr: 'جسر العرش المكسوف' },
};

// Default room bounds for 2D side-scrolling rooms (overridden per RoomDef)
const ARENA_LEFT = -560;
const ARENA_RIGHT = 560;
const GROUND_Y = 0;
const CEIL_Y = -440;

const GRAVITY = 2020;
const FALL_GRAVITY_MULT = 1.28;
const APEX_GRAVITY_MULT = 0.82;
const MAX_FALL_SPEED = 990;
const RUN_SPEED = 232;
const SPRINT_SPEED = 392;
const CRAWL_SPEED = 86;
const PLAYER_STAND_H = 54;
const PLAYER_CROUCH_H = 22;
const SLIDE_SPEED = 480;
const SLIDE_DURATION = 0.34;
const SLIDE_COOLDOWN = 0.38;
const JUMP_VELOCITY = -805;
const WALL_SLIDE_SPEED = 162;
const WALL_JUMP_VX = 408;
const WALL_JUMP_VY = -775;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER_TIME = 0.14;
const DASH_SPEED = 815;
const DASH_DURATION = 0.21;
const DASH_COOLDOWN = 0.35;
const POGO_BOUNCE_VY = -685;

const BRAZIER_X = [-470, -180, 180, 470];

interface ThemePalette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  farSil: string;
  midSil: string;
  pillar: string;
  floorTop: string;
  floorBody: string;
  floorTrim: string;
  platformTop: string;
  platformBody: string;
  fog: string;
  lightShaft: string;
  ash: string;
  roseGlow: string;
  windowLit: string;
  edgeAccent: string;
  rimLight: string;
}

const ARENA_THEMES: Record<BossDefinition['arenaTheme'], ThemePalette> = {
  stone: {
    skyTop: '#08070a',
    skyMid: '#181415',
    skyBot: '#29201c',
    farSil: '#110e10',
    midSil: '#1c1817',
    pillar: '#2d2622',
    floorTop: '#5e5246',
    floorBody: '#181413',
    floorTrim: '#8f7d69',
    platformTop: '#66594c',
    platformBody: '#241f1c',
    fog: 'rgba(222, 152, 74, 0.11)',
    lightShaft: 'rgba(248, 206, 148, 0.068)',
    ash: '#cfc2b0',
    roseGlow: 'rgba(232, 168, 92, 0.18)',
    windowLit: 'rgba(245, 198, 128, 0.26)',
    edgeAccent: '#786a56',
    rimLight: 'rgba(242, 205, 150, 0.32)',
  },
  crypt: {
    skyTop: '#0a0704',
    skyMid: '#1d1309',
    skyBot: '#301f0c',
    farSil: '#120c06',
    midSil: '#1f150a',
    pillar: '#382510',
    floorTop: '#755326',
    floorBody: '#191108',
    floorTrim: '#e0a538',
    platformTop: '#8a622a',
    platformBody: '#2b1d0d',
    fog: 'rgba(232, 168, 52, 0.14)',
    lightShaft: 'rgba(255, 214, 122, 0.082)',
    ash: '#ffd982',
    roseGlow: 'rgba(245, 184, 66, 0.22)',
    windowLit: 'rgba(255, 206, 98, 0.34)',
    edgeAccent: '#c98e2c',
    rimLight: 'rgba(255, 214, 128, 0.38)',
  },
  frost: {
    skyTop: '#060c14',
    skyMid: '#101f2b',
    skyBot: '#1a3242',
    farSil: '#0b151e',
    midSil: '#162633',
    pillar: '#284052',
    floorTop: '#7ea2b8',
    floorBody: '#111c24',
    floorTrim: '#bfe0f2',
    platformTop: '#88acc2',
    platformBody: '#1f3240',
    fog: 'rgba(155, 216, 244, 0.13)',
    lightShaft: 'rgba(210, 240, 255, 0.075)',
    ash: '#dcf2ff',
    roseGlow: 'rgba(166, 224, 252, 0.22)',
    windowLit: 'rgba(212, 242, 255, 0.32)',
    edgeAccent: '#a8d5ed',
    rimLight: 'rgba(208, 238, 255, 0.38)',
  },
  foundry: {
    skyTop: '#0d0706',
    skyMid: '#24120c',
    skyBot: '#401e11',
    farSil: '#170c08',
    midSil: '#28150e',
    pillar: '#3d2217',
    floorTop: '#73503a',
    floorBody: '#1d120e',
    floorTrim: '#c2844c',
    platformTop: '#805a42',
    platformBody: '#2b1b14',
    fog: 'rgba(245, 126, 40, 0.15)',
    lightShaft: 'rgba(255, 198, 118, 0.07)',
    ash: '#f0b06e',
    roseGlow: 'rgba(255, 134, 52, 0.22)',
    windowLit: 'rgba(255, 180, 92, 0.3)',
    edgeAccent: '#d9722e',
    rimLight: 'rgba(255, 188, 112, 0.35)',
  },
  abyss: {
    skyTop: '#08050b',
    skyMid: '#180e1f',
    skyBot: '#2d152b',
    farSil: '#100914',
    midSil: '#201326',
    pillar: '#36203d',
    floorTop: '#694462',
    floorBody: '#140d18',
    floorTrim: '#a86b97',
    platformTop: '#754c6d',
    platformBody: '#231628',
    fog: 'rgba(204, 96, 146, 0.14)',
    lightShaft: 'rgba(228, 156, 198, 0.064)',
    ash: '#cfa4c2',
    roseGlow: 'rgba(218, 102, 162, 0.2)',
    windowLit: 'rgba(232, 148, 194, 0.26)',
    edgeAccent: '#994878',
    rimLight: 'rgba(232, 158, 200, 0.32)',
  },
  crown: {
    skyTop: '#0a0805',
    skyMid: '#1f170f',
    skyBot: '#362714',
    farSil: '#140f0a',
    midSil: '#261d12',
    pillar: '#3d301d',
    floorTop: '#826e4d',
    floorBody: '#19140e',
    floorTrim: '#ccb074',
    platformTop: '#8f7a57',
    platformBody: '#2b2217',
    fog: 'rgba(246, 204, 102, 0.14)',
    lightShaft: 'rgba(255, 232, 162, 0.088)',
    ash: '#f7e0a1',
    roseGlow: 'rgba(250, 210, 112, 0.24)',
    windowLit: 'rgba(255, 228, 150, 0.34)',
    edgeAccent: '#d9b560',
    rimLight: 'rgba(255, 228, 148, 0.38)',
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function buildPlatforms(theme: BossDefinition['arenaTheme']): Platform[] {
  if (theme === 'frost') {
    return [
      { x: -380, y: -128, w: 168, h: 18 },
      { x: 212, y: -128, w: 168, h: 18 },
      { x: -92, y: -236, w: 184, h: 18 },
    ];
  }
  if (theme === 'foundry' || theme === 'crown') {
    return [
      { x: -410, y: -130, w: 175, h: 18 },
      { x: 235, y: -130, w: 175, h: 18 },
      { x: -110, y: -225, w: 220, h: 18 },
    ];
  }
  if (theme === 'abyss') {
    return [
      { x: -350, y: -136, w: 155, h: 18 },
      { x: 195, y: -136, w: 155, h: 18 },
      { x: -80, y: -242, w: 160, h: 18 },
    ];
  }
  return [
    { x: -360, y: -124, w: 170, h: 18 },
    { x: 190, y: -124, w: 170, h: 18 },
    { x: -85, y: -230, w: 170, h: 18 },
  ];
}

function isHoveringSilhouette(s: BossDefinition['silhouette']): boolean {
  return s === 'valkyrie' || s === 'specter' || s === 'oracle';
}

export class SoulsEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTs = 0;
  private hudTimer = 0;
  private running = false;
  private paused = false;

  private input: PlayerInputState = { moveX: 0, moveY: 0, guardHeld: false, jumpHeld: false, crawlHeld: false };
  private save: SaveData;
  private relic: RelicId = 'none';

  private platforms: Platform[] = [];
  private crawlArches: CrawlArchDef[] = [];
  private player!: PlayerEntity;
  private boss!: BossEntity;
  private particles: Particle[] = [];
  private afterimages: Afterimage[] = [];
  private slashes: SlashEffect[] = [];
  private shockRings: ShockRing[] = [];
  private dmgNumbers: DamageNumber[] = [];
  private hazards: HazardZone[] = [];
  private nextHazardId = 1;

  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private slowMoScale = 1;
  private shakeTime = 0;
  private shakeDuration = 0.001;
  private shakeMag = 0;
  private shakeDirX = 0;
  private shakeDirY = 0;
  private screenFlashAlpha = 0;
  private screenFlashColor = '#ffffff';

  private camX = 0;
  private camY = -150;
  private camZoom = 1;
  private ambientTime = 0;
  private elapsedSec = 0;
  private ended = false;
  private fightResultTimer = 0;
  private pendingResult: 'victory' | 'defeat' | null = null;
  private deathLifecycle: DeathLifecycle = 'alive';
  private deathAnimTimer = 0;
  private deathWatchdogTimer = 0;
  private deathOutcomeDispatched = false;
  private deathCamZoomBoost = 0;
  private deathDesaturate = 0;
  private deathDissolveEmitAccum = 0;
  private deathFrameRendered = false;
  private deathRenderDirty = false;
  private lastDeadRenderTs = 0;
  private lastDeathWasBoss = false;
  private lastDeathRoomId: string | null = null;
  private remotePeers = new Map<
    string,
    {
      state: PeerPlayerState;
      renderX: number;
      renderY: number;
      runPhase: number;
    }
  >();
  private coopRole: 'solo' | 'host' | 'guest' = 'solo';
  private coopCallbacks: {
    onBossEvent?: (ev: Omit<BossEventMessage, 'seq'>) => void;
    onBossHit?: (hit: BossHitMessage) => void;
    onBossStateImmediate?: (boss: BossSyncState | null) => void;
  } = {};
  private remoteBossTarget: BossSyncState | null = null;
  private remoteVictoryRoomId: string | null = null;
  private seenBossHitIds = new Set<string>();
  private hitRemoteHazardIds = new Set<number>();
  private remotePoolCooldowns = new Map<number, number>();
  private remoteAttackKey = '';
  private remoteAttackGlintPlayed = false;
  private remoteAttackVfxShown = false;
  private remoteAttackHitApplied = false;
  private localHitSeq = 0;
  private adminGodMode = false;
  private adminOneHitKill = false;
  private headbuttRamHitIds = new Set<string>();
  private headbuttIsDive = false;
  private headbuttWindupSounded = false;
  private headGlint = 0;
  private headTiltSmooth = 0;
  private headBobSmooth = 0;
  private gasClouds: GasCloudEntity[] = [];
  private gasCooldown = 0;
  private readonly gasCooldownMax = 3.2;
  private knuckleCounterTimer = 0;
  private boxingWindupSounded = false;
  private boxingCounterStrike = false;

  private playerCombo = 0;
  private comboDecayTimer = 0;
  private perfectDodges = 0;
  private parriesLanded = 0;
  private ripostesLanded = 0;
  private damageDealt = 0;
  private statusNote: FloatingEvent | null = null;
  private statusNoteTimer = 0;
  private nextNoteId = 1;
  private bossBanner: BossBannerState | null = null;
  private bossBannerTimer = 0;
  private lastRewardEmbers = 0;
  private lastIsNewBest = false;
  private lastUnlockedRelic: RelicId | null = null;
  private lastGrantedKey: KeyId | null = null;
  private roomChests: WorldChestDef[] = [];
  private activeBuff: ActiveBuff | null = null;
  private bossHealedThisFight = false;
  private bossTookHitThisFight = false;
  private bossUnblockableWarning = false;
  private bossCounterHint?: 'jump' | 'slide' | 'dash';
  private fighterBanter: { text: string; speaker: string; timeout: number } | null = null;
  private litTorchesInRoom = new Set<string>();

  // Continuous interconnected world state (active room only for zero memory bloat)
  private worldMode = true;
  private currentRoom: RoomDef = getRoomById('courtyard_shrine');
  private roomLeft = ARENA_LEFT;
  private roomRight = ARENA_RIGHT;
  private roomCeilY = CEIL_Y;
  private bossActive = false;
  private bossIntroActive = false;
  private bossIntroTimer = 0;
  private bossIntroDuration = 2.15;
  private bossIntroApexPlayed = false;
  private bossAntiCampTimer = 0;
  private enemies: EnemyEntity[] = [];
  private props: PropEntity[] = [];
  private breakableWalls: BreakableWallEntity[] = [];
  private resourcePickups: ResourcePickupEntity[] = [];
  private roomSlopes: TerrainSlopeDef[] = [];
  private roomTraps: RoomTrapDef[] = [];
  private trapHitCooldowns = new Map<string, number>();
  private trapPlateTimer = new Map<string, number>();
  private playerSlopeAngle = 0;
  private interactPrompt: WorldInteractPrompt | null = null;
  private activeToast: ResourceToast | null = null;
  private toastTimer = 0;
  private nextToastId = 1;
  private transitionFade = 0;
  private transitionState: 'none' | 'out' | 'in' = 'none';
  private transitionTimer = 0;
  private transitionDuration = 0.88;
  private doorEntryTargetX = 0;
  private doorEntryDoorId: string | null = null;
  private doorEntryExitId: string | null = null;
  private doorIgniteBurstDone = false;
  private pendingExit: RoomExitDef | null = null;
  private doorAnim = new Map<string, number>();
  private playTimeAccum = 0;
  private lastBrazierX: number[] = BRAZIER_X;
  private lastRegionTier: BossTierId = 1;
  private regionBannerCooldown = 0;
  private roomsSinceRegionBanner = 0;
  private roomExitCooldown = 0;
  private playerDropGuilt: GuiltEffigy | null = null;
  private playerProjectiles: PlayerProjectile[] = [];
  private roomNpcs: NpcPlacementDef[] = [];
  private secretPickups: Array<SecretPickupDef & { collected: boolean }> = [];
  private bossRushActive = false;
  private bossRushMode: 'full' | 'tier' = 'full';
  private bossRushTier?: BossTierId;
  private bossRushQueue: BossId[] = [];
  private bossRushIndex = 0;
  private bossRushElapsedSec = 0;
  private bossRushAdvanceTimer = 0;

  private viewW = 800;
  private viewH = 600;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement, save: SaveData, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D rendering context');
    }
    this.ctx = context;
    this.save = save;
    this.relic = save.equippedRelic;
    this.callbacks = callbacks;

    this.resize();
    this.initPlayer(save.currentRoomId ? getRoomById(save.currentRoomId) : getRoomById('courtyard_shrine'));
    this.loadRoom(save.currentRoomId || 'courtyard_shrine', 0, 0, true);
    this.seedAmbientAsh();
  }

  private getGraphicsQuality(): GraphicsQualityId {
    return this.save?.graphicsQuality ?? 'medium';
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.viewW = Math.max(320, rect.width || window.innerWidth);
    this.viewH = Math.max(240, rect.height || window.innerHeight);
    const gq = this.getGraphicsQuality();
    const nativeDpr = window.devicePixelRatio || 1;
    this.dpr = gq === 'low' ? 1 : gq === 'medium' ? Math.min(nativeDpr, 1.5) : Math.min(nativeDpr, 2.5);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    if (this.deathLifecycle === 'dead') {
      this.deathRenderDirty = true;
    }
  }

  private getMaxParticles(): number {
    const gq = this.getGraphicsQuality();
    return gq === 'low' ? 48 : gq === 'medium' ? 130 : 260;
  }

  public getLocalSyncState(): {
    roomId: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    action: PeerAction;
    hp: number;
    maxHp: number;
    skin: string;
  } | null {
    if (!this.player) return null;
    const p = this.player;
    const isDead =
      p.state === 'dead' || this.deathLifecycle === 'dying' || this.deathLifecycle === 'dead';
    let action: PeerAction = 'idle';
    if (isDead) {
      action = 'dead';
    } else if (this.transitionState === 'out') {
      action = 'door';
    } else if (p.state === 'heal') {
      action = 'heal';
    } else if (p.state === 'slide') {
      action = 'slide';
    } else if (p.crouching) {
      action = 'crawl';
    } else if (p.state === 'dash') {
      action = 'dash';
    } else if (p.state === 'attack' || p.state === 'heavy' || p.state === 'riposte' || p.state === 'slam') {
      action = 'attack';
    } else if (!p.grounded) {
      action = 'jump';
    } else if (p.isSprinting && Math.abs(p.vx) > 30) {
      action = 'sprint';
    } else if (Math.abs(p.vx) > 26) {
      action = 'run';
    }
    return {
      roomId: this.currentRoom.id,
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      facing: p.facingDir,
      action,
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: Math.max(1, Math.round(p.maxHp)),
      skin: this.save.equippedSkin,
    };
  }

  public setRemotePeers(peers: PeerPlayerState[]): void {
    const aliveIds = new Set<string>();
    for (const peer of peers) {
      aliveIds.add(peer.playerId);
      const existing = this.remotePeers.get(peer.playerId);
      if (!existing) {
        this.remotePeers.set(peer.playerId, {
          state: peer,
          renderX: peer.x,
          renderY: peer.y,
          runPhase: 0,
        });
      } else {
        const jumpedFar =
          existing.state.roomId !== peer.roomId ||
          Math.hypot(peer.x - existing.renderX, peer.y - existing.renderY) > 320;
        existing.state = peer;
        if (jumpedFar) {
          existing.renderX = peer.x;
          existing.renderY = peer.y;
        }
      }
    }
    for (const id of this.remotePeers.keys()) {
      if (!aliveIds.has(id)) {
        this.remotePeers.delete(id);
      }
    }
    if (this.deathLifecycle === 'dead') {
      this.deathRenderDirty = true;
    }
  }

  public setCoopRole(role: 'solo' | 'host' | 'guest'): void {
    if (this.coopRole === role) return;
    this.coopRole = role;
    if (role !== 'guest') {
      this.remoteBossTarget = null;
      this.hitRemoteHazardIds.clear();
      this.remotePoolCooldowns.clear();
      this.remoteAttackKey = '';
    }
  }

  public setCoopCallbacks(cbs: {
    onBossEvent?: (ev: Omit<BossEventMessage, 'seq'>) => void;
    onBossHit?: (hit: BossHitMessage) => void;
    onBossStateImmediate?: (boss: BossSyncState | null) => void;
  }): void {
    this.coopCallbacks = cbs;
  }

  private nextHitId(prefix = 'h'): string {
    this.localHitSeq += 1;
    return `${prefix}_${Date.now().toString(36)}_${this.localHitSeq}_${Math.random().toString(36).slice(2, 6)}`;
  }

  private recordSeenHitId(hitId: string): boolean {
    if (this.seenBossHitIds.has(hitId)) return false;
    this.seenBossHitIds.add(hitId);
    if (this.seenBossHitIds.size > 400) {
      const oldest = this.seenBossHitIds.values().next().value;
      if (oldest) this.seenBossHitIds.delete(oldest);
    }
    return true;
  }

  private getPrimaryBossTarget(): { x: number; y: number } {
    const localAlive = this.deathLifecycle === 'alive' && this.player.state !== 'dead' && this.player.hp > 0;
    let bestX = this.player.x;
    let bestY = this.player.y;
    let bestDist = localAlive ? Math.abs(this.player.x - this.boss.x) : Number.POSITIVE_INFINITY;

    if (this.coopRole === 'host' && this.remotePeers.size > 0 && this.currentRoom) {
      for (const entry of this.remotePeers.values()) {
        const p = entry.state;
        if (p.roomId !== this.currentRoom.id) continue;
        if (p.action === 'dead' || p.hp <= 0) continue;
        const d = Math.abs(entry.renderX - this.boss.x);
        if (d < bestDist) {
          bestDist = d;
          bestX = entry.renderX;
          bestY = entry.renderY;
        }
      }
    }
    return { x: bestX, y: bestY };
  }

  private hasAnyAliveFighterInRoom(): boolean {
    if (this.player.state !== 'dead' && this.deathLifecycle === 'alive') return true;
    if (this.coopRole === 'host' && this.currentRoom) {
      for (const entry of this.remotePeers.values()) {
        const p = entry.state;
        if (p.roomId === this.currentRoom.id && p.action !== 'dead' && p.hp > 0) {
          return true;
        }
      }
    }
    return false;
  }

  public getBossSyncState(): BossSyncState | null {
    if (!this.boss || !this.currentRoom) return null;
    const b = this.boss;
    const hasLiveBoss = this.bossActive || (Boolean(this.currentRoom.bossId) && !b.dead);
    if (!hasLiveBoss) return null;
    const atk = b.attack;
    const hazards: BossHazardSync[] = this.hazards.slice(0, 16).map((h) => ({
      id: h.id,
      kind: h.kind,
      x: h.x,
      y: h.y,
      vx: h.vx,
      vy: h.vy,
      w: h.w,
      h: h.h,
      radius: h.radius,
      maxRadius: h.maxRadius,
      life: h.life,
      maxLife: h.maxLife,
      warmup: h.warmup,
      damage: h.damage,
      color: h.color,
      pogoable: h.pogoable,
    }));
    return {
      roomId: this.currentRoom.id,
      bossId: b.def.id,
      active: this.bossActive,
      dead: b.dead,
      introActive: this.bossIntroActive,
      hp: Math.max(0, Math.round(b.hp)),
      maxHp: Math.max(1, Math.round(b.maxHp)),
      posture: Math.max(0, Math.round(b.posture)),
      maxPosture: Math.max(1, Math.round(b.maxPosture)),
      phase: b.phase,
      phaseTransitioning: b.phaseTransitioning,
      staggered: b.staggerTimer > 0,
      fainted: b.faintTimer > 0,
      dazePct: clamp(b.daze / Math.max(1, b.maxDaze), 0, 1),
      x: b.x,
      y: b.y,
      vx: b.vx,
      vy: b.vy,
      facing: b.facingDir,
      hitFlash: b.hitFlash,
      attack: atk
        ? {
            type: atk.type,
            phase: atk.phase,
            timer: atk.timer,
            windup: atk.windup,
            active: atk.active,
            recover: atk.recover,
            facingDir: atk.facingDir,
            rangeX: atk.rangeX,
            rangeY: atk.rangeY,
            innerRadius: atk.innerRadius,
            damage: atk.damage,
            parryable: atk.parryable,
            unblockable: atk.unblockable,
            counterHint: atk.counterHint,
          }
        : null,
      hazards,
    };
  }

  /** Guest receives authoritative host boss snapshot and force-syncs boss entity & HUD bar. */
  public applyRemoteBossState(snap: BossSyncState | null): void {
    if (this.coopRole !== 'guest') return;
    if (!snap) {
      this.remoteBossTarget = null;
      return;
    }
    this.remoteBossTarget = snap;
    if (!this.currentRoom || snap.roomId !== this.currentRoom.id) return;

    const validBossId = snap.bossId as BossId;
    if (!this.boss || this.boss.def.id !== validBossId) {
      this.spawnBossForRoom(validBossId, snap.x, false);
    }

    const b = this.boss;
    const wasActive = this.bossActive;
    const wasDead = b.dead;
    b.maxHp = Math.max(1, snap.maxHp);
    if (snap.hp < b.hp) {
      b.hitFlash = Math.max(b.hitFlash, 0.85);
    }
    b.hp = clamp(snap.hp, 0, b.maxHp);
    b.posture = clamp(snap.posture, 0, Math.max(1, snap.maxPosture));
    b.maxPosture = Math.max(1, snap.maxPosture);
    b.phase = snap.phase;
    b.phaseTransitioning = snap.phaseTransitioning;
    b.staggerTimer = snap.staggered ? Math.max(b.staggerTimer, 0.4) : 0;
    b.faintTimer = snap.fainted ? Math.max(b.faintTimer, 0.4) : 0;
    b.daze = snap.dazePct * b.maxDaze;
    b.facingDir = snap.facing;
    b.vx = snap.vx;
    b.vy = snap.vy;
    b.dead = snap.dead;
    this.bossActive = snap.active && !snap.dead;

    const isDeadModalOpen = this.deathLifecycle === 'dead';
    if (snap.introActive !== undefined) {
      if (snap.introActive && !this.bossIntroActive && !isDeadModalOpen) {
        this.startBossIntro(false);
      } else if (!snap.introActive && this.bossIntroActive) {
        this.bossIntroActive = false;
        this.bossIntroTimer = 0;
      }
    }
    if (!wasActive && this.bossActive && !isDeadModalOpen) {
      this.remoteVictoryRoomId = null;
      if (!this.bossIntroActive && snap.introActive !== false) {
        this.startBossIntro(false);
      }
    }

    if (snap.attack) {
      const atkKey = `${snap.attack.type}:${snap.attack.windup}:${snap.attack.recover}`;
      if (atkKey !== this.remoteAttackKey || snap.attack.phase === 'windup' && snap.attack.timer < 0.14) {
        if (atkKey !== this.remoteAttackKey || !this.remoteAttackVfxShown || snap.attack.phase === 'windup') {
          if (atkKey !== this.remoteAttackKey || this.remoteAttackVfxShown) {
            this.remoteAttackKey = atkKey;
            this.remoteAttackGlintPlayed = false;
            this.remoteAttackVfxShown = false;
            this.remoteAttackHitApplied = false;
          }
        }
      }

      if (snap.attack.phase === 'windup' && !isDeadModalOpen) {
        this.bossUnblockableWarning = Boolean(snap.attack.unblockable);
        this.bossCounterHint = snap.attack.counterHint;
        if (!this.remoteAttackGlintPlayed && snap.attack.timer >= Math.max(0, snap.attack.windup - 0.35)) {
          if (snap.attack.unblockable) {
            this.remoteAttackGlintPlayed = true;
            soundEngine.playBlock();
            this.addShake(4, 0.16);
            this.spawnSparks(b.x, b.y - b.h * 0.9, 14, '#ef4444', 70, 240, 80);
          } else if (snap.attack.parryable) {
            this.remoteAttackGlintPlayed = true;
            soundEngine.playParryGlint();
          }
        }
      } else {
        this.bossUnblockableWarning = false;
        this.bossCounterHint = undefined;
      }

      b.attack = {
        type: snap.attack.type as BossMoveId,
        phase: snap.attack.phase,
        timer: snap.attack.timer,
        windup: snap.attack.windup,
        active: snap.attack.active,
        recover: snap.attack.recover,
        facingDir: snap.attack.facingDir,
        rangeX: snap.attack.rangeX,
        rangeY: snap.attack.rangeY,
        innerRadius: snap.attack.innerRadius,
        damage: snap.attack.damage,
        parryable: snap.attack.parryable,
        unblockable: snap.attack.unblockable,
        counterHint: snap.attack.counterHint,
        hitApplied: this.remoteAttackHitApplied,
        glintPlayed: this.remoteAttackGlintPlayed,
        comboLeft: 0,
        targetX: snap.x,
        targetY: snap.y,
        dashVx: snap.vx,
        beamAngle: snap.attack.facingDir === 1 ? 0 : Math.PI,
        sweepDir: snap.attack.facingDir,
        spawnedSub: true,
        jumpApplied: true,
      };

      // Mirror active melee slash VFX & local collision check once per attack on Guest
      if (snap.attack.phase === 'active' && !snap.dead && !isDeadModalOpen) {
        if (!this.remoteAttackVfxShown) {
          this.remoteAttackVfxShown = true;
          this.playRemoteBossAttackVfx(b.attack);
        }
        if (!this.remoteAttackHitApplied) {
          this.checkRemoteBossMeleeHitGuest(b.attack);
        }
      }
    } else {
      b.attack = null;
      this.remoteAttackKey = '';
      this.remoteAttackGlintPlayed = false;
      this.remoteAttackVfxShown = false;
      this.remoteAttackHitApplied = false;
      this.bossUnblockableWarning = false;
      this.bossCounterHint = undefined;
    }

    // Mirror host projectiles/hazards accurately while preserving per-hazard hit state on Guest
    const activeIds = new Set<number>();
    if (snap.hazards.length === 0) {
      this.hazards = [];
      this.hitRemoteHazardIds.clear();
      this.remotePoolCooldowns.clear();
    } else {
      this.hazards = snap.hazards.map((hz) => {
        activeIds.add(hz.id);
        return {
          id: hz.id,
          kind: hz.kind,
          x: hz.x,
          y: hz.y,
          vx: hz.vx,
          vy: hz.vy,
          w: hz.w,
          h: hz.h,
          radius: hz.radius,
          maxRadius: hz.maxRadius,
          life: Math.max(0.05, hz.life),
          maxLife: Math.max(0.05, hz.maxLife),
          warmup: hz.warmup,
          tickCooldown: this.remotePoolCooldowns.get(hz.id) ?? 0,
          damage: hz.damage,
          color: hz.color,
          hitPlayer: this.hitRemoteHazardIds.has(hz.id),
          pogoable: hz.pogoable,
        };
      });
      for (const id of this.hitRemoteHazardIds) {
        if (!activeIds.has(id)) this.hitRemoteHazardIds.delete(id);
      }
      for (const id of this.remotePoolCooldowns.keys()) {
        if (!activeIds.has(id)) this.remotePoolCooldowns.delete(id);
      }
    }

    if (Math.hypot(snap.x - b.x, snap.y - b.y) > 260) {
      b.x = snap.x;
      b.y = snap.y;
    }

    if (isDeadModalOpen) {
      this.deathRenderDirty = true;
    }

    // Fallback defeat sync in case discrete boss_defeated SSE arrived out of order or was missed
    if (!isDeadModalOpen && snap.dead && !wasDead && this.remoteVictoryRoomId !== this.currentRoom.id) {
      this.remoteVictoryRoomId = this.currentRoom.id;
      this.handleBossDefeat(true);
    }
  }

  private playRemoteBossAttackVfx(atk: BossAttack): void {
    const b = this.boss;
    const dir = atk.facingDir;
    const fxColor = b.def.particleColor;
    if (
      atk.type === 'cleave' ||
      atk.type === 'triple_combo' ||
      atk.type === 'blink_strike' ||
      atk.type === 'fist_slam' ||
      atk.type === 'chain_cleave'
    ) {
      soundEngine.playSwing(true);
      this.slashes.push({
        x: b.x + dir * (b.w * 0.45),
        y: b.y - b.h * 0.48,
        facingDir: dir,
        dir: 'boss_arc',
        radius: atk.rangeX * 0.78,
        life: 0.24,
        maxLife: 0.24,
        color: b.phase === 2 || atk.type === 'chain_cleave' ? b.def.accentHex : '#e6dfd4',
        coreColor: '#ffffff',
      });
    } else if (atk.type === 'flurry') {
      soundEngine.playSwing(true);
      this.slashes.push({
        x: b.x,
        y: b.y - b.h * 0.5,
        facingDir: dir,
        dir: 'boss_ring',
        radius: atk.rangeX,
        life: 0.25,
        maxLife: 0.25,
        color: fxColor,
        coreColor: '#ffffff',
      });
    } else if (atk.type === 'supernova' || atk.type === 'abyss_vortex') {
      soundEngine.playBossSlam();
      this.addShake(12, 0.3);
      this.spawnSparks(b.x, b.y - b.h * 0.5, 32, b.def.accentHex, 110, 320);
    }
  }

  private checkRemoteBossMeleeHitGuest(atk: BossAttack): void {
    const b = this.boss;
    const dir = atk.facingDir;
    let hit = false;

    if (
      atk.type === 'cleave' ||
      atk.type === 'triple_combo' ||
      atk.type === 'blink_strike' ||
      atk.type === 'fist_slam' ||
      atk.type === 'chain_cleave'
    ) {
      const hx = dir === 1 ? b.x - 10 : b.x + 10 - atk.rangeX;
      const hy = b.y - atk.rangeY - 8;
      hit = this.playerOverlapsRect(hx, hy, atk.rangeX, atk.rangeY + 12);
    } else if (atk.type === 'flurry') {
      hit = this.playerOverlapsRect(b.x - atk.rangeX, b.y - b.h - 28, atk.rangeX * 2, b.h + 40);
    } else if (atk.type === 'charge' || atk.type === 'lunge' || atk.type === 'triple_lunge') {
      hit = this.playerOverlapsRect(b.x - b.w * 0.56, b.y - b.h, b.w * 1.12, b.h);
    } else if (atk.type === 'supernova') {
      const dx = Math.abs(this.player.x - b.x);
      hit = dx >= atk.innerRadius && dx <= atk.rangeX;
    } else if (atk.type === 'abyss_vortex') {
      hit =
        Math.abs(this.player.x - b.x) <= atk.rangeX &&
        Math.abs(this.player.y - 26 - (b.y - b.h * 0.5)) <= 130;
    }

    if (hit) {
      this.remoteAttackHitApplied = true;
      atk.hitApplied = true;
      this.resolveBossHitPlayer(atk.damage, atk.parryable, dir, atk.unblockable, atk.counterHint);
    }
  }

  /** Guest applies discrete authoritative boss events (spawn, phase, attack, stagger, defeated, reset). */
  public applyRemoteBossEvent(ev: BossEventMessage): void {
    if (this.coopRole !== 'guest') return;
    if (ev.boss) {
      this.applyRemoteBossState(ev.boss);
    }
    if (!this.currentRoom || ev.roomId !== this.currentRoom.id) return;

    const isDeadModalOpen = this.deathLifecycle === 'dead';
    if (isDeadModalOpen) {
      this.deathRenderDirty = true;
    }

    if (ev.kind === 'boss_phase' && ev.phase === 2 && this.boss && !this.boss.dead) {
      this.boss.phase = 2;
      if (!isDeadModalOpen) {
        soundEngine.playPhaseTransition();
        this.addShake(12, 0.55);
        this.flashScreen(this.boss.def.accentHex, 0.24);
        this.bossBanner = {
          kind: 'phase2',
          bossId: this.boss.def.id,
          tone: this.boss.def.arenaTheme === 'frost' ? 'silver' : 'crimson',
        };
        this.bossBannerTimer = 2.3;
        this.spawnSparks(this.boss.x, this.boss.y - this.boss.h * 0.5, 36, this.boss.def.accentHex, 110, 340);
      }
    } else if (ev.kind === 'boss_stagger' && this.boss && !this.boss.dead) {
      this.boss.staggerTimer = 3.9;
      this.boss.attack = null;
      if (!isDeadModalOpen) {
        soundEngine.playStagger();
        this.addShake(10, 0.24, 0, 1);
        this.spawnShockRing(this.boss.x, this.boss.y - this.boss.h * 0.45, 132, '#fbbf24', 6, 0.36);
        this.spawnSparks(this.boss.x, this.boss.y - this.boss.h * 0.5, 28, '#fbbf24', 100, 300, 120);
        this.pushNote('note_staggered', 'amber');
      }
    } else if (ev.kind === 'boss_defeated' && this.boss) {
      if (isDeadModalOpen || this.remoteVictoryRoomId === this.currentRoom.id) return;
      this.remoteVictoryRoomId = this.currentRoom.id;
      this.boss.hp = 0;
      this.handleBossDefeat(true);
    } else if (ev.kind === 'boss_intro_skip') {
      this.bossIntroActive = false;
      this.bossIntroTimer = 0;
    } else if (ev.kind === 'boss_reset') {
      this.remoteBossTarget = null;
      this.bossActive = false;
      this.bossIntroActive = false;
      this.bossIntroTimer = 0;
      this.hazards = [];
      this.hitRemoteHazardIds.clear();
      this.remotePoolCooldowns.clear();
    }
  }

  /** Applies deduplicated incoming boss hit: Host mutates authoritative HP; Guest renders peer hit VFX. */
  public applyRemoteBossHit(hit: BossHitMessage): void {
    if (!this.boss || !this.bossActive || this.boss.dead) return;
    if (!this.currentRoom || hit.roomId !== this.currentRoom.id) return;
    if (this.boss.def.id !== hit.bossId) return;
    if (!this.recordSeenHitId(hit.hitId)) return;

    if (this.coopRole === 'host') {
      this.damageBoss(hit.damage, hit.posture, hit.heavy, hit.labelOverride, true);
    } else if (this.coopRole === 'guest') {
      const b = this.boss;
      b.hitFlash = Math.max(b.hitFlash, 0.9);
      b.squashX = 1.07;
      b.squashY = 0.93;
      if (this.deathLifecycle === 'dead') {
        this.deathRenderDirty = true;
        return;
      }
      this.spawnSparks(b.x, b.y - b.h * 0.45, hit.heavy ? 18 : 11, '#7dd3fc', 90, 260, 160);
      if (hit.damage > 0) {
        this.spawnDmgNumber(
          b.x + (Math.random() - 0.5) * 18,
          b.y - b.h - 14,
          hit.labelOverride ? `${hit.damage}!` : `${hit.damage}`,
          '#7dd3fc',
          hit.labelOverride ? 1.32 : hit.heavy ? 1.15 : 0.96
        );
      }
    }
  }

  public updateSave(save: SaveData): void {
    const prevGq = this.getGraphicsQuality();
    this.save = save;
    this.relic = save.equippedRelic;
    const nextGq = this.getGraphicsQuality();
    if (prevGq !== nextGq) {
      this.resize();
      if (nextGq === 'low') {
        const cap = this.getMaxParticles();
        if (this.particles.length > cap) {
          this.particles.length = cap;
        }
        this.afterimages = [];
        this.shakeMag = Math.min(this.shakeMag, 4);
      } else if (prevGq === 'low') {
        this.seedAmbientAsh();
      }
    }
    if (this.player) {
      const skinBonus = getSkinBonusMultipliers(save.equippedSkin, save.starterStage ?? 1);
      const nextMaxHp = getPlayerMaxHp(save.stats) + getLevelBonusHp(save.level) + skinBonus.hpBonus;
      const nextMaxStam = getPlayerMaxStamina(save.stats) + getLevelBonusStamina(save.level) + skinBonus.staminaBonus;
      const nextMaxFlasks = getPlayerMaxFlasks(save.stats, save.activePerks);
      if (nextMaxHp > this.player.maxHp) {
        this.player.hp += nextMaxHp - this.player.maxHp;
      }
      this.player.maxHp = nextMaxHp;
      this.player.hp = Math.min(this.player.hp, nextMaxHp);
      this.player.maxStamina = nextMaxStam;
      this.player.stamina = Math.min(this.player.stamina, nextMaxStam);
      this.player.maxFlasks = nextMaxFlasks;
      this.player.flasks = Math.min(this.player.flasks, nextMaxFlasks);
    }
  }

  public setAdminCheats(opts: { godMode: boolean; oneHitKill: boolean }): void {
    this.adminGodMode = opts.godMode;
    this.adminOneHitKill = opts.oneHitKill;
  }

  public refillOneFlask(): void {
    if (!this.player) return;
    this.player.flasks = Math.min(this.player.maxFlasks, this.player.flasks + 1);
  }

  public healAndRestoreVitals(save?: SaveData): void {
    if (save) {
      this.updateSave(save);
    }
    const p = this.player;
    if (!p) return;
    p.hp = p.maxHp;
    p.hpTrail = p.maxHp;
    p.stamina = p.maxStamina;
    p.staminaTrail = p.maxStamina;
    p.staminaRegenDelay = 0;
    p.flasks = p.maxFlasks;
    p.hitFlash = 0;
    p.iframeTimer = Math.max(p.iframeTimer, 0.4);
    if (this.deathLifecycle === 'dying' || this.deathLifecycle === 'dead' || p.state === 'dead') {
      this.deathLifecycle = 'alive';
      this.ended = false;
      this.pendingResult = null;
      this.fightResultTimer = 0;
      this.deathAnimTimer = 0;
      this.deathWatchdogTimer = 0;
      this.deathOutcomeDispatched = false;
      this.deathCamZoomBoost = 0;
      this.deathDesaturate = 0;
      this.bossBanner = null;
      p.state = 'idle';
      p.stateTimer = 0;
      p.vx = 0;
      p.vy = 0;
      p.y = GROUND_Y;
      p.grounded = true;
    }
    soundEngine.playHeal();
    this.spawnSparks(p.x, p.y - p.h * 0.5, 22, '#7bd39c', 60, 210, 120);
    this.emitHud();
  }

  public clearAllInputs(): void {
    this.input = {
      moveX: 0,
      moveY: 0,
      guardHeld: false,
      jumpHeld: false,
      crawlHeld: false,
      sprintHeld: false,
    };
    if (this.player) {
      this.player.bufferedAction = null;
      this.player.bufferTimer = 0;
      this.player.jumpBufferTimer = 0;
      this.player.wallJumpLockTimer = 0;
      this.player.guarding = false;
      this.player.isSprinting = false;
      this.player.parryActiveTimer = 0;
      this.player.attackLockoutTimer = 0;
      this.player.staminaExhaustTimer = 0;
      if (this.player.state !== 'dead') {
        this.player.crouching = false;
        this.player.crawlPhase = 'none';
        this.player.crawlPhaseTimer = 0;
        this.player.crawlBlend = 0;
        this.player.h = PLAYER_STAND_H;
      }
    }
  }

  private resetWorldCombatState(): void {
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1;
    this.shakeTime = 0;
    this.shakeDuration = 0.001;
    this.shakeMag = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.screenFlashAlpha = 0;
    this.ended = false;
    this.pendingResult = null;
    this.fightResultTimer = 0;
    this.deathAnimTimer = 0;
    this.deathWatchdogTimer = 0;
    this.deathOutcomeDispatched = false;
    this.deathCamZoomBoost = 0;
    this.deathDesaturate = 0;
    this.deathDissolveEmitAccum = 0;
    this.playerDropGuilt = null;
    this.statusNote = null;
    this.statusNoteTimer = 0;
    this.bossBanner = null;
    this.bossBannerTimer = 0;
    this.transitionState = 'none';
    this.transitionTimer = 0;
    this.doorEntryDoorId = null;
    this.doorEntryExitId = null;
    this.doorIgniteBurstDone = false;
    this.pendingExit = null;
    this.transitionFade = 0;
    this.hazards = [];
    this.slashes = [];
    this.shockRings = [];
    this.afterimages = [];
    this.dmgNumbers = [];
    this.playerProjectiles = [];
    this.bossRushAdvanceTimer = 0;
    this.knuckleCounterTimer = 0;
    this.boxingWindupSounded = false;
    this.boxingCounterStrike = false;
  }

  private hasCharm(id: CharmId): boolean {
    return this.save.equippedCharms.includes(id);
  }

  private hasSkill(id: SkillNodeId): boolean {
    return this.save.skillNodes.includes(id);
  }

  private hasAbility(id: TraversalAbilityId): boolean {
    return this.save.unlockedAbilities.includes(id);
  }

  private gainFocus(rawAmount: number): void {
    if (!this.player) return;
    const mult = this.hasCharm('soul_catcher') ? 1.45 : 1;
    const maxF = getMaxFocus(this.save);
    this.player.focus = Math.min(maxF, this.player.focus + rawAmount * mult);
  }

  private getSlashReachMult(): number {
    return 1 + (this.hasCharm('longnail') ? 0.25 : 0) + (this.hasCharm('mark_of_pride') ? 0.4 : 0);
  }

  private getBonusDamageMult(): number {
    const perkDmg = this.save.activePerks.includes('blood_temper') ? 1.18 : 1;
    const buffDmg = this.activeBuff?.kind === 'might' ? 1.25 : 1;
    const lvlDmg = getLevelBonusDamageMult(this.save.level);
    const nailDmg = getNailForgeDamageMult(this.save.nailLevel);
    const charmDmg = this.hasCharm('fragile_strength') ? 1.35 : 1;
    const skinDmg = getSkinBonusMultipliers(this.save.equippedSkin, this.save.starterStage ?? 1).damageMult;
    return perkDmg * buffDmg * lvlDmg * nailDmg * charmDmg * skinDmg;
  }

  private getSpellPowerMult(): number {
    return (this.hasCharm('shaman_stone') ? 1.35 : 1) * (this.hasSkill('spell_weaver') ? 1.2 : 1);
  }

  public startWorld(save: SaveData, roomId?: string, restoreVitals = false): void {
    this.bossRushActive = false;
    this.deathLifecycle = 'respawning';
    this.worldMode = true;
    this.save = save;
    this.relic = save.equippedRelic;
    this.resetWorldCombatState();
    this.clearAllInputs();
    const targetRoomId = roomId || save.currentRoomId || getShrineById(save.lastShrineId).roomId;
    const room = getRoomById(targetRoomId);
    if (!this.player || restoreVitals || this.player.hp <= 0 || this.player.state === 'dead') {
      this.initPlayer(room);
    } else {
      this.updateSave(save);
    }
    const spawnX = room.shrineX !== undefined ? room.shrineX + 68 : 0;
    this.loadRoom(room.id, spawnX, GROUND_Y, restoreVitals);
    this.lastRegionTier = room.regionTier;
    this.deathLifecycle = 'alive';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.paused = false;
    this.running = true;
    this.lastTs = performance.now();
    this.emitHud();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public restoreAtShrine(save: SaveData, shrineId: ShrineId): void {
    this.bossRushActive = false;
    this.deathLifecycle = 'respawning';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.worldMode = true;
    this.save = save;
    this.relic = save.equippedRelic;
    this.resetWorldCombatState();
    this.clearAllInputs();
    const shrine = getShrineById(shrineId);
    const room = getRoomById(shrine.roomId);
    this.initPlayer(room);
    this.loadRoom(room.id, (room.shrineX ?? 0) + 64, GROUND_Y, true);
    this.deathLifecycle = 'alive';
    this.paused = false;
    this.running = true;
    this.lastTs = performance.now();
    this.transitionState = 'in';
    this.transitionFade = 1;
    soundEngine.playShrineRest();
    this.emitHud();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public restoreAtCheckpoint(save: SaveData, roomId: string, checkpointX: number): void {
    this.bossRushActive = false;
    this.deathLifecycle = 'respawning';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.worldMode = true;
    this.save = save;
    this.relic = save.equippedRelic;
    this.resetWorldCombatState();
    this.clearAllInputs();
    const room = getRoomById(roomId);
    const spawnX = clamp(checkpointX, room.left + 84, room.right - 84);
    this.initPlayer(room);
    this.loadRoom(room.id, spawnX, GROUND_Y, true);
    this.deathLifecycle = 'alive';
    this.paused = false;
    this.running = true;
    this.lastTs = performance.now();
    this.transitionState = 'in';
    this.transitionFade = 0.9;
    soundEngine.playShrineRest();
    this.emitHud();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  private getSafeTeleportSpawn(room: RoomDef): number {
    const minX = room.left + 96;
    const maxX = room.right - 96;
    const isClear = (x: number): boolean => {
      for (const ex of room.exits) {
        if (x >= ex.x - 42 && x <= ex.x + ex.w + 42) return false;
      }
      for (const w of room.breakableWalls) {
        if (w.kind !== 'floor' && x >= w.x - 44 && x <= w.x + w.w + 44) return false;
      }
      for (const arch of room.crawlArches ?? []) {
        if (x >= arch.x - 30 && x <= arch.x + arch.w + 30) return false;
      }
      return true;
    };

    if (room.shrineX !== undefined) {
      const shrineCandidates = [room.shrineX + 68, room.shrineX - 68, 0];
      for (const cx of shrineCandidates) {
        const clamped = clamp(cx, minX, maxX);
        if (isClear(clamped)) return clamped;
      }
      return clamp(room.shrineX + 68, minX, maxX);
    }

    if (room.bossId) {
      const bossX = room.bossSpawnX ?? 240;
      const arenaLeftSpawn = clamp(room.left + 165, minX, Math.max(minX, bossX - 240));
      if (isClear(arenaLeftSpawn)) return arenaLeftSpawn;
      return minX;
    }

    const candidates = [room.left + 160, room.left + 260, 0, -160, 160, room.right - 220];
    for (const cand of candidates) {
      const clamped = clamp(cand, minX, maxX);
      const nearEnemy = room.enemies.some((e) => e.kind !== 'cinder_wisp' && Math.abs(clamped - e.x) < 96);
      if (!nearEnemy && isClear(clamped)) return clamped;
    }
    return clamp(0, minX, maxX);
  }

  public teleportToZone(save: SaveData, roomId: string): void {
    const room = getRoomById(roomId);
    this.bossRushActive = false;
    this.deathLifecycle = 'respawning';
    this.worldMode = true;
    this.save = save;
    this.relic = save.equippedRelic;
    this.resetWorldCombatState();
    this.activeBuff = null;
    this.gasClouds = [];
    this.gasCooldown = 0;
    this.knuckleCounterTimer = 0;
    this.boxingWindupSounded = false;
    this.boxingCounterStrike = false;
    this.headbuttIsDive = false;
    this.headGlint = 0;
    this.interactPrompt = null;
    this.clearAllInputs();
    this.initPlayer(room);

    const safeX = this.getSafeTeleportSpawn(room);
    this.loadRoom(room.id, safeX, GROUND_Y, false);
    this.roomExitCooldown = 0.65;
    this.player.facingDir = 1;
    this.player.state = 'idle';
    this.player.stateTimer = 0;
    this.player.iframeTimer = 0.4;

    if (this.bossActive && !this.boss.dead) {
      this.boss.hp = this.boss.maxHp;
      this.boss.hpTrail = this.boss.maxHp;
      this.boss.posture = 0;
      this.boss.daze = 0;
      this.boss.faintTimer = 0;
      this.boss.phase = 1;
      this.boss.phaseTransitioning = false;
      this.boss.staggerTimer = 0;
      this.boss.attack = null;
      this.boss.facingDir = -1;
    }

    this.lastRegionTier = room.regionTier;
    this.deathLifecycle = 'alive';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.paused = false;
    this.running = true;
    this.transitionState = 'in';
    this.transitionFade = 0.9;
    this.lastTs = performance.now();

    if (room.theme === 'frost') {
      soundEngine.playFrostDoorOpen();
    } else if (room.isHub) {
      soundEngine.playShrineRest();
    } else {
      soundEngine.playDoorOpen();
    }

    this.emitHud();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public retryBossArena(save: SaveData, roomId?: string): void {
    this.bossRushActive = false;
    this.deathLifecycle = 'respawning';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.worldMode = true;
    this.save = save;
    this.relic = save.equippedRelic;
    this.resetWorldCombatState();
    this.clearAllInputs();
    const targetRoomId = roomId || this.lastDeathRoomId || this.currentRoom.id || save.currentRoomId;
    const room = getRoomById(targetRoomId);
    this.initPlayer(room);
    const bossX = room.bossSpawnX ?? 240;
    const entranceX = clamp(room.left + 150, room.left + 84, bossX - 240);
    this.loadRoom(room.id, entranceX, GROUND_Y, false);
    this.player.facingDir = 1;
    if (this.bossActive && !this.boss.dead) {
      this.boss.hp = this.boss.maxHp;
      this.boss.hpTrail = this.boss.maxHp;
      this.boss.posture = 0;
      this.boss.phase = 1;
      this.boss.phaseTransitioning = false;
      this.boss.staggerTimer = 0;
      this.boss.attack = null;
      this.boss.facingDir = -1;
    }
    this.deathLifecycle = 'alive';
    this.paused = false;
    this.running = true;
    this.transitionState = 'in';
    this.transitionFade = 0.85;
    this.lastTs = performance.now();
    this.emitHud();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public startFight(bossId: BossId, save: SaveData): void {
    this.bossRushActive = false;
    this.deathLifecycle = 'respawning';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.worldMode = false;
    this.save = save;
    this.relic = save.equippedRelic;
    this.resetWorldCombatState();
    this.clearAllInputs();
    this.setupEncounter(bossId);
    this.bossActive = true;
    this.deathLifecycle = 'alive';
    this.paused = false;
    this.running = true;
    this.lastTs = performance.now();
    this.emitHud();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public startBossRush(save: SaveData, mode: 'full' | 'tier', tier?: BossTierId): void {
    this.deathLifecycle = 'respawning';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.worldMode = false;
    this.bossRushActive = true;
    this.bossRushMode = mode;
    this.bossRushTier = tier;
    this.bossRushQueue =
      mode === 'tier' && tier
        ? BOSSES.filter((b) => b.tier === tier).map((b) => b.id)
        : BOSSES.map((b) => b.id);
    this.bossRushIndex = 0;
    this.bossRushElapsedSec = 0;
    this.bossRushAdvanceTimer = 0;
    this.save = save;
    this.relic = save.equippedRelic;
    this.resetWorldCombatState();
    this.clearAllInputs();
    this.loadBossRushStage(0, true);
    this.deathLifecycle = 'alive';
    this.paused = false;
    this.running = true;
    this.lastTs = performance.now();
    this.emitHud();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  private loadBossRushStage(index: number, fullInit = false): void {
    const bossId = this.bossRushQueue[index];
    if (!bossId) return;
    const roomId = getBossRoomId(bossId);
    const room = roomId ? getRoomById(roomId) : getRoomById('courtyard_b1');
    this.currentRoom = room;
    this.roomLeft = -580;
    this.roomRight = 580;
    this.roomCeilY = -460;
    this.crawlArches = [];
    this.roomNpcs = [];
    this.secretPickups = [];
    this.enemies = [];
    this.props = [];
    this.breakableWalls = [];
    this.resourcePickups = [];
    this.roomChests = [];
    this.lastBrazierX = BRAZIER_X;
    this.playerProjectiles = [];
    this.hazards = [];
    this.slashes = [];
    this.shockRings = [];
    this.afterimages = [];

    const prevHp = this.player?.hp;
    const prevFlasks = this.player?.flasks;
    const prevFocus = this.player?.focus;
    if (fullInit || !this.player) {
      this.setupEncounter(bossId);
    } else {
      this.setupEncounter(bossId);
      this.player.hp = Math.min(this.player.maxHp, (prevHp ?? this.player.maxHp) + Math.round(this.player.maxHp * 0.35));
      this.player.hpTrail = this.player.hp;
      this.player.flasks = Math.min(this.player.maxFlasks, (prevFlasks ?? this.player.maxFlasks) + 1);
      this.player.focus = Math.min(getMaxFocus(this.save), (prevFocus ?? 0) + 30);
    }
    this.bossActive = true;
    this.transitionState = 'in';
    this.transitionFade = 0.75;
  }

  public pushExternalToast(kind: ResourceToast['kind'], amount: number, label?: string): void {
    this.activeToast = { id: this.nextToastId++, kind, amount, label };
    this.toastTimer = 2.6;
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) {
      this.clearAllInputs();
    } else {
      this.lastTs = performance.now();
    }
  }

  public stop(): void {
    this.running = false;
    this.clearAllInputs();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setInput(next: Partial<PlayerInputState>): void {
    if (this.deathLifecycle !== 'alive') {
      this.clearAllInputs();
      return;
    }
    if (next.moveX !== undefined) this.input.moveX = next.moveX;
    if (next.moveY !== undefined) this.input.moveY = next.moveY;
    if (next.guardHeld !== undefined) this.input.guardHeld = next.guardHeld;
    if (next.sprintHeld !== undefined) this.input.sprintHeld = next.sprintHeld;
    if (next.crawlHeld !== undefined) this.input.crawlHeld = next.crawlHeld;
    if (next.jumpHeld !== undefined) {
      const wasHeld = this.input.jumpHeld;
      this.input.jumpHeld = next.jumpHeld;
      // Variable jump height cut when player releases jump early while rising
      if (wasHeld && !next.jumpHeld && this.player && this.player.vy < -240) {
        this.player.vy *= 0.48;
      }
    }
  }

  public triggerAction(action: PlayerAction, explicitSlashDir?: SlashDir): void {
    if (
      this.paused ||
      this.ended ||
      this.deathLifecycle !== 'alive' ||
      !this.player ||
      this.player.state === 'dead' ||
      this.player.hp <= 0
    ) {
      return;
    }
    soundEngine.unlock();

    if (action === 'interact') {
      this.handleWorldInteract();
      return;
    }

    if (action === 'jump') {
      if (this.player.crouching && this.isCeilingBlockingStand()) return;
      this.player.jumpBufferTimer = JUMP_BUFFER_TIME;
      this.tryConsumeJump();
      return;
    }

    if (action === 'slide') {
      this.player.bufferedAction = 'slide';
      this.player.bufferTimer = 0.18;
      this.tryConsumeBufferedAction();
      return;
    }

    if (action === 'slam') {
      if (!this.player.grounded && this.player.state !== 'slam') {
        if (this.isHeadbuttOnly()) {
          this.startSkullDive();
          return;
        }
        if (this.hasAbility('ground_slam')) {
          this.startGroundSlam();
        }
      }
      return;
    }

    if (action === 'spell_wave' || action === 'spell_burst' || action === 'spell_mend') {
      const spellMap: Record<'spell_wave' | 'spell_burst' | 'spell_mend', AshSpellId> = {
        spell_wave: 'vengeful_wave',
        spell_burst: 'ember_burst',
        spell_mend: 'mending_focus',
      };
      this.tryCastSpell(spellMap[action]);
      return;
    }

    if (action === 'heavy' && !this.player.grounded && this.input.moveY > 0.45) {
      if (this.isHeadbuttOnly()) {
        this.startSkullDive();
        return;
      }
      if (this.input.moveY > 0.55 && this.hasAbility('ground_slam')) {
        this.startGroundSlam();
        return;
      }
    }

    if (action === 'attack' && !this.player.grounded && (explicitSlashDir === 'down' || this.input.moveY > 0.45) && this.isHeadbuttOnly()) {
      this.startSkullDive();
      return;
    }

    if (action === 'attack' || action === 'heavy') {
      const p = this.player;
      if (p.attackLockoutTimer > 0.085) {
        return;
      }
      if (p.state === 'attack' && p.stateTimer < p.stateDuration * 0.72) {
        return;
      }
      if (p.state === 'heavy' && p.stateTimer < p.stateDuration * 0.78) {
        return;
      }
    }

    if (action === 'attack' && explicitSlashDir) {
      this.player.slashDir = explicitSlashDir;
    } else if (action === 'attack') {
      if (this.input.moveY < -0.45) {
        this.player.slashDir = 'up';
      } else if (!this.player.grounded && this.input.moveY > 0.45) {
        this.player.slashDir = 'down';
      } else {
        this.player.slashDir = 'forward';
      }
    }

    this.player.bufferedAction = action;
    this.player.bufferTimer = action === 'attack' || action === 'heavy' ? 0.14 : 0.22;
    this.tryConsumeBufferedAction();
  }

  private initPlayer(room: RoomDef): void {
    const skinBonus = getSkinBonusMultipliers(this.save.equippedSkin, this.save.starterStage ?? 1);
    const maxHp = getPlayerMaxHp(this.save.stats) + getLevelBonusHp(this.save.level) + skinBonus.hpBonus;
    const maxStamina = getPlayerMaxStamina(this.save.stats) + getLevelBonusStamina(this.save.level) + skinBonus.staminaBonus;
    const maxFlasks = getPlayerMaxFlasks(this.save.stats, this.save.activePerks);
    const startPx = room.shrineX !== undefined ? room.shrineX + 64 : 0;
    const cloakPts = Array.from({ length: 4 }, (_, i) => ({ x: startPx - i * 8, y: GROUND_Y - 34 + i * 7 }));

    this.player = {
      x: startPx,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      w: 30,
      h: 54,
      facingDir: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dropThroughTimer: 0,
      wallDir: 0,
      wallJumpLockTimer: 0,
      squashX: 1,
      squashY: 1,
      runCycle: 0,
      crouching: false,
      crawlPhase: 'none',
      crawlPhaseTimer: 0,
      crawlBlend: 0,
      crawlCycle: 0,
      slideDir: 1,
      slideCooldown: 0,
      airJumpsLeft: this.hasAbility('double_jump') ? 1 : 0,
      airDashAvailable: true,
      focus: 35,
      spellCooldowns: { vengeful_wave: 0, ember_burst: 0, mending_focus: 0 },
      phoenixReady: this.hasSkill('phoenix_ember'),
      hp: maxHp,
      maxHp,
      hpTrail: maxHp,
      stamina: maxStamina,
      maxStamina,
      staminaTrail: maxStamina,
      staminaRegenDelay: 0,
      staminaExhaustTimer: 0,
      flasks: maxFlasks,
      maxFlasks,
      state: 'idle',
      stateTimer: 0,
      stateDuration: 0,
      attackLockoutTimer: 0,
      slashDir: 'forward',
      comboStep: 0,
      comboResetTimer: 0,
      attackHitApplied: false,
      pogoApplied: false,
      dashDir: 1,
      dashCooldown: 0,
      iframeTimer: 0,
      parryActiveTimer: 0,
      perfectDodgeTriggered: false,
      healApplied: false,
      hitFlash: 0,
      bufferedAction: null,
      bufferTimer: 0,
      guarding: false,
      isSprinting: false,
      swordSheathT: 0,
      cloakPoints: cloakPts,
    };
  }

  private loadRoom(roomId: string, spawnX: number, spawnY = GROUND_Y, silent = false): void {
    const room = getRoomById(roomId);
    const prevTier = this.lastRegionTier;
    this.currentRoom = room;
    this.roomLeft = room.left;
    this.roomRight = room.right;
    this.roomCeilY = room.ceilY;
    this.roomExitCooldown = 0.45;
    this.headbuttIsDive = false;
    this.headGlint = 0;
    this.gasClouds = [];
    this.gasCooldown = 0;
    this.knuckleCounterTimer = 0;
    this.boxingWindupSounded = false;
    this.boxingCounterStrike = false;
    this.platforms = room.platforms.map((pl) => ({ x: pl.x, y: pl.y, w: pl.w, h: 18 }));
    this.crawlArches = room.crawlArches ?? [];
    this.roomSlopes = Array.isArray(room.slopes) ? room.slopes : [];
    this.roomTraps = room.hasTraps && Array.isArray(room.traps) ? room.traps : [];
    this.trapHitCooldowns.clear();
    this.trapPlateTimer.clear();
    this.playerSlopeAngle = 0;

    // Seed smooth door animation states from persisted save (keyed by doorId ?? exitId for all exits)
    this.doorAnim.clear();
    const openedDoors = this.save.openedDoors ?? [];
    for (const ex of room.exits) {
      const animKey = ex.doorId ?? ex.id;
      this.doorAnim.set(animKey, ex.doorId && openedDoors.includes(ex.doorId) ? 1 : 0);
    }

    // Spread braziers gracefully across widened corridor widths
    const span = room.right - room.left;
    const bCount = Math.max(4, Math.min(9, Math.round(span / 320)));
    this.lastBrazierX = Array.from({ length: bCount }, (_, i) =>
      Math.round(room.left + 135 + ((span - 270) * i) / (bCount - 1))
    );

    if (this.player) {
      this.player.x = clamp(spawnX, this.roomLeft + 46, this.roomRight - 46);
      this.player.y = Math.min(GROUND_Y, spawnY);
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.cloakPoints.forEach((pt, idx) => {
        pt.x = this.player.x - this.player.facingDir * idx * 7;
        pt.y = this.player.y - 34 + idx * 7;
      });
    }

    // Active enemies scaled by difficulty, region tier & New Game+ cycle
    const diff = getDifficultyConfig(this.save.difficulty);
    const ng = getNgPlusModifiers(this.save.ngPlusCycle);
    this.enemies = room.enemies.map((e) => {
      const baseHp =
        e.kind === 'sentinel_knight'
          ? 240
          : e.kind === 'penitent_guard'
            ? 145
            : e.kind === 'crypt_hound'
              ? 105
              : e.kind === 'cinder_wisp'
                ? 85
                : 95;
      const tierMult = 1 + (e.tier - 1) * 0.42;
      const maxHp = Math.round(baseHp * tierMult * (e.elite ? 1.35 : 1) * diff.hpMult * ng.hpMult);
      const dmg = Math.round(
        (e.kind === 'sentinel_knight' ? 24 : 16) * (1 + (e.tier - 1) * 0.24) * diff.damageMult * ng.damageMult
      );
      const isFlying = e.kind === 'cinder_wisp';
      const w = e.kind === 'sentinel_knight' ? 42 : e.kind === 'crypt_hound' ? 44 : 32;
      const h = e.kind === 'sentinel_knight' ? 68 : e.kind === 'crypt_hound' ? 36 : e.kind === 'cinder_wisp' ? 34 : 56;
      return {
        id: e.id,
        kind: e.kind,
        tier: e.tier,
        elite: Boolean(e.elite),
        x: e.x,
        y: isFlying ? e.y : this.getGroundHeightAt(e.x).y,
        homeX: e.x,
        homeY: e.y,
        patrolSpan: e.patrolSpan,
        vx: 0,
        vy: 0,
        w,
        h,
        baseH: h,
        isCrawling: false,
        crawlWaitTimer: 0,
        facingDir: -1,
        hp: maxHp,
        maxHp,
        damage: dmg,
        state: 'patrol',
        stateTimer: 0,
        windupDur: Math.max(0.32, (e.kind === 'crypt_hound' ? 0.42 : 0.62) * diff.telegraphMult),
        cooldown: 0.4 + Math.random() * 0.6,
        hitFlash: 0,
        hitApplied: false,
        glintPlayed: false,
        dead: false,
        deathTimer: 0,
        emberReward: Math.round((e.elite ? 165 : 75) * tierMult * diff.dropMult * ng.rewardMult),
        daze: 0,
        maxDaze: Math.round((e.kind === 'sentinel_knight' ? 120 : e.elite ? 110 : 78) * (1 + (e.tier - 1) * 0.14)),
        faintTimer: 0,
        faintCount: 0,
      };
    });

    this.props = room.props.map((pr) => ({
      id: pr.id,
      kind: pr.kind,
      x: pr.x,
      y: Math.abs(pr.y) < 4 ? this.getGroundHeightAt(pr.x).y : pr.y,
      w: pr.kind === 'crate' ? 34 : pr.kind === 'reliquary' ? 28 : 24,
      h: pr.kind === 'candelabra' ? 46 : pr.kind === 'reliquary' ? 38 : 30,
      broken: false,
    }));

    this.breakableWalls = room.breakableWalls.map((bw) => ({
      ...bw,
      maxHp: bw.hp,
      broken: this.save.brokenWalls.includes(bw.id),
      hitFlash: 0,
    }));

    this.resourcePickups = room.resources.map((rn) => ({
      ...rn,
      y: Math.abs(rn.y) < 4 ? this.getGroundHeightAt(rn.x).y : rn.y,
      collected: this.save.collectedNodes.includes(rn.id),
    }));
    this.roomChests = getChestsInRoom(room.id);
    this.roomNpcs = getNpcsInRoom(room.id);
    this.secretPickups = getSecretPickupsInRoom(room.id).map((sp) => ({
      ...sp,
      collected:
        this.save.collectedNodes.includes(sp.id) ||
        (sp.kind === 'charm' && sp.charmId ? this.save.unlockedCharms.includes(sp.charmId) : false),
    }));
    this.playerProjectiles = [];
    this.hazards = [];
    this.shockRings = [];
    this.dmgNumbers = [];
    this.afterimages = [];

    this.hitRemoteHazardIds.clear();
    this.remotePoolCooldowns.clear();
    this.remoteAttackKey = '';
    this.remoteAttackGlintPlayed = false;
    this.remoteAttackVfxShown = false;
    this.remoteAttackHitApplied = false;

    // Organic boss activation if undefeated boss occupies this chamber (or host has active boss here)
    const remoteHasLiveBoss =
      this.coopRole === 'guest' &&
      this.remoteBossTarget &&
      this.remoteBossTarget.roomId === room.id &&
      this.remoteBossTarget.active &&
      !this.remoteBossTarget.dead;

    if (remoteHasLiveBoss && this.remoteBossTarget) {
      this.applyRemoteBossState(this.remoteBossTarget);
      this.elapsedSec = 0;
      this.playerCombo = 0;
      this.perfectDodges = 0;
      this.parriesLanded = 0;
      this.ripostesLanded = 0;
      this.damageDealt = 0;
      this.bossHealedThisFight = false;
      this.bossTookHitThisFight = false;
    } else if (this.coopRole !== 'guest' && room.bossId && !this.save.defeatedBosses.includes(room.bossId)) {
      this.spawnBossForRoom(room.bossId, room.bossSpawnX ?? 240);
      this.bossActive = true;
      this.elapsedSec = 0;
      this.playerCombo = 0;
      this.perfectDodges = 0;
      this.parriesLanded = 0;
      this.ripostesLanded = 0;
      this.damageDealt = 0;
      this.bossHealedThisFight = false;
      this.bossTookHitThisFight = false;
      if (!silent) {
        this.startBossIntro(true);
      }
      if (this.coopRole === 'host') {
        this.coopCallbacks.onBossEvent?.({
          kind: 'boss_spawn',
          roomId: room.id,
          bossId: room.bossId,
          boss: this.getBossSyncState(),
        });
      }
    } else {
      // Keep inert dummy boss reference pointing at room theme for palette coherence
      const fallbackBoss = room.bossId ?? 'warden';
      this.spawnBossForRoom(fallbackBoss, room.bossSpawnX ?? 260, true);
      this.bossActive = false;
      this.bossIntroActive = false;
      this.bossIntroTimer = 0;
      if (this.coopRole === 'host') {
        this.coopCallbacks.onBossEvent?.({
          kind: 'boss_reset',
          roomId: room.id,
          bossId: '',
        });
      }
      this.roomsSinceRegionBanner += 1;
      if (
        !silent &&
        room.regionTier !== prevTier &&
        this.regionBannerCooldown <= 0 &&
        (room.isHub || this.roomsSinceRegionBanner >= 2)
      ) {
        this.bossBanner = {
          kind: 'region',
          regionTier: room.regionTier,
          tone: room.theme === 'frost' ? 'silver' : 'amber',
        };
        this.bossBannerTimer = 2.6;
        this.regionBannerCooldown = 42;
        this.roomsSinceRegionBanner = 0;
      }
    }
    this.lastRegionTier = room.regionTier;

    this.particles = [];
    this.afterimages = [];
    this.slashes = [];
    this.shockRings = [];
    this.dmgNumbers = [];
    this.hazards = [];
    this.interactPrompt = null;
    this.seedAmbientAsh();

    // Instant camera snap on room load using shared edge-padding clamp
    this.camZoom = this.computeTargetZoom();
    this.camX = this.clampCamX(this.computeDesiredCamX(), this.camZoom);
    this.camY = this.isLandscapeCompact() ? -156 : -148;

    if (!silent) {
      const newlyDiscovered = !this.save.discoveredRooms.includes(room.id);
      this.callbacks.onRoomEnter?.(room.id, newlyDiscovered, room.regionTier);
    }
  }

  private spawnBossForRoom(bossId: BossId, spawnX: number, inert = false): void {
    const def = getBossById(bossId);
    const diff = getDifficultyConfig(this.save.difficulty);
    const ng = this.bossRushActive ? { hpMult: 1, damageMult: 1, rewardMult: 1 } : getNgPlusModifiers(this.save.ngPlusCycle);
    const scaledHp = Math.round(def.maxHp * diff.hpMult * ng.hpMult);
    const hoverOffset = isHoveringSilhouette(def.silhouette) ? 34 : 0;
    this.boss = {
      def,
      x: spawnX,
      y: GROUND_Y - hoverOffset,
      vx: 0,
      vy: 0,
      w: clamp(def.radius * 1.48, 44, 78),
      h: clamp(def.radius * 2.65, 76, 134),
      facingDir: -1,
      grounded: hoverOffset === 0,
      hoverOffset,
      hp: inert ? 0 : scaledHp,
      maxHp: scaledHp,
      hpTrail: inert ? 0 : scaledHp,
      posture: 0,
      maxPosture: def.maxPosture,
      postureDecayDelay: 0,
      phase: 1,
      phaseTransitioning: false,
      phaseTimer: 0,
      staggerTimer: 0,
      attack: null,
      cooldown: Math.max(0.55, (1.12 - (def.tier - 1) * 0.08) / diff.aggressionMult),
      hitFlash: 0,
      lastMove: '',
      cloakPhase: 0,
      squashX: 1,
      squashY: 1,
      dead: inert,
      deathTimer: 0,
      daze: 0,
      maxDaze: Math.round(135 + (def.tier - 1) * 28),
      faintTimer: 0,
      faintCount: 0,
      parryPunishTimer: 0,
    };
  }

  private getCameraEdgePadWorld(isBossSide = false): number {
    // Shared horizontal margin guaranteeing full side-door arch, pilasters, seals, and boss braziers never crop at screen edges
    const base = this.isLandscapeCompact() ? 156 : 138;
    return base + (isBossSide ? 44 : 0);
  }

  private clampCamX(desiredX: number, zoom = this.camZoom): number {
    const halfViewW = (this.viewW * 0.5) / Math.max(0.25, zoom);
    const leftHasBoss = this.currentRoom.exits.some(
      (e) => e.side === 'left' && Boolean(getRoomById(e.toRoomId)?.bossId)
    );
    const rightHasBoss = this.currentRoom.exits.some(
      (e) => e.side === 'right' && Boolean(getRoomById(e.toRoomId)?.bossId)
    );
    const minCamX = this.roomLeft - this.getCameraEdgePadWorld(leftHasBoss) + halfViewW;
    const maxCamX = this.roomRight + this.getCameraEdgePadWorld(rightHasBoss) - halfViewW;
    return minCamX > maxCamX
      ? (this.roomLeft + this.roomRight) * 0.5
      : clamp(desiredX, minCamX, maxCamX);
  }

  private computeDesiredCamX(): number {
    if (this.bossActive && !this.boss.dead) {
      return this.player.x * 0.56 + this.boss.x * 0.44 + this.player.facingDir * 36;
    }
    return this.player.x + this.player.facingDir * 55;
  }

  private setupEncounter(bossId: BossId): void {
    const def = getBossById(bossId);
    this.platforms = buildPlatforms(def.arenaTheme);
    const skinBonus = getSkinBonusMultipliers(this.save.equippedSkin, this.save.starterStage ?? 1);
    const maxHp = getPlayerMaxHp(this.save.stats) + getLevelBonusHp(this.save.level) + skinBonus.hpBonus;
    const maxStamina = getPlayerMaxStamina(this.save.stats) + getLevelBonusStamina(this.save.level) + skinBonus.staminaBonus;
    const maxFlasks = getPlayerMaxFlasks(this.save.stats);

    const startPx = -290;
    const cloakPts = Array.from({ length: 4 }, (_, i) => ({ x: startPx - i * 8, y: GROUND_Y - 34 + i * 7 }));

    this.player = {
      x: startPx,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      w: 30,
      h: 54,
      facingDir: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dropThroughTimer: 0,
      wallDir: 0,
      wallJumpLockTimer: 0,
      squashX: 1,
      squashY: 1,
      runCycle: 0,
      crouching: false,
      crawlPhase: 'none',
      crawlPhaseTimer: 0,
      crawlBlend: 0,
      crawlCycle: 0,
      slideDir: 1,
      slideCooldown: 0,
      airJumpsLeft: this.hasAbility('double_jump') ? 1 : 0,
      airDashAvailable: true,
      focus: 35,
      spellCooldowns: { vengeful_wave: 0, ember_burst: 0, mending_focus: 0 },
      phoenixReady: this.hasSkill('phoenix_ember'),
      hp: maxHp,
      maxHp,
      hpTrail: maxHp,
      stamina: maxStamina,
      maxStamina,
      staminaTrail: maxStamina,
      staminaRegenDelay: 0,
      staminaExhaustTimer: 0,
      flasks: maxFlasks,
      maxFlasks,
      state: 'idle',
      stateTimer: 0,
      stateDuration: 0,
      attackLockoutTimer: 0,
      slashDir: 'forward',
      comboStep: 0,
      comboResetTimer: 0,
      attackHitApplied: false,
      pogoApplied: false,
      dashDir: 1,
      dashCooldown: 0,
      iframeTimer: 0,
      parryActiveTimer: 0,
      perfectDodgeTriggered: false,
      healApplied: false,
      hitFlash: 0,
      bufferedAction: null,
      bufferTimer: 0,
      guarding: false,
      isSprinting: false,
      swordSheathT: 0,
      cloakPoints: cloakPts,
    };

    const hoverOffset = isHoveringSilhouette(def.silhouette) ? 34 : 0;
    this.boss = {
      def,
      x: 260,
      y: GROUND_Y - hoverOffset,
      vx: 0,
      vy: 0,
      w: clamp(def.radius * 1.48, 44, 78),
      h: clamp(def.radius * 2.65, 76, 134),
      facingDir: -1,
      grounded: hoverOffset === 0,
      hoverOffset,
      hp: def.maxHp,
      maxHp: def.maxHp,
      hpTrail: def.maxHp,
      posture: 0,
      maxPosture: def.maxPosture,
      postureDecayDelay: 0,
      phase: 1,
      phaseTransitioning: false,
      phaseTimer: 0,
      staggerTimer: 0,
      attack: null,
      cooldown: Math.max(0.65, 1.12 - (def.tier - 1) * 0.08),
      hitFlash: 0,
      lastMove: '',
      cloakPhase: 0,
      squashX: 1,
      squashY: 1,
      dead: false,
      deathTimer: 0,
      daze: 0,
      maxDaze: Math.round(135 + (def.tier - 1) * 28),
      faintTimer: 0,
      faintCount: 0,
      parryPunishTimer: 0,
    };

    this.particles = [];
    this.afterimages = [];
    this.slashes = [];
    this.shockRings = [];
    this.dmgNumbers = [];
    this.hazards = [];
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1;
    this.shakeTime = 0;
    this.shakeDuration = 0.001;
    this.shakeMag = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.screenFlashAlpha = 0;
    this.elapsedSec = 0;
    this.ended = false;
    this.pendingResult = null;
    this.fightResultTimer = 0;
    this.playerCombo = 0;
    this.comboDecayTimer = 0;
    this.perfectDodges = 0;
    this.parriesLanded = 0;
    this.ripostesLanded = 0;
    this.damageDealt = 0;
    this.statusNote = null;
    this.statusNoteTimer = 0;
    this.startBossIntro(false);
    this.lastRewardEmbers = 0;
    this.lastIsNewBest = false;
    this.lastUnlockedRelic = null;
    this.camX = 0;
    this.camY = this.isLandscapeCompact() ? -152 : -145;
    this.camZoom = this.computeTargetZoom();
    this.seedAmbientAsh();
  }

  private seedAmbientAsh(): void {
    const gq = this.getGraphicsQuality();
    if (gq === 'low') return;
    const theme = ARENA_THEMES[this.currentRoom.theme];
    const span = this.roomRight - this.roomLeft;
    const isBee = this.currentRoom.theme === 'crypt';
    const isSnow = this.currentRoom.theme === 'frost';
    const pollenPalette = ['#ffd978', '#ffbf47', '#ffe8a3', '#f2a93b'];
    const baseCount = isBee ? 52 : 42;
    const count = gq === 'high' ? Math.round(baseCount * 1.25) : Math.round(baseCount * 0.6);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: this.roomLeft + Math.random() * span,
        y: this.roomCeilY + Math.random() * (GROUND_Y - this.roomCeilY),
        vx: (Math.random() - 0.5) * (isBee ? 30 : 26) + (isSnow ? -16 : 8),
        vy: isSnow ? 18 + Math.random() * 24 : isBee ? -10 - Math.random() * 22 : -14 - Math.random() * 24,
        life: Math.random() * 4.5,
        maxLife: 4.5 + Math.random() * 3,
        size: isBee ? 1.8 + Math.random() * 2.8 : 1.5 + Math.random() * 2.5,
        color: isBee ? pollenPalette[i % pollenPalette.length] : i % 3 === 0 ? this.boss.def.particleColor : theme.ash,
        alpha: isBee ? 0.58 : 0.45,
      });
    }
  }

  private isLandscapeCompact(): boolean {
    return this.viewW > this.viewH && this.viewH <= 550;
  }

  private computeTargetZoom(): number {
    const landscapeCompact = this.isLandscapeCompact();
    const distX =
      this.bossActive && !this.boss.dead ? Math.abs(this.boss.x - this.player.x) : 260;
    const minSpanW = clamp(
      distX + (landscapeCompact ? 460 : 340),
      landscapeCompact ? 860 : 620,
      1180
    );
    const zoomByW = this.viewW / minSpanW;
    const zoomByH = this.viewH / (landscapeCompact ? 625 : 565);
    // Keep spacious framing on portrait mobile, landscape mobile, and widescreen desktop (full arch + crest clearance)
    const baseZoom = clamp(Math.min(zoomByW * 1.04, zoomByH), 0.48, 1.14);
    if (this.deathLifecycle === 'dying' || this.deathLifecycle === 'dead') {
      if (this.getGraphicsQuality() === 'low') return baseZoom;
      return clamp(baseZoom + this.deathCamZoomBoost, 0.48, 1.32);
    }
    if (this.transitionState === 'out') {
      const prog = clamp(this.transitionTimer / Math.max(0.01, this.transitionDuration), 0, 1);
      return clamp(baseZoom + prog * 0.16, 0.48, 1.34);
    }
    return baseZoom;
  }

  private loop = (ts: number): void => {
    if (!this.running) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    // When the DEFEAT modal is active, freeze heavy physics/particles/AI/HUD emissions
    // and keep a minimal idle background so buttons respond immediately with zero frame drops.
    if (this.deathLifecycle === 'dead') {
      const hostCoopBossAlive =
        !this.paused &&
        this.coopRole === 'host' &&
        this.bossActive &&
        !this.boss.dead &&
        this.hasAnyAliveFighterInRoom();

      if (hostCoopBossAlive) {
        this.updateBoss(rawDt);
        this.updateHazards(rawDt);
      }

      const shouldRenderDeadFrame =
        !this.deathFrameRendered ||
        (this.deathRenderDirty && ts - this.lastDeadRenderTs >= 450) ||
        (hostCoopBossAlive && ts - this.lastDeadRenderTs >= 250);

      if (shouldRenderDeadFrame) {
        this.render();
        this.deathFrameRendered = true;
        this.deathRenderDirty = false;
        this.lastDeadRenderTs = ts;
      }

      this.rafId = requestAnimationFrame(this.loop);
      return;
    }

    if (!this.paused) {
      this.ambientTime += rawDt;

      // Invariant guard: if HP ever hits 0 through any path, enforce deterministic dying transition
      if (this.player && this.player.hp <= 0 && this.deathLifecycle === 'alive') {
        this.enterDyingState();
      }

      // Unscaled death animation timer + safety watchdog (~2.45s max)
      if (this.deathLifecycle === 'dying') {
        this.deathWatchdogTimer += rawDt;
        this.deathAnimTimer += rawDt;
        this.deathCamZoomBoost = Math.min(0.16, this.deathAnimTimer * 0.11);
        this.deathDesaturate = clamp(this.deathAnimTimer / 1.45, 0, 0.88);
        if (this.hitstopTimer > 0 && this.deathWatchdogTimer >= 0.16) {
          this.hitstopTimer = 0;
        }
        if (this.deathAnimTimer >= 1.95 || this.deathWatchdogTimer >= 2.45) {
          this.dispatchDefeatOutcome();
        }
      }

      if (this.hitstopTimer > 0) {
        const stopDrain = this.getGraphicsQuality() === 'low' ? rawDt * 1.85 : rawDt;
        this.hitstopTimer = Math.max(0, this.hitstopTimer - stopDrain);
        this.updateEffects(rawDt * 0.25);
      } else {
        let scale = 1;
        if (this.slowMoTimer > 0) {
          this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
          scale = this.slowMoScale;
        }
        const dt = rawDt * scale;
        this.update(dt);
        this.updateEffects(rawDt);
      }
    } else if (this.deathLifecycle === 'dying') {
      // Even if paused mid-death, keep watchdog ticking so player never soft-locks
      this.deathWatchdogTimer += rawDt;
      if (this.deathWatchdogTimer >= 2.45) {
        this.dispatchDefeatOutcome();
      }
    }

    this.render();

    this.hudTimer += rawDt;
    if (this.hudTimer >= 0.05) {
      this.hudTimer = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private pushNote(key: StatusNoteKey, tone: FloatingEvent['tone']): void {
    this.statusNote = { id: this.nextNoteId++, key, tone };
    this.statusNoteTimer = 1.45;
  }

  private addShake(mag: number, duration: number, dirX = 0, dirY = 0): void {
    const gq = this.getGraphicsQuality();
    const magMult = gq === 'low' ? 0.32 : gq === 'high' ? 1.1 : 1;
    const durMult = gq === 'low' ? 0.55 : 1;
    // Clamp micro-shake so combat feels weighty and crisp without disorienting the camera
    const clampedMag = Math.min(14, Math.max(0, mag * magMult));
    this.shakeMag = Math.max(this.shakeMag, clampedMag);
    this.shakeTime = Math.max(this.shakeTime, duration * durMult);
    this.shakeDuration = Math.max(this.shakeDuration, duration * durMult);
    if (gq !== 'low' && (dirX !== 0 || dirY !== 0)) {
      const len = Math.hypot(dirX, dirY) || 1;
      this.shakeDirX = dirX / len;
      this.shakeDirY = dirY / len;
    } else {
      this.shakeDirX = 0;
      this.shakeDirY = 0;
    }
  }

  private spawnShockRing(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth = 4,
    duration = 0.28,
    flatY = false
  ): void {
    if (this.shockRings.length > 16) return;
    this.shockRings.push({
      x,
      y,
      radius: 10,
      maxRadius,
      life: duration,
      maxLife: duration,
      color,
      lineWidth,
      flatY,
    });
  }

  private flashScreen(color: string, alpha: number): void {
    this.screenFlashColor = color;
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
  }

  private spawnDmgNumber(x: number, y: number, text: string, color: string, scale = 1): void {
    this.dmgNumbers.push({
      x: x + (Math.random() - 0.5) * 20,
      y,
      vy: -76,
      text,
      life: 0.78,
      maxLife: 0.78,
      color,
      scale,
    });
  }

  private spawnSparks(
    x: number,
    y: number,
    count: number,
    color: string,
    speedMin = 70,
    speedMax = 260,
    gravity = 0
  ): void {
    if (this.particles.length > this.getMaxParticles()) return;
    const gq = this.getGraphicsQuality();
    const actualCount =
      gq === 'low' ? Math.max(2, Math.ceil(count * 0.38)) : gq === 'high' ? Math.round(count * 1.45) : count;
    for (let i = 0; i < actualCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.24 + Math.random() * 0.42,
        maxLife: 0.66,
        size: 1.8 + Math.random() * 3.1,
        color,
        alpha: 0.96,
        gravity,
      });
    }
  }

  private spawnDust(x: number, y: number, count: number, color = '#a89d8e'): void {
    const gq = this.getGraphicsQuality();
    if (gq === 'low' && count <= 2) return;
    if (this.particles.length > this.getMaxParticles()) return;
    const actualCount =
      gq === 'low' ? Math.max(1, Math.ceil(count * 0.45)) : gq === 'high' ? Math.round(count * 1.35) : count;
    for (let i = 0; i < actualCount; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2,
        vx: (Math.random() - 0.5) * 120,
        vy: -25 - Math.random() * 65,
        life: 0.26 + Math.random() * 0.25,
        maxLife: 0.51,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 0.52,
      });
    }
  }

  private update(dt: number): void {
    // Smoothly interpolate connected co-op peers regardless of local hit/death state
    if (this.remotePeers.size > 0) {
      const alpha = 1 - Math.exp(-15 * Math.min(0.05, dt));
      for (const entry of this.remotePeers.values()) {
        entry.renderX += (entry.state.x - entry.renderX) * alpha;
        entry.renderY += (entry.state.y - entry.renderY) * alpha;
        if (entry.state.action === 'run' || entry.state.action === 'sprint') {
          entry.runPhase += dt * (entry.state.action === 'sprint' ? 16 : 11);
        }
      }
    }

    // Handle smooth room-to-room transition fade (death immediately overrides active transitions)
    if (this.deathLifecycle !== 'alive' && this.transitionState !== 'none') {
      this.transitionState = 'none';
      this.pendingExit = null;
      this.transitionFade = 0;
      this.transitionTimer = 0;
      this.doorEntryDoorId = null;
      this.doorEntryExitId = null;
      this.doorIgniteBurstDone = false;
    }

    if (this.transitionState === 'out') {
      this.transitionTimer += dt;
      const prog = clamp(this.transitionTimer / Math.max(0.01, this.transitionDuration), 0, 1);

      // Stage 1 (0 -> 0.30): Sigil ignition & dust burst before doors unlatch
      if (prog >= 0.28 && !this.doorIgniteBurstDone && this.pendingExit) {
        this.doorIgniteBurstDone = true;
        const ex = this.pendingExit;
        const cx = ex.x + ex.w * 0.5;
        const destTheme = getRoomById(ex.toRoomId)?.theme ?? this.currentRoom.theme;
        const pal = DOOR_BIOME_PALETTES[destTheme] ?? DOOR_BIOME_PALETTES.stone;
        this.spawnSparks(cx, ex.y + ex.h * 0.55, 22, pal.sigil, 70, 220, 140);
        this.spawnShockRing(cx, ex.y + ex.h * 0.52, 68, pal.sigil, 3.2, 0.38);
        this.addShake(3.5, 0.18);
        if (destTheme === 'frost' || ex.doorId?.startsWith('door_frost_')) {
          soundEngine.playFrostDoorOpen();
        } else {
          soundEngine.playDoorOpen();
        }
      }

      // Stage 2 & 3 (0.42 -> 1.0): Knight turns back-to-camera and steps smoothly through the opened gate
      if (prog >= 0.42 && this.player && this.player.grounded) {
        const dx = this.doorEntryTargetX - this.player.x;
        if (Math.abs(dx) > 3) {
          const stepDir = dx > 0 ? 1 : -1;
          this.player.facingDir = stepDir;
          this.player.vx = stepDir * 82;
          this.player.x += this.player.vx * dt;
        } else {
          this.player.vx = 0;
          this.player.x = this.doorEntryTargetX;
        }
      } else if (this.player) {
        this.player.vx *= Math.pow(0.05, dt);
      }

      // Smooth fade deepens only after knight steps inside the lit threshold (prog > 0.62)
      if (prog > 0.62) {
        this.transitionFade = clamp((prog - 0.62) / 0.38, 0, 1);
      } else {
        this.transitionFade = 0;
      }

      if (this.transitionTimer >= this.transitionDuration && this.pendingExit) {
        const ex = this.pendingExit;
        this.pendingExit = null;
        this.transitionTimer = 0;
        this.doorEntryDoorId = null;
        this.doorEntryExitId = null;
        this.doorIgniteBurstDone = false;
        this.loadRoom(ex.toRoomId, ex.spawnX, ex.spawnY, false);
        this.transitionState = 'in';
        this.transitionFade = 1;
      }
      return;
    } else if (this.transitionState === 'in') {
      this.transitionFade = Math.max(0, this.transitionFade - dt * 4.6);
      if (this.transitionFade <= 0) {
        this.transitionState = 'none';
        this.transitionTimer = 0;
      }
    }

    if (this.roomExitCooldown > 0) this.roomExitCooldown -= dt;
    if (this.regionBannerCooldown > 0) this.regionBannerCooldown = Math.max(0, this.regionBannerCooldown - dt);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.activeToast = null;
    }

    if (!this.ended) {
      if (this.bossActive) {
        this.elapsedSec += dt;
      }
      if (this.bossRushActive && this.bossRushAdvanceTimer <= 0) {
        this.bossRushElapsedSec += dt;
      }
      if (this.bossRushActive && this.bossRushAdvanceTimer > 0) {
        this.bossRushAdvanceTimer -= dt;
        if (this.bossRushAdvanceTimer <= 0) {
          this.loadBossRushStage(this.bossRushIndex, false);
        }
      }
      if (this.worldMode) {
        this.playTimeAccum += dt;
        if (this.playTimeAccum >= 2.0) {
          this.callbacks.onPlayTimeTick?.(this.playTimeAccum);
          this.playTimeAccum = 0;
        }
      }
    } else {
      this.fightResultTimer -= dt;
      if (this.fightResultTimer <= 0 && this.pendingResult) {
        const res = this.pendingResult;
        this.pendingResult = null;
        if (res === 'defeat') {
          this.dispatchDefeatOutcome();
        } else {
          this.callbacks.onFightEnd('victory', {
            bossId: this.boss.def.id,
            elapsedSec: this.elapsedSec,
            damageDealt: Math.round(this.damageDealt),
            rewardEmbers: this.lastRewardEmbers,
            perfectDodges: this.perfectDodges,
            parriesLanded: this.parriesLanded,
            ripostesLanded: this.ripostesLanded,
          });
        }
      }
    }

    if (this.statusNoteTimer > 0) {
      this.statusNoteTimer -= dt;
      if (this.statusNoteTimer <= 0) this.statusNote = null;
    }
    if (this.bossBannerTimer > 0) {
      this.bossBannerTimer -= dt;
      if (this.bossBannerTimer <= 0) this.bossBanner = null;
    }
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) this.playerCombo = 0;
    }
    if (this.activeBuff) {
      this.activeBuff.remainingSec -= dt;
      if (this.activeBuff.remainingSec <= 0) {
        this.activeBuff = null;
      }
    }

    this.updatePlayer(dt);
    this.updatePlayerProjectiles(dt);
    if (this.bossActive) {
      if (this.coopRole === 'guest') {
        // Guest smoothly interpolates authoritative host boss state instead of running local AI
        const b = this.boss;
        b.cloakPhase += dt * 3.5;
        if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 5);
        b.hpTrail += (b.hp - b.hpTrail) * Math.min(1, dt * 6);
        const tgt = this.remoteBossTarget;
        if (tgt && tgt.roomId === this.currentRoom.id) {
          const alpha = 1 - Math.exp(-15 * Math.min(0.05, dt));
          b.x += (tgt.x - b.x) * alpha;
          b.y += (tgt.y - b.y) * alpha;
        }
      } else {
        this.updateBoss(dt);
      }
    }
    this.updateEnemies(dt);
    this.updateGasClouds(dt);
    this.updateHazards(dt);
    if (this.worldMode && !this.ended && this.deathLifecycle === 'alive') {
      this.updateTraps(dt);
      this.updateWorldPickups();
      this.updateAutoCheckpoints();
      this.updateInteractPrompt();
      // Smoothly animate swinging/sliding unlocked doors AND live co-op peer door transitions across all stages
      const openedDoors = this.save.openedDoors ?? [];
      for (const ex of this.currentRoom.exits) {
        const animKey = ex.doorId ?? ex.id;
        const cx = ex.x + ex.w * 0.5;
        let peerOpening = false;
        if (this.remotePeers.size > 0) {
          for (const entry of this.remotePeers.values()) {
            if (entry.state.action === 'door' && Math.abs(entry.renderX - cx) < ex.w * 0.5 + 88) {
              peerOpening = true;
              break;
            }
          }
        }
        const target = peerOpening || (ex.doorId && openedDoors.includes(ex.doorId)) ? 1 : 0;
        const cur = this.doorAnim.get(animKey) ?? target;
        if (cur !== target) {
          const speed = target > cur ? 2.4 : 1.9;
          const next = target > cur ? Math.min(1, cur + dt * speed) : Math.max(0, cur - dt * speed);
          this.doorAnim.set(animKey, next);
        }
      }
      if (!this.bossActive && this.roomExitCooldown <= 0) {
        this.checkExitTriggers();
      }
    }

    // Camera framing smoothly across single-screen and multi-screen rooms (with film-grade boss intro choreography)
    const introFrac = this.bossIntroActive
      ? clamp(this.bossIntroTimer / Math.max(0.1, this.bossIntroDuration), 0, 1)
      : 0;
    const introStyle = this.boss.def.introStyle;
    const bossFocusWeight =
      introStyle === 'throne_ascent' || introStyle === 'zenith_throne_eclipse'
        ? 0.86 - introFrac * 0.14
        : introStyle === 'feast_devour'
          ? 0.78 + Math.sin(introFrac * Math.PI) * 0.12
          : introStyle === 'shadow_blink'
            ? 0.58 + Math.cos(introFrac * Math.PI * 3) * 0.08
            : 0.72;
    const midX = this.bossIntroActive && !this.boss.dead
      ? this.player.x * (1 - bossFocusWeight) + this.boss.x * bossFocusWeight
      : this.computeDesiredCamX();
    const introVertLift =
      introStyle === 'throne_ascent' || introStyle === 'zenith_throne_eclipse'
        ? -48 * (1 - introFrac * 0.45)
        : introStyle === 'starscourge_gravity' || introStyle === 'meteor_crater'
          ? -38 * (1 - introFrac)
          : introStyle === 'feast_devour'
            ? 14 * (1 - introFrac)
            : -24;
    const midY =
      this.bossActive && !this.boss.dead
        ? this.bossIntroActive
          ? this.boss.y - this.boss.h * 0.6 + introVertLift
          : (this.player.y - 45) * 0.58 + (this.boss.y - this.boss.h * 0.45) * 0.42 - 38
        : this.player.y - 125;
    const baseZoom = this.computeTargetZoom();
    const introZoomPeak =
      introStyle === 'feast_devour' || introStyle === 'zenith_throne_eclipse' || introStyle === 'scarlet_duelist_bloom'
        ? 0.14
        : introStyle === 'starscourge_gravity' || introStyle === 'throne_ascent'
          ? 0.11
          : 0.09;
    const targetZoom = this.bossIntroActive
      ? baseZoom + Math.sin(introFrac * Math.PI) * introZoomPeak
      : baseZoom;
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 4.5);

    const clampedCamX = this.clampCamX(midX, this.camZoom);
    const landscapeCompact = this.isLandscapeCompact();
    const clampedCamY = landscapeCompact
      ? clamp(midY, -242, -146)
      : clamp(midY, -278, -112);

    this.camX += (clampedCamX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (clampedCamY - this.camY) * Math.min(1, dt * 5.2);
  }

  private updateEffects(dt: number): void {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) {
        this.shakeMag = 0;
        this.shakeDirX = 0;
        this.shakeDirY = 0;
      }
    }
    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 2.5);
    }

    const drainRate = 180;
    if (this.player.hpTrail > this.player.hp) {
      this.player.hpTrail = Math.max(this.player.hp, this.player.hpTrail - drainRate * 0.55 * dt);
    } else {
      this.player.hpTrail = this.player.hp;
    }
    if (this.player.staminaTrail > this.player.stamina) {
      this.player.staminaTrail = Math.max(this.player.stamina, this.player.staminaTrail - drainRate * 0.85 * dt);
    } else {
      this.player.staminaTrail = this.player.stamina;
    }
    if (this.boss.hpTrail > this.boss.hp) {
      this.boss.hpTrail = Math.max(this.boss.hp, this.boss.hpTrail - this.boss.maxHp * 0.16 * dt);
    } else {
      this.boss.hpTrail = this.boss.hp;
    }

    // Recover squash & stretch smoothly
    this.player.squashX += (1 - this.player.squashX) * Math.min(1, dt * 14);
    this.player.squashY += (1 - this.player.squashY) * Math.min(1, dt * 14);
    this.boss.squashX += (1 - this.boss.squashX) * Math.min(1, dt * 10);
    this.boss.squashY += (1 - this.boss.squashY) * Math.min(1, dt * 10);

    // Ambient brazier embers rising upward
    if (Math.random() < dt * 16) {
      const bx = this.lastBrazierX[Math.floor(Math.random() * this.lastBrazierX.length)] ?? 0;
      this.particles.push({
        x: bx + (Math.random() - 0.5) * 14,
        y: GROUND_Y - 28,
        vx: (Math.random() - 0.5) * 28,
        vy: -38 - Math.random() * 48,
        life: 0.8 + Math.random() * 0.9,
        maxLife: 1.7,
        size: 1.8 + Math.random() * 2.4,
        color: this.boss.def.brazierColor,
        alpha: 0.82,
      });
    }

    // Phase II ambient boss wisps (skipped on Low)
    const gq = this.getGraphicsQuality();
    if (gq !== 'low' && this.bossActive && this.boss.phase === 2 && !this.boss.dead && Math.random() < dt * (gq === 'high' ? 30 : 20)) {
      this.particles.push({
        x: this.boss.x + (Math.random() - 0.5) * this.boss.w * 1.1,
        y: this.boss.y - Math.random() * this.boss.h * 0.9,
        vx: (Math.random() - 0.5) * 32,
        vy: -45 - Math.random() * 55,
        life: 0.45 + Math.random() * 0.5,
        maxLife: 0.95,
        size: 2.2 + Math.random() * 2.6,
        color: this.boss.def.particleColor,
        alpha: 0.78,
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      else {
        p.vx *= Math.pow(0.42, dt);
        p.vy *= Math.pow(0.56, dt);
      }
    }

    if (gq !== 'low') {
      const isBeeTheme = this.currentRoom.theme === 'crypt';
      const ambCap = gq === 'high' ? (isBeeTheme ? 68 : 54) : isBeeTheme ? 38 : 30;
      const ambRate = gq === 'high' ? (isBeeTheme ? 15 : 11) : isBeeTheme ? 9 : 7;
      if (this.particles.length < ambCap && Math.random() < dt * ambRate) {
        const isSnow = this.currentRoom.theme === 'frost';
        const pollenColors = ['#ffd978', '#ffbf47', '#ffe8a3'];
        this.particles.push({
          x: this.roomLeft + Math.random() * (this.roomRight - this.roomLeft),
          y: isSnow ? this.roomCeilY + 10 : isBeeTheme ? GROUND_Y - 12 - Math.random() * 140 : GROUND_Y - 12,
          vx: (Math.random() - 0.5) * (isBeeTheme ? 28 : 24) + (isSnow ? -18 : 8),
          vy: isSnow ? 24 + Math.random() * 22 : isBeeTheme ? -12 - Math.random() * 20 : -22 - Math.random() * 20,
          life: 3.6 + Math.random() * 2.4,
          maxLife: 6,
          size: isBeeTheme ? 1.8 + Math.random() * 2.6 : 1.5 + Math.random() * 2.2,
          color: isBeeTheme ? pollenColors[Math.floor(Math.random() * pollenColors.length)] : ARENA_THEMES[this.currentRoom.theme].ash,
          alpha: isBeeTheme ? 0.55 : 0.36,
        });
      }
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const r = this.shockRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.shockRings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - prog, 3);
      r.radius = 10 + (r.maxRadius - 10) * eased;
    }

    for (let i = this.dmgNumbers.length - 1; i >= 0; i--) {
      const d = this.dmgNumbers[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.dmgNumbers.splice(i, 1);
        continue;
      }
      d.y += d.vy * dt;
      d.vy *= Math.pow(0.22, dt);
    }
  }

  private tryConsumeJump(): void {
    const p = this.player;
    if (p.jumpBufferTimer <= 0 || p.state === 'dead' || this.ended) return;
    if (p.state === 'hurt' || p.state === 'riposte' || p.state === 'heal') return;

    // Drop through one-way platform if holding Down + Jump
    if (p.grounded && p.y < GROUND_Y - 2 && this.input.moveY > 0.65) {
      p.dropThroughTimer = 0.24;
      p.grounded = false;
      p.y += 4;
      p.vy = 130;
      p.jumpBufferTimer = 0;
      return;
    }

    // Standard / Coyote jump
    if (p.grounded || p.coyoteTimer > 0) {
      p.vy = JUMP_VELOCITY;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squashX = 0.78;
      p.squashY = 1.28;
      if (p.state === 'dash') p.state = 'idle';
      this.spawnDust(p.x, p.y, 7);
      soundEngine.playJump();
      return;
    }

    // Wall-jump off arena walls
    if (p.wallDir !== 0) {
      const kickDir = (-p.wallDir) as 1 | -1;
      p.vx = kickDir * WALL_JUMP_VX;
      p.vy = WALL_JUMP_VY;
      p.facingDir = kickDir;
      p.wallJumpLockTimer = 0.14;
      p.jumpBufferTimer = 0;
      p.airJumpsLeft = this.hasAbility('double_jump') ? 1 : 0;
      p.airDashAvailable = true;
      p.squashX = 0.76;
      p.squashY = 1.3;
      if (p.state === 'dash') p.state = 'idle';
      this.spawnDust(p.x + p.wallDir * (p.w * 0.5), p.y - p.h * 0.5, 8);
      soundEngine.playJump();
      return;
    }

    // Monarch Wings Double Jump
    if (!p.grounded && p.wallDir === 0 && this.hasAbility('double_jump') && p.airJumpsLeft > 0) {
      p.airJumpsLeft -= 1;
      p.vy = JUMP_VELOCITY * 0.94;
      p.jumpBufferTimer = 0;
      p.squashX = 0.82;
      p.squashY = 1.24;
      if (p.state === 'dash') p.state = 'idle';
      this.spawnShockRing(p.x, p.y - 6, 62, '#e0f4ff', 3, 0.24, true);
      this.spawnSparks(p.x, p.y - 8, 12, '#eef9ff', 60, 190, 90);
      soundEngine.playJump();
    }
  }

  private tryConsumeBufferedAction(): void {
    const p = this.player;
    if (!p.bufferedAction || p.state === 'dead' || this.ended) return;

    const action = p.bufferedAction;
    const isDefensiveAction = action === 'roll' || action === 'parry';
    const canLateDefensiveCancel =
      isDefensiveAction &&
      p.attackHitApplied &&
      ((p.state === 'attack' && p.stateTimer >= p.stateDuration * 0.78) ||
        (p.state === 'heavy' && p.stateTimer >= p.stateDuration * 0.82));
    const canParryFinishCancel = p.state === 'parry' && p.stateTimer >= p.stateDuration * 0.72;

    const canAct = p.state === 'idle' || canLateDefensiveCancel || canParryFinishCancel;
    if (!canAct) return;

    if ((action === 'attack' || action === 'heavy') && p.attackLockoutTimer > 0) {
      return;
    }

    if (action === 'roll') {
      // Completely decoupled from Crawl/Slide: Dash stands up cleanly if ceiling permits
      if (p.crouching || p.crawlBlend > 0.05) {
        if (this.isCeilingBlockingStand()) {
          p.bufferedAction = null;
          return;
        }
        p.crouching = false;
        p.crawlPhase = 'none';
        p.crawlPhaseTimer = 0;
        p.crawlBlend = 0;
        p.h = PLAYER_STAND_H;
      }
      const isAirborne = !p.grounded && p.coyoteTimer <= 0;
      if (isAirborne && (!this.hasAbility('air_dash') || !p.airDashAvailable)) {
        p.bufferedAction = null;
        return;
      }
      const dashCost = this.hasSkill('shadow_step') ? 9 : 16;
      if (p.dashCooldown > 0 || p.stamina < dashCost) return;
      this.startDash();
      p.bufferedAction = null;
    } else if (action === 'slide') {
      if (!p.grounded || p.slideCooldown > 0) return;
      this.startSlide();
      p.bufferedAction = null;
    } else if (action === 'parry') {
      if (p.stamina < 10) return;
      this.startParry();
      p.bufferedAction = null;
    } else if (action === 'heal') {
      if (p.flasks <= 0 || p.hp >= p.maxHp) {
        p.bufferedAction = null;
        return;
      }
      this.startHeal();
      p.bufferedAction = null;
    } else if (action === 'attack') {
      if (this.canRiposte()) {
        this.startRiposte();
        p.bufferedAction = null;
        return;
      }
      if (p.stamina < 10) return;
      this.startLightAttack();
      p.bufferedAction = null;
    } else if (action === 'heavy') {
      if (this.canRiposte()) {
        this.startRiposte();
        p.bufferedAction = null;
        return;
      }
      if (p.stamina < 24) return;
      this.startHeavyAttack();
      p.bufferedAction = null;
    }
  }

  private canRiposte(): boolean {
    if (!this.bossActive || this.boss.dead || this.boss.staggerTimer <= 0) return false;
    const dx = Math.abs(this.player.x - this.boss.x);
    const dy = Math.abs((this.player.y - 26) - (this.boss.y - this.boss.h * 0.42));
    return dx <= this.boss.w * 0.5 + 88 && dy <= this.boss.h * 0.75 + 48;
  }

  private spendStamina(amount: number): void {
    this.player.stamina = Math.max(0, this.player.stamina - amount);
    if (this.player.stamina <= 4) {
      this.player.staminaExhaustTimer = 0.74;
      this.player.staminaRegenDelay = 1.04;
    } else {
      this.player.staminaRegenDelay = 0.46;
    }
  }

  private isHeadbuttOnly(): boolean {
    return isHeadbuttOnlySkin(this.save.equippedSkin);
  }

  private isKickGas(): boolean {
    return isKickGasSkin(this.save.equippedSkin);
  }

  private isBoxing(): boolean {
    return isBoxingSkin(this.save.equippedSkin);
  }

  private startLightAttack(): void {
    const p = this.player;
    const isAnwar = this.isHeadbuttOnly();
    const isAdem = this.isKickGas();
    const isBoxer = this.isBoxing();
    const counterJab = isBoxer && this.knuckleCounterTimer > 0;
    this.boxingCounterStrike = counterJab;
    if (counterJab) {
      this.knuckleCounterTimer = 0;
    }

    const swordTraits = getSwordTraits(this.save.equippedSwordSkin, this.save.starterSwordStage ?? 1);
    const usesSword = !isBoxer && !isAdem && !isAnwar;
    this.spendStamina(
      counterJab
        ? 6
        : isBoxer
          ? 9
          : isAdem
            ? 10
            : isAnwar
              ? 11
              : swordTraits.staminaCost
    );
    p.comboStep = p.comboResetTimer > 0 ? (Math.round(p.comboStep) % 3) + 1 : 1;
    p.comboResetTimer = usesSword ? 0.92 : 0.84;
    p.state = 'attack';
    p.stateTimer = 0;
    const baseSwordDur = this.hasSkill('quick_slash')
      ? 0.28
      : p.comboStep === 3
        ? 0.4
        : 0.34;
    p.stateDuration = counterJab
      ? 0.16
      : isBoxer
        ? (this.hasSkill('quick_slash') ? 0.18 : p.comboStep === 3 ? 0.25 : 0.21)
        : isAdem
          ? (this.hasSkill('quick_slash') ? 0.19 : 0.23)
          : isAnwar
            ? (this.hasSkill('quick_slash') ? 0.2 : 0.24)
            : Number((baseSwordDur * swordTraits.swingTimeMult).toFixed(3));
    p.attackHitApplied = false;
    p.pogoApplied = false;

    if (Math.abs(this.input.moveX) > 0.2) {
      p.facingDir = this.input.moveX > 0 ? 1 : -1;
    }
    if (p.slashDir === 'down' && p.grounded) {
      p.slashDir = 'forward';
    }
    if (isBoxer) {
      // Crisp boxing footwork: jab step-in -> hook drive -> rising uppercut (or ultra-fast counter-jab)
      const isUppercut = p.slashDir === 'up' || (p.slashDir === 'forward' && p.comboStep === 3 && !counterJab);
      const lungeSpeed = counterJab ? 340 : p.slashDir === 'up' ? 95 : p.comboStep === 3 ? 255 : 225;
      p.vx = p.facingDir * lungeSpeed;
      if (isUppercut && p.vy > -185) {
        p.vy = p.grounded ? -185 : -220;
        p.grounded = false;
      }
      p.squashX = isUppercut ? 0.84 : 1.26;
      p.squashY = isUppercut ? 1.24 : 0.8;
      this.spawnDust(p.x - p.facingDir * 8, p.y - 4, 4, counterJab ? '#fde68a' : '#f59e0b');
      soundEngine.playPunch(isUppercut ? 'uppercut' : p.comboStep === 2 ? 'hook' : 'jab');
    } else if (isAdem) {
      // Athletic footwork: crisp step-in kicks, rising high-kick, airborne bicycle/drop kick
      const lungeSpeed = !p.grounded ? 255 : p.slashDir === 'up' ? 95 : p.comboStep === 3 ? 285 : 220;
      p.vx = p.facingDir * lungeSpeed;
      if (p.slashDir === 'up' && !p.grounded && p.vy > -180) {
        p.vy = -215;
      }
      p.squashX = p.slashDir === 'forward' ? 1.24 : 0.86;
      p.squashY = p.slashDir === 'forward' ? 0.82 : 1.2;
      this.spawnDust(p.x - p.facingDir * 8, p.y - 4, 3, '#a3e635');
      soundEngine.playKick(p.comboStep === 3 || !p.grounded);
    } else if (isAnwar) {
      const snapSpeed = p.slashDir === 'up' ? 85 : 315;
      p.vx = p.facingDir * snapSpeed;
      if (p.slashDir === 'up' && !p.grounded && p.vy > -180) {
        p.vy = -210;
      }
      p.squashX = p.slashDir === 'forward' ? 1.3 : 0.8;
      p.squashY = p.slashDir === 'forward' ? 0.76 : 1.26;
      this.headGlint = Math.max(this.headGlint, 0.75);
      this.spawnDust(p.x - p.facingDir * 8, p.y - 6, 4, '#c7b8a3');
      soundEngine.playHeadbutt('quick');
    } else {
      // Heavier Souls-like sword anticipation pullback on start, committed step-in on strike frame
      const sword = getSwordSkin(this.save.equippedSwordSkin);
      p.vx = p.slashDir === 'up' ? p.facingDir * 32 : -p.facingDir * 42;
      p.squashX = p.slashDir === 'forward' ? 0.86 : 0.9;
      p.squashY = p.slashDir === 'forward' ? 1.16 : 1.1;
      if (p.grounded) {
        this.spawnDust(p.x - p.facingDir * 8, p.y - 2, 3, sword.sparkColor);
      }
      soundEngine.playSwing(p.comboStep === 3);
    }
  }

  private startHeavyAttack(): void {
    const p = this.player;
    const isAnwar = this.isHeadbuttOnly();
    const isAdem = this.isKickGas();
    const isBoxer = this.isBoxing();
    if (isAdem) {
      // Toxic Gas Cloud / Stench Burst on balanced cooldown (falls back to spinning power-kick if cooling down)
      if (this.gasCooldown <= 0) {
        this.spendStamina(22);
        p.comboStep = 0;
        p.state = 'heavy';
        p.stateTimer = 0;
        p.stateDuration = 0.44;
        p.attackHitApplied = false;
        p.slashDir = 'forward';
        if (Math.abs(this.input.moveX) > 0.2) {
          p.facingDir = this.input.moveX > 0 ? 1 : -1;
        }
        p.vx = -p.facingDir * 70;
        p.squashX = 1.26;
        p.squashY = 0.78;
        this.gasCooldown = this.gasCooldownMax;
        this.spawnGasCloud(p.x + p.facingDir * 52, p.y - 34, 122, 3.8);
        this.pushNote('note_gas_burst', 'emerald');
        soundEngine.playGasBurst();
      } else {
        // Quick spinning roundhouse kick while gas is on cooldown
        this.spendStamina(14);
        p.comboStep = 3;
        p.comboResetTimer = 0.5;
        p.state = 'attack';
        p.stateTimer = 0;
        p.stateDuration = 0.26;
        p.attackHitApplied = false;
        p.slashDir = 'forward';
        if (Math.abs(this.input.moveX) > 0.2) {
          p.facingDir = this.input.moveX > 0 ? 1 : -1;
        }
        p.vx = p.facingDir * 305;
        soundEngine.playKick(true);
      }
      return;
    }

    const heavySwordTraits = getSwordTraits(this.save.equippedSwordSkin, this.save.starterSwordStage ?? 1);
    const heavyUsesSword = !isBoxer && !isAnwar;
    this.spendStamina(isBoxer ? 22 : isAnwar ? 24 : heavySwordTraits.heavyStaminaCost);
    p.comboStep = 0;
    p.state = 'heavy';
    p.stateTimer = 0;
    p.stateDuration = isBoxer
      ? 0.48
      : isAnwar
        ? 0.62
        : Number((0.58 * heavySwordTraits.swingTimeMult).toFixed(3));
    p.attackHitApplied = false;
    p.slashDir = 'forward';
    if (Math.abs(this.input.moveX) > 0.2) {
      p.facingDir = this.input.moveX > 0 ? 1 : -1;
    }
    if (isBoxer) {
      // Mohamed El Muadal: Power Haymaker pullback telegraph -> explosive armor-crushing straight punch
      this.boxingWindupSounded = false;
      p.vx = -p.facingDir * 95;
      p.squashX = 0.84;
      p.squashY = 1.18;
      this.spawnSparks(p.x - p.facingDir * 10, p.y - p.h * 0.58, 12, '#ffae42', 45, 130, -25);
      soundEngine.playPunch('windup');
    } else if (isAnwar) {
      this.headbuttRamHitIds.clear();
      this.headbuttWindupSounded = false;
      p.vx = -p.facingDir * 85;
      p.squashX = 0.82;
      p.squashY = 1.22;
      this.headGlint = 1;
      this.spawnSparks(p.x + p.facingDir * 14, p.y - p.h * 0.78, 12, '#ffbf5e', 40, 140, -30);
      soundEngine.playHeadbutt('windup');
    } else if (heavyUsesSword) {
      // Clear heavy anticipation coil before the committed arc cleave
      const sword = getSwordSkin(this.save.equippedSwordSkin);
      p.vx = -p.facingDir * 105;
      p.squashX = 0.82;
      p.squashY = 1.2;
      this.spawnSparks(p.x - p.facingDir * 12, p.y - p.h * 0.62, 10, sword.sparkColor, 35, 115, -28);
      if (p.grounded) this.spawnDust(p.x - p.facingDir * 10, p.y - 2, 5, '#c7b8a3');
      soundEngine.playSwing(true);
    }
  }

  private startSkullDive(): void {
    const p = this.player;
    this.spendStamina(16);
    if (Math.abs(this.input.moveX) > 0.18) {
      p.facingDir = this.input.moveX > 0 ? 1 : -1;
    }
    this.headbuttIsDive = true;
    this.headbuttRamHitIds.clear();
    p.state = 'slam';
    p.stateTimer = 0;
    p.stateDuration = 1.25;
    p.pogoApplied = false;
    p.vx = p.facingDir * 245;
    p.vy = 940;
    p.iframeTimer = Math.max(p.iframeTimer, 0.28);
    p.crouching = false;
    p.crawlPhase = 'none';
    p.crawlPhaseTimer = 0;
    p.crawlBlend = 0;
    p.h = PLAYER_STAND_H;
    p.squashX = 0.78;
    p.squashY = 1.34;
    this.headGlint = 1;
    this.spawnSparks(p.x, p.y - p.h * 0.75, 18, '#ffae42', 70, 220, -60);
    soundEngine.playHeadbutt('windup');
  }

  private startRiposte(): void {
    const p = this.player;
    const isAnwar = this.isHeadbuttOnly();
    p.state = 'riposte';
    p.stateTimer = 0;
    p.stateDuration = 0.56;
    p.attackHitApplied = false;
    p.iframeTimer = 0.72;
    const dir = (this.boss.x >= p.x ? 1 : -1) as 1 | -1;
    p.facingDir = dir;
    p.x = clamp(this.boss.x - dir * (this.boss.w * 0.5 + 30), this.roomLeft + 28, this.roomRight - 28);
    p.y = this.boss.y;
    p.vx = 0;
    p.vy = 0;
    if (isAnwar) {
      this.headGlint = 1;
      soundEngine.playHeadbutt('windup');
    } else if (this.isKickGas()) {
      soundEngine.playKick(true);
    } else if (this.isBoxing()) {
      soundEngine.playPunch('windup');
    } else {
      soundEngine.playSwing(true);
    }
    this.pushNote('note_riposte', 'amber');
    this.ripostesLanded += 1;
    this.callbacks.onRiposteSuccess?.();
  }

  private startDash(): void {
    const p = this.player;
    const dashCost = this.hasSkill('shadow_step') ? 9 : 18;
    this.spendStamina(dashCost);
    p.crouching = false;
    p.crawlPhase = 'none';
    p.crawlPhaseTimer = 0;
    p.crawlBlend = 0;
    p.h = PLAYER_STAND_H;
    if (!p.grounded && p.coyoteTimer <= 0) {
      p.airDashAvailable = false;
    }
    if (Math.abs(this.input.moveX) > 0.15) {
      p.dashDir = this.input.moveX > 0 ? 1 : -1;
    } else if (p.wallDir !== 0 && !p.grounded) {
      p.dashDir = (-p.wallDir) as 1 | -1;
    } else {
      p.dashDir = p.facingDir;
    }
    p.facingDir = p.dashDir;
    p.state = 'dash';
    p.stateTimer = 0;
    p.stateDuration = DASH_DURATION;
    p.vx = p.dashDir * DASH_SPEED;
    p.vy = 0;
    const bonus = (this.relic === 'choirs_step' ? 0.08 : 0) + (this.hasSkill('shadow_step') ? 0.09 : 0);
    const perkBonus = this.save.activePerks.includes('penitent_stride') ? -0.07 : 0;
    const airDashMult = this.hasAbility('air_dash') ? 0.8 : 1;
    const hasteMult = this.activeBuff?.kind === 'haste' ? 0.78 : 1;
    p.dashCooldown = Math.max(0.16, (DASH_COOLDOWN + perkBonus) * airDashMult * hasteMult);
    p.iframeTimer = DASH_DURATION + 0.07 + bonus;
    p.perfectDodgeTriggered = false;
    p.squashX = 1.42;
    p.squashY = 0.7;
    this.spawnDust(p.x, p.y - 12, 7, this.hasSkill('shadow_step') ? '#b894e8' : this.relic === 'choirs_step' ? '#8ab4c9' : '#c5bdb0');
    soundEngine.playDash();
  }

  private startGroundSlam(): void {
    const p = this.player;
    this.spendStamina(18);
    p.state = 'slam';
    p.stateTimer = 0;
    p.stateDuration = 1.1;
    p.vx = 0;
    p.vy = 980;
    p.iframeTimer = Math.max(p.iframeTimer, 0.36);
    p.crouching = false;
    p.crawlPhase = 'none';
    p.crawlPhaseTimer = 0;
    p.crawlBlend = 0;
    p.h = PLAYER_STAND_H;
    p.squashX = 0.76;
    p.squashY = 1.32;
    this.spawnSparks(p.x, p.y - p.h * 0.5, 14, '#f5b971', 60, 180, -40);
    soundEngine.playSwing(true);
  }

  private tryCastSpell(spellId: AshSpellId): void {
    const p = this.player;
    if (!this.save.unlockedSpells.includes(spellId)) return;
    if ((p.spellCooldowns[spellId] ?? 0) > 0) return;
    const def = ASH_SPELLS.find((s) => s.id === spellId);
    if (!def) return;
    const costMult = this.hasSkill('focus_mastery') ? 0.8 : 1;
    const cost = Math.round(def.focusCost * costMult);
    if (p.focus < cost) {
      soundEngine.playBlock();
      return;
    }
    p.focus = Math.max(0, p.focus - cost);
    p.spellCooldowns[spellId] = def.cooldownSec * costMult;
    const spellMult = this.getSpellPowerMult();
    const atkPow = getPlayerAttackPower(this.save.stats) * getLevelBonusDamageMult(this.save.level);

    if (spellId === 'vengeful_wave') {
      const widen = this.hasCharm('shaman_stone') ? 1.28 : 1;
      this.playerProjectiles.push({
        x: p.x + p.facingDir * 24,
        y: p.y - p.h * 0.52,
        vx: p.facingDir * 760,
        vy: 0,
        w: 62 * widen,
        h: 34 * widen,
        damage: 138 * atkPow * spellMult,
        color: def.color,
        life: 1.25,
        maxLife: 1.25,
        hitIds: new Set<string>(),
      });
      this.spawnSparks(p.x + p.facingDir * 24, p.y - p.h * 0.52, 18, def.color, 90, 260, 40);
      this.addShake(5.5, 0.14, p.facingDir, 0);
      soundEngine.playSpellCast('wave');
      this.pushNote('note_spell_cast', 'amber');
    } else if (spellId === 'ember_burst') {
      const rad = this.hasCharm('shaman_stone') ? 215 : 172;
      p.iframeTimer = Math.max(p.iframeTimer, 0.36);
      const dmg = 185 * atkPow * spellMult;
      this.spawnShockRing(p.x, p.y - p.h * 0.5, rad, def.color, 6.5, 0.34);
      this.spawnSparks(p.x, p.y - p.h * 0.5, 34, def.color, 130, 380, 90);
      this.addShake(11, 0.28);
      this.flashScreen(def.color, 0.18);
      this.checkPlayerRectHitBoss(p.x - rad, p.y - p.h - rad * 0.6, rad * 2, rad * 1.4, dmg, 44, true, false);
      soundEngine.playSpellCast('burst');
      this.pushNote('note_spell_cast', 'amber');
    } else {
      const healPct = this.hasCharm('quick_focus') ? 0.42 : 0.32;
      const healAmt = Math.max(12, Math.round(p.maxHp * healPct));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      p.hitFlash = 0;
      this.spawnShockRing(p.x, p.y - p.h * 0.5, 96, def.color, 4.5, 0.34);
      this.spawnSparks(p.x, p.y - p.h * 0.5, 24, def.color, 60, 220, -60);
      this.spawnDmgNumber(p.x, p.y - p.h - 14, `+${healAmt}`, '#7ce2ff', 1.2);
      soundEngine.playSpellCast('mend');
      this.pushNote('note_spell_cast', 'silver');
    }
  }

  private updatePlayerProjectiles(dt: number): void {
    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const pr = this.playerProjectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life <= 0 || pr.x < this.roomLeft - 60 || pr.x > this.roomRight + 60) {
        this.playerProjectiles.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 36) {
        this.particles.push({
          x: pr.x,
          y: pr.y + (Math.random() - 0.5) * pr.h * 0.6,
          vx: -pr.vx * 0.08,
          vy: (Math.random() - 0.5) * 30,
          life: 0.2,
          maxLife: 0.2,
          size: 2.5,
          color: pr.color,
          alpha: 0.8,
        });
      }

      const rx = pr.x - pr.w * 0.5;
      const ry = pr.y - pr.h * 0.5;

      // Hit enemies once per projectile
      for (const e of this.enemies) {
        if (e.dead || pr.hitIds.has(e.id)) continue;
        if (rectsOverlap(rx, ry, pr.w, pr.h, e.x - e.w * 0.5, e.y - e.h, e.w, e.h)) {
          pr.hitIds.add(e.id);
          const dmg = this.adminOneHitKill ? Math.max(e.hp, 99999) : Math.round(pr.damage);
          e.hp = Math.max(0, e.hp - dmg);
          e.hitFlash = 1;
          this.spawnSparks(e.x, e.y - e.h * 0.5, 14, pr.color, 80, 240, 120);
          this.spawnDmgNumber(e.x, e.y - e.h - 10, `${dmg}`, pr.color, 1.1);
          if (e.hp <= 0) {
            e.dead = true;
            e.deathTimer = 0;
            this.callbacks.onEnemySlain?.();
            const ng = getNgPlusModifiers(this.save.ngPlusCycle);
            const harvester = this.hasCharm('grim_harvester') ? 1.35 : 1;
            const reward = Math.round(e.emberReward * harvester);
            this.callbacks.onCollectResource?.('ash_cache', reward);
            this.grantXp(Math.round((e.elite ? 85 : 38) * (1 + (e.tier - 1) * 0.28) * harvester * ng.rewardMult));
          }
        }
      }

      // Hit boss once per projectile
      if (this.bossActive && !this.boss.dead && !pr.hitIds.has('__boss__')) {
        const b = this.boss;
        if (rectsOverlap(rx, ry, pr.w, pr.h, b.x - b.w * 0.5, b.y - b.h, b.w, b.h)) {
          pr.hitIds.add('__boss__');
          this.damageBoss(pr.damage, 26, true);
        }
      }

      // Hit world destructibles
      if (this.worldMode && !pr.hitIds.has('__walls__')) {
        if (this.hitWorldObjectsInRect(rx, ry, pr.w, pr.h, true)) {
          pr.hitIds.add('__walls__');
        }
      }
    }
  }

  private startSlide(): void {
    const p = this.player;
    this.spendStamina(8);
    if (Math.abs(this.input.moveX) > 0.12) {
      p.slideDir = this.input.moveX > 0 ? 1 : -1;
    } else {
      p.slideDir = p.facingDir;
    }
    p.facingDir = p.slideDir;
    p.crouching = true;
    p.crawlPhase = 'crawling';
    p.crawlPhaseTimer = 0;
    p.crawlBlend = 1;
    p.h = PLAYER_CROUCH_H;
    p.state = 'slide';
    p.stateTimer = 0;
    p.stateDuration = SLIDE_DURATION;
    p.slideCooldown = SLIDE_COOLDOWN;
    p.vx = p.slideDir * SLIDE_SPEED;
    p.iframeTimer = Math.max(p.iframeTimer, 0.18);
    p.squashX = 1.28;
    p.squashY = 0.8;
    this.spawnDust(p.x - p.slideDir * 8, p.y - 2, 9, '#cfc6b8');
    soundEngine.playDash();
  }

  private isCeilingBlockingStand(): boolean {
    const p = this.player;
    const halfW = p.w * 0.5 - 2;
    const standTop = p.y - PLAYER_STAND_H;
    for (const arch of this.crawlArches) {
      if (p.x + halfW > arch.x && p.x - halfW < arch.x + arch.w) {
        if (standTop < arch.bottomY && p.y > arch.topY) {
          return true;
        }
      }
    }
    return false;
  }

  private startParry(): void {
    const p = this.player;
    const isAnwar = this.isHeadbuttOnly();
    this.spendStamina(12);
    p.state = 'parry';
    p.stateTimer = 0;
    p.stateDuration = 0.36;
    const skinParry = getSkinBonusMultipliers(this.save.equippedSkin, this.save.starterStage ?? 1).parryBonusSec;
    const windowBonus =
      (this.relic === 'wardens_iron' ? 0.09 : 0) + (isAnwar ? 0.05 : 0) + skinParry;
    const diff = getDifficultyConfig(this.save.difficulty);
    p.parryActiveTimer = (0.25 + windowBonus) * Math.min(1.3, diff.telegraphMult);
    if (this.bossActive && !this.boss.dead) {
      p.facingDir = (this.boss.x >= p.x ? 1 : -1) as 1 | -1;
    }
    p.vx *= 0.2;
    if (isAnwar) {
      this.headGlint = 1;
      soundEngine.playHeadbutt('windup');
    } else if (this.isBoxing()) {
      soundEngine.playPunch('jab');
    } else {
      soundEngine.playSwing(false);
    }
  }

  private startHeal(): void {
    const p = this.player;
    p.state = 'heal';
    p.stateTimer = 0;
    p.stateDuration = this.hasCharm('quick_focus') ? 0.42 : 0.64;
    p.healApplied = false;
    p.vx = 0;
    soundEngine.playUiTick();
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (p.hp <= 0 && this.deathLifecycle === 'alive') {
      this.enterDyingState();
    }

    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 5);
    if (this.headGlint > 0) this.headGlint = Math.max(0, this.headGlint - dt * 2.4);
    if (this.gasCooldown > 0) this.gasCooldown = Math.max(0, this.gasCooldown - dt);
    if (this.knuckleCounterTimer > 0) this.knuckleCounterTimer = Math.max(0, this.knuckleCounterTimer - dt);
    if (this.isKickGas() && this.deathLifecycle === 'alive' && Math.random() < dt * (Math.abs(p.vx) > 35 ? 24 : 11)) {
      // Ambient swirling chartreuse miasma trail around Adem Tichach
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 28 - p.facingDir * 4,
        y: p.y - 8 - Math.random() * 44,
        vx: -p.vx * 0.12 + (Math.random() - 0.5) * 26,
        vy: -16 - Math.random() * 34,
        life: 0.42 + Math.random() * 0.3,
        maxLife: 0.72,
        size: 3.5 + Math.random() * 4.5,
        color: Math.random() < 0.6 ? '#a3e635' : '#d9f99d',
        alpha: 0.42,
      });
    } else if (this.isBoxing() && this.deathLifecycle === 'alive' && Math.random() < dt * (Math.abs(p.vx) > 35 || this.knuckleCounterTimer > 0 ? 22 : 10)) {
      // Fiery ember & knuckle-heat trail around Mohamed El Muadal
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 26 - p.facingDir * 3,
        y: p.y - 10 - Math.random() * 42,
        vx: -p.vx * 0.14 + (Math.random() - 0.5) * 28,
        vy: -24 - Math.random() * 42,
        life: 0.34 + Math.random() * 0.28,
        maxLife: 0.62,
        size: 2.2 + Math.random() * 2.8,
        color: this.knuckleCounterTimer > 0 || Math.random() < 0.45 ? '#fbbf24' : '#f97316',
        alpha: 0.62,
      });
    }
    if (p.iframeTimer > 0) p.iframeTimer = Math.max(0, p.iframeTimer - dt);
    if (p.parryActiveTimer > 0) p.parryActiveTimer = Math.max(0, p.parryActiveTimer - dt);
    if (p.attackLockoutTimer > 0) p.attackLockoutTimer = Math.max(0, p.attackLockoutTimer - dt);
    if (p.staminaExhaustTimer > 0) p.staminaExhaustTimer = Math.max(0, p.staminaExhaustTimer - dt);
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
    if (p.wallJumpLockTimer > 0) p.wallJumpLockTimer = Math.max(0, p.wallJumpLockTimer - dt);
    if (p.comboResetTimer > 0) p.comboResetTimer = Math.max(0, p.comboResetTimer - dt);
    if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    for (const sid of ['vengeful_wave', 'ember_burst', 'mending_focus'] as AshSpellId[]) {
      if (p.spellCooldowns[sid] > 0) {
        p.spellCooldowns[sid] = Math.max(0, p.spellCooldowns[sid] - dt);
      }
    }
    if (p.bufferTimer > 0) {
      p.bufferTimer -= dt;
      if (p.bufferTimer <= 0) p.bufferedAction = null;
    }

    if (p.state === 'dead' || this.deathLifecycle === 'dying' || this.deathLifecycle === 'dead') {
      p.state = 'dead';
      p.crouching = false;
      p.crawlPhase = 'none';
      p.crawlPhaseTimer = 0;
      p.crawlBlend = 0;
      p.guarding = false;
      p.bufferedAction = null;
      p.h = PLAYER_STAND_H;
      p.vx *= Math.pow(0.03, dt);
      p.vy += GRAVITY * dt;
      this.integratePlayerWorld(dt);
      this.updateCloak(dt);

      // Throttled rising ember & ash dissolve particles during collapse
      if (this.deathLifecycle === 'dying' && this.deathAnimTimer < 1.9) {
        const maxDissolveCap = Math.min(64, this.getMaxParticles());
        this.deathDissolveEmitAccum += dt * 14;
        while (this.deathDissolveEmitAccum >= 1) {
          this.deathDissolveEmitAccum -= 1;
          if (this.particles.length >= maxDissolveCap) break;
          const isEmber = Math.random() < 0.42;
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 34,
            y: p.y - 4 - Math.random() * 16,
            vx: (Math.random() - 0.5) * 36,
            vy: -32 - Math.random() * 68,
            life: 0.55 + Math.random() * 0.65,
            maxLife: 1.2,
            size: isEmber ? 2 + Math.random() * 2.2 : 2.6 + Math.random() * 3.2,
            color: isEmber ? '#e65a37' : '#8a8279',
            alpha: isEmber ? 0.92 : 0.62,
          });
        }
      }
      return;
    }

    // Dedicated 3-phase Knee-Drop Crawl choreography: Entry -> Steady Crawl -> Knee-to-Stand Exit
    const wantsCrawl =
      p.grounded &&
      p.state === 'idle' &&
      !this.input.sprintHeld &&
      (Boolean(this.input.crawlHeld) || (this.input.moveY > 0.62 && p.y >= GROUND_Y - 2));
    const blockedAbove = this.isCeilingBlockingStand();
    if (p.state === 'slide') {
      p.crawlPhase = 'crawling';
      p.crawlPhaseTimer = 0;
      p.crawlBlend = 1;
      p.crouching = true;
    } else if (wantsCrawl || (p.crouching && blockedAbove)) {
      if (p.crawlPhase === 'none' || p.crawlPhase === 'exiting') {
        p.crawlPhase = 'entering';
        p.crawlPhaseTimer = 0;
        this.spawnDust(p.x, p.y - 2, 5, '#bfb3a3');
        soundEngine.playLand();
      }
      if (p.crawlPhase === 'entering') {
        p.crawlPhaseTimer += dt;
        p.crawlBlend = Math.min(1, p.crawlBlend + dt / 0.16);
        if (p.crawlBlend >= 0.999) {
          p.crawlBlend = 1;
          p.crawlPhase = 'crawling';
          p.crawlPhaseTimer = 0;
        }
      } else {
        p.crawlBlend = 1;
      }
      p.crouching = true;
    } else if (p.crawlBlend > 0.001) {
      if (p.crawlPhase !== 'exiting') {
        p.crawlPhase = 'exiting';
        p.crawlPhaseTimer = 0;
      }
      p.crawlPhaseTimer += dt;
      p.crawlBlend = Math.max(0, p.crawlBlend - dt / 0.16);
      if (p.crawlBlend <= 0.001) {
        p.crawlBlend = 0;
        p.crawlPhase = 'none';
        p.crawlPhaseTimer = 0;
        p.crouching = false;
      } else {
        p.crouching = true;
      }
    } else {
      p.crawlPhase = 'none';
      p.crawlPhaseTimer = 0;
      p.crawlBlend = 0;
      p.crouching = false;
    }
    p.h = Math.round(PLAYER_STAND_H - (PLAYER_STAND_H - PLAYER_CROUCH_H) * p.crawlBlend);

    p.guarding = this.input.guardHeld && p.state === 'idle' && !p.crouching && p.stamina > 8;

    const wantsSprint =
      Boolean(this.input.sprintHeld) &&
      !p.crouching &&
      !p.guarding &&
      p.grounded &&
      Math.abs(this.input.moveX) > 0.08 &&
      p.stamina > 4 &&
      p.staminaExhaustTimer <= 0;
    p.isSprinting = wantsSprint;

    if (p.isSprinting) {
      p.stamina = Math.max(0, p.stamina - 12 * dt);
      p.staminaRegenDelay = Math.max(p.staminaRegenDelay, 0.35);
      if (p.stamina <= 2) {
        p.staminaExhaustTimer = 0.64;
        p.staminaRegenDelay = 0.92;
      }
      p.swordSheathT = Math.min(1, p.swordSheathT + dt * 5.2);
    } else if (p.state === 'attack' || p.state === 'heavy' || p.state === 'riposte' || p.guarding || p.parryActiveTimer > 0) {
      p.swordSheathT = Math.max(0, p.swordSheathT - dt * 16);
    } else {
      p.swordSheathT = Math.max(0, p.swordSheathT - dt * 4.2);
    }

    if (p.staminaRegenDelay > 0) {
      p.staminaRegenDelay -= dt;
    } else if (p.state === 'idle' || p.state === 'heal') {
      const exhaustRegenMult = p.staminaExhaustTimer > 0 ? 0.55 : 1;
      const rate = getPlayerStaminaRegen(this.save.stats) * (p.guarding ? 0.35 : 1) * exhaustRegenMult;
      p.stamina = Math.min(p.maxStamina, p.stamina + rate * dt);
    }

    p.stateTimer += dt;
    const prevGrounded = p.grounded;
    if (p.grounded) {
      p.coyoteTimer = COYOTE_TIME;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer -= dt;
    }

    this.tryConsumeJump();

    if (p.state === 'idle') {
      const skinSpeed = getSkinBonusMultipliers(this.save.equippedSkin, this.save.starterStage ?? 1).speedMult;
      const exhaustSpeedMult = p.staminaExhaustTimer > 0 ? 0.84 : 1;
      const crawlTransitionDrag =
        p.crawlPhase === 'entering' || p.crawlPhase === 'exiting' ? 0.72 : 1;
      const baseTarget = p.crouching
        ? CRAWL_SPEED * crawlTransitionDrag
        : p.guarding
          ? RUN_SPEED * 0.45
          : p.isSprinting
            ? SPRINT_SPEED
            : RUN_SPEED;
      const targetSpeed = baseTarget * skinSpeed * exhaustSpeedMult;
      if (p.wallJumpLockTimer <= 0) {
        if (Math.abs(this.input.moveX) > 0.08) {
          const desiredVx = clamp(this.input.moveX, -1, 1) * targetSpeed;
          const accel = p.grounded ? (p.isSprinting ? 28 : 24) : 15;
          p.vx += (desiredVx - p.vx) * Math.min(1, dt * accel);
          p.facingDir = this.input.moveX > 0 ? 1 : -1;
        } else {
          const friction = p.grounded ? 22 : 6.5;
          p.vx *= Math.pow(0.01, dt * (friction / 10));
          if (Math.abs(p.vx) < 8) p.vx = 0;
        }
      }
      if (p.grounded && Math.abs(p.vx) > 20) {
        if (p.crouching) {
          p.crawlCycle += dt * (Math.abs(p.vx) / 14);
          if (Math.random() < dt * 16) this.spawnDust(p.x - p.facingDir * 10, p.y - 2, 1, '#a89c8d');
          if (Math.random() < dt * 9) this.spawnDust(p.x + p.facingDir * 9, p.y - 2, 1, '#8c8073');
        } else {
          p.runCycle += dt * (Math.abs(p.vx) / (p.isSprinting ? 28 : 24));
          if (p.isSprinting && Math.abs(p.vx) > 160) {
            if (Math.random() < dt * 20) this.spawnDust(p.x - p.facingDir * 12, p.y - 2, 1, '#a89c8d');
            if (Math.random() < dt * 12) {
              this.particles.push({
                x: p.x - p.facingDir * 8,
                y: p.y - 3 + Math.random() * 3,
                vx: -p.facingDir * (20 + Math.random() * 40),
                vy: -15 - Math.random() * 25,
                life: 0.16 + Math.random() * 0.12,
                maxLife: 0.28,
                size: 1.3 + Math.random() * 1.5,
                color: '#f59e0b',
                alpha: 0.8,
              });
            }
          }
        }
      } else {
        p.runCycle = 0;
      }
      this.tryConsumeBufferedAction();
    } else if (p.state === 'slide') {
      const t = clamp(p.stateTimer / Math.max(0.01, p.stateDuration), 0, 1);
      p.vx = p.slideDir * SLIDE_SPEED * (1 - t * 0.42);
      if (Math.random() < dt * 44) {
        this.spawnDust(p.x - p.slideDir * 10, p.y - 2, 2, '#d1c7b8');
      }
      if (Math.random() < dt * 32) {
        this.particles.push({
          x: p.x - p.slideDir * 6 + (Math.random() - 0.5) * 8,
          y: p.y - 2,
          vx: -p.slideDir * (40 + Math.random() * 70) + (Math.random() - 0.5) * 30,
          vy: -15 - Math.random() * 45,
          life: 0.14 + Math.random() * 0.16,
          maxLife: 0.3,
          size: 1.4 + Math.random() * 1.8,
          color: Math.random() > 0.4 ? '#f59e0b' : '#fbbf24',
          alpha: 0.85,
        });
      }
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
        if (!this.isCeilingBlockingStand() && !this.input.crawlHeld) {
          p.crouching = false;
          p.h = PLAYER_STAND_H;
        }
        p.vx *= 0.45;
        this.tryConsumeBufferedAction();
      }
    } else if (p.state === 'dash') {
      p.vx = p.dashDir * DASH_SPEED;
      p.vy = 0;
      if (Math.random() < dt * 52) {
        this.afterimages.push({
          x: p.x,
          y: p.y,
          facingDir: p.facingDir,
          life: 0.24,
          maxLife: 0.24,
          color: this.relic === 'choirs_step' ? '#9bd0e8' : '#3a3e4d',
          w: p.w,
          h: p.h,
          isDash: true,
          squashX: 1.28,
          squashY: 0.78,
        });
      }
      if (Math.random() < dt * 36) {
        this.particles.push({
          x: p.x - p.dashDir * 10,
          y: p.y - p.h * (0.25 + Math.random() * 0.5),
          vx: -p.dashDir * (40 + Math.random() * 90),
          vy: (Math.random() - 0.5) * 40,
          life: 0.22 + Math.random() * 0.14,
          maxLife: 0.36,
          size: 1.6 + Math.random() * 2.2,
          color: this.relic === 'choirs_step' ? '#cde9f7' : '#d6d2c9',
          alpha: 0.65,
        });
      }
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
        p.vx *= 0.34;
        this.tryConsumeBufferedAction();
      }
    } else if (p.state === 'attack') {
      if (p.grounded) {
        p.vx *= Math.pow(0.02, dt);
      } else if (Math.abs(this.input.moveX) > 0.1) {
        p.vx += (this.input.moveX * RUN_SPEED * 0.85 - p.vx) * Math.min(1, dt * 8);
      }
      const isSwordStyle = !this.isHeadbuttOnly() && !this.isKickGas() && !this.isBoxing();
      const exhaustMul = p.staminaExhaustTimer > 0 ? 1.15 : 1;
      const lightHitTime = isSwordStyle
        ? getSwordTraits(this.save.equippedSwordSkin, this.save.starterSwordStage ?? 1).lightWindupSec * exhaustMul
        : 0.068;
      if (!p.attackHitApplied && p.stateTimer >= lightHitTime) {
        p.attackHitApplied = true;
        if (isSwordStyle) {
          p.vx = p.slashDir === 'up' ? p.facingDir * 55 : p.facingDir * 235;
          p.squashX = p.slashDir === 'forward' ? 1.28 : 0.84;
          p.squashY = p.slashDir === 'forward' ? 0.78 : 1.2;
        }
        this.executePlayerSlash();
      }
      // Strict anti-spam lockout: only allow late defensive cancel (roll/parry) near end of follow-through
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
        p.attackLockoutTimer =
          (isSwordStyle ? 0.115 : 0.055) * (p.staminaExhaustTimer > 0 ? 1.35 : 1);
      }
      if (
        p.attackHitApplied &&
        p.stateTimer >= p.stateDuration * 0.78 &&
        (p.bufferedAction === 'roll' || p.bufferedAction === 'parry')
      ) {
        this.tryConsumeBufferedAction();
      } else if (p.state === 'idle' && p.attackLockoutTimer <= 0) {
        this.tryConsumeBufferedAction();
      }
    } else if (p.state === 'heavy') {
      if (this.isHeadbuttOnly()) {
        // Anwar Abu Ras: Ramming Charge (windup -> high-speed skull-first dash that pierces weak guards!)
        const windupEnd = 0.22;
        if (p.stateTimer < windupEnd) {
          p.vx *= Math.pow(0.02, dt);
          this.headGlint = 1;
          if (Math.random() < dt * 28) {
            this.particles.push({
              x: p.x + p.facingDir * (14 + Math.random() * 14),
              y: p.y - p.h * 0.8 + (Math.random() - 0.5) * 18,
              vx: -p.facingDir * (35 + Math.random() * 45),
              vy: (Math.random() - 0.5) * 35,
              life: 0.18,
              maxLife: 0.18,
              size: 2.2,
              color: '#ffcf6e',
              alpha: 0.9,
            });
          }
        } else {
          if (!this.headbuttWindupSounded) {
            this.headbuttWindupSounded = true;
            p.squashX = 1.44;
            p.squashY = 0.68;
            p.iframeTimer = Math.max(p.iframeTimer, 0.22);
            this.spawnShockRing(p.x, p.y - p.h * 0.72, 68, '#ffae42', 4.5, 0.24);
            this.spawnDust(p.x - p.facingDir * 12, p.y - 4, 10, '#d9c5a0');
            soundEngine.playHeadbutt('ram');
          }
          p.vx = p.facingDir * 700;
          this.headGlint = 0.95;

          // Afterimage + dust/ember trail during skull-first ramming dash
          if (Math.random() < dt * 52) {
            this.afterimages.push({
              x: p.x,
              y: p.y,
              facingDir: p.facingDir,
              life: 0.22,
              maxLife: 0.22,
              color: '#c97b32',
              w: p.w,
              h: p.h,
              isDash: true,
              squashX: 1.32,
              squashY: 0.76,
            });
          }
          if (Math.random() < dt * 48) {
            this.spawnDust(p.x - p.facingDir * 14, p.y - 6, 1, '#cbb79b');
            this.particles.push({
              x: p.x + p.facingDir * 10,
              y: p.y - p.h * 0.72 + (Math.random() - 0.5) * 20,
              vx: -p.facingDir * (90 + Math.random() * 110),
              vy: (Math.random() - 0.5) * 60,
              life: 0.24,
              maxLife: 0.24,
              size: 2.5 + Math.random() * 2,
              color: Math.random() < 0.5 ? '#ffae42' : '#ff6b3d',
              alpha: 0.92,
            });
          }

          // Continuous skull-first hitbox (pierces weak guards, breaks walls, heavy posture dmg)
          const relicMult = this.relic === 'pyres_heart' ? 1.28 : 1;
          const artMult = this.hasSkill('nail_arts') ? 1.25 : 1;
          const dmg = 172 * getPlayerAttackPower(this.save.stats) * relicMult * artMult;
          const hx = p.facingDir === 1 ? p.x - 4 : p.x - 68;
          const hy = p.y - p.h - 20;

          if (!this.headbuttRamHitIds.has('__world__') && this.worldMode) {
            if (this.hitWorldObjectsInRect(hx, hy, 72, p.h + 24, true)) {
              this.headbuttRamHitIds.add('__world__');
            }
          }
          for (const e of this.enemies) {
            if (e.dead || this.headbuttRamHitIds.has(e.id)) continue;
            if (rectsOverlap(hx, hy, 72, p.h + 24, e.x - e.w * 0.5, e.y - e.h, e.w, e.h)) {
              this.headbuttRamHitIds.add(e.id);
              const isGuarded = e.kind === 'sentinel_knight' || e.kind === 'penitent_guard';
              const finalDmg = Math.round(dmg * this.getBonusDamageMult() * (isGuarded ? 1.38 : 1));
              const applied = this.adminOneHitKill ? Math.max(e.hp, finalDmg, 99999) : finalDmg;
              e.hp = Math.max(0, e.hp - applied);
              e.hitFlash = 1;
              e.vx = p.facingDir * 390;
              e.state = 'hurt';
              e.stateTimer = isGuarded ? 1.15 : 0.65;
              this.hitstopTimer = Math.max(this.hitstopTimer, 0.068);
              this.addShake(9, 0.2, p.facingDir, 0);
              this.spawnShockRing(e.x, e.y - e.h * 0.6, 86, isGuarded ? '#ffd46e' : '#ffae42', 5, 0.28);
              this.spawnSparks(e.x, e.y - e.h * 0.6, 22, '#ffcf6e', 130, 340, 140);
              this.spawnDmgNumber(e.x, e.y - e.h - 14, `${applied}`, '#ffbf5e', 1.28);
              soundEngine.playHeadbutt('ram');
              if (isGuarded) {
                this.pushNote('note_guard_break', 'amber');
              }
              if (e.hp <= 0) {
                e.dead = true;
                e.deathTimer = 0;
                this.callbacks.onEnemySlain?.();
                const diff = getDifficultyConfig(this.save.difficulty);
                const ashPerk = this.save.activePerks.includes('ash_collector') ? 1.25 : 1;
                const harvester = this.hasCharm('grim_harvester') ? 1.35 : 1;
                const ng = this.worldMode && !this.bossRushActive ? getNgPlusModifiers(this.save.ngPlusCycle) : { hpMult: 1, damageMult: 1, rewardMult: 1 };
                const reward = Math.round(e.emberReward * ashPerk * harvester);
                this.callbacks.onCollectResource?.('ash_cache', reward);
                this.grantXp(Math.round((e.elite ? 85 : 38) * (1 + (e.tier - 1) * 0.28) * diff.dropMult * harvester * ng.rewardMult));
              }
            }
          }
          if (!this.headbuttRamHitIds.has('__boss__') && this.bossActive && !this.boss.dead) {
            const b = this.boss;
            if (rectsOverlap(hx, hy, 72, p.h + 24, b.x - b.w * 0.5, b.y - b.h, b.w, b.h)) {
              this.headbuttRamHitIds.add('__boss__');
              const scaled = dmg * this.getBonusDamageMult();
              this.damageBoss(scaled, 72, true);
              this.gainFocus(18);
              this.hitstopTimer = Math.max(this.hitstopTimer, 0.088);
              this.spawnShockRing((p.x + b.x) * 0.5, p.y - p.h * 0.65, 118, '#ffae42', 6, 0.3);
              this.addShake(12, 0.26, p.facingDir, 0);
              soundEngine.playHeadbutt('ram');
              this.pushNote('note_guard_break', 'amber');
              p.vx = -p.facingDir * 240;
              p.stateTimer = Math.max(p.stateTimer, p.stateDuration - 0.12);
            }
          }
        }
        if (p.stateTimer >= p.stateDuration) {
          p.state = 'idle';
          p.stateTimer = 0;
          p.vx *= 0.35;
        }
        this.tryConsumeBufferedAction();
      } else if (this.isKickGas()) {
        // Adem Tichach: Toxic Gas Cloud / Stench Burst follow-through (no sword arc)
        p.vx *= Math.pow(0.02, dt);
        if (!p.attackHitApplied && p.stateTimer >= 0.1) {
          p.attackHitApplied = true;
          const burstX = p.x + p.facingDir * 46;
          const burstY = p.y - 28;
          this.spawnShockRing(burstX, burstY, 108, '#a3e635', 4.5, 0.3);
          this.spawnSparks(burstX, burstY, 18, '#d9f99d', 70, 220, -40);
          const dmg = 58 * getPlayerAttackPower(this.save.stats);
          this.checkPlayerRectHitBoss(burstX - 88, burstY - 64, 176, 120, dmg, 26, false, false);
          this.applyDazeInRect(burstX - 96, burstY - 72, 192, 136, 42);
        }
        if (p.stateTimer >= p.stateDuration) {
          p.state = 'idle';
          p.stateTimer = 0;
        }
        this.tryConsumeBufferedAction();
      } else if (this.isBoxing()) {
        // Mohamed El Muadal: Windup -> Explosive Power Haymaker straight punch (guard-crushing & heavy stagger!)
        const windupEnd = 0.19;
        if (p.stateTimer < windupEnd) {
          p.vx *= Math.pow(0.02, dt);
          if (Math.random() < dt * 32) {
            this.particles.push({
              x: p.x - p.facingDir * 10 + (Math.random() - 0.5) * 14,
              y: p.y - p.h * 0.58 + (Math.random() - 0.5) * 14,
              vx: p.facingDir * (25 + Math.random() * 40),
              vy: (Math.random() - 0.5) * 35,
              life: 0.18,
              maxLife: 0.18,
              size: 2.3,
              color: '#ffbe66',
              alpha: 0.9,
            });
          }
        } else {
          p.vx *= Math.pow(0.04, dt);
          if (!this.boxingWindupSounded) {
            this.boxingWindupSounded = true;
            p.vx = p.facingDir * 520;
            p.squashX = 1.4;
            p.squashY = 0.72;
            soundEngine.playPunch('haymaker');
            this.spawnDust(p.x - p.facingDir * 12, p.y - 4, 9, '#d9c5a0');
          }
          if (!p.attackHitApplied && p.stateTimer >= windupEnd + 0.02) {
            p.attackHitApplied = true;
            const relicMult = this.relic === 'pyres_heart' ? 1.28 : 1;
            const artMult = this.hasSkill('nail_arts') ? 1.25 : 1;
            const dmg = 166 * getPlayerAttackPower(this.save.stats) * relicMult * artMult;
            const reach = 122;
            const hx = p.facingDir === 1 ? p.x - 6 : p.x + 6 - reach;
            const hy = p.y - p.h - 14;
            this.slashes.push({
              x: p.x + p.facingDir * 36,
              y: p.y - p.h * 0.54,
              facingDir: p.facingDir,
              dir: 'heavy',
              radius: 86,
              life: 0.22,
              maxLife: 0.22,
              color: '#f97316',
              coreColor: '#fef3c7',
            });
            // Crush enemy guards cleanly before general rect check
            let brokeGuard = false;
            for (const e of this.enemies) {
              if (e.dead) continue;
              if (rectsOverlap(hx, hy, reach, p.h + 24, e.x - e.w * 0.5, e.y - e.h, e.w, e.h)) {
                if (e.kind === 'sentinel_knight' || e.kind === 'penitent_guard') {
                  brokeGuard = true;
                  e.state = 'hurt';
                  e.stateTimer = 1.15;
                  e.vx = p.facingDir * 340;
                  e.hp = Math.max(0, e.hp - Math.round(dmg * 0.35));
                }
              }
            }
            const hit = this.checkPlayerRectHitBoss(hx, hy, reach, p.h + 24, dmg, 56, true, false);
            if (hit || brokeGuard) {
              this.hitstopTimer = Math.max(this.hitstopTimer, 0.082);
              this.addShake(11.5, 0.24, p.facingDir, 0);
              this.spawnShockRing(p.x + p.facingDir * 52, p.y - p.h * 0.56, 108, '#ff9e42', 5.5, 0.28);
              this.spawnSparks(p.x + p.facingDir * 52, p.y - p.h * 0.56, 26, '#fde68a', 130, 360, 120);
              if (brokeGuard) {
                this.pushNote('note_guard_break', 'amber');
              }
            }
          }
        }
        if (p.stateTimer >= p.stateDuration) {
          p.state = 'idle';
          p.stateTimer = 0;
        }
        this.tryConsumeBufferedAction();
      } else {
        const swordTier = this.save.starterSwordStage ?? 1;
        const st = getSwordTraits(this.save.equippedSwordSkin, swordTier);
        const exhaustMul = p.staminaExhaustTimer > 0 ? 1.15 : 1;
        const heavyHitTime = st.heavyWindupSec * exhaustMul;
        if (p.stateTimer < heavyHitTime) {
          p.vx *= Math.pow(0.02, dt);
        } else {
          p.vx *= Math.pow(0.03, dt);
        }
        if (!p.attackHitApplied && p.stateTimer >= heavyHitTime) {
          p.attackHitApplied = true;
          const sword = getSwordSkin(this.save.equippedSwordSkin);
          const relicMult = this.relic === 'pyres_heart' ? 1.28 : 1;
          const artMult = this.hasSkill('nail_arts') ? 1.25 : 1;
          const reachMult = this.getSlashReachMult() * st.reachMult;
          const swordDmgMult = 1 + st.damagePct / 100;
          const dmg = 152 * getPlayerAttackPower(this.save.stats) * relicMult * artMult * swordDmgMult;
          const reach = Math.round(136 * reachMult);
          const hx = p.facingDir === 1 ? p.x - 10 : p.x + 10 - reach;
          const hy = p.y - p.h - 24;
          const isEclipseT2Plus = this.save.equippedSwordSkin === 'eclipse_greatsword' && swordTier >= 2;
          // Committed heavy step-in lunge + arc trail
          p.vx = p.facingDir * 355;
          p.squashX = 1.38;
          p.squashY = 0.7;
          if (p.grounded) this.spawnDust(p.x - p.facingDir * 14, p.y - 3, 7, '#d1c1ab');
          this.slashes.push({
            x: p.x + p.facingDir * 38,
            y: p.y - p.h * 0.52,
            facingDir: p.facingDir,
            dir: 'heavy',
            radius: Math.round((isEclipseT2Plus ? 104 : 96) * reachMult),
            life: 0.28,
            maxLife: 0.28,
            color: sword.arcColor,
            coreColor: swordTier >= 3 && this.save.equippedSwordSkin === 'eclipse_greatsword' ? '#e0f2fe' : sword.coreColor,
            tier: this.save.equippedSwordSkin === 'eclipse_greatsword' ? swordTier : 1,
          });
          const hitHeavy = this.checkPlayerRectHitBoss(
            hx,
            hy,
            reach,
            p.h + 44,
            dmg,
            Math.round(st.poiseBreak * 1.75),
            true,
            false
          );
          if (hitHeavy) {
            this.hitstopTimer = Math.max(this.hitstopTimer, st.heavyHitstopSec);
            this.addShake(st.impactShake, 0.24, p.facingDir, 0);
            this.spawnSparks(
              p.x + p.facingDir * 56,
              p.y - p.h * 0.52,
              isEclipseT2Plus ? 26 + swordTier * 4 : 22,
              sword.sparkColor,
              110,
              340,
              95
            );
            this.spawnShockRing(
              p.x + p.facingDir * 56,
              p.y - p.h * 0.52,
              isEclipseT2Plus ? 108 + swordTier * 8 : 92,
              sword.arcColor,
              isEclipseT2Plus ? 5.6 : 4.8,
              0.26
            );
          }
        }
        if (p.stateTimer >= p.stateDuration) {
          p.state = 'idle';
          p.stateTimer = 0;
          p.attackLockoutTimer = 0.16 * (p.staminaExhaustTimer > 0 ? 1.35 : 1);
        }
        if (
          p.attackHitApplied &&
          p.stateTimer >= p.stateDuration * 0.82 &&
          (p.bufferedAction === 'roll' || p.bufferedAction === 'parry')
        ) {
          this.tryConsumeBufferedAction();
        }
      }
    } else if (p.state === 'slam') {
      if (this.headbuttIsDive) {
        p.vx = p.facingDir * 240;
        p.vy = 940;
        this.headGlint = 1;
        if (Math.random() < dt * 48) {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 20,
            y: p.y - p.h * 0.72,
            vx: -p.vx * 0.2 + (Math.random() - 0.5) * 60,
            vy: -140 - Math.random() * 120,
            life: 0.24,
            maxLife: 0.24,
            size: 3 + Math.random() * 2,
            color: Math.random() < 0.55 ? '#ffbe55' : '#ff6b3d',
            alpha: 0.9,
          });
        }
        // Mid-air Meteor Header impact & pogo bounce recovery!
        const diveDmg = 138 * getPlayerAttackPower(this.save.stats) * this.getBonusDamageMult();
        let bounced = false;
        if (this.bossActive && !this.boss.dead && !p.pogoApplied) {
          const b = this.boss;
          if (rectsOverlap(p.x - 28, p.y - p.h * 0.4, 56, p.h * 0.6 + 24, b.x - b.w * 0.5, b.y - b.h, b.w, b.h)) {
            this.damageBoss(diveDmg, 50, true);
            this.spawnShockRing(p.x, p.y - 6, 98, '#ffbe55', 5, 0.28);
            soundEngine.playHeadbutt('dive');
            this.headbuttIsDive = false;
            p.state = 'idle';
            p.stateTimer = 0;
            this.triggerPogoBounce(clamp(p.x, b.x - b.w * 0.45, b.x + b.w * 0.45), b.y - b.h + 12);
            bounced = true;
          }
        }
        if (!bounced && !p.pogoApplied) {
          for (const e of this.enemies) {
            if (e.dead || this.headbuttRamHitIds.has(e.id)) continue;
            if (rectsOverlap(p.x - 28, p.y - p.h * 0.35, 56, p.h * 0.55 + 22, e.x - e.w * 0.5, e.y - e.h, e.w, e.h)) {
              this.headbuttRamHitIds.add(e.id);
              const applied = this.adminOneHitKill ? Math.max(e.hp, Math.round(diveDmg), 99999) : Math.round(diveDmg);
              e.hp = Math.max(0, e.hp - applied);
              e.hitFlash = 1;
              e.state = 'hurt';
              e.stateTimer = 0.5;
              this.spawnDmgNumber(e.x, e.y - e.h - 12, `${applied}`, '#ffbf5e', 1.2);
              this.spawnShockRing(e.x, e.y - e.h * 0.7, 78, '#ffbe55', 4.5, 0.24);
              soundEngine.playHeadbutt('dive');
              this.headbuttIsDive = false;
              p.state = 'idle';
              p.stateTimer = 0;
              this.triggerPogoBounce(e.x, e.y - e.h * 0.7);
              bounced = true;
              if (e.hp <= 0) {
                e.dead = true;
                e.deathTimer = 0;
                this.callbacks.onEnemySlain?.();
                const diff = getDifficultyConfig(this.save.difficulty);
                const ashPerk = this.save.activePerks.includes('ash_collector') ? 1.25 : 1;
                const harvester = this.hasCharm('grim_harvester') ? 1.35 : 1;
                const ng = this.worldMode && !this.bossRushActive ? getNgPlusModifiers(this.save.ngPlusCycle) : { hpMult: 1, damageMult: 1, rewardMult: 1 };
                const reward = Math.round(e.emberReward * ashPerk * harvester);
                this.callbacks.onCollectResource?.('ash_cache', reward);
                this.grantXp(Math.round((e.elite ? 85 : 38) * (1 + (e.tier - 1) * 0.28) * diff.dropMult * harvester * ng.rewardMult));
              }
              break;
            }
          }
        }
        if (!bounced && !p.pogoApplied) {
          for (const h of this.hazards) {
            if (h.pogoable && h.warmup <= 0) {
              if (rectsOverlap(p.x - 26, p.y - 10, 52, 42, h.x - h.w * 0.5, h.y - h.h * 0.5, h.w, h.h)) {
                this.headbuttIsDive = false;
                p.state = 'idle';
                p.stateTimer = 0;
                this.triggerPogoBounce(h.x, h.y);
                break;
              }
            }
          }
        }
      } else {
        p.vx = 0;
        p.vy = 980;
      }
      if (Math.random() < dt * 45) {
        this.afterimages.push({
          x: p.x,
          y: p.y,
          facingDir: p.facingDir,
          life: 0.2,
          maxLife: 0.2,
          color: this.headbuttIsDive ? '#ffae42' : '#f5b971',
          w: p.w,
          h: p.h,
          isDash: true,
        });
      }
      // Shatter cracked floor slabs directly underneath during dive!
      for (const bw of this.breakableWalls) {
        if (bw.broken || bw.kind !== 'floor') continue;
        if (rectsOverlap(p.x - 28, p.y - 18, 56, 40, bw.x, bw.y, bw.w, bw.h)) {
          this.shatterFloorBarrier(bw);
        }
      }
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
        this.headbuttIsDive = false;
      }
    } else if (p.state === 'riposte') {
      p.vx = 0;
      p.vy = 0;
      if (!p.attackHitApplied && p.stateTimer >= 0.18) {
        p.attackHitApplied = true;
        const isAnwar = this.isHeadbuttOnly();
        const sword = getSwordSkin(this.save.equippedSwordSkin);
        const relicMult = this.relic === 'pyres_heart' ? 1.28 : 1;
        const artMult = this.hasSkill('nail_arts') ? 1.25 : 1;
        const dmg = (isAnwar ? 320 : 290 + this.boss.maxHp * 0.04) * getPlayerAttackPower(this.save.stats) * relicMult * artMult;
        this.boss.staggerTimer = 0;
        this.boss.posture = 0;
        this.boss.cooldown = 0.85;
        if (isAnwar) {
          this.headGlint = 1;
          this.spawnShockRing(this.boss.x, this.boss.y - this.boss.h * 0.45, 165, '#ffbe55', 7.5, 0.36);
          this.spawnShockRing(this.boss.x, this.boss.y - this.boss.h * 0.45, 110, '#fff3c4', 4.5, 0.24);
          this.spawnSparks(this.boss.x, this.boss.y - this.boss.h * 0.45, 42, '#ffae42', 140, 420, 120);
          soundEngine.playIronCrownDeflect();
          soundEngine.playHeadbutt('ram');
          this.damageBoss(dmg, 0, true, 'CROWN CRUSH');
        } else if (this.isKickGas()) {
          this.spawnShockRing(this.boss.x, this.boss.y - this.boss.h * 0.45, 160, '#a3e635', 7, 0.34);
          this.spawnSparks(this.boss.x, this.boss.y - this.boss.h * 0.45, 38, '#bef264', 130, 390, 100);
          soundEngine.playKick(true);
          soundEngine.playGasBurst();
          this.spawnGasCloud(this.boss.x, this.boss.y - 36, 110, 2.8);
          this.damageBoss(dmg, 0, true, 'VOLLEY KO');
        } else if (this.isBoxing()) {
          this.spawnShockRing(this.boss.x, this.boss.y - this.boss.h * 0.48, 165, '#f97316', 7.5, 0.35);
          this.spawnShockRing(this.boss.x, this.boss.y - this.boss.h * 0.48, 108, '#fef3c7', 4.5, 0.24);
          this.spawnSparks(this.boss.x, this.boss.y - this.boss.h * 0.48, 44, '#fbbf24', 140, 420, 110);
          soundEngine.playKnuckleParry();
          soundEngine.playPunch('haymaker');
          this.damageBoss(dmg * 1.08, 0, true, 'KNOCKOUT');
        } else {
          this.slashes.push({
            x: this.boss.x,
            y: this.boss.y - this.boss.h * 0.45,
            facingDir: p.facingDir,
            dir: 'riposte',
            radius: 112,
            life: 0.3,
            maxLife: 0.3,
            color: sword.sparkColor,
            coreColor: '#ffffff',
          });
          this.damageBoss(dmg, 0, true, 'RIPOSTE');
        }
        this.hitstopTimer = 0.14;
        this.slowMoTimer = 0.26;
        this.slowMoScale = 0.38;
        this.addShake(15, 0.36);
        this.flashScreen('#f5b971', 0.24);
      }
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
      }
    } else if (p.state === 'parry') {
      p.vx *= Math.pow(0.02, dt);
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
      }
      this.tryConsumeBufferedAction();
    } else if (p.state === 'heal') {
      p.vx *= Math.pow(0.01, dt);
      const healTriggerAt = this.hasCharm('quick_focus') ? 0.2 : 0.3;
      if (!p.healApplied && p.stateTimer >= healTriggerAt) {
        p.healApplied = true;
        if (this.bossActive) this.bossHealedThisFight = true;
        p.flasks = Math.max(0, p.flasks - 1);
        const healAmt = getPlayerHealAmount(this.save.stats, p.maxHp);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        this.spawnDmgNumber(p.x, p.y - p.h - 14, `+${healAmt}`, '#7bd39c', 1.15);
        this.spawnSparks(p.x, p.y - p.h * 0.5, 20, '#f5c784', 45, 160, -60);
        soundEngine.playHeal();
        this.flashScreen('#f5a641', 0.1);
      }
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
      }
    } else if (p.state === 'hurt') {
      p.vx *= Math.pow(0.08, dt);
      if (p.stateTimer >= p.stateDuration) {
        p.state = 'idle';
        p.stateTimer = 0;
      }
    }

    // Apply gravity with Hollow Knight-style apex hang & crisp fall
    if (p.state !== 'dash' && p.state !== 'slam') {
      let grav = GRAVITY;
      if (Math.abs(p.vy) < 115 && !p.grounded) {
        grav = GRAVITY * APEX_GRAVITY_MULT;
      } else if (p.vy > 0) {
        grav = GRAVITY * FALL_GRAVITY_MULT;
      }
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + grav * dt);
      // Wall slide cap
      if (!p.grounded && p.wallDir !== 0 && p.vy > WALL_SLIDE_SPEED && this.input.moveX * p.wallDir > 0.1) {
        p.vy = WALL_SLIDE_SPEED;
        if (Math.random() < dt * 22) {
          this.spawnDust(p.x + p.wallDir * (p.w * 0.5), p.y - p.h * 0.65, 1, '#c9c2b6');
        }
      }
    }

    const wasSlamming = p.state === 'slam';
    this.integratePlayerWorld(dt);

    if (!prevGrounded && p.grounded) {
      p.airJumpsLeft = this.hasAbility('double_jump') ? 1 : 0;
      p.airDashAvailable = true;
      if (wasSlamming) {
        const wasDive = this.headbuttIsDive;
        this.headbuttIsDive = false;
        p.state = 'idle';
        p.stateTimer = 0;
        p.squashX = wasDive ? 1.48 : 1.38;
        p.squashY = wasDive ? 0.62 : 0.68;
        if (wasDive) {
          soundEngine.playHeadbutt('dive');
          this.spawnShockRing(p.x, p.y - 4, 168, '#ffbe55', 6.5, 0.38, true);
          this.spawnShockRing(p.x, p.y - 4, 118, '#ff6b3d', 4.2, 0.28, true);
          this.spawnDust(p.x, p.y - 2, 16, '#d8c5a3');
        } else {
          soundEngine.playGroundSlam();
          this.spawnShockRing(p.x, p.y - 4, 140, '#f5b971', 5.5, 0.34, true);
        }
        this.addShake(wasDive ? 13 : 11.5, 0.3, 0, 1);
        this.spawnSparks(p.x, p.y - 8, wasDive ? 36 : 28, '#f5c784', 110, 340, 160);
        const slamDmg = (wasDive ? 178 : 165) * getPlayerAttackPower(this.save.stats);
        this.checkPlayerRectHitBoss(p.x - 145, p.y - 86, 290, 100, slamDmg, wasDive ? 56 : 48, true, false);
        for (const bw of this.breakableWalls) {
          if (bw.broken || bw.kind !== 'floor') continue;
          if (rectsOverlap(p.x - 115, p.y - 36, 230, 60, bw.x, bw.y, bw.w, bw.h)) {
            this.shatterFloorBarrier(bw);
          }
        }
      } else {
        // Grounded landing recovery scaled by fall feel with dust puff
        const hardLand = Math.abs(p.vy) > 640;
        p.squashX = hardLand ? 1.32 : 1.22;
        p.squashY = hardLand ? 0.72 : 0.8;
        this.spawnDust(p.x, p.y - 2, hardLand ? 10 : 6, '#cbb9a2');
        if (hardLand) {
          this.addShake(3.2, 0.12, 0, 1);
          p.vx *= 0.65;
        }
        soundEngine.playLand();
      }
      if (p.jumpBufferTimer > 0) this.tryConsumeJump();
    } else if (p.grounded) {
      p.airJumpsLeft = this.hasAbility('double_jump') ? 1 : 0;
      p.airDashAvailable = true;
    }

    this.updateCloak(dt);
  }

  private executePlayerSlash(): void {
    const p = this.player;
    const isAnwar = this.isHeadbuttOnly();
    const atkPow = getPlayerAttackPower(this.save.stats);
    const isCombo3 = p.comboStep === 3;

    if (isAnwar) {
      // Strictly headbutt-only: NO sword arcs spawned! Blunt shock rings, iron sparks, recoil & stagger.
      const dmg = (isCombo3 ? 104 : 74) * atkPow;
      const postureDmg = isCombo3 ? 44 : 28;
      if (p.slashDir === 'up') {
        const boxW = 92;
        const boxH = 88;
        this.spawnShockRing(p.x + p.facingDir * 8, p.y - p.h - 24, isCombo3 ? 64 : 50, '#ffbf5e', 4.5, 0.22);
        this.spawnSparks(p.x + p.facingDir * 8, p.y - p.h - 24, 14, '#ffe29c', 80, 240, -60);
        const hit = this.checkPlayerRectHitBoss(p.x - boxW * 0.5, p.y - p.h - boxH + 10, boxW, boxH, dmg, postureDmg, isCombo3, false);
        if (hit) {
          this.hitstopTimer = Math.max(this.hitstopTimer, isCombo3 ? 0.064 : 0.044);
          soundEngine.playHeadbutt('quick');
        }
      } else {
        const reach = isCombo3 ? 96 : 82;
        const hx = p.facingDir === 1 ? p.x - 4 : p.x + 4 - reach;
        const hy = p.y - p.h - 14;
        const impactX = p.x + p.facingDir * 42;
        const impactY = p.y - p.h * 0.72;
        this.spawnShockRing(impactX, impactY, isCombo3 ? 68 : 50, isCombo3 ? '#ffae42' : '#f5d29c', isCombo3 ? 5 : 3.8, 0.22);
        this.spawnSparks(impactX, impactY, isCombo3 ? 18 : 11, '#ffcf6e', 90, 260, 80);
        this.spawnDust(p.x - p.facingDir * 6, p.y - 6, 4, '#c7b8a3');
        const hit = this.checkPlayerRectHitBoss(hx, hy, reach, p.h + 18, dmg, postureDmg, isCombo3, false);
        if (hit) {
          this.hitstopTimer = Math.max(this.hitstopTimer, isCombo3 ? 0.068 : 0.048);
          p.vx = -p.facingDir * (isCombo3 ? 195 : 135);
          soundEngine.playHeadbutt(isCombo3 ? 'ram' : 'quick');
        }
      }
      return;
    }

    if (this.isKickGas()) {
      // Adem Tichach: leg-focused kick combo (low snap -> roundhouse -> spinning high kick / air bicycle / downward pogo stomp)
      const isAir = !p.grounded;
      const dmg = (isCombo3 ? 102 : isAir ? 84 : 72) * atkPow;
      const postureDmg = isCombo3 ? 34 : 20;
      const kickDaze = isCombo3 ? 26 : 12;
      if (p.slashDir === 'up') {
        const boxW = 98;
        const boxH = 96;
        this.slashes.push({
          x: p.x + p.facingDir * 6,
          y: p.y - p.h - 14,
          facingDir: p.facingDir,
          dir: 'up',
          radius: 68,
          life: 0.18,
          maxLife: 0.18,
          color: '#a3e635',
          coreColor: '#ecfccb',
        });
        const hit = this.checkPlayerRectHitBoss(p.x - boxW * 0.5, p.y - p.h - boxH + 6, boxW, boxH, dmg, postureDmg, isCombo3, false);
        this.applyDazeInRect(p.x - boxW * 0.5, p.y - p.h - boxH + 6, boxW, boxH, kickDaze);
        if (hit) {
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
          this.spawnSparks(p.x + p.facingDir * 10, p.y - p.h - 22, 14, '#bef264', 90, 250, -50);
          soundEngine.playKick(true);
        }
      } else if (p.slashDir === 'down') {
        // Downward pogo stomp kick
        const boxW = 98;
        const boxH = 92;
        this.slashes.push({
          x: p.x,
          y: p.y + 8,
          facingDir: p.facingDir,
          dir: 'down',
          radius: 66,
          life: 0.18,
          maxLife: 0.18,
          color: '#84cc16',
          coreColor: '#f7fee7',
        });
        const hitBoss = this.checkPlayerRectHitBoss(p.x - boxW * 0.5, p.y - 12, boxW, boxH, dmg, postureDmg, true, true);
        this.applyDazeInRect(p.x - boxW * 0.5, p.y - 12, boxW, boxH, 20);
        if (hitBoss) {
          soundEngine.playKick(true);
        } else {
          for (const h of this.hazards) {
            if (h.pogoable && h.warmup <= 0) {
              const hx = h.x - h.w * 0.5;
              const hy = h.y - h.h * 0.5;
              if (rectsOverlap(p.x - boxW * 0.5, p.y - 10, boxW, boxH, hx, hy, h.w, h.h)) {
                this.triggerPogoBounce(h.x, h.y);
                break;
              }
            }
          }
        }
      } else {
        // Low snap / roundhouse / airborne bicycle kick with chartreuse crescent arc
        const reach = isCombo3 ? 114 : isAir ? 104 : 94;
        const hx = p.facingDir === 1 ? p.x - 4 : p.x + 4 - reach;
        const hy = p.y - p.h - 10;
        const arcY = p.comboStep === 1 ? p.y - 18 : p.comboStep === 2 ? p.y - 32 : p.y - 42;
        this.slashes.push({
          x: p.x + p.facingDir * 28,
          y: arcY,
          facingDir: p.facingDir,
          dir: isCombo3 ? 'heavy' : 'forward',
          radius: isCombo3 ? 74 : isAir ? 68 : 60,
          life: 0.17,
          maxLife: 0.17,
          color: isCombo3 ? '#bef264' : '#84cc16',
          coreColor: '#f7fee7',
        });
        this.spawnDust(p.x + p.facingDir * 18, p.y - 8, 5, '#bef264');
        const hit = this.checkPlayerRectHitBoss(hx, hy, reach, p.h + 18, dmg, postureDmg, isCombo3, false);
        this.applyDazeInRect(hx, hy, reach, p.h + 18, kickDaze);
        if (hit) {
          this.hitstopTimer = Math.max(this.hitstopTimer, isCombo3 ? 0.066 : 0.042);
          this.spawnSparks(p.x + p.facingDir * 44, arcY, isCombo3 ? 18 : 11, '#d9f99d', 100, 290, 80);
          soundEngine.playKick(isCombo3 || isAir);
          // 3rd combo kick releases a bonus small miasma puff
          if (isCombo3) {
            this.spawnGasCloud(p.x + p.facingDir * 56, p.y - 26, 76, 1.9);
          }
        }
      }
      return;
    }

    if (this.isBoxing()) {
      // Mohamed El Muadal: Boxing-only 3-hit combo (jab -> cross hook -> rising uppercut), up uppercut, down hammer-fist pogo, or Counter-Jab
      const isCounter = this.boxingCounterStrike;
      this.boxingCounterStrike = false;
      const counterMult = isCounter ? 1.45 : 1;
      const dmg = (isCombo3 ? 106 : 68) * atkPow * counterMult;
      const postureDmg = Math.round((isCombo3 ? 34 : 18) * (isCounter ? 1.5 : 1));
      if (p.slashDir === 'up') {
        // Soaring Uppercut
        const boxW = 94;
        const boxH = 98;
        this.slashes.push({
          x: p.x + p.facingDir * 8,
          y: p.y - p.h - 14,
          facingDir: p.facingDir,
          dir: 'up',
          radius: 68,
          life: 0.17,
          maxLife: 0.17,
          color: '#fbbf24',
          coreColor: '#fffbeb',
        });
        const hit = this.checkPlayerRectHitBoss(p.x - boxW * 0.5, p.y - p.h - boxH + 6, boxW, boxH, dmg, postureDmg, true, false);
        if (hit) {
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.048);
          this.spawnSparks(p.x + p.facingDir * 12, p.y - p.h - 24, 16, '#fbbf24', 90, 260, -60);
          soundEngine.playPunch('uppercut');
        }
      } else if (p.slashDir === 'down') {
        // Air Hammer-Fist Pogo Punch
        const boxW = 96;
        const boxH = 88;
        this.slashes.push({
          x: p.x,
          y: p.y + 8,
          facingDir: p.facingDir,
          dir: 'down',
          radius: 64,
          life: 0.17,
          maxLife: 0.17,
          color: '#f97316',
          coreColor: '#fff7ed',
        });
        const hitBoss = this.checkPlayerRectHitBoss(p.x - boxW * 0.5, p.y - 12, boxW, boxH, dmg, postureDmg, true, true);
        if (hitBoss) {
          soundEngine.playPunch('hook');
        } else {
          for (const h of this.hazards) {
            if (h.pogoable && h.warmup <= 0) {
              const hx = h.x - h.w * 0.5;
              const hy = h.y - h.h * 0.5;
              if (rectsOverlap(p.x - boxW * 0.5, p.y - 10, boxW, boxH, hx, hy, h.w, h.h)) {
                this.triggerPogoBounce(h.x, h.y);
                break;
              }
            }
          }
        }
      } else {
        // Jab (1) -> Cross Hook (2) -> Rising Uppercut (3)
        const reach = isCounter ? 106 : isCombo3 ? 104 : 92;
        const hx = p.facingDir === 1 ? p.x - 4 : p.x + 4 - reach;
        const hy = p.y - p.h - 10;
        const punchY = p.comboStep === 3 && !isCounter ? p.y - p.h * 0.72 : p.y - p.h * 0.54;
        this.slashes.push({
          x: p.x + p.facingDir * 30,
          y: punchY,
          facingDir: p.facingDir,
          dir: isCombo3 || isCounter ? 'heavy' : 'forward',
          radius: isCombo3 || isCounter ? 68 : 54,
          life: 0.15,
          maxLife: 0.15,
          color: isCounter ? '#fde68a' : isCombo3 ? '#f97316' : '#f59e0b',
          coreColor: '#fffbeb',
        });
        const hit = this.checkPlayerRectHitBoss(hx, hy, reach, p.h + 18, dmg, postureDmg, isCombo3 || isCounter, false);
        if (hit) {
          this.hitstopTimer = Math.max(this.hitstopTimer, isCounter ? 0.062 : isCombo3 ? 0.058 : 0.036);
          this.spawnSparks(
            p.x + p.facingDir * 44,
            punchY,
            isCounter || isCombo3 ? 20 : 12,
            isCounter ? '#fef3c7' : '#fbbf24',
            105,
            290,
            70
          );
          if (isCounter) {
            this.gainFocus(12);
            this.spawnShockRing(p.x + p.facingDir * 42, punchY, 72, '#fde68a', 4, 0.22);
          }
          soundEngine.playPunch(isCombo3 && !isCounter ? 'uppercut' : p.comboStep === 2 ? 'hook' : 'jab');
        }
      }
      return;
    }

    const swordTier = this.save.starterSwordStage ?? 1;
    const sword = getSwordSkin(this.save.equippedSwordSkin);
    const st = getSwordTraits(this.save.equippedSwordSkin, swordTier);
    const isEclipseBlade = this.save.equippedSwordSkin === 'eclipse_greatsword';
    const tierCore = isEclipseBlade && swordTier >= 3 ? '#e0f2fe' : sword.coreColor;
    const reachMult = this.getSlashReachMult() * st.reachMult;
    const swordDmgMult = 1 + st.damagePct / 100;
    const dmg = (isCombo3 ? 96 : 66) * atkPow * swordDmgMult;
    const postureDmg = isCombo3 ? Math.round(st.poiseBreak * 1.45) : st.poiseBreak;

    if (p.slashDir === 'up') {
      const boxW = Math.round(114 * reachMult);
      const boxH = Math.round(98 * reachMult);
      this.slashes.push({
        x: p.x,
        y: p.y - p.h - 18,
        facingDir: p.facingDir,
        dir: 'up',
        radius: Math.round(76 * reachMult),
        life: 0.22,
        maxLife: 0.22,
        color: sword.arcColor,
        coreColor: tierCore,
        tier: isEclipseBlade ? swordTier : 1,
      });
      const hitUp = this.checkPlayerRectHitBoss(p.x - boxW * 0.5, p.y - p.h - boxH + 4, boxW, boxH, dmg, postureDmg, isCombo3, false);
      if (hitUp) {
        this.hitstopTimer = Math.max(this.hitstopTimer, st.hitstopSec);
        this.addShake(st.impactShake * 0.65, 0.14, 0, -1);
        this.spawnSparks(
          p.x + p.facingDir * 8,
          p.y - p.h - 24,
          isEclipseBlade ? 12 + swordTier * 4 : 14,
          sword.sparkColor,
          85,
          260,
          -50
        );
      }
    } else if (p.slashDir === 'down') {
      const boxW = Math.round(110 * reachMult);
      const boxH = Math.round(94 * reachMult);
      this.slashes.push({
        x: p.x,
        y: p.y + 10,
        facingDir: p.facingDir,
        dir: 'down',
        radius: Math.round(76 * reachMult),
        life: 0.23,
        maxLife: 0.23,
        color: sword.arcColor,
        coreColor: tierCore,
        tier: isEclipseBlade ? swordTier : 1,
      });
      const hitBoss = this.checkPlayerRectHitBoss(p.x - boxW * 0.5, p.y - 12, boxW, boxH, dmg, postureDmg, false, true);
      if (hitBoss) {
        this.hitstopTimer = Math.max(this.hitstopTimer, st.hitstopSec);
        this.spawnSparks(p.x, p.y + 8, isEclipseBlade ? 10 + swordTier * 3 : 12, sword.sparkColor, 75, 210, 60);
      } else {
        for (const h of this.hazards) {
          if (h.pogoable && h.warmup <= 0) {
            const hx = h.x - h.w * 0.5;
            const hy = h.y - h.h * 0.5;
            if (rectsOverlap(p.x - boxW * 0.5, p.y - 10, boxW, boxH, hx, hy, h.w, h.h)) {
              this.triggerPogoBounce(h.x, h.y);
              break;
            }
          }
        }
      }
    } else {
      const reach = Math.round((isCombo3 ? 124 : 106) * reachMult);
      const hx = p.facingDir === 1 ? p.x - 6 : p.x + 6 - reach;
      const hy = p.y - p.h - 10;
      this.slashes.push({
        x: p.x + p.facingDir * 34,
        y: p.y - p.h * 0.5,
        facingDir: p.facingDir,
        dir: 'forward',
        radius: Math.round((isCombo3 ? 88 : 72) * reachMult),
        life: isCombo3 ? 0.24 : 0.21,
        maxLife: isCombo3 ? 0.24 : 0.21,
        color: isCombo3 ? sword.sparkColor : sword.arcColor,
        coreColor: tierCore,
        tier: isEclipseBlade ? swordTier : 1,
      });
      const hitFwd = this.checkPlayerRectHitBoss(hx, hy, reach, p.h + 24, dmg, postureDmg, isCombo3, false);
      if (hitFwd) {
        this.hitstopTimer = Math.max(this.hitstopTimer, isCombo3 ? st.hitstopSec * 1.25 : st.hitstopSec);
        this.addShake(isCombo3 ? st.impactShake * 0.9 : st.impactShake * 0.58, 0.16, p.facingDir, 0);
        this.spawnSparks(
          p.x + p.facingDir * 46,
          p.y - p.h * 0.52,
          (isCombo3 ? 18 : 11) + (isEclipseBlade ? (swordTier - 1) * 4 : 0),
          sword.sparkColor,
          95,
          290,
          75
        );
        if (isEclipseBlade && (swordTier >= 3 || (swordTier >= 2 && isCombo3))) {
          this.spawnShockRing(p.x + p.facingDir * 46, p.y - p.h * 0.52, 68 + swordTier * 10, sword.sparkColor, 3.6, 0.2);
        }
        if (p.grounded) this.spawnDust(p.x - p.facingDir * 6, p.y - 2, 4, '#c7b8a3');
      }
    }
  }

  private triggerPogoBounce(sparkX: number, sparkY: number): void {
    const p = this.player;
    if (p.pogoApplied) return;
    p.pogoApplied = true;
    p.vy = POGO_BOUNCE_VY * (this.hasCharm('mark_of_pride') ? 1.12 : 1);
    p.grounded = false;
    p.dashCooldown = 0;
    p.airDashAvailable = true;
    p.airJumpsLeft = this.hasAbility('double_jump') ? 1 : 0;
    p.squashX = 0.78;
    p.squashY = 1.28;
    this.gainFocus(8);
    this.spawnSparks(sparkX, sparkY, 16, '#f8fbff', 120, 310, 120);
    this.spawnShockRing(sparkX, sparkY, 54, '#e6f4fc', 3.5, 0.22);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.035);
    this.addShake(4.2, 0.1, 0, -1);
    soundEngine.playPogo();
    this.pushNote('note_pogo', 'silver');
  }

  private integratePlayerWorld(dt: number): void {
    const p = this.player;
    const prevY = p.y;
    const prevX = p.x;

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Room walls & wall-slide detection
    p.wallDir = 0;
    const halfW = p.w * 0.5;
    if (p.x - halfW < this.roomLeft) {
      p.x = this.roomLeft + halfW;
      p.vx = Math.max(0, p.vx);
      if (!p.grounded) p.wallDir = -1;
    } else if (p.x + halfW > this.roomRight) {
      p.x = this.roomRight - halfW;
      p.vx = Math.min(0, p.vx);
      if (!p.grounded) p.wallDir = 1;
    }

    // Solid unbroken cracked walls blocking secret alcoves (cracked floor slabs let players walk across until slammed!)
    for (const bw of this.breakableWalls) {
      if (bw.broken || bw.kind === 'floor') continue;
      if (rectsOverlap(p.x - halfW, p.y - p.h + 4, p.w, p.h - 4, bw.x, bw.y, bw.w, bw.h)) {
        if (prevX <= bw.x) {
          p.x = bw.x - halfW;
          p.vx = Math.min(0, p.vx);
        } else {
          p.x = bw.x + bw.w + halfW;
          p.vx = Math.max(0, p.vx);
        }
      }
    }

    // Crawl-required low stone arches & bridges (solid to standing players, walk on top, crawl/slide underneath!)
    for (const arch of this.crawlArches) {
      const horiz = p.x + halfW > arch.x && p.x - halfW < arch.x + arch.w;
      if (!horiz) continue;

      // Landing smoothly on top of the stone arch / bridge roof
      if (p.vy >= 0 && prevY <= arch.topY + 10 && p.y >= arch.topY) {
        p.y = arch.topY;
        p.vy = 0;
        p.grounded = true;
        continue;
      }

      // Blocking upright bodies horizontally from walking straight into the low arch overhang
      if (p.y - p.h < arch.bottomY && p.y > arch.topY + 10) {
        if (prevX <= arch.x + 2) {
          p.x = arch.x - halfW;
          p.vx = Math.min(0, p.vx);
        } else if (prevX >= arch.x + arch.w - 2) {
          p.x = arch.x + arch.w + halfW;
          p.vx = Math.max(0, p.vx);
        } else if (p.vy < 0) {
          // Bonk head upward against soffit when jumping underneath
          p.y = arch.bottomY + p.h;
          p.vy = Math.max(0, p.vy);
        }
      }
    }

    // Ceiling clamp
    if (p.y - p.h < this.roomCeilY) {
      p.y = this.roomCeilY + p.h;
      p.vy = Math.max(0, p.vy);
    }

    const wasGrounded = p.grounded;
    p.grounded = false;

    // Arch roof grounded retention
    for (const arch of this.crawlArches) {
      if (p.vy >= 0 && p.x + halfW - 4 > arch.x && p.x - halfW + 4 < arch.x + arch.w) {
        if (Math.abs(p.y - arch.topY) <= (wasGrounded ? 10 : 2)) {
          p.y = arch.topY;
          p.vy = 0;
          p.grounded = true;
          break;
        }
      }
    }

    // One-way platform landing & clean standing retention
    if (!p.grounded && p.vy >= 0 && p.dropThroughTimer <= 0) {
      for (const plat of this.platforms) {
        if (p.x + halfW - 4 > plat.x && p.x - halfW + 4 < plat.x + plat.w) {
          if (
            (prevY <= plat.y + 8 && p.y >= plat.y) ||
            (wasGrounded && p.state !== 'slam' && Math.abs(p.y - plat.y) <= 8)
          ) {
            p.y = plat.y;
            p.vy = 0;
            p.grounded = true;
            break;
          }
        }
      }
    }

    // Solid sloped terrain / rolling floor / staircase landing with seamless downward snap
    const floorSample = this.getGroundHeightAt(p.x);
    const prevFloorSample = this.getGroundHeightAt(prevX);
    const canStickDown =
      wasGrounded &&
      p.vy >= 0 &&
      p.state !== 'slam' &&
      p.dropThroughTimer <= 0;
    const onStairsOrSlope =
      floorSample.kind !== 'flat' ||
      prevFloorSample.kind !== 'flat' ||
      this.playerSlopeAngle !== 0 ||
      Math.abs(floorSample.slopeAngle) > 0.005;
    const downSnapMargin = canStickDown ? (onStairsOrSlope ? 28 : 14) : 0;

    if (!p.grounded && p.y >= floorSample.y - downSnapMargin && p.vy >= -30) {
      if (p.y >= floorSample.y || canStickDown) {
        p.y = floorSample.y;
        p.vy = 0;
        p.grounded = true;
        this.playerSlopeAngle += (floorSample.slopeAngle - this.playerSlopeAngle) * 0.35;
        if (floorSample.kind === 'steps' && Math.abs(p.vx) > 45 && Math.random() < dt * 11) {
          this.spawnDust(p.x, p.y - 1, 1, '#cbb9a2');
        }
      } else {
        this.playerSlopeAngle *= 0.82;
      }
    } else if (!p.grounded && p.y >= GROUND_Y) {
      p.y = GROUND_Y;
      p.vy = 0;
      p.grounded = true;
      this.playerSlopeAngle *= 0.72;
    } else if (!p.grounded) {
      this.playerSlopeAngle *= 0.82;
    }
    if (Math.abs(this.playerSlopeAngle) < 0.005) this.playerSlopeAngle = 0;
  }

  private getGroundHeightAt(x: number): {
    y: number;
    nx: number;
    ny: number;
    slopeAngle: number;
    kind: 'flat' | 'ramp' | 'steps' | 'terrace';
  } {
    if (!Number.isFinite(x) || this.roomSlopes.length === 0) {
      return { y: GROUND_Y, nx: 0, ny: -1, slopeAngle: 0, kind: 'flat' };
    }
    let bestY = GROUND_Y;
    let bestAngle = 0;
    let bestNx = 0;
    let bestNy = -1;
    let bestKind: 'flat' | 'ramp' | 'steps' | 'terrace' = 'flat';
    for (const s of this.roomSlopes) {
      const minX = Math.min(s.x1, s.x2);
      const maxX = Math.max(s.x1, s.x2);
      const span = maxX - minX;
      if (span < 0.001 || x < minX || x > maxX) continue;
      const sx1 = s.x1 <= s.x2 ? s.x1 : s.x2;
      const sy1 = s.x1 <= s.x2 ? s.y1 : s.y2;
      const sx2 = s.x1 <= s.x2 ? s.x2 : s.x1;
      const sy2 = s.x1 <= s.x2 ? s.y2 : s.y1;
      const t = clamp((x - sx1) / span, 0, 1);
      // Continuous linear ramp across terraces, ramps, AND steps so step endpoints stay 100% flush with terraces/ground and never snag corners on descent
      const sy = sy1 + (sy2 - sy1) * t;
      const baseAngle = Math.atan2(sy2 - sy1, span);
      const angle = s.kind === 'steps' ? baseAngle * 0.6 : baseAngle;
      if (sy < bestY) {
        bestY = sy;
        bestAngle = angle;
        const len = Math.hypot(span, sy2 - sy1) || 1;
        bestNx = (sy2 - sy1) / len;
        bestNy = -span / len;
        bestKind = s.kind ?? 'ramp';
      }
    }
    return { y: bestY, nx: bestNx, ny: bestNy, slopeAngle: bestAngle, kind: bestKind };
  }

  private getTrapState(trap: RoomTrapDef): {
    phase: 'idle' | 'telegraph' | 'active';
    progress: number;
    angle: number;
    bobX: number;
    bobY: number;
  } {
    const cycle = Math.max(0.8, trap.cycleSec ?? 3.4);
    const offset = trap.phaseOffset ?? 0;
    const t = (((this.ambientTime + offset) % cycle) + cycle) % cycle;
    const frac = t / cycle;

    if (trap.kind === 'pendulum') {
      const amp = clamp(trap.swingAmp ?? 0.9, 0.2, 1.35);
      const len = trap.length ?? 170;
      const angle = Math.sin(frac * Math.PI * 2) * amp;
      return {
        phase: 'active',
        progress: frac,
        angle,
        bobX: trap.x + Math.sin(angle) * len,
        bobY: trap.y + Math.cos(angle) * len,
      };
    }

    if (trap.kind === 'pressure_plate') {
      const timer = this.trapPlateTimer.get(trap.id) ?? 0;
      if (timer <= 0) {
        return { phase: 'idle', progress: 0, angle: 0, bobX: trap.x, bobY: trap.y };
      }
      if (timer < 0.55) {
        return { phase: 'telegraph', progress: timer / 0.55, angle: 0, bobX: trap.x, bobY: trap.y };
      }
      if (timer < 1.18) {
        return { phase: 'active', progress: (timer - 0.55) / 0.63, angle: 0, bobX: trap.x, bobY: trap.y };
      }
      return { phase: 'idle', progress: 0, angle: 0, bobX: trap.x, bobY: trap.y };
    }

    // spikes & ember_vent share fair idle -> telegraph -> active rhythm
    if (frac < 0.54) {
      return { phase: 'idle', progress: frac / 0.54, angle: 0, bobX: trap.x, bobY: trap.y };
    }
    if (frac < 0.72) {
      return { phase: 'telegraph', progress: (frac - 0.54) / 0.18, angle: 0, bobX: trap.x, bobY: trap.y };
    }
    return { phase: 'active', progress: (frac - 0.72) / 0.28, angle: 0, bobX: trap.x, bobY: trap.y };
  }

  private updateTraps(dt: number): void {
    if (!this.currentRoom.hasTraps || this.roomTraps.length === 0) return;
    if (this.deathLifecycle !== 'alive' || this.player.state === 'dead') return;

    // Tick per-trap hit cooldowns
    for (const [id, cd] of this.trapHitCooldowns.entries()) {
      const next = cd - dt;
      if (next <= 0) this.trapHitCooldowns.delete(id);
      else this.trapHitCooldowns.set(id, next);
    }

    // Tick armed pressure plates
    for (const [id, timer] of this.trapPlateTimer.entries()) {
      const next = timer + dt;
      if (next >= 1.95) this.trapPlateTimer.delete(id);
      else this.trapPlateTimer.set(id, next);
    }

    const p = this.player;
    const pTop = p.y - p.h;
    const pBot = p.y;
    const pLeft = p.x - p.w * 0.42;
    const pRight = p.x + p.w * 0.42;

    for (const trap of this.roomTraps) {
      if (!trap || !Number.isFinite(trap.x) || !Number.isFinite(trap.y)) continue;
      const w = trap.w ?? (trap.kind === 'ember_vent' ? 38 : 68);
      const h = trap.h ?? (trap.kind === 'ember_vent' ? 150 : 34);
      const dmg = Math.max(8, trap.damage ?? (trap.kind === 'pendulum' ? 24 : 16));

      if (trap.kind === 'pressure_plate') {
        const onPlate =
          p.grounded &&
          pRight >= trap.x - w * 0.5 &&
          pLeft <= trap.x + w * 0.5 &&
          Math.abs(pBot - trap.y) <= 14;
        if (onPlate && !this.trapPlateTimer.has(trap.id)) {
          this.trapPlateTimer.set(trap.id, 0.01);
          soundEngine.playUiTick();
        }
      }

      const st = this.getTrapState(trap);
      if (st.phase !== 'active') continue;
      if (this.trapHitCooldowns.has(trap.id)) continue;
      if (p.iframeTimer > 0) continue;

      let hit = false;
      let knockDir = p.x >= trap.x ? 1 : -1;

      if (trap.kind === 'pendulum') {
        const dist = Math.hypot(p.x - st.bobX, (pTop + pBot) * 0.5 - st.bobY);
        if (dist <= 24 + p.w * 0.35) {
          hit = true;
          knockDir = p.x >= st.bobX ? 1 : -1;
        }
      } else if (trap.kind === 'ember_vent') {
        const activeH = h * Math.sin(clamp(st.progress, 0, 1) * Math.PI);
        if (
          activeH > 18 &&
          pRight >= trap.x - w * 0.38 &&
          pLeft <= trap.x + w * 0.38 &&
          pBot >= trap.y - activeH &&
          pTop <= trap.y
        ) {
          hit = true;
        }
      } else {
        // spikes & pressure_plate active spikes
        const spikeH = h * Math.min(1, st.progress < 0.15 ? st.progress / 0.15 : 1);
        if (
          pRight >= trap.x - w * 0.45 &&
          pLeft <= trap.x + w * 0.45 &&
          pBot >= trap.y - spikeH &&
          pTop <= trap.y + 4
        ) {
          hit = true;
        }
      }

      if (hit) {
        this.trapHitCooldowns.set(trap.id, 0.85);
        this.resolveBossHitPlayer(dmg, false, knockDir);
      }
    }
  }

  private updateCloak(dt: number): void {
    const p = this.player;
    const anchorX = p.x - p.facingDir * 6;
    const anchorY = p.y - p.h * 0.68;
    p.cloakPoints[0].x = anchorX;
    p.cloakPoints[0].y = anchorY;
    for (let i = 1; i < p.cloakPoints.length; i++) {
      const prev = p.cloakPoints[i - 1];
      const pt = p.cloakPoints[i];
      const flutter = Math.sin(this.ambientTime * 11 + i * 1.4) * (1.5 + Math.abs(p.vx) * 0.012);
      const targetX = prev.x - p.facingDir * 7 - p.vx * 0.018;
      const targetY = prev.y + 8 - Math.min(8, Math.max(-6, p.vy * 0.012)) + flutter;
      pt.x += (targetX - pt.x) * Math.min(1, dt * 18);
      pt.y += (targetY - pt.y) * Math.min(1, dt * 18);
    }
  }

  private checkPlayerRectHitBoss(
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    dmg: number,
    postureDmg: number,
    heavy: boolean,
    isPogo: boolean
  ): boolean {
    const critMult = this.hasSkill('crimson_edge') && Math.random() < 0.18 ? 1.75 : 1;
    const scaledDmg = dmg * this.getBonusDamageMult() * critMult;
    let hitSomething = false;

    // 1. Check active room enemies
    if (this.hitEnemiesInRect(rx, ry, rw, rh, scaledDmg, heavy, isPogo)) {
      hitSomething = true;
      this.gainFocus(10);
    }

    // 2. Check breakable cracked walls, destructible props, levers, and guilt effigy
    if (this.worldMode) {
      if (this.hitWorldObjectsInRect(rx, ry, rw, rh, heavy)) {
        hitSomething = true;
      }
    }

    // 3. Check active boss
    const b = this.boss;
    if (this.bossActive && !b.dead) {
      const bx = b.x - b.w * 0.5;
      const by = b.y - b.h;
      if (rectsOverlap(rx, ry, rw, rh, bx, by, b.w, b.h)) {
        this.damageBoss(scaledDmg, postureDmg, heavy || critMult > 1);
        this.gainFocus(heavy ? 16 : 10);
        if (isPogo) {
          this.triggerPogoBounce(clamp(this.player.x, bx, bx + b.w), by + 12);
        } else if (this.player.slashDir === 'forward' && !this.hasCharm('steady_body')) {
          this.player.vx = -this.player.facingDir * (heavy ? 220 : 148);
        }
        hitSomething = true;
      }
    }
    return hitSomething;
  }

  private damageBoss(
    rawDmg: number,
    rawPosture: number,
    heavy: boolean,
    labelOverride?: string,
    fromRemotePeer = false
  ): void {
    const b = this.boss;
    if (b.dead || this.bossIntroActive) return;
    const staggerMult = (b.staggerTimer > 0 || b.faintTimer > 0) && !labelOverride ? (b.faintTimer > 0 ? 1.35 : 1.25) : 1;
    const ripostePerk = labelOverride && this.save.activePerks.includes('iron_riposte') ? 1.32 : 1;
    const parryPunishTriggered = !fromRemotePeer && !labelOverride && b.parryPunishTimer > 0 && rawDmg > 0;
    const punishMult = parryPunishTriggered ? 1.42 : 1;
    if (parryPunishTriggered) {
      b.parryPunishTimer = 0;
      const px = (this.player.x + b.x) * 0.5;
      const py = b.y - b.h * 0.52;
      this.spawnSparks(px, py, 24, '#7ce2ff', 130, 360, 100);
      this.spawnShockRing(px, py, 104, '#fde047', 4.5, 0.25);
    }
    const dmg =
      rawDmg <= 0
        ? 0
        : !fromRemotePeer && this.adminOneHitKill
          ? Math.max(b.hp, Math.round(rawDmg * staggerMult * ripostePerk * punishMult), 99999)
          : Math.round(rawDmg * staggerMult * ripostePerk * punishMult);
    const postureAdd = Math.max(0, Math.round(rawPosture + (parryPunishTriggered ? 16 : 0)));

    // Guest routes all damage/posture hits authoritatively to Host using a unique hitId
    if (this.coopRole === 'guest' && !fromRemotePeer && this.currentRoom) {
      if (dmg <= 0 && postureAdd <= 0) return;
      const hitId = this.nextHitId('g');
      this.recordSeenHitId(hitId);
      this.coopCallbacks.onBossHit?.({
        hitId,
        roomId: this.currentRoom.id,
        bossId: b.def.id,
        damage: dmg,
        posture: postureAdd,
        heavy,
        labelOverride,
      });
      if (dmg > 0) {
        b.hitFlash = 1;
        b.squashX = 1.09;
        b.squashY = 0.92;
        this.damageDealt += dmg;
        this.playerCombo += 1;
        this.comboDecayTimer = 2.4;
        const hitX = (this.player.x + b.x) * 0.5;
        const hitY = Math.min(this.player.y - 24, b.y - b.h * 0.45);
        this.spawnSparks(hitX, hitY, heavy ? 22 : 14, heavy ? '#f5c074' : '#f4f8fc', 110, heavy ? 340 : 250, 200);
        this.spawnShockRing(hitX, hitY, heavy ? 86 : 48, heavy ? '#f5b971' : '#e8f1f8', heavy ? 4.5 : 3, heavy ? 0.26 : 0.17);
        this.spawnDmgNumber(
          b.x,
          b.y - b.h - 14,
          labelOverride ? `${dmg}!` : `${dmg}`,
          labelOverride ? '#fbbf24' : heavy ? '#f5a641' : '#f1ebe2',
          labelOverride ? 1.48 : heavy ? 1.22 : 1
        );
        if (!labelOverride) {
          soundEngine.playHit(heavy);
          this.hitstopTimer = heavy ? 0.055 : 0.03;
        }
      }
      return;
    }

    // Host assigns & records a unique hitId for its own hits too and relays VFX to Guest
    if (this.coopRole === 'host' && !fromRemotePeer && this.currentRoom && (dmg > 0 || postureAdd > 0)) {
      const hostHitId = this.nextHitId('h');
      if (!this.recordSeenHitId(hostHitId)) return;
      this.coopCallbacks.onBossHit?.({
        hitId: hostHitId,
        roomId: this.currentRoom.id,
        bossId: b.def.id,
        damage: dmg,
        posture: postureAdd,
        heavy,
        labelOverride,
      });
    }

    if (dmg > 0) {
      b.hp = Math.max(0, b.hp - dmg);
      b.hitFlash = 1;
      b.squashX = 1.09;
      b.squashY = 0.92;
      this.damageDealt += dmg;
      if (!fromRemotePeer) {
        this.playerCombo += 1;
        this.comboDecayTimer = 2.4;
      }

      if (!fromRemotePeer && labelOverride && this.save.activePerks.includes('ember_leech')) {
        const heal = Math.round(this.player.maxHp * 0.08);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
        this.spawnDmgNumber(this.player.x, this.player.y - this.player.h - 10, `+${heal}`, '#7bd39c', 0.95);
      }
    }

    const postureMult = !fromRemotePeer && this.relic === 'wardens_iron' ? 1.3 : 1;
    if (b.staggerTimer <= 0 && !b.phaseTransitioning && postureAdd > 0) {
      b.posture = Math.min(b.maxPosture, b.posture + postureAdd * postureMult);
      b.postureDecayDelay = 3.2;
      if (b.posture >= b.maxPosture) {
        this.triggerBossStagger();
      }
    }

    if (dmg > 0) {
      const hitX = (this.player.x + b.x) * 0.5;
      const hitY = Math.min(this.player.y - 24, b.y - b.h * 0.45);
      this.spawnSparks(hitX, hitY, heavy ? 24 : 15, heavy ? '#f5c074' : '#f4f8fc', 110, heavy ? 340 : 250, 200);
      this.spawnShockRing(hitX, hitY, heavy ? 92 : 52, heavy ? '#f5b971' : '#e8f1f8', heavy ? 5 : 3, heavy ? 0.28 : 0.18);
      this.spawnDmgNumber(
        b.x,
        b.y - b.h - 14,
        labelOverride ? `${dmg}!` : `${dmg}`,
        fromRemotePeer ? '#7dd3fc' : labelOverride ? '#fbbf24' : heavy ? '#f5a641' : '#f1ebe2',
        labelOverride ? 1.48 : heavy ? 1.22 : 1
      );

      if (!labelOverride && !fromRemotePeer) {
        soundEngine.playHit(heavy);
        this.hitstopTimer = heavy ? 0.068 : 0.036;
        const knockX = b.x >= this.player.x ? 1 : -1;
        this.addShake(heavy ? 8.5 : 4.2, heavy ? 0.17 : 0.1, knockX, heavy ? 0.25 : 0);
        if (heavy) {
          triggerGamepadRumble(95, 0.35, 0.55);
        }
      }
    }

    if (b.phase === 1 && b.hp > 0 && b.hp <= b.maxHp * b.def.phaseTwoThreshold) {
      this.startPhaseTwo();
    }

    if (b.hp <= 0) {
      this.handleBossDefeat();
    } else if (this.coopRole === 'host') {
      this.coopCallbacks.onBossStateImmediate?.(this.getBossSyncState());
    }
  }

  private triggerBossStagger(): void {
    const b = this.boss;
    b.staggerTimer = 3.9;
    b.attack = null;
    b.vx = 0;
    b.vy = 0;
    b.y = GROUND_Y;
    b.grounded = true;
    b.squashX = 1.18;
    b.squashY = 0.8;
    soundEngine.playStagger();
    this.hitstopTimer = 0.088;
    this.addShake(11.5, 0.28, 0, 1);
    triggerGamepadRumble(160, 0.45, 0.72);
    this.spawnShockRing(b.x, b.y - b.h * 0.45, 132, '#fbbf24', 6, 0.36);
    this.spawnSparks(b.x, b.y - b.h * 0.5, 32, '#fbbf24', 100, 310, 120);
    this.pushNote('note_staggered', 'amber');
    if (this.coopRole === 'host' && this.currentRoom) {
      this.coopCallbacks.onBossEvent?.({
        kind: 'boss_stagger',
        roomId: this.currentRoom.id,
        bossId: b.def.id,
        boss: this.getBossSyncState(),
      });
    }
  }

  private startPhaseTwo(): void {
    const b = this.boss;
    b.phase = 2;
    b.phaseTransitioning = true;
    b.phaseTimer = 1.5;
    b.attack = null;
    b.staggerTimer = 0;
    b.posture = 0;
    b.vx = 0;
    this.hazards = [];
    soundEngine.playPhaseTransition();
    this.hitstopTimer = 0.095;
    this.addShake(13, 0.55);
    triggerGamepadRumble(240, 0.55, 0.85);
    this.flashScreen(b.def.accentHex, 0.3);
    this.spawnShockRing(b.x, b.y - b.h * 0.5, 220, b.def.accentHex, 7, 0.52);
    this.spawnShockRing(b.x, b.y - b.h * 0.5, 145, '#fff6df', 4.5, 0.34);
    this.bossBanner = {
      kind: 'phase2',
      bossId: b.def.id,
      tone: b.def.arenaTheme === 'frost' ? 'silver' : 'crimson',
    };
    this.bossBannerTimer = 2.4;
    this.spawnSparks(b.x, b.y - b.h * 0.5, 48, b.def.accentHex, 120, 390);
    if (this.coopRole === 'host' && this.currentRoom) {
      this.coopCallbacks.onBossEvent?.({
        kind: 'boss_phase',
        roomId: this.currentRoom.id,
        bossId: b.def.id,
        phase: 2,
        boss: this.getBossSyncState(),
      });
    }
  }

  private startBossIntro(resetTimer = true): void {
    const b = this.boss;
    if (!b || b.dead) return;
    const def = b.def;
    const style = def.introStyle ?? 'anvil_kneel';
    this.bossIntroActive = true;
    this.bossIntroTimer = 0;
    this.bossIntroApexPlayed = false;
    this.bossAntiCampTimer = 0;
    // Flagship film-grade intros breathe longer for dramatic tension
    this.bossIntroDuration =
      style === 'zenith_throne_eclipse' ||
      style === 'starscourge_gravity' ||
      style === 'scarlet_duelist_bloom' ||
      style === 'serpent_coil' ||
      style === 'feast_devour' ||
      style === 'throne_ascent' ||
      style === 'soul_harvest'
        ? 3.1
        : 2.55;
    b.attack = null;
    b.vx = 0;
    b.vy = 0;
    b.cooldown = 0.45;
    if (resetTimer) {
      this.bossBanner = null;
      this.bossBannerTimer = 0;
    }

    // Distinct opening staging & audio cue per unique introStyle
    switch (style) {
      case 'petal_descent':
      case 'scarlet_duelist_bloom':
        b.y = Math.max(this.roomCeilY + b.h + 18, GROUND_Y - (style === 'scarlet_duelist_bloom' ? 140 : 260));
        this.spawnSparks(b.x, b.y - b.h * 0.6, 26, def.accentHex, 60, 200);
        soundEngine.playPhaseTransition();
        break;
      case 'meteor_crater':
      case 'starscourge_gravity':
        b.y = Math.max(this.roomCeilY + b.h + 20, GROUND_Y - 290);
        this.spawnShockRing(b.x, GROUND_Y - 6, 120, style === 'starscourge_gravity' ? '#a855f7' : def.accentHex, 4, 0.5);
        soundEngine.playSwing(true);
        break;
      case 'serpent_coil':
      case 'lava_geyser':
        b.y = GROUND_Y + 75;
        this.spawnSparks(b.x, GROUND_Y - 12, 30, '#ff6b2b', 75, 220);
        soundEngine.playPhaseTransition();
        break;
      case 'feast_devour':
        b.squashX = 1.24;
        b.squashY = 0.7;
        this.spawnSparks(b.x, GROUND_Y - 24, 20, '#b91c1c', 70, 200);
        soundEngine.playBossSlam();
        break;
      case 'soul_harvest':
      case 'wisp_coalesce':
      case 'rime_chorus':
      case 'eclipse_tear':
      case 'seal_unbinding':
        this.spawnShockRing(b.x, b.y - b.h * 0.55, 165, def.accentHex, 4, 0.6);
        soundEngine.playParryGlint();
        break;
      case 'throne_ascent':
      case 'zenith_throne_eclipse':
        b.y = GROUND_Y;
        b.squashY = 0.84;
        this.spawnSparks(b.x, GROUND_Y - b.h * 0.5, 28, def.accentHex, 35, 130);
        soundEngine.playPhaseTransition();
        break;
      case 'chain_shatter':
      case 'monolith_crack':
      case 'bell_toll':
      case 'slag_forge':
        b.squashX = 1.12;
        b.squashY = 0.88;
        this.spawnShockRing(b.x, b.y - b.h * 0.45, 110, def.accentHex, 3.5, 0.5);
        soundEngine.playSwing(true);
        break;
      default:
        this.spawnShockRing(b.x, b.y - b.h * 0.45, 100, def.accentHex, 3, 0.46);
        soundEngine.playPhaseTransition();
        break;
    }
  }

  public skipBossIntro(): void {
    if (!this.bossIntroActive) return;
    this.bossIntroActive = false;
    this.bossIntroTimer = 0;
    if (this.boss && !this.boss.dead) {
      const targetY = this.boss.hoverOffset > 0 ? GROUND_Y - this.boss.hoverOffset : GROUND_Y;
      this.boss.y = Math.min(GROUND_Y, targetY);
      this.boss.vy = 0;
      this.boss.squashX = 1;
      this.boss.squashY = 1;
      this.boss.cooldown = 0.55;
    }
    if (this.coopRole === 'host' && this.currentRoom && this.boss) {
      this.coopCallbacks.onBossEvent?.({
        kind: 'boss_intro_skip',
        roomId: this.currentRoom.id,
        bossId: this.boss.def.id,
      });
    }
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    b.cloakPhase += dt * 3.5;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 5);
    if (b.parryPunishTimer > 0) b.parryPunishTimer = Math.max(0, b.parryPunishTimer - dt);

    if (b.dead) {
      b.deathTimer += dt;
      b.y = Math.min(GROUND_Y, b.y + 420 * dt);
      if (Math.random() < dt * 24) {
        this.spawnSparks(
          b.x + (Math.random() - 0.5) * b.w,
          b.y - Math.random() * b.h,
          2,
          b.def.accentHex,
          40,
          160
        );
      }
      return;
    }

    // Unique per-boss film-grade entrance sequence (30 non-repeating choreographies)
    if (this.bossIntroActive) {
      this.bossIntroTimer += dt;
      const p = clamp(this.bossIntroTimer / Math.max(0.1, this.bossIntroDuration), 0, 1);
      const style = b.def.introStyle ?? 'anvil_kneel';
      const target = this.getPrimaryBossTarget();
      const finalY = b.hoverOffset > 0 ? GROUND_Y - b.hoverOffset : GROUND_Y;

      // Facing direction turns dramatically mid-intro for feast/throne/forge styles
      if (style === 'feast_devour' && p < 0.56) {
        b.facingDir = target.x >= b.x ? -1 : 1;
      } else {
        b.facingDir = target.x >= b.x ? 1 : -1;
      }

      switch (style) {
        case 'petal_descent':
        case 'scarlet_duelist_bloom': {
          const startY = Math.max(this.roomCeilY + b.h + 18, GROUND_Y - (style === 'scarlet_duelist_bloom' ? 140 : 260));
          const eased = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3);
          b.y = startY + (finalY - startY) * eased;
          if (Math.random() < dt * 22) {
            this.spawnSparks(
              b.x + (Math.random() - 0.5) * 140,
              b.y - Math.random() * b.h * 1.3,
              1,
              style === 'scarlet_duelist_bloom' ? '#e11d48' : b.def.accentHex,
              30,
              120
            );
          }
          if (!this.bossIntroApexPlayed && p > 0.6) {
            this.bossIntroApexPlayed = true;
            this.spawnShockRing(b.x, b.y - b.h * 0.5, 220, style === 'scarlet_duelist_bloom' ? '#f43f5e' : b.def.accentHex, 5, 0.55);
            this.spawnSparks(b.x, b.y - b.h * 0.6, 36, style === 'scarlet_duelist_bloom' ? '#fda4af' : b.def.accentHex, 80, 290);
            this.addShake(8, 0.28);
            soundEngine.playParryGlint();
          }
          break;
        }
        case 'meteor_crater':
        case 'starscourge_gravity': {
          if (p < 0.38) {
            const dropT = p / 0.38;
            const startY = Math.max(this.roomCeilY + b.h + 20, GROUND_Y - 290);
            b.y = startY + (finalY - startY) * (dropT * dropT * dropT);
          } else {
            b.y = finalY;
            if (!this.bossIntroApexPlayed) {
              this.bossIntroApexPlayed = true;
              b.squashX = 1.42;
              b.squashY = 0.62;
              this.addShake(16, 0.48);
              this.spawnShockRing(b.x, GROUND_Y - 8, 260, style === 'starscourge_gravity' ? '#a855f7' : b.def.accentHex, 7, 0.58);
              this.spawnSparks(b.x, GROUND_Y - 6, 42, style === 'starscourge_gravity' ? '#c084fc' : b.def.particleColor, 100, 360, 360);
              soundEngine.playBossSlam();
            }
          }
          break;
        }
        case 'feast_devour': {
          b.y = finalY;
          if (p < 0.54) {
            // Hunched predator feasting tremor
            b.squashY = 0.72 + Math.sin(p * 34) * 0.04;
            b.squashX = 1.18 - Math.sin(p * 34) * 0.03;
            if (Math.random() < dt * 16) {
              this.spawnSparks(b.x + b.facingDir * 24, GROUND_Y - 20, 1, '#dc2626', 45, 165, 280);
            }
          } else if (!this.bossIntroApexPlayed) {
            this.bossIntroApexPlayed = true;
            b.squashX = 0.92;
            b.squashY = 1.18;
            this.addShake(11, 0.34);
            this.spawnShockRing(b.x, b.y - b.h * 0.55, 210, '#ef4444', 5, 0.5);
            this.spawnSparks(b.x, b.y - b.h * 0.7, 32, '#ef4444', 95, 310);
            soundEngine.playBossSlam();
          }
          break;
        }
        case 'soul_harvest':
        case 'wisp_coalesce': {
          b.y = finalY - Math.sin(p * Math.PI) * 26;
          if (Math.random() < dt * 24) {
            const ang = Math.random() * Math.PI * 2;
            const r = 180 * (1 - p * 0.65);
            this.spawnSparks(
              b.x + Math.cos(ang) * r,
              b.y - b.h * 0.55 + Math.sin(ang) * r * 0.55,
              1,
              b.def.accentHex,
              30,
              120
            );
          }
          if (!this.bossIntroApexPlayed && p > 0.62) {
            this.bossIntroApexPlayed = true;
            this.spawnShockRing(b.x, b.y - b.h * 0.55, 230, b.def.accentHex, 5.5, 0.55);
            this.addShake(9, 0.3);
            soundEngine.playParryGlint();
          }
          break;
        }
        case 'throne_ascent':
        case 'zenith_throne_eclipse': {
          b.y = finalY;
          const rise = clamp((p - 0.18) / 0.52, 0, 1);
          const eased = 1 - Math.pow(1 - rise, 3);
          b.squashY = 0.8 + eased * 0.2;
          if (Math.random() < dt * 20) {
            this.spawnSparks(b.x + (Math.random() - 0.5) * 190, GROUND_Y - Math.random() * 240, 1, b.def.accentHex, 20, 85);
          }
          if (!this.bossIntroApexPlayed && p > 0.66) {
            this.bossIntroApexPlayed = true;
            this.spawnShockRing(b.x, b.y - b.h * 0.65, style === 'zenith_throne_eclipse' ? 300 : 225, b.def.accentHex, 6.5, 0.62);
            this.spawnSparks(b.x, b.y - b.h * 0.6, 40, style === 'zenith_throne_eclipse' ? '#fbbf24' : b.def.accentHex, 90, 320);
            this.addShake(style === 'zenith_throne_eclipse' ? 14 : 9, 0.38);
            soundEngine.playPhaseTransition();
          }
          break;
        }
        case 'serpent_coil':
        case 'lava_geyser': {
          const eased = 1 - Math.pow(1 - Math.min(1, p * 1.18), 2.5);
          b.y = GROUND_Y + 75 + (finalY - (GROUND_Y + 75)) * eased;
          if (Math.random() < dt * 24) {
            this.spawnSparks(b.x + (Math.random() - 0.5) * 120, GROUND_Y - 12, 2, '#ff6b2b', 60, 260, 200);
          }
          if (!this.bossIntroApexPlayed && p > 0.56) {
            this.bossIntroApexPlayed = true;
            this.spawnShockRing(b.x, GROUND_Y - 12, 250, '#ff6b2b', 6, 0.55);
            this.addShake(13, 0.38);
            soundEngine.playBossSlam();
          }
          break;
        }
        case 'chain_shatter':
        case 'monolith_crack':
        case 'prism_shatter':
        case 'seal_unbinding': {
          b.y = finalY;
          if (p < 0.5) {
            b.squashX = 0.94 + Math.sin(p * 42) * 0.03;
          } else if (!this.bossIntroApexPlayed) {
            this.bossIntroApexPlayed = true;
            b.squashX = 1.24;
            b.squashY = 0.86;
            this.addShake(12, 0.36);
            this.spawnShockRing(b.x, b.y - b.h * 0.5, 240, b.def.accentHex, 6, 0.5);
            this.spawnSparks(b.x, b.y - b.h * 0.5, 42, b.def.accentHex, 140, 390, 260);
            soundEngine.playBossSlam();
          }
          break;
        }
        case 'bell_toll': {
          b.y = finalY;
          if (!this.bossIntroApexPlayed && p > 0.48) {
            this.bossIntroApexPlayed = true;
            this.spawnShockRing(b.x, b.y - b.h * 0.65, 260, b.def.accentHex, 5.5, 0.65);
            this.spawnShockRing(b.x, b.y - b.h * 0.65, 165, '#fef08a', 3.5, 0.45);
            this.addShake(11, 0.35);
            soundEngine.playPhaseTransition();
          }
          break;
        }
        case 'shadow_blink': {
          b.y = finalY;
          const flick = Math.floor(p * 7) % 2 === 0;
          b.hitFlash = flick && p < 0.62 ? 0.55 : 0;
          if (!this.bossIntroApexPlayed && p > 0.64) {
            this.bossIntroApexPlayed = true;
            this.spawnShockRing(b.x, b.y - b.h * 0.5, 190, b.def.accentHex, 4.5, 0.42);
            soundEngine.playParryGlint();
          }
          break;
        }
        case 'blizzard_prowl':
        case 'oath_salute':
        case 'orbital_blades':
        case 'eclipse_tear':
        case 'whip_spiral':
        case 'thorn_crown':
        case 'slag_forge':
        case 'gilded_anvil':
        case 'clockwork_boot':
        case 'bloom_cocoon':
        case 'rime_chorus':
        case 'whiteout_crown':
        case 'anvil_kneel':
        default: {
          b.y = finalY - (p > 0.22 && p < 0.58 ? Math.sin(((p - 0.22) / 0.36) * Math.PI) * 32 : 0);
          if (Math.random() < dt * 16) {
            this.spawnSparks(b.x + (Math.random() - 0.5) * 90, b.y - Math.random() * b.h, 1, b.def.accentHex, 40, 160);
          }
          if (!this.bossIntroApexPlayed && p > 0.54) {
            this.bossIntroApexPlayed = true;
            this.spawnShockRing(b.x, b.y - b.h * 0.52, 200, b.def.accentHex, 4.8, 0.48);
            this.addShake(8, 0.26);
            soundEngine.playParryGlint();
          }
          break;
        }
      }

      b.squashX += (1 - b.squashX) * Math.min(1, dt * 8);
      b.squashY += (1 - b.squashY) * Math.min(1, dt * 8);
      if (this.bossIntroTimer >= this.bossIntroDuration) {
        this.bossIntroActive = false;
        this.bossIntroTimer = 0;
        b.y = finalY;
        b.cooldown = 0.48;
      }
      return;
    }

    if (b.postureDecayDelay > 0) {
      b.postureDecayDelay -= dt;
    } else if (b.staggerTimer <= 0 && b.posture > 0) {
      b.posture = Math.max(0, b.posture - 10 * dt);
    }

    if (b.faintTimer > 0) {
      b.faintTimer -= dt;
      b.vx *= Math.pow(0.05, dt);
      b.y = Math.min(GROUND_Y, b.y + GRAVITY * dt);
      if (b.faintTimer <= 0) {
        b.faintTimer = 0;
        b.daze = 0;
        b.cooldown = 0.55;
        b.hitFlash = 0.6;
        this.spawnShockRing(b.x, b.y - b.h * 0.5, 92, '#bef264', 3.5, 0.28);
      }
      return;
    } else if (b.daze > 0 && !b.phaseTransitioning) {
      b.daze = Math.max(0, b.daze - 5.5 * dt);
    }

    if (b.phaseTransitioning) {
      b.phaseTimer -= dt;
      b.vx *= Math.pow(0.05, dt);
      const targetY = GROUND_Y - b.hoverOffset;
      b.y += (targetY - b.y) * Math.min(1, dt * 6);
      if (b.phaseTimer <= 0) {
        b.phaseTransitioning = false;
        b.cooldown = 0.35;
      }
      return;
    }

    if (b.staggerTimer > 0) {
      b.staggerTimer -= dt;
      b.y = Math.min(GROUND_Y, b.y + GRAVITY * dt);
      if (b.staggerTimer <= 0) {
        b.posture = 0;
        b.cooldown = 0.5;
        b.hitFlash = 0.85;
        this.spawnShockRing(b.x, b.y - b.h * 0.45, 110, b.def.accentHex, 4.5, 0.32);
        this.spawnSparks(b.x, b.y - b.h * 0.48, 22, b.def.accentHex, 90, 260, 80);
      }
      return;
    }

    if (!this.hasAnyAliveFighterInRoom()) {
      b.attack = null;
      return;
    }

    // Anti-camp vertical awareness: punish prolonged platform camping with a fairly telegraphed vertical pillar
    const activeTarget = this.getPrimaryBossTarget();
    const targetElev = GROUND_Y - activeTarget.y;
    if (targetElev > 64) {
      this.bossAntiCampTimer += dt;
      if (this.bossAntiCampTimer >= (b.phase === 2 ? 2.5 : 3.2)) {
        this.bossAntiCampTimer = 0;
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'pillar',
          x: clamp(activeTarget.x, this.roomLeft + 52, this.roomRight - 52),
          y: GROUND_Y,
          vx: 0,
          vy: 0,
          w: 54,
          h: Math.abs(this.roomCeilY - GROUND_Y),
          radius: 27,
          maxRadius: 27,
          life: 1.28,
          maxLife: 1.28,
          warmup: 0.82,
          warmupMax: 0.82,
          damage: Math.round(24 * b.def.damageScale),
          color: b.def.accentHex,
          hitPlayer: false,
        });
        soundEngine.playParryGlint();
      }
    } else {
      this.bossAntiCampTimer = Math.max(0, this.bossAntiCampTimer - dt * 1.4);
    }

    if (b.attack) {
      this.updateBossAttack(dt);
    } else {
      const target = activeTarget;
      const dx = target.x - b.x;
      const absDx = Math.abs(dx);
      b.facingDir = dx >= 0 ? 1 : -1;

      const baseSpd =
        b.def.silhouette === 'valkyrie' || b.def.silhouette === 'beast'
          ? 185
          : b.def.silhouette === 'golem'
            ? 105
            : 142;
      const spd = baseSpd * (b.phase === 2 ? 1.18 : 1);

      if (absDx > b.w * 0.5 + 145) {
        b.vx += (b.facingDir * spd - b.vx) * Math.min(1, dt * 6);
      } else if (absDx < 85) {
        b.vx += (-b.facingDir * spd * 0.55 - b.vx) * Math.min(1, dt * 6);
      } else {
        b.vx *= Math.pow(0.05, dt);
      }

      if (b.hoverOffset > 0) {
        // Track elevated players vertically so flying bosses never leave upper platforms unchallenged
        const desiredHoverY = Math.max(
          this.roomCeilY + b.h + 24,
          Math.min(GROUND_Y - b.hoverOffset, target.y - 12)
        );
        const hoverY = desiredHoverY + Math.sin(this.ambientTime * 3.1) * 14;
        b.y += (hoverY - b.y) * Math.min(1, dt * 5);
        b.vy = 0;
      } else {
        b.vy = Math.min(MAX_FALL_SPEED, b.vy + GRAVITY * dt);
        b.y += b.vy * dt;
        if (b.y >= GROUND_Y) {
          b.y = GROUND_Y;
          b.vy = 0;
          b.grounded = true;
        }
      }

      b.cooldown -= dt;
      if (b.cooldown <= 0) {
        this.chooseBossAttack(b.facingDir);
      }
    }

    // Integrate horizontal & wall clamp
    b.x += b.vx * dt;
    const hw = b.w * 0.5;
    if (b.x - hw < this.roomLeft + 14) {
      b.x = this.roomLeft + 14 + hw;
      if (b.attack && (b.attack.type === 'charge' || b.attack.type === 'lunge' || b.attack.type === 'triple_lunge')) {
        b.vx = 0;
      }
    } else if (b.x + hw > this.roomRight - 14) {
      b.x = this.roomRight - 14 - hw;
      if (b.attack && (b.attack.type === 'charge' || b.attack.type === 'lunge' || b.attack.type === 'triple_lunge')) {
        b.vx = 0;
      }
    }

    // Floor & ceiling clamps
    if (b.y > GROUND_Y) {
      b.y = GROUND_Y;
      b.vy = 0;
      b.grounded = true;
    }
    if (b.y - b.h < this.roomCeilY + 18) {
      b.y = this.roomCeilY + 18 + b.h;
      b.vy = Math.max(0, b.vy);
    }
  }

  private chooseBossAttack(facingDir: 1 | -1): void {
    const b = this.boss;
    const diff = getDifficultyConfig(this.save.difficulty);
    const p2 = b.phase === 2;
    const s = b.def.speedScale * (p2 ? 1.14 : 1) * diff.aggressionMult;
    const dmgScale = b.def.damageScale * diff.damageMult;
    const windupMult = diff.telegraphMult;

    const target = this.getPrimaryBossTarget();
    const elevDiff = GROUND_Y - target.y;
    const pool = p2 ? b.def.phase2Moves : b.def.phase1Moves;
    const filtered = pool.filter((m) => m !== b.lastMove);
    const baseCandidates = filtered.length > 0 ? filtered : pool;

    // Anti-cheese elevation awareness: prioritize vertical/aerial/ranged moves when player climbs upper platforms
    const antiAirSet = new Set<BossMoveId>([
      'slam',
      'blink_strike',
      'fire_wave',
      'cinder_rain',
      'judgment_lance',
      'ember_spiral',
      'shock_cross',
      'magma_lob',
      'molten_beam',
    ]);
    const antiAirPool =
      elevDiff > 56 ? baseCandidates.filter((m) => antiAirSet.has(m)) : [];
    const candidates =
      antiAirPool.length > 0 && Math.random() < 0.78 ? antiAirPool : baseCandidates;
    const choice = candidates[Math.floor(Math.random() * candidates.length)] ?? 'cleave';
    b.lastMove = choice;
    b.vx = 0;
    const base: BossAttack = {
      type: choice,
      phase: 'windup',
      timer: 0,
      windup: (0.72 / s) * windupMult,
      active: 0.22,
      recover: 0.74 / s,
      facingDir,
      rangeX: b.w * 0.5 + 125,
      rangeY: b.h * 0.92,
      innerRadius: 0,
      damage: 26 * dmgScale,
      parryable: false,
      hitApplied: false,
      glintPlayed: false,
      comboLeft: 0,
      targetX: target.x,
      targetY: target.y,
      dashVx: 0,
      beamAngle: facingDir === 1 ? 0 : Math.PI,
      sweepDir: 1,
      spawnedSub: false,
      jumpApplied: false,
    };

    switch (choice) {
      case 'cleave':
        base.windup = 0.68 / s;
        base.rangeX = b.w * 0.5 + 128;
        base.rangeY = b.h * 0.95;
        base.damage = 28 * dmgScale;
        base.parryable = true;
        break;
      case 'triple_combo':
        base.windup = 0.6 / s;
        base.rangeX = b.w * 0.5 + 132;
        base.damage = 24 * dmgScale;
        base.parryable = true;
        base.comboLeft = 2;
        break;
      case 'slam':
        base.windup = 0.86 / s;
        base.active = 0.34;
        base.recover = 0.88 / s;
        base.rangeX = 128;
        base.damage = 36 * dmgScale;
        break;
      case 'charge':
        base.windup = 0.72 / s;
        base.active = 0.56;
        base.recover = 0.86 / s;
        base.dashVx = facingDir * 640;
        base.damage = 32 * dmgScale;
        base.parryable = true;
        break;
      case 'fire_wave':
        base.windup = 0.68 / s;
        base.damage = 22 * dmgScale;
        break;
      case 'lunge':
        base.windup = 0.54 / s;
        base.active = 0.36;
        base.recover = 0.64 / s;
        base.dashVx = facingDir * 720;
        base.damage = 26 * dmgScale;
        base.parryable = true;
        break;
      case 'triple_lunge':
        base.windup = 0.5 / s;
        base.active = 0.28;
        base.recover = 0.76 / s;
        base.dashVx = facingDir * 700;
        base.damage = 24 * dmgScale;
        base.parryable = true;
        base.comboLeft = 2;
        break;
      case 'flurry':
        base.windup = 0.58 / s;
        base.active = 0.36;
        base.rangeX = b.w * 0.5 + 94;
        base.damage = 20 * dmgScale;
        base.parryable = true;
        base.comboLeft = 1;
        break;
      case 'boomerang':
        base.windup = 0.6 / s;
        base.damage = 22 * dmgScale;
        break;
      case 'blink_strike':
        base.windup = 0.62 / s;
        base.rangeX = b.w * 0.5 + 118;
        base.damage = 28 * dmgScale;
        base.parryable = true;
        break;
      case 'frost_ring':
        base.windup = 0.66 / s;
        base.damage = 26 * dmgScale;
        break;
      case 'judgment_lance':
        base.windup = 0.66 / s;
        base.damage = 28 * dmgScale;
        break;
      case 'fist_slam':
        base.windup = 0.78 / s;
        base.rangeX = b.w * 0.5 + 135;
        base.damage = 34 * dmgScale;
        base.parryable = true;
        break;
      case 'chain_cleave':
        base.windup = 0.84 / s;
        base.active = 0.28;
        base.rangeX = b.w * 0.5 + 150;
        base.rangeY = b.h * 1.15;
        base.damage = 36 * dmgScale;
        break;
      case 'magma_lob':
        base.windup = 0.72 / s;
        base.damage = 16 * dmgScale;
        break;
      case 'supernova':
        base.windup = 1.14 / s;
        base.active = 0.32;
        base.recover = 1.02 / s;
        base.innerRadius = 115;
        base.rangeX = 320;
        base.damage = 42 * dmgScale;
        break;
      case 'molten_beam':
        base.windup = 0.88 / s;
        base.active = 1.1;
        base.recover = 0.8 / s;
        base.rangeX = 680;
        base.beamAngle = facingDir === 1 ? -0.35 : Math.PI + 0.35;
        base.sweepDir = facingDir;
        base.damage = 24 * dmgScale;
        break;
      case 'cinder_rain':
        base.windup = 0.68 / s;
        base.damage = 30 * dmgScale;
        break;
      case 'shock_cross':
        base.windup = 0.76 / s;
        base.damage = 26 * dmgScale;
        break;
      case 'ember_spiral':
        base.windup = 0.72 / s;
        base.damage = 22 * dmgScale;
        break;
      case 'abyss_vortex':
        base.windup = 1.02 / s;
        base.active = 0.28;
        base.recover = 0.86 / s;
        base.rangeX = 180;
        base.damage = 38 * dmgScale;
        break;
    }

    // Unblockable Red-Glint Attacks on select bosses forcing jump, crawl/slide, or directional dash counters
    const unblockableMap: Partial<
      Record<BossId, { move: BossMoveId; hint: 'jump' | 'slide' | 'dash'; phase2Only?: boolean }>
    > = {
      warden: { move: 'slam', hint: 'jump', phase2Only: false },
      gravemaw: { move: 'charge', hint: 'slide', phase2Only: false },
      catacomb: { move: 'shock_cross', hint: 'dash', phase2Only: false },
      frostfang: { move: 'triple_lunge', hint: 'slide', phase2Only: false },
      glacier: { move: 'fist_slam', hint: 'jump', phase2Only: false },
      wintersire: { move: 'molten_beam', hint: 'jump', phase2Only: true },
      smelter: { move: 'chain_cleave', hint: 'jump', phase2Only: false },
      crucible: { move: 'fist_slam', hint: 'dash', phase2Only: false },
      anvilemp: { move: 'molten_beam', hint: 'dash', phase2Only: true },
      bleedmoon: { move: 'abyss_vortex', hint: 'dash', phase2Only: false },
      sunbreaker: { move: 'molten_beam', hint: 'jump', phase2Only: false },
      dreadwyrm: { move: 'charge', hint: 'slide', phase2Only: false },
      cinderlord: { move: 'supernova', hint: 'jump', phase2Only: true },
    };

    const unblockableRule = unblockableMap[b.def.id];
    if (unblockableRule && unblockableRule.move === choice && (!unblockableRule.phase2Only || b.phase === 2)) {
      base.unblockable = true;
      base.parryable = false;
      base.counterHint = unblockableRule.hint;
      base.damage = Math.round(base.damage * 1.25);
    }

    b.attack = base;
    if (this.coopRole === 'host' && this.currentRoom) {
      this.coopCallbacks.onBossEvent?.({
        kind: 'boss_attack',
        roomId: this.currentRoom.id,
        bossId: b.def.id,
        attackType: choice,
        boss: this.getBossSyncState(),
      });
    }
  }

  private updateBossAttack(dt: number): void {
    const b = this.boss;
    const atk = b.attack!;
    atk.timer += dt;

    if (atk.phase === 'windup') {
      if (atk.unblockable) {
        this.bossUnblockableWarning = true;
        this.bossCounterHint = atk.counterHint;
        if (!atk.redGlintPlayed && atk.timer >= atk.windup - 0.35) {
          atk.redGlintPlayed = true;
          soundEngine.playBlock();
          this.addShake(4, 0.16);
          this.spawnSparks(b.x, b.y - b.h * 0.9, 14, '#ef4444', 70, 240, 80);
        }
      } else {
        this.bossUnblockableWarning = false;
        this.bossCounterHint = undefined;
      }

      if (atk.timer < atk.windup * 0.55 && atk.type !== 'charge' && atk.type !== 'molten_beam') {
        const target = this.getPrimaryBossTarget();
        const dir = (target.x >= b.x ? 1 : -1) as 1 | -1;
        atk.facingDir = dir;
        b.facingDir = dir;
        atk.targetX = target.x;
        atk.targetY = target.y;
        if (atk.type === 'lunge' || atk.type === 'triple_lunge') {
          atk.dashVx = dir * Math.abs(atk.dashVx);
        }
      }

      // Gravity pull horizontally during abyss_vortex windup
      if (atk.type === 'abyss_vortex' && this.player.state !== 'dash') {
        const pullDir = b.x >= this.player.x ? 1 : -1;
        this.player.x = clamp(this.player.x + pullDir * 120 * dt, ARENA_LEFT + 20, ARENA_RIGHT - 20);
      }

      // Leap higher when player is perched on elevated platforms during slam telegraph
      if (atk.type === 'slam' && !atk.jumpApplied && atk.timer >= atk.windup * 0.25) {
        atk.jumpApplied = true;
        const elev = Math.max(0, GROUND_Y - atk.targetY);
        b.vy = -Math.max(660, Math.min(920, 620 + elev * 1.45));
        b.grounded = false;
        b.vx = clamp((atk.targetX - b.x) * 1.55, -420, 420);
      }
      if (atk.type === 'slam' && atk.jumpApplied && b.y < GROUND_Y) {
        b.vy += GRAVITY * 0.85 * dt;
        b.y += b.vy * dt;
      }

      // Blink teleport directly onto the player's platform elevation
      if (atk.type === 'blink_strike' && !atk.spawnedSub && atk.timer >= atk.windup * 0.42) {
        atk.spawnedSub = true;
        this.spawnSparks(b.x, b.y - b.h * 0.5, 18, b.def.particleColor, 60, 220);
        const offsetDir = this.player.x > 0 ? -1 : 1;
        b.x = clamp(this.player.x + offsetDir * 105, this.roomLeft + 60, this.roomRight - 60);
        b.y = Math.max(this.roomCeilY + b.h + 18, Math.min(GROUND_Y - b.hoverOffset, this.player.y));
        atk.facingDir = (this.player.x >= b.x ? 1 : -1) as 1 | -1;
        b.facingDir = atk.facingDir;
        this.spawnSparks(b.x, b.y - b.h * 0.5, 18, '#ffffff', 70, 240);
      }

      if (atk.parryable && !atk.glintPlayed && atk.timer >= atk.windup - 0.25) {
        atk.glintPlayed = true;
        soundEngine.playParryGlint();
      }

      if (atk.timer >= atk.windup) {
        atk.phase = 'active';
        atk.timer = 0;
        atk.hitApplied = false;
        this.onBossAttackStart(atk);
      }
    } else if (atk.phase === 'active') {
      if (atk.type === 'charge' || atk.type === 'lunge' || atk.type === 'triple_lunge') {
        b.vx = atk.dashVx;
        if (Math.random() < dt * 28) {
          this.afterimages.push({
            x: b.x,
            y: b.y,
            facingDir: b.facingDir,
            life: 0.2,
            maxLife: 0.2,
            color: b.def.accentHex,
            w: b.w,
            h: b.h,
            isBoss: true,
          });
        }
        if (!atk.hitApplied && this.playerOverlapsRect(b.x - b.w * 0.56, b.y - b.h, b.w * 1.12, b.h)) {
          atk.hitApplied = true;
          this.resolveBossHitPlayer(atk.damage, atk.parryable, b.facingDir, atk.unblockable, atk.counterHint);
        }
      } else if (atk.type === 'slam') {
        if (b.y < GROUND_Y) {
          b.vy += GRAVITY * 1.8 * dt;
          b.y += b.vy * dt;
          if (b.y >= GROUND_Y) {
            b.y = GROUND_Y;
            b.vy = 0;
            b.vx = 0;
            b.grounded = true;
            this.triggerBossSlamImpact(atk.damage);
          }
        }
      } else if (atk.type === 'molten_beam') {
        atk.beamAngle += atk.sweepDir * 0.72 * dt;
        // Beam hitbox sampled along ray
        if (!atk.hitApplied) {
          const ox = b.x;
          const oy = b.y - b.h * 0.58;
          const px = this.player.x;
          const py = this.player.y - this.player.h * 0.5;
          const dx = px - ox;
          const dy = py - oy;
          const proj = dx * Math.cos(atk.beamAngle) + dy * Math.sin(atk.beamAngle);
          const perp = Math.abs(-dx * Math.sin(atk.beamAngle) + dy * Math.cos(atk.beamAngle));
          if (proj > 20 && proj < atk.rangeX && perp < 30) {
            atk.hitApplied = true;
            this.resolveBossHitPlayer(atk.damage, false, b.facingDir, atk.unblockable, atk.counterHint);
          }
        }
      }

      if (atk.timer >= atk.active) {
        b.vx = 0;
        if (atk.comboLeft > 0) {
          atk.comboLeft -= 1;
          atk.phase = 'windup';
          atk.timer = 0;
          atk.glintPlayed = false;
          const dir = (this.player.x >= b.x ? 1 : -1) as 1 | -1;
          atk.facingDir = dir;
          b.facingDir = dir;
          if (atk.type === 'triple_combo' && atk.comboLeft === 0) {
            atk.type = 'slam';
            atk.windup = 0.68;
            atk.active = 0.34;
            atk.parryable = false;
            atk.jumpApplied = false;
            atk.damage = 38 * b.def.damageScale;
          } else {
            atk.windup = 0.42;
            if (atk.type === 'triple_lunge') atk.dashVx = dir * Math.abs(atk.dashVx);
          }
          return;
        }
        atk.phase = 'recover';
        atk.timer = 0;
      }
    } else if (atk.phase === 'recover') {
      b.vx *= Math.pow(0.04, dt);
      if (b.hoverOffset > 0) {
        const hoverY = GROUND_Y - b.hoverOffset;
        b.y += (hoverY - b.y) * Math.min(1, dt * 6);
      }
      if (atk.timer >= atk.recover) {
        b.attack = null;
        const tierFactor = Math.max(0.58, 1 - (b.def.tier - 1) * 0.08);
        b.cooldown = ((b.phase === 2 ? 0.38 : 0.68) + Math.random() * 0.34) * tierFactor;
      }
    }
  }

  private triggerBossSlamImpact(damage: number): void {
    const b = this.boss;
    soundEngine.playBossSlam();
    this.addShake(12, 0.3);
    b.squashX = 1.3;
    b.squashY = 0.72;
    this.spawnSparks(b.x, GROUND_Y - 6, 26, b.def.particleColor, 100, 320, 420);
    // Two expanding ground shockwaves traveling left and right
    for (const dir of [-1, 1] as const) {
      this.hazards.push({
        id: this.nextHazardId++,
        kind: 'shock',
        x: b.x + dir * (b.w * 0.55),
        y: GROUND_Y - 38,
        vx: dir * 340,
        vy: 0,
        w: 34,
        h: 76,
        radius: 26,
        maxRadius: 26,
        life: 1.5,
        maxLife: 1.5,
        warmup: 0,
        damage,
        color: b.def.accentHex,
        hitPlayer: false,
        pogoable: true,
      });
    }
    const target = this.getPrimaryBossTarget();
    if (GROUND_Y - target.y > 60) {
      this.hazards.push({
        id: this.nextHazardId++,
        kind: 'pillar',
        x: clamp(target.x, this.roomLeft + 55, this.roomRight - 55),
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        w: 52,
        h: Math.abs(this.roomCeilY - GROUND_Y),
        radius: 26,
        maxRadius: 26,
        life: 1.12,
        maxLife: 1.12,
        warmup: 0.7,
        warmupMax: 0.7,
        damage: Math.round(damage * 0.85),
        color: b.def.accentHex,
        hitPlayer: false,
      });
    }
  }

  private onBossAttackStart(atk: BossAttack): void {
    const b = this.boss;
    const fxColor = b.def.particleColor;
    const dir = atk.facingDir;

    if (
      atk.type === 'cleave' ||
      atk.type === 'triple_combo' ||
      atk.type === 'blink_strike' ||
      atk.type === 'fist_slam' ||
      atk.type === 'chain_cleave'
    ) {
      soundEngine.playSwing(true);
      b.vx = dir * 130;
      const hx = dir === 1 ? b.x - 10 : b.x + 10 - atk.rangeX;
      const hy = b.y - atk.rangeY - 8;
      this.slashes.push({
        x: b.x + dir * (b.w * 0.45),
        y: b.y - b.h * 0.48,
        facingDir: dir,
        dir: 'boss_arc',
        radius: atk.rangeX * 0.78,
        life: 0.24,
        maxLife: 0.24,
        color: b.phase === 2 || atk.type === 'chain_cleave' ? b.def.accentHex : '#e6dfd4',
        coreColor: '#ffffff',
      });
      if (this.playerOverlapsRect(hx, hy, atk.rangeX, atk.rangeY + 12)) {
        this.resolveBossHitPlayer(atk.damage, atk.parryable, dir, atk.unblockable, atk.counterHint);
      }
    } else if (atk.type === 'flurry') {
      soundEngine.playSwing(true);
      this.slashes.push({
        x: b.x,
        y: b.y - b.h * 0.5,
        facingDir: dir,
        dir: 'boss_ring',
        radius: atk.rangeX,
        life: 0.25,
        maxLife: 0.25,
        color: fxColor,
        coreColor: '#ffffff',
      });
      if (this.playerOverlapsRect(b.x - atk.rangeX, b.y - b.h - 28, atk.rangeX * 2, b.h + 40)) {
        this.resolveBossHitPlayer(atk.damage, atk.parryable, dir, atk.unblockable, atk.counterHint);
      }
    } else if (atk.type === 'slam') {
      if (b.grounded) {
        this.triggerBossSlamImpact(atk.damage);
      }
    } else if (atk.type === 'supernova') {
      soundEngine.playBossSlam();
      this.addShake(15, 0.42);
      this.spawnSparks(b.x, b.y - b.h * 0.5, 42, fxColor, 140, 380);
      const dx = Math.abs(this.player.x - b.x);
      if (dx >= atk.innerRadius && dx <= atk.rangeX) {
        this.resolveBossHitPlayer(atk.damage, false, this.player.x >= b.x ? 1 : -1, atk.unblockable, atk.counterHint);
      }
    } else if (atk.type === 'abyss_vortex') {
      soundEngine.playBossSlam();
      this.addShake(12, 0.3);
      this.spawnSparks(b.x, b.y - b.h * 0.5, 34, b.def.accentHex, 120, 320);
      if (Math.abs(this.player.x - b.x) <= atk.rangeX && Math.abs((this.player.y - 26) - (b.y - b.h * 0.5)) <= 130) {
        this.resolveBossHitPlayer(atk.damage, false, this.player.x >= b.x ? 1 : -1, atk.unblockable, atk.counterHint);
      }
    } else if (atk.type === 'fire_wave') {
      soundEngine.playBossSlam();
      // Low, mid, and high wave lanes plus an extra lane matched to elevated players
      const waveOffsets = [26, 78, 134];
      const elevOffset = Math.round(GROUND_Y - this.getPrimaryBossTarget().y + 24);
      if (elevOffset > 152) waveOffsets.push(Math.min(340, elevOffset));
      for (const hOff of waveOffsets) {
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'wave',
          x: b.x + dir * (b.w * 0.5 + 14),
          y: GROUND_Y - hOff,
          vx: dir * 355,
          vy: 0,
          w: 36,
          h: 22,
          radius: 16,
          maxRadius: 16,
          life: 2.6,
          maxLife: 2.6,
          warmup: 0,
          damage: atk.damage,
          color: fxColor,
          hitPlayer: false,
          pogoable: true,
        });
      }
    } else if (atk.type === 'shock_cross') {
      soundEngine.playBossSlam();
      this.addShake(8, 0.2);
      const cy = b.y - b.h * 0.52;
      const dirs = [
        { vx: 320, vy: 0 },
        { vx: -320, vy: 0 },
        { vx: 220, vy: -220 },
        { vx: -220, vy: -220 },
      ];
      for (const v of dirs) {
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'bolt',
          x: b.x,
          y: cy,
          vx: v.vx,
          vy: v.vy,
          w: 28,
          h: 28,
          radius: 14,
          maxRadius: 14,
          life: 2.2,
          maxLife: 2.2,
          warmup: 0,
          damage: atk.damage,
          color: b.def.accentHex,
          hitPlayer: false,
          pogoable: true,
        });
      }
    } else if (atk.type === 'ember_spiral') {
      soundEngine.playPhaseTransition();
      const count = b.phase === 2 ? 7 : 5;
      const cy = b.y - b.h * 0.55;
      for (let i = 0; i < count; i++) {
        const a = -Math.PI + (i / (count - 1)) * Math.PI;
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'bolt',
          x: b.x,
          y: cy,
          vx: Math.cos(a) * 255,
          vy: Math.sin(a) * 255,
          w: 24,
          h: 24,
          radius: 12,
          maxRadius: 12,
          life: 2.8,
          maxLife: 2.8,
          warmup: 0,
          damage: atk.damage,
          color: fxColor,
          hitPlayer: false,
          pogoable: true,
        });
      }
    } else if (atk.type === 'boomerang') {
      soundEngine.playSwing(true);
      this.hazards.push({
        id: this.nextHazardId++,
        kind: 'boomerang',
        x: b.x + dir * (b.w * 0.5 + 16),
        y: Math.min(GROUND_Y - 46, this.player.y - 34),
        vx: dir * 480,
        vy: 0,
        w: 44,
        h: 44,
        radius: 22,
        maxRadius: 22,
        life: 2.1,
        maxLife: 2.1,
        warmup: 0,
        damage: atk.damage,
        color: fxColor,
        hitPlayer: false,
        pogoable: true,
        returnTime: 0.78,
      });
    } else if (atk.type === 'frost_ring') {
      soundEngine.playBossSlam();
      this.hazards.push({
        id: this.nextHazardId++,
        kind: 'ring',
        x: b.x,
        y: b.y - b.h * 0.45,
        vx: 0,
        vy: 0,
        w: 0,
        h: 0,
        radius: 36,
        maxRadius: 430,
        life: 1.45,
        maxLife: 1.45,
        warmup: 0,
        damage: atk.damage,
        color: b.def.accentHex,
        hitPlayer: false,
      });
    } else if (atk.type === 'judgment_lance') {
      soundEngine.playSwing(false);
      const t = this.getPrimaryBossTarget();
      const positions = [t.x, t.x - 165, t.x + 165];
      positions.forEach((tx, i) => {
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'pillar',
          x: clamp(tx, this.roomLeft + 55, this.roomRight - 55),
          y: GROUND_Y,
          vx: 0,
          vy: 0,
          w: 58,
          h: Math.abs(this.roomCeilY - GROUND_Y),
          radius: 29,
          maxRadius: 29,
          life: 1.15 + i * 0.14,
          maxLife: 1.15 + i * 0.14,
          warmup: 0.76 + i * 0.14,
          warmupMax: 0.76 + i * 0.14,
          damage: atk.damage,
          color: fxColor,
          hitPlayer: false,
        });
      });
    } else if (atk.type === 'magma_lob') {
      soundEngine.playBossSlam();
      const t = this.getPrimaryBossTarget();
      const poolY = GROUND_Y - t.y > 48 ? Math.max(this.roomCeilY + 80, t.y - 6) : GROUND_Y - 8;
      for (let i = 0; i < 3; i++) {
        const tx = clamp(t.x + (i - 1) * 145, this.roomLeft + 70, this.roomRight - 70);
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'pool',
          x: tx,
          y: poolY,
          vx: 0,
          vy: 0,
          w: 112,
          h: 22,
          radius: 56,
          maxRadius: 56,
          life: 4.4,
          maxLife: 4.4,
          warmup: 0.55,
          warmupMax: 0.55,
          tickCooldown: 0,
          damage: atk.damage,
          color: b.def.accentHex,
          hitPlayer: false,
        });
      }
    } else if (atk.type === 'cinder_rain') {
      soundEngine.playPhaseTransition();
      const t = this.getPrimaryBossTarget();
      const impactY = GROUND_Y - t.y > 48 ? Math.max(this.roomCeilY + 80, t.y) : GROUND_Y;
      for (let i = 0; i < 5; i++) {
        const tx = clamp(t.x + (i - 2) * 125 + (Math.random() - 0.5) * 40, this.roomLeft + 55, this.roomRight - 55);
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'meteor',
          x: tx,
          y: impactY,
          vx: 0,
          vy: 0,
          w: 62,
          h: 120,
          radius: 31,
          maxRadius: 31,
          life: 1.15 + i * 0.14,
          maxLife: 1.15 + i * 0.14,
          warmup: 0.8 + i * 0.14,
          warmupMax: 0.8 + i * 0.14,
          damage: atk.damage,
          color: b.def.accentHex,
          hitPlayer: false,
        });
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt;
      if (h.life <= 0) {
        this.hazards.splice(i, 1);
        continue;
      }

      if (h.warmup > 0) {
        h.warmup -= dt;
        if (h.warmup <= 0 && (h.kind === 'meteor' || h.kind === 'pillar')) {
          soundEngine.playBossSlam();
          this.addShake(h.kind === 'meteor' ? 9 : 6, 0.2);
          this.spawnSparks(h.x, GROUND_Y - 12, 18, h.color, 90, 260, 260);
          if (!h.hitPlayer && this.playerOverlapsRect(h.x - h.w * 0.5, CEIL_Y, h.w, Math.abs(CEIL_Y))) {
            h.hitPlayer = true;
            if (this.coopRole === 'guest') this.hitRemoteHazardIds.add(h.id);
            this.resolveBossHitPlayer(h.damage, false, this.player.x >= h.x ? 1 : -1);
          } else {
            h.hitPlayer = true;
            if (this.coopRole === 'guest') this.hitRemoteHazardIds.add(h.id);
          }
        }
        continue;
      }

      if (h.kind === 'ring') {
        const progress = 1 - h.life / h.maxLife;
        h.radius = 36 + progress * (h.maxRadius - 36);
        const px = this.player.x;
        const py = this.player.y - this.player.h * 0.5;
        const d = Math.hypot(px - h.x, py - h.y);
        if (!h.hitPlayer && Math.abs(d - h.radius) < 22) {
          h.hitPlayer = true;
          if (this.coopRole === 'guest') this.hitRemoteHazardIds.add(h.id);
          this.resolveBossHitPlayer(h.damage, false, px >= h.x ? 1 : -1);
        }
      } else if (h.kind === 'bolt' || h.kind === 'wave' || h.kind === 'shock') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (Math.random() < dt * 20) {
          this.particles.push({
            x: h.x,
            y: h.y,
            vx: 0,
            vy: -24,
            life: 0.2,
            maxLife: 0.2,
            size: 3,
            color: h.color,
            alpha: 0.65,
          });
        }
        if (h.x < ARENA_LEFT - 40 || h.x > ARENA_RIGHT + 40) {
          h.life = 0;
          continue;
        }
        if (!h.hitPlayer && this.playerOverlapsRect(h.x - h.w * 0.5, h.y - h.h * 0.5, h.w, h.h)) {
          h.hitPlayer = true;
          if (this.coopRole === 'guest') this.hitRemoteHazardIds.add(h.id);
          this.resolveBossHitPlayer(h.damage, false, h.vx >= 0 ? 1 : -1);
          if (h.kind === 'bolt' || h.kind === 'wave') h.life = 0;
        }
      } else if (h.kind === 'boomerang') {
        const elapsed = h.maxLife - h.life;
        if (h.returnTime && elapsed > h.returnTime) {
          const toBoss = Math.atan2((this.boss.y - this.boss.h * 0.5) - h.y, this.boss.x - h.x);
          h.vx = Math.cos(toBoss) * 510;
          h.vy = Math.sin(toBoss) * 510;
        }
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (!h.hitPlayer && this.playerOverlapsRect(h.x - h.radius, h.y - h.radius, h.radius * 2, h.radius * 2)) {
          h.hitPlayer = true;
          if (this.coopRole === 'guest') this.hitRemoteHazardIds.add(h.id);
          this.resolveBossHitPlayer(h.damage, false, h.vx >= 0 ? 1 : -1);
        }
      } else if (h.kind === 'pool') {
        if ((h.tickCooldown ?? 0) > 0) {
          h.tickCooldown = (h.tickCooldown ?? 0) - dt;
          if (this.coopRole === 'guest') this.remotePoolCooldowns.set(h.id, h.tickCooldown);
        } else if (
          this.player.iframeTimer <= 0 &&
          this.playerOverlapsRect(h.x - h.w * 0.5, GROUND_Y - 26, h.w, 28)
        ) {
          h.tickCooldown = 0.58;
          if (this.coopRole === 'guest') this.remotePoolCooldowns.set(h.id, h.tickCooldown);
          this.resolveBossHitPlayer(h.damage * 0.72, false, 0);
        }
      }
    }
  }

  private playerOverlapsRect(rx: number, ry: number, rw: number, rh: number): boolean {
    const p = this.player;
    return rectsOverlap(p.x - p.w * 0.42, p.y - p.h + 6, p.w * 0.84, p.h - 6, rx, ry, rw, rh);
  }

  private resolveBossHitPlayer(
    rawDamage: number,
    parryable: boolean,
    knockDir: number,
    unblockable = false,
    counterHint?: 'jump' | 'slide' | 'dash'
  ): void {
    const p = this.player;
    if (this.bossIntroActive || this.deathLifecycle !== 'alive' || p.state === 'dead' || p.hp <= 0 || this.ended) return;

    if (unblockable) {
      let countered = false;
      if (counterHint === 'jump' && (!p.grounded || p.vy < -15)) {
        countered = true;
      } else if (counterHint === 'slide' && (p.state === 'slide' || p.crouching)) {
        countered = true;
      } else if (counterHint === 'dash' && (p.state === 'dash' || p.iframeTimer > 0)) {
        countered = true;
      }

      if (countered) {
        soundEngine.playPerfectDodge();
        this.pushNote('note_unblockable_dodged', 'silver');
        this.gainFocus(22);
        p.stamina = Math.min(p.maxStamina, p.stamina + 26);
        this.spawnSparks(p.x, p.y - p.h * 0.5, 22, '#38bdf8', 90, 260);
        this.spawnShockRing(p.x, p.y - p.h * 0.5, 84, '#67e8f9', 4.5, 0.24);
        if (this.bossActive && !this.boss.dead) {
          if (this.coopRole === 'guest') {
            this.damageBoss(0, 25, false);
          } else {
            this.boss.posture = Math.min(this.boss.maxPosture, this.boss.posture + 25);
            if (this.boss.posture >= this.boss.maxPosture) {
              this.triggerBossStagger();
            }
          }
        }
        return;
      }

      // Guard shattered if player attempted to block or parry an unblockable red strike
      if (p.guarding || p.parryActiveTimer > 0) {
        soundEngine.playBlock();
        this.pushNote('note_guard_break', 'crimson');
        p.stamina = 0;
        p.guarding = false;
        p.state = 'hurt';
        p.stateTimer = 0;
        p.stateDuration = 0.42;
        this.addShake(12, 0.35);
        this.spawnSparks(p.x, p.y - p.h * 0.5, 26, '#ef4444', 110, 320);
      }
    }

    if (!unblockable && p.parryActiveTimer > 0 && parryable) {
      const isAnwar = this.isHeadbuttOnly();
      const isBoxer = this.isBoxing();
      this.parriesLanded += 1;
      this.callbacks.onParrySuccess?.();
      if (isAnwar) {
        soundEngine.playIronCrownDeflect();
        this.headGlint = 1;
      } else if (isBoxer) {
        soundEngine.playKnuckleParry();
        this.knuckleCounterTimer = 1.35;
      } else {
        soundEngine.playParrySuccess();
      }
      this.hitstopTimer = isAnwar ? 0.175 : isBoxer ? 0.165 : 0.16;
      this.slowMoTimer = isAnwar ? 0.3 : 0.28;
      this.slowMoScale = 0.32;
      this.addShake(13.5, 0.34, knockDir, -0.4);
      triggerGamepadRumble(145, 0.55, 0.8);
      this.flashScreen(isAnwar ? '#ffdf80' : isBoxer ? '#fbbf24' : '#ffe066', 0.36);
      const px = isAnwar ? p.x + p.facingDir * 24 : isBoxer ? p.x + p.facingDir * 20 : (p.x + this.boss.x) * 0.5;
      const py = isAnwar ? p.y - p.h * 0.72 : p.y - p.h * 0.54;
      this.spawnShockRing(px, py, isAnwar ? 156 : isBoxer ? 148 : 140, isAnwar ? '#ffcf5c' : isBoxer ? '#fbbf24' : '#ffe066', 7.5, 0.36);
      this.spawnShockRing(px, py, 96, '#ffffff', 4.5, 0.24);
      this.spawnSparks(px, py, isAnwar ? 50 : isBoxer ? 46 : 42, isAnwar ? '#ffd978' : isBoxer ? '#fde68a' : '#ffe066', 170, 480, 80);
      this.boss.attack = null;
      const basePosturePct = isAnwar
        ? (this.relic === 'wardens_iron' ? 0.78 : 0.62)
        : isBoxer
          ? (this.relic === 'wardens_iron' ? 0.74 : 0.6)
          : (this.relic === 'wardens_iron' ? 0.68 : 0.52);
      const postureAdd = this.boss.maxPosture * basePosturePct * (this.hasSkill('counter_deflect') ? 1.3 : 1);
      p.stamina = Math.min(p.maxStamina, p.stamina + (isAnwar ? 38 : isBoxer ? 36 : 32));
      this.gainFocus(isAnwar ? 28 : isBoxer ? 26 : 22);
      if (this.hasSkill('counter_deflect')) {
        const healAmt = Math.max(10, Math.round(p.maxHp * 0.09));
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        this.spawnDmgNumber(p.x, p.y - p.h - 14, `+${healAmt}`, '#ffe066', 1.1);
      }
      this.pushNote(isAnwar ? 'note_crown_deflect' : isBoxer ? 'note_knuckle_parry' : 'note_parried', isAnwar || isBoxer ? 'amber' : 'silver');
      this.boss.parryPunishTimer = 1.45;
      if (this.coopRole === 'guest') {
        this.damageBoss(0, postureAdd, false);
      } else {
        this.boss.posture = Math.min(this.boss.maxPosture, this.boss.posture + postureAdd);
        this.boss.postureDecayDelay = 4.5;
        if (this.boss.posture >= this.boss.maxPosture) {
          this.triggerBossStagger();
        } else {
          this.boss.cooldown = 0.95;
        }
      }
      return;
    }

    if (p.iframeTimer > 0) {
      if (!p.perfectDodgeTriggered) {
        p.perfectDodgeTriggered = true;
        this.perfectDodges += 1;
        soundEngine.playPerfectDodge();
        this.slowMoTimer = 0.16;
        this.slowMoScale = 0.55;
        const refund = this.relic === 'choirs_step' ? 28 : 14;
        p.stamina = Math.min(p.maxStamina, p.stamina + refund);
        this.gainFocus(10);
        this.spawnSparks(p.x, p.y - p.h * 0.5, 14, '#f5d08a', 55, 175);
        this.pushNote('note_perfect_dodge', 'amber');
      }
      return;
    }

    if (this.adminGodMode) {
      this.spawnSparks(p.x, p.y - p.h * 0.5, 8, '#f5d29c', 45, 130, 80);
      return;
    }

    if (!unblockable && p.guarding && p.stamina >= 16) {
      const isBoxer = this.isBoxing();
      this.spendStamina(isBoxer ? 16 : 20);
      const chip = Math.round(rawDamage * (isBoxer ? 0.15 : 0.22));
      p.hp = Math.max(1, p.hp - chip);
      p.vx = knockDir * (isBoxer ? 185 : 240);
      if (isBoxer) {
        soundEngine.playKnuckleParry();
      } else {
        soundEngine.playBlock();
      }
      this.addShake(6, 0.16);
      this.spawnSparks(p.x + p.facingDir * 12, p.y - p.h * 0.54, 14, isBoxer ? '#fbbf24' : '#c8bfb0', 70, 210);
      this.spawnDmgNumber(p.x, p.y - p.h - 10, `-${chip}`, '#a8a29e', 0.9);
      return;
    }

    const wardMult = this.activeBuff?.kind === 'ward' ? 0.75 : 1;
    const fragileMult = this.hasCharm('fragile_strength') ? 1.15 : 1;
    const ngMult = this.worldMode && !this.bossRushActive ? getNgPlusModifiers(this.save.ngPlusCycle).damageMult : 1;
    const curseMult = this.save.bloodCursed ? 1.25 : 1;
    const dmg = Math.max(1, Math.round(rawDamage * wardMult * fragileMult * ngMult * curseMult));
    if (this.bossActive) this.bossTookHitThisFight = true;

    if (this.save.activeChallengePreset === 'mortal') {
      p.hp = 0;
    } else {
      p.hp = Math.max(0, p.hp - dmg);
    }
    p.hitFlash = 1;
    const kbMult = this.hasCharm('stalwart_shell') ? 0.55 : 1;
    p.vx = knockDir * 290 * kbMult;
    p.vy = -260 * kbMult;
    p.grounded = false;
    p.squashX = 0.8;
    p.squashY = 1.22;
    this.playerCombo = 0;
    if (this.hasCharm('stalwart_shell')) {
      p.iframeTimer = Math.max(p.iframeTimer, 0.8);
    }
    soundEngine.playPlayerHurt();
    this.addShake(10, 0.26);
    this.flashScreen('#8f2424', 0.28);
    this.spawnSparks(p.x, p.y - p.h * 0.5, 18, '#c0392b', 80, 240, 260);
    this.spawnDmgNumber(p.x, p.y - p.h - 14, `-${dmg}`, '#e05347', 1.15);

    // Thorns of Agony retaliation burst
    if (this.hasCharm('thorns_of_agony')) {
      const thornDmg = 45 * getPlayerAttackPower(this.save.stats) * this.getBonusDamageMult();
      this.spawnShockRing(p.x, p.y - p.h * 0.5, 130, '#84b572', 4.5, 0.28);
      this.spawnSparks(p.x, p.y - p.h * 0.5, 16, '#84b572', 90, 260, 60);
      this.hitEnemiesInRect(p.x - 115, p.y - p.h - 30, 230, p.h + 50, thornDmg, false, false);
      if (this.bossActive && !this.boss.dead) {
        const bx = this.boss.x - this.boss.w * 0.5;
        const by = this.boss.y - this.boss.h;
        if (rectsOverlap(p.x - 115, p.y - p.h - 30, 230, p.h + 50, bx, by, this.boss.w, this.boss.h)) {
          this.damageBoss(thornDmg, 14, false);
        }
      }
    }

    // Phoenix Ember last-stand save (once per Shrine rest)
    if (p.hp <= 0 && p.phoenixReady && this.hasSkill('phoenix_ember')) {
      p.phoenixReady = false;
      p.hp = Math.max(18, Math.round(p.maxHp * 0.22));
      p.iframeTimer = 1.4;
      this.spawnShockRing(p.x, p.y - p.h * 0.5, 155, '#ffcf6e', 6, 0.42);
      this.spawnSparks(p.x, p.y - p.h * 0.5, 36, '#ffcf6e', 110, 340, 80);
      this.flashScreen('#ffcf6e', 0.28);
      soundEngine.playSpellCast('burst');
      this.spawnDmgNumber(p.x, p.y - p.h - 24, `+${p.hp}`, '#ffcf6e', 1.35);
      return;
    }

    if (p.hp <= 0) {
      this.enterDyingState();
    } else if (knockDir !== 0) {
      p.state = 'hurt';
      p.stateTimer = 0;
      p.stateDuration = 0.28;
    }
  }

  private handleBossDefeat(fromRemote = false): void {
    const b = this.boss;
    b.dead = true;
    b.attack = null;
    this.hazards = [];
    this.bossActive = false;

    if (!fromRemote && this.coopRole === 'host' && this.currentRoom) {
      this.coopCallbacks.onBossEvent?.({
        kind: 'boss_defeated',
        roomId: this.currentRoom.id,
        bossId: b.def.id,
        elapsedSec: this.elapsedSec,
        boss: {
          ...(this.getBossSyncState() ?? {
            roomId: this.currentRoom.id,
            bossId: b.def.id,
            active: false,
            dead: true,
            hp: 0,
            maxHp: Math.max(1, b.maxHp),
            posture: 0,
            maxPosture: Math.max(1, b.maxPosture),
            phase: b.phase,
            phaseTransitioning: false,
            staggered: false,
            fainted: false,
            dazePct: 0,
            x: b.x,
            y: b.y,
            vx: 0,
            vy: 0,
            facing: b.facingDir,
            hitFlash: 0,
            attack: null,
            hazards: [],
          }),
          active: false,
          dead: true,
          hp: 0,
        },
      });
    }

    const diff = getDifficultyConfig(this.save.difficulty);
    const ng = this.bossRushActive ? { hpMult: 1, damageMult: 1, rewardMult: 1 } : getNgPlusModifiers(this.save.ngPlusCycle);
    const ashPerk = this.save.activePerks.includes('ash_collector') ? 1.25 : 1;
    const skinAsh = getSkinBonusMultipliers(this.save.equippedSkin, this.save.starterStage ?? 1).ashMult;
    const harvester = this.hasCharm('grim_harvester') ? 1.35 : 1;
    const firstClear = !this.save.defeatedBosses.includes(b.def.id);
    const baseReward = firstClear ? b.def.rewardEmbers : Math.round(b.def.rewardEmbers * 0.65);
    this.lastRewardEmbers = Math.round(baseReward * diff.dropMult * ashPerk * skinAsh * harvester * ng.rewardMult);
    const prevBest = this.save.bestTimes[b.def.id];
    this.lastIsNewBest = prevBest === undefined || this.elapsedSec < prevBest;
    this.lastUnlockedRelic = firstClear && b.def.relicId ? b.def.relicId : null;
    const grantedKey =
      this.worldMode &&
      firstClear &&
      this.currentRoom.bossGrantKey &&
      !this.save.unlockedKeys.includes(this.currentRoom.bossGrantKey)
        ? this.currentRoom.bossGrantKey
        : null;
    this.lastGrantedKey = grantedKey;

    soundEngine.playVictory();
    this.slowMoTimer = 0.85;
    this.slowMoScale = 0.38;
    this.addShake(16, 0.65);
    this.flashScreen(b.def.accentHex, 0.34);
    this.spawnSparks(b.x, b.y - b.h * 0.5, 58, b.def.accentHex, 100, 380, 120);
    this.bossBanner = { kind: 'victory', bossId: b.def.id, tone: 'amber' };
    this.bossBannerTimer = 2.4;

    if (this.bossRushActive) {
      this.bossRushIndex += 1;
      if (this.bossRushIndex < this.bossRushQueue.length) {
        this.bossRushAdvanceTimer = 1.65;
      } else {
        this.ended = true;
        this.callbacks.onBossRushComplete?.(this.bossRushElapsedSec, this.bossRushMode, this.bossRushTier);
      }
      return;
    }

    const isFinalBoss = b.def.id === 'cinderlord';

    if (this.worldMode) {
      this.callbacks.onBossDefeated?.(b.def.id, {
        elapsedSec: this.elapsedSec,
        damageDealt: Math.round(this.damageDealt),
        rewardEmbers: this.lastRewardEmbers,
        perfectDodges: this.perfectDodges,
        parriesLanded: this.parriesLanded,
        ripostesLanded: this.ripostesLanded,
        isNewBest: this.lastIsNewBest,
        relicId: this.lastUnlockedRelic,
        grantedKey,
        bonusResource: firstClear ? this.currentRoom.bossBonusResource : undefined,
        isFinalBoss,
        noHeal: !this.bossHealedThisFight,
        noHit: !this.bossTookHitThisFight,
        speedClear: this.elapsedSec <= 45,
      });
      this.grantXp(Math.round((180 + b.def.tier * 95) * (firstClear ? 1 : 0.45) * diff.dropMult * harvester * ng.rewardMult));

      if (grantedKey) {
        this.pushNote('note_key_found', 'amber');
        this.pushExternalToast('key', 1, getKeyLabel(this.save.language ?? 'en', grantedKey));
      } else {
        this.pushExternalToast('ash', this.lastRewardEmbers);
      }

      if (isFinalBoss && (!fromRemote || this.deathLifecycle === 'alive')) {
        this.ended = true;
        this.pendingResult = 'victory';
        this.fightResultTimer = 2.6;
      }
    } else {
      this.ended = true;
      this.pendingResult = 'victory';
      this.fightResultTimer = 2.6;
    }
  }

  private enterDyingState(): void {
    if (this.deathLifecycle !== 'alive') return;
    const p = this.player;
    this.deathLifecycle = 'dying';
    this.deathOutcomeDispatched = false;
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.deathAnimTimer = 0;
    this.deathWatchdogTimer = 0;
    this.deathDissolveEmitAccum = 0;
    this.deathCamZoomBoost = 0;
    this.deathDesaturate = 0;
    this.lastDeathWasBoss = this.bossActive && !this.boss.dead;
    this.lastDeathRoomId = this.currentRoom.id;

    // Cancel any active room transition so death never stalls
    this.transitionState = 'none';
    this.pendingExit = null;
    this.transitionFade = 0;

    // Clear input locks, buffers, stun/crouch/guard flags, and cap hitstop briefly for impact freeze
    this.clearAllInputs();
    p.hp = 0;
    p.state = 'dead';
    p.stateTimer = 0;
    p.stateDuration = 1.95;
    p.crouching = false;
    p.crawlPhase = 'none';
    p.crawlPhaseTimer = 0;
    p.crawlBlend = 0;
    p.h = PLAYER_STAND_H;
    p.guarding = false;
    p.parryActiveTimer = 0;
    p.iframeTimer = 0;
    this.headbuttIsDive = false;
    this.headGlint = 0;
    this.gasClouds = [];
    this.gasCooldown = 0;
    this.knuckleCounterTimer = 0;
    this.boxingWindupSounded = false;
    this.boxingCounterStrike = false;
    p.vx = clamp(p.vx * 0.35, -180, 180);
    if (p.grounded) {
      p.vy = -85;
      p.grounded = false;
    }

    this.ended = true;
    this.pendingResult = 'defeat';
    this.fightResultTimer = 1.95;
    this.hitstopTimer = 0.14;
    this.slowMoTimer = 0.55;
    this.slowMoScale = 0.42;

    if (this.worldMode && !this.bossRushActive) {
      const diff = getDifficultyConfig(this.save.difficulty);
      const lossAmt = Math.round(this.save.embers * diff.deathAshLossPct);
      const xpLossPct = Math.min(0.65, diff.deathAshLossPct + 0.15);
      const lossXp = Math.round(this.save.xp * xpLossPct);
      this.playerDropGuilt =
        lossAmt > 0 || lossXp > 0
          ? {
              roomId: this.currentRoom.id,
              x: clamp(this.player.x, this.roomLeft + 80, this.roomRight - 80),
              y: Math.min(GROUND_Y, this.player.y),
              embers: lossAmt,
              xp: lossXp,
            }
          : null;
      this.lastRewardEmbers = 0;
    } else {
      this.playerDropGuilt = null;
      const pct = clamp(1 - this.boss.hp / Math.max(1, this.boss.maxHp), 0, 1);
      this.lastRewardEmbers = Math.max(40, Math.round(this.boss.def.rewardEmbers * 0.35 * pct));
    }
    this.lastIsNewBest = false;
    this.lastUnlockedRelic = null;
    this.lastGrantedKey = null;

    soundEngine.playDefeat();
    this.addShake(14, 0.36);
    this.flashScreen('#7a1616', 0.5);
    this.spawnShockRing(p.x, p.y - 24, 110, '#c0392b', 4.5, 0.42);
    this.spawnSparks(p.x, p.y - 26, 30, '#d9543f', 90, 290, 180);
    this.bossBanner = { kind: 'defeat', tone: 'crimson' };
    this.bossBannerTimer = 2.15;
    this.emitHud();
  }

  private dispatchDefeatOutcome(): void {
    if (this.deathOutcomeDispatched) return;
    this.deathOutcomeDispatched = true;
    this.deathLifecycle = 'dead';
    this.deathFrameRendered = false;
    this.deathRenderDirty = false;
    this.pendingResult = null;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1;
    this.shakeMag = 0;
    this.shakeTime = 0;
    this.screenFlashAlpha = 0;
    this.afterimages = [];
    this.slashes = [];
    this.shockRings = [];
    this.dmgNumbers = [];
    if (this.particles.length > 12) {
      this.particles.length = 12;
    }
    this.clearAllInputs();

    if (this.worldMode) {
      this.callbacks.onPlayerDefeat?.(
        this.playerDropGuilt,
        this.lastDeathWasBoss ? this.boss.def.id : undefined
      );
      this.playerDropGuilt = null;
    }

    this.callbacks.onFightEnd('defeat', {
      bossId: this.boss.def.id,
      elapsedSec: this.elapsedSec,
      damageDealt: Math.round(this.damageDealt),
      rewardEmbers: this.lastRewardEmbers,
      perfectDodges: this.perfectDodges,
      parriesLanded: this.parriesLanded,
      ripostesLanded: this.ripostesLanded,
      wasBossFight: this.lastDeathWasBoss,
      roomId: this.lastDeathRoomId ?? this.currentRoom.id,
    });
    this.emitHud();
  }

  private emitHud(): void {
    const atk = this.boss.attack;
    const bossParryWindow = Boolean(
      (this.bossActive && atk && atk.phase === 'windup' && atk.parryable && atk.timer >= atk.windup - 0.3) ||
        this.enemies.some((e) => !e.dead && e.state === 'windup' && e.stateTimer >= e.windupDur - 0.25)
    );

    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      hpTrail: this.player.hpTrail,
      stamina: this.player.stamina,
      maxStamina: this.player.maxStamina,
      staminaTrail: this.player.staminaTrail,
      flasks: this.player.flasks,
      maxFlasks: this.player.maxFlasks,
      roomId: this.currentRoom.id,
      roomName: this.currentRoom.name,
      regionTier: this.currentRoom.regionTier,
      completionPct: getWorldCompletionPct(this.save),
      playTimeSec: this.save.playTimeSec + this.playTimeAccum,
      difficulty: this.save.difficulty,
      bossActive: this.bossActive && !this.boss.dead,
      bossId: this.boss.def.id,
      bossHp: Math.ceil(this.boss.hp),
      bossMaxHp: Math.max(1, this.boss.maxHp),
      bossHpTrail: this.boss.hpTrail,
      bossPosture: this.boss.posture,
      bossMaxPosture: this.boss.maxPosture,
      bossPhase: this.boss.phase,
      bossStaggered: this.boss.staggerTimer > 0,
      bossParryWindow,
      bossParryPunish: this.bossActive && !this.boss.dead && this.boss.parryPunishTimer > 0,
      bossBanner: this.bossBanner,
      bossCanRiposte: this.canRiposte(),
      bossIntroActive: this.bossIntroActive && this.bossActive && !this.boss.dead,
      bossIntroProgress: this.bossIntroActive
        ? clamp(this.bossIntroTimer / Math.max(0.1, this.bossIntroDuration), 0, 1)
        : 0,
      bossIntroStyle: this.boss.def.introStyle,
      bossArchetype: this.boss.def.archetype,
      bossIntroBossId: this.boss.def.id,
      elapsedSec: this.elapsedSec,
      playerCombo: this.playerCombo,
      perfectDodges: this.perfectDodges,
      parriesLanded: this.parriesLanded,
      ripostesLanded: this.ripostesLanded,
      damageDealt: Math.round(this.damageDealt),
      lastRewardEmbers: this.lastRewardEmbers,
      lastIsNewBest: this.lastIsNewBest,
      lastUnlockedRelic: this.lastUnlockedRelic,
      lastGrantedKey: this.lastGrantedKey,
      statusNote: this.statusNote,
      interactPrompt: this.interactPrompt,
      toast: this.activeToast,
      guarding: this.player.guarding,
      lowStamina: this.player.stamina < 18,
      isHealing: this.player.state === 'heal',
      comboStep: this.player.comboStep,
      isGrounded: this.player.grounded,
      dashReady: this.player.dashCooldown <= 0,
      level: this.save.level,
      xp: this.save.xp,
      xpToNext: getXpForLevel(this.save.level),
      activeBuff: this.activeBuff ? { ...this.activeBuff } : null,
      deathLifecycle: this.deathLifecycle,
      focus: Math.round(this.player.focus),
      maxFocus: getMaxFocus(this.save),
      spellCooldowns: { ...this.player.spellCooldowns },
      unlockedAbilities: [...this.save.unlockedAbilities],
      unlockedSpells: [...this.save.unlockedSpells],
      ngPlusCycle: this.save.ngPlusCycle,
      bossRushActive: this.bossRushActive,
      bossRushIndex: this.bossRushIndex + 1,
      bossRushTotal: this.bossRushQueue.length,
      bossRushElapsedSec: this.bossRushElapsedSec,
      isHeadbuttOnly: this.isHeadbuttOnly(),
      isKickGas: this.isKickGas(),
      isBoxing: this.isBoxing(),
      knuckleCounterReady: this.isBoxing() && this.knuckleCounterTimer > 0,
      gasCooldownPct: this.gasCooldown > 0 ? clamp(this.gasCooldown / this.gasCooldownMax, 0, 1) : 0,
      bossDazePct:
        this.bossActive && !this.boss.dead
          ? this.boss.faintTimer > 0
            ? 1
            : clamp(this.boss.daze / Math.max(1, this.boss.maxDaze), 0, 1)
          : 0,
      bossFainted: this.bossActive && !this.boss.dead && this.boss.faintTimer > 0,
      isSprinting: Boolean(this.player?.isSprinting),
      isCrawling: Boolean(
        this.player && (this.player.crawlPhase === 'entering' || this.player.crawlPhase === 'crawling')
      ),
      staminaExhausted: Boolean(this.player && this.player.staminaExhaustTimer > 0),
      checkpointRoomId: this.save.checkpointRoomId,
      transitionActive: this.transitionState !== 'none',
    });
  }

  // ==================== SIDE-SCROLLING PARALLAX RENDERING ====================
  private render(): void {
    const ctx = this.ctx;
    const theme = ARENA_THEMES[this.currentRoom.theme];

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    const gq = this.getGraphicsQuality();

    // 1. Deep vaulted cathedral sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, this.viewH);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.52, theme.skyMid);
    sky.addColorStop(1, theme.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle atmospheric horizon glow + iconic Gothic Rose Window / Eclipse
    this.drawCathedralBackdrop(ctx, theme);

    // 2. Parallax far spires, buttresses & slit stained glass (0.14x)
    this.drawParallaxLayer(ctx, theme, 0.14, true);

    // 3. Parallax mid fluted colonnade, pointed ogival arches, chains & volumetric light shafts (0.38x)
    this.drawParallaxLayer(ctx, theme, 0.38, false);

    // 4. Directional + decaying world-space screen shake
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      const decay = clamp(this.shakeTime / Math.max(0.01, this.shakeDuration), 0, 1);
      const jitter = this.shakeMag * decay;
      const kick = Math.sin(this.shakeTime * 72) * jitter * 0.7;
      sx = (Math.random() - 0.5) * jitter * 1.15 + this.shakeDirX * kick;
      sy = (Math.random() - 0.5) * jitter * 1.15 + this.shakeDirY * kick;
    }

    ctx.save();
    const anchorY = this.isLandscapeCompact() ? this.viewH * 0.59 : this.viewH * 0.54;
    ctx.translate(this.viewW * 0.5 + sx, anchorY + sy);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    this.drawArenaWorld(ctx, theme);
    if (this.worldMode) {
      this.drawCrawlArches(ctx, theme);
      this.drawExitArchways(ctx, theme);
      this.drawTraps(ctx, theme);
      this.drawAutoCheckpoints(ctx);
      this.drawShrineAltar(ctx);
      this.drawLoreSteles(ctx);
      this.drawLevers(ctx);
      this.drawBreakableWalls(ctx, theme);
      this.drawProps(ctx);
      this.drawResourcePickups(ctx);
      this.drawChests(ctx);
      this.drawNpcCharacters(ctx);
      this.drawGuiltEffigy(ctx);
    }
    if (this.bossActive) {
      this.drawTelegraphs(ctx);
    }
    this.drawHazards(ctx);
    this.drawPlayerProjectiles(ctx);
    this.drawAfterimages(ctx);
    if (this.bossActive) {
      if (this.bossIntroActive && !this.boss.dead) {
        this.drawBossIntroBackdrop(ctx);
      }
      this.drawBoss(ctx);
    }
    this.drawEnemies(ctx);
    this.drawRemotePeers(ctx);
    this.drawPlayer(ctx);
    this.drawGasClouds(ctx);
    this.drawSlashes(ctx);
    this.drawShockRings(ctx);
    this.drawParticles(ctx);
    this.drawDamageNumbers(ctx);

    ctx.restore();

    // 4b. Off-screen co-op partner directional pings (screen space, clear of HUD edges)
    this.drawRemotePeerIndicators(ctx);

    // 5. Foreground framing gothic silhouettes & drifting out-of-focus ash motes (1.18x)
    this.drawForegroundFrame(ctx, theme);

    // 6. Soft cinematic vignette & subtle screen impact flash (skipped on Low)
    if (gq !== 'low') {
      const vig = ctx.createRadialGradient(
        this.viewW * 0.5,
        this.viewH * 0.44,
        Math.min(this.viewW, this.viewH) * 0.25,
        this.viewW * 0.5,
        this.viewH * 0.5,
        Math.max(this.viewW, this.viewH) * 0.78
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.68, gq === 'high' ? 'rgba(5,4,8,0.28)' : 'rgba(5,4,8,0.2)');
      vig.addColorStop(1, gq === 'high' ? 'rgba(3,3,6,0.8)' : 'rgba(3,3,6,0.68)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // Crimson-ash Souls death wash & vignette deepening (no CPU ctx.filter)
    if (this.deathDesaturate > 0.01) {
      const d = clamp(this.deathDesaturate, 0, 1);
      ctx.fillStyle = `rgba(16, 8, 9, ${0.52 * d})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      const dv = ctx.createRadialGradient(
        this.viewW * 0.5,
        this.viewH * 0.5,
        Math.min(this.viewW, this.viewH) * 0.18,
        this.viewW * 0.5,
        this.viewH * 0.5,
        Math.max(this.viewW, this.viewH) * 0.72
      );
      dv.addColorStop(0, 'rgba(0,0,0,0)');
      dv.addColorStop(1, `rgba(48, 8, 10, ${0.58 * d})`);
      ctx.fillStyle = dv;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    if (this.screenFlashAlpha > 0.005) {
      ctx.fillStyle = this.screenFlashColor;
      ctx.globalAlpha = this.screenFlashAlpha;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // Subtle screen-edge Waypoint Sigil pointing toward offscreen active door or boss
    if (this.worldMode && this.transitionState === 'none' && !this.bossIntroActive) {
      this.drawEdgeWaypointSigil(ctx, theme);
    }

    if (this.transitionState === 'out') {
      const prog = clamp(this.transitionTimer / Math.max(0.01, this.transitionDuration), 0, 1);
      const cx = this.viewW * 0.5;
      const cy = this.viewH * 0.52;
      const rMax = Math.max(this.viewW, this.viewH) * 0.75;
      const vig = ctx.createRadialGradient(cx, cy, rMax * 0.22 * (1 - prog * 0.45), cx, cy, rMax);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.7, `rgba(6, 5, 4, ${clamp(prog * 0.88, 0, 0.94)})`);
      vig.addColorStop(1, `rgba(2, 2, 2, ${clamp(prog * 0.98, 0, 1)})`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    if (this.transitionFade > 0.005) {
      ctx.fillStyle = '#080706';
      ctx.globalAlpha = clamp(this.transitionFade, 0, 1);
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    ctx.restore();
  }

  private drawCathedralBackdrop(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    const cx = this.viewW * 0.5 - this.camX * 0.06;
    const cy = this.viewH * 0.34;
    const r = Math.min(this.viewW, this.viewH) * 0.24;
    const kind = this.currentRoom.theme;

    ctx.save();
    // Large soft backlight halo (skipped on Low)
    if (this.getGraphicsQuality() !== 'low') {
      const halo = ctx.createRadialGradient(cx, cy, r * 0.14, cx, cy, r * 2.5);
      halo.addColorStop(0, theme.roseGlow);
      halo.addColorStop(0.5, hexToRgba(theme.floorTrim, 0.07));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(cx, cy);
    if (kind === 'crypt') {
      // Honeycomb amber oculus catacomb window
      ctx.strokeStyle = hexToRgba('#f5b942', 0.18);
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ka = (k * Math.PI) / 3 + Math.PI / 6;
          const hx = Math.cos(a) * r * 0.52 + Math.cos(ka) * r * 0.24;
          const hy = Math.sin(a) * r * 0.52 + Math.sin(ka) * r * 0.24;
          if (k === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'frost') {
      // Aurora bands & glacial crystal star-oculus
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 3; b++) {
        const ay = -r * 0.8 + b * 36 + Math.sin(this.ambientTime * 0.6 + b) * 14;
        const ag = ctx.createLinearGradient(-r * 2.8, ay, r * 2.8, ay);
        ag.addColorStop(0, 'rgba(0,0,0,0)');
        ag.addColorStop(0.5, b === 1 ? 'rgba(130, 224, 255, 0.14)' : 'rgba(92, 180, 240, 0.09)');
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.fillRect(-r * 2.8, ay - 24, r * 5.6, 48);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(186, 232, 255, 0.22)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * (i % 2 === 0 ? 1.05 : 0.7), Math.sin(a) * r * (i % 2 === 0 ? 1.05 : 0.7));
        ctx.stroke();
      }
    } else if (kind === 'foundry') {
      // Molten furnace sun & massive industrial cog silhouette
      const fg = ctx.createRadialGradient(0, r * 0.2, 6, 0, r * 0.2, r * 1.15);
      fg.addColorStop(0, 'rgba(255, 168, 72, 0.26)');
      fg.addColorStop(0.6, 'rgba(196, 68, 22, 0.1)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.ambientTime * 0.06);
      ctx.strokeStyle = 'rgba(218, 126, 62, 0.16)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.fillStyle = 'rgba(120, 56, 26, 0.24)';
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-10, -r * 0.96, 20, r * 0.22);
        ctx.restore();
      }
    } else if (kind === 'abyss') {
      // Dark blood eclipse moon with radiating void rings
      ctx.strokeStyle = 'rgba(212, 82, 112, 0.22)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(8, 3, 12, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 92, 232, 0.14)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (0.95 + i * 0.18), r * (0.28 + i * 0.06), i * 0.42 + this.ambientTime * 0.05, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (kind === 'crown') {
      // Imperial golden solar halo & radiant crown rays
      ctx.strokeStyle = 'rgba(252, 211, 116, 0.24)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54);
        ctx.lineTo(Math.cos(a) * r * (i % 2 === 0 ? 1.24 : 0.94), Math.sin(a) * r * (i % 2 === 0 ? 1.24 : 0.94));
        ctx.stroke();
      }
    } else {
      // Classic gothic rose window tracery (stone courtyard)
      ctx.strokeStyle = hexToRgba(this.boss.def.accentHex, 0.12);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
        const a2 = a + Math.PI / 12;
        ctx.beginPath();
        ctx.arc(Math.cos(a2) * r * 0.56, Math.sin(a2) * r * 0.56, r * 0.13, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawParallaxLayer(
    ctx: CanvasRenderingContext2D,
    theme: ThemePalette,
    factor: number,
    isFar: boolean
  ): void {
    const offsetX = -this.camX * factor;
    const baseY = this.viewH * (isFar ? 0.8 : 0.88);
    const kind = this.currentRoom.theme;

    ctx.save();
    if (isFar) {
      const step = kind === 'frost' ? 210 : kind === 'foundry' ? 200 : 185;
      const start = Math.floor((-offsetX - 240) / step) * step;
      for (let x = start; x < start + this.viewW + step * 3; x += step) {
        const px = x + offsetX;
        const seed = Math.abs(Math.sin(x * 0.017));
        const h = 180 + Math.floor(seed * 5) * 34;

        ctx.fillStyle = theme.farSil;
        if (kind === 'frost') {
          // Jagged glacier mountain peaks
          ctx.beginPath();
          ctx.moveTo(px - 45, baseY + 200);
          ctx.lineTo(px + step * 0.45, baseY - h - 75);
          ctx.lineTo(px + step * 0.92, baseY - h * 0.3);
          ctx.lineTo(px + step + 40, baseY + 200);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = theme.windowLit;
          ctx.beginPath();
          ctx.moveTo(px + step * 0.45, baseY - h - 75);
          ctx.lineTo(px + step * 0.56, baseY - h + 28);
          ctx.lineTo(px + step * 0.39, baseY - h + 16);
          ctx.closePath();
          ctx.fill();
        } else if (kind === 'foundry') {
          // Industrial furnace stacks & sawtooth factory roofs
          ctx.fillRect(px, baseY - h * 0.85, 44, h + 220);
          ctx.fillRect(px + 44, baseY - h * 0.5, step - 44, h + 160);
          ctx.fillStyle = 'rgba(255, 132, 46, 0.14)';
          ctx.fillRect(px + 8, baseY - h * 0.85 - 24, 28, 12);
          ctx.fillRect(px + 72, baseY - h * 0.38, 28, 42);
        } else if (kind === 'abyss') {
          // Twisted void monolith obelisks & floating shards
          ctx.beginPath();
          ctx.moveTo(px + 12, baseY + 200);
          ctx.lineTo(px + 28, baseY - h - 55);
          ctx.lineTo(px + 54, baseY - h - 18);
          ctx.lineTo(px + 62, baseY + 200);
          ctx.closePath();
          ctx.fill();
          const driftY = Math.sin(this.ambientTime * 0.9 + x * 0.02) * 8;
          ctx.fillStyle = hexToRgba('#b868e8', 0.16);
          ctx.beginPath();
          ctx.moveTo(px + 115, baseY - h * 0.82 + driftY);
          ctx.lineTo(px + 132, baseY - h * 0.65 + driftY);
          ctx.lineTo(px + 115, baseY - h * 0.48 + driftY);
          ctx.lineTo(px + 98, baseY - h * 0.65 + driftY);
          ctx.closePath();
          ctx.fill();
        } else if (kind === 'crown') {
          // Stepped imperial ziggurat towers
          ctx.fillRect(px, baseY - h * 0.6, 110, h + 200);
          ctx.fillRect(px + 14, baseY - h * 0.85, 82, h * 0.3);
          ctx.fillRect(px + 28, baseY - h * 1.05, 54, h * 0.25);
          ctx.fillStyle = theme.windowLit;
          ctx.fillRect(px + 48, baseY - h * 0.96, 14, 34);
        } else if (kind === 'crypt') {
          // Stepped ossuary vaults & arched catacomb domes
          ctx.fillRect(px, baseY - h * 0.72, 72, h + 220);
          ctx.beginPath();
          ctx.arc(px + 36, baseY - h * 0.72, 36, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = theme.windowLit;
          ctx.fillRect(px + 28, baseY - h * 0.56, 16, 28);
        } else {
          // Distant cathedral spires, flying buttresses & faint stained-glass lancets
          ctx.fillRect(px, baseY - h, 50, h + 220);
          ctx.beginPath();
          ctx.moveTo(px - 8, baseY - h);
          ctx.lineTo(px + 25, baseY - h - 92);
          ctx.lineTo(px + 58, baseY - h);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(px - 6, baseY - h - 18, 9, 28);
          ctx.fillRect(px + 47, baseY - h - 18, 9, 28);
          ctx.fillStyle = theme.windowLit;
          ctx.beginPath();
          ctx.moveTo(px + 20, baseY - h + 68);
          ctx.quadraticCurveTo(px + 25, baseY - h + 22, px + 30, baseY - h + 68);
          ctx.lineTo(px + 30, baseY - h + 112);
          ctx.lineTo(px + 20, baseY - h + 112);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = theme.farSil;
          ctx.fillRect(px + 50, baseY - 125, step - 50, 300);
          ctx.beginPath();
          ctx.moveTo(px + 50, baseY - 165);
          ctx.quadraticCurveTo(px + 92, baseY - 150, px + 118, baseY - 115);
          ctx.lineTo(px + 104, baseY - 115);
          ctx.quadraticCurveTo(px + 84, baseY - 138, px + 50, baseY - 148);
          ctx.closePath();
          ctx.fill();
        }
      }

      const farHaze = ctx.createLinearGradient(0, baseY - 220, 0, this.viewH);
      farHaze.addColorStop(0, 'rgba(0,0,0,0)');
      farHaze.addColorStop(1, theme.fog);
      ctx.fillStyle = farHaze;
      ctx.fillRect(0, baseY - 220, this.viewW, 300);
    } else {
      const gqRays = this.getGraphicsQuality();
      if (gqRays !== 'low') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rayIndices = gqRays === 'high' ? [-3, -2, -1, 0, 1, 2, 3] : [-2, 0, 2];
        for (const i of rayIndices) {
          const pulse = 0.72 + Math.sin(this.ambientTime * 0.65 + i * 1.3) * 0.28;
          const lx = this.viewW * 0.5 + i * 220 + offsetX * 0.8;
          const rayGrad = ctx.createLinearGradient(lx, 0, lx - 140, this.viewH);
          rayGrad.addColorStop(0, theme.lightShaft);
          rayGrad.addColorStop(0.65, hexToRgba(theme.floorTrim, 0.025 * pulse));
          rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rayGrad;
          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.moveTo(lx - 20, 0);
          ctx.lineTo(lx + 46, 0);
          ctx.lineTo(lx - 92, this.viewH);
          ctx.lineTo(lx - 210, this.viewH);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      const step = kind === 'crown' ? 320 : 290;
      const start = Math.floor((-offsetX - 280) / step) * step;
      for (let x = start; x < start + this.viewW + step * 3; x += step) {
        const px = x + offsetX;
        const archLeft = px + 54;
        const archRight = px + step;
        const archMid = (archLeft + archRight) * 0.5;
        const archTopY = this.viewH * (kind === 'foundry' ? 0.14 : 0.08);
        const springY = this.viewH * 0.3;

        if (kind === 'foundry') {
          // Riveted steel beam truss arch
          ctx.strokeStyle = theme.midSil;
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(px + 28, springY);
          ctx.lineTo(archMid, archTopY);
          ctx.lineTo(archRight, springY);
          ctx.stroke();
          ctx.fillStyle = theme.midSil;
          ctx.fillRect(px, 0, 48, this.viewH);
          ctx.fillStyle = theme.rimLight;
          for (let ry = 20; ry < this.viewH; ry += 42) {
            ctx.fillRect(px + 8, ry, 4, 4);
            ctx.fillRect(px + 36, ry, 4, 4);
          }
        } else if (kind === 'frost') {
          // Translucent icicle stalactites along arch ribs
          ctx.fillStyle = theme.midSil;
          ctx.fillRect(px, 0, 44, this.viewH);
          ctx.fillStyle = 'rgba(196, 234, 255, 0.2)';
          for (let ix = archLeft; ix < archRight; ix += 32) {
            const icH = 26 + (Math.abs(ix * 7) % 34);
            ctx.beginPath();
            ctx.moveTo(ix, 0);
            ctx.lineTo(ix + 14, 0);
            ctx.lineTo(ix + 7, icH);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          // Pointed gothic/crown/crypt/abyss colonnade
          ctx.fillStyle = theme.midSil;
          ctx.beginPath();
          ctx.moveTo(archLeft, 0);
          ctx.lineTo(archRight, 0);
          ctx.lineTo(archRight, springY);
          ctx.quadraticCurveTo(archMid + 38, archTopY + 12, archMid, archTopY);
          ctx.quadraticCurveTo(archMid - 38, archTopY + 12, archLeft, springY);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = theme.rimLight;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(archLeft, springY);
          ctx.quadraticCurveTo(archMid - 38, archTopY + 12, archMid, archTopY);
          ctx.quadraticCurveTo(archMid + 38, archTopY + 12, archRight, springY);
          ctx.stroke();

          ctx.fillStyle = theme.midSil;
          ctx.fillRect(px, 0, 56, this.viewH);
          ctx.fillStyle = theme.pillar;
          ctx.fillRect(px + 6, 0, 9, this.viewH);
          ctx.fillRect(px + 23, 0, 7, this.viewH);
          ctx.fillRect(px + 38, 0, 5, this.viewH);

          ctx.fillStyle = theme.rimLight;
          ctx.globalAlpha = 0.25;
          ctx.fillRect(px + 54, 0, 2, this.viewH);
          ctx.globalAlpha = 1;

          ctx.fillStyle = theme.floorTop;
          ctx.fillRect(px - 6, springY - 8, 68, 10);
          ctx.fillStyle = theme.midSil;
          ctx.fillRect(px - 3, springY + 2, 62, 6);
        }

        // Swaying iron chain & censer lantern
        const sway = Math.sin(this.ambientTime * 0.95 + x * 0.03) * 8;
        const chainLen = 148 + (Math.abs(x * 7) % 3) * 34;
        ctx.strokeStyle = 'rgba(210, 200, 185, 0.2)';
        ctx.lineWidth = 1.6;
        for (let cy = 0; cy < chainLen; cy += 12) {
          const frac = cy / chainLen;
          const cx = archMid + sway * frac * frac;
          if ((cy / 12) % 2 === 0) {
            ctx.beginPath();
            ctx.ellipse(cx, cy + 5, 2.5, 5.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, cy + 10);
            ctx.stroke();
          }
        }
        const censerX = archMid + sway;
        const censerY = chainLen + 10;
        ctx.fillStyle = theme.farSil;
        ctx.beginPath();
        ctx.moveTo(censerX - 7, censerY - 4);
        ctx.lineTo(censerX + 7, censerY - 4);
        ctx.lineTo(censerX + 5, censerY + 9);
        ctx.lineTo(censerX, censerY + 14);
        ctx.lineTo(censerX - 5, censerY + 9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = hexToRgba(theme.floorTrim, 0.55 + Math.sin(this.ambientTime * 6 + x) * 0.2);
        ctx.beginPath();
        ctx.arc(censerX, censerY + 3, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawForegroundFrame(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    const px = -this.camX * 0.18;
    ctx.save();
    ctx.fillStyle = '#050406';

    // Subtle dark foreground gothic corner columns (frame the cathedral depth)
    const leftW = clamp(this.viewW * 0.05, 18, 52);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(leftW + px * 0.12, 0);
    ctx.lineTo(leftW * 0.72 + px * 0.12, this.viewH * 0.26);
    ctx.lineTo(leftW * 0.35 + px * 0.12, this.viewH * 0.52);
    ctx.lineTo(leftW * 0.58 + px * 0.12, this.viewH);
    ctx.lineTo(0, this.viewH);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(this.viewW, 0);
    ctx.lineTo(this.viewW - leftW + px * 0.12, 0);
    ctx.lineTo(this.viewW - leftW * 0.68 + px * 0.12, this.viewH * 0.28);
    ctx.lineTo(this.viewW - leftW * 0.32 + px * 0.12, this.viewH * 0.56);
    ctx.lineTo(this.viewW - leftW * 0.55 + px * 0.12, this.viewH);
    ctx.lineTo(this.viewW, this.viewH);
    ctx.closePath();
    ctx.fill();

    // Subtle foreground out-of-focus drifting ash motes (skipped on Low)
    const gqFg = this.getGraphicsQuality();
    if (gqFg !== 'low') {
      const moteCount = gqFg === 'high' ? 10 : 5;
      ctx.fillStyle = theme.ash;
      for (let i = 0; i < moteCount; i++) {
        const fx =
          (((i * 197 + this.ambientTime * (14 + (i % 3) * 9) + px * 0.9) % (this.viewW + 120)) +
            (this.viewW + 120)) %
            (this.viewW + 120) -
          60;
        const fy =
          (((i * 131 - this.ambientTime * (10 + (i % 2) * 8)) % (this.viewH + 80)) +
            (this.viewH + 80)) %
            (this.viewH + 80) -
          40;
        ctx.globalAlpha = 0.08 + (i % 3) * 0.04;
        ctx.beginPath();
        ctx.arc(fx, fy, 3 + (i % 3) * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private getVisibleXRange(pad = 180): [number, number] {
    const halfW = (this.viewW * 0.5) / Math.max(0.25, this.camZoom);
    return [this.camX - halfW - pad, this.camX + halfW + pad];
  }

  private drawArenaWorld(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    const rl = this.roomLeft;
    const rr = this.roomRight;
    const rc = this.roomCeilY;
    const [visL, visR] = this.getVisibleXRange(240);
    if (this.currentRoom.theme === 'crypt') {
      this.drawBeeCatacombDecor(ctx, theme);
    }
    // Low drifting mist ribbons along floor
    const fogGrad = ctx.createLinearGradient(0, -190, 0, GROUND_Y + 12);
    fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
    fogGrad.addColorStop(0.65, hexToRgba(this.boss.def.accentHex, 0.04));
    fogGrad.addColorStop(1, theme.fog);
    ctx.fillStyle = fogGrad;
    ctx.fillRect(rl - 140, -190, rr - rl + 280, 205);

    ctx.save();
    for (let i = 0; i < 3; i++) {
      const drift = Math.sin(this.ambientTime * (0.28 + i * 0.11) + i * 2.1) * 140;
      const mx = drift + (i - 1) * 240;
      const mg = ctx.createRadialGradient(mx, GROUND_Y - 14 - i * 10, 12, mx, GROUND_Y - 14 - i * 10, 260);
      mg.addColorStop(0, theme.fog);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(mx - 260, GROUND_Y - 75, 520, 80);
    }
    ctx.restore();

    // Ornate wrought-iron braziers grounded cleanly on slopes/floor
    const flicker = Math.sin(this.ambientTime * 8.5) * 0.045 + Math.cos(this.ambientTime * 15) * 0.028;
    for (const bx of this.lastBrazierX) {
      if (bx < visL || bx > visR) continue;
      const by = this.getGroundHeightAt(bx).y;
      // Wide additive glow halo
      const glow = ctx.createRadialGradient(bx, by - 46, 4, bx, by - 46, 175);
      glow.addColorStop(0, hexToRgba(this.boss.def.brazierColor, 0.28 + flicker));
      glow.addColorStop(0.45, hexToRgba(this.boss.def.brazierColor, 0.09 + flicker * 0.4));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by - 46, 175, 0, Math.PI * 2);
      ctx.fill();

      // Clawed wrought-iron tripod pedestal
      ctx.fillStyle = '#0d0b0a';
      ctx.beginPath();
      ctx.moveTo(bx - 16, by);
      ctx.lineTo(bx - 10, by - 22);
      ctx.lineTo(bx + 10, by - 22);
      ctx.lineTo(bx + 16, by);
      ctx.lineTo(bx + 11, by);
      ctx.lineTo(bx + 5, by - 14);
      ctx.lineTo(bx - 5, by - 14);
      ctx.lineTo(bx - 11, by);
      ctx.closePath();
      ctx.fill();

      // Central column & flared iron bowl
      ctx.fillStyle = theme.pillar;
      ctx.fillRect(bx - 6, by - 36, 12, 22);
      ctx.fillStyle = '#201c19';
      ctx.beginPath();
      ctx.moveTo(bx - 21, by - 44);
      ctx.lineTo(bx + 21, by - 44);
      ctx.lineTo(bx + 14, by - 32);
      ctx.lineTo(bx - 14, by - 32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = theme.floorTrim;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glowing ember coal bed
      ctx.fillStyle = this.boss.def.brazierColor;
      ctx.fillRect(bx - 15, by - 46, 30, 3.5);

      // Layered multi-tongue flame
      const fl = 14 + Math.sin(this.ambientTime * 14 + bx) * 4;
      const sway = Math.cos(this.ambientTime * 11 + bx) * 3.5;
      ctx.fillStyle = this.boss.def.brazierColor;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by - 44);
      ctx.quadraticCurveTo(bx - 6, by - 44 - fl * 1.35, bx + sway, by - 44 - fl * 2.2);
      ctx.quadraticCurveTo(bx + 7, by - 44 - fl * 1.3, bx + 12, by - 44);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffe1a6';
      ctx.beginPath();
      ctx.moveTo(bx - 6, by - 44);
      ctx.quadraticCurveTo(bx + sway * 0.5, by - 44 - fl * 1.35, bx + 6, by - 44);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fff9eb';
      ctx.beginPath();
      ctx.arc(bx, by - 47, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Elevated one-way stone platforms with bevels, carved underside corbels & AO shadow
    for (const plat of this.platforms) {
      if (plat.x + plat.w < visL || plat.x > visR) continue;
      // Soft drop ambient occlusion beneath platform
      const platAo = ctx.createLinearGradient(0, plat.y + plat.h, 0, plat.y + plat.h + 26);
      platAo.addColorStop(0, 'rgba(0,0,0,0.48)');
      platAo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = platAo;
      ctx.fillRect(plat.x + 6, plat.y + plat.h, plat.w - 12, 26);

      // Platform underside carved body
      ctx.fillStyle = theme.platformBody;
      ctx.beginPath();
      ctx.moveTo(plat.x, plat.y);
      ctx.lineTo(plat.x + plat.w, plat.y);
      ctx.lineTo(plat.x + plat.w - 4, plat.y + plat.h);
      ctx.lineTo(plat.x + 4, plat.y + plat.h);
      ctx.closePath();
      ctx.fill();

      // Masonry joints inside platform
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.5;
      for (let sx = plat.x + 36; sx < plat.x + plat.w - 12; sx += 38) {
        ctx.beginPath();
        ctx.moveTo(sx, plat.y + 6);
        ctx.lineTo(sx, plat.y + plat.h);
        ctx.stroke();
      }

      // Highlighted beveled top ledge
      ctx.fillStyle = theme.platformTop;
      ctx.fillRect(plat.x - 3, plat.y, plat.w + 6, 7);
      ctx.fillStyle = theme.floorTrim;
      ctx.fillRect(plat.x - 3, plat.y, plat.w + 6, 2.2);

      // Subtle themed moss/frost/ember edge accent tufts
      ctx.fillStyle = theme.edgeAccent;
      ctx.fillRect(plat.x + 12, plat.y + 6, 18, 2.5);
      ctx.fillRect(plat.x + plat.w - 34, plat.y + 6, 16, 2.5);

      // Carved stone underside corbels + tapered arch rib
      ctx.fillStyle = theme.farSil;
      ctx.beginPath();
      ctx.moveTo(plat.x + 12, plat.y + plat.h);
      ctx.lineTo(plat.x + 32, plat.y + plat.h);
      ctx.lineTo(plat.x + 24, plat.y + plat.h + 15);
      ctx.lineTo(plat.x + 12, plat.y + plat.h + 12);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(plat.x + plat.w - 32, plat.y + plat.h);
      ctx.lineTo(plat.x + plat.w - 12, plat.y + plat.h);
      ctx.lineTo(plat.x + plat.w - 12, plat.y + plat.h + 12);
      ctx.lineTo(plat.x + plat.w - 24, plat.y + plat.h + 15);
      ctx.closePath();
      ctx.fill();
    }

    // Solid ground floor with deep shaded multi-course masonry
    const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 210);
    floorGrad.addColorStop(0, theme.platformBody);
    floorGrad.addColorStop(0.22, theme.floorBody);
    floorGrad.addColorStop(1, '#050406');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(rl - 260, GROUND_Y, rr - rl + 520, 320);

    // Individual shaded ashlar stone blocks + cracks (viewport-culled for 3x world performance)
    const tileStart = Math.max(rl - 220, Math.floor(visL / 64) * 64);
    const tileEnd = Math.min(rr + 220, visR + 64);
    for (let x = tileStart; x < tileEnd; x += 64) {
      const shade = ((Math.abs(x * 19) % 5) - 2) * 0.015;
      if (shade > 0) {
        ctx.fillStyle = `rgba(255,245,230,${shade})`;
        ctx.fillRect(x + 2, GROUND_Y + 12, 60, 26);
      } else {
        ctx.fillStyle = `rgba(0,0,0,${-shade * 2.5})`;
        ctx.fillRect(x + 2, GROUND_Y + 12, 60, 26);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, GROUND_Y + 11, 64, 28);
      ctx.strokeRect(x - 32, GROUND_Y + 39, 64, 28);
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 3, GROUND_Y + 13);
      ctx.lineTo(x + 60, GROUND_Y + 13);
      ctx.stroke();

      // Occasional hairline weathered crack
      if (Math.abs(x * 13) % 7 === 0) {
        ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.beginPath();
        ctx.moveTo(x + 26, GROUND_Y + 1);
        ctx.lineTo(x + 31, GROUND_Y + 16);
        ctx.lineTo(x + 24, GROUND_Y + 26);
        ctx.stroke();
      }
    }

    // Crisp beveled walkable floor lip & light bounce
    ctx.fillStyle = theme.floorTop;
    ctx.fillRect(rl - 260, GROUND_Y, rr - rl + 520, 11);
    ctx.fillStyle = theme.floorTrim;
    ctx.fillRect(rl - 260, GROUND_Y, rr - rl + 520, 2.5);

    // Sloped terrain ramps, terraces & staircases
    if (this.roomSlopes.length > 0) {
      this.drawSlopes(ctx, theme);
    }

    // Subtle warm bounce glow directly beneath braziers on floor/slope trim
    for (const bx of this.lastBrazierX) {
      if (bx < visL || bx > visR) continue;
      const by = this.getGroundHeightAt(bx).y;
      const bBounce = ctx.createRadialGradient(bx, by + 2, 2, bx, by + 2, 92);
      bBounce.addColorStop(0, hexToRgba(this.boss.def.brazierColor, 0.34 + flicker));
      bBounce.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bBounce;
      ctx.fillRect(bx - 92, by - 2, 184, 16);
    }

    // Solid Left & Right climbable room walls with masonry & corner ambient occlusion
    ctx.fillStyle = theme.floorBody;
    ctx.fillRect(rl - 260, rc - 120, 260, Math.abs(rc) + 420);
    ctx.fillRect(rr, rc - 120, 260, Math.abs(rc) + 420);

    // Wall-to-floor ambient occlusion gradients
    const leftAo = ctx.createLinearGradient(rl, 0, rl + 44, 0);
    leftAo.addColorStop(0, 'rgba(0,0,0,0.62)');
    leftAo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leftAo;
    ctx.fillRect(rl, rc - 40, 44, Math.abs(rc) + 42);

    const rightAo = ctx.createLinearGradient(rr, 0, rr - 44, 0);
    rightAo.addColorStop(0, 'rgba(0,0,0,0.62)');
    rightAo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rightAo;
    ctx.fillRect(rr - 44, rc - 40, 44, Math.abs(rc) + 42);

    // Wall stone courses
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1.2;
    for (let y = rc - 60; y < GROUND_Y; y += 36) {
      ctx.beginPath();
      ctx.moveTo(rl - 60, y);
      ctx.lineTo(rl - 2, y);
      ctx.moveTo(rr + 2, y);
      ctx.lineTo(rr + 60, y);
      ctx.stroke();
    }

    // Inner wall bevel highlights (clearly readable climb/wall-jump grip edges)
    ctx.fillStyle = theme.floorTop;
    ctx.fillRect(rl - 11, rc - 80, 11, Math.abs(rc) + 80);
    ctx.fillRect(rr, rc - 80, 11, Math.abs(rc) + 80);
    ctx.fillStyle = theme.floorTrim;
    ctx.fillRect(rl - 2.5, rc - 80, 2.5, Math.abs(rc) + 80);
    ctx.fillRect(rr, rc - 80, 2.5, Math.abs(rc) + 80);
  }

  private drawSlopes(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    ctx.save();
    for (const s of this.roomSlopes) {
      const sx1 = s.x1 <= s.x2 ? s.x1 : s.x2;
      const sy1 = s.x1 <= s.x2 ? s.y1 : s.y2;
      const sx2 = s.x1 <= s.x2 ? s.x2 : s.x1;
      const sy2 = s.x1 <= s.x2 ? s.y2 : s.y1;
      const span = sx2 - sx1;
      if (span < 2) continue;

      const bodyGrad = ctx.createLinearGradient(0, Math.min(sy1, sy2), 0, GROUND_Y + 24);
      bodyGrad.addColorStop(0, theme.platformBody);
      bodyGrad.addColorStop(0.55, theme.floorBody);
      bodyGrad.addColorStop(1, '#090708');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      if (s.kind === 'steps') {
        const steps = Math.max(3, Math.round(span / 48));
        ctx.moveTo(sx1, GROUND_Y + 14);
        for (let i = 0; i <= steps; i++) {
          const t0 = i / steps;
          const t1 = (i + 1) / steps;
          const stepY = sy1 + (sy2 - sy1) * clamp((t0 + Math.min(1, t1)) * 0.5, 0, 1);
          const xA = sx1 + span * t0;
          const xB = sx1 + span * Math.min(1, t1);
          ctx.lineTo(xA, stepY);
          if (i < steps) ctx.lineTo(xB, stepY);
        }
        ctx.lineTo(sx2, GROUND_Y + 14);
      } else {
        ctx.moveTo(sx1, GROUND_Y + 14);
        ctx.lineTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.lineTo(sx2, GROUND_Y + 14);
      }
      ctx.closePath();
      ctx.fill();

      // Masonry joint ribs inside slope body
      ctx.strokeStyle = 'rgba(0,0,0,0.42)';
      ctx.lineWidth = 1.4;
      for (let mx = sx1 + 48; mx < sx2 - 12; mx += 48) {
        const t = clamp((mx - sx1) / span, 0, 1);
        const topY = sy1 + (sy2 - sy1) * t;
        ctx.beginPath();
        ctx.moveTo(mx, topY + 6);
        ctx.lineTo(mx, GROUND_Y + 8);
        ctx.stroke();
      }

      // Walkable beveled stone top edge + metallic trim
      if (s.kind === 'steps') {
        const steps = Math.max(3, Math.round(span / 48));
        ctx.strokeStyle = theme.floorTrim;
        ctx.lineWidth = 3;
        for (let i = 0; i < steps; i++) {
          const t0 = i / steps;
          const t1 = (i + 1) / steps;
          const stepY = sy1 + (sy2 - sy1) * clamp((t0 + t1) * 0.5, 0, 1);
          const xA = sx1 + span * t0;
          const xB = sx1 + span * t1;
          ctx.fillStyle = theme.floorTop;
          ctx.fillRect(xA, stepY, xB - xA, 7);
          ctx.beginPath();
          ctx.moveTo(xA, stepY);
          ctx.lineTo(xB, stepY);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = theme.floorTop;
        ctx.lineWidth = 9;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(sx1, sy1 + 4);
        ctx.lineTo(sx2, sy2 + 4);
        ctx.stroke();

        ctx.strokeStyle = theme.floorTrim;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawTraps(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    if (!this.currentRoom.hasTraps || this.roomTraps.length === 0) return;
    const [visL, visR] = this.getVisibleXRange(200);
    ctx.save();
    for (const trap of this.roomTraps) {
      if (!trap || !Number.isFinite(trap.x) || !Number.isFinite(trap.y)) continue;
      if (trap.x < visL || trap.x > visR) continue;
      const w = trap.w ?? (trap.kind === 'ember_vent' ? 38 : 68);
      const h = trap.h ?? (trap.kind === 'ember_vent' ? 150 : 34);
      const st = this.getTrapState(trap);

      if (trap.kind === 'pendulum') {
        // Ceiling pivot bracket
        ctx.fillStyle = '#201a16';
        ctx.fillRect(trap.x - 14, trap.y - 10, 28, 12);
        ctx.strokeStyle = theme.floorTrim;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(trap.x - 14, trap.y - 10, 28, 12);

        // Swinging iron chain rod
        ctx.strokeStyle = '#6f665d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(trap.x, trap.y);
        ctx.lineTo(st.bobX, st.bobY);
        ctx.stroke();

        // Crescent executioner axe blade
        ctx.save();
        ctx.translate(st.bobX, st.bobY);
        ctx.rotate(-st.angle);
        ctx.fillStyle = '#3a3430';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0.25, Math.PI - 0.25);
        ctx.quadraticCurveTo(0, 6, -23, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0.42, Math.PI - 0.42);
        ctx.stroke();
        ctx.restore();
      } else if (trap.kind === 'ember_vent') {
        // Iron grate floor vent
        ctx.fillStyle = '#140f0c';
        ctx.fillRect(trap.x - w * 0.5, trap.y - 5, w, 9);
        ctx.strokeStyle = st.phase === 'idle' ? '#574638' : '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(trap.x - w * 0.5, trap.y - 5, w, 9);

        if (st.phase === 'telegraph') {
          const glow = ctx.createRadialGradient(trap.x, trap.y - 4, 2, trap.x, trap.y - 4, w * 0.9);
          glow.addColorStop(0, `rgba(255, 168, 48, ${0.4 + st.progress * 0.45})`);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(trap.x, trap.y - 4, w * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (st.phase === 'active') {
          const activeH = h * Math.sin(clamp(st.progress, 0, 1) * Math.PI);
          if (activeH > 4) {
            const fg = ctx.createLinearGradient(0, trap.y, 0, trap.y - activeH);
            fg.addColorStop(0, '#fff7cc');
            fg.addColorStop(0.25, '#f97316');
            fg.addColorStop(0.75, '#dc2626');
            fg.addColorStop(1, 'rgba(220,38,38,0)');
            ctx.fillStyle = fg;
            ctx.fillRect(trap.x - w * 0.36, trap.y - activeH, w * 0.72, activeH);
          }
        }
      } else {
        // spikes & pressure_plate
        const isPlate = trap.kind === 'pressure_plate';
        ctx.fillStyle = isPlate && st.phase !== 'idle' ? '#92400e' : '#1b1613';
        ctx.fillRect(trap.x - w * 0.5, trap.y - 5, w, 7);
        ctx.strokeStyle = st.phase === 'telegraph' ? '#f59e0b' : st.phase === 'active' ? '#ef4444' : '#6c6054';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(trap.x - w * 0.5, trap.y - 5, w, 7);

        const count = Math.max(3, Math.floor(w / 14));
        const spW = w / count;
        const ext =
          st.phase === 'active'
            ? 1
            : st.phase === 'telegraph'
              ? 0.22 + st.progress * 0.14
              : 0.08;

        for (let i = 0; i < count; i++) {
          const sx = trap.x - w * 0.5 + i * spW + spW * 0.5;
          const sh = Math.max(3, h * ext);
          ctx.fillStyle = st.phase === 'active' ? '#cbd5e1' : st.phase === 'telegraph' ? '#fbbf24' : '#524940';
          ctx.strokeStyle = '#090807';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx - spW * 0.42, trap.y);
          ctx.lineTo(sx, trap.y - sh);
          ctx.lineTo(sx + spW * 0.42, trap.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private drawTelegraphs(ctx: CanvasRenderingContext2D): void {
    const b = this.boss;
    const atk = b.attack;
    if (!atk) return;

    if (atk.phase === 'windup') {
      const p = clamp(atk.timer / atk.windup, 0, 1);
      const isParryGlow = atk.parryable && !atk.unblockable && atk.timer >= atk.windup - 0.3;
      const isUnblockable = Boolean(atk.unblockable);
      const baseHex = isUnblockable
        ? '#ef4444'
        : b.def.arenaTheme === 'frost'
          ? '#8ab4c9'
          : b.def.arenaTheme === 'crypt'
            ? '#f2b238'
            : '#d64531';

      ctx.save();
      if (
        atk.type === 'cleave' ||
        atk.type === 'triple_combo' ||
        atk.type === 'blink_strike' ||
        atk.type === 'fist_slam' ||
        atk.type === 'chain_cleave'
      ) {
        const hx = atk.facingDir === 1 ? b.x - 10 : b.x + 10 - atk.rangeX;
        const hy = b.y - atk.rangeY - 8;
        ctx.fillStyle = hexToRgba(baseHex, isUnblockable ? 0.14 + p * 0.28 : 0.08 + p * 0.22);
        ctx.fillRect(hx, hy, atk.rangeX, atk.rangeY + 12);
        ctx.strokeStyle = isParryGlow
          ? 'rgba(186, 230, 253, 0.98)'
          : isUnblockable
            ? 'rgba(248, 113, 113, 0.95)'
            : hexToRgba(baseHex, 0.45 + p * 0.45);
        ctx.lineWidth = isParryGlow || isUnblockable ? 2.6 : 1.5;
        ctx.strokeRect(hx, hy, atk.rangeX, atk.rangeY + 12);
      } else if (atk.type === 'charge' || atk.type === 'lunge' || atk.type === 'triple_lunge') {
        const len = Math.abs(atk.dashVx) * atk.active;
        const hx = atk.facingDir === 1 ? b.x : b.x - len;
        const hy = b.y - b.h;
        ctx.fillStyle = hexToRgba(baseHex, 0.09 + p * 0.2);
        ctx.fillRect(hx, hy, len, b.h);
        ctx.strokeStyle = isParryGlow ? '#bae6fd' : isUnblockable ? '#f87171' : hexToRgba(baseHex, 0.72);
        ctx.lineWidth = isParryGlow || isUnblockable ? 2.5 : 2;
        ctx.strokeRect(hx, hy, len, b.h);
      } else if (atk.type === 'flurry' || atk.type === 'abyss_vortex') {
        const rx = atk.rangeX;
        ctx.fillStyle = hexToRgba(atk.type === 'abyss_vortex' ? b.def.accentHex : baseHex, 0.09 + p * 0.2);
        ctx.fillRect(b.x - rx, b.y - b.h - 24, rx * 2, b.h + 36);
        ctx.strokeStyle = isParryGlow ? '#bae6fd' : hexToRgba(baseHex, 0.55 + p * 0.35);
        ctx.lineWidth = isParryGlow ? 2.5 : 2;
        ctx.strokeRect(b.x - rx, b.y - b.h - 24, rx * 2, b.h + 36);
      } else if (atk.type === 'supernova') {
        ctx.fillStyle = hexToRgba(b.def.accentHex, 0.14 + p * 0.22);
        ctx.fillRect(b.x - atk.rangeX, CEIL_Y, atk.rangeX - atk.innerRadius, Math.abs(CEIL_Y));
        ctx.fillRect(b.x + atk.innerRadius, CEIL_Y, atk.rangeX - atk.innerRadius, Math.abs(CEIL_Y));
        ctx.strokeStyle = '#f5b971';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x - atk.innerRadius, GROUND_Y - 120, atk.innerRadius * 2, 120);
      } else if (atk.type === 'molten_beam') {
        ctx.translate(b.x, b.y - b.h * 0.58);
        ctx.rotate(atk.beamAngle);
        ctx.fillStyle = hexToRgba(b.def.accentHex, 0.12 + p * 0.22);
        ctx.fillRect(0, -18, atk.rangeX, 36);
        ctx.strokeStyle = hexToRgba(b.def.accentHex, 0.78);
        ctx.lineWidth = 2;
        ctx.strokeRect(0, -18, atk.rangeX, 36);
      } else if (atk.type === 'fire_wave') {
        for (const hOff of [26, 78, 134]) {
          ctx.strokeStyle = hexToRgba(b.def.accentHex, 0.35 + p * 0.48);
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(b.x + atk.facingDir * b.w * 0.5, GROUND_Y - hOff);
          ctx.lineTo(b.x + atk.facingDir * 420, GROUND_Y - hOff);
          ctx.stroke();
        }
      }

      // Crisp overhead parry glint diamond vs crimson unblockable emblem
      if (isParryGlow || isUnblockable) {
        const cx = b.x + atk.facingDir * (b.w * 0.38);
        const cy = b.y - b.h * 0.76;
        const pulse = 1 + Math.sin(this.ambientTime * 28) * 0.18;
        ctx.setLineDash([]);
        ctx.translate(cx, cy);
        if (isUnblockable) {
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.moveTo(0, -11 * pulse);
          ctx.lineTo(9 * pulse, 0);
          ctx.lineTo(0, 11 * pulse);
          ctx.lineTo(-9 * pulse, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff5f5';
          ctx.fillRect(-1.4, -6, 2.8, 7.5);
          ctx.fillRect(-1.4, 3, 2.8, 2.8);
        } else {
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.95)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(0, -12 * pulse);
          ctx.lineTo(8 * pulse, 0);
          ctx.lineTo(0, 12 * pulse);
          ctx.lineTo(-8 * pulse, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-16 * pulse, 0);
          ctx.lineTo(16 * pulse, 0);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (atk.phase === 'active' && atk.type === 'molten_beam') {
      ctx.save();
      ctx.translate(b.x, b.y - b.h * 0.58);
      ctx.rotate(atk.beamAngle);
      const beamGrad = ctx.createLinearGradient(0, 0, atk.rangeX, 0);
      beamGrad.addColorStop(0, 'rgba(255, 245, 210, 0.96)');
      beamGrad.addColorStop(0.25, hexToRgba(b.def.accentHex, 0.9));
      beamGrad.addColorStop(1, hexToRgba(b.def.accentHex, 0.18));
      ctx.fillStyle = beamGrad;
      ctx.fillRect(10, -26, atk.rangeX, 52);
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(10, -9, atk.rangeX * 0.96, 18);
      ctx.restore();
    }
  }

  private drawHazards(ctx: CanvasRenderingContext2D): void {
    for (const h of this.hazards) {
      ctx.save();
      if (h.kind === 'ring') {
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 9;
        ctx.globalAlpha = Math.max(0.2, h.life / h.maxLife);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else if (h.kind === 'shock') {
        const g = ctx.createLinearGradient(h.x, GROUND_Y - h.h, h.x, GROUND_Y);
        g.addColorStop(0, '#fff7e6');
        g.addColorStop(0.45, h.color);
        g.addColorStop(1, hexToRgba(h.color, 0.6));
        ctx.fillStyle = g;
        ctx.globalAlpha = Math.min(1, h.life * 1.4);
        ctx.beginPath();
        ctx.moveTo(h.x - h.w * 0.56, GROUND_Y);
        ctx.quadraticCurveTo(h.x - h.w * 0.14, GROUND_Y - h.h * 0.6, h.x, GROUND_Y - h.h);
        ctx.quadraticCurveTo(h.x + h.w * 0.14, GROUND_Y - h.h * 0.6, h.x + h.w * 0.56, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      } else if (h.kind === 'wave') {
        const wg = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, Math.max(h.w, h.h) * 0.72);
        wg.addColorStop(0, '#fff9eb');
        wg.addColorStop(0.55, h.color);
        wg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, h.w * 0.78, h.h * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'pool') {
        if (h.warmup > 0) {
          ctx.strokeStyle = hexToRgba(h.color, 0.72);
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(h.x - h.w * 0.5, GROUND_Y - 12, h.w, 12);
        } else {
          ctx.globalAlpha = Math.min(1, h.life);
          ctx.fillStyle = hexToRgba(h.color, 0.82);
          ctx.fillRect(h.x - h.w * 0.5, GROUND_Y - 14, h.w, 14);
          ctx.fillStyle = '#fff2c2';
          ctx.fillRect(h.x - h.w * 0.42, GROUND_Y - 14, h.w * 0.84, 3);
        }
      } else if (h.kind === 'pillar' || h.kind === 'meteor') {
        if (h.warmup > 0) {
          const denom = Math.max(0.1, h.warmupMax ?? 0.7);
          const progress = clamp(1 - h.warmup / denom, 0, 1);
          ctx.fillStyle = hexToRgba(h.color, 0.1 + progress * 0.22);
          ctx.fillRect(h.x - h.w * 0.5, CEIL_Y, h.w, Math.abs(CEIL_Y));
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 2;
          ctx.strokeRect(h.x - h.w * 0.5, CEIL_Y, h.w, Math.abs(CEIL_Y));
          if (h.kind === 'meteor') {
            const my = CEIL_Y + progress * (Math.abs(CEIL_Y) - 24);
            const mg = ctx.createRadialGradient(h.x, my, 4, h.x, my, 32);
            mg.addColorStop(0, '#fffaf0');
            mg.addColorStop(0.5, h.color);
            mg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(h.x, my, 32, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.globalAlpha = Math.max(0, h.life / 0.35);
          ctx.fillStyle = h.color;
          ctx.fillRect(h.x - h.w * 0.5, CEIL_Y, h.w, Math.abs(CEIL_Y));
          ctx.fillStyle = '#fff7e8';
          ctx.fillRect(h.x - h.w * 0.2, CEIL_Y, h.w * 0.4, Math.abs(CEIL_Y));
        }
      } else if (h.kind === 'bolt') {
        const g = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.radius * 1.65);
        g.addColorStop(0, '#fff7e6');
        g.addColorStop(0.55, h.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * 1.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'boomerang') {
        ctx.translate(h.x, h.y);
        ctx.rotate(this.ambientTime * 16);
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 0.85, 0, Math.PI * 1.25);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 0.85, Math.PI, Math.PI * 2.25);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 0.85, 0.15, Math.PI * 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawAfterimages(ctx: CanvasRenderingContext2D): void {
    if (this.getGraphicsQuality() === 'low') return;
    for (const a of this.afterimages) {
      const t = clamp(a.life / a.maxLife, 0, 1);
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.scale(a.facingDir * (a.squashX ?? 1), a.squashY ?? 1);
      ctx.globalAlpha = t * (a.isDash ? 0.44 : 0.3);
      ctx.fillStyle = a.color;

      if (a.isBoss) {
        ctx.beginPath();
        ctx.moveTo(-a.w * 0.42, 0);
        ctx.lineTo(-a.w * 0.56, -a.h * 0.65);
        ctx.lineTo(0, -a.h);
        ctx.lineTo(a.w * 0.44, -a.h * 0.58);
        ctx.lineTo(a.w * 0.36, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        // Articulated Ashbearer ghost silhouette (horns + mask + swept cloak)
        ctx.rotate(a.isDash ? 0.24 : 0);
        ctx.beginPath();
        ctx.moveTo(-16, -6);
        ctx.quadraticCurveTo(-24, -22, -10, -37);
        ctx.lineTo(10, -36);
        ctx.lineTo(13, -14);
        ctx.lineTo(-4, -8);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.arc(2, -43, 11, 0, Math.PI * 2);
        ctx.fill();

        // Swept horns
        ctx.beginPath();
        ctx.moveTo(-5, -50);
        ctx.quadraticCurveTo(-13, -63, -4, -67);
        ctx.quadraticCurveTo(-3, -57, 2, -52);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(6, -50);
        ctx.quadraticCurveTo(13, -63, 7, -65);
        ctx.quadraticCurveTo(7, -56, 3, -52);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawRemotePeers(ctx: CanvasRenderingContext2D): void {
    if (this.remotePeers.size === 0) return;
    const t = this.ambientTime;
    for (const entry of this.remotePeers.values()) {
      const peer = entry.state;
      if (peer.roomId !== this.currentRoom.id) continue;

      const px = entry.renderX;
      const py = entry.renderY;
      const dir = peer.facing;
      const action = peer.action;
      const isDead = action === 'dead';
      const bob =
        action === 'run'
          ? Math.abs(Math.sin(entry.runPhase)) * 3.5
          : action === 'sprint'
            ? Math.abs(Math.sin(entry.runPhase * 1.3)) * 4.4
            : action === 'idle'
              ? Math.sin(t * 2.8) * 1.6
              : 0;
      const tilt =
        action === 'dash'
          ? 0.32 * dir
          : action === 'sprint'
            ? 0.22 * dir
            : action === 'slide'
              ? 0.26 * dir
              : action === 'run'
                ? 0.1 * dir
                : isDead
                  ? 1.1 * dir
                  : 0;

      // Ground contact glow ring (tracks slope height)
      const peerGroundY = this.getGroundHeightAt(px).y;
      const shadowAlpha = clamp(0.45 - Math.abs(peerGroundY - py) / 360, 0.08, 0.45);
      ctx.save();
      ctx.fillStyle = `rgba(92, 212, 255, ${shadowAlpha * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(px, peerGroundY + 2, action === 'crawl' ? 28 : 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (action === 'crawl') {
        // Low prone spectral knight silhouette
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(dir, 1);
        ctx.globalAlpha = 0.84;
        const cWave = Math.sin(t * 7.5 + entry.runPhase);
        ctx.fillStyle = '#0f293d';
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.6;
        // Dragging legs
        ctx.beginPath();
        ctx.roundRect(-30 - cWave * 3, -9, 18, 7, 3);
        ctx.fill();
        ctx.stroke();
        // Low prone torso & cloak
        ctx.beginPath();
        ctx.roundRect(-16, -15, 28, 11, 5);
        ctx.fill();
        ctx.stroke();
        // Reaching hands
        ctx.beginPath();
        ctx.roundRect(10, -8, 15 + cWave * 3, 5, 2);
        ctx.fill();
        ctx.stroke();
        // Low helm + cyan visor
        ctx.beginPath();
        ctx.arc(14, -14, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(17, -16, 4.5, 2.5);
        ctx.restore();
      } else {
        if (action === 'slide') {
          ctx.save();
          ctx.fillStyle = '#f59e0b';
          ctx.globalAlpha = 0.65;
          ctx.fillRect(px - dir * 14, peerGroundY - 3, 10, 3);
          ctx.restore();
        }

        // Dash ghost trail
        if (action === 'dash') {
          for (let i = 1; i <= 2; i++) {
            ctx.save();
            ctx.globalAlpha = 0.24 - i * 0.08;
            ctx.fillStyle = '#67e8f9';
            ctx.beginPath();
            ctx.roundRect(px - dir * i * 16 - 9, py - 50, 18, 44, 6);
            ctx.fill();
            ctx.restore();
          }
        }

        ctx.save();
        ctx.translate(px, py - bob);
        ctx.rotate(tilt);
        ctx.globalAlpha = isDead ? 0.42 : 0.84;

        // Soft spectral aura
        const auraGrad = ctx.createRadialGradient(0, -28, 4, 0, -28, 34);
        auraGrad.addColorStop(
          0,
          action === 'heal'
            ? 'rgba(250, 204, 102, 0.34)'
            : isDead
              ? 'rgba(148, 163, 184, 0.18)'
              : 'rgba(103, 232, 249, 0.28)'
        );
        auraGrad.addColorStop(1, 'rgba(103, 232, 249, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, -28, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.scale(dir, 1);

        // Flowing co-op spectral cloak
        const wave = Math.sin(t * 5.2 + entry.runPhase) * (action === 'run' ? 5 : 2.5);
        ctx.fillStyle = isDead ? 'rgba(148, 163, 184, 0.5)' : 'rgba(56, 189, 248, 0.48)';
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-4, -38);
        ctx.lineTo(-22 - wave * 0.4, -22 + wave * 0.3);
        ctx.lineTo(-26 - wave, -6);
        ctx.lineTo(-6, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Legs
        const stride = action === 'run' ? Math.sin(entry.runPhase) * 8 : action === 'jump' ? 4 : 0;
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-3, -18);
        ctx.lineTo(-4 - stride, -2);
        ctx.moveTo(4, -18);
        ctx.lineTo(5 + stride, -2);
        ctx.stroke();

        // Armored spectral torso
        ctx.fillStyle = '#0f293d';
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-10, -40, 20, 24, 5);
        ctx.fill();
        ctx.stroke();

        // Pauldrons & gold trim
        ctx.fillStyle = '#f5d29c';
        ctx.fillRect(-11, -39, 22, 3);

        // Helm with glowing cyan visor
        ctx.fillStyle = '#16354d';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(1, -48, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Visor glow slit
        ctx.fillStyle = action === 'heal' ? '#fde68a' : '#67e8f9';
        ctx.fillRect(3, -50, 7, 3);

        // Small spectral crest/plume
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(-2, -57);
        ctx.lineTo(-9, -64 + wave * 0.25);
        ctx.lineTo(4, -58);
        ctx.closePath();
        ctx.fill();

        // Co-op sword arc on attack
        if (action === 'attack') {
          ctx.save();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(12, -26, 36, -Math.PI * 0.55, Math.PI * 0.35);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(245, 210, 156, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(14, -26, 39, -Math.PI * 0.48, Math.PI * 0.28);
          ctx.stroke();
          ctx.restore();
        } else {
          // Resting spectral blade
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(8, -26);
          ctx.lineTo(24, -14);
          ctx.stroke();
        }

        // Golden flask aura on heal
        if (action === 'heal') {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, -28, 22 + Math.sin(t * 14) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }

      // Floating name tag + compact HP bar (always upright above head)
      const labelY = py - (action === 'crawl' ? 40 : 74) - (isDead ? -14 : 0);
      const hpPct = clamp(peer.hp / Math.max(1, peer.maxHp), 0, 1);
      const barW = 46;
      const barH = 4;

      ctx.save();
      ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
      const label = peer.name || (peer.role === 'host' ? 'Host' : 'Knight');
      const tw = ctx.measureText(label).width;
      const padX = 7;
      const boxW = Math.max(barW + 8, tw + padX * 2);

      // Subtle translucent obsidian pill behind name tag
      ctx.fillStyle = 'rgba(10, 14, 18, 0.78)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px - boxW / 2, labelY - 14, boxW, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px, labelY - 4);

      // Tiny partner HP bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(px - barW / 2, labelY + 9, barW, barH);
      ctx.fillStyle =
        hpPct > 0.5 ? '#34d399' : hpPct > 0.25 ? '#fbbf24' : '#f87171';
      ctx.fillRect(px - barW / 2, labelY + 9, barW * hpPct, barH);
      ctx.restore();
    }
  }

  private drawRemotePeerIndicators(ctx: CanvasRenderingContext2D): void {
    if (this.remotePeers.size === 0 || !this.currentRoom) return;
    const anchorY = this.isLandscapeCompact() ? this.viewH * 0.59 : this.viewH * 0.54;
    const padX = 24;
    const padTop = this.isLandscapeCompact() ? 92 : 108;
    const padBottom = this.isLandscapeCompact() ? 96 : 120;

    for (const entry of this.remotePeers.values()) {
      const peer = entry.state;
      if (peer.roomId !== this.currentRoom.id) continue;

      const sx = (entry.renderX - this.camX) * this.camZoom + this.viewW * 0.5;
      const sy = (entry.renderY - 28 - this.camY) * this.camZoom + anchorY;
      const onScreen =
        sx >= 16 && sx <= this.viewW - 16 && sy >= 24 && sy <= this.viewH - 24;
      if (onScreen) continue;

      const ix = clamp(sx, padX, Math.max(padX, this.viewW - padX));
      const iy = clamp(sy, padTop, Math.max(padTop, this.viewH - padBottom));
      const angle = Math.atan2(sy - iy, sx - ix);
      const distMeters = Math.max(1, Math.round(Math.hypot(entry.renderX - this.player.x, entry.renderY - this.player.y) / 36));
      const hpPct = clamp(peer.hp / Math.max(1, peer.maxHp), 0, 1);
      const ringColor = peer.action === 'dead' ? '#94a3b8' : hpPct > 0.5 ? '#38bdf8' : hpPct > 0.25 ? '#fbbf24' : '#f87171';

      ctx.save();
      ctx.translate(ix, iy);

      // Subtle glowing halo
      ctx.fillStyle = 'rgba(10, 18, 28, 0.88)';
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Directional chevron pointing toward partner
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = ringColor;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(14, -5);
      ctx.lineTo(14, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Peer distance label
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '700 9px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${distMeters}m`, 0, 0.5);
      ctx.restore();
    }
  }

  private drawKnightEnteringDoorway(
    ctx: CanvasRenderingContext2D,
    skin: CharacterSkinDef,
    sword: SwordSkinDef,
    prog: number
  ): void {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Knight stepping away into depth: subtle scale down and gentle upward shift
    const depthScale = 1 - prog * 0.08;
    ctx.scale(depthScale, depthScale);

    // Door entry golden/ambient rim glow from doorway
    const doorGlow = ctx.createRadialGradient(0, -32, 6, 0, -32, 38);
    doorGlow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    doorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = doorGlow;
    ctx.beginPath();
    ctx.arc(0, -32, 38, 0, Math.PI * 2);
    ctx.fill();

    // Greaves and boots planted / stepping forward
    const stepOffset = Math.sin(prog * Math.PI * 4) * 3;
    ctx.fillStyle = '#1c1917';
    ctx.strokeStyle = '#0a0a0c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8, -14 - stepOffset, 6, 14, 2);
    ctx.roundRect(2, -14 + stepOffset, 6, 14, 2);
    ctx.fill();
    ctx.stroke();

    // Steel back plates and rear cuisses
    ctx.fillStyle = skin.armorColor;
    ctx.fillRect(-8, -11 - stepOffset, 6, 5);
    ctx.fillRect(2, -11 + stepOffset, 6, 5);

    // Rear torso & spine armor plate
    const backArmor = ctx.createLinearGradient(-12, -37, 12, -12);
    backArmor.addColorStop(0, skin.armorColor);
    backArmor.addColorStop(0.5, '#17171a');
    backArmor.addColorStop(1, '#0c0a09');
    ctx.fillStyle = backArmor;
    ctx.strokeStyle = '#050507';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -36);
    ctx.lineTo(12, -36);
    ctx.lineTo(10, -14);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spine reinforcement line
    ctx.strokeStyle = skin.trimColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(0, -15);
    ctx.stroke();

    // Rear pauldrons on both sides
    ctx.fillStyle = skin.armorColor;
    ctx.strokeStyle = '#08080a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-12, -34, 5.5, 4.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(12, -34, 5.5, 4.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Arms raised and braced forward pushing through doorway
    const pushAngle = 0.2 + Math.sin(prog * Math.PI) * 0.15;
    ctx.strokeStyle = skin.armorColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    // Left arm reaching forward-left
    ctx.beginPath();
    ctx.moveTo(-11, -32);
    ctx.lineTo(-17 - pushAngle * 6, -30);
    ctx.stroke();
    // Right arm reaching forward-right
    ctx.beginPath();
    ctx.moveTo(11, -32);
    ctx.lineTo(17 + pushAngle * 6, -30);
    ctx.stroke();

    // Cloak draped over back falling from shoulders
    ctx.fillStyle = skin.cloakColor;
    ctx.strokeStyle = skin.cloakAccent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, -34);
    ctx.lineTo(-14, -8);
    ctx.lineTo(0, -6);
    ctx.lineTo(14, -8);
    ctx.lineTo(12, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sheathed sword mounted across knight's back beneath mantle
    if (!skin.noSword) {
      ctx.save();
      ctx.translate(0, -28);
      ctx.rotate(-0.85); // diagonal across back scabbard
      ctx.scale(0.85, 0.85);
      drawHeldBlade(ctx, sword, this.save.starterSwordStage ?? 1);
      ctx.restore();
    }

    // Rear of helmet & nape plate
    ctx.fillStyle = skin.armorColor;
    ctx.strokeStyle = '#050507';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -46, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helm crest / horns seen from behind
    ctx.fillStyle = skin.trimColor;
    ctx.beginPath();
    ctx.moveTo(-1, -55);
    ctx.lineTo(-5, -61);
    ctx.lineTo(0, -60);
    ctx.lineTo(5, -61);
    ctx.lineTo(1, -55);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const theme = ARENA_THEMES[this.boss.def.arenaTheme];
    const skin = getCharacterSkin(this.save.equippedSkin);
    const sword = getSwordSkin(this.save.equippedSwordSkin);

    if (this.transitionState === 'out') {
      const prog = clamp(this.transitionTimer / Math.max(0.01, this.transitionDuration), 0, 1);
      this.drawKnightEnteringDoorway(ctx, skin, sword, prog);
      return;
    }

    // Ambient occlusion ground contact shadow (tracks slopes!)
    const floorY = this.getGroundHeightAt(p.x).y;
    const shadowAlpha = clamp(0.5 - Math.abs(floorY - p.y) / 360, 0.08, 0.5);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(p.x, floorY + 2, (p.crouching ? 29 : 21) * (0.68 + shadowAlpha * 0.65), 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const isDead = p.state === 'dead' || this.deathLifecycle === 'dying' || this.deathLifecycle === 'dead';
    const deathProg = isDead ? clamp(this.deathAnimTimer / 1.9, 0, 1) : 0;
    const fallT = isDead ? clamp(deathProg / 0.34, 0, 1) : 0;
    const dissolveT = isDead ? clamp((deathProg - 0.34) / 0.66, 0, 1) : 0;
    const bodyAlpha = isDead ? clamp((1 - dissolveT) * 0.94, 0.08, 1) : 1;

    // Dedicated 3-phase Crawl choreography: Knee-Drop transition vs Steady Prone Crawl
    if (!isDead && p.state !== 'slide' && p.crawlBlend > 0.04) {
      if (p.crawlBlend < 0.96) {
        this.drawPlayerCrawlTransition(ctx, skin, sword);
      } else {
        this.drawPlayerProneCrawl(ctx, skin, sword);
      }
      return;
    }

    // Dropped sword resting beside fallen knight on stone floor (never drawn for Anwar Abu Ras)
    if (isDead && !skin.noSword) {
      ctx.save();
      ctx.translate(p.x + p.facingDir * (12 + fallT * 14), p.y - 3);
      ctx.scale(p.facingDir, 1);
      ctx.rotate(1.48);
      ctx.globalAlpha = clamp(1 - dissolveT * 0.72, 0.2, 0.95);
      drawHeldBlade(ctx, sword, this.save.starterSwordStage ?? 1);
      ctx.restore();
    }

    // Flowing skin-styled cloak with ink contour & rim highlight (omitted for athletic Adem Tichach & brawler Mohamed El Muadal)
    if (skin.helmStyle !== 'athlete_miasma' && skin.helmStyle !== 'brawler_cap') {
      ctx.save();
      ctx.globalAlpha = isDead ? clamp((1 - dissolveT) * 0.85, 0.05, 0.9) : 1;
      ctx.beginPath();
      ctx.moveTo(p.cloakPoints[0].x, p.cloakPoints[0].y);
      for (let i = 1; i < p.cloakPoints.length; i++) {
        ctx.lineTo(p.cloakPoints[i].x, p.cloakPoints[i].y - i * (skin.cloakStyle === 'wing_cape' ? 2.6 : 1.4));
      }
      const last = p.cloakPoints[p.cloakPoints.length - 1];
      ctx.lineTo(last.x - p.facingDir * (skin.cloakStyle === 'flowing_royal' ? 14 : 8), last.y + 4);
      ctx.lineTo(last.x - p.facingDir * 2, last.y + (skin.cloakStyle === 'split' ? 2 : 11));
      for (let i = p.cloakPoints.length - 1; i >= 1; i--) {
        ctx.lineTo(p.cloakPoints[i].x - p.facingDir * 4, p.cloakPoints[i].y + 12 + i * 2.2);
      }
      ctx.closePath();

      const cloakGrad = ctx.createLinearGradient(
        p.cloakPoints[0].x,
        p.cloakPoints[0].y,
        last.x,
        last.y + 10
      );
      if (p.hitFlash > 0.2) {
        cloakGrad.addColorStop(0, '#f06e64');
        cloakGrad.addColorStop(1, '#7c211c');
      } else {
        cloakGrad.addColorStop(0, skin.cloakColor);
        cloakGrad.addColorStop(1, skin.cloakAccent);
      }
      ctx.fillStyle = cloakGrad;
      ctx.fill();
      ctx.strokeStyle = '#07070a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Subtle rim light catching top edge of cloak
      const starterStage = this.save.starterStage ?? 1;
      const isEclipse = skin.helmStyle === 'eclipse_ridged';
      ctx.strokeStyle =
        isEclipse && starterStage >= 2
          ? '#38bdf8'
          : skin.cloakStyle === 'shadow_wisps'
            ? skin.trailColor
            : theme.rimLight;
      ctx.lineWidth =
        isEclipse && starterStage >= 3
          ? 2.0
          : skin.cloakStyle === 'shadow_wisps'
            ? 1.8
            : 1.2;
      ctx.beginPath();
      ctx.moveTo(p.cloakPoints[0].x, p.cloakPoints[0].y);
      for (let i = 1; i < p.cloakPoints.length; i++) {
        ctx.lineTo(p.cloakPoints[i].x, p.cloakPoints[i].y - i * 1.4);
      }
      ctx.stroke();

      // Stage 2+ glowing cyan hem accents along tattered dark-blue cloak
      if (isEclipse && starterStage >= 2) {
        ctx.strokeStyle = starterStage >= 3 ? 'rgba(125, 211, 252, 0.82)' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(last.x - p.facingDir * 8, last.y + 4);
        ctx.lineTo(last.x - p.facingDir * 2, last.y + 11);
        ctx.lineTo(p.cloakPoints[1].x - p.facingDir * 4, p.cloakPoints[1].y + 14.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.grounded && !isDead && this.playerSlopeAngle !== 0) {
      ctx.rotate(this.playerSlopeAngle * 0.65);
    }
    ctx.scale(p.facingDir * p.squashX, p.squashY);

    if (isDead) {
      const easedFall = 1 - Math.pow(1 - fallT, 3);
      ctx.globalAlpha = bodyAlpha;
      ctx.translate(-easedFall * 4, -easedFall * 6);
      ctx.rotate(-easedFall * Math.PI * 0.46);
    } else if (p.state === 'slide') {
      ctx.translate(0, 4);
      ctx.rotate(0.24);
    } else if (p.state === 'dash') {
      ctx.rotate(0.28);
      ctx.translate(0, 3);
    } else if (p.isSprinting && Math.abs(p.vx) > 40) {
      ctx.rotate(0.18);
    } else if (p.wallDir !== 0 && !p.grounded) {
      ctx.rotate(p.wallDir * p.facingDir * -0.15);
    } else if (!p.grounded) {
      ctx.rotate(clamp(p.vy * 0.00024, -0.12, 0.14));
    } else if (Math.abs(p.vx) > 40) {
      ctx.rotate(0.08);
    }

    // Soft character aura tinted by active skin / buff
    const starterStage = this.save.starterStage ?? 1;
    const isEclipse = skin.helmStyle === 'eclipse_ridged';
    const auraColor = this.activeBuff
      ? BUFF_META[this.activeBuff.kind].color
      : isEclipse && starterStage >= 3
        ? '#38bdf8'
        : skin.particleColor;
    const auraRadius = isEclipse && starterStage >= 3 ? 48 : isEclipse && starterStage === 2 ? 43 : 40;
    const aura = ctx.createRadialGradient(0, -p.h * 0.56, 4, 0, -p.h * 0.56, auraRadius);
    aura.addColorStop(0, `${auraColor}${isEclipse && starterStage >= 3 ? '42' : '2e'}`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -p.h * 0.56, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Stage 3 Eclipse Sovereign orbiting cyan motes
    if (isEclipse && starterStage >= 3 && !isDead) {
      for (let m = 0; m < 3; m++) {
        const ang = this.ambientTime * 2.4 + (m * Math.PI * 2) / 3;
        const mx = Math.cos(ang) * 20;
        const my = -p.h * 0.56 + Math.sin(ang) * 9;
        ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
        ctx.beginPath();
        ctx.arc(mx, my, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Focus Heal soul swirl & glowing ember ring
    if (p.state === 'heal') {
      const pulse = 26 + Math.sin(p.stateTimer * 22) * 5;
      ctx.strokeStyle = 'rgba(255, 232, 178, 0.88)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -p.h * 0.52, pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 250, 236, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -p.h * 0.52, pulse * 0.72, p.stateTimer * 10, p.stateTimer * 10 + Math.PI * 1.3);
      ctx.stroke();
    }

    // Parry steel glint arc + tiny star (or Iron Crown Deflect / Miasma Shin Guard / Iron Knuckle Parry)
    if (p.parryActiveTimer > 0) {
      if (skin.helmStyle === 'brawler_cap') {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4.0;
        ctx.beginPath();
        ctx.arc(12, -p.h * 0.56, 29, -1.2, 1.2);
        ctx.stroke();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(14, -p.h * 0.56, 23, -0.92, 0.92);
        ctx.stroke();
      } else if (skin.helmStyle === 'athlete_miasma') {
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(10, -p.h * 0.45, 29, -1.18, 1.18);
        ctx.stroke();
        ctx.strokeStyle = '#f7fee7';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(12, -p.h * 0.45, 23, -0.9, 0.9);
        ctx.stroke();
      } else if (skin.noSword) {
        ctx.strokeStyle = '#ffd978';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(12, -p.h * 0.72, 32, -1.25, 1.25);
        ctx.stroke();
        ctx.strokeStyle = '#fff9df';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(14, -p.h * 0.72, 26, -0.95, 0.95);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(40, -p.h * 0.72, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(10, -p.h * 0.52, 26, -1.15, 1.15);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(34, -p.h * 0.52, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Articulated boots / air-tuck legs (or Adem Tichach athletic striped pants, shin-guards & kicking pose)
    const isAir = !p.grounded;
    const stride = p.grounded && Math.abs(p.vx) > 25 ? Math.sin(p.runCycle) * 7.5 : 0;
    if (skin.helmStyle === 'athlete_miasma') {
      const kicking = !isDead && p.state === 'attack';
      const kt = kicking ? clamp(p.stateTimer / Math.max(0.01, p.stateDuration), 0, 1) : 0;
      const ext = kicking ? Math.sin(kt * Math.PI) : 0;

      // Back planted leg (dark striped athletic trouser + steel shin-guard)
      ctx.fillStyle = '#1b1f26';
      ctx.strokeStyle = '#07080a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-8 - stride * 0.6, -20, 7, 19, 2);
      ctx.fill();
      ctx.stroke();
      // White athletic side stripe
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(-7.2 - stride * 0.6, -18, 1.3, 14);
      // Steel shin-guard & boot
      ctx.fillStyle = '#6c7c90';
      ctx.fillRect(-8 - stride * 0.6, -11, 7, 6);
      ctx.fillStyle = '#2d231b';
      ctx.fillRect(-8 - stride * 0.6, -5, 8.5, 5);

      // Front active leg (dynamically swings out on kicks!)
      ctx.save();
      ctx.translate(2 + stride * 0.5, -18);
      if (kicking) {
        const kickAngle =
          p.slashDir === 'up'
            ? -2.05 * ext
            : p.slashDir === 'down'
              ? 0.95 * ext
              : p.comboStep === 1
                ? -0.95 * ext
                : p.comboStep === 2
                  ? -1.35 * ext
                  : -1.65 * ext;
        ctx.rotate(kickAngle);
      } else if (isAir) {
        ctx.rotate(p.vy < 0 ? -0.42 : 0.25);
      }
      ctx.fillStyle = '#1f252e';
      ctx.strokeStyle = '#07080a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-3.5, 0, 7.5, kicking ? 24 : 18, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(-2.6, 2, 1.4, kicking ? 18 : 13);
      // Highlighted steel shin-guard & boot with faint chartreuse kick glow
      ctx.fillStyle = kicking ? '#bef264' : '#8b9db3';
      ctx.fillRect(-3.5, kicking ? 11 : 7, 7.8, kicking ? 8 : 6);
      ctx.fillStyle = '#33261d';
      ctx.fillRect(-3.5, kicking ? 18.5 : 13, 10, 5.2);
      ctx.restore();

      // Athletic slate-blue breastplate, brown belt & shoulder pauldrons
      const chestGrad = ctx.createLinearGradient(-11, -37, 11, -18);
      if (p.hitFlash > 0.2) {
        chestGrad.addColorStop(0, '#f5887e');
        chestGrad.addColorStop(1, '#9e2b24');
      } else {
        chestGrad.addColorStop(0, '#445873');
        chestGrad.addColorStop(0.6, skin.armorColor);
        chestGrad.addColorStop(1, '#1a2330');
      }
      ctx.fillStyle = chestGrad;
      ctx.strokeStyle = '#07080c';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-11, -36);
      ctx.lineTo(11, -36);
      ctx.lineTo(9.5, -18);
      ctx.lineTo(-9.5, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Metallic chest ridge chevron
      ctx.strokeStyle = skin.trimColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7, -28);
      ctx.lineTo(0, -24);
      ctx.lineTo(7, -28);
      ctx.stroke();

      // Brown leather belt with brass buckle
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(-10, -20, 20, 4.2);
      ctx.fillStyle = '#c89b54';
      ctx.fillRect(-2.5, -20.5, 5, 5.2);

      // Pauldrons & forearm guards
      ctx.fillStyle = '#3d4f66';
      ctx.strokeStyle = '#07080c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-10.5, -34, 5.2, 4.2, -0.25, 0, Math.PI * 2);
      ctx.ellipse(10.5, -34, 5.2, 4.2, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Raised guard fist
      ctx.fillStyle = '#5c6e85';
      ctx.beginPath();
      ctx.roundRect(7, -30, 5.5, 9, 2);
      ctx.fill();
      ctx.stroke();
    } else if (skin.helmStyle === 'brawler_cap') {
      // Mohamed El Muadal: muscular brawler silhouette (tactical trousers, sleeveless iron cuirass, crossed leather straps, bare arms, wraps, iron-knuckle gauntlets)
      ctx.fillStyle = '#1d2026';
      ctx.strokeStyle = '#07080a';
      ctx.lineWidth = 1.6;
      if (isAir) {
        const tuck = p.vy < 0 ? 3 : -2;
        ctx.beginPath();
        ctx.roundRect(-8, -16 + tuck, 7, 13, 2);
        ctx.roundRect(2, -17 - tuck * 0.5, 7, 13, 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(-8 + stride * 0.7, -16, 7.2, 16, 2);
        ctx.roundRect(1.5 - stride * 0.7, -16, 7.2, 16, 2);
        ctx.fill();
        ctx.stroke();
      }
      // Heavy boots
      ctx.fillStyle = '#291e16';
      ctx.fillRect(-8 + stride * 0.7, -5, 8.2, 5);
      ctx.fillRect(1.5 - stride * 0.7, -5, 8.8, 5);

      // Sleeveless dark iron cuirass with frayed under-shirt edge
      const brawlerChest = ctx.createLinearGradient(-12, -38, 12, -16);
      if (p.hitFlash > 0.2) {
        brawlerChest.addColorStop(0, '#f5887e');
        brawlerChest.addColorStop(1, '#9e2b24');
      } else {
        brawlerChest.addColorStop(0, '#3f444f');
        brawlerChest.addColorStop(0.6, skin.armorColor);
        brawlerChest.addColorStop(1, '#191b20');
      }
      ctx.fillStyle = brawlerChest;
      ctx.strokeStyle = '#08080b';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-12.5, -37);
      ctx.lineTo(12.5, -37);
      ctx.lineTo(10.5, -17);
      ctx.lineTo(-10.5, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crossed brown leather straps with silver-brass buckles & thick waist belt
      ctx.strokeStyle = '#7c4e2a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-8, -37);
      ctx.lineTo(8.5, -19);
      ctx.moveTo(8, -37);
      ctx.lineTo(-7.5, -20);
      ctx.stroke();
      ctx.fillStyle = '#b98849';
      ctx.fillRect(-7.5, -33.5, 4, 4);
      ctx.fillRect(4.5, -33.5, 4, 4);
      ctx.fillStyle = '#4e311b';
      ctx.fillRect(-11, -19.5, 22, 4.5);
      ctx.fillStyle = '#9aa3b2';
      ctx.fillRect(-2.5, -20, 5, 5.2);

      // Compute dynamic boxing arm offsets
      const punching = !isDead && (p.state === 'attack' || p.state === 'heavy' || p.state === 'riposte');
      const pt = punching ? clamp(p.stateTimer / Math.max(0.01, p.stateDuration), 0, 1) : 0;
      const guarding = !isDead && (p.guarding || p.parryActiveTimer > 0);
      let leadFx = guarding ? 12 : 11;
      let leadFy = guarding ? -35 : -29;
      let rearFx = guarding ? 7 : 3;
      let rearFy = guarding ? -33 : -27;

      if (punching) {
        if (p.state === 'heavy') {
          if (pt < 0.4) {
            rearFx = -11;
            rearFy = -30;
            leadFx = 10;
            leadFy = -31;
          } else {
            const ext = Math.sin(clamp((pt - 0.4) / 0.6, 0, 1) * Math.PI);
            rearFx = 12 + ext * 26;
            rearFy = -30;
            leadFx = 6;
            leadFy = -28;
          }
        } else if (p.state === 'riposte') {
          const ext = Math.sin(pt * Math.PI);
          leadFx = 10 + ext * 16;
          leadFy = -30 - ext * 22;
        } else if (p.slashDir === 'up' || p.comboStep === 3) {
          const ext = Math.sin(pt * Math.PI);
          leadFx = 9 + ext * 13;
          leadFy = -29 - ext * 20;
        } else if (p.slashDir === 'down') {
          const ext = Math.sin(pt * Math.PI);
          leadFx = 10 + ext * 9;
          leadFy = -28 + ext * 21;
        } else if (p.comboStep === 2) {
          const ext = Math.sin(pt * Math.PI);
          rearFx = 6 + ext * 24;
          rearFy = -30;
          leadFx = 8;
          leadFy = -31;
        } else {
          const ext = Math.sin(pt * Math.PI);
          leadFx = 11 + ext * 22;
          leadFy = -30;
        }
      }

      const drawBoxerArm = (sx: number, sy: number, fx: number, fy: number, isBackArm: boolean) => {
        // Muscular bare upper arm & shoulder
        ctx.strokeStyle = p.hitFlash > 0.2 ? '#f5cfc4' : isBackArm ? '#bd8764' : '#d5a07a';
        ctx.lineWidth = isBackArm ? 6.2 : 6.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(fx, fy);
        ctx.stroke();

        // Brown leather forearm wrap near the wrist
        const wx = sx + (fx - sx) * 0.64;
        const wy = sy + (fy - sy) * 0.64;
        ctx.strokeStyle = '#5c3c24';
        ctx.lineWidth = isBackArm ? 6.6 : 7.2;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(fx, fy);
        ctx.stroke();

        // Heavy fingerless iron knuckle-studded boxing gauntlet
        const isStrikingArm =
          (p.state === 'heavy' && pt >= 0.35 && isBackArm) ||
          ((p.state === 'attack' || p.state === 'riposte') &&
            ((p.comboStep === 2 && isBackArm) || (p.comboStep !== 2 && !isBackArm)));
        ctx.fillStyle = isStrikingArm ? '#f59e0b' : '#252830';
        ctx.strokeStyle = '#08080a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(fx, fy, 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Metallic knuckle studs
        ctx.fillStyle = this.knuckleCounterTimer > 0 || guarding || isStrikingArm ? '#fde68a' : '#9ca3af';
        ctx.fillRect(fx + 1.5, fy - 2.6, 2.2, 5.2);
      };

      // Rear arm drawn behind torso/lead arm, lead arm drawn forward
      drawBoxerArm(-9, -32, rearFx, rearFy, true);
      drawBoxerArm(8, -32, leadFx, leadFy, false);
    } else {
      ctx.fillStyle = skin.armorColor;
      ctx.strokeStyle = '#050507';
      ctx.lineWidth = 1.5;
      if (p.state === 'slide') {
        // Articulated Souls knee-slide:
        // Trailing leg dropped onto knee dragging on stone floor, leading leg bent forward
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = '#050507';
        ctx.lineWidth = 1.6;
        // Trailing thigh & knee dragging along floor
        ctx.beginPath();
        ctx.moveTo(-6, -14);
        ctx.lineTo(-15, -4);
        ctx.lineTo(-24, -3);
        ctx.lineTo(-22, -6);
        ctx.lineTo(-12, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Leading knee bent forward, foot skimming stone
        ctx.beginPath();
        ctx.moveTo(2, -14);
        ctx.lineTo(13, -8);
        ctx.lineTo(10, -2);
        ctx.lineTo(4, -3);
        ctx.lineTo(0, -9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Steel knee-cops and shin plates
        ctx.fillStyle = skin.armorColor;
        ctx.fillRect(-16, -6, 6, 4);
        ctx.fillRect(8, -8, 6, 4);

        // Ground support arm: one hand planted firmly on the floor behind torso for support
        ctx.strokeStyle = skin.armorColor;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, -26);
        ctx.lineTo(-13, -12);
        ctx.lineTo(-11, -1.5);
        ctx.stroke();
        ctx.fillStyle = skin.trimColor;
        ctx.fillRect(-13, -2.5, 5, 2.5);
      } else if (isAir) {
        const tuck = p.vy < 0 ? 3 : -2;
        ctx.beginPath();
        ctx.roundRect(-8, -14 + tuck, 6, 12, 2);
        ctx.roundRect(2, -16 - tuck * 0.6, 6, 12, 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(-7 + stride, -13, 6, 13, 2);
        ctx.roundRect(1 - stride, -13, 6, 13, 2);
        ctx.fill();
        ctx.stroke();
      }

      // Armored dark layered tunic/mantle styled by skin
      const bodyGrad = ctx.createLinearGradient(-12, -37, 12, -10);
      if (p.hitFlash > 0.2) {
        bodyGrad.addColorStop(0, '#f5887e');
        bodyGrad.addColorStop(1, '#9e2b24');
      } else {
        bodyGrad.addColorStop(0, skin.armorColor);
        bodyGrad.addColorStop(1, skin.cloakAccent);
      }
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-12, -36);
      ctx.lineTo(12, -36);
      ctx.lineTo(14, -13);
      ctx.lineTo(7, -8);
      ctx.lineTo(1, -13);
      ctx.lineTo(-5, -8);
      ctx.lineTo(-13, -13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#08080c';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Shoulder mantle cowl & clasp
      ctx.fillStyle = skin.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-13, -34);
      ctx.quadraticCurveTo(0, -40, 13, -34);
      ctx.lineTo(10, -25);
      ctx.quadraticCurveTo(0, -28, -11, -25);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#08080c';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = skin.trimColor;
      ctx.beginPath();
      ctx.arc(4, -31, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Eclipse Knight Stage 2+ reinforced steel pauldrons & glowing cyan chest runes
      if (isEclipse && starterStage >= 2) {
        ctx.fillStyle = starterStage >= 3 ? '#52657d' : '#435266';
        ctx.strokeStyle = '#07090e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(-12.5, -34, 5.2, 4.0, -0.35, 0, Math.PI * 2);
        ctx.ellipse(12.5, -34, 5.2, 4.0, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = starterStage >= 3 ? '#7dd3fc' : '#38bdf8';
        ctx.lineWidth = starterStage >= 3 ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(-4, -27);
        ctx.lineTo(0, -21);
        ctx.lineTo(4, -27);
        if (starterStage >= 3) {
          ctx.moveTo(0, -29);
          ctx.lineTo(0, -16);
        }
        ctx.stroke();
      }
    }

    // Equipped Sword / Blade Skin (completely disabled & omitted for Anwar Abu Ras headbutt-only character)
    if (!isDead && !skin.noSword) {
      const swordStage = this.save.starterSwordStage ?? 1;
      ctx.save();
      if (p.swordSheathT > 0.05 && p.state !== 'attack' && p.state !== 'heavy' && p.state !== 'riposte') {
        // Mounted diagonally across knight's back scabbard while sprinting
        const sheathFrac = p.swordSheathT;
        const handX = 6, handY = -28, backX = -4, backY = -34;
        const curX = handX + (backX - handX) * sheathFrac;
        const curY = handY + (backY - handY) * sheathFrac;
        ctx.translate(curX, curY);
        const curAngle = -0.35 + (-2.25 - (-0.35)) * sheathFrac;
        ctx.rotate(curAngle);
        drawHeldBlade(ctx, sword, swordStage);
      } else if (p.state === 'slide') {
        // During knee-slide, blade is angled low along flank pointing backward
        ctx.translate(2, -18);
        ctx.rotate(1.22);
        drawHeldBlade(ctx, sword, swordStage);
      } else {
        ctx.translate(6, -28);
        let swordAngle = -0.35;
        if (p.state === 'attack') {
          const t = p.stateTimer / p.stateDuration;
          if (p.slashDir === 'up') swordAngle = -1.75 + t * 0.65;
          else if (p.slashDir === 'down') swordAngle = 1.65 - t * 0.45;
          else swordAngle = -1.25 + t * 2.55;
        } else if (p.state === 'heavy') {
          const t = p.stateTimer / p.stateDuration;
          swordAngle = t < 0.3 ? -2.2 : -2.2 + ((t - 0.3) / 0.7) * 3.55;
        } else if (p.guarding || p.parryActiveTimer > 0) {
          swordAngle = -1.18;
        }
        ctx.rotate(swordAngle);
        drawHeldBlade(ctx, sword, swordStage);
      }
      ctx.restore();
    }

    // Distinct head-bobbing physics, lunge tilt, and visor glint for Anwar Abu Ras
    let targetBobY = 0;
    let targetTilt = 0;
    if (skin.helmStyle === 'oversized_iron_head' && !isDead) {
      if (p.state === 'attack') {
        const t = clamp(p.stateTimer / Math.max(0.01, p.stateDuration), 0, 1);
        if (p.slashDir === 'up') {
          targetTilt = t < 0.35 ? -0.48 : 0.15;
          targetBobY = t < 0.35 ? -9 : -2;
        } else {
          // Crisp pullback windup -> skull-first horizontal ram snap -> recoil
          targetTilt = t < 0.2 ? -0.28 : t < 0.58 ? 0.62 : 0.1;
          targetBobY = t < 0.2 ? 3 : -1;
        }
      } else if (p.state === 'heavy') {
        if (p.stateTimer < 0.22) {
          targetTilt = -0.34;
          targetBobY = 5 + Math.sin(p.stateTimer * 48) * 1.5;
        } else {
          targetTilt = 0.72;
          targetBobY = 4;
        }
      } else if (p.state === 'slam' && this.headbuttIsDive) {
        targetTilt = 1.28;
        targetBobY = 2;
      } else if (p.state === 'riposte') {
        const t = clamp(p.stateTimer / Math.max(0.01, p.stateDuration), 0, 1);
        targetTilt = t < 0.3 ? -0.42 : 0.76;
        targetBobY = t < 0.3 ? 4 : -2;
      } else if (p.parryActiveTimer > 0) {
        targetTilt = 0.34;
        targetBobY = -2;
      } else if (p.grounded && Math.abs(p.vx) > 25) {
        targetBobY = Math.sin(p.runCycle * 1.25) * 4.2;
        targetTilt = 0.1 + Math.sin(p.runCycle * 0.62) * 0.08;
      } else if (!p.grounded) {
        targetTilt = clamp(p.vy * 0.00045, -0.2, 0.28);
        targetBobY = -2;
      } else {
        targetBobY = Math.sin(this.ambientTime * 3.1) * 2.1;
        targetTilt = Math.sin(this.ambientTime * 1.8) * 0.04;
      }
      this.headBobSmooth += (targetBobY - this.headBobSmooth) * 0.32;
      this.headTiltSmooth += (targetTilt - this.headTiltSmooth) * 0.34;
    }

    // Equipped Character Skin Helm / Mask / Halo / Crown
    drawCharacterHelm(
      ctx,
      skin,
      p.hitFlash,
      this.playerCombo >= 4 && !isDead,
      skin.helmStyle === 'oversized_iron_head'
        ? { bobY: this.headBobSmooth, tilt: this.headTiltSmooth, glint: this.headGlint }
        : skin.helmStyle === 'brawler_cap' && !isDead
          ? { glint: this.knuckleCounterTimer > 0 ? 0.85 : 0 }
          : skin.helmStyle === 'eclipse_ridged'
            ? { stage: starterStage }
            : undefined
    );

    ctx.restore();
  }

  private drawPlayerProneCrawl(
    ctx: CanvasRenderingContext2D,
    skin: CharacterSkinDef,
    sword: SwordSkinDef
  ): void {
    const p = this.player;
    const moving = Math.abs(p.vx) > 10;
    const phase = p.crawlCycle;
    const limbA = moving ? Math.sin(phase) : 0;
    const limbB = moving ? Math.sin(phase + Math.PI) : 0;
    const bodyBob = moving ? Math.abs(Math.sin(phase)) * 1.4 : Math.sin(this.ambientTime * 2.2) * 0.5;

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.grounded && this.playerSlopeAngle !== 0) {
      ctx.rotate(this.playerSlopeAngle * 0.8);
    }
    ctx.scale(p.facingDir, 1);

    // 1. Far-side dragging knee & boot
    ctx.fillStyle = '#181513';
    ctx.strokeStyle = '#070606';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -8 - bodyBob * 0.4);
    ctx.lineTo(-22 + limbB * 5, -3);
    ctx.lineTo(-32 + limbB * 6, -1.5);
    ctx.lineTo(-31 + limbB * 6, -5);
    ctx.lineTo(-21 + limbB * 5, -7);
    ctx.lineTo(-10, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Far-side reaching arm & planted hand
    ctx.strokeStyle = '#221e1b';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -11 - bodyBob);
    ctx.lineTo(15 + limbB * 4.5, -5.5);
    ctx.lineTo(22 + limbB * 6.5, -1.8);
    ctx.stroke();

    // 3. Back-strapped sword angled flat across the knight's back
    if (!skin.noSword) {
      ctx.save();
      ctx.translate(-2, -16 - bodyBob);
      ctx.rotate(-1.82);
      ctx.scale(0.86, 0.86);
      drawHeldBlade(ctx, sword, this.save.starterSwordStage ?? 1);
      ctx.restore();
    }

    // 4. Low draped cloak hugging the back and dragging along ash
    if (skin.helmStyle !== 'athlete_miasma' && skin.helmStyle !== 'brawler_cap') {
      ctx.fillStyle = p.hitFlash > 0.2 ? '#9e2b24' : skin.cloakColor;
      ctx.strokeStyle = '#07070a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, -15 - bodyBob);
      ctx.quadraticCurveTo(-6, -18 - bodyBob, -24, -10);
      ctx.lineTo(-30 + limbA * 2, -4);
      ctx.lineTo(-14, -6);
      ctx.lineTo(6, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 5. Armored low torso hugging the ground
    ctx.fillStyle = p.hitFlash > 0.2 ? '#f5887e' : skin.armorColor;
    ctx.strokeStyle = '#07070a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-14, -15 - bodyBob, 26, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin.trimColor;
    ctx.fillRect(-10, -14 - bodyBob, 18, 2);

    // 6. Near-side pushing knee & boot with knee-cop plate
    ctx.fillStyle = skin.armorColor;
    ctx.strokeStyle = '#060607';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -9 - bodyBob * 0.4);
    ctx.lineTo(-20 + limbA * 6, -3.5);
    ctx.lineTo(-30 + limbA * 7, -1.5);
    ctx.lineTo(-29 + limbA * 7, -5.5);
    ctx.lineTo(-19 + limbA * 6, -8);
    ctx.lineTo(-9, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin.trimColor;
    ctx.fillRect(-21 + limbA * 6, -6, 4.5, 3);

    // 7. Near-side reaching arm, elbow & gauntlet palm pushing along floor
    ctx.strokeStyle = skin.armorColor;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9, -11 - bodyBob);
    ctx.lineTo(16 + limbA * 5, -6);
    ctx.lineTo(24 + limbA * 7.5, -1.8);
    ctx.stroke();
    ctx.fillStyle = skin.trimColor;
    ctx.fillRect(21.5 + limbA * 7.5, -3.2, 5.5, 2.8);

    // 8. Low forward-looking helm
    ctx.save();
    ctx.translate(15, -11 - bodyBob);
    ctx.scale(0.76, 0.76);
    ctx.rotate(0.28);
    ctx.translate(0, 42);
    drawCharacterHelm(
      ctx,
      skin,
      p.hitFlash,
      this.playerCombo >= 4,
      skin.helmStyle === 'eclipse_ridged' ? { stage: this.save.starterStage ?? 1 } : undefined
    );
    ctx.restore();

    ctx.restore();
  }

  private drawPlayerCrawlTransition(
    ctx: CanvasRenderingContext2D,
    skin: CharacterSkinDef,
    sword: SwordSkinDef
  ): void {
    const p = this.player;
    const t = clamp(p.crawlBlend, 0, 1);
    const bodyY = -28 + t * 14;
    const lean = t * 0.65;

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.grounded && this.playerSlopeAngle !== 0) {
      ctx.rotate(this.playerSlopeAngle * 0.7);
    }
    ctx.scale(p.facingDir, 1);

    // Trailing dropped knee hitting stone floor cleanly
    ctx.fillStyle = '#181513';
    ctx.strokeStyle = '#070606';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, bodyY + 12);
    ctx.lineTo(-14, -3);
    ctx.lineTo(-22, -1);
    ctx.lineTo(-20, -4.5);
    ctx.lineTo(-10, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward bent shin planted solidly
    ctx.fillStyle = skin.armorColor;
    ctx.beginPath();
    ctx.moveTo(4, bodyY + 11);
    ctx.lineTo(12, -9);
    ctx.lineTo(10, -1);
    ctx.lineTo(4, -1.5);
    ctx.lineTo(1, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sword angled securely over shoulder while kneeling down
    if (!skin.noSword) {
      ctx.save();
      ctx.translate(-3, bodyY - 2);
      ctx.rotate(-1.35 - t * 0.45);
      ctx.scale(0.88, 0.88);
      drawHeldBlade(ctx, sword, this.save.starterSwordStage ?? 1);
      ctx.restore();
    }

    // Draped cloak & leaning cuirass
    ctx.save();
    ctx.translate(0, bodyY);
    ctx.rotate(lean);

    if (skin.helmStyle !== 'athlete_miasma' && skin.helmStyle !== 'brawler_cap') {
      ctx.fillStyle = p.hitFlash > 0.2 ? '#9e2b24' : skin.cloakColor;
      ctx.strokeStyle = '#07070a';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(-18, -4, -22, 12);
      ctx.lineTo(-8, 10);
      ctx.lineTo(4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = p.hitFlash > 0.2 ? '#f5887e' : skin.armorColor;
    ctx.strokeStyle = '#07070a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-10, -12, 20, 22, 4);
    ctx.fill();
    ctx.stroke();

    // Planted forward gauntlet reaching stone floor during knee-drop
    ctx.strokeStyle = skin.armorColor;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(12, 2);
    ctx.lineTo(15, 11 * t + 3);
    ctx.stroke();
    ctx.fillStyle = skin.trimColor;
    ctx.fillRect(12.5, 11 * t + 1.5, 5, 2.8);

    // Helm smoothly lowering along arc
    ctx.save();
    ctx.translate(3, -17);
    ctx.scale(0.84, 0.84);
    ctx.translate(0, 42);
    drawCharacterHelm(
      ctx,
      skin,
      p.hitFlash,
      this.playerCombo >= 4,
      skin.helmStyle === 'eclipse_ridged' ? { stage: this.save.starterStage ?? 1 } : undefined
    );
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  private drawBossIntroBackdrop(ctx: CanvasRenderingContext2D): void {
    const b = this.boss;
    const def = b.def;
    const style = def.introStyle ?? 'anvil_kneel';
    const p = clamp(this.bossIntroTimer / Math.max(0.1, this.bossIntroDuration), 0, 1);
    const fadeIn = clamp(p / 0.14, 0, 1);
    const fadeOut = clamp((1 - p) / 0.18, 0, 1);
    const alpha = Math.min(fadeIn, fadeOut);
    const cx = b.x;
    const gy = GROUND_Y;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Subtle theatrical spotlight behind the boss during every intro
    const spotR = 320;
    const spot = ctx.createRadialGradient(cx, gy - b.h * 0.72, 16, cx, gy - b.h * 0.72, spotR);
    spot.addColorStop(0, hexToRgba(def.accentHex, 0.24));
    spot.addColorStop(0.55, hexToRgba(def.accentHex, 0.08));
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(cx - spotR, gy - b.h * 0.72 - spotR, spotR * 2, spotR * 2);

    switch (style) {
      case 'throne_ascent':
      case 'zenith_throne_eclipse': {
        // Towering gothic obsidian/golden throne behind the rising sovereign
        const isFinal = style === 'zenith_throne_eclipse';
        const throneH = isFinal ? 340 : 275;
        const throneW = isFinal ? 168 : 138;
        if (isFinal) {
          // Burning eclipse halo directly above the zenith throne
          ctx.strokeStyle = '#ff9624';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(cx, gy - throneH + 10, 74, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#0c0604';
          ctx.beginPath();
          ctx.arc(cx, gy - throneH + 10, 68, 0, Math.PI * 2);
          ctx.fill();
        }
        // Stepped dais
        ctx.fillStyle = '#141010';
        ctx.fillRect(cx - throneW * 0.75, gy - 16, throneW * 1.5, 16);
        ctx.strokeStyle = hexToRgba(def.accentHex, 0.7);
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - throneW * 0.75, gy - 16, throneW * 1.5, 16);
        // Throne backrest spires
        ctx.fillStyle = '#181211';
        ctx.beginPath();
        ctx.moveTo(cx - throneW * 0.45, gy - 16);
        ctx.lineTo(cx - throneW * 0.52, gy - throneH * 0.8);
        ctx.lineTo(cx - throneW * 0.25, gy - throneH * 0.68);
        ctx.lineTo(cx, gy - throneH);
        ctx.lineTo(cx + throneW * 0.25, gy - throneH * 0.68);
        ctx.lineTo(cx + throneW * 0.52, gy - throneH * 0.8);
        ctx.lineTo(cx + throneW * 0.45, gy - 16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hexToRgba(def.armorTrim, 0.85);
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // Descending ash/light curtains
        ctx.fillStyle = hexToRgba(def.accentHex, 0.14);
        for (let i = -2; i <= 2; i++) {
          ctx.fillRect(cx + i * 38 - 6, gy - 410, 12, 410);
        }
        break;
      }
      case 'feast_devour': {
        // Dark crimson pool & silhouettes of fallen knights at the beast's feast
        ctx.fillStyle = 'rgba(130, 16, 16, 0.55)';
        ctx.beginPath();
        ctx.ellipse(cx + b.facingDir * 14, gy - 2, 118, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        // Two fallen knight armored silhouettes beneath the predator
        for (const side of [-1, 1]) {
          const fx = cx + side * 44;
          ctx.fillStyle = '#1c1816';
          ctx.fillRect(fx - 26, gy - 14, 52, 14);
          ctx.beginPath();
          ctx.arc(fx + side * 18, gy - 16, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#6b5c4d';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fx - 12, gy - 8);
          ctx.lineTo(fx - 44, gy - 28);
          ctx.stroke();
        }
        break;
      }
      case 'soul_harvest':
      case 'wisp_coalesce': {
        // 16 ghostly souls spiralling inward toward the boss's core/weapon
        for (let i = 0; i < 16; i++) {
          const baseAng = (i / 16) * Math.PI * 2 + p * 3.8;
          const dist = Math.max(12, (1 - p * 0.85) * (210 + (i % 3) * 45));
          const sx = cx + Math.cos(baseAng) * dist;
          const sy = gy - b.h * 0.56 + Math.sin(baseAng) * dist * 0.52;
          ctx.strokeStyle = hexToRgba(def.accentHex, 0.65);
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(baseAng + 0.5) * 28, sy + Math.sin(baseAng + 0.5) * 16);
          ctx.stroke();
          ctx.fillStyle = '#fff9e6';
          ctx.beginPath();
          ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'chain_shatter':
      case 'seal_unbinding': {
        // Taut heavy iron chains / glowing rune rings stretching outward then snapping!
        const snap = Math.max(0, (p - 0.5) * 2);
        ctx.strokeStyle = style === 'seal_unbinding' ? hexToRgba(def.accentHex, 0.9 - snap * 0.8) : hexToRgba('#cbd5e1', 0.9 - snap * 0.8);
        ctx.lineWidth = 4.5;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const rStart = 28 + snap * 90;
          const rEnd = 220 + snap * 110;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * rStart, gy - b.h * 0.52 + Math.sin(a) * rStart * 0.72);
          ctx.lineTo(cx + Math.cos(a) * rEnd, gy - b.h * 0.52 + Math.sin(a) * rEnd * 0.72);
          ctx.stroke();
        }
        break;
      }
      case 'serpent_coil':
      case 'lava_geyser': {
        // Twin coiling ember serpents surging up beside the Flame Praetor
        for (const side of [-1, 1]) {
          ctx.strokeStyle = '#ff6b2b';
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const hMax = 210 * clamp(p * 1.4, 0, 1);
          for (let seg = 0; seg <= 10; seg++) {
            const t = seg / 10;
            const sx = cx + side * (54 + Math.sin(t * 7 + p * 8) * 32);
            const sy = gy - t * hMax;
            if (seg === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          // Glowing serpent eye head
          const hx = cx + side * (54 + Math.sin(7 + p * 8) * 32);
          const hy = gy - hMax;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'starscourge_gravity':
      case 'meteor_crater': {
        // Orbiting purple-gold gravity meteors slamming downward
        const col = style === 'starscourge_gravity' ? '#a855f7' : '#ff8c3a';
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + p * 5.2;
          const r = 135 * (1 - clamp((p - 0.5) * 0.7, 0, 0.5));
          const mx = cx + Math.cos(ang) * r;
          const my = gy - b.h * 0.72 + Math.sin(ang) * r * 0.42;
          ctx.fillStyle = '#1d1424';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(mx, my, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'scarlet_duelist_bloom':
      case 'petal_descent':
      case 'bloom_cocoon': {
        // Swirling storm of crimson/gold blossoms framing the duelist
        const pCol = style === 'scarlet_duelist_bloom' ? '#f43f5e' : def.accentHex;
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2 + p * 3.1;
          const rad = 58 + ((i * 37) % 140) * (0.4 + p * 0.75);
          const px = cx + Math.cos(ang) * rad;
          const py = gy - b.h * 0.58 + Math.sin(ang) * rad * 0.54;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang + p * 4);
          ctx.fillStyle = pCol;
          ctx.beginPath();
          ctx.ellipse(0, 0, 8, 3.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      case 'bell_toll': {
        // Giant suspended sanctuary bell swinging above the Bellkeeper
        const swing = Math.sin(p * 14) * 0.34 * (1 - p * 0.55);
        ctx.save();
        ctx.translate(cx, gy - 335);
        ctx.rotate(swing);
        ctx.fillStyle = '#383022';
        ctx.strokeStyle = def.accentHex;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-36, 12);
        ctx.quadraticCurveTo(-48, 72, -62, 108);
        ctx.lineTo(62, 108);
        ctx.quadraticCurveTo(48, 72, 36, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'prism_shatter':
      case 'monolith_crack': {
        // Fracturing glass mirrors / blue glacier monolith exploding outward
        const burst = Math.max(0, (p - 0.48) * 2.2);
        for (let i = 0; i < 7; i++) {
          const ox = (i - 3) * (28 + burst * 42);
          const oy = -burst * ((i * 19) % 65);
          ctx.fillStyle = hexToRgba(style === 'prism_shatter' ? '#e0f2fe' : '#38bdf8', 0.58 * (1 - burst * 0.72));
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx + ox, gy - 210 + oy);
          ctx.lineTo(cx + ox + 16, gy - 90 + oy);
          ctx.lineTo(cx + ox - 14, gy + oy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'eclipse_tear': {
        // Bleeding scarlet eclipse opening high above the arena
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, gy - 295, 52 + p * 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#090306';
        ctx.beginPath();
        ctx.arc(cx, gy - 295, 48 + p * 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(239,68,68,0.18)';
        ctx.fillRect(cx - 26, gy - 245, 52, 245);
        break;
      }
      case 'orbital_blades':
      case 'rime_chorus': {
        // Orbiting golden/frost spears & rune rings around the Sovereign
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + p * 4.4;
          const rx = cx + Math.cos(a) * 145;
          const ry = gy - b.h * 0.62 + Math.sin(a) * 72;
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(a + Math.PI * 0.5);
          ctx.fillStyle = def.accentHex;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(5, 8);
          ctx.lineTo(-5, 8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      default: {
        // Dramatic vertical light beam & rising ember dust (anvil_kneel, slag_forge, gilded_anvil, oath_salute, etc.)
        const beam = ctx.createLinearGradient(cx, gy - 410, cx, gy);
        beam.addColorStop(0, 'rgba(0,0,0,0)');
        beam.addColorStop(0.55, hexToRgba(def.accentHex, 0.22));
        beam.addColorStop(1, hexToRgba(def.accentHex, 0.04));
        ctx.fillStyle = beam;
        ctx.fillRect(cx - 88, gy - 410, 176, 410);
        // Horizontal seal rune ring under feet
        ctx.strokeStyle = hexToRgba(def.accentHex, 0.72);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cx, gy - 2, 118 * clamp(p * 1.6, 0.2, 1), 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  private drawBoss(ctx: CanvasRenderingContext2D): void {
    const b = this.boss;
    const def = b.def;
    const theme = ARENA_THEMES[def.arenaTheme];
    const visualScale = def.scale ?? 1.24;
    const arch = def.archetype ?? 'standard';

    // Stagger recovery warning blink when < 0.95s left
    const staggerWarning =
      b.staggerTimer > 0 && b.staggerTimer < 0.95 && Math.floor(b.staggerTimer * 16) % 2 === 0;

    // Ground contact AO shadow scaled to monumental boss width
    const shadowAlpha = clamp(0.56 - Math.abs(GROUND_Y - b.y) / 420, 0.1, 0.56);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(b.x, GROUND_Y + 3, b.w * 0.76 * visualScale, 10 * Math.min(1.4, visualScale), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.dead) {
      ctx.globalAlpha = clamp(1 - b.deathTimer / 2.2, 0, 1);
    } else if (this.bossIntroActive && (def.silhouette === 'oracle' || def.silhouette === 'specter')) {
      ctx.globalAlpha = clamp(0.2 + (this.bossIntroTimer / Math.max(0.1, this.bossIntroDuration)) * 0.9, 0.2, 1);
    }

    // Phase 2 glowing aura + monumental rim backlight behind boss
    if ((b.phase === 2 || b.phaseTransitioning || arch !== 'standard') && !b.dead) {
      const pulse = (b.phase === 2 ? 0.34 : 0.16) + Math.sin(this.ambientTime * 8) * 0.08;
      const auraR = b.h * visualScale * 0.92;
      const ag = ctx.createRadialGradient(0, -b.h * visualScale * 0.5, 10, 0, -b.h * visualScale * 0.5, auraR);
      ag.addColorStop(0, hexToRgba(def.accentHex, pulse));
      ag.addColorStop(0.55, hexToRgba(def.accentHex, pulse * 0.28));
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, -b.h * visualScale * 0.5, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.scale(b.facingDir * b.squashX * visualScale, b.squashY * visualScale);

    // Expressive telegraph anticipation coil / stagger or faint slump
    if ((b.staggerTimer > 0 || b.faintTimer > 0) && !b.dead) {
      ctx.rotate(b.faintTimer > 0 ? 0.34 + Math.sin(this.ambientTime * 5) * 0.05 : 0.24);
      ctx.translate(0, b.faintTimer > 0 ? 18 : 15);
    } else if (b.attack && b.attack.phase === 'windup') {
      const p = clamp(b.attack.timer / b.attack.windup, 0, 1);
      ctx.translate(-14 * p, 4 * p);
      ctx.rotate(-0.11 * p);
    } else if (b.attack && b.attack.phase === 'active') {
      ctx.translate(8, 0);
      ctx.rotate(0.08);
    }

    const sway = Math.sin(b.cloakPhase) * 10;
    const isFlashing = b.hitFlash > 0.2 || staggerWarning;
    const bodyBase = isFlashing ? '#fff2e0' : def.bodyColor;
    const rimCol = staggerWarning ? '#fbbf24' : b.phase === 2 ? def.accentHex : theme.rimLight;
    const trimCol = isFlashing ? '#ffffff' : b.phase === 2 ? def.accentHex : def.armorTrim;

    // 0. Elden Ring-Inspired Archetype Back Signatures (towering silhouette landmarks)
    if (arch === 'golden_sovereign') {
      // Radiant rotating shattered solar rune lattice behind head/shoulders
      ctx.save();
      ctx.translate(0, -b.h * 0.78);
      ctx.rotate(this.ambientTime * 0.55);
      ctx.strokeStyle = hexToRgba('#fde047', b.phase === 2 ? 0.92 : 0.65);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, b.w * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * b.w * 0.56, Math.sin(a) * b.w * 0.56);
        ctx.lineTo(Math.cos(a) * b.w * 0.92, Math.sin(a) * b.w * 0.92);
        ctx.stroke();
      }
      ctx.restore();
    } else if (arch === 'starscourge') {
      // Orbiting purple-gold gravity meteors around the colossal general
      for (let i = 0; i < 3; i++) {
        const a = this.ambientTime * 2.2 + (i * Math.PI * 2) / 3;
        const mx = Math.cos(a) * b.w * 0.92;
        const my = -b.h * 0.72 + Math.sin(a) * 18;
        ctx.fillStyle = '#1b1124';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (arch === 'scarlet_duelist') {
      // Sweeping crimson/gilded blossom petal wings
      for (let f = 0; f < 5; f++) {
        ctx.fillStyle = f % 2 === 0 ? hexToRgba(def.accentHex, 0.76) : hexToRgba('#881337', 0.62);
        ctx.beginPath();
        ctx.moveTo(-4, -b.h * 0.72);
        ctx.quadraticCurveTo(
          -b.w * (0.95 + f * 0.16),
          -b.h * (1.26 - f * 0.09) + sway * 0.6,
          -b.w * (1.42 - f * 0.12),
          -b.h * (0.82 - f * 0.12) + sway * 0.8
        );
        ctx.quadraticCurveTo(-b.w * 0.58, -b.h * (0.56 - f * 0.08), -4, -b.h * 0.52);
        ctx.closePath();
        ctx.fill();
      }
    } else if (arch === 'flame_praetor') {
      // Twin coiled abyssal ember serpents rising from shoulders
      for (const side of [-1, 1]) {
        ctx.strokeStyle = side === -1 ? '#f97316' : '#dc2626';
        ctx.lineWidth = 5.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * b.w * 0.25, -b.h * 0.68);
        ctx.bezierCurveTo(
          side * b.w * 0.92,
          -b.h * 0.92 + sway * 0.6,
          side * b.w * 0.52,
          -b.h * 1.24,
          side * b.w * 0.96,
          -b.h * 1.12 + sway * 0.5
        );
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(side * b.w * 0.96, -b.h * 1.12 + sway * 0.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'omen_king') {
      // Sweeping asymmetric omen horns + royal golden shackles behind cloak
      ctx.strokeStyle = hexToRgba('#facc15', 0.68);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-b.w * 0.48, -b.h * 0.64);
      ctx.quadraticCurveTo(-b.w * 0.85, -b.h * 0.32, -b.w * 0.72, -b.h * 0.1 + sway * 0.5);
      ctx.stroke();
    }

    // 1. Back silhouette features (wings, sacred astrolabe, wyrm coils)
    if (def.silhouette === 'valkyrie') {
      for (let f = 0; f < 4; f++) {
        ctx.fillStyle = f % 2 === 0 ? hexToRgba(def.armorTrim, 0.72) : def.cloakColor;
        ctx.strokeStyle = '#08070a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, -b.h * 0.68);
        ctx.quadraticCurveTo(
          -b.w * (0.75 + f * 0.14),
          -b.h * (1.16 - f * 0.08) + sway * (0.6 + f * 0.2),
          -b.w * (1.28 - f * 0.14),
          -b.h * (0.86 - f * 0.15) + sway * 0.9
        );
        ctx.quadraticCurveTo(
          -b.w * 0.55,
          -b.h * (0.58 - f * 0.08),
          -4,
          -b.h * 0.55
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (def.silhouette === 'oracle' || def.silhouette === 'specter') {
      ctx.save();
      ctx.translate(-4, -b.h * 0.8);
      ctx.rotate(this.ambientTime * 0.85);
      ctx.strokeStyle = hexToRgba(def.accentHex, 0.78);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, b.w * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * b.w * 0.46, Math.sin(a) * b.w * 0.46);
        ctx.lineTo(Math.cos(a) * b.w * 0.66, Math.sin(a) * b.w * 0.66);
        ctx.stroke();
      }
      ctx.restore();
    } else if (def.silhouette === 'serpent') {
      for (let i = 3; i >= 1; i--) {
        const cx = -i * 25;
        const cy = -18 - Math.sin(b.cloakPhase + i * 0.9) * 14;
        const cr = b.w * (0.42 - i * 0.06);
        ctx.fillStyle = i % 2 === 0 ? bodyBase : def.cloakColor;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Flowing tattered boss royal cape / shroud
    ctx.fillStyle = def.cloakColor;
    ctx.strokeStyle = '#07060a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-b.w * 0.24, -b.h * 0.79);
    ctx.quadraticCurveTo(-b.w * 0.76, -b.h * 0.46, -b.w * 0.94, -b.h * 0.1 + sway * 0.65);
    ctx.lineTo(-b.w * 0.68, -b.h * 0.03 + sway * 0.3);
    ctx.lineTo(-b.w * 0.48, 0);
    ctx.lineTo(b.w * 0.14, -b.h * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Articulated Torso / Carapace per silhouette
    const torsoGrad = ctx.createLinearGradient(-b.w * 0.4, -b.h * 0.85, b.w * 0.4, 0);
    torsoGrad.addColorStop(0, bodyBase);
    torsoGrad.addColorStop(1, '#0d0b10');
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#08070a';
    ctx.lineWidth = 2.4;

    if (def.silhouette === 'beast') {
      // Digitigrade haunches
      ctx.fillRect(-b.w * 0.44, -b.h * 0.34, 14, b.h * 0.34);
      ctx.fillRect(b.w * 0.2, -b.h * 0.34, 14, b.h * 0.34);
      // Muscular hunched torso + jagged mane spines
      ctx.beginPath();
      ctx.ellipse(0, -b.h * 0.44, b.w * 0.62, b.h * 0.32, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-b.w * 0.42, -b.h * 0.66);
      ctx.lineTo(-b.w * 0.24, -b.h * 0.9);
      ctx.lineTo(-b.w * 0.06, -b.h * 0.72);
      ctx.lineTo(b.w * 0.12, -b.h * 0.92);
      ctx.lineTo(b.w * 0.26, -b.h * 0.68);
      ctx.closePath();
      ctx.fill();
    } else if (def.silhouette === 'bell') {
      // Ornate cathedral censer-bell carapace with riveted bands
      ctx.beginPath();
      ctx.moveTo(-b.w * 0.34, -b.h * 0.84);
      ctx.quadraticCurveTo(-b.w * 0.46, -b.h * 0.42, -b.w * 0.56, -b.h * 0.04);
      ctx.lineTo(b.w * 0.56, -b.h * 0.04);
      ctx.quadraticCurveTo(b.w * 0.46, -b.h * 0.42, b.w * 0.34, -b.h * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-b.w * 0.42, -b.h * 0.52);
      ctx.lineTo(b.w * 0.42, -b.h * 0.52);
      ctx.moveTo(-b.w * 0.5, -b.h * 0.22);
      ctx.lineTo(b.w * 0.5, -b.h * 0.22);
      ctx.stroke();
    } else if (def.silhouette === 'specter') {
      // Ethereal tapered wispy shroud
      ctx.beginPath();
      ctx.moveTo(-b.w * 0.38, -b.h * 0.8);
      ctx.lineTo(b.w * 0.36, -b.h * 0.8);
      ctx.lineTo(b.w * 0.44, -b.h * 0.16);
      ctx.lineTo(b.w * 0.16, 0);
      ctx.lineTo(0, -b.h * 0.14);
      ctx.lineTo(-b.w * 0.22, 0);
      ctx.lineTo(-b.w * 0.46, -b.h * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Armored articulated knight/golem/valkyrie/oracle torso + greaves + shoulder pauldrons
      ctx.fillRect(-b.w * 0.26, -b.h * 0.26, 16, b.h * 0.26);
      ctx.fillRect(b.w * 0.1, -b.h * 0.26, 16, b.h * 0.26);
      ctx.beginPath();
      ctx.moveTo(-b.w * 0.44, -b.h * 0.78);
      ctx.lineTo(b.w * 0.42, -b.h * 0.78);
      ctx.lineTo(b.w * 0.32, -b.h * 0.22);
      ctx.lineTo(-b.w * 0.32, -b.h * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Layered shoulder pauldrons
      ctx.fillStyle = def.cloakColor;
      ctx.beginPath();
      ctx.ellipse(-b.w * 0.36, -b.h * 0.74, b.w * 0.22, b.h * 0.13, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(b.w * 0.32, -b.h * 0.74, b.w * 0.2, b.h * 0.12, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Crisp rim light edge along chest facing arena center
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(b.w * 0.38, -b.h * 0.76);
    ctx.lineTo(b.w * 0.28, -b.h * 0.24);
    ctx.stroke();

    // Glowing rune fissure on golems & bells
    if (def.silhouette === 'golem' || def.silhouette === 'bell') {
      ctx.strokeStyle = b.phase === 2 ? def.eyeColor : def.accentHex;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(4, -b.h * 0.68);
      ctx.lineTo(15, -b.h * 0.48);
      ctx.lineTo(2, -b.h * 0.26);
      ctx.stroke();
    }

    // 3. Sculpted Head / Helm / Crown / Horns
    const headX = def.silhouette === 'beast' ? b.w * 0.48 : 4;
    const headY = def.silhouette === 'beast' ? -b.h * 0.56 : -b.h * 0.88;
    ctx.fillStyle =
      def.silhouette === 'valkyrie' || def.silhouette === 'specter' ? '#ebe4d6' : '#1b1615';
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (def.silhouette === 'oracle') {
      ctx.moveTo(headX - b.w * 0.26, headY + 12);
      ctx.lineTo(headX, headY - b.w * 0.62);
      ctx.lineTo(headX + b.w * 0.26, headY + 12);
      ctx.closePath();
    } else if (def.silhouette === 'beast') {
      ctx.ellipse(headX, headY, b.w * 0.32, b.w * 0.2, 0.14, 0, Math.PI * 2);
    } else {
      ctx.arc(headX, headY, b.w * 0.27, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    if (def.silhouette === 'knight' || def.silhouette === 'golem' || def.silhouette === 'serpent') {
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(headX - 4, headY - b.w * 0.2);
      ctx.quadraticCurveTo(headX - 4, headY - b.w * 0.68, headX - 20, headY - b.w * 0.5);
      ctx.moveTo(headX + 4, headY - b.w * 0.2);
      ctx.quadraticCurveTo(headX + 18, headY - b.w * 0.66, headX + 6, headY - b.w * 0.82);
      ctx.stroke();
    }

    // Glowing Eye / Visor Slit with soft halo
    const eyeX = headX + 7.5;
    const eyeY = headY - 1;
    const eg = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, 12);
    eg.addColorStop(0, def.eyeColor);
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 4.2, 2.2, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // 4. Articulated Boss Weapon
    this.drawBossWeapon(ctx, b);

    ctx.restore();

    // Parry glint STAR with radial flare near weapon tip
    if (b.attack && b.attack.phase === 'windup' && b.attack.parryable && b.attack.timer >= b.attack.windup - 0.28) {
      const gx = b.x + b.facingDir * (b.w * 0.68);
      const gy = b.y - b.h * 0.62;
      ctx.save();
      ctx.translate(gx, gy);
      const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
      fg.addColorStop(0, 'rgba(255,255,255,0.95)');
      fg.addColorStop(0.45, 'rgba(186,230,253,0.45)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.ambientTime * 7);
      const s = 24 + Math.sin(this.ambientTime * 36) * 6;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? s : s * 0.2;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Stagger golden weak-point sigil
    if (b.staggerTimer > 0 && !b.dead) {
      const pulse = 1 + Math.sin(this.ambientTime * 16) * 0.14;
      ctx.save();
      ctx.translate(b.x, b.y - b.h * 0.45);
      ctx.scale(pulse, pulse);
      const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, 38);
      sg.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = staggerWarning ? '#ef4444' : '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawBossWeapon(ctx: CanvasRenderingContext2D, b: BossEntity): void {
    const def = b.def;
    const isWindup = b.attack?.phase === 'windup';
    const isActive = b.attack?.phase === 'active';
    const bladeColor = b.phase === 2 ? def.accentHex : def.armorTrim;

    ctx.save();
    ctx.translate(b.w * 0.18, -b.h * 0.54);
    const angle = isWindup ? -1.55 : isActive ? 0.58 : -0.25;
    ctx.rotate(angle);

    switch (def.weapon) {
      case 'greatsword_shield':
      case 'halberd':
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(82, -4.5);
        ctx.lineTo(96, 0);
        ctx.lineTo(82, 5);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#09080b';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#fff5e0';
        ctx.fillRect(6, -1.6, 76, 2.5);
        ctx.fillStyle = '#7c6548';
        ctx.fillRect(-6, -14, 9, 28);
        break;
      case 'great_axe':
        ctx.fillStyle = '#5c5247';
        ctx.fillRect(-14, -3, 94, 6);
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.moveTo(56, -4);
        ctx.quadraticCurveTo(84, -34, 90, 0);
        ctx.quadraticCurveTo(84, 34, 56, 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff5e0';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      case 'twin_glaives':
      case 'spear':
        ctx.fillStyle = '#6c6255';
        ctx.fillRect(-26, -2.5, 110, 5);
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.moveTo(70, -8);
        ctx.lineTo(106, 0);
        ctx.lineTo(70, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff8eb';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        break;
      case 'scythe':
        ctx.fillStyle = '#5c544a';
        ctx.fillRect(-14, -2.5, 98, 5);
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.moveTo(78, -6);
        ctx.quadraticCurveTo(102, 26, 62, 54);
        ctx.quadraticCurveTo(80, 26, 68, -2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff5e0';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        break;
      case 'censer_bell':
      case 'flail':
        ctx.strokeStyle = '#b8ada0';
        ctx.lineWidth = 2;
        for (let lx = 0; lx < 70; lx += 10) {
          ctx.beginPath();
          ctx.ellipse(lx + 5, 0, 5, 2.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.arc(78, 0, def.weapon === 'censer_bell' ? 16 : 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#09080b';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        break;
      case 'whip':
        ctx.strokeStyle = bladeColor;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(34, -28, 66, 30, 96, 0);
        ctx.stroke();
        break;
      case 'scepter':
        ctx.fillStyle = '#7c7263';
        ctx.fillRect(-12, -2.5, 90, 5);
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.moveTo(78, -14);
        ctx.lineTo(92, 0);
        ctx.lineTo(78, 14);
        ctx.lineTo(66, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(78, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'gauntlets':
      case 'claws':
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.arc(isActive ? 44 : 20, 0, def.weapon === 'claws' ? 12 : 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#09080b';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (def.weapon === 'claws') {
          ctx.strokeStyle = '#fff5e0';
          ctx.lineWidth = 2;
          for (const cy of [-7, 0, 7]) {
            ctx.beginPath();
            ctx.moveTo(isActive ? 50 : 26, cy);
            ctx.lineTo(isActive ? 68 : 42, cy + cy * 0.25);
            ctx.stroke();
          }
        }
        break;
    }
    ctx.restore();
  }

  private drawSlashes(ctx: CanvasRenderingContext2D): void {
    for (const s of this.slashes) {
      const t = clamp(s.life / s.maxLife, 0, 1);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = t * 0.98;

      if (s.dir === 'boss_ring') {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 12 * t;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.scale(s.facingDir, 1);
        let rot = 0;
        if (s.dir === 'up') rot = -Math.PI * 0.5;
        else if (s.dir === 'down') rot = Math.PI * 0.5;
        ctx.rotate(rot);

        const tierBoost = s.tier && s.tier >= 2 ? (s.tier >= 3 ? 8 : 4) : 0;
        const outerR = s.radius + (s.dir === 'heavy' || s.dir === 'riposte' ? 18 : 12) + tierBoost;
        const belly = ((s.dir === 'heavy' || s.dir === 'riposte' ? 40 : 28) + tierBoost * 0.7) * (0.4 + t * 0.6);
        const innerR = Math.max(6, outerR - belly);
        const span = 1.35;

        if (this.getGraphicsQuality() === 'high' || tierBoost > 0) {
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 16 + tierBoost * 1.6;
        }
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, -span, span, false);
        ctx.quadraticCurveTo(innerR * 0.68, 0, Math.cos(-span) * outerR, Math.sin(-span) * outerR);
        ctx.closePath();
        ctx.fill();

        if (s.coreColor) {
          ctx.fillStyle = s.coreColor;
          const coreSpan = span * 0.85;
          ctx.beginPath();
          ctx.arc(0, 0, outerR - 2, -coreSpan, coreSpan, false);
          ctx.quadraticCurveTo(
            innerR + belly * 0.38,
            0,
            Math.cos(-coreSpan) * (outerR - 2),
            Math.sin(-coreSpan) * (outerR - 2)
          );
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  private drawShockRings(ctx: CanvasRenderingContext2D): void {
    for (const r of this.shockRings) {
      const t = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.globalAlpha = t * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * t;
      ctx.beginPath();
      if (r.flatY) {
        ctx.ellipse(0, 0, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    const gq = this.getGraphicsQuality();
    for (const p of this.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1) * p.alpha;
      ctx.save();
      ctx.globalAlpha = a;
      const spd = gq === 'low' ? 0 : Math.hypot(p.vx, p.vy);
      if (spd > 135) {
        // High-velocity spark streaks for crisp impact feedback
        const nx = p.vx / spd;
        const ny = p.vy / spd;
        const len = Math.min(gq === 'high' ? 22 : 18, spd * 0.048);
        if (gq === 'high') {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
        }
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - nx * len, p.y - ny * len);
        ctx.lineTo(p.x + nx * len * 0.3, p.y + ny * len * 0.3);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawDamageNumbers(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const d of this.dmgNumbers) {
      const a = clamp(d.life / (d.maxLife * 0.6), 0, 1);
      ctx.globalAlpha = a;
      ctx.font = `700 ${Math.round(18 * d.scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillText(d.text, d.x + 1.5, d.y + 1.5);
      ctx.fillStyle = d.color;
      ctx.fillText(d.text, d.x, d.y);
    }
    ctx.restore();
  }

  // ==================== CONTINUOUS WORLD SIMULATION & BLASPHEMOUS RENDERING ====================

  private hitEnemiesInRect(
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    dmg: number,
    heavy: boolean,
    isPogo: boolean
  ): boolean {
    let any = false;
    const diff = getDifficultyConfig(this.save.difficulty);
    const ashPerk = this.save.activePerks.includes('ash_collector') ? 1.25 : 1;

    for (const e of this.enemies) {
      if (e.dead) continue;
      if (!rectsOverlap(rx, ry, rw, rh, e.x - e.w * 0.5, e.y - e.h, e.w, e.h)) continue;
      any = true;
      const faintBonus = e.faintTimer > 0 ? 1.35 : 1;
      const hitDmg = this.adminOneHitKill
        ? Math.max(e.hp, Math.round(dmg * faintBonus), 99999)
        : Math.round(dmg * faintBonus);
      e.hp = Math.max(0, e.hp - hitDmg);
      e.hitFlash = 1;
      e.vx = this.player.facingDir * (heavy ? 220 : 150);
      if (e.kind !== 'cinder_wisp' && e.faintTimer <= 0) {
        e.state = 'hurt';
        e.stateTimer = 0.24;
      }
      this.spawnSparks(e.x, e.y - e.h * 0.5, heavy ? 16 : 10, '#f4ede2', 90, 240, 220);
      this.spawnDmgNumber(e.x, e.y - e.h - 10, `${hitDmg}`, e.faintTimer > 0 ? '#bef264' : heavy ? '#f5b971' : '#f1ebe2', e.faintTimer > 0 ? 1.18 : heavy ? 1.15 : 0.95);
      soundEngine.playHit(heavy);
      this.hitstopTimer = Math.max(this.hitstopTimer, heavy ? 0.048 : 0.025);
      if (isPogo) {
        this.triggerPogoBounce(e.x, e.y - e.h * 0.7);
      }

      if (e.hp <= 0) {
        e.dead = true;
        e.deathTimer = 0;
        this.callbacks.onEnemySlain?.();
        const ng = this.worldMode && !this.bossRushActive ? getNgPlusModifiers(this.save.ngPlusCycle) : { hpMult: 1, damageMult: 1, rewardMult: 1 };
        const harvester = this.hasCharm('grim_harvester') ? 1.35 : 1;
        const reward = Math.round(e.emberReward * ashPerk * harvester);
        this.callbacks.onCollectResource?.('ash_cache', reward);
        this.grantXp(Math.round((e.elite ? 85 : 38) * (1 + (e.tier - 1) * 0.28) * diff.dropMult * harvester * ng.rewardMult));
        this.spawnSparks(e.x, e.y - e.h * 0.5, 22, '#f59e0b', 80, 280, 140);
        const roll = Math.random();
        if (e.elite || roll < 0.38 * diff.dropMult) {
          const mat: ResourceKey =
            e.kind === 'sentinel_knight'
              ? 'ironShards'
              : e.kind === 'cinder_wisp'
                ? 'boneShards'
                : roll < 0.18
                  ? 'ironShards'
                  : 'boneShards';
          this.callbacks.onCollectResource?.(mat, 1);
          this.pushExternalToast(mat, 1);
        } else {
          this.pushExternalToast('ash', reward);
        }
        if (this.save.activePerks.includes('ember_leech')) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.05));
        }
      }
    }
    return any;
  }

  private shatterFloorBarrier(bw: BreakableWallEntity): void {
    if (bw.broken) return;
    bw.broken = true;
    soundEngine.playGroundSlam();
    soundEngine.playWallBreak();
    this.spawnSparks(bw.x + bw.w * 0.5, bw.y + bw.h * 0.5, 38, '#f5c784', 110, 360, 420);
    this.spawnShockRing(bw.x + bw.w * 0.5, bw.y + bw.h * 0.5, 115, '#f5b971', 5, 0.36);
    this.pushNote('note_floor_broken', 'amber');
    this.callbacks.onWallBroken?.(bw.id);
    this.grantXp(95);
  }

  private hitWorldObjectsInRect(
    rx: number,
    ry: number,
    rw: number,
    rh: number,
    heavy: boolean
  ): boolean {
    let any = false;

    // Destructible props (urns, reliquaries, crates, candelabras)
    for (const pr of this.props) {
      if (pr.broken) continue;
      if (!rectsOverlap(rx, ry, rw, rh, pr.x - pr.w * 0.5, pr.y - pr.h, pr.w, pr.h)) continue;
      pr.broken = true;
      any = true;
      soundEngine.playBreakProp();
      const color = pr.kind === 'reliquary' ? '#c9a66b' : pr.kind === 'crate' ? '#6b4e34' : '#857768';
      this.spawnSparks(pr.x, pr.y - pr.h * 0.5, 14, color, 80, 240, 420);
      const ashDrop = Math.round((pr.kind === 'reliquary' ? 45 : 22) * getDifficultyConfig(this.save.difficulty).dropMult);
      this.callbacks.onCollectResource?.('ash_cache', ashDrop);
      if (Math.random() < 0.16 && this.player.hp < this.player.maxHp) {
        const heal = 12;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
        this.spawnDmgNumber(this.player.x, this.player.y - this.player.h - 10, `+${heal}`, '#7bd39c', 0.9);
      }
    }

    // Breakable cracked secret walls (cracked floors require Ground Slam!)
    for (const bw of this.breakableWalls) {
      if (bw.broken) continue;
      if (bw.kind === 'floor') continue;
      if (!rectsOverlap(rx, ry, rw, rh, bw.x, bw.y, bw.w, bw.h)) continue;
      any = true;
      bw.hp -= heavy ? 2 : 1;
      bw.hitFlash = 1;
      this.spawnSparks(bw.x + bw.w * 0.5, bw.y + bw.h * 0.5, 16, '#d9cfc0', 70, 260, 380);
      this.addShake(heavy ? 8 : 5, 0.14);
      if (bw.hp <= 0) {
        bw.broken = true;
        soundEngine.playWallBreak();
        this.spawnSparks(bw.x + bw.w * 0.5, bw.y + bw.h * 0.5, 36, '#b8ae9f', 110, 360, 450);
        this.spawnShockRing(bw.x + bw.w * 0.5, bw.y + bw.h * 0.5, 100, '#f5c784', 5, 0.34);
        this.pushNote('note_wall_broken', 'amber');
        this.callbacks.onWallBroken?.(bw.id);
        this.grantXp(75);
      } else {
        soundEngine.playBlock();
      }
    }

    // Treasure chests can be opened with a Nail slash as well as Interact!
    for (const ch of this.roomChests) {
      if (this.save.openedChests.includes(ch.id)) continue;
      if (ch.hiddenBehindWallId && !this.save.brokenWalls.includes(ch.hiddenBehindWallId)) continue;
      if (!rectsOverlap(rx, ry, rw, rh, ch.x - 28, ch.y - 42, 56, 44)) continue;
      any = true;
      this.openChest(ch);
    }

    // Shortcut levers can also be struck with the Nail!
    for (const lv of this.currentRoom.levers) {
      if (this.save.openedShortcuts.includes(lv.shortcutId)) continue;
      if (!rectsOverlap(rx, ry, rw, rh, lv.x - 24, lv.y - 48, 48, 48)) continue;
      any = true;
      this.openShortcutLever(lv.shortcutId);
    }

    // Guilt effigy can be struck or walked through
    if (this.save.guilt && this.save.guilt.roomId === this.currentRoom.id) {
      const g = this.save.guilt;
      if (rectsOverlap(rx, ry, rw, rh, g.x - 26, g.y - 68, 52, 68)) {
        any = true;
        this.reclaimGuilt();
      }
    }

    return any;
  }

  private openShortcutLever(shortcutId: string): void {
    if (this.save.openedShortcuts.includes(shortcutId)) return;
    this.save = {
      ...this.save,
      openedShortcuts: [...this.save.openedShortcuts, shortcutId],
    };
    soundEngine.playLeverPull();
    this.addShake(7, 0.2);
    this.pushNote('note_shortcut', 'emerald');
    this.callbacks.onShortcutOpened?.(shortcutId);
  }

  private isDoorOpen(doorId?: string): boolean {
    if (!doorId) return true;
    return Boolean(this.save.openedDoors?.includes(doorId));
  }

  private openDirectDoor(ex: RoomExitDef): void {
    if (!ex.doorId) return;
    if (this.isDoorOpen(ex.doorId)) return;
    // Mutate local snapshot immediately so animation starts cleanly this frame
    this.save = {
      ...this.save,
      openedDoors: [...(this.save.openedDoors ?? []), ex.doorId],
    };
    this.doorAnim.set(ex.doorId, 0.01);
    const isFrostDoor = Boolean(ex.doorId?.startsWith('door_frost_'));
    if (isFrostDoor) {
      soundEngine.playFrostDoorOpen();
    } else {
      soundEngine.playDoorOpen();
    }
    this.addShake(5, 0.2);
    const cx = ex.x + ex.w * 0.5;
    const cy = ex.y + ex.h * 0.5;
    if (isFrostDoor) {
      this.spawnSparks(cx, cy, 26, '#bfeaff', 75, 250, 120);
      this.spawnSparks(cx, cy, 12, '#ffe49a', 45, 160, 80);
      this.spawnShockRing(cx, cy, 84, '#9ee0ff', 4, 0.38);
    } else {
      this.spawnSparks(cx, cy, 24, '#ffd478', 70, 240, 120);
      this.spawnShockRing(cx, cy, 78, '#f0b848', 4, 0.34);
    }
    this.pushNote('note_door_opened', isFrostDoor ? 'silver' : 'amber');
    this.callbacks.onDoorOpened?.(ex.doorId);
  }

  private drawBeeCatacombDecor(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    const rl = this.roomLeft;
    const rr = this.roomRight;
    const rc = this.roomCeilY;

    ctx.save();
    // 1. Recessed carved honeycomb hexagonal lattice panels along back catacomb walls
    const hexR = 26;
    const dx = hexR * 1.732;
    const dy = hexR * 1.5;
    ctx.strokeStyle = hexToRgba(theme.floorTrim, 0.14);
    ctx.lineWidth = 1.4;
    for (let x = Math.floor(rl / dx) * dx - dx; x <= rr + dx; x += dx * 2) {
      for (let row = 0; row < 5; row++) {
        const y = -72 - row * dy;
        if (y < rc + 38) continue;
        const hx = x + (row % 2 === 0 ? 0 : dx * 0.5);
        // Cluster honeycomb arches across intervals for architectural storytelling
        if (Math.abs(Math.sin(x * 0.011 + row * 0.7)) < 0.28) continue;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i - Math.PI / 6;
          const px = hx + Math.cos(ang) * (hexR - 3);
          const py = y + Math.sin(ang) * (hexR - 3);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        if ((Math.abs(Math.round(hx + row * 17)) % 5) === 0) {
          ctx.fillStyle = 'rgba(235, 168, 48, 0.08)';
          ctx.fill();
        }
        ctx.stroke();
      }
    }

    // 2. Wax-carved pointed arch ribs spanning the chamber ceiling
    const span = rr - rl;
    const archStep = 280;
    const archCount = Math.max(2, Math.floor(span / archStep));
    for (let i = 1; i < archCount; i++) {
      const ax = rl + (span * i) / archCount;
      // Pilaster rib descending from vaulted ceiling
      ctx.fillStyle = 'rgba(42, 28, 12, 0.52)';
      ctx.fillRect(ax - 12, rc, 24, GROUND_Y - rc);
      ctx.strokeStyle = hexToRgba(theme.floorTrim, 0.16);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(ax - 12, rc, 24, GROUND_Y - rc);

      // Hanging amber honeycomb lantern swaying gently with warm light pool
      const sway = Math.sin(this.ambientTime * 1.3 + i * 1.9) * 5;
      const ly = -238 + (i % 2) * 32;
      const lx = ax + sway;

      // Chain
      ctx.strokeStyle = 'rgba(218, 178, 108, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ax, rc);
      ctx.lineTo(lx, ly - 16);
      ctx.stroke();

      // Warm radial lantern light halo
      const pulse = 0.06 * Math.sin(this.ambientTime * 5.2 + i * 2.1);
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 155);
      glow.addColorStop(0, `rgba(255, 198, 76, ${0.3 + pulse})`);
      glow.addColorStop(0.45, `rgba(232, 154, 38, ${0.1 + pulse * 0.4})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 155, 0, Math.PI * 2);
      ctx.fill();

      // Hexagonal bronze & amber lantern housing
      ctx.fillStyle = '#24180b';
      ctx.strokeStyle = '#d99e3a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let h = 0; h < 6; h++) {
        const ang = (Math.PI / 3) * h - Math.PI / 2;
        const px = lx + Math.cos(ang) * 11;
        const py = ly + Math.sin(ang) * 14;
        if (h === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffda78';
      ctx.beginPath();
      ctx.arc(lx, ly, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8db';
      ctx.beginPath();
      ctx.arc(lx, ly - 1, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private reclaimGuilt(): void {
    if (!this.save.guilt) return;
    const amt = this.save.guilt.embers;
    const xpAmt = this.save.guilt.xp ?? 0;
    soundEngine.playShadeReclaim();
    this.spawnSparks(this.save.guilt.x, this.save.guilt.y - 34, 34, '#7ce2ff', 100, 320, 60);
    this.spawnShockRing(this.save.guilt.x, this.save.guilt.y - 34, 120, '#f5b971', 5, 0.38);
    if (this.player) {
      this.player.focus = Math.min(getMaxFocus(this.save), this.player.focus + 50);
    }
    this.pushNote('note_guilt_reclaimed', 'silver');
    this.pushExternalToast('shade', amt, String(xpAmt));
    this.callbacks.onGuiltReclaimed?.(amt, xpAmt);
  }

  private canEnemyCrawl(kind: EnemyKind): boolean {
    return kind === 'crypt_hound' || kind === 'acolyte' || kind === 'penitent_guard';
  }

  private getEnemyCrawlHeight(kind: EnemyKind): number {
    return kind === 'crypt_hound' ? 24 : 26;
  }

  private resolveEnemyBarriers(
    e: EnemyEntity,
    prevX: number,
    prevY: number,
    dt: number
  ): { blockedAtArch: boolean; mustCrawl: boolean } {
    const hw = e.w * 0.5;
    let blockedAtArch = false;
    let mustCrawl = false;

    // Room bounds
    e.x = clamp(e.x, this.roomLeft + hw + 12, this.roomRight - hw - 12);

    // Unbroken solid secret walls block every enemy cleanly
    for (const bw of this.breakableWalls) {
      if (bw.broken || bw.kind === 'floor') continue;
      if (rectsOverlap(e.x - hw, e.y - e.h + 2, e.w, e.h - 2, bw.x, bw.y, bw.w, bw.h)) {
        if (prevX <= bw.x) {
          e.x = bw.x - hw - 1;
          e.vx = Math.min(0, e.vx);
        } else if (prevX >= bw.x + bw.w) {
          e.x = bw.x + bw.w + hw + 1;
          e.vx = Math.max(0, e.vx);
        } else if (prevX < bw.x + bw.w * 0.5) {
          e.x = bw.x - hw - 1;
          e.vx = Math.min(0, e.vx);
        } else {
          e.x = bw.x + bw.w + hw + 1;
          e.vx = Math.max(0, e.vx);
        }
        blockedAtArch = true;
      }
    }

    const canCrawl = this.canEnemyCrawl(e.kind);
    const crawlH = this.getEnemyCrawlHeight(e.kind);

    for (const arch of this.crawlArches) {
      const horiz = e.x + hw > arch.x && e.x - hw < arch.x + arch.w;

      // Flying wisps must steer around the solid stone overhang, never clip inside [topY, bottomY]
      if (e.kind === 'cinder_wisp') {
        const approaching = e.x + hw + 38 > arch.x && e.x - hw - 38 < arch.x + arch.w;
        const bodyTop = e.y - e.h;
        if (approaching && e.y > arch.topY - 12 && bodyTop < arch.bottomY + 12) {
          const distAbove = Math.abs(e.y - arch.topY);
          const distBelow = Math.abs(bodyTop - arch.bottomY);
          const targetY = distAbove <= distBelow ? arch.topY - 22 : arch.bottomY + e.h + 18;
          e.y += (targetY - e.y) * Math.min(1, dt * 8);
        }
        if (horiz && e.y - e.h < arch.bottomY && e.y > arch.topY) {
          // Hard anti-clip push out of the solid arch slab
          const pushUp = Math.abs(e.y - arch.topY);
          const pushDown = Math.abs(arch.bottomY - (e.y - e.h));
          if (pushUp < pushDown) {
            e.y = arch.topY - 2;
          } else if (arch.bottomY + e.h + 4 <= GROUND_Y + 4) {
            e.y = arch.bottomY + e.h + 2;
          } else {
            e.x = prevX <= arch.x ? arch.x - hw - 2 : arch.x + arch.w + hw + 2;
            e.vx = 0;
            blockedAtArch = true;
          }
        }
        continue;
      }

      // Grounded enemies approaching an arch: agile kinds preemptively crouch to enter cleanly
      if (canCrawl) {
        const underX = e.x + hw - 2 > arch.x && e.x - hw + 2 < arch.x + arch.w;
        const aheadX =
          (e.facingDir === 1 && e.x + hw + 26 > arch.x && e.x - hw < arch.x + arch.w) ||
          (e.facingDir === -1 && e.x - hw - 26 < arch.x + arch.w && e.x + hw > arch.x);
        const underLowZone = e.y > arch.topY + 10 && e.y - crawlH <= arch.bottomY + 28;
        if (underX && underLowZone) {
          mustCrawl = true;
          // Keep crouched head safely underneath soffit if jumping underneath
          if (e.y - crawlH < arch.bottomY && prevY - crawlH >= arch.bottomY - 6) {
            e.y = arch.bottomY + crawlH;
            e.vy = Math.max(0, e.vy);
          }
        } else if (
          aheadX &&
          underLowZone &&
          e.state !== 'patrol' &&
          Math.abs(e.vx) > 4 &&
          e.y - e.baseH < arch.bottomY + 8
        ) {
          // Crouch before entering when pursuing through a crawl gap
          const p = this.player;
          const playerBeyondOrUnder =
            (e.facingDir === 1 && p.x > arch.x - 16) ||
            (e.facingDir === -1 && p.x < arch.x + arch.w + 16);
          if (playerBeyondOrUnder) {
            mustCrawl = true;
          }
        }
      }

      if (!horiz) continue;

      // Support walking cleanly on top of an arch roof if an enemy lands on it
      if (e.vy >= 0 && prevY <= arch.topY + 10 && e.y >= arch.topY) {
        e.y = arch.topY;
        e.vy = 0;
        continue;
      }

      const activeH = canCrawl && mustCrawl ? crawlH : e.h;
      const bodyTop = e.y - activeH;
      if (bodyTop < arch.bottomY && e.y > arch.topY + 10) {
        // Too tall to fit beneath the overhang — clamp firmly outside!
        if (canCrawl && e.y - crawlH >= arch.bottomY - 2) {
          // Crawlers fit cleanly once crouched
          mustCrawl = true;
        } else {
          if (prevX <= arch.x + 2 || prevX < arch.x + arch.w * 0.5) {
            e.x = arch.x - hw - 2;
            e.vx = Math.min(0, e.vx);
          } else {
            e.x = arch.x + arch.w + hw + 2;
            e.vx = Math.max(0, e.vx);
          }
          blockedAtArch = true;
        }
      }
    }

    // Re-clamp room edges after any pushback
    e.x = clamp(e.x, this.roomLeft + hw + 12, this.roomRight - hw - 12);
    return { blockedAtArch, mustCrawl };
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) {
        e.deathTimer += dt;
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      if (e.cooldown > 0) e.cooldown -= dt;
      if (e.crawlWaitTimer > 0) e.crawlWaitTimer = Math.max(0, e.crawlWaitTimer - dt);

      const prevX = e.x;
      const prevY = e.y;

      if (e.faintTimer > 0) {
        e.faintTimer -= dt;
        e.vx *= Math.pow(0.05, dt);
        e.x += e.vx * dt;
        const { mustCrawl } = this.resolveEnemyBarriers(e, prevX, prevY, dt);
        e.isCrawling = mustCrawl;
        e.h = e.isCrawling ? this.getEnemyCrawlHeight(e.kind) : e.baseH;
        if (e.faintTimer <= 0) {
          e.faintTimer = 0;
          e.daze = 0;
          e.state = 'recover';
          e.stateTimer = 0;
          e.cooldown = 0.55;
        }
        continue;
      } else if (e.daze > 0) {
        e.daze = Math.max(0, e.daze - 4.5 * dt);
      }

      const dx = p.x - e.x;
      const absDx = Math.abs(dx);
      const dy = Math.abs(p.y - e.y);
      const aggroRange = e.kind === 'cinder_wisp' ? 320 : 285;
      const atkRange = e.kind === 'sentinel_knight' ? 92 : e.kind === 'crypt_hound' ? 110 : 72;
      const playerLowInGap = p.crouching || p.state === 'slide';

      if (e.state === 'hurt') {
        e.stateTimer -= dt;
        e.vx *= Math.pow(0.04, dt);
        if (e.stateTimer <= 0) e.state = 'chase';
      } else if (e.state === 'patrol') {
        const patrolSpeed = e.kind === 'crypt_hound' ? 110 : e.isCrawling ? 62 : 68;
        if (Math.abs(e.x - e.homeX) > e.patrolSpan) {
          e.facingDir = e.x > e.homeX ? -1 : 1;
        }
        e.vx = e.facingDir * patrolSpeed;
        if (e.kind === 'cinder_wisp') {
          e.y = e.homeY + Math.sin(this.ambientTime * 3 + e.homeX) * 18;
        }
        if (absDx < aggroRange && dy < 160 && p.state !== 'dead') {
          e.state = 'chase';
        }
      } else if (e.state === 'chase') {
        e.facingDir = dx >= 0 ? 1 : -1;
        const baseSpeed = e.kind === 'crypt_hound' ? 200 : e.kind === 'sentinel_knight' ? 118 : 138;
        const speed = e.isCrawling
          ? e.kind === 'crypt_hound'
            ? 142
            : 78
          : baseSpeed;
        // Heavy non-crawling knights wait/pace at the barrier edge instead of running into it
        if (!this.canEnemyCrawl(e.kind) && e.kind !== 'cinder_wisp' && e.crawlWaitTimer > 0) {
          e.vx *= Math.pow(0.08, dt);
        } else {
          e.vx += (e.facingDir * speed - e.vx) * Math.min(1, dt * 7);
        }
        if (e.kind === 'cinder_wisp') {
          const targetY = Math.min(p.y - 45, e.homeY + 40);
          e.y += (targetY - e.y) * Math.min(1, dt * 2.5);
        } else if (
          !e.isCrawling &&
          p.y < e.y - 32 &&
          absDx < 240 &&
          Math.abs(e.vy) < 4 &&
          Math.random() < dt * 5.2
        ) {
          e.vy = -395;
        }
        if (absDx <= atkRange && dy < 90 && e.cooldown <= 0 && p.state !== 'dead') {
          // Non-crawling knights cannot swing upright cleanly into a ceiling crawl gap far underneath
          const blockedByCeiling =
            e.crawlWaitTimer > 0 && !this.canEnemyCrawl(e.kind) && playerLowInGap && absDx > 66;
          if (!blockedByCeiling) {
            e.state = 'windup';
            e.stateTimer = 0;
            e.hitApplied = false;
            e.glintPlayed = false;
            e.vx = 0;
          }
        } else if (absDx > aggroRange * 1.45) {
          e.state = 'patrol';
        }
      } else if (e.state === 'windup') {
        e.stateTimer += dt;
        if (!e.glintPlayed && e.stateTimer >= e.windupDur - 0.22) {
          e.glintPlayed = true;
          soundEngine.playParryGlint();
        }
        if (e.stateTimer >= e.windupDur) {
          e.state = 'attack';
          e.stateTimer = 0;
          if (e.kind === 'crypt_hound') {
            e.vx = e.facingDir * (e.isCrawling ? 250 : 360);
          } else {
            e.vx = e.facingDir * (e.isCrawling ? 105 : 140);
          }
        }
      } else if (e.state === 'attack') {
        e.stateTimer += dt;
        if (!e.hitApplied && e.stateTimer >= 0.04) {
          e.hitApplied = true;
          const hx = e.facingDir === 1 ? e.x - 6 : e.x - atkRange;
          const hy = e.y - e.h;
          if (p.state !== 'dead' && this.playerOverlapsRect(hx, hy, atkRange + 12, e.h)) {
            if (p.parryActiveTimer > 0) {
              const isAnwar = this.isHeadbuttOnly();
              const isBoxer = this.isBoxing();
              if (isAnwar) {
                soundEngine.playIronCrownDeflect();
                this.headGlint = 1;
              } else if (isBoxer) {
                soundEngine.playKnuckleParry();
                this.knuckleCounterTimer = 1.35;
              } else {
                soundEngine.playParrySuccess();
              }
              this.parriesLanded += 1;
              this.callbacks.onParrySuccess?.();
              this.hitstopTimer = isAnwar ? 0.115 : isBoxer ? 0.105 : 0.095;
              this.spawnSparks(p.x + p.facingDir * 22, p.y - p.h * (isAnwar ? 0.72 : 0.54), isAnwar ? 28 : isBoxer ? 26 : 22, isAnwar ? '#ffd978' : isBoxer ? '#fbbf24' : '#e2f4ff', 100, 340, 80);
              this.spawnShockRing(p.x + p.facingDir * 22, p.y - p.h * (isAnwar ? 0.72 : 0.54), isAnwar ? 108 : isBoxer ? 102 : 92, isAnwar ? '#ffbe55' : isBoxer ? '#f97316' : '#b8e3fa', 5, 0.28);
              this.pushNote(isAnwar ? 'note_crown_deflect' : isBoxer ? 'note_knuckle_parry' : 'note_parried', isAnwar || isBoxer ? 'amber' : 'silver');
              e.state = 'hurt';
              e.stateTimer = isAnwar ? 1.25 : isBoxer ? 1.1 : 0.9;
              e.vx = -e.facingDir * (isAnwar ? 320 : isBoxer ? 290 : 260);
              e.cooldown = isAnwar ? 1.35 : 1.1;
            } else {
              this.resolveBossHitPlayer(e.damage, false, e.facingDir);
            }
          }
        }
        if (e.stateTimer >= 0.22) {
          e.state = 'recover';
          e.stateTimer = 0;
          e.cooldown = 0.85;
        }
      } else if (e.state === 'recover') {
        e.stateTimer += dt;
        e.vx *= Math.pow(0.05, dt);
        if (e.stateTimer >= 0.35) {
          e.state = 'chase';
        }
      }

      e.x += e.vx * dt;
      if (e.kind !== 'cinder_wisp') {
        const gSample = this.getGroundHeightAt(e.x);
        if (e.y < gSample.y - 2 || e.vy < 0) {
          e.vy = Math.min(900, e.vy + 1450 * dt);
          e.y += e.vy * dt;
          if (e.y >= gSample.y) {
            e.y = gSample.y;
            e.vy = 0;
          }
        } else {
          e.y = gSample.y;
          e.vy = 0;
        }
      }

      const { blockedAtArch, mustCrawl } = this.resolveEnemyBarriers(e, prevX, prevY, dt);
      e.isCrawling = mustCrawl;
      e.h = e.isCrawling ? this.getEnemyCrawlHeight(e.kind) : e.baseH;
      if (blockedAtArch) {
        if (e.state === 'patrol') {
          e.facingDir = (e.facingDir === 1 ? -1 : 1) as 1 | -1;
          e.vx = e.facingDir * 58;
        } else if (e.state === 'chase' && !this.canEnemyCrawl(e.kind) && e.kind !== 'cinder_wisp') {
          e.crawlWaitTimer = 0.45;
          e.vx = 0;
        }
      }
    }
  }

  private updateWorldPickups(): void {
    const p = this.player;
    for (const rn of this.resourcePickups) {
      if (rn.collected) continue;
      if (rn.hiddenBehindWallId && !this.save.brokenWalls.includes(rn.hiddenBehindWallId)) continue;
      const dist = Math.hypot(p.x - rn.x, p.y - 24 - (rn.y - 22));
      if (dist <= 44) {
        rn.collected = true;
        soundEngine.playPickup();
        this.spawnSparks(rn.x, rn.y - 22, 18, rn.kind === 'cinderRelics' ? '#f5b971' : '#cbe5f2', 60, 220, -40);
        this.callbacks.onCollectResource?.(rn.kind, rn.amount, rn.id);
        this.pushExternalToast(rn.kind === 'ash_cache' ? 'ash' : rn.kind, rn.amount);
      }
    }

    for (const sp of this.secretPickups) {
      if (sp.collected) continue;
      if (sp.hiddenBehindWallId && !this.save.brokenWalls.includes(sp.hiddenBehindWallId)) continue;
      const dist = Math.hypot(p.x - sp.x, p.y - 24 - (sp.y - 22));
      if (dist <= 46) {
        sp.collected = true;
        soundEngine.playChestOpen();
        this.spawnSparks(sp.x, sp.y - 22, 26, '#7ce2ff', 70, 260, -40);
        this.spawnShockRing(sp.x, sp.y - 22, 85, '#f5c784', 4, 0.32);
        this.pushNote('note_charm_found', 'silver');
        if (sp.kind === 'charm' && sp.charmId) {
          this.callbacks.onCollectCharm?.(sp.charmId, sp.id);
          this.pushExternalToast('charm', 1, sp.charmId);
        } else if (sp.kind === 'notch') {
          this.callbacks.onCollectNotch?.(sp.notchAmount ?? 1, sp.id);
          this.pushExternalToast('notch', sp.notchAmount ?? 1);
        }
      }
    }

    // Automatic walk-over reclaim for Guilt Effigy
    if (this.save.guilt && this.save.guilt.roomId === this.currentRoom.id) {
      const g = this.save.guilt;
      if (Math.hypot(p.x - g.x, p.y - g.y) <= 52) {
        this.reclaimGuilt();
      }
    }
  }

  private updateInteractPrompt(): void {
    const p = this.player;
    const room = this.currentRoom;

    for (const npc of this.roomNpcs) {
      if (Math.abs(p.x - npc.x) <= 72 && Math.abs(p.y - npc.y) <= 68) {
        this.interactPrompt = {
          kind: 'npc',
          id: npc.id,
          label: npc.id.toUpperCase(),
          sublabel: npc.role,
        };
        return;
      }
    }

    const lang = this.save.language ?? 'en';
    const isAr = lang === 'ar';

    if (room.shrineId && room.shrineX !== undefined) {
      if (Math.abs(p.x - room.shrineX) <= 78 && Math.abs(p.y - GROUND_Y) <= 70) {
        const lit = this.save.discoveredShrines.includes(room.shrineId);
        const shrineObj = getShrineById(room.shrineId);
        this.interactPrompt = {
          kind: 'shrine',
          id: room.shrineId,
          label: lit
            ? isAr
              ? 'مزار الرماد'
              : 'Ashen Shrine'
            : isAr
              ? 'إيقاد المزار'
              : 'Kindle Shrine',
          sublabel: getShrineNameLocalized(lang, room.shrineId, shrineObj.name),
        };
        return;
      }
    }

    for (const note of room.loreNotes) {
      if (note.hiddenBehindWallId && !this.save.brokenWalls.includes(note.hiddenBehindWallId)) continue;
      if (Math.abs(p.x - note.x) <= 64 && Math.abs(p.y - note.y) <= 65) {
        const loc = getLoreLocalized(lang, note.id, note.title, note.text);
        this.interactPrompt = {
          kind: 'lore',
          id: note.id,
          label: loc.title,
        };
        return;
      }
    }

    for (const lv of room.levers) {
      if (this.save.openedShortcuts.includes(lv.shortcutId)) continue;
      if (Math.abs(p.x - lv.x) <= 62 && Math.abs(p.y - lv.y) <= 65) {
        this.interactPrompt = {
          kind: 'lever',
          id: lv.shortcutId,
          label: getLeverLabelLocalized(lang, lv.label),
        };
        return;
      }
    }

    for (const ch of this.roomChests) {
      if (this.save.openedChests.includes(ch.id)) continue;
      if (ch.hiddenBehindWallId && !this.save.brokenWalls.includes(ch.hiddenBehindWallId)) continue;
      if (Math.abs(p.x - ch.x) <= 66 && Math.abs(p.y - ch.y) <= 65) {
        const rarityLabel =
          ch.rarity === 'epic'
            ? isAr
              ? 'ملحمي'
              : 'EPIC'
            : ch.rarity === 'rare'
              ? isAr
                ? 'نادر'
                : 'RARE'
              : isAr
                ? 'شائع'
                : 'COMMON';
        this.interactPrompt = {
          kind: 'chest',
          id: ch.id,
          label: isAr ? 'فتح الصندوق' : 'Open Chest',
          sublabel: rarityLabel,
        };
        return;
      }
    }

    for (const ex of room.exits) {
      const cx = ex.x + ex.w * 0.5;
      const halfTriggerW = Math.max(ex.w * 0.5 + 52, 84);
      if (Math.abs(p.x - cx) > halfTriggerW) continue;

      const isElevated =
        ex.side === 'top' ||
        ex.side === 'bottom' ||
        ex.y < -120 ||
        (ex.side !== 'left' && ex.side !== 'right');
      const thresholdY = isElevated ? ex.y + ex.h : this.getGroundHeightAt(cx).y;
      const nearDoor = p.y >= thresholdY - 64 && p.y <= thresholdY + 36;
      if (!nearDoor) continue;

      const menu = getMenuStrings(lang);
      const sealedByBoss = this.bossActive && !this.boss.dead;
      const lockedByKey = Boolean(ex.requiresKey && !this.save.unlockedKeys.includes(ex.requiresKey));
      const lockedBySc = Boolean(ex.shortcutId && !this.save.openedShortcuts.includes(ex.shortcutId));

      if (lockedByKey && ex.requiresKey) {
        this.interactPrompt = {
          kind: 'locked_gate',
          id: ex.requiresKey,
          label: `${menu.doorLockedNote} · ${getKeyLabel(lang, ex.requiresKey)}`,
          sublabel: ex.toRoomId,
        };
        return;
      }
      if (sealedByBoss) {
        this.interactPrompt = {
          kind: 'locked_gate',
          id: ex.id,
          label: `${menu.doorLockedNote} · ${menu.defeatBossFirst}`,
          sublabel: ex.toRoomId,
        };
        return;
      }
      if (lockedBySc && ex.shortcutId) {
        this.interactPrompt = {
          kind: 'locked_gate',
          id: `shortcut:${ex.shortcutId}`,
          label: `${menu.doorLockedNote} · ${getShortcutShortHint(ex.shortcutId, lang)}`,
          sublabel: ex.toRoomId,
        };
        return;
      }
      // Show explicit manual "Enter" / "دخول" prompt for every unlocked exit (no auto-enter!)
      const destRoom = getRoomById(ex.toRoomId);
      const isBossGate = Boolean(destRoom?.bossId && !this.save.defeatedBosses.includes(destRoom.bossId));
      this.interactPrompt = {
        kind: 'door',
        id: ex.doorId ?? ex.id,
        label: isBossGate ? menu.bossGateLabel : menu.enterDoorPrompt,
        sublabel: ex.toRoomId,
      };
      return;
    }

    this.interactPrompt = null;
  }

  private handleWorldInteract(): void {
    const prompt = this.interactPrompt;
    if (!prompt) return;

    if (prompt.kind === 'npc') {
      soundEngine.playNpcSpeak();
      this.callbacks.onNpcInteract?.(prompt.id as NpcId);
    } else if (prompt.kind === 'shrine') {
      const shrineId = prompt.id as ShrineId;
      const newlyLit = !this.save.discoveredShrines.includes(shrineId);
      this.player.hp = this.player.maxHp;
      this.player.flasks = this.player.maxFlasks;
      this.player.phoenixReady = this.hasSkill('phoenix_ember');
      this.player.focus = Math.max(this.player.focus, 35);
      soundEngine.playShrineRest();
      if (newlyLit) {
        this.pushNote('note_shrine_lit', 'amber');
      }
      this.callbacks.onOpenShrine?.(shrineId, newlyLit);
    } else if (prompt.kind === 'lore') {
      const note = this.currentRoom.loreNotes.find((l) => l.id === prompt.id);
      if (note) {
        soundEngine.playUiTick();
        if (!this.save.readLore.includes(note.id)) this.grantXp(45);
        this.callbacks.onOpenLore?.(note);
      }
    } else if (prompt.kind === 'chest') {
      const ch = this.roomChests.find((c) => c.id === prompt.id);
      if (ch) this.openChest(ch);
    } else if (prompt.kind === 'lever') {
      this.openShortcutLever(prompt.id);
    } else if (prompt.kind === 'door') {
      const ex = this.currentRoom.exits.find((e) => (e.doorId ?? e.id) === prompt.id);
      if (ex) {
        if (ex.doorId && !this.isDoorOpen(ex.doorId)) {
          this.openDirectDoor(ex);
        }
        this.beginDoorTransition(ex);
      }
    } else if (prompt.kind === 'locked_gate') {
      soundEngine.playBlock();
      this.pushNote('note_locked', 'crimson');
      const gateKey: KeyId | 'boss_seal' | `shortcut:${string}` =
        prompt.id === 'crypt_key' ||
        prompt.id === 'rime_sigil' ||
        prompt.id === 'foundry_key' ||
        prompt.id === 'abyssal_seal' ||
        prompt.id === 'crown_key' ||
        prompt.id.startsWith('shortcut:')
          ? (prompt.id as KeyId | `shortcut:${string}`)
          : 'boss_seal';
      const clue = getGateClue(gateKey, this.currentRoom.id);
      this.callbacks.onLockedGateInteract?.(clue);
    }
  }

  private beginDoorTransition(ex: RoomExitDef): void {
    if (!ex || this.transitionState !== 'none' || (this.bossActive && !this.boss.dead)) return;
    this.pendingExit = ex;
    this.transitionState = 'out';
    this.transitionTimer = 0;
    this.doorEntryDoorId = ex.doorId ?? null;
    this.doorEntryExitId = ex.id;
    this.doorEntryTargetX = ex.x + ex.w * 0.5;
    this.doorIgniteBurstDone = false;
    soundEngine.playUiTick();
  }

  private checkExitTriggers(): void {
    // Manual door entry only: do NOT auto-enter on proximity.
    if (this.transitionState !== 'none') return;
    const p = this.player;
    for (const ex of this.currentRoom.exits) {
      if (ex.requiresKey && !this.save.unlockedKeys.includes(ex.requiresKey)) continue;
      if (ex.shortcutId && !this.save.openedShortcuts.includes(ex.shortcutId)) continue;
      if (ex.directOpen && ex.doorId && !this.isDoorOpen(ex.doorId)) {
        const cx = ex.x + ex.w * 0.5;
        const cy = ex.y + ex.h * 0.5;
        if (Math.abs(p.x - cx) <= ex.w * 0.5 + 48 && Math.abs(p.y - 26 - cy) <= ex.h * 0.5 + 40) {
          this.openDirectDoor(ex);
        }
      }
    }
  }

  private buildBiomeArchPath(
    ctx: CanvasRenderingContext2D,
    theme: ArenaThemeId,
    left: number,
    right: number,
    top: number,
    bottom: number,
    inset = 0
  ): void {
    const l = left + inset;
    const r = right - inset;
    const t = top + inset;
    const b = bottom - inset;
    const cx = (l + r) * 0.5;
    const hw = (r - l) * 0.5;

    ctx.beginPath();
    ctx.moveTo(l, b);

    switch (theme) {
      case 'stone': {
        // Romanesque rounded double arch (stout semicircular arch resting on pronounced springers)
        const springY = t + hw * 0.92;
        ctx.lineTo(l, springY);
        ctx.bezierCurveTo(l, t - hw * 0.1, cx - hw * 0.55, t - 2, cx, t - 2);
        ctx.bezierCurveTo(cx + hw * 0.55, t - 2, r, t - hw * 0.1, r, springY);
        ctx.lineTo(r, b);
        break;
      }
      case 'crypt': {
        // Gothic pointed trefoil arch (steep Gothic arcs meeting in a cusped trefoil apex)
        const shoulderY = t + 46;
        const cuspY = t + 22;
        ctx.lineTo(l, shoulderY);
        ctx.quadraticCurveTo(l + 4, cuspY + 4, cx - 14, cuspY);
        ctx.quadraticCurveTo(cx - 8, t + 4, cx, t - 8);
        ctx.quadraticCurveTo(cx + 8, t + 4, cx + 14, cuspY);
        ctx.quadraticCurveTo(r - 4, cuspY + 4, r, shoulderY);
        ctx.lineTo(r, b);
        break;
      }
      case 'frost': {
        // Razor-sharp spire lancet arch (steep vertical lancet rising to a needle-sharp spire)
        const springY = t + 54;
        ctx.lineTo(l, springY);
        ctx.quadraticCurveTo(l + 2, t + 14, cx, t - 16);
        ctx.quadraticCurveTo(r - 2, t + 14, r, springY);
        ctx.lineTo(r, b);
        break;
      }
      case 'foundry': {
        // Heavy industrial segmental curved arch with exposed steel I-beam lintel & chamfered 45° shoulders
        const chamferY = t + 24;
        ctx.lineTo(l, chamferY);
        ctx.lineTo(l + 18, t + 2);
        ctx.lineTo(r - 18, t + 2);
        ctx.lineTo(r, chamferY);
        ctx.lineTo(r, b);
        break;
      }
      case 'abyss': {
        // Curving parabolic horn / void archway (sweeping inward flared walls crowned with curved parabolic horns)
        const hornBaseY = t + 32;
        ctx.lineTo(l, hornBaseY);
        ctx.bezierCurveTo(l - 6, t + 4, l + 12, t - 10, cx - 10, t + 2);
        ctx.lineTo(cx, t - 12);
        ctx.lineTo(cx + 10, t + 2);
        ctx.bezierCurveTo(r - 12, t - 10, r + 6, t + 4, r, hornBaseY);
        ctx.lineTo(r, b);
        break;
      }
      case 'crown': {
        // Grand classical pediment triangular gable arch (steep pediment gable with stepped entablature)
        const entablatureY = t + 20;
        ctx.lineTo(l, entablatureY);
        ctx.lineTo(l - 4, entablatureY);
        ctx.lineTo(l - 4, entablatureY - 5);
        ctx.lineTo(cx, t - 18);
        ctx.lineTo(r + 4, entablatureY - 5);
        ctx.lineTo(r + 4, entablatureY);
        ctx.lineTo(r, entablatureY);
        ctx.lineTo(r, b);
        break;
      }
    }
    ctx.closePath();
  }

  private drawBiomeDoorSigil(
    ctx: CanvasRenderingContext2D,
    themeId: ArenaThemeId,
    cx: number,
    cy: number,
    r: number,
    color: string,
    alpha: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;

    switch (themeId) {
      case 'stone': {
        // Cuneiform sun-cinder crest: weathered outer ring, 8 cuneiform sun rays, and blazing central cinder diamond
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rayLen = i % 2 === 0 ? r * 1.3 : r * 1.08;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r * 0.9), Math.sin(a) * (r * 0.9));
          ctx.lineTo(Math.cos(a) * rayLen, Math.sin(a) * rayLen);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(r * 0.45, 0);
        ctx.lineTo(0, r * 0.55);
        ctx.lineTo(-r * 0.45, 0);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'crypt': {
        // Wax Sanctuary crest: sacred bell silhouette with dripping beeswax droplet and hexagonal honeycomb core
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, r * 0.6);
        ctx.quadraticCurveTo(-r * 0.75, 0, -r * 0.35, -r * 0.75);
        ctx.quadraticCurveTo(0, -r * 0.95, r * 0.35, -r * 0.75);
        ctx.quadraticCurveTo(r * 0.75, 0, r * 0.7, r * 0.6);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 2;
          const px = Math.cos(a) * (r * 0.36);
          const py = Math.sin(a) * (r * 0.36) - r * 0.08;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, r * 0.45);
        ctx.quadraticCurveTo(r * 0.22, r * 0.85, 0, r * 1.05);
        ctx.quadraticCurveTo(-r * 0.22, r * 0.85, 0, r * 0.45);
        ctx.fill();
        break;
      }
      case 'frost': {
        // Belfry frost star crest: ornate 8-pointed ice star with diamond facet center and spiked crystal rays
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -r * 1.25, Math.sin(a) * -r * 1.25);
          ctx.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.7);
        ctx.lineTo(r * 0.35, -r * 0.35);
        ctx.lineTo(r * 0.7, 0);
        ctx.lineTo(r * 0.35, r * 0.35);
        ctx.lineTo(0, r * 0.7);
        ctx.lineTo(-r * 0.35, r * 0.35);
        ctx.lineTo(-r * 0.7, 0);
        ctx.lineTo(-r * 0.35, -r * 0.35);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'foundry': {
        // Crucible Hearth crest: 8-toothed industrial gear wheel with blacksmith's anvil silhouette
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const gx = Math.cos(a) * (r * 0.82);
          const gy = Math.sin(a) * (r * 0.82);
          ctx.fillRect(gx - 2.5, gy - 2.5, 5, 5);
        }
        ctx.beginPath();
        ctx.moveTo(-r * 0.52, -r * 0.22);
        ctx.lineTo(r * 0.52, -r * 0.22);
        ctx.lineTo(r * 0.32, 0);
        ctx.lineTo(r * 0.22, r * 0.38);
        ctx.lineTo(-r * 0.38, r * 0.38);
        ctx.lineTo(-r * 0.28, 0);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'abyss': {
        // Vigil of Thorns crest: weeping eclipse eye encircled by a crescent moon horn and dark thorns
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.85, -Math.PI * 0.6, Math.PI * 0.6);
        ctx.arc(r * 0.32, 0, r * 0.62, Math.PI * 0.6, -Math.PI * 0.6, true);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.35, r * 0.18, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'crown': {
        // Zenith Pyre crest: 5-point radiant imperial solar crown with sunburst rays
        ctx.beginPath();
        ctx.moveTo(-r * 0.95, r * 0.45);
        ctx.lineTo(-r * 0.82, -r * 0.6);
        ctx.lineTo(-r * 0.32, 0);
        ctx.lineTo(0, -r * 1.05);
        ctx.lineTo(r * 0.32, 0);
        ctx.lineTo(r * 0.82, -r * 0.6);
        ctx.lineTo(r * 0.95, r * 0.45);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.92, r * 0.68);
        ctx.lineTo(r * 0.92, r * 0.68);
        ctx.stroke();
        for (const gx of [-r * 0.55, 0, r * 0.55]) {
          ctx.beginPath();
          ctx.arc(gx, r * 0.68, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, -r * 1.05, 2.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  private drawEdgeWaypointSigil(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    const viewHalfW = (this.viewW * 0.5) / Math.max(0.1, this.camZoom);
    const leftEdge = this.camX - viewHalfW;
    const rightEdge = this.camX + viewHalfW;
    const showOffscreenBoss =
      this.bossActive && !this.boss.dead && (this.boss.x < leftEdge - 20 || this.boss.x > rightEdge + 20);

    let targetX: number | null = null;
    let color = theme.floorTrim;
    if (showOffscreenBoss) {
      targetX = this.boss.x;
      color = '#ef4444';
    } else if (!this.bossActive && this.currentRoom.exits.length > 0) {
      let bestDist = Infinity;
      for (const ex of this.currentRoom.exits) {
        if (ex.requiresKey && !this.save.unlockedKeys.includes(ex.requiresKey)) continue;
        if (ex.shortcutId && !this.save.openedShortcuts.includes(ex.shortcutId)) continue;
        const cx = ex.x + ex.w * 0.5;
        if (cx >= leftEdge + 20 && cx <= rightEdge - 20) continue; // Already visible on screen
        const d = Math.abs(cx - this.player.x);
        if (d < bestDist) {
          bestDist = d;
          targetX = cx;
          const destTheme = getRoomById(ex.toRoomId)?.theme ?? this.currentRoom.theme;
          color = (DOOR_BIOME_PALETTES[destTheme] ?? DOOR_BIOME_PALETTES.stone).sigil;
        }
      }
    }
    if (targetX === null) return;

    const isRight = targetX > this.camX;
    const px = isRight ? this.viewW - 22 : 22;
    const py = this.viewH * 0.44;
    const pulse = 0.52 + Math.sin(this.ambientTime * 4.5) * 0.28;
    const dir = isRight ? 1 : -1;

    ctx.save();
    ctx.translate(px, py);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(14, 11, 8, 0.72)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-dir * 3.5, -5);
    ctx.lineTo(dir * 4.5, 0);
    ctx.lineTo(-dir * 3.5, 5);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private drawExitArchways(ctx: CanvasRenderingContext2D, _theme: ThemePalette): void {
    const menu = getMenuStrings(this.save.language ?? 'en');
    const [visL, visR] = this.getVisibleXRange(290);
    for (const ex of this.currentRoom.exits) {
      const cxCheck = ex.x + ex.w * 0.5;
      if (cxCheck < visL || cxCheck > visR) continue;
      const animKey = ex.doorId ?? ex.id;
      const lockedByKey = Boolean(ex.requiresKey && !this.save.unlockedKeys.includes(ex.requiresKey));
      const lockedBySc = Boolean(ex.shortcutId && !this.save.openedShortcuts.includes(ex.shortcutId));
      const sealedByBoss = this.bossActive && !this.boss.dead;
      const destRoom = getRoomById(ex.toRoomId);
      const isBossGate = Boolean(destRoom?.bossId && !this.save.defeatedBosses.includes(destRoom.bossId));
      const destThemeId: ArenaThemeId = destRoom?.theme ?? this.currentRoom.theme;
      const pal = DOOR_BIOME_PALETTES[destThemeId] ?? DOOR_BIOME_PALETTES.stone;
      const blocked = Boolean(lockedByKey || lockedBySc || sealedByBoss);
      let peerOpeningThisExit = false;
      if (this.remotePeers.size > 0) {
        for (const entry of this.remotePeers.values()) {
          if (entry.state.action === 'door' && Math.abs(entry.renderX - cxCheck) < ex.w * 0.5 + 88) {
            peerOpeningThisExit = true;
            break;
          }
        }
      }
      const isOpeningThisExit =
        (this.transitionState === 'out' && this.doorEntryExitId === ex.id) || peerOpeningThisExit;
      const openSeqProg =
        this.transitionState === 'out' && this.doorEntryExitId === ex.id
          ? clamp(this.transitionTimer / Math.max(0.01, this.transitionDuration), 0, 1)
          : peerOpeningThisExit
            ? 0.55
            : 0;
      const sigilIgnition = isOpeningThisExit ? clamp(openSeqProg / 0.3, 0, 1) : 0;
      const seqSlideFrac = isOpeningThisExit ? clamp((openSeqProg - 0.28) / 0.36, 0, 1) : 0;
      const baseDoorFrac =
        this.doorAnim.get(animKey) ?? (ex.doorId && this.isDoorOpen(ex.doorId) ? 0.22 : 0);
      const doorOpenFrac = isOpeningThisExit ? Math.max(baseDoorFrac, seqSlideFrac) : Math.min(baseDoorFrac, 0.32);

      const cx = ex.x + ex.w * 0.5;
      const hw = ex.w * 0.5;
      const isElevated = ex.side === 'top' || ex.side === 'bottom' || ex.y < -120 || (ex.side !== 'left' && ex.side !== 'right');
      const botY = isElevated ? ex.y + ex.h : GROUND_Y;
      // Monumental towering silhouette for boss arena gates while preserving exact threshold hitboxes
      const bossHeightBoost = isBossGate ? 52 : 0;
      const gateTopY = (isElevated ? ex.y : botY - 142) - bossHeightBoost;
      const gateH = botY - gateTopY;

      ctx.save();
      if (isBossGate) {
        // Grand cathedral boss-gate outer buttress frame clamped cleanly inside room walls (never buried/sliced)
        const bx = Math.max(this.roomLeft + 4, cx - (ex.w + 76) * 0.5);
        const br = Math.min(this.roomRight - 4, cx + (ex.w + 76) * 0.5);
        const bw = br - bx;
        ctx.fillStyle = '#140f0c';
        ctx.fillRect(bx, gateTopY - 22, bw, gateH + 22);
        ctx.strokeStyle = hexToRgba(sealedByBoss ? '#e0584a' : pal.sigil, 0.55);
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, gateTopY - 22, bw, gateH + 22);
        // Crest ring looming behind boss gate apex
        const ringPulse = 0.45 + Math.sin(this.ambientTime * 3.5) * 0.16;
        ctx.strokeStyle = hexToRgba(pal.sigil, ringPulse);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, gateTopY - 4, Math.min(hw + 28, Math.max(hw + 10, (br - bx) * 0.48)), Math.PI, Math.PI * 2);
        ctx.stroke();
        // Twin flaming threshold braziers placed cleanly inside room interior for wall-adjacent side gates
        const brazierPositions =
          ex.side === 'left'
            ? [ex.x + ex.w + 26, ex.x + ex.w + 72]
            : ex.side === 'right'
              ? [ex.x - 26, ex.x - 72]
              : [cx - (hw + 44), cx + (hw + 44)];
        for (const rawBrX of brazierPositions) {
          const brX = clamp(rawBrX, this.roomLeft + 22, this.roomRight - 22);
          const brY = botY;
          const bGlow = ctx.createRadialGradient(brX, brY - 48, 4, brX, brY - 48, 86);
          bGlow.addColorStop(0, hexToRgba(pal.glow, 0.45));
          bGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bGlow;
          ctx.beginPath();
          ctx.arc(brX, brY - 48, 86, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1c1510';
          ctx.fillRect(brX - 5, brY - 42, 10, 42);
          ctx.beginPath();
          ctx.moveTo(brX - 15, brY - 46);
          ctx.lineTo(brX + 15, brY - 46);
          ctx.lineTo(brX + 9, brY - 34);
          ctx.lineTo(brX - 9, brY - 34);
          ctx.closePath();
          ctx.fill();
          const fl = 14 + Math.sin(this.ambientTime * 12 + brX) * 4;
          ctx.fillStyle = pal.sigil;
          ctx.beginPath();
          ctx.moveTo(brX - 9, brY - 46);
          ctx.quadraticCurveTo(brX, brY - 46 - fl * 2, brX + 9, brY - 46);
          ctx.closePath();
          ctx.fill();
        }
      }
      // 1. Atmospheric outer biome glow
      const glowColor = sealedByBoss ? '#c93b2e' : blocked ? '#73685f' : pal.glow;
      const glowBoost = 0.28 + sigilIgnition * 0.48 + doorOpenFrac * 0.25;
      const grad = ctx.createRadialGradient(cx, gateTopY + gateH * 0.52, 8, cx, gateTopY + gateH * 0.52, gateH * 0.92);
      grad.addColorStop(0, hexToRgba(glowColor, blocked ? 0.22 : glowBoost));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - hw - 64, gateTopY - 40, ex.w + 128, gateH + 56);

      // 2. Real Structural Balcony Support for Elevated Doors or Grounded Plinth for Floor Doors
      if (isElevated) {
        const balW = ex.w + 48;
        const balX = ex.x - 24;

        switch (destThemeId) {
          case 'stone': {
            // Stepped Ashlar Corbel Balcony
            ctx.fillStyle = '#2d2620';
            ctx.fillRect(balX, botY, balW, 14);
            ctx.strokeStyle = '#594b3d';
            ctx.lineWidth = 2;
            ctx.strokeRect(balX, botY, balW, 14);
            // 3 stepped ashlar corbels
            const corbelPositions = [ex.x - 14, cx - 10, ex.x + ex.w - 6];
            for (const bx of corbelPositions) {
              ctx.fillStyle = '#1e1814';
              ctx.strokeStyle = '#42372c';
              ctx.lineWidth = 1.4;
              ctx.fillRect(bx, botY + 14, 20, 10);
              ctx.strokeRect(bx, botY + 14, 20, 10);
              ctx.fillRect(bx + 2, botY + 24, 16, 10);
              ctx.strokeRect(bx + 2, botY + 24, 16, 10);
              ctx.fillRect(bx + 5, botY + 34, 10, 10);
              ctx.strokeRect(bx + 5, botY + 34, 10, 10);
              // Bronze washer
              ctx.fillStyle = '#b37d3b';
              ctx.beginPath();
              ctx.arc(bx + 10, botY + 20, 2, 0, Math.PI * 2);
              ctx.fill();
            }
            break;
          }
          case 'crypt': {
            // Wax Sanctuary Beeswax Honeycomb Corbel Balcony
            ctx.fillStyle = '#2a2114';
            ctx.fillRect(balX, botY, balW, 14);
            ctx.strokeStyle = '#66502c';
            ctx.lineWidth = 2;
            ctx.strokeRect(balX, botY, balW, 14);
            // Dripping wax stalactites along bottom rim
            ctx.fillStyle = '#e5ab43';
            for (let i = 0; i < 7; i++) {
              const wx = balX + 10 + i * (balW - 20) / 6;
              const dripLen = 8 + ((i * 7) % 11);
              ctx.beginPath();
              ctx.moveTo(wx - 3, botY + 14);
              ctx.quadraticCurveTo(wx, botY + 14 + dripLen + 2, wx, botY + 14 + dripLen);
              ctx.quadraticCurveTo(wx, botY + 14 + dripLen + 2, wx + 3, botY + 14);
              ctx.closePath();
              ctx.fill();
            }
            // Honeycomb bracket clusters underneath
            for (const bx of [ex.x - 6, ex.x + ex.w - 18]) {
              ctx.fillStyle = '#1c150c';
              ctx.fillRect(bx, botY + 14, 24, 28);
              ctx.strokeStyle = '#ffd97a';
              ctx.lineWidth = 1.2;
              for (let hy = 0; hy < 2; hy++) {
                ctx.strokeRect(bx + 2, botY + 16 + hy * 12, 20, 10);
              }
            }
            break;
          }
          case 'frost': {
            // Crystalline Icicle Bracket Balcony
            ctx.fillStyle = '#1b2633';
            ctx.fillRect(balX, botY, balW, 14);
            ctx.strokeStyle = '#49637a';
            ctx.lineWidth = 2;
            ctx.strokeRect(balX, botY, balW, 14);
            // Silver frost rim
            ctx.fillStyle = '#d6f2ff';
            ctx.fillRect(balX, botY + 12, balW, 2);
            // Sharp downward icicles
            for (let i = 0; i < 8; i++) {
              const ix = balX + 8 + i * (balW - 16) / 7;
              const iLen = 14 + ((i * 9) % 17);
              ctx.fillStyle = hexToRgba('#d6f2ff', 0.85);
              ctx.beginPath();
              ctx.moveTo(ix - 3, botY + 14);
              ctx.lineTo(ix, botY + 14 + iLen);
              ctx.lineTo(ix + 3, botY + 14);
              ctx.closePath();
              ctx.fill();
            }
            // Frosted corbel brackets
            for (const bx of [ex.x - 10, ex.x + ex.w - 14]) {
              ctx.fillStyle = '#121a24';
              ctx.beginPath();
              ctx.moveTo(bx, botY + 14);
              ctx.lineTo(bx + 24, botY + 14);
              ctx.lineTo(bx + 12, botY + 42);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#82d4ff';
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
            break;
          }
          case 'foundry': {
            // Riveted Truss Girder Corbel Balcony
            ctx.fillStyle = '#201814';
            ctx.fillRect(balX, botY, balW, 15);
            ctx.strokeStyle = '#5f4332';
            ctx.lineWidth = 2;
            ctx.strokeRect(balX, botY, balW, 15);
            // Hazard rivet rim
            ctx.fillStyle = '#e89552';
            for (let i = 0; i < 6; i++) {
              const rx = balX + 8 + i * (balW - 16) / 5;
              ctx.beginPath();
              ctx.arc(rx, botY + 7, 2, 0, Math.PI * 2);
              ctx.fill();
            }
            // Industrial diagonal steel truss brackets
            for (const bx of [ex.x - 12, ex.x + ex.w - 14]) {
              ctx.fillStyle = '#16100d';
              ctx.fillRect(bx, botY + 15, 26, 32);
              ctx.strokeStyle = '#e8863e';
              ctx.lineWidth = 1.6;
              ctx.strokeRect(bx, botY + 15, 26, 32);
              // Diagonal cross struts
              ctx.beginPath();
              ctx.moveTo(bx, botY + 15);
              ctx.lineTo(bx + 26, botY + 47);
              ctx.moveTo(bx + 26, botY + 15);
              ctx.lineTo(bx, botY + 47);
              ctx.stroke();
            }
            break;
          }
          case 'abyss': {
            // Twisted Obsidian Talon Corbel Balcony
            ctx.fillStyle = '#1d1421';
            ctx.fillRect(balX, botY, balW, 14);
            ctx.strokeStyle = '#4e2f4f';
            ctx.lineWidth = 2;
            ctx.strokeRect(balX, botY, balW, 14);
            // Void fissure veins
            ctx.strokeStyle = hexToRgba(pal.sigil, 0.7);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(balX + 12, botY + 7);
            ctx.lineTo(cx, botY + 4);
            ctx.lineTo(balX + balW - 12, botY + 8);
            ctx.stroke();
            // Inward-curving obsidian talons
            for (const [bx, isLeft] of [[ex.x - 12, true], [ex.x + ex.w - 12, false]] as [number, boolean][]) {
              ctx.fillStyle = '#110a14';
              ctx.beginPath();
              ctx.moveTo(bx, botY + 14);
              ctx.lineTo(bx + 24, botY + 14);
              const tipX = isLeft ? bx + 30 : bx - 6;
              ctx.quadraticCurveTo(isLeft ? bx + 16 : bx + 8, botY + 36, tipX, botY + 48);
              ctx.quadraticCurveTo(isLeft ? bx + 6 : bx + 18, botY + 32, bx, botY + 14);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = pal.trim;
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
            break;
          }
          case 'crown': {
            // Corinthian Acanthus Leaf Scroll Volute Balcony
            ctx.fillStyle = '#2c251c';
            ctx.fillRect(balX - 4, botY, balW + 8, 16);
            ctx.strokeStyle = '#edd078';
            ctx.lineWidth = 2;
            ctx.strokeRect(balX - 4, botY, balW + 8, 16);
            // Gilded frieze beading
            ctx.fillStyle = '#fff0ba';
            for (let i = 0; i < 7; i++) {
              const fx = balX + 6 + i * (balW - 12) / 6;
              ctx.beginPath();
              ctx.arc(fx, botY + 8, 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
            // S-curve scroll volute brackets
            for (const bx of [ex.x - 14, ex.x + ex.w - 10]) {
              ctx.fillStyle = '#1c1712';
              ctx.beginPath();
              ctx.moveTo(bx, botY + 16);
              ctx.lineTo(bx + 24, botY + 16);
              ctx.bezierCurveTo(bx + 22, botY + 32, bx + 16, botY + 40, bx + 12, botY + 46);
              ctx.bezierCurveTo(bx + 4, botY + 36, bx + 2, botY + 26, bx, botY + 16);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#edd078';
              ctx.lineWidth = 1.5;
              ctx.stroke();
              // Rosette patera medallion
              ctx.fillStyle = '#f7dc8d';
              ctx.beginPath();
              ctx.arc(bx + 12, botY + 28, 4, 0, Math.PI * 2);
              ctx.fill();
            }
            break;
          }
        }
      } else {
        // Grounded Solid Plinth Foundation (No Floating Ledge)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.beginPath();
        ctx.ellipse(cx, botY + 2, hw + 24, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.stoneLight;
        ctx.strokeStyle = '#090705';
        ctx.lineWidth = 2;
        ctx.fillRect(ex.x - 18, botY - 7, ex.w + 36, 12);
        ctx.strokeRect(ex.x - 18, botY - 7, ex.w + 36, 12);

        // Biome-matched plinth inlay
        ctx.fillStyle = pal.stone;
        ctx.fillRect(ex.x - 12, botY - 5, ex.w + 24, 8);
      }

      // 3. Biome-Specific Flanking Pilasters & Columns
      const colW = 14;
      const leftColX = ex.x - colW;
      const rightColX = ex.x + ex.w;
      const colTopY = gateTopY + 22;
      const colH = botY - colTopY;

      for (const px of [leftColX, rightColX]) {
        switch (destThemeId) {
          case 'stone': {
            // Heavy ashlar stone columns with block mortar lines
            ctx.fillStyle = pal.stone;
            ctx.fillRect(px, colTopY, colW, colH);
            ctx.strokeStyle = pal.stoneLight;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(px, colTopY, colW, colH);
            for (let yOff = 18; yOff < colH - 10; yOff += 22) {
              ctx.beginPath();
              ctx.moveTo(px, colTopY + yOff);
              ctx.lineTo(px + colW, colTopY + yOff);
              ctx.stroke();
            }
            // Capital
            ctx.fillStyle = pal.stoneLight;
            ctx.fillRect(px - 3, colTopY - 6, colW + 6, 8);
            ctx.strokeRect(px - 3, colTopY - 6, colW + 6, 8);
            break;
          }
          case 'crypt': {
            // Slender fluted gothic columns with flickering candle sconces
            ctx.fillStyle = pal.stone;
            ctx.fillRect(px, colTopY, colW, colH);
            ctx.strokeStyle = pal.trim;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(px, colTopY, colW, colH);
            // Fluted grooves
            ctx.beginPath();
            ctx.moveTo(px + 4, colTopY);
            ctx.lineTo(px + 4, colTopY + colH);
            ctx.moveTo(px + 10, colTopY);
            ctx.lineTo(px + 10, colTopY + colH);
            ctx.stroke();
            // Candle sconce at capital
            ctx.fillStyle = '#66502c';
            ctx.fillRect(px - 2, colTopY - 7, colW + 4, 8);
            ctx.fillStyle = '#ffd97a';
            const flamePulse = Math.sin(this.ambientTime * 9 + px) * 1.5;
            ctx.beginPath();
            ctx.ellipse(px + colW * 0.5, colTopY - 11, 2.5, 4 + flamePulse, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'frost': {
            // Hexagonal silver rime pillars with spired crystal capitals
            ctx.fillStyle = pal.stone;
            ctx.fillRect(px, colTopY, colW, colH);
            ctx.strokeStyle = '#9cd6f5';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(px, colTopY, colW, colH);
            // Frost rime facet line
            ctx.strokeStyle = '#d6f2ff';
            ctx.beginPath();
            ctx.moveTo(px + colW * 0.5, colTopY);
            ctx.lineTo(px + colW * 0.5, colTopY + colH);
            ctx.stroke();
            // Spired crystal capital
            ctx.fillStyle = '#49637a';
            ctx.fillRect(px - 2, colTopY - 6, colW + 4, 7);
            ctx.fillStyle = '#d6f2ff';
            ctx.beginPath();
            ctx.moveTo(px - 2, colTopY - 6);
            ctx.lineTo(px + colW * 0.5, colTopY - 15);
            ctx.lineTo(px + colW + 2, colTopY - 6);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case 'foundry': {
            // Cylindrical industrial steam pipes with bolted flange joints & gauge
            ctx.fillStyle = '#221711';
            ctx.fillRect(px, colTopY, colW, colH);
            ctx.strokeStyle = '#e8863e';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(px, colTopY, colW, colH);
            // Flanged pipe joints
            for (let yOff = 16; yOff < colH; yOff += 28) {
              ctx.fillStyle = '#5f4332';
              ctx.fillRect(px - 2, colTopY + yOff - 3, colW + 4, 6);
              ctx.strokeStyle = '#e89552';
              ctx.strokeRect(px - 2, colTopY + yOff - 3, colW + 4, 6);
            }
            // Capital cap
            ctx.fillStyle = '#4d2b1b';
            ctx.fillRect(px - 3, colTopY - 6, colW + 6, 8);
            // Pressure gauge on left column
            if (px === leftColX) {
              ctx.fillStyle = '#e89552';
              ctx.beginPath();
              ctx.arc(px - 6, colTopY + 24, 5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#1c120c';
              ctx.beginPath();
              ctx.arc(px - 6, colTopY + 24, 3, 0, Math.PI * 2);
              ctx.fill();
            }
            break;
          }
          case 'abyss': {
            // Twisted basalt tendril pillars with glowing purple fissure veins
            ctx.fillStyle = '#180f1c';
            ctx.fillRect(px, colTopY, colW, colH);
            ctx.strokeStyle = pal.stoneLight;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(px, colTopY, colW, colH);
            // Spiraling purple fissure vein
            ctx.strokeStyle = hexToRgba(pal.sigil, 0.75);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(px + 2, colTopY + colH);
            for (let yOff = colH - 10; yOff >= 0; yOff -= 14) {
              const xSine = px + colW * 0.5 + Math.sin(yOff * 0.3) * 4;
              ctx.lineTo(xSine, colTopY + yOff);
            }
            ctx.stroke();
            // Horned capital
            ctx.fillStyle = '#4e2f4f';
            ctx.beginPath();
            ctx.moveTo(px - 3, colTopY + 2);
            ctx.lineTo(px - 6, colTopY - 10);
            ctx.lineTo(px + colW * 0.5, colTopY - 5);
            ctx.lineTo(px + colW + 6, colTopY - 10);
            ctx.lineTo(px + colW + 3, colTopY + 2);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case 'crown': {
            // Classical fluted marble pilasters with gold acanthus capitals
            ctx.fillStyle = '#2c251c';
            ctx.fillRect(px, colTopY, colW, colH);
            ctx.strokeStyle = '#edd078';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(px, colTopY, colW, colH);
            // Triple fluting
            for (let f = 3; f <= 11; f += 4) {
              ctx.strokeStyle = '#fff0ba';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(px + f, colTopY + 4);
              ctx.lineTo(px + f, colTopY + colH - 4);
              ctx.stroke();
            }
            // Ornate gold capital with acanthus bell
            ctx.fillStyle = '#edd078';
            ctx.fillRect(px - 3, colTopY - 7, colW + 6, 9);
            ctx.strokeStyle = '#fff0ba';
            ctx.strokeRect(px - 3, colTopY - 7, colW + 6, 9);
            ctx.fillStyle = '#f7dc8d';
            ctx.beginPath();
            ctx.arc(px + colW * 0.5, colTopY - 7, 3, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
        }
      }

      // 4. Biome Outer Arch Frame Geometry (Distinct Silhouettes)
      ctx.fillStyle = '#090705';
      this.buildBiomeArchPath(ctx, destThemeId, ex.x - 6, ex.x + ex.w + 6, gateTopY - 6, botY);
      ctx.fill();
      ctx.strokeStyle = blocked ? '#524840' : pal.stoneLight;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = blocked ? '#2b241f' : pal.trim;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Keystone / Apex Finial Ornament
      ctx.save();
      switch (destThemeId) {
        case 'stone': {
          // Weathered stone keystone with sun emblem
          ctx.fillStyle = sealedByBoss ? '#e0584a' : pal.trim;
          ctx.beginPath();
          ctx.moveTo(cx - 6, gateTopY - 18);
          ctx.lineTo(cx + 6, gateTopY - 18);
          ctx.lineTo(cx + 4, gateTopY - 6);
          ctx.lineTo(cx - 4, gateTopY - 6);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'crypt': {
          // Wax seal medallion with hanging tallow drop
          ctx.fillStyle = sealedByBoss ? '#e0584a' : '#ffd97a';
          ctx.beginPath();
          ctx.arc(cx, gateTopY - 15, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx - 2, gateTopY - 9);
          ctx.lineTo(cx, gateTopY - 4);
          ctx.lineTo(cx + 2, gateTopY - 9);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'frost': {
          // Sharp 8-facet cyan ice crystal gem
          ctx.fillStyle = sealedByBoss ? '#e0584a' : '#d6f2ff';
          ctx.beginPath();
          ctx.moveTo(cx, gateTopY - 26);
          ctx.lineTo(cx + 6, gateTopY - 16);
          ctx.lineTo(cx, gateTopY - 8);
          ctx.lineTo(cx - 6, gateTopY - 16);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#82d4ff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          break;
        }
        case 'foundry': {
          // Hexagonal bronze boiler nut with steam vent notches
          ctx.fillStyle = sealedByBoss ? '#e0584a' : '#e89552';
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            const px = cx + Math.cos(a) * 7;
            const py = gateTopY - 12 + Math.sin(a) * 7;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1c110b';
          ctx.beginPath();
          ctx.arc(cx, gateTopY - 12, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'abyss': {
          // Jagged dark purple void diamond eye
          ctx.fillStyle = sealedByBoss ? '#e0584a' : '#f08ab5';
          ctx.beginPath();
          ctx.moveTo(cx, gateTopY - 22);
          ctx.lineTo(cx + 7, gateTopY - 12);
          ctx.lineTo(cx, gateTopY - 4);
          ctx.lineTo(cx - 7, gateTopY - 12);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#140a15';
          ctx.beginPath();
          ctx.arc(cx, gateTopY - 12, 2.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'crown': {
          // Radiant golden imperial crown medallion
          ctx.fillStyle = sealedByBoss ? '#e0584a' : '#fff0ba';
          ctx.beginPath();
          ctx.arc(cx, gateTopY - 22, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#edd078';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 7, gateTopY - 22 + Math.sin(a) * 7);
            ctx.lineTo(cx + Math.cos(a) * 11, gateTopY - 22 + Math.sin(a) * 11);
            ctx.stroke();
          }
          break;
        }
      }
      ctx.restore();

      // 5. Clipped Interior: Volumetric light shaft + Biome Sliding Double Doors + Seals
      ctx.save();
      this.buildBiomeArchPath(ctx, destThemeId, ex.x, ex.x + ex.w, gateTopY, botY - 2);
      ctx.clip();

      // Interior light shaft portal
      const seamAlpha = blocked ? 0.08 : 0.25 + sigilIgnition * 0.4 + doorOpenFrac * 0.5;
      const pGrad = ctx.createLinearGradient(cx - hw, gateTopY, cx + hw, gateTopY);
      pGrad.addColorStop(0, 'rgba(0,0,0,0)');
      pGrad.addColorStop(0.5, hexToRgba(pal.lightShaft, clamp(seamAlpha, 0, 0.92)));
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(ex.x, gateTopY - 10, ex.w, gateH + 10);

      // Boss gate swirling fog veil when undefeated
      if (isBossGate && !sealedByBoss && doorOpenFrac < 0.7) {
        ctx.fillStyle = `rgba(218, 210, 224, ${0.22 * (1 - doorOpenFrac)})`;
        for (let i = 0; i < 3; i++) {
          const fy = gateTopY + gateH * (0.25 + i * 0.28) + Math.sin(this.ambientTime * 2 + i) * 5;
          ctx.fillRect(ex.x, fy, ex.w, 16);
        }
      }

      // Biome-specific sliding double gate leaves
      const eased = 1 - Math.pow(1 - doorOpenFrac, 3);
      const slideOffset = (hw + 2) * 0.92 * eased;
      const leftLeafX = cx - (hw + 1) - slideOffset;
      const rightLeafX = cx + slideOffset;

      for (const lx of [leftLeafX, rightLeafX]) {
        const leafGrad = ctx.createLinearGradient(lx, gateTopY, lx + hw + 1, gateTopY);
        leafGrad.addColorStop(0, pal.doorB);
        leafGrad.addColorStop(0.5, pal.doorA);
        leafGrad.addColorStop(1, pal.doorB);
        ctx.fillStyle = leafGrad;
        ctx.fillRect(lx, gateTopY - 12, hw + 1, gateH + 10);

        // Biome surface styling per leaf
        switch (destThemeId) {
          case 'stone': {
            // Weathered vertical timber planks & horizontal hammered bronze straps
            ctx.strokeStyle = blocked ? 'rgba(130, 118, 108, 0.45)' : hexToRgba(pal.trim, 0.72);
            ctx.lineWidth = 2.2;
            const b1 = gateTopY + gateH * 0.35;
            const b2 = gateTopY + gateH * 0.72;
            ctx.beginPath();
            ctx.moveTo(lx + 2, b1);
            ctx.lineTo(lx + hw - 1, b1);
            ctx.moveTo(lx + 2, b2);
            ctx.lineTo(lx + hw - 1, b2);
            ctx.stroke();
            // Square iron studs
            ctx.fillStyle = blocked ? '#7d7369' : pal.sigil;
            for (const by of [b1, b2]) {
              ctx.fillRect(lx + 5, by - 2, 4, 4);
              ctx.fillRect(lx + hw - 9, by - 2, 4, 4);
            }
            break;
          }
          case 'crypt': {
            // Wrought gothic iron lattice bars & center beeswax drips
            ctx.strokeStyle = blocked ? 'rgba(130, 118, 108, 0.45)' : hexToRgba(pal.trim, 0.65);
            ctx.lineWidth = 1.8;
            for (let bx = lx + 8; bx < lx + hw - 4; bx += 12) {
              ctx.beginPath();
              ctx.moveTo(bx, gateTopY);
              ctx.lineTo(bx, botY);
              ctx.stroke();
            }
            // Center seam wax drip lines
            ctx.fillStyle = '#ffd97a';
            ctx.fillRect(lx === leftLeafX ? lx + hw - 2 : lx, gateTopY + gateH * 0.25, 2, gateH * 0.45);
            break;
          }
          case 'frost': {
            // Ice-chiseled slate plates with diagonal frosty rime veins
            ctx.strokeStyle = blocked ? 'rgba(130, 118, 108, 0.45)' : hexToRgba('#d6f2ff', 0.65);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(lx + 3, gateTopY + gateH * 0.2);
            ctx.lineTo(lx + hw - 3, gateTopY + gateH * 0.5);
            ctx.moveTo(lx + 3, gateTopY + gateH * 0.55);
            ctx.lineTo(lx + hw - 3, gateTopY + gateH * 0.85);
            ctx.stroke();
            // Silver crystal rivets
            ctx.fillStyle = '#82d4ff';
            ctx.beginPath();
            ctx.arc(lx + 8, gateTopY + gateH * 0.35, 2, 0, Math.PI * 2);
            ctx.arc(lx + hw - 8, gateTopY + gateH * 0.65, 2, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'foundry': {
            // Riveted boiler steel plates with 3 vertical glowing thermal heat vent slots
            ctx.strokeStyle = blocked ? 'rgba(130, 118, 108, 0.45)' : '#e8863e';
            ctx.lineWidth = 2.4;
            ctx.strokeRect(lx + 4, gateTopY + gateH * 0.18, hw - 8, gateH * 0.68);
            // Glowing heat vent slots
            const ventPulse = 0.55 + Math.sin(this.ambientTime * 6 + lx) * 0.3;
            ctx.fillStyle = hexToRgba('#ff8a3d', ventPulse);
            for (let v = 0; v < 3; v++) {
              ctx.fillRect(lx + 10 + v * ((hw - 20) / 2), gateTopY + gateH * 0.38, 3, gateH * 0.24);
            }
            break;
          }
          case 'abyss': {
            // Obsidian void monolith panels with carved glowing abyssal runes
            ctx.strokeStyle = blocked ? 'rgba(130, 118, 108, 0.45)' : hexToRgba(pal.sigil, 0.6);
            ctx.lineWidth = 1.5;
            const runePulse = 0.4 + Math.sin(this.ambientTime * 4 + lx) * 0.25;
            ctx.fillStyle = hexToRgba(pal.sigil, runePulse);
            for (let r = 0; r < 3; r++) {
              const ry = gateTopY + gateH * (0.28 + r * 0.22);
              ctx.beginPath();
              ctx.arc(lx + hw * 0.5, ry, 3.5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillRect(lx + hw * 0.5 - 1.5, ry - 1.5, 3, 3);
            }
            break;
          }
          case 'crown': {
            // Polished ivory/gold double portal panels with engraved filigree arches
            ctx.strokeStyle = blocked ? 'rgba(130, 118, 108, 0.45)' : '#edd078';
            ctx.lineWidth = 2;
            ctx.strokeRect(lx + 4, gateTopY + gateH * 0.18, hw - 8, gateH * 0.68);
            // Filigree rosette
            ctx.fillStyle = '#fff0ba';
            ctx.beginPath();
            ctx.arc(lx + hw * 0.5, gateTopY + gateH * 0.52, 5, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
        }
      }

      // Emissive center biome sigil (flares brilliantly during ignition stage)
      const sigilAlpha = blocked ? 0.32 : 0.62 + Math.sin(this.ambientTime * 4) * 0.16 + sigilIgnition * 0.35;
      this.drawBiomeDoorSigil(
        ctx,
        destThemeId,
        cx,
        gateTopY + gateH * 0.54,
        Math.min(14, hw * 0.46) * (1 + sigilIgnition * 0.15),
        sealedByBoss ? '#e0584a' : pal.sigil,
        sigilAlpha * (1 - eased * 0.65)
      );

      // Boss gate or combat-locked crossed ceremonial iron chains & seal
      if (blocked || (isBossGate && doorOpenFrac < 0.35)) {
        ctx.strokeStyle = sealedByBoss ? 'rgba(224, 88, 74, 0.88)' : isBossGate ? 'rgba(224, 152, 84, 0.72)' : 'rgba(130, 118, 108, 0.7)';
        ctx.lineWidth = 2.8;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(ex.x, gateTopY + gateH * 0.28);
        ctx.lineTo(ex.x + ex.w, gateTopY + gateH * 0.78);
        ctx.moveTo(ex.x + ex.w, gateTopY + gateH * 0.28);
        ctx.lineTo(ex.x, gateTopY + gateH * 0.78);
        ctx.stroke();
        ctx.setLineDash([]);
        if (blocked) {
          ctx.fillStyle = sealedByBoss ? '#e0584a' : '#f5b971';
          ctx.beginPath();
          ctx.moveTo(cx, gateTopY + gateH * 0.5 - 7);
          ctx.lineTo(cx + 7, gateTopY + gateH * 0.5);
          ctx.lineTo(cx, gateTopY + gateH * 0.5 + 7);
          ctx.lineTo(cx - 7, gateTopY + gateH * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      // Volumetric light shaft spilling onto balcony/floor during door opening animation
      if (isOpeningThisExit && doorOpenFrac > 0.05) {
        const shaftGrad = ctx.createLinearGradient(cx, gateTopY + 12, cx, botY + 16);
        shaftGrad.addColorStop(0, hexToRgba(pal.lightShaft, 0.38 * doorOpenFrac));
        shaftGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shaftGrad;
        ctx.beginPath();
        ctx.moveTo(cx - hw * doorOpenFrac, gateTopY + 14);
        ctx.lineTo(cx + hw * doorOpenFrac, gateTopY + 14);
        ctx.lineTo(cx + hw * 1.45 * doorOpenFrac, botY + 18);
        ctx.lineTo(cx - hw * 1.45 * doorOpenFrac, botY + 18);
        ctx.closePath();
        ctx.fill();
      }

      // Subtle apex chevron when unlocked & near, or compact sealed status badge when locked/blocked
      if (!blocked && this.interactPrompt?.kind === 'door' && this.interactPrompt.id === (ex.doorId ?? ex.id)) {
        const floatY = gateTopY - 24 + Math.sin(this.ambientTime * 5) * 2.5;
        ctx.save();
        ctx.fillStyle = pal.sigil;
        ctx.beginPath();
        ctx.moveTo(cx - 6, floatY - 4);
        ctx.lineTo(cx + 6, floatY - 4);
        ctx.lineTo(cx, floatY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (
        blocked &&
        Math.abs(this.player.x - cx) < Math.max(hw + 60, 90) &&
        this.player.y >= botY - 68 &&
        this.player.y <= botY + 40
      ) {
        const lang = this.save.language ?? 'en';
        const lbl = sealedByBoss
          ? menu.defeatBossFirst
          : lockedByKey && ex.requiresKey
            ? `${menu.doorLockedNote} · ${getKeyLabel(lang, ex.requiresKey)}`
            : lockedBySc && ex.shortcutId
              ? `${menu.doorLockedNote} · ${getShortcutShortHint(ex.shortcutId, lang)}`
              : menu.doorLockedNote;
        ctx.save();
        ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(24, 10, 10, 0.88)';
        const tw = ctx.measureText(lbl).width + 16;
        ctx.fillRect(cx - tw * 0.5, gateTopY - 36, tw, 18);
        ctx.strokeStyle = sealedByBoss ? 'rgba(224, 88, 74, 0.7)' : 'rgba(245, 185, 113, 0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - tw * 0.5, gateTopY - 36, tw, 18);
        ctx.fillStyle = sealedByBoss ? '#fca5a5' : '#fde68a';
        ctx.fillText(lbl, cx, gateTopY - 23);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  private drawShrineAltar(ctx: CanvasRenderingContext2D): void {
    const room = this.currentRoom;
    if (!room.shrineId || room.shrineX === undefined) return;
    const x = room.shrineX;
    const lit = this.save.discoveredShrines.includes(room.shrineId);
    const flicker = Math.sin(this.ambientTime * 11) * 5;

    ctx.save();
    // Sanctuary halo
    const halo = ctx.createRadialGradient(x, GROUND_Y - 58, 8, x, GROUND_Y - 58, lit ? 190 : 100);
    halo.addColorStop(0, lit ? 'rgba(245,168,66,0.34)' : 'rgba(140,130,120,0.12)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 58, lit ? 190 : 100, 0, Math.PI * 2);
    ctx.fill();

    // Stepped gothic altar stone
    ctx.fillStyle = '#292420';
    ctx.fillRect(x - 42, GROUND_Y - 14, 84, 14);
    ctx.fillStyle = '#3b332d';
    ctx.fillRect(x - 28, GROUND_Y - 26, 56, 12);
    ctx.strokeStyle = '#857058';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x - 28, GROUND_Y - 26, 56, 12);

    // Thrust penitent greatsword into altar
    ctx.fillStyle = '#cfd8e3';
    ctx.fillRect(x - 2.5, GROUND_Y - 94, 5, 68);
    ctx.fillStyle = '#b08b55';
    ctx.fillRect(x - 16, GROUND_Y - 76, 32, 5);
    ctx.fillRect(x - 4, GROUND_Y - 104, 8, 12);

    // Living shrine flame
    if (lit) {
      ctx.fillStyle = '#f57c24';
      ctx.beginPath();
      ctx.moveTo(x - 15, GROUND_Y - 26);
      ctx.quadraticCurveTo(x - 8, GROUND_Y - 62, x + flicker * 0.4, GROUND_Y - 82 - flicker);
      ctx.quadraticCurveTo(x + 9, GROUND_Y - 58, x + 15, GROUND_Y - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffebad';
      ctx.beginPath();
      ctx.moveTo(x - 8, GROUND_Y - 26);
      ctx.quadraticCurveTo(x, GROUND_Y - 56, x + 8, GROUND_Y - 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private getRoomCheckpoint(roomId: string): { x: number; labelEn: string; labelAr: string } | undefined {
    const manual = AUTO_CHECKPOINTS[roomId];
    if (manual) return manual;
    const room = this.currentRoom.id === roomId ? this.currentRoom : getRoomById(roomId);
    if (room && typeof room.checkpointX === 'number') {
      return {
        x: room.checkpointX,
        labelEn: room.checkpointLabelEn ?? room.name,
        labelAr: room.checkpointLabelAr ?? room.name,
      };
    }
    return undefined;
  }

  private updateAutoCheckpoints(): void {
    const roomId = this.currentRoom.id;
    const cp = this.getRoomCheckpoint(roomId);
    if (!cp) return;
    const p = this.player;
    if (Math.abs(p.x - cp.x) <= 68 && Math.abs(p.y - GROUND_Y) <= 46) {
      if (this.save.checkpointRoomId !== roomId || Math.abs((this.save.checkpointX ?? -9999) - cp.x) > 8) {
        this.save = {
          ...this.save,
          checkpointRoomId: roomId,
          checkpointX: cp.x,
        };
        this.callbacks.onCheckpointReached?.(roomId, cp.x);
        this.spawnSparks(cp.x, GROUND_Y - 26, 20, '#38bdf8', 65, 190, 90);
        this.spawnShockRing(cp.x, GROUND_Y - 18, 66, '#7dd3fc', 3, 0.28);
        soundEngine.playPickup();
        const label = this.save.language === 'ar' ? cp.labelAr : cp.labelEn;
        this.activeToast = { id: this.nextToastId++, kind: 'checkpoint', amount: 1, label };
        this.toastTimer = 2.8;
      }
    }
  }

  private drawAutoCheckpoints(ctx: CanvasRenderingContext2D): void {
    const cp = this.getRoomCheckpoint(this.currentRoom.id);
    if (!cp) return;
    const x = cp.x;
    const lit = this.save.checkpointRoomId === this.currentRoom.id;
    const pulse = 0.85 + Math.sin(this.ambientTime * 7) * 0.15;

    ctx.save();
    // Subtle ground ember cairn & marker blade
    if (lit) {
      const glow = ctx.createRadialGradient(x, GROUND_Y - 22, 4, x, GROUND_Y - 22, 68 * pulse);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.14)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, GROUND_Y - 22, 68 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cairn base stones
    ctx.fillStyle = '#1e242b';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y - 4, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 12, GROUND_Y - 10, 24, 6);

    // Embedded dagger hilt / lantern rod
    ctx.fillStyle = lit ? '#bae6fd' : '#64748b';
    ctx.fillRect(x - 1.5, GROUND_Y - 42, 3, 32);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x - 7, GROUND_Y - 32, 14, 3);

    // Flame wisp when ignited
    if (lit) {
      const sway = Math.sin(this.ambientTime * 10) * 2.5;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(x - 6, GROUND_Y - 10);
      ctx.quadraticCurveTo(x - 4, GROUND_Y - 28, x + sway, GROUND_Y - 38);
      ctx.quadraticCurveTo(x + 5, GROUND_Y - 26, x + 6, GROUND_Y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(x + sway * 0.4, GROUND_Y - 20, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawLoreSteles(ctx: CanvasRenderingContext2D): void {
    for (const note of this.currentRoom.loreNotes) {
      if (note.hiddenBehindWallId && !this.save.brokenWalls.includes(note.hiddenBehindWallId)) continue;
      const read = this.save.readLore.includes(note.id);
      ctx.save();
      // Stone inscribed tablet
      ctx.fillStyle = '#2d2926';
      ctx.beginPath();
      ctx.moveTo(note.x - 14, note.y);
      ctx.lineTo(note.x - 12, note.y - 46);
      ctx.lineTo(note.x, note.y - 58);
      ctx.lineTo(note.x + 12, note.y - 46);
      ctx.lineTo(note.x + 14, note.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = read ? '#6e655b' : '#d4a65a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Subtle candlelit script lines
      ctx.fillStyle = read ? '#877d70' : '#f5cf84';
      ctx.fillRect(note.x - 6, note.y - 40, 12, 2);
      ctx.fillRect(note.x - 7, note.y - 32, 14, 2);
      ctx.fillRect(note.x - 5, note.y - 24, 10, 2);
      ctx.restore();
    }
  }

  private drawLevers(ctx: CanvasRenderingContext2D): void {
    for (const lv of this.currentRoom.levers) {
      const opened = this.save.openedShortcuts.includes(lv.shortcutId);
      ctx.save();
      ctx.fillStyle = '#2b2623';
      ctx.fillRect(lv.x - 14, lv.y - 10, 28, 10);
      ctx.strokeStyle = opened ? '#7bd39c' : '#e0a44c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lv.x, lv.y - 8);
      ctx.lineTo(lv.x + (opened ? 18 : -16), lv.y - 38);
      ctx.stroke();
      ctx.fillStyle = opened ? '#7bd39c' : '#f5c784';
      ctx.beginPath();
      ctx.arc(lv.x + (opened ? 18 : -16), lv.y - 38, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawBreakableWalls(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    for (const bw of this.breakableWalls) {
      if (bw.broken) continue;
      if (bw.hitFlash > 0) bw.hitFlash = Math.max(0, bw.hitFlash - 0.08);
      ctx.save();
      if (bw.kind === 'floor') {
        ctx.fillStyle = bw.hitFlash > 0.2 ? '#8f7d69' : '#3a2c22';
        ctx.fillRect(bw.x, bw.y, bw.w, bw.h);
        ctx.strokeStyle = '#f5b971';
        ctx.lineWidth = 2;
        ctx.strokeRect(bw.x, bw.y, bw.w, bw.h);
        const pulse = 0.55 + Math.sin(this.ambientTime * 5) * 0.25;
        ctx.strokeStyle = `rgba(255, 200, 110, ${pulse})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bw.x + 14, bw.y + 4);
        ctx.lineTo(bw.x + bw.w * 0.35, bw.y + bw.h - 4);
        ctx.lineTo(bw.x + bw.w * 0.62, bw.y + 5);
        ctx.lineTo(bw.x + bw.w - 14, bw.y + bw.h - 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = bw.hitFlash > 0.2 ? '#786e63' : theme.floorBody;
        ctx.fillRect(bw.x, bw.y, bw.w, bw.h);
        ctx.strokeStyle = theme.floorTrim;
        ctx.lineWidth = 2;
        ctx.strokeRect(bw.x, bw.y, bw.w, bw.h);

        // Glowing amber cracks signaling destructibility
        const crackIntensity = 0.45 + (bw.maxHp - bw.hp) * 0.25 + Math.sin(this.ambientTime * 4) * 0.1;
        ctx.strokeStyle = `rgba(245, 199, 132, ${clamp(crackIntensity, 0.2, 0.95)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bw.x + bw.w * 0.3, bw.y + 10);
        ctx.lineTo(bw.x + bw.w * 0.68, bw.y + bw.h * 0.35);
        ctx.lineTo(bw.x + bw.w * 0.35, bw.y + bw.h * 0.62);
        ctx.lineTo(bw.x + bw.w * 0.62, bw.y + bw.h - 12);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawProps(ctx: CanvasRenderingContext2D): void {
    const [visL, visR] = this.getVisibleXRange(120);
    for (const pr of this.props) {
      if (pr.broken || pr.x < visL || pr.x > visR) continue;
      const py = pr.y;
      ctx.save();
      // Grounded ambient contact shadow for every prop
      ctx.fillStyle = 'rgba(0,0,0,0.46)';
      ctx.beginPath();
      ctx.ellipse(pr.x, py + 1.5, pr.kind === 'crate' ? 19 : 14, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (pr.kind === 'urn') {
        // Amphora base plinth
        ctx.fillStyle = '#3c322a';
        ctx.fillRect(pr.x - 8, py - 4, 16, 4);
        // Sculpted ceramic vessel body
        const urnGrad = ctx.createLinearGradient(pr.x - 11, 0, pr.x + 11, 0);
        urnGrad.addColorStop(0, '#3e332b');
        urnGrad.addColorStop(0.38, '#7a6654');
        urnGrad.addColorStop(1, '#2b221c');
        ctx.fillStyle = urnGrad;
        ctx.beginPath();
        ctx.ellipse(pr.x, py - 14, 11, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Neck & flared lip rim
        ctx.fillStyle = '#4e4137';
        ctx.fillRect(pr.x - 5.5, py - 27, 11, 6);
        ctx.fillStyle = '#8b7662';
        ctx.fillRect(pr.x - 7.5, py - 30, 15, 3.5);
        // Subtle gilded band
        ctx.strokeStyle = 'rgba(218, 178, 108, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pr.x - 10, py - 14);
        ctx.lineTo(pr.x + 10, py - 14);
        ctx.stroke();
      } else if (pr.kind === 'reliquary') {
        // Stepped stone pedestal base
        ctx.fillStyle = '#2d251e';
        ctx.fillRect(pr.x - 16, py - 5, 32, 5);
        // Carved cabinet body
        ctx.fillStyle = '#3b2e22';
        ctx.fillRect(pr.x - 13, py - 34, 26, 29);
        ctx.strokeStyle = '#c7a45a';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(pr.x - 13, py - 34, 26, 29);
        // Peaked cap
        ctx.fillStyle = '#53412f';
        ctx.beginPath();
        ctx.moveTo(pr.x - 15, py - 34);
        ctx.lineTo(pr.x, py - 42);
        ctx.lineTo(pr.x + 15, py - 34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing amber core window
        ctx.fillStyle = '#f5b971';
        ctx.fillRect(pr.x - 3, py - 25, 6, 11);
      } else if (pr.kind === 'candelabra') {
        // Weighted flared tripod base
        ctx.fillStyle = '#2d2723';
        ctx.beginPath();
        ctx.moveTo(pr.x - 11, py);
        ctx.lineTo(pr.x - 4, py - 7);
        ctx.lineTo(pr.x + 4, py - 7);
        ctx.lineTo(pr.x + 11, py);
        ctx.closePath();
        ctx.fill();
        // Fluted stem & crossbars
        ctx.fillStyle = '#4f4438';
        ctx.fillRect(pr.x - 2.5, py - 42, 5, 36);
        ctx.fillRect(pr.x - 13, py - 34, 26, 3.5);
        // Wax cups
        ctx.fillStyle = '#d6c6a8';
        ctx.fillRect(pr.x - 2, py - 44, 4, 3);
        ctx.fillRect(pr.x - 13, py - 37, 4, 3);
        ctx.fillRect(pr.x + 9, py - 37, 4, 3);
        // Soft warm candlelight glow + flickering flames
        const flicker = Math.sin(this.ambientTime * 9 + pr.x) * 1.1;
        const glow = ctx.createRadialGradient(pr.x, py - 43, 2, pr.x, py - 43, 26);
        glow.addColorStop(0, 'rgba(255, 210, 120, 0.34)');
        glow.addColorStop(1, 'rgba(255, 160, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pr.x, py - 43, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe08a';
        ctx.beginPath();
        ctx.arc(pr.x, py - 46.5 + flicker * 0.4, 3.6, 0, Math.PI * 2);
        ctx.arc(pr.x - 11, py - 39.5 - flicker * 0.3, 3, 0, Math.PI * 2);
        ctx.arc(pr.x + 11, py - 39.5 + flicker * 0.3, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Reinforced timber crate with planks & iron corner bracing
        ctx.fillStyle = '#4c3a29';
        ctx.fillRect(pr.x - 16, py - 28, 32, 28);
        ctx.strokeStyle = '#241a12';
        ctx.lineWidth = 2;
        ctx.strokeRect(pr.x - 16, py - 28, 32, 28);
        // Diagonal brace
        ctx.strokeStyle = '#382a1e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pr.x - 14, py - 26);
        ctx.lineTo(pr.x + 14, py - 2);
        ctx.moveTo(pr.x - 14, py - 14);
        ctx.lineTo(pr.x + 14, py - 14);
        ctx.stroke();
        // Top highlight rim
        ctx.fillStyle = 'rgba(220, 190, 145, 0.16)';
        ctx.fillRect(pr.x - 15, py - 27, 30, 3);
      }
      ctx.restore();
    }
  }

  private drawResourcePickups(ctx: CanvasRenderingContext2D): void {
    const [visL, visR] = this.getVisibleXRange(100);
    for (const rn of this.resourcePickups) {
      if (rn.collected || rn.x < visL || rn.x > visR) continue;
      if (rn.hiddenBehindWallId && !this.save.brokenWalls.includes(rn.hiddenBehindWallId)) continue;
      const bob = Math.sin(this.ambientTime * 3.8 + rn.x) * 6;
      const py = rn.y - 26 + bob;
      const color =
        rn.kind === 'cinderRelics'
          ? '#f5a641'
          : rn.kind === 'shrineOfferings'
            ? '#f0d878'
            : rn.kind === 'ironShards'
              ? '#a8d1e8'
              : rn.kind === 'boneShards'
                ? '#e6dfd0'
                : '#f5b971';

      ctx.save();
      const g = ctx.createRadialGradient(rn.x, py, 2, rn.x, py, 32);
      g.addColorStop(0, hexToRgba(color, 0.55));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rn.x, py, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(rn.x, py - 11);
      ctx.lineTo(rn.x + 8, py);
      ctx.lineTo(rn.x, py + 11);
      ctx.lineTo(rn.x - 8, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(rn.x, py - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render secret Charm / Notch pedestals uncovered behind cracked floors & secret walls
    for (const sp of this.secretPickups) {
      if (sp.collected) continue;
      if (sp.hiddenBehindWallId && !this.save.brokenWalls.includes(sp.hiddenBehindWallId)) continue;
      const bob = Math.sin(this.ambientTime * 4.2 + sp.x) * 5;
      const py = sp.y - 28 + bob;
      const color = sp.kind === 'charm' && sp.charmId ? getCharmDef(sp.charmId).color : '#f5d29c';
      ctx.save();
      const g = ctx.createRadialGradient(sp.x, py, 3, sp.x, py, 38);
      g.addColorStop(0, hexToRgba(color, 0.65));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sp.x, py, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#181412';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sp.x, py, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sp.x, py, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPlayerProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const pr of this.playerProjectiles) {
      const dir = pr.vx >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.scale(dir, 1);
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, pr.w * 0.75);
      glow.addColorStop(0, hexToRgba(pr.color, 0.6));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, pr.w * 0.75, 0, Math.PI * 2);
      ctx.fill();

      // Crescent obsidian ash wave
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.moveTo(pr.w * 0.45, 0);
      ctx.quadraticCurveTo(0, -pr.h * 0.55, -pr.w * 0.45, -pr.h * 0.48);
      ctx.quadraticCurveTo(-pr.w * 0.1, 0, -pr.w * 0.45, pr.h * 0.48);
      ctx.quadraticCurveTo(0, pr.h * 0.55, pr.w * 0.45, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawNpcCharacters(ctx: CanvasRenderingContext2D): void {
    const [visL, visR] = this.getVisibleXRange(180);
    for (const npc of this.roomNpcs) {
      if (npc.x < visL || npc.x > visR) continue;
      const ny = Math.abs(npc.y) < 4 ? this.getGroundHeightAt(npc.x).y : npc.y;
      const bob = Math.sin(this.ambientTime * 2.2 + npc.x) * 2.2;
      ctx.save();
      // Subtle lantern halo
      const halo = ctx.createRadialGradient(npc.x, ny - 34, 4, npc.x, ny - 34, 62);
      halo.addColorStop(0, hexToRgba(npc.accentColor, 0.25));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(npc.x, ny - 34, 62, 0, Math.PI * 2);
      ctx.fill();

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(npc.x, ny + 2, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Role prop (anvil / pack / spear / flame sigil)
      if (npc.role === 'blacksmith') {
        ctx.fillStyle = '#363332';
        ctx.fillRect(npc.x + 24, ny - 16, 24, 16);
        ctx.fillStyle = '#5c554e';
        ctx.fillRect(npc.x + 20, ny - 22, 32, 7);
      } else if (npc.role === 'merchant') {
        ctx.fillStyle = '#2d2336';
        ctx.fillRect(npc.x - 24, ny - 30, 14, 24);
        ctx.fillStyle = npc.accentColor;
        ctx.beginPath();
        ctx.arc(npc.x - 18, ny - 34, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (npc.role === 'pilgrim') {
        ctx.strokeStyle = '#9eaab8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(npc.x + 18, ny);
        ctx.lineTo(npc.x + 18, ny - 72);
        ctx.stroke();
      } else {
        ctx.strokeStyle = npc.accentColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(npc.x, ny - 68 + bob, 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Cloaked figure
      ctx.fillStyle = npc.cloakColor;
      ctx.beginPath();
      ctx.moveTo(npc.x - 16, ny);
      ctx.lineTo(npc.x - 12, ny - 44 + bob * 0.5);
      ctx.lineTo(npc.x, ny - 58 + bob * 0.5);
      ctx.lineTo(npc.x + 12, ny - 44 + bob * 0.5);
      ctx.lineTo(npc.x + 16, ny);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#070608';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Hood & glowing eyes
      ctx.fillStyle = npc.accentColor;
      ctx.beginPath();
      ctx.arc(npc.x - 3, ny - 45 + bob * 0.5, 2.1, 0, Math.PI * 2);
      ctx.arc(npc.x + 3, ny - 45 + bob * 0.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawGuiltEffigy(ctx: CanvasRenderingContext2D): void {
    if (!this.save.guilt || this.save.guilt.roomId !== this.currentRoom.id) return;
    const g = this.save.guilt;
    const bob = Math.sin(this.ambientTime * 4) * 6;
    ctx.save();
    const halo = ctx.createRadialGradient(g.x, g.y - 36 + bob, 4, g.x, g.y - 36 + bob, 64);
    halo.addColorStop(0, 'rgba(124,226,255,0.45)');
    halo.addColorStop(0.55, 'rgba(245,199,132,0.2)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 36 + bob, 64, 0, Math.PI * 2);
    ctx.fill();

    // Floating Ash Shade spirit silhouette
    ctx.fillStyle = '#09090d';
    ctx.strokeStyle = '#7ce2ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(g.x - 13, g.y - 12 + bob);
    ctx.quadraticCurveTo(g.x - 16, g.y - 42 + bob, g.x, g.y - 58 + bob);
    ctx.quadraticCurveTo(g.x + 16, g.y - 42 + bob, g.x + 13, g.y - 12 + bob);
    ctx.lineTo(g.x + 5, g.y - 18 + bob);
    ctx.lineTo(g.x, g.y - 10 + bob);
    ctx.lineTo(g.x - 5, g.y - 18 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing shade eyes
    ctx.fillStyle = '#e0f8ff';
    ctx.beginPath();
    ctx.arc(g.x - 4, g.y - 42 + bob, 2.6, 0, Math.PI * 2);
    ctx.arc(g.x + 4, g.y - 42 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawEnemies(ctx: CanvasRenderingContext2D): void {
    const [visL, visR] = this.getVisibleXRange(180);
    for (const e of this.enemies) {
      if ((e.dead && e.deathTimer > 0.35) || e.x < visL || e.x > visR) continue;
      ctx.save();
      if (e.dead) ctx.globalAlpha = Math.max(0, 1 - e.deathTimer / 0.35);

      const isWindup = e.state === 'windup';
      const isAttacking = e.state === 'attack';
      const stride = Math.sin(this.ambientTime * 14 + e.x * 0.05) * (Math.abs(e.vx) > 10 ? 10 : 2);

      const armorCol = e.elite ? '#4a3d2b' : '#332d28';
      const trimCol = e.elite ? '#f5c784' : '#857565';
      const bodyCol =
        e.hitFlash > 0.2
          ? '#fff3dc'
          : e.kind === 'sentinel_knight'
            ? '#3e3832'
            : e.kind === 'crypt_hound'
              ? '#362d28'
              : e.kind === 'cinder_wisp'
                ? '#c47b35'
                : '#2e2926';

      // Soft grounded contact shadow (follows sloped floors)
      const shadowY = e.kind === 'cinder_wisp' ? this.getGroundHeightAt(e.x).y : e.y;
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(e.x, shadowY + 1, e.w * (e.isCrawling ? 0.72 : 0.58), 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.kind === 'cinder_wisp') {
        ctx.fillStyle = '#c47b35';
        ctx.beginPath();
        ctx.arc(e.x, e.y - 20, 16 + Math.sin(this.ambientTime * 10) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(e.x + e.facingDir * 4, e.y - 21, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'crypt_hound') {
        const crawlShift = e.isCrawling ? 7 : 0;
        const bodyRy = e.isCrawling ? 8.5 : 13;
        // Articulated beast body (flattens tightly when stalking under crawl barriers)
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y - (18 - crawlShift), e.isCrawling ? 27 : 24, bodyRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = trimCol;
        ctx.fillRect(e.x - 15, e.y - (8 - crawlShift * 0.4), 4, Math.max(4, 8 - crawlShift * 0.4) + stride * 0.25);
        ctx.fillRect(e.x + 9, e.y - (8 - crawlShift * 0.4), 4, Math.max(4, 8 - crawlShift * 0.4) - stride * 0.25);
        ctx.fillStyle = isWindup ? '#ffcf6b' : '#f57828';
        ctx.beginPath();
        ctx.arc(e.x + e.facingDir * 17, e.y - (22 - crawlShift * 1.15), 3.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.isCrawling) {
        // Low hunched crawl animation strictly matching reduced ~26px clearance hitbox
        const crawlPhase = Math.sin(this.ambientTime * 11 + e.x * 0.08) * (Math.abs(e.vx) > 6 ? 5 : 1);
        // Trailing low cloak draped flat over back
        ctx.fillStyle = e.elite ? '#3b1c18' : '#1d1916';
        ctx.beginPath();
        ctx.moveTo(e.x - e.facingDir * 24, e.y - 3);
        ctx.lineTo(e.x - e.facingDir * 10, e.y - 20);
        ctx.lineTo(e.x + e.facingDir * 8, e.y - 18);
        ctx.lineTo(e.x - e.facingDir * 18, e.y - 1);
        ctx.closePath();
        ctx.fill();

        // Bent crawling legs
        ctx.strokeStyle = armorCol;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(e.x - e.facingDir * 14, e.y - 9);
        ctx.lineTo(e.x - e.facingDir * (21 + crawlPhase * 0.6), e.y - 1);
        ctx.moveTo(e.x - e.facingDir * 6, e.y - 8);
        ctx.lineTo(e.x - e.facingDir * (12 - crawlPhase * 0.6), e.y - 1);
        ctx.stroke();

        // Horizontal crouched torso plate
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y - 13, 16, 7.5, e.facingDir * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Reaching arm & low-held weapon scraping the floor
        ctx.strokeStyle = '#cfd8e3';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(e.x + e.facingDir * 10, e.y - 9);
        ctx.lineTo(e.x + e.facingDir * (isAttacking ? 38 : 28), e.y - (isAttacking ? 11 : 6));
        ctx.stroke();

        // Low-slung helm peering forward beneath the overhang
        ctx.fillStyle = '#26221e';
        ctx.beginPath();
        ctx.arc(e.x + e.facingDir * 14, e.y - 16.5, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = isWindup ? '#e2f4ff' : e.elite ? '#ffb347' : '#f59e42';
        ctx.fillRect(e.x + e.facingDir * 17 - 3, e.y - 18, 6, 2.5);
      } else {
        // Fully articulated humanoid enemy (legs, torso, pauldrons, helm, cape, weapon)
        // Billowing back cape
        ctx.fillStyle = e.elite ? '#3b1c18' : '#1d1916';
        ctx.beginPath();
        ctx.moveTo(e.x - e.facingDir * 8, e.y - e.h * 0.72);
        ctx.lineTo(e.x - e.facingDir * (22 + Math.sin(this.ambientTime * 8) * 6), e.y - e.h * 0.2);
        ctx.lineTo(e.x - e.facingDir * 14, e.y - 2);
        ctx.closePath();
        ctx.fill();

        // Articulated legs
        ctx.strokeStyle = armorCol;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(e.x - 4, e.y - 22);
        ctx.lineTo(e.x - 8 + stride, e.y);
        ctx.moveTo(e.x + 4, e.y - 22);
        ctx.lineTo(e.x + 8 - stride, e.y);
        ctx.stroke();

        // Torso armor plate
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(e.x - e.w * 0.38, e.y - 18);
        ctx.lineTo(e.x - e.w * 0.3, e.y - e.h * 0.72);
        ctx.lineTo(e.x + e.w * 0.3, e.y - e.h * 0.72);
        ctx.lineTo(e.x + e.w * 0.38, e.y - 18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Shoulders & Pauldrons
        ctx.fillStyle = trimCol;
        ctx.fillRect(e.x - e.w * 0.44, e.y - e.h * 0.7, 8, 7);
        ctx.fillRect(e.x + e.w * 0.3, e.y - e.h * 0.7, 8, 7);

        // Articulated Head & Helm with glowing visor slit
        ctx.fillStyle = '#26221e';
        ctx.beginPath();
        ctx.arc(e.x, e.y - e.h * 0.82, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = isWindup ? '#e2f4ff' : e.elite ? '#ffb347' : '#f59e42';
        ctx.beginPath();
        ctx.rect(e.x + e.facingDir * 2 - 5, e.y - e.h * 0.85, 9, 3);
        ctx.fill();

        // Held weapon (sword/spear/halberd)
        const weaponRaise = isWindup ? -22 : isAttacking ? 16 : e.crawlWaitTimer > 0 ? -8 : 0;
        ctx.strokeStyle = '#cfd8e3';
        ctx.lineWidth = e.kind === 'sentinel_knight' ? 5.5 : 3.5;
        ctx.beginPath();
        ctx.moveTo(e.x + e.facingDir * 10, e.y - e.h * 0.52);
        ctx.lineTo(e.x + e.facingDir * (e.kind === 'sentinel_knight' ? 48 : 36), e.y - e.h * 0.62 + weaponRaise);
        ctx.stroke();
      }

      // Silver parry telegraph glint
      if (isWindup && e.stateTimer >= e.windupDur - 0.25) {
        const gx = e.x + e.facingDir * 20;
        const gy = e.y - e.h * 0.78;
        ctx.strokeStyle = '#e2f4ff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(gx - 13, gy);
        ctx.lineTo(gx + 13, gy);
        ctx.moveTo(gx, gy - 13);
        ctx.lineTo(gx, gy + 13);
        ctx.stroke();
      }

      // Mini HP & Daze bars when damaged or dazed
      if (!e.dead && (e.hp < e.maxHp || e.daze > 0 || e.faintTimer > 0)) {
        const bw = 38;
        if (e.hp < e.maxHp) {
          const pct = clamp(e.hp / e.maxHp, 0, 1);
          ctx.fillStyle = 'rgba(10,8,8,0.85)';
          ctx.fillRect(e.x - bw * 0.5, e.y - e.h - 11, bw, 4);
          ctx.fillStyle = e.elite ? '#d9a44a' : '#b83228';
          ctx.fillRect(e.x - bw * 0.5, e.y - e.h - 11, bw * pct, 4);
        }
        if (e.daze > 0 || e.faintTimer > 0) {
          const dpct = e.faintTimer > 0 ? 1 : clamp(e.daze / Math.max(1, e.maxDaze), 0, 1);
          ctx.fillStyle = 'rgba(10,12,8,0.85)';
          ctx.fillRect(e.x - bw * 0.5, e.y - e.h - 6, bw, 2.5);
          ctx.fillStyle = e.faintTimer > 0 ? '#facc15' : '#a3e635';
          ctx.fillRect(e.x - bw * 0.5, e.y - e.h - 6, bw * dpct, 2.5);
        }
      }

      // Spinning daze stars & elliptical halo ring when knocked out / fainted
      if (!e.dead && e.faintTimer > 0) {
        this.drawDazeStars(ctx, e.x, e.y - e.h - 20, 20);
      }
      ctx.restore();
    }

    // Also render spinning daze stars over fainted boss
    if (this.bossActive && !this.boss.dead && this.boss.faintTimer > 0) {
      this.drawDazeStars(ctx, this.boss.x, this.boss.y - this.boss.h - 24, 34);
    }
  }

  private spawnGasCloud(x: number, y: number, radius: number, duration: number): void {
    this.gasClouds.push({
      x,
      y,
      radius,
      life: duration,
      maxLife: duration,
      tickTimer: 0.12,
      seed: Math.random() * 100,
    });
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * radius * 0.65;
      this.particles.push({
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d * 0.55,
        vx: Math.cos(a) * (35 + Math.random() * 45),
        vy: -14 - Math.random() * 34,
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
        size: 5 + Math.random() * 6,
        color: Math.random() < 0.55 ? '#a3e635' : '#d9f99d',
        alpha: 0.5,
      });
    }
  }

  private applyDazeInRect(rx: number, ry: number, rw: number, rh: number, dazeAmount: number): void {
    for (const e of this.enemies) {
      if (e.dead || e.faintTimer > 0) continue;
      if (rectsOverlap(rx, ry, rw, rh, e.x - e.w * 0.5, e.y - e.h, e.w, e.h)) {
        this.applyEnemyDaze(e, dazeAmount);
      }
    }
    const b = this.boss;
    if (this.bossActive && !b.dead && b.faintTimer <= 0 && !b.phaseTransitioning) {
      if (rectsOverlap(rx, ry, rw, rh, b.x - b.w * 0.5, b.y - b.h, b.w, b.h)) {
        this.applyBossDaze(dazeAmount);
      }
    }
  }

  private applyEnemyDaze(e: EnemyEntity, amount: number): void {
    if (e.dead || e.faintTimer > 0) return;
    e.daze += amount;
    if (e.daze >= e.maxDaze) {
      e.daze = e.maxDaze;
      e.faintCount += 1;
      e.maxDaze = Math.round(e.maxDaze * 1.25);
      e.faintTimer = Math.max(2.6, 3.6 - (e.faintCount - 1) * 0.25);
      e.vx = 0;
      soundEngine.playKnockout();
      this.spawnShockRing(e.x, e.y - e.h * 0.7, 74, '#bef264', 4, 0.3);
      this.spawnSparks(e.x, e.y - e.h, 16, '#facc15', 80, 220, -60);
      this.pushNote('note_daze_ko', 'emerald');
    }
  }

  private applyBossDaze(amount: number): void {
    const b = this.boss;
    if (b.dead || b.faintTimer > 0 || b.phaseTransitioning) return;
    b.daze += amount;
    if (b.daze >= b.maxDaze) {
      b.daze = b.maxDaze;
      b.faintCount += 1;
      b.maxDaze = Math.round(b.maxDaze * 1.32);
      b.faintTimer = Math.max(2.2, 2.9 - (b.faintCount - 1) * 0.2);
      b.attack = null;
      b.vx = 0;
      soundEngine.playKnockout();
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.08);
      this.spawnShockRing(b.x, b.y - b.h * 0.55, 130, '#bef264', 6, 0.38);
      this.spawnSparks(b.x, b.y - b.h, 26, '#facc15', 90, 280, -80);
      this.pushNote('note_daze_ko', 'emerald');
    }
  }

  private updateGasClouds(dt: number): void {
    for (let i = this.gasClouds.length - 1; i >= 0; i--) {
      const g = this.gasClouds[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.gasClouds.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 14) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * g.radius * 0.8;
        this.particles.push({
          x: g.x + Math.cos(a) * r,
          y: g.y + Math.sin(a) * r * 0.5,
          vx: Math.cos(a + 1.5) * 18,
          vy: -12 - Math.random() * 20,
          life: 0.45,
          maxLife: 0.45,
          size: 3 + Math.random() * 3.5,
          color: Math.random() < 0.65 ? '#a3e635' : '#fef08a',
          alpha: 0.45,
        });
      }
      g.tickTimer -= dt;
      if (g.tickTimer <= 0) {
        g.tickTimer = 0.55;
        const tickDmg = Math.max(10, Math.round(22 * getPlayerAttackPower(this.save.stats)));
        const diff = getDifficultyConfig(this.save.difficulty);
        const ashPerk = this.save.activePerks.includes('ash_collector') ? 1.25 : 1;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const dist = Math.hypot(e.x - g.x, e.y - e.h * 0.5 - g.y);
          if (dist <= g.radius + e.w * 0.35) {
            e.hp = Math.max(0, e.hp - tickDmg);
            e.hitFlash = 0.45;
            this.spawnDmgNumber(e.x, e.y - e.h - 10, `${tickDmg}`, '#bef264', 0.88);
            this.applyEnemyDaze(e, 26);
            if (e.hp <= 0) {
              e.dead = true;
              e.deathTimer = 0;
              this.callbacks.onEnemySlain?.();
              const ng = this.worldMode && !this.bossRushActive ? getNgPlusModifiers(this.save.ngPlusCycle) : { hpMult: 1, damageMult: 1, rewardMult: 1 };
              const harvester = this.hasCharm('grim_harvester') ? 1.35 : 1;
              const reward = Math.round(e.emberReward * ashPerk * harvester);
              this.callbacks.onCollectResource?.('ash_cache', reward);
              this.grantXp(Math.round((e.elite ? 85 : 38) * (1 + (e.tier - 1) * 0.28) * diff.dropMult * harvester * ng.rewardMult));
            }
          }
        }
        const b = this.boss;
        if (this.bossActive && !b.dead) {
          const dist = Math.hypot(b.x - g.x, b.y - b.h * 0.5 - g.y);
          if (dist <= g.radius + b.w * 0.4) {
            this.damageBoss(tickDmg, 0, false);
            if (this.coopRole !== 'guest') {
              this.applyBossDaze(20);
            }
          }
        }
      }
    }
  }

  private drawGasClouds(ctx: CanvasRenderingContext2D): void {
    const gq = this.getGraphicsQuality();
    for (const g of this.gasClouds) {
      const fade = clamp(g.life / Math.min(0.85, g.maxLife), 0, 1);
      const expand = 1 - Math.pow(clamp(g.life / g.maxLife, 0, 1), 3) * 0.25;
      const rad = g.radius * expand;
      ctx.save();
      ctx.globalAlpha = fade * 0.62;
      if (gq === 'low') {
        ctx.fillStyle = 'rgba(132, 204, 22, 0.36)';
        ctx.beginPath();
        ctx.ellipse(g.x, g.y, rad * 0.92, rad * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }
      const base = ctx.createRadialGradient(g.x, g.y, 8, g.x, g.y, rad);
      base.addColorStop(0, 'rgba(190, 242, 100, 0.52)');
      base.addColorStop(0.5, 'rgba(132, 204, 22, 0.34)');
      base.addColorStop(0.85, 'rgba(101, 163, 13, 0.14)');
      base.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.ellipse(g.x, g.y, rad, rad * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swirling miasma lobes
      const lobeCount = gq === 'high' ? 5 : 2;
      for (let i = 0; i < lobeCount; i++) {
        const ang = this.ambientTime * (1.2 + i * 0.25) + g.seed + i * 1.57;
        const ox = Math.cos(ang) * rad * 0.34;
        const oy = Math.sin(ang * 1.2) * rad * 0.2;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 249, 157, 0.22)' : 'rgba(132, 204, 22, 0.2)';
        ctx.beginPath();
        ctx.arc(g.x + ox, g.y + oy, rad * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawDazeStars(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(190, 242, 100, 0.62)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, rx * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const a = this.ambientTime * 5.2 + i * ((Math.PI * 2) / 3);
      const sx = cx + Math.cos(a) * rx;
      const sy = cy + Math.sin(a) * rx * 0.34;
      const starR = 5.5;
      ctx.fillStyle = i === 0 ? '#facc15' : '#d9f99d';
      ctx.beginPath();
      for (let p = 0; p < 8; p++) {
        const r = p % 2 === 0 ? starR : starR * 0.42;
        const pa = (p * Math.PI) / 4 + this.ambientTime * 3;
        const px = sx + Math.cos(pa) * r;
        const py = sy + Math.sin(pa) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private grantXp(amount: number): void {
    if (amount <= 0) return;
    const result = computeLevelGain(this.save.level, this.save.xp, amount);
    this.callbacks.onXpGain?.(amount);
    if (result.levelsGained > 0) {
      soundEngine.playLevelUp();
      this.spawnShockRing(this.player.x, this.player.y - this.player.h * 0.5, 130, '#f5d273', 5, 0.45);
      this.spawnSparks(this.player.x, this.player.y - this.player.h * 0.5, 36, '#ffe49e', 100, 320, -40);
      this.flashScreen('#f5c784', 0.2);
      this.pushNote('note_level_up', 'amber');
      this.player.hp = this.player.maxHp;
      this.player.stamina = this.player.maxStamina;
      this.callbacks.onLevelUp?.(result.level);
    }
  }

  private openChest(chest: WorldChestDef): void {
    if (this.save.openedChests.includes(chest.id)) return;
    soundEngine.playChestOpen();
    const color =
      chest.rarity === 'epic' ? '#f5b951' : chest.rarity === 'rare' ? '#7ac7f0' : '#d9a45b';
    this.spawnShockRing(chest.x, chest.y - 16, 86, color, 4, 0.32);
    this.spawnSparks(chest.x, chest.y - 20, 28, color, 90, 280, 120);
    this.pushNote('note_chest_opened', 'amber');

    if (chest.loot.flaskRefill && this.player) {
      this.player.flasks = Math.min(this.player.maxFlasks, this.player.flasks + chest.loot.flaskRefill);
    }
    if (chest.loot.buff) {
      const kind: BuffKind = chest.loot.buff;
      const meta = BUFF_META[kind];
      this.activeBuff = { kind, remainingSec: meta.durationSec, durationSec: meta.durationSec };
    }
    this.grantXp(chest.loot.xp);
    this.callbacks.onOpenChest?.(chest);
    this.pushExternalToast(
      chest.loot.skinToken ? 'skin' : chest.loot.buff ? 'buff' : 'xp',
      chest.loot.skinToken ?? chest.loot.xp,
      chest.loot.buff
    );
  }

  private drawCrawlArches(ctx: CanvasRenderingContext2D, theme: ThemePalette): void {
    const [visL, visR] = this.getVisibleXRange(180);
    for (const arch of this.crawlArches) {
      if (arch.x + arch.w < visL || arch.x > visR) continue;
      const h = arch.bottomY - arch.topY;
      ctx.save();

      // Deep ambient occlusion shadow inside the low crawl tunnel
      const aoGrad = ctx.createLinearGradient(0, arch.bottomY, 0, GROUND_Y + 4);
      aoGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      aoGrad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
      ctx.fillStyle = aoGrad;
      ctx.fillRect(arch.x - 4, arch.bottomY, arch.w + 8, GROUND_Y - arch.bottomY + 4);

      // Subtle warm/gold clearance shimmer on the ground so players instantly recognize crawl/slide passages
      const shimmer = 0.22 + Math.sin(this.ambientTime * 3.2 + arch.x * 0.01) * 0.08;
      ctx.strokeStyle = hexToRgba(theme.floorTrim, shimmer);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(arch.x + 8, GROUND_Y - 2);
      ctx.lineTo(arch.x + arch.w - 8, GROUND_Y - 2);
      ctx.stroke();

      // Solid stone lintel / bridge / collapsed rubble overhang body
      const bodyGrad = ctx.createLinearGradient(0, arch.topY, 0, arch.bottomY);
      bodyGrad.addColorStop(0, theme.pillar);
      bodyGrad.addColorStop(0.5, theme.platformBody);
      bodyGrad.addColorStop(1, '#090808');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(arch.x, arch.topY, arch.w, h);

      // Masonry joints & weathered stone blocks
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 1.6;
      for (let sy = arch.topY + 32; sy < arch.bottomY; sy += 32) {
        ctx.beginPath();
        ctx.moveTo(arch.x, sy);
        ctx.lineTo(arch.x + arch.w, sy);
        ctx.stroke();
      }
      for (let sx = arch.x + 36; sx < arch.x + arch.w - 10; sx += 42) {
        ctx.beginPath();
        ctx.moveTo(sx, arch.topY);
        ctx.lineTo(sx, arch.bottomY);
        ctx.stroke();
      }

      // Top walkable flagstone bevel highlight
      ctx.fillStyle = theme.floorTop;
      ctx.fillRect(arch.x - 4, arch.topY, arch.w + 8, 9);
      ctx.strokeStyle = theme.floorTrim;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(arch.x - 4, arch.topY, arch.w + 8, 9);

      // Bottom lintel clearance rim light (makes tunnel ceiling super readable)
      ctx.fillStyle = '#1b1612';
      ctx.fillRect(arch.x - 3, arch.bottomY - 7, arch.w + 6, 7);
      ctx.strokeStyle = hexToRgba(theme.floorTrim, 0.65);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(arch.x - 3, arch.bottomY);
      ctx.lineTo(arch.x + arch.w + 3, arch.bottomY);
      ctx.stroke();

      // Side arch pilaster caps + style flair (rubble chunks / hanging bridge chains)
      ctx.fillStyle = theme.floorTop;
      ctx.fillRect(arch.x - 6, arch.topY, 10, h + 4);
      ctx.fillRect(arch.x + arch.w - 4, arch.topY, 10, h + 4);

      if (arch.style === 'rubble') {
        ctx.fillStyle = '#1f1b17';
        ctx.beginPath();
        ctx.moveTo(arch.x + 2, arch.bottomY);
        ctx.lineTo(arch.x + 24, arch.bottomY + 10);
        ctx.lineTo(arch.x + 42, arch.bottomY);
        ctx.moveTo(arch.x + arch.w - 42, arch.bottomY);
        ctx.lineTo(arch.x + arch.w - 20, arch.bottomY + 11);
        ctx.lineTo(arch.x + arch.w - 2, arch.bottomY);
        ctx.fill();
      } else if (arch.style === 'bridge') {
        ctx.strokeStyle = 'rgba(198, 178, 146, 0.45)';
        ctx.lineWidth = 1.8;
        for (const ox of [24, arch.w - 24]) {
          ctx.beginPath();
          ctx.moveTo(arch.x + ox, arch.topY);
          ctx.lineTo(arch.x + ox, arch.topY - 22);
          ctx.stroke();
        }
      }

      // Bee Catacombs honeycomb wax-drip detailing on crawl arches
      if (this.currentRoom.theme === 'crypt') {
        ctx.fillStyle = 'rgba(232, 168, 52, 0.48)';
        for (let wx = arch.x + 18; wx < arch.x + arch.w - 18; wx += 34) {
          const drip = 6 + (Math.abs(Math.round(wx)) % 7);
          ctx.beginPath();
          ctx.moveTo(wx - 4, arch.bottomY);
          ctx.quadraticCurveTo(wx, arch.bottomY + drip, wx + 4, arch.bottomY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Faint low chevron arrows painted on piers pointing DOWN (visual signifier to crawl/slide)
      ctx.strokeStyle = hexToRgba(theme.floorTrim, 0.48 + shimmer * 0.6);
      ctx.lineWidth = 1.6;
      for (const px of [arch.x + 12, arch.x + arch.w - 12]) {
        const cy = arch.bottomY - 22 + Math.sin(this.ambientTime * 4) * 2;
        ctx.beginPath();
        ctx.moveTo(px - 5, cy - 3);
        ctx.lineTo(px, cy + 3);
        ctx.lineTo(px + 5, cy - 3);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawChests(ctx: CanvasRenderingContext2D): void {
    for (const ch of this.roomChests) {
      if (ch.hiddenBehindWallId && !this.save.brokenWalls.includes(ch.hiddenBehindWallId)) continue;
      drawWorldChest(ctx, ch, this.save.openedChests.includes(ch.id), this.ambientTime);
    }
  }
}
