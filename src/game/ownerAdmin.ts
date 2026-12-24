import { LanguageCode } from './types';

export const OWNER_WATERMARK = 'owner: shehab';
export const OWNER_PASSCODE = 'toti';
export const OWNER_ADMIN_STORAGE_KEY = 'shehab_souls_owner_admin_v1';
export const LEGACY_OWNER_ADMIN_STORAGE_KEY = 'cinderfall_owner_admin_v1';

export interface OwnerAdminState {
  unlocked: boolean;
  godMode: boolean;
  oneHitKill: boolean;
  unlockGatesOnTeleport: boolean;
}

export const DEFAULT_OWNER_ADMIN_STATE: OwnerAdminState = {
  unlocked: false,
  godMode: false,
  oneHitKill: false,
  unlockGatesOnTeleport: true,
};

export function loadOwnerAdminState(): OwnerAdminState {
  try {
    let raw = window.localStorage.getItem(OWNER_ADMIN_STORAGE_KEY);
    if (!raw) {
      raw = window.localStorage.getItem(LEGACY_OWNER_ADMIN_STORAGE_KEY);
    }
    if (!raw) return { ...DEFAULT_OWNER_ADMIN_STATE };
    const parsed = JSON.parse(raw) as Partial<OwnerAdminState>;
    const unlocked = Boolean(parsed.unlocked);
    return {
      unlocked,
      godMode: unlocked ? Boolean(parsed.godMode) : false,
      oneHitKill: unlocked ? Boolean(parsed.oneHitKill) : false,
      unlockGatesOnTeleport:
        parsed.unlockGatesOnTeleport === undefined ? true : Boolean(parsed.unlockGatesOnTeleport),
    };
  } catch {
    return { ...DEFAULT_OWNER_ADMIN_STATE };
  }
}

export function persistOwnerAdminState(state: OwnerAdminState): void {
  try {
    window.localStorage.setItem(OWNER_ADMIN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export interface OwnerAdminStrings {
  passcodeTitle: string;
  passcodeSubtitle: string;
  passcodePlaceholder: string;
  passcodeInvalid: string;
  unlockSubmit: string;
  cancel: string;
  adminTitle: string;
  adminSubtitle: string;
  sectionUnlocks: string;
  unlockAllSkins: string;
  openWardrobe: string;
  grantMaxResources: string;
  sectionProgression: string;
  addOneLevel: string;
  addThousandXp: string;
  maxLevelBtn: string;
  completeAllQuests: string;
  discoverAllShrines: string;
  unlockMaxBuild: string;
  sectionTeleport: string;
  teleportSearchPlaceholder: string;
  unlockAdjacentToggle: string;
  unlockAdjacentDesc: string;
  teleportBtn: string;
  currentZoneBadge: string;
  allTiersFilter: string;
  noMatchingZones: string;
  zoneHubBadge: string;
  zoneBossBadge: string;
  zoneAreaBadge: string;
  sectionCombat: string;
  godMode: string;
  godModeDesc: string;
  oneHitKill: string;
  oneHitKillDesc: string;
  resetHealPlayer: string;
  lockAdminMenu: string;
  close: string;
  onLabel: string;
  offLabel: string;
  feedbackApplied: string;
}

export function getOwnerAdminStrings(lang: LanguageCode): OwnerAdminStrings {
  if (lang === 'ar') {
    return {
      passcodeTitle: 'بوابة المالك',
      passcodeSubtitle: 'أدخل رمز المالك لفتح قائمة التحكم.',
      passcodePlaceholder: 'أدخل الرمز...',
      passcodeInvalid: 'رمز المرور غير صحيح',
      unlockSubmit: 'فتح',
      cancel: 'إلغاء',
      adminTitle: 'قائمة المالك',
      adminSubtitle: 'أدوات المالك والفتح الفوري والقتال',
      sectionUnlocks: 'الأزياء والموارد',
      unlockAllSkins: 'فتح جميع أزياء الشخصية والسيوف',
      openWardrobe: 'الخزانة والتجهيز',
      grantMaxResources: 'منح أقصى الموارد (+١٠,٠٠٠ رماد والآثار)',
      sectionProgression: 'المستوى والمهام والأضرحة',
      addOneLevel: '+١ مستوى',
      addThousandXp: '+١,٠٠٠ خبرة',
      maxLevelBtn: 'أقصى مستوى',
      completeAllQuests: 'إكمال جميع المهام',
      discoverAllShrines: 'فتح جميع الأضرحة والسفر السريع',
      unlockMaxBuild: 'أقصى مهارات وتمائم ونصل (+٥) وتعاويذ',
      sectionTeleport: 'الانتقال بين المناطق والمراحل',
      teleportSearchPlaceholder: 'ابحث عن منطقة أو مرحلة أو زعيم...',
      unlockAdjacentToggle: 'فتح المنطقة والبوابات المجاورة',
      unlockAdjacentDesc: 'فتح الأبواب والمفاتيح والاختصارات المتصلة عند الانتقال',
      teleportBtn: 'انتقال',
      currentZoneBadge: 'الحالية',
      allTiersFilter: 'الكل',
      noMatchingZones: 'لا توجد مناطق مطابقة للبحث',
      zoneHubBadge: 'ضريح',
      zoneBossBadge: 'زعيم',
      zoneAreaBadge: 'منطقة',
      sectionCombat: 'أدوات القتال',
      godMode: 'وضع الخلود',
      godModeDesc: 'مناعة كاملة ضد جميع الأضرار',
      oneHitKill: 'قتل بضربة واحدة',
      oneHitKillDesc: 'القضاء الفوري على الأعداء والزعماء',
      resetHealPlayer: 'علاج / إعادة إحياء اللاعب',
      lockAdminMenu: 'قفل قائمة المالك',
      close: 'إغلاق',
      onLabel: 'مفعّل',
      offLabel: 'معطّل',
      feedbackApplied: 'تم التطبيق',
    };
  }

  return {
    passcodeTitle: 'Owner Access',
    passcodeSubtitle: 'Enter the owner passcode to unlock developer controls.',
    passcodePlaceholder: 'Passcode...',
    passcodeInvalid: 'Incorrect passcode',
    unlockSubmit: 'Unlock',
    cancel: 'Cancel',
    adminTitle: 'Owner Console',
    adminSubtitle: 'Unlocks, progression & combat overrides',
    sectionUnlocks: 'Skins & Arsenal',
    unlockAllSkins: 'Unlock All Character & Sword Skins',
    openWardrobe: 'Equip in Wardrobe',
    grantMaxResources: 'Grant Max Resources (+10,000 Ash & Relics)',
    sectionProgression: 'Level, Quests & Shrines',
    addOneLevel: '+1 Level',
    addThousandXp: '+1,000 XP',
    maxLevelBtn: 'Max Level',
    completeAllQuests: 'Unlock / Complete All Quests',
    discoverAllShrines: 'Discover All Shrines & Fast Travel',
    unlockMaxBuild: 'Max Arts, Charms, Skills & Nail +5',
    sectionTeleport: 'Stage / Zone Teleport',
    teleportSearchPlaceholder: 'Search zone, stage, or boss...',
    unlockAdjacentToggle: 'Unlock Zone & Adjacent Gates',
    unlockAdjacentDesc: 'Open connected doors, keys & shortcuts on arrival',
    teleportBtn: 'Teleport',
    currentZoneBadge: 'CURRENT',
    allTiersFilter: 'All',
    noMatchingZones: 'No matching stages found',
    zoneHubBadge: 'HUB',
    zoneBossBadge: 'BOSS',
    zoneAreaBadge: 'AREA',
    sectionCombat: 'Combat Cheats',
    godMode: 'God Mode',
    godModeDesc: 'Invincible against all enemy and boss hits',
    oneHitKill: 'One-Hit Kill',
    oneHitKillDesc: 'Slay regular enemies and bosses in a single blow',
    resetHealPlayer: 'Reset / Heal Player',
    lockAdminMenu: 'Lock Admin Menu',
    close: 'Close',
    onLabel: 'ON',
    offLabel: 'OFF',
    feedbackApplied: 'Applied',
  };
}
