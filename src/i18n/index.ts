import { getBossById } from '../game/bosses';
import { BossId, BossTierId, LanguageCode, RelicId } from '../game/types';
import { BOSS_TEXT_BY_LANG } from './bossTranslations';
import { LanguageMeta, SUPPORTED_LANGUAGES, UiStrings } from './types';
import { UI_TRANSLATIONS } from './uiTranslations';
import {
  getDifficultyText,
  getKeyLabel,
  getPerkText,
  getResourceLabel,
  getWorldStrings,
  WorldStrings,
} from './worldTranslations';
import {
  getOrientationLabel,
  getViewportStrings,
  ViewportStrings,
} from './viewportTranslations';
import {
  getBuffLabel,
  getCharacterSkinName,
  getProgressionStrings,
  getQuestTitle,
  getSwordSkinName,
  ProgressionStrings,
} from './progressionTranslations';
import {
  ExpansionStrings,
  getAbilityText,
  getBranchLabel,
  getCharmText,
  getExpansionStrings,
  getNpcText,
  getSkillNodeText,
  getSpellText,
} from './expansionTranslations';

import {
  getMenuStrings,
  getTouchControlLabel,
  MenuStrings,
} from './menuTranslations';
import {
  getExtraStatusNote,
  getLeverLabelLocalized,
  getLoreLocalized,
  getRoomNameByEnglish,
  getRoomNameLocalized,
  getShrineNameLocalized,
} from './worldLocaleData';

export {
  getAbilityText,
  getBranchLabel,
  getBuffLabel,
  getCharacterSkinName,
  getCharmText,
  getDifficultyText,
  getExpansionStrings,
  getExtraStatusNote,
  getKeyLabel,
  getLeverLabelLocalized,
  getLoreLocalized,
  getMenuStrings,
  getNpcText,
  getOrientationLabel,
  getPerkText,
  getProgressionStrings,
  getQuestTitle,
  getResourceLabel,
  getRoomNameByEnglish,
  getRoomNameLocalized,
  getShrineNameLocalized,
  getSkillNodeText,
  getSpellText,
  getSwordSkinName,
  getTouchControlLabel,
  getViewportStrings,
  getWorldStrings,
  SUPPORTED_LANGUAGES,
};
export type {
  ExpansionStrings,
  LanguageMeta,
  MenuStrings,
  ProgressionStrings,
  UiStrings,
  ViewportStrings,
  WorldStrings,
};

export function detectBrowserLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = navigator.languages && navigator.languages.length > 0 ? navigator.languages : [navigator.language];
  const validCodes = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));
  for (const raw of candidates) {
    if (!raw) continue;
    const base = raw.toLowerCase().split('-')[0] as LanguageCode;
    if (validCodes.has(base)) return base;
  }
  return 'en';
}

export function getLanguageMeta(lang: LanguageCode): LanguageMeta {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0];
}

export function getUiStrings(lang: LanguageCode): UiStrings {
  return UI_TRANSLATIONS[lang] ?? UI_TRANSLATIONS.en;
}

export function formatStr(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

export function getTierName(lang: LanguageCode, tier: BossTierId): string {
  const s = getUiStrings(lang);
  switch (tier) {
    case 1:
      return s.tier1;
    case 2:
      return s.tier2;
    case 3:
      return s.tier3;
    case 4:
      return s.tier4;
    case 5:
      return s.tier5;
    case 6:
      return s.tier6;
  }
}

export function getTierDesc(lang: LanguageCode, tier: BossTierId): string {
  const s = getUiStrings(lang);
  switch (tier) {
    case 1:
      return s.tierDesc1;
    case 2:
      return s.tierDesc2;
    case 3:
      return s.tierDesc3;
    case 4:
      return s.tierDesc4;
    case 5:
      return s.tierDesc5;
    case 6:
      return s.tierDesc6;
  }
}

export function getRelicText(lang: LanguageCode, relic: RelicId): { name: string; effect: string } {
  const s = getUiStrings(lang);
  switch (relic) {
    case 'wardens_iron':
      return { name: s.relicWarden, effect: s.relicWardenDesc };
    case 'choirs_step':
      return { name: s.relicChoir, effect: s.relicChoirDesc };
    case 'pyres_heart':
      return { name: s.relicPyre, effect: s.relicPyreDesc };
    default:
      return { name: s.relicNone, effect: s.relicNoneDesc };
  }
}

export function getBossLocalized(
  lang: LanguageCode,
  bossId: BossId
): { name: string; title: string; phaseTwoCaption: string; epithet: string } {
  const base = getBossById(bossId);
  const entry = BOSS_TEXT_BY_LANG[lang]?.[bossId];
  if (entry) {
    return {
      name: entry[0],
      title: entry[1],
      phaseTwoCaption: entry[2],
      epithet: lang === 'en' ? base.epithet : getTierDesc(lang, base.tier),
    };
  }
  return {
    name: base.name,
    title: base.title,
    phaseTwoCaption: base.phaseTwoCaption,
    epithet: base.epithet,
  };
}
