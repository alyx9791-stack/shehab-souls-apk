import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Flame,
  Globe,
  Key,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  RectangleHorizontal,
  RectangleVertical,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { BOSSES } from '../game/bosses';
import { getDifficultyConfig } from '../game/difficulty';
import {
  getLevelBonusHp,
  getLevelBonusStamina,
  getXpForLevel,
  isQuestReadyToClaim,
  MAX_LEVEL,
  SWORD_QUESTS,
} from '../game/progression';
import {
  canAffordUpgrade,
  CharacterSkinId,
  getPlayerMaxFlasks,
  getPlayerMaxHp,
  getPlayerMaxStamina,
  getUpgradeRequirement,
  GraphicsQualityId,
  LanguageCode,
  OrientationMode,
  PerkId,
  PERKS,
  QuestId,
  RELICS,
  RelicId,
  ResourceKey,
  SaveData,
  ShrineId,
  STAT_META,
  StatKey,
  SwordSkinId,
} from '../game/types';
import {
  getShrineById,
  getTotalLoreNotes,
  getTotalSecretWalls,
  getWorldCompletionPct,
  SHRINES,
  WORLD_ROOMS,
} from '../game/world';
import {
  formatStr,
  getBossLocalized,
  getDifficultyText,
  getExpansionStrings,
  getKeyLabel,
  getLanguageMeta,
  getOrientationLabel,
  getPerkText,
  getProgressionStrings,
  getRelicText,
  getResourceLabel,
  getTierName,
  getUiStrings,
  getViewportStrings,
  getWorldStrings,
} from '../i18n';
import { CharmId, SkillNodeId } from '../game/types';
import { CharmsLoadoutPanel, SkillTreePanel } from './BuildLoadoutPanels';
import { WardrobePanel } from './WardrobePanel';

type ShrineTab =
  | 'sanctuary'
  | 'charms'
  | 'skills'
  | 'relics'
  | 'wardrobe'
  | 'quests'
  | 'travel'
  | 'guardians'
  | 'settings';

interface ShrineViewProps {
  save: SaveData;
  lang: LanguageCode;
  activeShrineId: ShrineId;
  orientationMode: OrientationMode;
  isFullscreen: boolean;
  onSetOrientation: (mode: OrientationMode) => void;
  onToggleFullscreen: () => void;
  onUpgradeStat: (stat: StatKey) => void;
  onEquipRelic: (relic: RelicId) => void;
  onUnlockPerk: (perk: PerkId) => void;
  onTogglePerk: (perk: PerkId) => void;
  onToggleCharm: (charmId: CharmId) => void;
  onUnlockSkillNode: (nodeId: SkillNodeId) => void;
  onBuySkillPoint: () => void;
  onOpenBossRush: () => void;
  onUnlockSkin: (skinId: CharacterSkinId) => void;
  onEquipSkin: (skinId: CharacterSkinId) => void;
  onEquipSwordSkin: (swordId: SwordSkinId) => void;
  onClaimQuest: (questId: QuestId) => void;
  onFastTravel: (shrineId: ShrineId) => void;
  onOpenMap: () => void;
  onOpenDifficulty: () => void;
  onOpenLanguage: () => void;
  onToggleTouch: () => void;
  onResumeWorld: () => void;
  onBackTitle: () => void;
  onSetGraphicsQuality: (quality: GraphicsQualityId) => void;
}

function formatTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ShrineView({
  save,
  lang,
  activeShrineId,
  orientationMode,
  isFullscreen,
  onSetOrientation,
  onToggleFullscreen,
  onUpgradeStat,
  onEquipRelic,
  onUnlockPerk,
  onTogglePerk,
  onToggleCharm,
  onUnlockSkillNode,
  onBuySkillPoint,
  onOpenBossRush,
  onUnlockSkin,
  onEquipSkin,
  onEquipSwordSkin,
  onClaimQuest,
  onFastTravel,
  onOpenMap,
  onOpenDifficulty,
  onOpenLanguage,
  onToggleTouch,
  onResumeWorld,
  onBackTitle,
  onSetGraphicsQuality,
}: ShrineViewProps) {
  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);
  const v = getViewportStrings(lang);
  const p = getProgressionStrings(lang);
  const e = getExpansionStrings(lang);
  const langMeta = getLanguageMeta(lang);
  const isRtl = langMeta.dir === 'rtl';
  const xpReq = getXpForLevel(save.level);
  const xpPct = save.level >= MAX_LEVEL ? 100 : xpReq > 0 ? Math.min(100, (save.xp / xpReq) * 100) : 0;
  const readyQuests = SWORD_QUESTS.filter((q) => isQuestReadyToClaim(save, q)).length;

  const [tab, setTab] = useState<ShrineTab>('sanctuary');

  const shrine = getShrineById(activeShrineId);
  const diffCfg = getDifficultyConfig(save.difficulty);
  const diffLoc = getDifficultyText(lang, save.difficulty);
  const completionPct = getWorldCompletionPct(save);
  const totalSecrets = getTotalSecretWalls();
  const totalLore = getTotalLoreNotes();

  const statDetails: Record<StatKey, { label: string; desc: string }> = {
    vigor: { label: t.statVigor, desc: t.statVigorDesc },
    endurance: { label: t.statEndurance, desc: t.statEnduranceDesc },
    strength: { label: t.statStrength, desc: t.statStrengthDesc },
    flask: { label: t.statFlask, desc: t.statFlaskDesc },
  };

  const readLoreEntries = WORLD_ROOMS.flatMap((r) =>
    r.loreNotes.filter((n) => save.readLore.includes(n.id)).map((n) => ({ ...n, roomName: r.name }))
  );

  const resourceStrip: Array<{ key: ResourceKey; value: number; color: string }> = [
    { key: 'boneShards', value: save.resources.boneShards, color: '#dfd3bd' },
    { key: 'ironShards', value: save.resources.ironShards, color: '#9ab7c9' },
    { key: 'cinderRelics', value: save.resources.cinderRelics, color: '#f0974c' },
    { key: 'shrineOfferings', value: save.resources.shrineOfferings, color: '#e6ca75' },
  ];

  const tabs: Array<{ id: ShrineTab; label: string; badge?: number }> = [
    { id: 'sanctuary', label: w.sanctuary },
    { id: 'charms', label: e.loadoutTab },
    { id: 'skills', label: e.skillsTab, badge: save.skillPoints > 0 ? save.skillPoints : undefined },
    { id: 'relics', label: w.relicsAndPerks },
    { id: 'wardrobe', label: p.wardrobe },
    { id: 'quests', label: p.quests, badge: readyQuests > 0 ? readyQuests : undefined },
    { id: 'travel', label: w.fastTravel },
    { id: 'guardians', label: w.guardiansTab },
    { id: 'settings', label: t.settings },
  ];

  return (
    <div className="h-full w-full overflow-y-auto bg-[radial-gradient(ellipse_at_top,#1c1610_0%,#0d0b09_55%,#080706_100%)] text-[#e6dfd4] touch-auto">
      <div className="min-h-full max-w-5xl mx-auto px-4 sm:px-6 pt-[max(22px,calc(env(safe-area-inset-top)+14px))] pb-24 flex flex-col gap-4">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#c69a52]/20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackTitle}
              className="inline-flex items-center gap-1 text-xs sm:text-sm text-[#b8ae9f] hover:text-[#f5ebd8] min-h-[40px] pe-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
              <span>{t.titleBack}</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-semibold tracking-[0.1em] text-[#f5efe4] truncate">
                {shrine.name}
              </h1>
              <p className="text-[11px] text-[#a59988] font-mono-num truncate">
                {getTierName(lang, shrine.regionTier)} · {completionPct}% · {formatTime(save.playTimeSec)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="text-[11px] sm:text-xs font-mono-num whitespace-nowrap pe-1"
              style={{ color: diffCfg.badgeColor }}
            >
              {diffLoc.name}
            </span>
            <button
              type="button"
              onClick={onOpenMap}
              className="flex h-9 px-2.5 items-center gap-1 obsidian-btn-ghost text-xs whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5 text-[#e6b355]" />
              <span className="hidden sm:inline">{w.map}</span>
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? v.exitFullscreen : v.fullscreen}
              title={isFullscreen ? v.exitFullscreen : v.fullscreen}
              className={`flex h-9 w-9 items-center justify-center transition-colors ${
                isFullscreen
                  ? 'border border-[#d99b4c]/70 bg-[#231c15] text-[#f5c784]'
                  : 'obsidian-btn-ghost'
              }`}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenLanguage}
              aria-label={t.language}
              className="flex h-9 w-9 items-center justify-center obsidian-btn-ghost"
            >
              <Globe className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Resource, Level, Tokens & Ash Bar */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 px-3.5 py-2.5 obsidian-card text-xs font-mono-num">
          <div className="inline-flex items-center gap-1.5 text-[#f5b971] font-semibold pe-2 border-e border-[#c69a52]/18">
            <Flame className="h-4 w-4" />
            <span>{save.embers.toLocaleString()} {t.ash}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 pe-2 border-e border-[#2d261f]">
            <span className="text-[#f5d29c] font-semibold">
              {p.levelShort}
              {save.level}
            </span>
            <div className="h-1.5 w-14 bg-[#0a0807] border border-[#4a3e31] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#8f6724] to-[#f7dc8d]"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="text-[10px] text-[#9c9284]">
              {save.level >= MAX_LEVEL ? p.maxLevel : `${save.xp}/${xpReq}`}
            </span>
          </div>
          <div className="inline-flex items-center gap-1 text-[#f5c784]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{p.skinTokens}:</span>
            <span className="font-semibold">{save.skinTokens}</span>
          </div>
          {resourceStrip.map((r) => (
            <div key={r.key} className="inline-flex items-center gap-1 text-[#c5b9a6]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
              <span>{getResourceLabel(lang, r.key)}:</span>
              <span className="text-[#f3ece0] font-semibold">{r.value}</span>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((tb) => {
            const active = tab === tb.id;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className={`min-h-[38px] px-3.5 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'border-[#d99b4c]/85 bg-[#281e14] text-[#f5d29c] shadow-[inset_0_1px_0_rgba(245,210,156,0.12)]'
                    : 'border-[#c69a52]/16 bg-[#13100e]/80 text-[#a89f91] hover:border-[#c69a52]/45 hover:text-[#e6dfd4]'
                }`}
              >
                <span>{tb.label}</span>
                {tb.badge !== undefined && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-num bg-[#d99b4c] text-[#140e08] font-bold leading-none">
                    {tb.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* SANCTUARY: Temper Vessel & Exploration Overview */}
        {tab === 'sanctuary' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-semibold tracking-wide text-[#e6dfd4]">
                  {t.temperVessel}
                </h2>
                <span className="font-mono-num text-xs text-[#9c9284]">
                  {t.hpShort} {getPlayerMaxHp(save.stats) + getLevelBonusHp(save.level)} · {t.stmShort}{' '}
                  {getPlayerMaxStamina(save.stats) + getLevelBonusStamina(save.level)} ·{' '}
                  {t.flaskShort} {getPlayerMaxFlasks(save.stats, save.activePerks)}
                </span>
              </div>

              <div className="divide-y divide-[#c69a52]/14 obsidian-card">
                {(['vigor', 'endurance', 'strength', 'flask'] as StatKey[]).map((key) => {
                  const meta = STAT_META[key];
                  const info = statDetails[key];
                  const lvl = save.stats[key];
                  const maxed = lvl >= meta.maxLevel;
                  const req = getUpgradeRequirement(key, lvl);
                  const canAfford = canAffordUpgrade(key, lvl, save.embers, save.resources);

                  return (
                    <div key={key} className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-medium text-sm text-[#efe8dc]">{info.label}</span>
                          <span className="font-mono-num text-xs text-[#d99b4c]">
                            {formatStr(t.rankLabel, { cur: lvl, max: meta.maxLevel })}
                          </span>
                        </div>
                        <p className="text-xs text-[#918779] mt-0.5">{info.desc}</p>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeStat(key)}
                        className={`min-h-[42px] px-3.5 text-xs font-mono-num font-medium border transition-colors shrink-0 flex flex-col items-center justify-center leading-tight ${
                          maxed
                            ? 'border-[#332d26] text-[#736a60] cursor-default'
                            : canAfford
                              ? 'border-[#d99b4c]/80 bg-[#2b2016] text-[#f5c784] hover:bg-[#3d2d1d]'
                              : 'border-[#2d2722] text-[#6d6459] cursor-not-allowed'
                        }`}
                      >
                        {maxed ? (
                          <span>{t.max}</span>
                        ) : (
                          <>
                            <span>{req.embers.toLocaleString()} {t.ash}</span>
                            {req.resource && req.resourceAmount ? (
                              <span className="text-[10px] opacity-85">
                                +{req.resourceAmount} {getResourceLabel(lang, req.resource)}
                              </span>
                            ) : null}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border border-[#3a332b] bg-[#141210] flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#f3ece0]">{t.graphicsQuality}</span>
                <span className="text-xs text-[#d99b4c]">
                  {save.graphicsQuality === 'low'
                    ? t.graphicsLow
                    : save.graphicsQuality === 'high'
                      ? t.graphicsHigh
                      : t.graphicsMedium}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'high'] as GraphicsQualityId[]).map((qual) => {
                  const active = (save.graphicsQuality ?? 'medium') === qual;
                  const label =
                    qual === 'low' ? t.graphicsLow : qual === 'high' ? t.graphicsHigh : t.graphicsMedium;
                  return (
                    <button
                      key={qual}
                      type="button"
                      onClick={() => onSetGraphicsQuality?.(qual)}
                      className={`min-h-[38px] px-2 text-xs border transition-colors flex items-center justify-center gap-1.5 ${
                        active
                          ? 'border-[#d99b4c] bg-[#2a1f14] text-[#f5d29c]'
                          : 'border-[#332d26] bg-[#100e0c] text-[#b8ae9f] hover:border-[#6e604f]'
                      }`}
                    >
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Progress Ledger */}
            <div className="lg:col-span-4 obsidian-card p-4 flex flex-col gap-3">
              <h3 className="font-display text-sm font-semibold tracking-wider text-[#e8c682] uppercase">
                {w.progress} · {completionPct}%
              </h3>
              <div className="h-2 w-full bg-[#0a0807] border border-[#3a3026] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#8f4c1a] to-[#e6b355]"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-num pt-1">
                <div>
                  <div className="text-[#8e8373]">{w.bossRoomLegend}</div>
                  <div className="text-[#f3ece0]">{save.defeatedBosses.length}/30</div>
                </div>
                <div>
                  <div className="text-[#8e8373]">{w.roomsFound}</div>
                  <div className="text-[#f3ece0]">{save.discoveredRooms.length}/{WORLD_ROOMS.length}</div>
                </div>
                <div>
                  <div className="text-[#8e8373]">{w.shrinesLit}</div>
                  <div className="text-[#f3ece0]">{save.discoveredShrines.length}/{SHRINES.length}</div>
                </div>
                <div>
                  <div className="text-[#8e8373]">{w.secrets}</div>
                  <div className="text-[#f3ece0]">{save.brokenWalls.length}/{totalSecrets}</div>
                </div>
                <div>
                  <div className="text-[#8e8373]">{w.loreNotes}</div>
                  <div className="text-[#f3ece0]">{save.readLore.length}/{totalLore}</div>
                </div>
                <div>
                  <div className="text-[#8e8373]">{w.playTime}</div>
                  <div className="text-[#f3ece0]">{formatTime(save.playTimeSec)}</div>
                </div>
              </div>

              {save.unlockedKeys.length > 0 && (
                <div className="pt-2 border-t border-[#2d2722]">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#e8c682] mb-1.5">
                    <Key className="h-3.5 w-3.5" />
                    <span>{w.keysFound}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {save.unlockedKeys.map((k) => (
                      <span key={k} className="px-2 py-0.5 text-[11px] border border-[#6e5633] bg-[#1e1710] text-[#f0d8a8]">
                        {getKeyLabel(lang, k)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[#2d2722] flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#bfb3a0]">
                  <span>{formatStr(e.nailMastery, { lvl: save.nailLevel })}</span>
                  {save.ngPlusCycle > 0 && (
                    <span className="text-[#f5c784]">
                      {formatStr(e.ngPlusCycleLabel, { n: save.ngPlusCycle })}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onOpenBossRush}
                  className="min-h-[38px] w-full obsidian-btn-secondary text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  <Swords className="h-3.5 w-3.5 text-[#f5c784]" />
                  <span>{e.bossRushBtn}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CHARMS & NOTCHES */}
        {tab === 'charms' && (
          <CharmsLoadoutPanel save={save} lang={lang} onToggleCharm={onToggleCharm} />
        )}

        {/* SKILL TREE & ARTS */}
        {tab === 'skills' && (
          <SkillTreePanel
            save={save}
            lang={lang}
            onUnlockNode={onUnlockSkillNode}
            onBuySkillPoint={onBuySkillPoint}
          />
        )}

        {/* RELICS & PERKS */}
        {tab === 'relics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold text-[#e6dfd4]">{t.equipRelic}</h2>
                <span className="text-xs text-[#9c9284]">{t.oneActive}</span>
              </div>
              {RELICS.map((relic) => {
                const unlocked =
                  !relic.unlockedBy ||
                  save.defeatedBosses.includes(relic.unlockedBy) ||
                  Boolean(save.unlockedRelics?.includes(relic.id));
                const active = save.equippedRelic === relic.id;
                const info = getRelicText(lang, relic.id);
                return (
                  <button
                    key={relic.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onEquipRelic(relic.id)}
                    className={`p-3.5 text-start border transition-colors flex items-start justify-between gap-3 ${
                      active
                        ? 'border-[#d99b4c] bg-[#1e1812]'
                        : unlocked
                          ? 'border-[#332d26] bg-[#141210] hover:border-[#6e604f]'
                          : 'border-[#211d19] bg-[#100e0d] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 text-[#c99a45] shrink-0" />
                        <span className="text-sm font-medium text-[#efe8dc] truncate">{info.name}</span>
                      </div>
                      <p className="text-xs text-[#918779] mt-1">{info.effect}</p>
                    </div>
                    {active && <span className="text-xs text-[#f5b971] shrink-0">{t.active}</span>}
                    {!unlocked && <Lock className="h-4 w-4 text-[#736a60] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold text-[#e6dfd4]">{w.perksTitle}</h2>
                <span className="text-xs font-mono-num text-[#9c9284]">
                  {save.unlockedPerks.length}/{PERKS.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PERKS.map((perk) => {
                  const loc = getPerkText(lang, perk.id);
                  const unlocked = save.unlockedPerks.includes(perk.id);
                  const active = save.activePerks.includes(perk.id);
                  const canUnlock =
                    !unlocked &&
                    save.embers >= perk.costAsh &&
                    save.resources.cinderRelics >= perk.costRelics &&
                    save.resources.shrineOfferings >= perk.costOfferings;

                  return (
                    <div
                      key={perk.id}
                      className={`p-3.5 border flex flex-col justify-between gap-2.5 ${
                        active
                          ? 'border-[#d99b4c] bg-[#1e1812]'
                          : unlocked
                            ? 'border-[#3d342a] bg-[#141210]'
                            : 'border-[#2b241d] bg-[#100e0d]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#f0e9dd]">
                            <Sparkles className="h-3.5 w-3.5 text-[#f0974c] shrink-0" />
                            <span className="truncate">{loc.name}</span>
                          </span>
                          {active && <Check className="h-4 w-4 text-[#f5b971] shrink-0" />}
                        </div>
                        <p className="text-xs text-[#9c9284] mt-1 leading-snug">{loc.desc}</p>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onTogglePerk(perk.id)}
                          className={`min-h-[34px] text-xs font-medium border transition-colors ${
                            active
                              ? 'border-[#6e604f] bg-[#241c15] text-[#f5c784]'
                              : 'border-[#3f372e] bg-[#191512] text-[#d4cec3] hover:border-[#d99b4c]/70'
                          }`}
                        >
                          {active ? w.disablePerk : w.enablePerk}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canUnlock}
                          onClick={() => onUnlockPerk(perk.id)}
                          className={`min-h-[36px] px-2 text-[11px] font-mono-num border transition-colors ${
                            canUnlock
                              ? 'border-[#d99b4c]/80 bg-[#2b2016] text-[#f5c784] hover:bg-[#3b2b1d]'
                              : 'border-[#2a231c] text-[#6d6459] cursor-not-allowed'
                          }`}
                        >
                          {w.unlockPerk} · {perk.costAsh} {t.ash}
                          {perk.costRelics > 0 ? ` · ${perk.costRelics}R` : ''}
                          {perk.costOfferings > 0 ? ` · ${perk.costOfferings}O` : ''}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* WARDROBE (Skins & Swords) */}
        {tab === 'wardrobe' && (
          <WardrobePanel
            key="wardrobe-skins"
            save={save}
            lang={lang}
            initialMode="skins"
            onUnlockSkin={onUnlockSkin}
            onEquipSkin={onEquipSkin}
            onEquipSwordSkin={onEquipSwordSkin}
            onClaimQuest={onClaimQuest}
          />
        )}

        {/* QUESTS */}
        {tab === 'quests' && (
          <WardrobePanel
            key="wardrobe-quests"
            save={save}
            lang={lang}
            initialMode="quests"
            onUnlockSkin={onUnlockSkin}
            onEquipSkin={onEquipSkin}
            onEquipSwordSkin={onEquipSwordSkin}
            onClaimQuest={onClaimQuest}
          />
        )}

        {/* FAST TRAVEL */}
        {tab === 'travel' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#a89f91]">{w.clickShrineTravel}</p>
              <button
                type="button"
                onClick={onOpenMap}
                className="min-h-[38px] px-3.5 text-xs border border-[#d99b4c]/70 bg-[#221911] text-[#f5c784] inline-flex items-center gap-1.5"
              >
                <Compass className="h-4 w-4" />
                {w.worldMap}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SHRINES.map((s) => {
                const lit = save.discoveredShrines.includes(s.id);
                const here = s.id === activeShrineId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!lit || here}
                    onClick={() => onFastTravel(s.id)}
                    className={`p-4 text-start border transition-colors flex flex-col gap-2 ${
                      here
                        ? 'border-[#f5c784] bg-[#211911]'
                        : lit
                          ? 'border-[#4a3e31] bg-[#15120f] hover:border-[#d99b4c]'
                          : 'border-[#241e19] bg-[#100e0d] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-sm font-semibold text-[#f3ece0]">
                        {lit ? (
                          <Flame className="h-4 w-4 text-[#f5b971]" />
                        ) : (
                          <Lock className="h-4 w-4 text-[#6d6459]" />
                        )}
                        {s.name}
                      </span>
                      {here && <MapPin className="h-4 w-4 text-[#f5c784]" />}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#9c9284]">
                      <span>{getTierName(lang, s.regionTier)}</span>
                      <span className={lit ? 'text-[#f5b971]' : 'text-[#6d6459]'}>
                        {here ? w.currentLocation : lit ? w.travelHere : w.undiscovered}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* GUARDIANS & LORE */}
        {tab === 'guardians' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold text-[#e6dfd4]">
                  {w.bossRoomLegend} ({save.defeatedBosses.length}/30)
                </h2>
              </div>
              <div className="max-h-[420px] overflow-y-auto divide-y divide-[#29231d] border border-[#332d26] bg-[#141210]">
                {BOSSES.map((boss) => {
                  const slain = save.defeatedBosses.includes(boss.id);
                  const loc = getBossLocalized(lang, boss.id);
                  const best = save.bestTimes[boss.id];
                  return (
                    <div key={boss.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Skull
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: slain ? '#7bd39c' : '#5e5347' }}
                        />
                        <span className={`truncate ${slain ? 'text-[#f0e9dd]' : 'text-[#8c8173]'}`}>
                          {boss.index}. {loc.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] shrink-0 text-[#9c9284]">
                        {slain ? (best !== undefined ? formatTime(best) : t.slain) : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-2">
              <h2 className="font-display text-base font-semibold text-[#e6dfd4]">
                {w.loreNotes} ({readLoreEntries.length}/{totalLore})
              </h2>
              {readLoreEntries.length === 0 ? (
                <div className="p-5 border border-[#2e2822] bg-[#12100d] text-xs text-[#8f8476] text-center">
                  {w.noLoreYet}
                </div>
              ) : (
                <div className="max-h-[420px] overflow-y-auto flex flex-col gap-2.5">
                  {readLoreEntries.map((entry) => (
                    <div key={entry.id} className="p-3.5 border border-[#3a3126] bg-[#14110e]">
                      <div className="flex items-center gap-1.5 text-xs font-display font-semibold text-[#e8c682]">
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        <span>{entry.title}</span>
                      </div>
                      <p className="text-[11px] text-[#9c9284] mt-0.5">{entry.roomName}</p>
                      <p className="text-xs text-[#d4cec3] mt-1.5 leading-relaxed">{entry.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div className="max-w-lg flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onOpenDifficulty}
              className="p-4 text-start border border-[#3a332b] bg-[#141210] hover:border-[#d99b4c] flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-medium text-[#f3ece0]">{w.difficulty}</div>
                <div className="text-xs text-[#9c9284] mt-0.5">{diffLoc.desc}</div>
              </div>
              <span
                className="text-xs font-mono-num shrink-0"
                style={{ color: diffCfg.badgeColor }}
              >
                {diffLoc.name}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenLanguage}
              className="p-4 text-start border border-[#3a332b] bg-[#141210] hover:border-[#d99b4c] flex items-center justify-between gap-3"
            >
              <span className="text-sm font-medium text-[#f3ece0]">{t.language}</span>
              <span className="text-xs text-[#c5b9a6]">{langMeta.nativeName}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTouch}
              className="p-4 text-start border border-[#3a332b] bg-[#141210] hover:border-[#d99b4c] flex items-center justify-between gap-3"
            >
              <span className="text-sm font-medium text-[#f3ece0]">{t.toggleTouch}</span>
              <span className="text-xs font-mono-num uppercase text-[#c5b9a6]">
                {save.showTouchControls}
              </span>
            </button>

            <div className="p-4 border border-[#3a332b] bg-[#141210] flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#f3ece0]">{v.orientation}</span>
                <span className="text-xs text-[#d99b4c]">{getOrientationLabel(lang, orientationMode)}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['auto', 'landscape', 'portrait'] as OrientationMode[]).map((mode) => {
                  const active = orientationMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSetOrientation(mode)}
                      className={`min-h-[38px] px-2 text-xs border transition-colors flex items-center justify-center gap-1.5 ${
                        active
                          ? 'border-[#d99b4c] bg-[#2a1f14] text-[#f5d29c]'
                          : 'border-[#332d26] bg-[#100e0c] text-[#b8ae9f] hover:border-[#6e604f]'
                      }`}
                    >
                      {mode === 'landscape' ? (
                        <RectangleHorizontal className="h-3.5 w-3.5 shrink-0" />
                      ) : mode === 'portrait' ? (
                        <RectangleVertical className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <RotateCw className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{getOrientationLabel(lang, mode)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-4 text-start border border-[#3a332b] bg-[#141210] hover:border-[#d99b4c] flex items-center justify-between gap-3"
            >
              <span className="text-sm font-medium text-[#f3ece0]">
                {isFullscreen ? v.exitFullscreen : v.fullscreen}
              </span>
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-[#f5c784]" />
              ) : (
                <Maximize2 className="h-4 w-4 text-[#c5b9a6]" />
              )}
            </button>
          </div>
        )}

        {/* Sticky Resume Exploring CTA */}
        <div className="fixed bottom-0 left-0 right-0 p-3.5 pb-safe bg-gradient-to-t from-[#080706] via-[#080706]/92 to-transparent flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={onResumeWorld}
            className="pointer-events-auto w-full max-w-md min-h-[48px] px-6 obsidian-btn-primary font-display text-sm sm:text-base font-semibold tracking-[0.12em] flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Swords className="h-4 w-4 shrink-0" />
            <span>{w.resumeExploring}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
