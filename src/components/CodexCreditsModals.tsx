import React, { useState } from 'react';
import { Award, BookOpen, Compass, Crown, DoorOpen, Globe, Palette, Volume2, VolumeX, X } from 'lucide-react';
import { BOSSES } from '../game/bosses';
import { getUiThemeById } from '../game/themes';
import { WORLD_ROOMS } from '../game/world';
import { ArenaThemeId, GraphicsQualityId, LanguageCode, SaveData } from '../game/types';
import { APP_VERSION } from '../game/uiConstants';
import { getMenuStrings } from '../i18n/menuTranslations';
import {
  getBossLocalized,
  getLanguageMeta,
  getLoreLocalized,
  getTierName,
  getUiStrings,
  getViewportStrings,
} from '../i18n';

interface BiomeGateSpec {
  id: ArenaThemeId;
  en: string;
  ar: string;
  stone: string;
  stoneLight: string;
  doorA: string;
  doorB: string;
  trim: string;
  sigil: string;
  glow: string;
  materialEn: string;
  materialAr: string;
  isBossStyle?: boolean;
}

const BIOME_GATES: BiomeGateSpec[] = [
  {
    id: 'stone',
    en: 'Ashen Courtyard',
    ar: 'فناء الرماد',
    stone: '#2e2721',
    stoneLight: '#594b3d',
    doorA: '#3d2c1e',
    doorB: '#21170f',
    trim: '#d99b4c',
    sigil: '#f5b971',
    glow: 'rgba(245, 168, 76, 0.36)',
    materialEn: 'Ember & Bronze Iron',
    materialAr: 'جمر وبرونز مسمّر',
  },
  {
    id: 'crypt',
    en: 'Weeping Crypts',
    ar: 'السراديب الباكية',
    stone: '#2b2214',
    stoneLight: '#66502c',
    doorA: '#4a3114',
    doorB: '#241709',
    trim: '#e0a53e',
    sigil: '#ffd97a',
    glow: 'rgba(235, 178, 72, 0.36)',
    materialEn: 'Honeycomb Gilded Brass',
    materialAr: 'نحاس مذهب وعنبر',
  },
  {
    id: 'frost',
    en: 'Frostveil Sanctum',
    ar: 'مقدّس الصقيع',
    stone: '#1b2633',
    stoneLight: '#49637a',
    doorA: '#22384c',
    doorB: '#121f2b',
    trim: '#9cd6f5',
    sigil: '#d6f2ff',
    glow: 'rgba(130, 212, 255, 0.38)',
    materialEn: 'Icy Steel & Cyan Runes',
    materialAr: 'فولاذ جليدي ورون سماوي',
  },
  {
    id: 'foundry',
    en: 'Gilded Foundry',
    ar: 'حارس النحاس والمصهر',
    stone: '#2a1e18',
    stoneLight: '#5f4332',
    doorA: '#4d2b1b',
    doorB: '#24130b',
    trim: '#5fa392',
    sigil: '#e89552',
    glow: 'rgba(232, 134, 62, 0.36)',
    materialEn: 'Tarnished Copper & Verdigris',
    materialAr: 'نحاس مؤكسد وزنجار',
  },
  {
    id: 'abyss',
    en: 'Abyssal Reliquary',
    ar: 'الذخيرة السحيقة',
    stone: '#1d1421',
    stoneLight: '#4e2f4f',
    doorA: '#2a172b',
    doorB: '#140a15',
    trim: '#c95c8c',
    sigil: '#f08ab5',
    glow: 'rgba(204, 84, 133, 0.38)',
    materialEn: 'Obsidian & Crimson Seals',
    materialAr: 'أوبسيديان وأختام قرمزية',
    isBossStyle: true,
  },
  {
    id: 'crown',
    en: 'Crown of Ash',
    ar: 'تاج الرماد',
    stone: '#2c251c',
    stoneLight: '#6b5a42',
    doorA: '#463722',
    doorB: '#1f180e',
    trim: '#edd078',
    sigil: '#fff0ba',
    glow: 'rgba(247, 220, 141, 0.4)',
    materialEn: 'Sovereign Gold & Alabaster',
    materialAr: 'ذهب ملكي ومرمر',
    isBossStyle: true,
  },
];

function BiomeDoorSvg({ gate }: { gate: BiomeGateSpec }) {
  return (
    <svg viewBox="0 0 120 132" className="w-24 h-28 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id={`g-${gate.id}`} cx="50%" cy="54%" r="52%">
          <stop offset="0%" stopColor={gate.glow} />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <linearGradient id={`d-${gate.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={gate.doorB} />
          <stop offset="50%" stopColor={gate.doorA} />
          <stop offset="100%" stopColor={gate.doorB} />
        </linearGradient>
      </defs>
      {/* Back halo */}
      <rect x="6" y="4" width="108" height="122" fill={`url(#g-${gate.id})`} />
      {/* Threshold contact shadow */}
      <ellipse cx="60" cy="122" rx="48" ry="6" fill="rgba(0,0,0,0.68)" />
      {/* Stepped stone lintel & carved pilasters */}
      <rect x="14" y="114" width="92" height="8" rx="1" fill={gate.stoneLight} stroke="#0a0806" strokeWidth="1.5" />
      <rect x="16" y="34" width="12" height="80" fill={gate.stone} stroke="#0a0806" strokeWidth="1.4" />
      <rect x="92" y="34" width="12" height="80" fill={gate.stone} stroke="#0a0806" strokeWidth="1.4" />
      <rect x="12" y="30" width="18" height="6" fill={gate.stoneLight} stroke="#0a0806" strokeWidth="1.2" />
      <rect x="90" y="30" width="18" height="6" fill={gate.stoneLight} stroke="#0a0806" strokeWidth="1.2" />
      {/* Pointed Gothic stone arch */}
      <path
        d="M24 114 L24 44 Q24 16 60 8 Q96 16 96 44 L96 114 Z"
        fill="#0b0907"
        stroke={gate.stoneLight}
        strokeWidth="4.5"
      />
      {/* Riveted double doors */}
      <path
        d="M29 114 L29 45 Q29 21 60 14 Q91 21 91 45 L91 114 Z"
        fill={`url(#d-${gate.id})`}
        stroke={gate.trim}
        strokeWidth="1.8"
      />
      {/* Center seam + horizontal riveted iron bands */}
      <line x1="60" y1="15" x2="60" y2="114" stroke={gate.sigil} strokeWidth="1.2" strokeOpacity="0.65" />
      <line x1="30" y1="54" x2="90" y2="54" stroke={gate.trim} strokeWidth="2" strokeOpacity="0.7" />
      <line x1="30" y1="88" x2="90" y2="88" stroke={gate.trim} strokeWidth="2" strokeOpacity="0.7" />
      {[36, 46, 74, 84].map((rx) => (
        <React.Fragment key={rx}>
          <circle cx={rx} cy={54} r="1.4" fill={gate.sigil} />
          <circle cx={rx} cy={88} r="1.4" fill={gate.sigil} />
        </React.Fragment>
      ))}
      {/* Boss gate ceremonial crossed chains */}
      {gate.isBossStyle && (
        <g stroke="#e0584a" strokeWidth="1.8" strokeDasharray="4 2" strokeOpacity="0.82">
          <line x1="30" y1="44" x2="90" y2="96" />
          <line x1="90" y1="44" x2="30" y2="96" />
        </g>
      )}
      {/* Distinct Emissive Inner Biome Sigil */}
      <g transform="translate(60 66)" stroke={gate.sigil} fill="none" strokeWidth="1.8">
        {gate.id === 'stone' && (
          <>
            <circle r="11" strokeOpacity="0.9" />
            <path d="M0 -14 L3 -3 L0 10 L-3 -3 Z" fill={gate.sigil} stroke="none" />
          </>
        )}
        {gate.id === 'crypt' && (
          <>
            <polygon points="0,-12 10,-6 10,6 0,12 -10,6 -10,-6" />
            <circle r="3.5" fill={gate.sigil} stroke="none" />
          </>
        )}
        {gate.id === 'frost' && (
          <>
            <line x1="0" y1="-13" x2="0" y2="13" />
            <line x1="-11" y1="-6" x2="11" y2="6" />
            <line x1="-11" y1="6" x2="11" y2="-6" />
            <circle r="3.5" fill={gate.sigil} stroke="none" />
          </>
        )}
        {gate.id === 'foundry' && (
          <>
            <circle r="9" strokeDasharray="3 2" />
            <rect x="-5" y="-3" width="10" height="6" fill={gate.sigil} stroke="none" />
          </>
        )}
        {gate.id === 'abyss' && (
          <>
            <circle r="11" />
            <circle cx="4" cy="0" r="8" fill="#160b18" stroke="none" />
          </>
        )}
        {gate.id === 'crown' && (
          <>
            <path d="M-11 6 L-9 -7 L-3 -1 L0 -12 L3 -1 L9 -7 L11 6 Z" fill={gate.sigil} fillOpacity="0.25" />
            <line x1="-10" y1="10" x2="10" y2="10" />
          </>
        )}
      </g>
      {/* Arch keystone */}
      <polygon points="56,6 64,6 62,15 58,15" fill={gate.trim} stroke="#0a0806" strokeWidth="1" />
    </svg>
  );
}

interface CodexModalProps {
  isOpen: boolean;
  save: SaveData;
  lang: LanguageCode;
  onClose: () => void;
}

export function CodexModal({ isOpen, save, lang, onClose }: CodexModalProps) {
  const [tab, setTab] = useState<'bosses' | 'lore' | 'gates'>('bosses');
  const m = getMenuStrings(lang);
  if (!isOpen) return null;

  const defeatedBosses = save.defeatedBosses || [];
  const unlockedLore = save.readLore || [];

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 select-none">
      <div className="flex flex-col h-[90dvh] max-h-[92dvh] w-[94vw] max-w-4xl rounded-lg border border-[var(--theme-border-strong)] bg-[#120f0c] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#3a3229] bg-[#1a1512] px-4 py-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-4 w-4 text-[#f5c784] shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-[#fef3c7] truncate">{m.codexBestiary}</h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setTab('bosses')}
              className={`px-3 py-1.5 text-[11px] font-semibold border transition-colors ${
                tab === 'bosses'
                  ? 'border-[#d99b4c] bg-[#2a1f14] text-[#f5d29c]'
                  : 'border-[#383028] bg-[#100d0a] text-[#a89d8e]'
              }`}
            >
              {m.codexBossesTab}
            </button>
            <button
              type="button"
              onClick={() => setTab('gates')}
              className={`px-3 py-1.5 text-[11px] font-semibold border flex items-center gap-1 transition-colors ${
                tab === 'gates'
                  ? 'border-[#d99b4c] bg-[#2a1f14] text-[#f5d29c]'
                  : 'border-[#383028] bg-[#100d0a] text-[#a89d8e]'
              }`}
            >
              <DoorOpen className="h-3.5 w-3.5" />
              {m.codexGatesTab}
            </button>
            <button
              type="button"
              onClick={() => setTab('lore')}
              className={`px-3 py-1.5 text-[11px] font-semibold border transition-colors ${
                tab === 'lore'
                  ? 'border-[#d99b4c] bg-[#2a1f14] text-[#f5d29c]'
                  : 'border-[#383028] bg-[#100d0a] text-[#a89d8e]'
              }`}
            >
              {m.codexLoreTab}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="p-1.5 text-[#a89d8e] hover:text-white transition-colors ms-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#0a0807]">
          {tab === 'bosses' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {BOSSES.map((boss) => {
                const isSlain = defeatedBosses.includes(boss.id);
                const loc = getBossLocalized(lang, boss.id);
                return (
                  <div
                    key={boss.id}
                    className={`p-3.5 rounded border flex flex-col gap-1.5 transition-all ${
                      isSlain
                        ? 'border-[#d99b4c]/40 bg-[#19130e]/90 text-[#f5ece0]'
                        : 'border-[#2e261f] bg-[#100d0a]/60 text-[#73695c]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Crown className={`h-4 w-4 shrink-0 ${isSlain ? 'text-[#f5c784]' : 'text-[#6e6356]'}`} />
                        <span className="font-bold text-sm tracking-wide truncate">
                          {isSlain ? loc.name : lang === 'ar' ? '؟؟؟ (حارس مختوم)' : '??? (Sealed Guardian)'}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono-num px-2 py-0.5 rounded border border-[#3a3229] bg-[#090706] text-[#d99b4c] shrink-0">
                        {lang === 'ar' ? `الطور ${boss.tier}` : `Tier ${boss.tier}`}
                      </span>
                    </div>
                    <p className="text-xs italic text-[#b8ae9f] line-clamp-2">
                      {isSlain ? loc.title : m.codexLockedBoss}
                    </p>
                    <div className="flex items-center justify-between text-[11px] border-t border-[#3a3229]/60 pt-1.5 mt-0.5">
                      <span className="text-[#9e9282] truncate">
                        {getTierName(lang, boss.tier)}
                      </span>
                      {isSlain ? (
                        <span className="text-[#34d399] font-semibold flex items-center gap-1 shrink-0">
                          <Award className="h-3.5 w-3.5" /> {m.codexSlainBadge}
                        </span>
                      ) : (
                        <span className="text-[#73695c] shrink-0">
                          {lang === 'ar' ? 'لم يُهزم بعد' : 'Undefeated'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : tab === 'gates' ? (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-[#b8ae9f]">{m.gatePreviewSubtitle}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {BIOME_GATES.map((gate) => (
                  <div
                    key={gate.id}
                    className="p-3 rounded border border-[#3a3229] bg-[#14100d] flex items-center gap-3"
                  >
                    <BiomeDoorSvg gate={gate} />
                    <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                      <h3 className="font-display text-sm font-bold text-[#fef3c7] truncate">
                        {lang === 'ar' ? gate.ar : gate.en}
                      </h3>
                      <p className="text-[11px] text-[#c5b9a6] leading-snug">
                        {lang === 'ar' ? gate.materialAr : gate.materialEn}
                      </p>
                      <span className="text-[10px] font-semibold text-[#f5c784]">
                        {gate.isBossStyle ? m.bossGateLabel : m.zoneGateLabel}
                      </span>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        {[gate.stone, gate.doorA, gate.trim, gate.sigil].map((hex) => (
                          <span
                            key={hex}
                            title={hex}
                            className="h-3.5 w-3.5 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {WORLD_ROOMS.flatMap((room) => room.loreNotes).map((note, idx) => {
                const read = unlockedLore.includes(note.id);
                const loc = getLoreLocalized(lang, note.id, note.title, note.text);
                return (
                  <div
                    key={note.id}
                    className={`p-3.5 rounded border flex flex-col gap-1.5 ${
                      read
                        ? 'border-[#d99b4c]/40 bg-[#18130e] text-[#f5ece0]'
                        : 'border-[#28211b] bg-[#0e0c0a] text-[#6e6356]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#f5c784]">
                        {read ? loc.title : lang === 'ar' ? 'نقش غير مكتشف' : 'Unrecovered Stele'}
                      </span>
                      <span className="text-[10px] font-mono-num text-[#9a8c7b]">
                        {lang === 'ar' ? `لوح #${idx + 1}` : `Stele #${idx + 1}`}
                      </span>
                    </div>
                    <p className="text-xs italic leading-relaxed text-[#c5b9a6]">
                      {read
                        ? loc.text
                        : lang === 'ar'
                          ? 'استكشف أرجاء الكاتدرائية لفك رموز هذا النقش الحجري القديم.'
                          : 'Explore cathedrals to decipher this ancient stone inscription.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface TitleSettingsModalProps {
  isOpen: boolean;
  lang: LanguageCode;
  graphicsQuality: GraphicsQualityId;
  muted: boolean;
  isFullscreen: boolean;
  storyTrackerEnabled?: boolean;
  uiTheme?: string;
  onSetGraphicsQuality: (q: GraphicsQualityId) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onToggleStoryTracker?: () => void;
  onOpenThemes?: () => void;
  onOpenLanguage: () => void;
  onOpenHudEditor: () => void;
  onClose: () => void;
}

export function TitleSettingsModal({
  isOpen,
  lang,
  graphicsQuality,
  muted,
  isFullscreen,
  storyTrackerEnabled = true,
  uiTheme,
  onSetGraphicsQuality,
  onToggleMute,
  onToggleFullscreen,
  onToggleStoryTracker,
  onOpenThemes,
  onOpenLanguage,
  onOpenHudEditor,
  onClose,
}: TitleSettingsModalProps) {
  const m = getMenuStrings(lang);
  const u = getUiStrings(lang);
  const v = getViewportStrings(lang);
  const langMeta = getLanguageMeta(lang);
  const activeTheme = getUiThemeById(uiTheme);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4 select-none">
      <div className="flex flex-col w-[92vw] max-w-md rounded-lg border border-[var(--theme-border-strong)] bg-[#120f0c] shadow-2xl overflow-hidden max-h-[92dvh]">
        <div className="flex items-center justify-between border-b border-[#3a3229] bg-[#1a1512] px-5 py-3.5 shrink-0">
          <h2 className="text-base font-bold text-[#fef3c7]">{u.settings}</h2>
          <button type="button" onClick={onClose} className="p-1 text-[#a89d8e] hover:text-white transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-3 bg-[#0d0a08] overflow-y-auto touch-auto">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#d4c5b2]">{u.graphicsQuality}</span>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQualityId[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSetGraphicsQuality(q)}
                  className={`py-2 text-xs border capitalize transition-colors ${
                    graphicsQuality === q
                      ? 'border-[var(--theme-border-strong)] bg-[#2a1f14] text-[#f5d29c]'
                      : 'border-[#332b24] bg-[#100d0a] text-[#9a8c7b]'
                  }`}
                >
                  {q === 'low' ? u.graphicsLow : q === 'high' ? u.graphicsHigh : u.graphicsMedium}
                </button>
              ))}
            </div>
          </div>

          {onToggleStoryTracker && (
            <button
              type="button"
              onClick={onToggleStoryTracker}
              className="w-full py-2.5 px-4 border border-[#3a3229] bg-[#1a1411] text-[#f5d29c] hover:border-[var(--theme-border-strong)] text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[var(--theme-accent-bright)]" />
                {lang === 'ar' ? 'تتبع مسار القصة' : 'Story Path Tracker'}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold border ${
                  storyTrackerEnabled
                    ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                    : 'border-[#4a4035] bg-[#120e0a] text-[#9a8c7b]'
                }`}
              >
                {storyTrackerEnabled
                  ? lang === 'ar'
                    ? 'مفعّل'
                    : 'ON'
                  : lang === 'ar'
                    ? 'معطّل'
                    : 'OFF'}
              </span>
            </button>
          )}

          {onOpenThemes && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenThemes();
              }}
              className="w-full py-2.5 px-4 border border-[#3a3229] bg-[#1a1411] text-[#f5d29c] hover:border-[var(--theme-border-strong)] text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--theme-accent-bright)]" />
                {lang === 'ar' ? `الثيم: ${activeTheme.nameAr}` : `Theme: ${activeTheme.nameEn}`}
              </span>
              <span className="flex items-center gap-1">
                {activeTheme.swatch.map((hex, i) => (
                  <span
                    key={i}
                    className="h-3 w-3 rounded-full border border-white/25"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHudEditor();
            }}
            className="w-full py-2.5 px-4 border border-[#3a3229] bg-[#1a1411] text-[#f5d29c] hover:border-[var(--theme-border-strong)] text-xs font-semibold flex items-center justify-between transition-colors"
          >
            <span>{m.customizeHud}</span>
            <span className="text-[#a89d8e]">{m.editLayout}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLanguage}
            className="w-full py-2.5 px-4 border border-[#3a3229] bg-[#1a1411] text-[#f5d29c] hover:border-[var(--theme-border-strong)] text-xs font-semibold flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[var(--theme-accent)]" />
              {langMeta.nativeName}
            </span>
            <span className="text-[#a89d8e]">{lang === 'ar' ? 'تغيير' : 'Change'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className={`py-2.5 px-3 border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                muted ? 'border-[#f87171]/50 bg-[#241212] text-[#fca5a5]' : 'border-[#3a3229] bg-[#181310] text-[#f5d29c]'
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {muted ? (lang === 'ar' ? 'صامت' : 'Muted') : (lang === 'ar' ? 'صوت' : 'Sound')}
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="py-2.5 px-3 border border-[#3a3229] bg-[#181310] text-[#f5d29c] text-xs font-semibold flex items-center justify-center gap-2 hover:border-[var(--theme-border-strong)] transition-colors"
            >
              {isFullscreen ? v.exitFullscreen : v.fullscreen}
            </button>
          </div>
          <div className="pt-1 text-center text-[11px] font-mono-num text-[#8c8070]">
            Shehab Souls · v{APP_VERSION}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CreditsModalProps {
  isOpen: boolean;
  lang: LanguageCode;
  onClose: () => void;
}

export function CreditsModal({ isOpen, lang, onClose }: CreditsModalProps) {
  const m = getMenuStrings(lang);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4 select-none">
      <div className="flex flex-col w-[90vw] max-w-lg rounded-lg border border-[var(--theme-border-strong)] bg-[#120f0c] shadow-2xl overflow-hidden max-h-[92dvh]">
        <div className="flex items-center justify-between border-b border-[#3a3229] bg-[#1a1512] px-5 py-3.5 shrink-0">
          <h2 className="text-base font-bold text-[#fef3c7]">{m.creditsTitle}</h2>
          <button type="button" onClick={onClose} className="p-1 text-[#a89d8e] hover:text-white transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3.5 text-center bg-[#0d0a08] overflow-y-auto touch-auto">
          <h3 className="text-base font-bold text-[#f5c784]">{m.creditsSubtitle}</h3>
          <p className="text-sm font-semibold text-[#e0d6c8]">{m.creditsCreator}</p>
          <p className="text-xs text-[#b8af9f]">{m.creditsCast}</p>
          <p className="text-xs text-[#8c8070] border-t border-[#3a3229] pt-3">{m.creditsEngine}</p>
          <p className="text-xs italic text-[#d4c5b2] bg-[#1a1411] p-3 border border-[#3a3229]">{m.creditsTouchHint}</p>
          <p className="text-[11px] font-mono-num tracking-wider text-[#9a8c7b]">
            v{APP_VERSION}
          </p>
        </div>
      </div>
    </div>
  );
}
