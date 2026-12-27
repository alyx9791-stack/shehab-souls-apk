import { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Flame,
  Hammer,
  ScrollText,
  ShoppingBag,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  getNailForgeDamageMult,
  getNpcQuestStatus,
  MAX_NAIL_LEVEL,
  MERCHANT_WARES,
  NAIL_FORGE_STEPS,
  WORLD_NPCS,
} from '../game/expansions';
import { LanguageCode, NpcId, SaveData } from '../game/types';
import {
  formatStr,
  getCharmText,
  getExpansionStrings,
  getNpcText,
  getProgressionStrings,
  getResourceLabel,
  getSpellText,
  getUiStrings,
} from '../i18n';

interface NpcDialogueModalProps {
  open: boolean;
  npcId: NpcId | null;
  save: SaveData;
  lang: LanguageCode;
  onForgeNail: () => void;
  onBuyWare: (wareId: string) => void;
  onClaimNpcQuest: (npcId: NpcId) => void;
  onClose: () => void;
}

export function NpcDialogueModal({
  open,
  npcId,
  save,
  lang,
  onForgeNail,
  onBuyWare,
  onClaimNpcQuest,
  onClose,
}: NpcDialogueModalProps) {
  const t = getUiStrings(lang);
  const e = getExpansionStrings(lang);
  const p = getProgressionStrings(lang);

  const [tab, setTab] = useState<'primary' | 'quest'>('primary');
  const [lineIndex, setLineIndex] = useState<number>(0);

  useEffect(() => {
    if (!open || !npcId) return;
    setTab(npcId === 'vorr' || npcId === 'mirel' ? 'primary' : 'quest');
    setLineIndex(0);
  }, [open, npcId]);

  if (!open || !npcId) return null;

  const npcDef = WORLD_NPCS.find((n) => n.id === npcId) ?? WORLD_NPCS[0];
  const npcText = getNpcText(lang, npcId);
  const questStatus = getNpcQuestStatus(save, npcId);
  const nextForge = NAIL_FORGE_STEPS.find((s) => s.level === save.nailLevel + 1);
  const currentDmgMult = getNailForgeDamageMult(save.nailLevel);
  const canAffordForge = Boolean(
    nextForge &&
      save.embers >= nextForge.ashCost &&
      save.resources.ironShards >= nextForge.ironCost &&
      save.resources.cinderRelics >= nextForge.relicCost &&
      save.resources.shrineOfferings >= nextForge.offeringCost
  );

  const RoleIcon =
    npcDef.role === 'blacksmith'
      ? Hammer
      : npcDef.role === 'merchant'
        ? ShoppingBag
        : npcDef.role === 'keeper'
          ? Flame
          : ScrollText;

  return (
    <div
      className="fixed inset-0 z-[88] flex items-center justify-center bg-black/84 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] obsidian-panel animate-panel-enter flex flex-col overflow-hidden"
        onClick={(ev) => ev.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#c69a52]/20 bg-[#14100d]/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-11 w-11 border flex items-center justify-center shrink-0"
              style={{
                borderColor: npcDef.accentColor,
                backgroundColor: `${npcDef.cloakColor}aa`,
              }}
            >
              <RoleIcon className="h-5 w-5" style={{ color: npcDef.accentColor }} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold tracking-wider text-[#f5efe4] truncate">
                {npcText.name}
              </h2>
              <p className="text-xs text-[#a89f91] truncate">
                {npcText.role} · {save.embers.toLocaleString()} {t.ash}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center obsidian-btn-ghost shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lore Dialogue Box */}
        <div className="px-4 sm:px-5 py-3 bg-[#0f0c0a] border-b border-[#2b241d] flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#e0d6c6] italic leading-relaxed">
            “{npcText.lines[lineIndex % npcText.lines.length]}”
          </p>
          {npcText.lines.length > 1 && (
            <button
              type="button"
              onClick={() => setLineIndex((prev) => (prev + 1) % npcText.lines.length)}
              className="shrink-0 min-h-[34px] px-2.5 text-[11px] obsidian-btn-ghost whitespace-nowrap"
            >
              {e.talkPrompt}
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-5 pt-3 flex items-center gap-2 border-b border-[#261f19]">
          {(npcId === 'vorr' || npcId === 'mirel') && (
            <button
              type="button"
              onClick={() => setTab('primary')}
              className={`min-h-[36px] px-3.5 text-xs font-medium border-b-2 transition-colors ${
                tab === 'primary'
                  ? 'border-[#d99b4c] text-[#f5d29c]'
                  : 'border-transparent text-[#9c9284] hover:text-[#e6dfd4]'
              }`}
            >
              {npcId === 'vorr' ? e.forgeTab : e.shopTab}
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('quest')}
            className={`min-h-[36px] px-3.5 text-xs font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 ${
              tab === 'quest'
                ? 'border-[#d99b4c] text-[#f5d29c]'
                : 'border-transparent text-[#9c9284] hover:text-[#e6dfd4]'
            }`}
          >
            <span>{e.questTab}</span>
            {questStatus.readyToClaim && (
              <span className="h-2 w-2 rounded-full bg-[#7bd39c]" />
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar touch-auto p-4 sm:p-5 flex flex-col gap-3">
          {/* VORR: BLADE FORGING */}
          {npcId === 'vorr' && tab === 'primary' && (
            <div className="flex flex-col gap-3">
              <div className="obsidian-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-base font-semibold text-[#f5d29c]">
                    {formatStr(e.nailMastery, { lvl: save.nailLevel })} / {MAX_NAIL_LEVEL}
                  </div>
                  <p className="text-xs font-mono-num text-[#bfb3a0] mt-0.5">
                    ×{currentDmgMult.toFixed(2)} DMG
                  </p>
                </div>
                <div className="text-xs font-mono-num text-[#9ab7c9]">
                  {getResourceLabel(lang, 'ironShards')}: {save.resources.ironShards} ·{' '}
                  {getResourceLabel(lang, 'cinderRelics')}: {save.resources.cinderRelics}
                </div>
              </div>

              {nextForge ? (
                <div className="obsidian-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="text-sm font-semibold text-[#f3ece0]">
                      {e.forgeBladeBtn} → ×{nextForge.damageMult.toFixed(2)}
                    </div>
                    <div className="text-xs font-mono-num text-[#bfb3a0] flex flex-wrap gap-2">
                      <span>{nextForge.ashCost} {t.ash}</span>
                      {nextForge.ironCost > 0 && (
                        <span>· {nextForge.ironCost} {getResourceLabel(lang, 'ironShards')}</span>
                      )}
                      {nextForge.relicCost > 0 && (
                        <span>· {nextForge.relicCost} {getResourceLabel(lang, 'cinderRelics')}</span>
                      )}
                      {nextForge.offeringCost > 0 && (
                        <span>· {nextForge.offeringCost} {getResourceLabel(lang, 'shrineOfferings')}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAffordForge}
                    onClick={onForgeNail}
                    className={`min-h-[44px] px-4 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      canAffordForge
                        ? 'obsidian-btn-primary'
                        : 'border-[#2f2720] bg-[#100e0c] text-[#6d6459] cursor-not-allowed'
                    }`}
                  >
                    {e.forgeTab} +{nextForge.level}
                  </button>
                </div>
              ) : (
                <div className="p-4 border border-[#d99b4c]/50 bg-[#1a140e] text-xs text-[#f5d29c] text-center font-semibold">
                  {t.max} · +{MAX_NAIL_LEVEL}
                </div>
              )}
            </div>
          )}

          {/* MIREL: ASH MERCHANT */}
          {npcId === 'mirel' && tab === 'primary' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MERCHANT_WARES.map((ware) => {
                const alreadyOwned =
                  (ware.oneTime && save.purchasedItems.includes(ware.id)) ||
                  (ware.kind === 'charm' && ware.charmId && save.unlockedCharms.includes(ware.charmId)) ||
                  (ware.kind === 'spell' && ware.spellId && save.unlockedSpells.includes(ware.spellId));
                const canAfford =
                  !alreadyOwned &&
                  save.embers >= ware.ashCost &&
                  (!ware.resource || save.resources[ware.resource.kind] >= ware.resource.amount);

                let title = '';
                let subtitle = '';
                if (ware.kind === 'notch') {
                  title = e.notchesLabel + ' +1';
                  subtitle = `${save.charmNotches}/10`;
                } else if (ware.kind === 'charm' && ware.charmId) {
                  const c = getCharmText(lang, ware.charmId);
                  title = c.name;
                  subtitle = c.desc;
                } else if (ware.kind === 'spell' && ware.spellId) {
                  const sp = getSpellText(lang, ware.spellId);
                  title = sp.name;
                  subtitle = sp.desc;
                } else if (ware.kind === 'skill_point') {
                  title = `${e.skillPointsLabel} +1`;
                  subtitle = e.skillsTab;
                } else {
                  title = `${p.skinTokens} +1`;
                  subtitle = p.wardrobe;
                }

                return (
                  <div
                    key={ware.id}
                    className={`p-3 border flex flex-col justify-between gap-2.5 ${
                      alreadyOwned
                        ? 'border-[#29231d] bg-[#100e0c] opacity-60'
                        : 'border-[#3d342a] bg-[#14110e]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-[#f3ece0] truncate">
                          {title}
                        </span>
                        {alreadyOwned && <Check className="h-3.5 w-3.5 text-[#7bd39c] shrink-0" />}
                      </div>
                      <p className="text-[11px] text-[#9c9284] mt-1 leading-snug">{subtitle}</p>
                    </div>

                    {alreadyOwned ? (
                      <div className="text-[11px] font-mono-num text-[#7bd39c]">{e.soldOut}</div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyWare(ware.id)}
                        className={`min-h-[38px] px-2.5 text-[11px] font-mono-num border transition-colors flex items-center justify-between gap-2 ${
                          canAfford
                            ? 'border-[#d99b4c]/80 bg-[#2b2016] text-[#f5c784] hover:bg-[#3d2d1d]'
                            : 'border-[#2b241d] bg-[#0f0d0b] text-[#6d6459] cursor-not-allowed'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Coins className="h-3 w-3 shrink-0" />
                          {ware.ashCost} {t.ash}
                          {ware.resource
                            ? ` + ${ware.resource.amount} ${getResourceLabel(lang, ware.resource.kind)}`
                            : ''}
                        </span>
                        <span>{e.buyBtn}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* OATH / QUEST TAB (ALL 4 NPCs) */}
          {tab === 'quest' && (
            <div className="obsidian-card p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-[#f5c784]" />
                    <h3 className="font-display text-sm sm:text-base font-semibold text-[#f3ece0]">
                      {npcText.questTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-[#bfb3a0] mt-1 leading-relaxed">{npcText.questDesc}</p>
                </div>
                <span className="font-mono-num text-xs text-[#f5c784] shrink-0">
                  {questStatus.progressLabel}
                </span>
              </div>

              {questStatus.completed ? (
                <div className="p-3 border border-[#52a373]/60 bg-[#112118] text-xs text-[#9ce0b8] flex items-center justify-center gap-2 font-semibold">
                  <Check className="h-4 w-4" />
                  <span>{e.questCompleted}</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!questStatus.readyToClaim}
                  onClick={() => onClaimNpcQuest(npcId)}
                  className={`min-h-[44px] w-full text-xs sm:text-sm font-semibold border transition-colors flex items-center justify-center gap-2 ${
                    questStatus.readyToClaim
                      ? 'obsidian-btn-primary'
                      : 'border-[#2f2720] bg-[#100e0c] text-[#73695e] cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {questStatus.readyToClaim ? e.claimNpcQuest : e.questInProgress}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
