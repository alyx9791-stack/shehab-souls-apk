import { useEffect, useState } from 'react';
import {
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
  CharacterSkinDef,
  CharacterSkinId,
  LanguageCode,
  QuestId,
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

export type WardrobeMode = 'skins' | 'swords' | 'quests';

interface WardrobePanelProps {
  save: SaveData;
  lang: LanguageCode;
  initialMode?: WardrobeMode;
  onUnlockSkin: (skinId: CharacterSkinId) => void;
  onEquipSkin: (skinId: CharacterSkinId) => void;
  onEquipSwordSkin: (swordId: SwordSkinId) => void;
  onClaimQuest: (questId: QuestId) => void;
}

export function WardrobePanel({
  save,
  lang,
  initialMode = 'skins',
  onUnlockSkin,
  onEquipSkin,
  onEquipSwordSkin,
  onClaimQuest,
}: WardrobePanelProps) {
  const t = getUiStrings(lang);
  const p = getProgressionStrings(lang);
  const [mode, setMode] = useState<WardrobeMode>(initialMode);
  const [noSwordPulse, setNoSwordPulse] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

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
    <div className="flex flex-col gap-3.5">
      {/* Compact Level / XP / Tokens Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 obsidian-card">
        <div className="flex-1 min-w-[190px] flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 font-mono-num text-xs">
            <span className="font-display font-semibold tracking-wide text-[#f5d29c]">
              {p.levelShort}
              {save.level}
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
          <p className="text-[11px] text-[#9c9284]">{p.levelBonusHint}</p>
        </div>

        <div className="flex items-center gap-3 font-mono-num text-xs shrink-0">
          <div className="px-2.5 py-1.5 border border-[#524330] bg-[#1c1610] text-[#f5c784] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {p.skinTokens}: <strong>{save.skinTokens}</strong>
            </span>
          </div>
          <div className="px-2.5 py-1.5 border border-[#3f372e] bg-[#181410] text-[#d4cec3]">
            {p.chestsOpened}: <strong>{save.openedChests.length}/{WORLD_CHESTS.length}</strong>
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setMode('skins')}
          className={`min-h-[36px] px-3 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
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
          className={`min-h-[36px] px-3 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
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
          onClick={() => setMode('quests')}
          className={`min-h-[36px] px-3 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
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

      {/* CHARACTER SKINS GRID (12 skins) */}
      {mode === 'skins' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {CHARACTER_SKINS.map((skin) => {
            const unlocked = save.unlockedSkins.includes(skin.id);
            const equipped = save.equippedSkin === skin.id;
            const unlockable = isCharacterSkinUnlockable(save, skin);
            return (
              <div
                key={skin.id}
                className={`p-3 border flex flex-col items-center text-center gap-2 transition-colors ${
                  equipped
                    ? 'border-[#f5c784] bg-[#211911]'
                    : unlocked
                      ? 'border-[#4a3e31] bg-[#161310]'
                      : unlockable
                        ? 'border-[#d99b4c]/70 bg-[#1a1510]'
                        : 'border-[#29231d] bg-[#100e0d] opacity-75'
                }`}
              >
                <div
                  className={`h-[72px] w-[68px] flex items-center justify-center bg-[#0c0a09] border overflow-hidden ${
                    skin.combatStyle === 'kick_gas'
                      ? 'border-[#84cc16]/60'
                      : skin.combatStyle === 'boxing'
                        ? 'border-[#f59e0b]/70'
                        : 'border-[#2d261f]'
                  }`}
                >
                  <CharacterSkinPreview skin={skin} size={68} />
                </div>
                <div className="min-w-0 w-full">
                  <div className="font-display text-xs sm:text-sm font-semibold text-[#f3ece0] truncate">
                    {getCharacterSkinName(lang, skin.id)}
                  </div>
                  <div
                    className={`text-[10px] font-mono-num mt-0.5 truncate ${
                      skin.combatStyle === 'kick_gas'
                        ? 'text-[#bef264]'
                        : skin.combatStyle === 'boxing'
                          ? 'text-[#fbbf24]'
                          : 'text-[#9c9284]'
                    }`}
                  >
                    {skin.combatStyle === 'kick_gas'
                      ? p.kickGasBadge
                      : skin.combatStyle === 'boxing'
                        ? p.boxingBadge
                        : skin.noSword
                          ? p.headbuttBadge
                          : getUnlockLabel(skin)}
                  </div>
                </div>
                {equipped ? (
                  <span className="w-full min-h-[30px] px-2 text-[11px] font-medium border border-[#d99b4c]/70 bg-[#2b2016] text-[#f5d29c] inline-flex items-center justify-center gap-1">
                    <Check className="h-3 w-3" />
                    {p.equipped}
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => onEquipSkin(skin.id)}
                    className="w-full min-h-[30px] px-2 text-[11px] font-medium border border-[#5e5142] bg-[#1d1814] hover:border-[#d99b4c] text-[#f0e9dd] transition-colors"
                  >
                    {p.equip}
                  </button>
                ) : unlockable ? (
                  <button
                    type="button"
                    onClick={() => onUnlockSkin(skin.id)}
                    className="w-full min-h-[30px] px-2 text-[11px] font-semibold border border-[#f5c784]/60 bg-[#b86724] hover:bg-[#cf772d] text-[#fbf5ec] transition-colors"
                  >
                    {p.unlock}
                  </button>
                ) : (
                  <span className="w-full min-h-[30px] px-2 text-[11px] border border-[#29231d] bg-[#12100e] text-[#736a60] inline-flex items-center justify-center gap-1">
                    <Lock className="h-3 w-3" />
                    {p.locked}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SWORD / BLADE SKINS GRID (10 blades) */}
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {SWORD_SKINS.map((sword) => {
              const unlocked = save.unlockedSwordSkins.includes(sword.id);
              const equipped = save.equippedSwordSkin === sword.id;
              const quest = sword.questId
                ? SWORD_QUESTS.find((q) => q.id === sword.questId)
                : undefined;
              const questReady = quest ? isQuestReadyToClaim(save, quest) : false;

              return (
                <div
                  key={sword.id}
                  className={`p-3 border flex flex-col items-center text-center gap-2 transition-colors ${
                    equipped
                      ? 'border-[#f5c784] bg-[#211911]'
                      : unlocked
                        ? 'border-[#4a3e31] bg-[#161310]'
                        : questReady
                          ? 'border-[#d99b4c]/75 bg-[#1b150f]'
                          : 'border-[#29231d] bg-[#100e0d] opacity-75'
                  }`}
                >
                  <div className="h-[68px] w-[68px] flex items-center justify-center bg-[#0c0a09] border border-[#2d261f]">
                    <SwordSkinPreview sword={sword} size={60} />
                  </div>
                  <div className="min-w-0 w-full">
                    <div className="font-display text-xs sm:text-sm font-semibold text-[#f3ece0] truncate">
                      {getSwordSkinName(lang, sword.id)}
                    </div>
                    <div className="text-[10px] font-mono-num text-[#c5b9a6] mt-0.5 truncate">
                      {formatStr(p.minLevel, { lvl: sword.minLevel })}
                    </div>
                    {quest && !unlocked && (
                      <div className="text-[10px] text-[#9c9284] truncate mt-0.5">
                        {getQuestTitle(lang, quest.id)}
                      </div>
                    )}
                  </div>
                  {equipped && !isNoSword ? (
                    <span className="w-full min-h-[30px] px-2 text-[11px] font-medium border border-[#d99b4c]/70 bg-[#2b2016] text-[#f5d29c] inline-flex items-center justify-center gap-1">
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
                      className={`w-full min-h-[30px] px-2 text-[11px] font-medium border transition-colors ${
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
                      className="w-full min-h-[30px] px-2 text-[11px] font-semibold border border-[#f5c784]/60 bg-[#b86724] hover:bg-[#cf772d] text-[#fbf5ec] transition-colors"
                    >
                      {p.claimReward}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setMode('quests')}
                      className="w-full min-h-[30px] px-2 text-[11px] border border-[#332c24] bg-[#14110e] text-[#9c9284] hover:text-[#e6dfd4] inline-flex items-center justify-center gap-1"
                    >
                      <Lock className="h-3 w-3" />
                      {p.quests}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BLADE & PROGRESSION QUESTS (10 quests) */}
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

                  {/* Progress Bar */}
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col obsidian-panel animate-panel-enter overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-[#c69a52]/20 bg-[#14110e]/90">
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
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 touch-auto">
          <WardrobePanel {...rest} />
        </div>
      </div>
    </div>
  );
}
