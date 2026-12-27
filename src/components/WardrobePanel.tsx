import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  CHARACTER_SKINS,
  getQuestProgressValue,
  getXpForLevel,
  isBoxingSkin,
  isCharacterSkinUnlockable,
  isKickGasSkin,
  isNoSwordSkin,
  isQuestReadyToClaim,
  MAX_LEVEL,
  SWORD_QUESTS,
  SWORD_SKINS,
  WORLD_CHESTS,
} from '../game/progression';
import {
  getCharacterSkinsRankedWorstToBest,
  getSkinTraits,
  normalizeStarterStage,
  RARITY_META,
  STARTER_EVOLUTION_STAGES,
  TIER_ORDER,
  TIER_RANK_META,
} from '../game/skinTraits';
import {
  getSwordsRankedWorstToBest,
  getSwordTraits,
  normalizeStarterSwordStage,
  STARTER_SWORD_EVOLUTION_STAGES,
} from '../game/swordTraits';
import {
  DEFAULT_TITLE_ID,
  getTitleDesc,
  getTitleName,
  PLAYER_TITLES,
} from '../game/titlesRewards';
import {
  CharacterSkinDef,
  CharacterSkinId,
  LanguageCode,
  QuestId,
  ResourceKey,
  SaveData,
  SwordQuestDef,
  SwordSkinId,
} from '../game/types';
import {
  formatStr,
  getCharacterSkinName,
  getProgressionStrings,
  getQuestTitle,
  getResourceLabel,
  getSwordSkinName,
  getUiStrings,
} from '../i18n';
import { CharacterSkinPreview, SwordSkinPreview } from './SkinPreview';

export type WardrobeMode = 'skins' | 'swords' | 'quests' | 'titles';

interface WardrobePanelProps {
  save: SaveData;
  lang: LanguageCode;
  initialMode?: WardrobeMode;
  onUnlockSkin: (skinId: CharacterSkinId) => void;
  onEquipSkin: (skinId: CharacterSkinId) => void;
  onEquipSwordSkin: (swordId: SwordSkinId) => void;
  onEquipTitle?: (titleId: string) => void;
  onEvolveStarter?: () => void;
  onEvolveStarterSword?: () => void;
  onClaimQuest: (questId: QuestId) => void;
}

export function WardrobePanel({
  save,
  lang,
  initialMode = 'skins',
  onUnlockSkin,
  onEquipSkin,
  onEquipSwordSkin,
  onEquipTitle,
  onEvolveStarter,
  onEvolveStarterSword,
  onClaimQuest,
}: WardrobePanelProps) {
  const t = getUiStrings(lang);
  const p = getProgressionStrings(lang);
  const isAr = lang === 'ar';
  const [mode, setMode] = useState<WardrobeMode>(initialMode);
  const [noSwordPulse, setNoSwordPulse] = useState(false);
  const [confirmSkinId, setConfirmSkinId] = useState<CharacterSkinId | null>(null);
  const [sortWorstToBest, setSortWorstToBest] = useState(true);
  const [sortSwordsWorstToBest, setSortSwordsWorstToBest] = useState(true);

  useEffect(() => {
    setMode(initialMode);
    setConfirmSkinId(null);
  }, [initialMode]);

  const starterStage = normalizeStarterStage(save.starterStage);
  const starterSkin = CHARACTER_SKINS.find((s) => s.id === 'eclipse_knight');
  const starterStageInfo = STARTER_EVOLUTION_STAGES[starterStage];
  const nextStarterStage = starterStage < 3 ? ((starterStage + 1) as 2 | 3) : null;
  const nextStarterInfo = nextStarterStage ? STARTER_EVOLUTION_STAGES[nextStarterStage] : null;
  const starterCostEntries = useMemo(() => {
    if (!nextStarterInfo) return [];
    const mats = nextStarterInfo.upgradeMaterials;
    if (mats) {
      return (Object.entries(mats) as [ResourceKey, number | undefined][]).filter(
        (entry): entry is [ResourceKey, number] => (entry[1] ?? 0) > 0
      );
    }
    if (nextStarterInfo.upgradeResource && nextStarterInfo.upgradeResourceAmount) {
      return [[nextStarterInfo.upgradeResource, nextStarterInfo.upgradeResourceAmount]] as [ResourceKey, number][];
    }
    return [];
  }, [nextStarterInfo]);
  const canAffordStarterEvolve = Boolean(
    nextStarterInfo &&
      save.embers >= nextStarterInfo.upgradeAsh &&
      starterCostEntries.every(([resKey, amt]) => save.resources[resKey] >= amt)
  );

  const starterSwordStage = normalizeStarterSwordStage(save.starterSwordStage);
  const starterSword = SWORD_SKINS.find((s) => s.id === 'eclipse_greatsword');
  const starterSwordInfo = STARTER_SWORD_EVOLUTION_STAGES[starterSwordStage];
  const nextStarterSwordStage = starterSwordStage < 3 ? ((starterSwordStage + 1) as 2 | 3) : null;
  const nextStarterSwordInfo = nextStarterSwordStage
    ? STARTER_SWORD_EVOLUTION_STAGES[nextStarterSwordStage]
    : null;
  const starterSwordCostEntries = useMemo(() => {
    if (!nextStarterSwordInfo) return [];
    return (Object.entries(nextStarterSwordInfo.upgradeMaterials) as [ResourceKey, number | undefined][]).filter(
      (entry): entry is [ResourceKey, number] => (entry[1] ?? 0) > 0
    );
  }, [nextStarterSwordInfo]);
  const canAffordStarterSwordEvolve = Boolean(
    nextStarterSwordInfo &&
      save.embers >= nextStarterSwordInfo.upgradeAsh &&
      starterSwordCostEntries.every(([resKey, amt]) => save.resources[resKey] >= amt)
  );

  const rankedSkins = useMemo(() => getCharacterSkinsRankedWorstToBest(starterStage), [starterStage]);
  const displaySkins = sortWorstToBest ? rankedSkins : CHARACTER_SKINS;
  const rankedSwords = useMemo(
    () => getSwordsRankedWorstToBest(starterSwordStage),
    [starterSwordStage]
  );
  const displaySwords = sortSwordsWorstToBest ? rankedSwords : SWORD_SKINS;

  const unlockedTitlesSet = useMemo(
    () => new Set<string>([DEFAULT_TITLE_ID, ...(save.unlockedTitles ?? [])]),
    [save.unlockedTitles]
  );
  const equippedTitleId = save.equippedTitle ?? DEFAULT_TITLE_ID;

  const isKickGas = isKickGasSkin(save.equippedSkin);
  const isBoxing = isBoxingSkin(save.equippedSkin);
  const isNoSword = isNoSwordSkin(save.equippedSkin);
  const triggerNoSwordHint = () => {
    setNoSwordPulse(true);
    window.setTimeout(() => setNoSwordPulse(false), 1800);
  };

  const xpReq = getXpForLevel(save.level);
  const xpPct = save.level >= MAX_LEVEL ? 100 : xpReq > 0 ? Math.min(100, (save.xp / xpReq) * 100) : 0;
  const readyQuestCount = SWORD_QUESTS.filter((q) => isQuestReadyToClaim(save, q)).length;

  const getUnlockLabel = (skin: CharacterSkinDef): string => {
    switch (skin.unlockKind) {
      case 'default':
        return p.unlockDefault;
      case 'level':
        return formatStr(p.unlockByLevel, { n: skin.unlockValue ?? 1 });
      case 'chests':
        return formatStr(p.unlockByChests, { n: skin.unlockValue ?? 1 });
      case 'bosses':
        return formatStr(p.unlockByBosses, { n: skin.unlockValue ?? 1 });
      case 'token':
        return formatStr(p.unlockByTokens, { n: skin.unlockValue ?? 1 });
      case 'ash_shards':
        return formatStr(p.unlockByAshShards, {
          ash: (skin.unlockAsh ?? 0).toLocaleString(),
          n: skin.unlockResourceAmount ?? 1,
          res: skin.unlockResource ? getResourceLabel(lang, skin.unlockResource) : '',
        });
    }
  };

  const getQuestReqLabel = (q: SwordQuestDef): string => {
    switch (q.metric) {
      case 'enemies_slain':
        return formatStr(p.reqEnemies, { n: q.target });
      case 'chests_opened':
        return formatStr(p.reqChests, { n: q.target });
      case 'parries':
        return formatStr(p.reqParries, { n: q.target });
      case 'ripostes':
        return formatStr(p.reqRipostes, { n: q.target });
      case 'bosses_defeated':
        return formatStr(p.reqBosses, { n: q.target });
      case 'secrets_found':
        return formatStr(p.reqSecrets, { n: q.target });
      case 'boss_no_heal':
        return p.reqNoHeal;
      case 'boss_speed':
        return p.reqSpeed;
      case 'boss_no_hit':
        return p.reqNoHit;
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Compact Level / XP / Tokens Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 obsidian-card">
        <div className="flex-1 min-w-[180px] flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 font-mono-num text-xs">
            <span className="font-display font-semibold tracking-wide text-[#f5d29c]">
              {p.levelShort}
              {save.level}
              <span className="ms-2 text-[10px] font-normal text-[#d9c49d]">
                · {getTitleName(lang, equippedTitleId)}
              </span>
            </span>
            <span className="text-[#bfb3a0]">
              {save.level >= MAX_LEVEL ? p.maxLevel : `${save.xp}/${xpReq} ${p.xpLabel}`}
            </span>
          </div>
          <div className="h-2 w-full bg-[#090807] border border-[#4a3e31] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8f6724] via-[#d9a643] to-[#f7dc8d] transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono-num text-[11px] shrink-0">
          <div className="px-2 py-1 border border-[#524330] bg-[#1c1610] text-[#f5c784] flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            <span>
              {p.skinTokens}: <strong>{save.skinTokens}</strong>
            </span>
          </div>
          <div className="px-2 py-1 border border-[#3f372e] bg-[#181410] text-[#d4cec3]">
            {p.chestsOpened}: <strong>{save.openedChests.length}/{WORLD_CHESTS.length}</strong>
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setMode('skins')}
          className={`min-h-[34px] px-3 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            mode === 'skins'
              ? 'border-[#d99b4c] bg-[#241b13] text-[#f5d29c]'
              : 'border-[#332d26] bg-[#141210] text-[#a89f91] hover:border-[#6e604f]'
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          <span>{p.characterSkins} ({save.unlockedSkins.length}/{CHARACTER_SKINS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('swords')}
          className={`min-h-[34px] px-3 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            mode === 'swords'
              ? 'border-[#d99b4c] bg-[#241b13] text-[#f5d29c]'
              : 'border-[#332d26] bg-[#141210] text-[#a89f91] hover:border-[#6e604f]'
          }`}
        >
          <Swords className="h-3.5 w-3.5" />
          <span>{p.swordSkins} ({save.unlockedSwordSkins.length}/{SWORD_SKINS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('titles')}
          className={`min-h-[34px] px-3 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            mode === 'titles'
              ? 'border-[#d99b4c] bg-[#241b13] text-[#f5d29c]'
              : 'border-[#332d26] bg-[#141210] text-[#a89f91] hover:border-[#6e604f]'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>
            {isAr ? 'الألقاب' : 'Titles'} ({unlockedTitlesSet.size}/{PLAYER_TITLES.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMode('quests')}
          className={`min-h-[34px] px-3 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            mode === 'quests'
              ? 'border-[#d99b4c] bg-[#241b13] text-[#f5d29c]'
              : 'border-[#332d26] bg-[#141210] text-[#a89f91] hover:border-[#6e604f]'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" />
          <span>{p.quests}</span>
          {readyQuestCount > 0 && (
            <span className="ms-0.5 px-1.5 py-0.5 text-[10px] font-mono-num bg-[#d99b4c] text-[#140e08] font-bold leading-none">
              {readyQuestCount}
            </span>
          )}
        </button>
      </div>

      {/* CHARACTER SKINS GRID (with Rarity, Traits, Starter Evolution & D->S Tier Ranking) */}
      {mode === 'skins' && (
        <div className="flex flex-col gap-2.5">
          {/* Evolvable Starter Character Progression Card */}
          {starterSkin && (
            <div className="p-3 border border-[#38bdf8]/45 bg-gradient-to-br from-[#0b1320] via-[#0e1726] to-[#080c14] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="h-[68px] w-[66px] shrink-0 flex items-center justify-center bg-[#06090f] border border-[#38bdf8]/55">
                  <CharacterSkinPreview
                    skin={starterSkin}
                    size={62}
                    starterStage={starterStage}
                    starterSwordStage={starterSwordStage}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-xs sm:text-sm font-semibold text-[#e2f2ff] truncate">
                      {getCharacterSkinName(lang, starterSkin.id)}
                    </span>
                    <span className="px-1.5 py-0.5 text-[9.5px] font-mono-num font-bold border border-[#38bdf8]/60 bg-[#0e2236] text-[#7dd3fc]">
                      {isAr ? `الطور ${starterStage}/3` : `STAGE ${starterStage}/3`}
                    </span>
                    <span
                      className="px-1.5 py-0.5 text-[9.5px] font-mono-num font-bold border"
                      style={{
                        color: TIER_RANK_META[starterStageInfo.traits.tierRank].textColor,
                        borderColor: TIER_RANK_META[starterStageInfo.traits.tierRank].borderColor,
                        backgroundColor: TIER_RANK_META[starterStageInfo.traits.tierRank].bgColor,
                      }}
                    >
                      {starterStageInfo.traits.tierRank} · #{starterStageInfo.traits.powerScore}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#9cb3cc] leading-snug line-clamp-2">
                    {isAr ? starterStageInfo.descAr : starterStageInfo.descEn}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {([1, 2, 3] as const).map((st) => {
                      const info = STARTER_EVOLUTION_STAGES[st];
                      const activeSt = starterStage >= st;
                      return (
                        <span
                          key={st}
                          className={`px-1.5 py-0.5 text-[9px] font-mono-num border ${
                            starterStage === st
                              ? 'border-[#38bdf8] bg-[#12304d] text-[#e0f2fe]'
                              : activeSt
                                ? 'border-[#2563eb]/55 bg-[#0e1c2e] text-[#93c5fd]'
                                : 'border-[#283446] bg-[#0a0f18] text-[#64748b]'
                          }`}
                        >
                          {isAr ? `طور ${st}` : `S${st}`} ({info.traits.tierRank})
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-1.5 sm:w-[210px] shrink-0">
                {nextStarterInfo ? (
                  <>
                    <div className="text-[10px] text-[#bae6fd] leading-tight">
                      <span className="font-semibold">
                        {isAr ? nextStarterInfo.titleAr : nextStarterInfo.titleEn}
                      </span>{' '}
                      <span dir="ltr" className="font-mono-num text-[#7dd3fc]">
                        (+{nextStarterInfo.traits.hpBonus - starterStageInfo.traits.hpBonus} HP, +
                        {nextStarterInfo.traits.damagePct - starterStageInfo.traits.damagePct}% DMG ·{' '}
                        {nextStarterInfo.traits.tierRank})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canAffordStarterEvolve || !onEvolveStarter}
                      onClick={() => onEvolveStarter?.()}
                      className={`min-h-[38px] px-2.5 py-1 text-[11px] font-semibold border transition-colors flex flex-col items-center justify-center leading-tight ${
                        canAffordStarterEvolve && onEvolveStarter
                          ? 'border-[#38bdf8] bg-[#154e7a] hover:bg-[#1c649c] text-[#f0f9ff]'
                          : 'border-[#293548] bg-[#0d141f] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      <span>{isAr ? 'تطوير البطل' : 'Evolve Starter'}</span>
                      <span dir="ltr" className="text-[9px] font-mono-num opacity-90 text-center">
                        {nextStarterInfo.upgradeAsh.toLocaleString()} {t.ash}
                        {starterCostEntries.length > 0
                          ? ` + ${starterCostEntries
                              .map(([resKey, amt]) => `${amt} ${getResourceLabel(lang, resKey)}`)
                              .join(' · ')}`
                          : ''}
                      </span>
                    </button>
                  </>
                ) : (
                  <div className="min-h-[38px] px-3 border border-[#38bdf8]/55 bg-[#0f253b] text-[#e0f2fe] text-[11px] font-semibold flex items-center justify-center gap-1.5 text-center">
                    <Sparkles className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" />
                    <span>{isAr ? 'أقصى تطور · S' : 'Max Evolution · S'}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ranking bar & 5-Tier Scale Legend */}
          <div className="flex flex-col gap-2 p-2.5 border border-[#3d3328] bg-[#120f0c]/95">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-medium text-[#e8cf9f]">
                {isAr
                  ? `تصنيف الشخصيات (من الأضعف إلى الأقوى · #1 → #${CHARACTER_SKINS.length})`
                  : `Character Ranking (Worst → Best · #1 → #${CHARACTER_SKINS.length})`}
              </div>
              <button
                type="button"
                onClick={() => setSortWorstToBest((prev) => !prev)}
                className="min-h-[26px] px-2.5 text-[10px] font-medium border border-[#c69a52]/50 bg-[#1e1710] hover:border-[#f5c784] text-[#f5d29c] transition-colors"
              >
                {sortWorstToBest
                  ? isAr
                    ? 'الترتيب: الأضعف ← الأقوى'
                    : 'Sort: Worst → Best'
                  : isAr
                    ? 'الترتيب: الافتراضي'
                    : 'Sort: Default'}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {TIER_ORDER.map((tk) => {
                const meta = TIER_RANK_META[tk];
                return (
                  <span
                    key={tk}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 border text-[10px] leading-tight"
                    style={{
                      color: meta.textColor,
                      borderColor: meta.borderColor,
                      backgroundColor: meta.bgColor,
                    }}
                  >
                    <strong className="font-mono-num">{meta.tier}</strong>
                    <span>{isAr ? meta.labelAr : meta.labelEn}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {displaySkins.map((skin) => {
              const unlocked = save.unlockedSkins.includes(skin.id);
              const equipped = save.equippedSkin === skin.id;
              const unlockable = isCharacterSkinUnlockable(save, skin);
              const cardStage = skin.evolvableStarter ? starterStage : 1;
              const traits = getSkinTraits(skin.id, cardStage);
              const rarityMeta = RARITY_META[traits.rarity];
              const tierMeta = TIER_RANK_META[traits.tierRank];

              return (
                <div
                  key={skin.id}
                  className={`p-2.5 border flex flex-col items-center text-center gap-1.5 transition-colors ${
                    equipped
                      ? 'border-[#f5c784] bg-[#211911]'
                      : unlocked
                        ? 'border-[#4a3e31] bg-[#161310]'
                        : unlockable
                          ? 'border-[#d99b4c]/70 bg-[#1a1510]'
                          : 'border-[#29231d] bg-[#100e0d] opacity-80'
                  }`}
                >
                  {/* Top Rank + Rarity Strip */}
                  <div className="w-full flex items-center justify-between gap-1">
                    <span
                      dir="ltr"
                      className="px-1.5 py-0.5 text-[9px] font-mono-num font-bold border border-[#4a3e31] bg-[#0e0c0a] text-[#d9cbb4]"
                    >
                      #{traits.powerScore}
                    </span>
                    <span
                      className="px-1.5 py-0.5 text-[9px] font-semibold border truncate"
                      style={{
                        color: rarityMeta.textColor,
                        borderColor: rarityMeta.borderColor,
                        backgroundColor: rarityMeta.bgColor,
                      }}
                    >
                      {isAr ? rarityMeta.labelAr : rarityMeta.labelEn}
                    </span>
                  </div>

                  <div
                    className={`relative h-[68px] w-[66px] flex items-center justify-center bg-[#0c0a09] border overflow-hidden ${
                      skin.combatStyle === 'kick_gas'
                        ? 'border-[#84cc16]/60'
                        : skin.combatStyle === 'boxing'
                          ? 'border-[#f59e0b]/70'
                          : skin.evolvableStarter
                            ? 'border-[#38bdf8]/60'
                            : 'border-[#2d261f]'
                    }`}
                  >
                    <CharacterSkinPreview
                      skin={skin}
                      size={64}
                      starterStage={cardStage}
                      starterSwordStage={skin.evolvableStarter ? starterSwordStage : 1}
                    />
                    {skin.evolvableStarter && (
                      <span className="absolute bottom-0.5 inset-x-0.5 px-1 py-0.5 text-[8px] font-bold tracking-wide bg-[#0d2238]/90 border border-[#38bdf8]/60 text-[#bae6fd] leading-none text-center truncate">
                        {isAr ? `الطور ${starterStage}/3` : `STAGE ${starterStage}/3`}
                      </span>
                    )}
                    {skin.isPaid && !unlocked && (
                      <span className="absolute top-0.5 inset-x-0.5 px-1 py-0.5 text-[8px] font-bold tracking-wide bg-[#8a4d12]/95 border border-[#f5c784]/60 text-[#fff3d1] leading-none text-center truncate">
                        {isAr ? 'مدفوع' : 'PREMIUM'}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 w-full flex flex-col gap-0.5">
                    <div className="font-display text-xs sm:text-sm font-semibold text-[#f3ece0] truncate">
                      {getCharacterSkinName(lang, skin.id)}
                    </div>
                    <div
                      className={`text-[10px] font-mono-num truncate ${
                        skin.isPaid && !unlocked
                          ? 'text-[#f5c784]'
                          : skin.combatStyle === 'kick_gas'
                            ? 'text-[#bef264]'
                            : skin.combatStyle === 'boxing'
                              ? 'text-[#fbbf24]'
                              : 'text-[#9c9284]'
                      }`}
                    >
                      {skin.isPaid && !unlocked
                        ? getUnlockLabel(skin)
                        : skin.combatStyle === 'kick_gas'
                          ? p.kickGasBadge
                          : skin.combatStyle === 'boxing'
                            ? p.boxingBadge
                            : skin.noSword
                              ? p.headbuttBadge
                              : getUnlockLabel(skin)}
                    </div>

                    {/* Stat Bonus Chips */}
                    <div
                      dir="ltr"
                      className="flex flex-wrap items-center justify-center gap-1 pt-0.5 text-[9px] font-mono-num"
                    >
                      {traits.hpBonus > 0 && (
                        <span className="px-1 bg-[#261414] border border-[#6e3333] text-[#f5a3a3]">
                          +{traits.hpBonus} HP
                        </span>
                      )}
                      {traits.staminaBonus > 0 && (
                        <span className="px-1 bg-[#13241a] border border-[#326e4b] text-[#94e6b4]">
                          +{traits.staminaBonus} STM
                        </span>
                      )}
                      {traits.damagePct > 0 && (
                        <span className="px-1 bg-[#291b10] border border-[#78512b] text-[#f5c784]">
                          +{traits.damagePct}% DMG
                        </span>
                      )}
                      {traits.speedPct > 0 && (
                        <span className="px-1 bg-[#112029] border border-[#336480] text-[#8fd4ff]">
                          +{traits.speedPct}% SPD
                        </span>
                      )}
                      {traits.hpBonus === 0 &&
                        traits.staminaBonus === 0 &&
                        traits.damagePct === 0 &&
                        traits.speedPct === 0 && (
                          <span className="px-1 bg-[#1a1816] border border-[#4a433c] text-[#b5aba0]">
                            {isAr ? 'متوازن' : 'Base'}
                          </span>
                        )}
                    </div>

                    {/* Distinct Trait Perk */}
                    <p className="text-[9.5px] leading-snug text-[#b5a998] line-clamp-2 min-h-[26px] px-0.5 pt-0.5">
                      {isAr ? traits.perkAr : traits.perkEn}
                    </p>
                  </div>

                  {equipped ? (
                    <span className="w-full min-h-[28px] px-2 text-[11px] font-medium border border-[#d99b4c]/70 bg-[#2b2016] text-[#f5d29c] inline-flex items-center justify-center gap-1">
                      <Check className="h-3 w-3" />
                      {p.equipped}
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onEquipSkin(skin.id)}
                      className="w-full min-h-[28px] px-2 text-[11px] font-medium border border-[#5e5142] bg-[#1d1814] hover:border-[#d99b4c] text-[#f0e9dd] transition-colors"
                    >
                      {p.equip}
                    </button>
                  ) : confirmSkinId === skin.id && unlockable ? (
                    <div className="w-full flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmSkinId(null);
                          onUnlockSkin(skin.id);
                        }}
                        className="flex-1 min-h-[28px] px-1.5 text-[10px] font-semibold border border-[#f5c784] bg-[#b86724] hover:bg-[#cf772d] text-[#fbf5ec] transition-colors"
                      >
                        {isAr ? 'تأكيد' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmSkinId(null)}
                        className="min-h-[28px] px-2 text-[10px] border border-[#4a3f34] bg-[#171310] text-[#b8ae9f] hover:text-white transition-colors"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : unlockable ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (skin.isPaid) {
                          setConfirmSkinId(skin.id);
                        } else {
                          onUnlockSkin(skin.id);
                        }
                      }}
                      className="w-full min-h-[28px] px-2 text-[11px] font-semibold border border-[#f5c784]/60 bg-[#b86724] hover:bg-[#cf772d] text-[#fbf5ec] transition-colors"
                    >
                      {skin.isPaid ? (isAr ? 'شراء وفتح' : 'Buy & Unlock') : p.unlock}
                    </button>
                  ) : (
                    <span
                      title={getUnlockLabel(skin)}
                      className="w-full min-h-[28px] px-2 text-[10px] border border-[#29231d] bg-[#12100e] text-[#8c7f70] inline-flex items-center justify-center gap-1"
                    >
                      <Lock className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {skin.isPaid ? (isAr ? 'مقفل · مدفوع' : 'Locked · Paid') : p.locked}
                      </span>
                    </span>
                  )}

                  {/* Required 5-Tier Rating Readout underneath every character */}
                  <div
                    className="w-full px-1.5 py-1 border text-[9.5px] font-medium flex items-center justify-center gap-1 truncate"
                    style={{
                      color: tierMeta.textColor,
                      borderColor: tierMeta.borderColor,
                      backgroundColor: tierMeta.bgColor,
                    }}
                  >
                    <strong className="font-mono-num shrink-0">{tierMeta.tier}</strong>
                    <span className="truncate">
                      {isAr ? tierMeta.labelAr : tierMeta.labelEn}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SWORD / BLADE SKINS GRID */}
      {mode === 'swords' && (
        <div className="flex flex-col gap-2.5">
          {isNoSword && (
            <div
              className={`p-3 border text-xs font-medium flex items-center gap-2 transition-colors ${
                isKickGas
                  ? noSwordPulse
                    ? 'border-[#bef264] bg-[#213012] text-[#ecfccb]'
                    : 'border-[#84cc16]/70 bg-[#151e0c] text-[#d9f99d]'
                  : noSwordPulse
                    ? 'border-[#ffae42] bg-[#361e10] text-[#ffe4a8]'
                    : 'border-[#c98b3c]/70 bg-[#21150c] text-[#f5d29c]'
              }`}
            >
              <Shield className={`h-4 w-4 shrink-0 ${isKickGas ? 'text-[#a3e635]' : 'text-[#f5b951]'}`} />
              <span>{isKickGas ? p.noSwordKickHint : isBoxing ? p.noSwordBoxingHint : p.noSwordHint}</span>
            </div>
          )}
          <p className="text-[11px] text-[#a89f91]">{p.questGatedHint}</p>

          {/* Evolvable Starter Signature Greatsword Card */}
          {starterSword && (
            <div className="p-3 border border-[#38bdf8]/45 bg-gradient-to-br from-[#0b1320] via-[#0e1726] to-[#080c14] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="h-[68px] w-[66px] shrink-0 flex items-center justify-center bg-[#06090f] border border-[#38bdf8]/55">
                  <SwordSkinPreview
                    sword={starterSword}
                    size={62}
                    starterSwordStage={starterSwordStage}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-xs sm:text-sm font-semibold text-[#e2f2ff] truncate">
                      {isAr ? starterSwordInfo.titleAr : starterSwordInfo.titleEn}
                    </span>
                    <span className="px-1.5 py-0.5 text-[9.5px] font-mono-num font-bold border border-[#38bdf8]/60 bg-[#0e2236] text-[#7dd3fc]">
                      {isAr ? `الرتبة ${starterSwordStage}/3` : `TIER ${starterSwordStage}/3`}
                    </span>
                    <span
                      className="px-1.5 py-0.5 text-[9.5px] font-mono-num font-bold border"
                      style={{
                        color: TIER_RANK_META[starterSwordInfo.traits.tierRank].textColor,
                        borderColor: TIER_RANK_META[starterSwordInfo.traits.tierRank].borderColor,
                        backgroundColor: TIER_RANK_META[starterSwordInfo.traits.tierRank].bgColor,
                      }}
                    >
                      {starterSwordInfo.traits.tierRank} · #{starterSwordInfo.traits.powerScore}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#9cb3cc] leading-snug line-clamp-2">
                    {isAr ? starterSwordInfo.descAr : starterSwordInfo.descEn}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {([1, 2, 3] as const).map((st) => {
                      const info = STARTER_SWORD_EVOLUTION_STAGES[st];
                      const activeSt = starterSwordStage >= st;
                      return (
                        <span
                          key={st}
                          className={`px-1.5 py-0.5 text-[9px] font-mono-num border ${
                            starterSwordStage === st
                              ? 'border-[#38bdf8] bg-[#12304d] text-[#e0f2fe]'
                              : activeSt
                                ? 'border-[#2563eb]/55 bg-[#0e1c2e] text-[#93c5fd]'
                                : 'border-[#283446] bg-[#0a0f18] text-[#64748b]'
                          }`}
                        >
                          {isAr ? `رتبة ${st}` : `T${st}`} ({info.traits.tierRank})
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-1.5 sm:w-[225px] shrink-0">
                {nextStarterSwordInfo ? (
                  <>
                    <div className="text-[10px] text-[#bae6fd] leading-tight">
                      <span className="font-semibold">
                        {isAr ? nextStarterSwordInfo.titleAr : nextStarterSwordInfo.titleEn}
                      </span>{' '}
                      <span dir="ltr" className="font-mono-num text-[#7dd3fc]">
                        (+{nextStarterSwordInfo.traits.damagePct - starterSwordInfo.traits.damagePct}% DMG, +
                        {nextStarterSwordInfo.traits.poiseBreak - starterSwordInfo.traits.poiseBreak} Poise ·{' '}
                        {nextStarterSwordInfo.traits.tierRank})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canAffordStarterSwordEvolve || !onEvolveStarterSword}
                      onClick={() => onEvolveStarterSword?.()}
                      className={`min-h-[38px] px-2.5 py-1 text-[11px] font-semibold border transition-colors flex flex-col items-center justify-center leading-tight ${
                        canAffordStarterSwordEvolve && onEvolveStarterSword
                          ? 'border-[#38bdf8] bg-[#154e7a] hover:bg-[#1c649c] text-[#f0f9ff]'
                          : 'border-[#293548] bg-[#0d141f] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      <span>{isAr ? 'تطوير سيف البداية' : 'Evolve Greatsword'}</span>
                      <span dir="ltr" className="text-[9px] font-mono-num opacity-90 text-center">
                        {nextStarterSwordInfo.upgradeAsh.toLocaleString()} {t.ash}
                        {starterSwordCostEntries.length > 0
                          ? ` + ${starterSwordCostEntries
                              .map(([resKey, amt]) => `${amt} ${getResourceLabel(lang, resKey)}`)
                              .join(' · ')}`
                          : ''}
                      </span>
                    </button>
                  </>
                ) : (
                  <div className="min-h-[38px] px-3 border border-[#38bdf8]/55 bg-[#0f253b] text-[#e0f2fe] text-[11px] font-semibold flex items-center justify-center gap-1.5 text-center">
                    <Sparkles className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" />
                    <span>{isAr ? 'سيف الكسوف الأقصى · S' : 'Sovereign Greatsword · S'}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sword Ranking Bar & 5-Tier Scale Legend */}
          <div className="flex flex-col gap-2 p-2.5 border border-[#3d3328] bg-[#120f0c]/95">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-medium text-[#e8cf9f]">
                {isAr
                  ? `تصنيف السيوف (من الأضعف إلى الأقوى · #1 → #${SWORD_SKINS.length})`
                  : `Sword Ranking (Worst → Best · #1 → #${SWORD_SKINS.length})`}
              </div>
              <button
                type="button"
                onClick={() => setSortSwordsWorstToBest((prev) => !prev)}
                className="min-h-[26px] px-2.5 text-[10px] font-medium border border-[#c69a52]/50 bg-[#1e1710] hover:border-[#f5c784] text-[#f5d29c] transition-colors"
              >
                {sortSwordsWorstToBest
                  ? isAr
                    ? 'الترتيب: الأضعف ← الأقوى'
                    : 'Sort: Worst → Best'
                  : isAr
                    ? 'الترتيب: الافتراضي'
                    : 'Sort: Default'}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {TIER_ORDER.map((tk) => {
                const meta = TIER_RANK_META[tk];
                return (
                  <span
                    key={tk}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 border text-[10px] leading-tight"
                    style={{
                      color: meta.textColor,
                      borderColor: meta.borderColor,
                      backgroundColor: meta.bgColor,
                    }}
                  >
                    <strong className="font-mono-num">{meta.tier}</strong>
                    <span>{isAr ? meta.labelAr : meta.labelEn}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {displaySwords.map((sword) => {
              const unlocked = save.unlockedSwordSkins.includes(sword.id);
              const equipped = save.equippedSwordSkin === sword.id;
              const quest = sword.questId
                ? SWORD_QUESTS.find((q) => q.id === sword.questId)
                : undefined;
              const questReady = quest ? isQuestReadyToClaim(save, quest) : false;
              const traits = getSwordTraits(sword.id, starterSwordStage);
              const rarityMeta = RARITY_META[traits.rarity];
              const tierMeta = TIER_RANK_META[traits.tierRank];

              return (
                <div
                  key={sword.id}
                  className={`p-2.5 border flex flex-col items-center text-center gap-1.5 transition-colors ${
                    equipped && !isNoSword
                      ? 'border-[#f5c784] bg-[#211911]'
                      : unlocked
                        ? 'border-[#4a3e31] bg-[#161310]'
                        : questReady
                          ? 'border-[#d99b4c]/75 bg-[#1b150f]'
                          : 'border-[#29231d] bg-[#100e0d] opacity-80'
                  }`}
                >
                  {/* Rank # + Rarity Badge */}
                  <div className="w-full flex items-center justify-between gap-1">
                    <span
                      dir="ltr"
                      className="px-1.5 py-0.5 text-[9px] font-mono-num font-bold border border-[#4a3e31] bg-[#0e0c0a] text-[#d9cbb4]"
                    >
                      #{traits.powerScore}
                    </span>
                    <span
                      className="px-1.5 py-0.5 text-[9px] font-semibold border truncate"
                      style={{
                        color: rarityMeta.textColor,
                        borderColor: rarityMeta.borderColor,
                        backgroundColor: rarityMeta.bgColor,
                      }}
                    >
                      {isAr ? rarityMeta.labelAr : rarityMeta.labelEn}
                    </span>
                  </div>

                  <div className="relative h-[64px] w-[64px] flex items-center justify-center bg-[#0c0a09] border border-[#2d261f]">
                    <SwordSkinPreview
                      sword={sword}
                      size={58}
                      starterSwordStage={sword.id === 'eclipse_greatsword' ? starterSwordStage : 1}
                    />
                    {sword.id === 'eclipse_greatsword' && (
                      <span className="absolute bottom-0.5 inset-x-0.5 px-1 py-0.5 text-[8px] font-bold tracking-wide bg-[#0d2238]/90 border border-[#38bdf8]/60 text-[#bae6fd] leading-none text-center truncate">
                        {isAr ? `الرتبة ${starterSwordStage}/3` : `TIER ${starterSwordStage}/3`}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 w-full flex flex-col gap-0.5">
                    <div className="font-display text-xs sm:text-sm font-semibold text-[#f3ece0] truncate">
                      {sword.id === 'eclipse_greatsword'
                        ? isAr
                          ? starterSwordInfo.titleAr
                          : starterSwordInfo.titleEn
                        : getSwordSkinName(lang, sword.id)}
                    </div>
                    <div className="text-[9.5px] font-mono-num text-[#c5b9a6] truncate">
                      {formatStr(p.minLevel, { lvl: sword.minLevel })}
                      {quest && !unlocked ? ` · ${getQuestTitle(lang, quest.id)}` : ''}
                    </div>

                    {/* Stat Pills: DMG, Speed/Weight, Poise Break, Stamina Cost */}
                    <div
                      dir="ltr"
                      className="flex flex-wrap items-center justify-center gap-1 pt-0.5 text-[9px] font-mono-num"
                    >
                      <span className="px-1 bg-[#291b10] border border-[#78512b] text-[#f5c784]">
                        {traits.damagePct > 0 ? `+${traits.damagePct}% DMG` : 'Base DMG'}
                      </span>
                      <span className="px-1 bg-[#141f29] border border-[#3a627d] text-[#94d5ff]">
                        {isAr ? traits.speedTagAr : traits.speedTagEn}
                      </span>
                      <span className="px-1 bg-[#26141a] border border-[#6e3345] text-[#f5a3b8]">
                        Poise {traits.poiseBreak}
                      </span>
                      <span className="px-1 bg-[#13241a] border border-[#326e4b] text-[#94e6b4]">
                        STM {traits.staminaCost}
                      </span>
                    </div>

                    {/* Unique Sword Skill */}
                    <div className="pt-0.5 px-0.5">
                      <div
                        className="text-[9.5px] font-semibold truncate"
                        style={{ color: sword.sparkColor }}
                      >
                        {isAr ? traits.skillNameAr : traits.skillNameEn}
                      </div>
                      <p className="text-[9px] leading-snug text-[#b5a998] line-clamp-2 min-h-[24px]">
                        {isAr ? traits.skillDescAr : traits.skillDescEn}
                      </p>
                    </div>
                  </div>

                  {equipped && !isNoSword ? (
                    <span className="w-full min-h-[28px] px-2 text-[11px] font-medium border border-[#d99b4c]/70 bg-[#2b2016] text-[#f5d29c] inline-flex items-center justify-center gap-1">
                      <Check className="h-3 w-3" />
                      {p.equipped}
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (isNoSword) {
                          triggerNoSwordHint();
                          return;
                        }
                        onEquipSwordSkin(sword.id);
                      }}
                      className={`w-full min-h-[28px] px-2 text-[11px] font-medium border transition-colors ${
                        isNoSword
                          ? isKickGas
                            ? 'border-[#4d6e22] bg-[#141a0d] text-[#a3d95a] hover:border-[#a3e635]'
                            : 'border-[#4a3622] bg-[#18120e] text-[#a88f70] hover:border-[#c98b3c]'
                          : 'border-[#5e5142] bg-[#1d1814] hover:border-[#d99b4c] text-[#f0e9dd]'
                      }`}
                    >
                      {isNoSword ? (isKickGas ? p.kickGasBadge : isBoxing ? p.boxingBadge : p.headbuttBadge) : p.equip}
                    </button>
                  ) : quest && questReady ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(quest.id)}
                      className="w-full min-h-[28px] px-2 text-[11px] font-semibold border border-[#f5c784]/60 bg-[#b86724] hover:bg-[#cf772d] text-[#fbf5ec] transition-colors"
                    >
                      {p.claimReward}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setMode('quests')}
                      className="w-full min-h-[28px] px-2 text-[10.5px] border border-[#332c24] bg-[#14110e] text-[#9c9284] hover:text-[#e6dfd4] inline-flex items-center justify-center gap-1"
                    >
                      <Lock className="h-3 w-3" />
                      {p.quests}
                    </button>
                  )}

                  {/* Required 5-Tier Rating Readout underneath every sword */}
                  <div
                    className="w-full px-1.5 py-1 border text-[9.5px] font-medium flex items-center justify-center gap-1 truncate"
                    style={{
                      color: tierMeta.textColor,
                      borderColor: tierMeta.borderColor,
                      backgroundColor: tierMeta.bgColor,
                    }}
                  >
                    <strong className="font-mono-num shrink-0">{tierMeta.tier}</strong>
                    <span className="truncate">
                      {isAr ? tierMeta.labelAr : tierMeta.labelEn}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PLAYER TITLES (الألقاب) */}
      {mode === 'titles' && (
        <div className="flex flex-col gap-2.5">
          <p className="text-[11px] text-[#a89f91]">
            {isAr
              ? 'تُمنح الألقاب الدائمة عند فتح البوابات المختومة وهزيمة الزعماء، وتظهر كشارة أنيقة بجانب اسمك ومؤشراتك.'
              : 'Earn permanent titles by unsealing gates and vanquishing bosses. Equipped titles display as a subtle badge on your HUD.'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {PLAYER_TITLES.map((title) => {
              const unlocked = unlockedTitlesSet.has(title.id);
              const equipped = equippedTitleId === title.id;
              return (
                <div
                  key={title.id}
                  className={`p-3 border flex flex-col justify-between gap-2 transition-colors ${
                    equipped
                      ? 'border-[#f5c784] bg-[#211911]'
                      : unlocked
                        ? 'border-[#4a3e31] bg-[#161310]'
                        : 'border-[#29231d] bg-[#100e0d] opacity-65'
                  }`}
                >
                  <div className="flex flex-col gap-1.5">
                    <span
                      className="self-start inline-flex items-center gap-1 px-2 py-0.5 border text-[11px] font-semibold"
                      style={{
                        color: title.textColor,
                        borderColor: title.borderColor,
                        backgroundColor: title.bgColor,
                      }}
                    >
                      <Award className="h-3 w-3 shrink-0" />
                      <span>{getTitleName(lang, title.id)}</span>
                    </span>
                    <p className="text-[10.5px] text-[#b5a998] leading-snug">
                      {getTitleDesc(lang, title.id)}
                    </p>
                  </div>

                  {equipped ? (
                    <span className="w-full min-h-[28px] px-2 text-[11px] font-medium border border-[#d99b4c]/70 bg-[#2b2016] text-[#f5d29c] inline-flex items-center justify-center gap-1">
                      <Check className="h-3 w-3" />
                      {p.equipped}
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onEquipTitle?.(title.id)}
                      className="w-full min-h-[28px] px-2 text-[11px] font-medium border border-[#5e5142] bg-[#1d1814] hover:border-[#d99b4c] text-[#f0e9dd] transition-colors"
                    >
                      {p.equip}
                    </button>
                  ) : (
                    <span className="w-full min-h-[28px] px-2 text-[10px] border border-[#29231d] bg-[#12100e] text-[#8c7f70] inline-flex items-center justify-center gap-1">
                      <Lock className="h-3 w-3 shrink-0" />
                      <span>{p.locked}</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BLADE & PROGRESSION QUESTS */}
      {mode === 'quests' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {SWORD_QUESTS.map((q) => {
            const claimed = save.claimedQuests.includes(q.id);
            const cur = Math.min(q.target, getQuestProgressValue(save, q));
            const pct = Math.min(100, Math.round((cur / q.target) * 100));
            const ready = isQuestReadyToClaim(save, q);
            const levelMet = save.level >= q.minLevel;

            return (
              <div
                key={q.id}
                className={`p-3.5 border flex flex-col gap-2.5 justify-between ${
                  claimed
                    ? 'border-[#2d382f] bg-[#121613] opacity-75'
                    : ready
                      ? 'border-[#f5c784] bg-[#211911]'
                      : 'border-[#332d26] bg-[#141210]'
                }`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#f3ece0] leading-tight">
                      {getQuestTitle(lang, q.id)}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-mono-num shrink-0 border ${
                        levelMet
                          ? 'border-[#528c65]/70 text-[#8fe0a8] bg-[#142119]'
                          : 'border-[#6e463e]/70 text-[#e89d92] bg-[#211412]'
                      }`}
                    >
                      {formatStr(p.minLevel, { lvl: q.minLevel })}
                    </span>
                  </div>
                  <p className="text-xs text-[#bfb3a0]">{getQuestReqLabel(q)}</p>

                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 bg-[#0a0807] border border-[#3a3126] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          claimed || ready ? 'bg-[#f0c05a]' : 'bg-[#7d684a]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono-num text-[#d4cec3] shrink-0">
                      {cur}/{q.target}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#29231d]">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-num text-[#c5b9a6]">
                    <span className="text-[#f5c784]">+{q.xpReward} {p.xpLabel}</span>
                    <span>+{q.ashReward} {t.ash}</span>
                    {q.tokenReward && (
                      <span className="text-[#a8e6ff]">+{q.tokenReward} {p.skinTokens}</span>
                    )}
                    {q.swordReward && (
                      <span className="text-[#f2d08f]">
                        · {getSwordSkinName(lang, q.swordReward)}
                      </span>
                    )}
                  </div>

                  {claimed ? (
                    <span className="px-2.5 py-1 text-[11px] font-medium text-[#8fe0a8] inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" />
                      {p.claimed}
                    </span>
                  ) : ready ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(q.id)}
                      className="min-h-[32px] px-3 text-[11px] font-semibold bg-[#b86724] hover:bg-[#cf772d] text-[#fbf5ec] border border-[#f5c784]/55"
                    >
                      {p.claimReward}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface WardrobeModalProps extends WardrobePanelProps {
  open: boolean;
  onClose: () => void;
}

export function WardrobeModal({ open, onClose, ...rest }: WardrobeModalProps) {
  if (!open) return null;
  const p = getProgressionStrings(rest.lang);

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/82 backdrop-blur-sm p-2.5 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col obsidian-panel animate-panel-enter overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#c69a52]/20 bg-[#14110e]/90 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#f5c784]" />
            <h2 className="font-display text-base sm:text-lg font-semibold tracking-[0.1em] text-[#f3ece0]">
              {p.wardrobe} &amp; {p.quests}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={p.closeWardrobe}
            className="flex h-8 w-8 items-center justify-center obsidian-btn-ghost"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 touch-auto">
          <WardrobePanel {...rest} />
        </div>
      </div>
    </div>
  );
}
