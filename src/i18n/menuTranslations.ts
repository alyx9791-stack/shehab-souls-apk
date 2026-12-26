import { LanguageCode, TouchControlId } from '../game/types';

export interface MenuStrings {
  btnSprint: string;
  customizeSkins: string;
  customizeSwords: string;
  relicsAndSkills: string;
  customizeHud: string;
  editLayout: string;
  codexBestiary: string;
  creditsTitle: string;
  onlineLabel: string;
  // HUD Editor
  hudEditorTitle: string;
  hudEditorHint: string;
  hudSnapGrid: string;
  hudResetDefaults: string;
  hudSaveLayout: string;
  hudScaleLabel: string;
  hudVisibleLabel: string;
  hudSafeZoneNote: string;
  hudSelectControl: string;
  // Controls map
  ctrlJoystick: string;
  ctrlSprint: string;
  ctrlSlide: string;
  ctrlRoll: string;
  ctrlJump: string;
  ctrlAttack: string;
  ctrlHeavy: string;
  ctrlParry: string;
  ctrlHeal: string;
  ctrlSpells: string;
  // Codex & Credits
  codexBossesTab: string;
  codexLoreTab: string;
  codexLockedBoss: string;
  codexSlainBadge: string;
  creditsSubtitle: string;
  creditsCreator: string;
  creditsCast: string;
  creditsEngine: string;
  creditsTouchHint: string;
  settingsTouchControls: string;
  touchAuto: string;
  touchAlways: string;
  touchHidden: string;
  moreBtn: string;
  moreTitle: string;
  enterDoorPrompt: string;
  doorLockedNote: string;
  controlsGroupLabel: string;
  customizeGroupLabel: string;
  hudOpacityLabel: string;
  hudCompactLabel: string;
  skipIntroBtn: string;
  loreDismissHint: string;
  codexGatesTab: string;
  defeatBossFirst: string;
  bossGateLabel: string;
  zoneGateLabel: string;
  gatePreviewSubtitle: string;
}

const EN_MENU: MenuStrings = {
  btnSprint: 'SPRINT',
  customizeSkins: 'Skins',
  customizeSwords: 'Swords',
  relicsAndSkills: 'Relics & Skills',
  customizeHud: 'Controls & HUD',
  editLayout: 'Edit Layout',
  codexBestiary: 'Codex',
  creditsTitle: 'Credits',
  onlineLabel: 'Online',
  hudEditorTitle: 'HUD & Controls Editor',
  hudEditorHint: 'Drag buttons freely, resize, or toggle visibility. Keep clear of the top bar.',
  hudSnapGrid: 'Snap Grid',
  hudResetDefaults: 'Reset Default',
  hudSaveLayout: 'Save Layout',
  hudScaleLabel: 'Button Size',
  hudVisibleLabel: 'Visible',
  hudSafeZoneNote: 'Top HUD & Online Room Safe Zone',
  hudSelectControl: 'Tap a button to customize',
  ctrlJoystick: 'Joystick',
  ctrlSprint: 'Sprint',
  ctrlSlide: 'Slide / Crawl',
  ctrlRoll: 'Dash',
  ctrlJump: 'Jump',
  ctrlAttack: 'Attack',
  ctrlHeavy: 'Heavy',
  ctrlParry: 'Parry',
  ctrlHeal: 'Flask',
  ctrlSpells: 'Spells & Slam',
  codexBossesTab: 'Bosses Bestiary',
  codexLoreTab: 'World Lore',
  codexLockedBoss: 'Encounter in world to reveal chronicles.',
  codexSlainBadge: 'Slain',
  creditsSubtitle: 'Ashen Chronicles of the Cinder Cathedral',
  creditsCreator: 'Created & Directed by Shehab',
  creditsCast: 'Playable Legends: Ash Knight, Anwar Abu Ras, Adem Tichach, Mohamed El Muadal',
  creditsEngine: 'Custom 2D Souls Action Engine · Real-Time Co-op Rooms & Authoritative Boss Sync',
  creditsTouchHint: 'Hold Sprint to sheathe your blade and dash across cathedrals. Hold Slide to prone-crawl beneath low arches.',
  settingsTouchControls: 'Touch Controls',
  touchAuto: 'Auto',
  touchAlways: 'Always On',
  touchHidden: 'Hidden',
  moreBtn: 'More',
  moreTitle: 'More',
  enterDoorPrompt: 'Enter',
  doorLockedNote: 'Sealed',
  controlsGroupLabel: 'Utility & Lore',
  customizeGroupLabel: 'Customization',
  hudOpacityLabel: 'HUD Opacity',
  hudCompactLabel: 'Compact HUD',
  skipIntroBtn: 'Skip',
  loreDismissHint: 'Tap to dismiss',
  codexGatesTab: 'Gates & Biomes',
  defeatBossFirst: 'Defeat the boss first',
  bossGateLabel: 'Boss Gate',
  zoneGateLabel: 'Zone Gate',
  gatePreviewSubtitle: 'Carved biome frames, riveted doors, and emissive sigils across the cathedral realms.',
};

const AR_MENU: MenuStrings = {
  btnSprint: 'ركض',
  customizeSkins: 'تخصيص السكن',
  customizeSwords: 'تخصيص السيوف',
  relicsAndSkills: 'الآثار والمهارات',
  customizeHud: 'تخصيص الأزرار',
  editLayout: 'تعديل التخطيط',
  codexBestiary: 'سجل الزعماء',
  creditsTitle: 'صنّاع اللعبة',
  onlineLabel: 'الأونلاين',
  hudEditorTitle: 'محرر الأزرار وواجهة التحكم',
  hudEditorHint: 'اسحب الأزرار أو غيّر حجمها وأظهرها أو أخفها بحرية مع ترك الشريط العلوي فارغاً.',
  hudSnapGrid: 'محاذاة الشبكة',
  hudResetDefaults: 'إعادة الافتراضي',
  hudSaveLayout: 'حفظ التخطيط',
  hudScaleLabel: 'حجم الزر',
  hudVisibleLabel: 'إظهار الزر',
  hudSafeZoneNote: 'منطقة أمان الشريط العلوي وشارة الغرفة',
  hudSelectControl: 'اضغط على زر لتخصيصه',
  ctrlJoystick: 'عصا الحركة',
  ctrlSprint: 'ركض سريع',
  ctrlSlide: 'انزلاق / زحف',
  ctrlRoll: 'اندفاع',
  ctrlJump: 'قفز',
  ctrlAttack: 'هجوم',
  ctrlHeavy: 'ضربة ثقيلة',
  ctrlParry: 'صدّ',
  ctrlHeal: 'قارورة الشفاء',
  ctrlSpells: 'التعاويذ والضربة',
  codexBossesTab: 'سجل الزعماء',
  codexLoreTab: 'المخطوطات',
  codexLockedBoss: 'واجه هذا الحارس في العالم لكشف سجله.',
  codexSlainBadge: 'مُهزَم',
  creditsSubtitle: 'أسفار الرماد في كاتدرائية الجمر',
  creditsCreator: 'تصميم وإخراج: شهاب (Shehab)',
  creditsCast: 'الأبطال القابلون للعب: فارس الرماد، أنور أبو راس، آدم تيشاش، محمد المعدل',
  creditsEngine: 'محرك أكشن سولز ثنائي الأبعاد مع طور غرف التعاون والمزامنة الفورية للزعماء',
  creditsTouchHint: 'اضغط مطولاً على الركض لغمد السيف والانطلاق بسرعة، واضغط مطولاً على الانزلاق للزحف المنبطح.',
  settingsTouchControls: 'أزرار اللمس',
  touchAuto: 'تلقائي',
  touchAlways: 'مفعّل دائماً',
  touchHidden: 'مخفي',
  moreBtn: 'المزيد',
  moreTitle: 'المزيد',
  enterDoorPrompt: 'دخول',
  doorLockedNote: 'مختوم',
  controlsGroupLabel: 'الأدوات والسجل',
  customizeGroupLabel: 'التخصيص',
  hudOpacityLabel: 'شفافية الأزرار',
  hudCompactLabel: 'وضع مدمج للأزرار',
  skipIntroBtn: 'تخطي',
  loreDismissHint: 'اضغط للإغلاق',
  codexGatesTab: 'الأبواب والمناطق',
  defeatBossFirst: 'اهزم الزعيم أولاً',
  bossGateLabel: 'بوابة زعيم',
  zoneGateLabel: 'بوابة منطقة',
  gatePreviewSubtitle: 'إطارات حجرية منحوتة وأبواب مسمّرة ورموز متوهجة مخصصة لكل منطقة في الكاتدرائية.',
};

const MENU_BY_LANG: Partial<Record<LanguageCode, Partial<MenuStrings>>> = {
  ar: AR_MENU,
  fr: {
    btnSprint: 'SPRINT',
    customizeSkins: 'Apparences',
    customizeSwords: 'Épées',
    relicsAndSkills: 'Reliques & Talents',
    customizeHud: 'Contrôles & ATH',
    editLayout: 'Modifier',
    codexBestiary: 'Codex',
    creditsTitle: 'Crédits',
    onlineLabel: 'En ligne',
    moreBtn: 'Plus',
    moreTitle: 'Plus',
    enterDoorPrompt: 'Entrer',
    hudOpacityLabel: 'Opacité ATH',
    hudCompactLabel: 'ATH compact',
    skipIntroBtn: 'Passer',
    loreDismissHint: 'Appuyer pour fermer',
    codexGatesTab: 'Portes & Biomes',
    defeatBossFirst: 'Vainquez le boss d’abord',
    bossGateLabel: 'Porte de Boss',
    zoneGateLabel: 'Porte de Zone',
  },
  es: {
    btnSprint: 'ESPRINTAR',
    customizeSkins: 'Aspectos',
    customizeSwords: 'Espadas',
    relicsAndSkills: 'Reliquias y Habilidades',
    customizeHud: 'Controles y HUD',
    editLayout: 'Editar',
    codexBestiary: 'Códice',
    creditsTitle: 'Créditos',
    onlineLabel: 'En línea',
    moreBtn: 'Más',
    moreTitle: 'Más',
    enterDoorPrompt: 'Entrar',
    hudOpacityLabel: 'Opacidad HUD',
    hudCompactLabel: 'HUD compacto',
    skipIntroBtn: 'Saltar',
    loreDismissHint: 'Toca para cerrar',
    codexGatesTab: 'Puertas y Biomas',
    defeatBossFirst: 'Derrota al jefe primero',
    bossGateLabel: 'Puerta de Jefe',
    zoneGateLabel: 'Puerta de Zona',
  },
};

export function getMenuStrings(lang: LanguageCode): MenuStrings {
  const over = MENU_BY_LANG[lang];
  return over ? { ...EN_MENU, ...over } : EN_MENU;
}

export function getTouchControlLabel(lang: LanguageCode, id: TouchControlId): string {
  const m = getMenuStrings(lang);
  switch (id) {
    case 'joystick':
      return m.ctrlJoystick;
    case 'sprint':
      return m.ctrlSprint;
    case 'slide':
      return m.ctrlSlide;
    case 'roll':
      return m.ctrlRoll;
    case 'jump':
      return m.ctrlJump;
    case 'attack':
      return m.ctrlAttack;
    case 'heavy':
      return m.ctrlHeavy;
    case 'parry':
      return m.ctrlParry;
    case 'heal':
      return m.ctrlHeal;
    case 'spells':
      return m.ctrlSpells;
  }
}
