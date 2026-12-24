import { LanguageCode } from '../game/types';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', dir: 'ltr' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', dir: 'ltr' },
  { code: 'zh', nativeName: '简体中文', englishName: 'Chinese', dir: 'ltr' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', dir: 'ltr' },
];

export interface UiStrings {
  gameTitle: string;
  tagline: string;
  playNow: string;
  shrine: string;
  titleBack: string;
  ashenShrine: string;
  chooseTrial: string;
  allTiers: string;
  tierLabel: string;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
  tier5: string;
  tier6: string;
  bossesSlain: string;
  vanquishedCount: string;
  deathsCount: string;
  slain: string;
  unclaimed: string;
  ash: string;
  lockPrevBoss: string;
  temperVessel: string;
  statVigor: string;
  statVigorDesc: string;
  statEndurance: string;
  statEnduranceDesc: string;
  statStrength: string;
  statStrengthDesc: string;
  statFlask: string;
  statFlaskDesc: string;
  rankLabel: string;
  max: string;
  equipRelic: string;
  oneActive: string;
  active: string;
  relicNone: string;
  relicNoneDesc: string;
  relicWarden: string;
  relicWardenDesc: string;
  relicChoir: string;
  relicChoirDesc: string;
  relicPyre: string;
  relicPyreDesc: string;
  challengeBoss: string;
  phase1: string;
  phase2: string;
  paused: string;
  resume: string;
  restartFight: string;
  returnShrine: string;
  language: string;
  chooseLanguage: string;
  close: string;
  vanquished: string;
  youDied: string;
  time: string;
  parries: string;
  dodges: string;
  ashClaimed: string;
  newBest: string;
  relicUnlocked: string;
  faceBoss: string;
  fightAgain: string;
  tryAgain: string;
  upgradeAtShrine: string;
  desktopHint: string;
  mobileHint: string;
  noteParried: string;
  notePerfectDodge: string;
  noteStaggered: string;
  noteRiposte: string;
  notePogo: string;
  btnAtk: string;
  btnCrit: string;
  btnHvy: string;
  btnRoll: string;
  btnJump: string;
  btnParry: string;
  hpShort: string;
  stmShort: string;
  flaskShort: string;
  toggleTouch: string;
  toggleMute: string;
  pauseGame: string;
  settings: string;
  graphicsQuality: string;
  graphicsLow: string;
  graphicsMedium: string;
  graphicsHigh: string;
  tierDesc1: string;
  tierDesc2: string;
  tierDesc3: string;
  tierDesc4: string;
  tierDesc5: string;
  tierDesc6: string;
}
