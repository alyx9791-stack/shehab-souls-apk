import { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Flame,
  Lock,
  Sparkles,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ASH_SPELLS,
  canEquipCharm,
  canUnlockSkillNode,
  CHARMS,
  getCharmUsedNotches,
  getMaxFocus,
  MAX_CHARM_NOTCHES,
  SKILL_NODES,
} from '../game/expansions';
import {
  CharmId,
  LanguageCode,
  SaveData,
  SkillBranchId,
  SkillNodeId,
  TraversalAbilityId,
} from '../game/types';
import {
  formatStr,
  getAbilityText,
  getBranchLabel,
  getCharmText,
  getExpansionStrings,
  getResourceLabel,
  getSkillNodeText,
  getSpellText,
  getUiStrings,
} from '../i18n';

interface CharmsLoadoutPanelProps {
  save: SaveData;
  lang: LanguageCode;
  onToggleCharm: (charmId: CharmId) => void;
}

export function CharmsLoadoutPanel({ save, lang, onToggleCharm }: CharmsLoadoutPanelProps) {
  const e = getExpansionStrings(lang);
  const used = getCharmUsedNotches(save.equippedCharms);

  return (
    <div className="flex flex-col gap-4">
      {/* Notch Gauge */}
      <div className="obsidian-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm sm:text-base font-semibold tracking-wider text-[#f3ece0]">
            {e.charmsTitle}
          </h3>
          <p className="text-xs text-[#9c9284] mt-0.5">
            {save.unlockedCharms.length}/{CHARMS.length}
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <div className="flex items-center gap-2 text-xs font-mono-num">
            <span className="text-[#c5b9a6]">{e.notchesLabel}:</span>
            <span className={used > save.charmNotches ? 'text-[#e05b4f] font-semibold' : 'text-[#7ce2ff] font-semibold'}>
              {used} / {save.charmNotches}
            </span>
          </div>
          <div className="flex items-center gap-1 flex-wrap" dir="ltr">
            {Array.from({ length: MAX_CHARM_NOTCHES }).map((_, idx) => {
              const unlockedSlot = idx < save.charmNotches;
              const filled = idx < used;
              return (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rotate-45 border transition-all ${
                    !unlockedSlot
                      ? 'border-[#2f2822] bg-[#0b0908] opacity-35'
                      : filled
                        ? 'border-[#e0f8ff] bg-[#7ce2ff] shadow-[0_0_8px_rgba(124,226,255,0.65)]'
                        : 'border-[#7c6a52] bg-[#171310]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Charms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {CHARMS.map((charm) => {
          const unlocked = save.unlockedCharms.includes(charm.id);
          const equipped = save.equippedCharms.includes(charm.id);
          const canToggle = canEquipCharm(save, charm.id);
          const text = getCharmText(lang, charm.id);

          return (
            <button
              key={charm.id}
              type="button"
              disabled={!unlocked || (!equipped && !canToggle)}
              onClick={() => onToggleCharm(charm.id)}
              className={`p-3.5 text-start border transition-colors flex items-start justify-between gap-3 ${
                equipped
                  ? 'border-[#7ce2ff]/85 bg-[#121e24] shadow-[inset_0_1px_0_rgba(124,226,255,0.18)]'
                  : unlocked && canToggle
                    ? 'border-[#43392e] bg-[#14110e] hover:border-[#d99b4c]/75'
                    : unlocked
                      ? 'border-[#302921] bg-[#110f0d] opacity-75 cursor-not-allowed'
                      : 'border-[#221d18] bg-[#0d0b09] opacity-55 cursor-not-allowed'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="h-9 w-9 shrink-0 border flex items-center justify-center relative"
                  style={{
                    borderColor: unlocked ? charm.color : '#383028',
                    backgroundColor: unlocked ? `${charm.color}1e` : '#110f0c',
                  }}
                >
                  {unlocked ? (
                    <span
                      className="h-4 w-4 rotate-45 border"
                      style={{
                        backgroundColor: equipped ? charm.accent : charm.color,
                        borderColor: charm.accent,
                        boxShadow: equipped ? `0 0 12px ${charm.color}` : undefined,
                      }}
                    />
                  ) : (
                    <Lock className="h-4 w-4 text-[#6d6459]" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#f3ece0] truncate">
                      {text.name}
                    </span>
                    <span className="inline-flex items-center gap-0.5" dir="ltr">
                      {Array.from({ length: charm.cost }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-2 w-2 rotate-45 border ${
                            equipped
                              ? 'border-[#e0f8ff] bg-[#7ce2ff]'
                              : 'border-[#9c8c77] bg-[#2a241d]'
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                  <p className="text-xs text-[#9c9284] mt-1 leading-snug">{text.desc}</p>
                  {unlocked && !equipped && !canToggle && (
                    <p className="text-[10px] text-[#e07b6c] mt-1">{e.notchesFull}</p>
                  )}
                </div>
              </div>

              <span className="shrink-0 mt-0.5">
                {equipped ? (
                  <Check className="h-4 w-4 text-[#7ce2ff]" />
                ) : !unlocked ? (
                  <Lock className="h-3.5 w-3.5 text-[#5e554a]" />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SkillTreePanelProps {
  save: SaveData;
  lang: LanguageCode;
  onUnlockNode: (nodeId: SkillNodeId) => void;
  onBuySkillPoint: () => void;
}

export function SkillTreePanel({
  save,
  lang,
  onUnlockNode,
  onBuySkillPoint,
}: SkillTreePanelProps) {
  const t = getUiStrings(lang);
  const e = getExpansionStrings(lang);
  const branches: SkillBranchId[] = ['mobility', 'blade', 'focus'];
  const abilityList: TraversalAbilityId[] = ['double_jump', 'air_dash', 'ground_slam'];
  const canChannelXp = save.xp >= 180;

  return (
    <div className="flex flex-col gap-5">
      {/* Skill Points Header */}
      <div className="obsidian-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 border border-[#d99b4c]/65 bg-[#241b12] flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5 text-[#f5c784]" />
          </div>
          <div>
            <div className="text-xs text-[#9c9284]">{e.skillPointsLabel}</div>
            <div className="font-mono-num text-xl font-bold text-[#f5d29c]">
              {save.skillPoints}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono-num text-[#bfb3a0]">
            XP: {save.xp.toLocaleString()}
          </span>
          <button
            type="button"
            disabled={!canChannelXp}
            onClick={onBuySkillPoint}
            className={`min-h-[40px] px-3.5 text-xs font-medium border transition-colors whitespace-nowrap ${
              canChannelXp
                ? 'border-[#d99b4c]/80 bg-[#2b2016] text-[#f5c784] hover:bg-[#3b2c1d]'
                : 'border-[#2d261f] bg-[#110f0d] text-[#6d6459] cursor-not-allowed'
            }`}
          >
            {e.buySkillPoint}
          </button>
        </div>
      </div>

      {/* 3-Branch Skill Tree */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {branches.map((branch) => {
          const nodes = SKILL_NODES.filter((n) => n.branch === branch).sort(
            (a, b) => a.tier - b.tier
          );
          const BranchIcon =
            branch === 'mobility' ? Wind : branch === 'blade' ? Swords : Flame;
          const accent =
            branch === 'mobility' ? '#7ce2ff' : branch === 'blade' ? '#f5b971' : '#ff8a54';

          return (
            <div key={branch} className="obsidian-card p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#c69a52]/18">
                <span className="inline-flex items-center gap-2 font-display text-sm font-semibold tracking-wider text-[#f3ece0]">
                  <BranchIcon className="h-4 w-4 shrink-0" style={{ color: accent }} />
                  {getBranchLabel(lang, branch)}
                </span>
                <span className="text-[11px] font-mono-num text-[#9c9284]">
                  {nodes.filter((n) => save.skillNodes.includes(n.id)).length}/{nodes.length}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {nodes.map((node) => {
                  const unlocked = save.skillNodes.includes(node.id);
                  const prereqMet = !node.prereq || save.skillNodes.includes(node.prereq);
                  const affordable = canUnlockSkillNode(save, node);
                  const loc = getSkillNodeText(lang, node.id);

                  return (
                    <div
                      key={node.id}
                      className={`p-3 border transition-colors flex flex-col gap-2 ${
                        unlocked
                          ? 'border-[#d99b4c]/75 bg-[#1d1711]'
                          : prereqMet
                            ? 'border-[#3d342a] bg-[#13100d]'
                            : 'border-[#221d18] bg-[#0d0b09] opacity-65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 rotate-45 shrink-0"
                              style={{ backgroundColor: unlocked ? node.color : '#6d6459' }}
                            />
                            <span className="text-xs sm:text-sm font-semibold text-[#f3ece0] truncate">
                              {loc.name}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#9c9284] mt-1 leading-snug">{loc.desc}</p>
                        </div>
                        {unlocked && <Check className="h-4 w-4 text-[#7bd39c] shrink-0" />}
                      </div>

                      {!unlocked && (
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onUnlockNode(node.id)}
                          className={`min-h-[36px] px-2.5 text-[11px] font-mono-num border transition-colors flex items-center justify-between gap-2 ${
                            affordable
                              ? 'border-[#d99b4c]/80 bg-[#2b2016] text-[#f5c784] hover:bg-[#3c2d1e]'
                              : 'border-[#2b241d] bg-[#0f0d0b] text-[#73695e] cursor-not-allowed'
                          }`}
                        >
                          <span>{prereqMet ? `${node.spCost} SP` : e.prereqRequired}</span>
                          <span>
                            {node.ashCost} {t.ash}
                            {node.resource
                              ? ` + ${node.resource.amount} ${getResourceLabel(lang, node.resource.kind)}`
                              : ''}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Traversal & Focus Arts Reference Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="obsidian-card p-3.5 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-display font-semibold uppercase tracking-wider text-[#8bd3f2]">
            <Compass className="h-4 w-4" />
            <span>{e.abilitiesTitle}</span>
          </div>
          <div className="flex flex-col gap-2">
            {abilityList.map((ab) => {
              const has = save.unlockedAbilities.includes(ab);
              const info = getAbilityText(lang, ab);
              return (
                <div
                  key={ab}
                  className={`p-2.5 border text-xs ${
                    has
                      ? 'border-[#5a96b0]/70 bg-[#111b21] text-[#e6f4fa]'
                      : 'border-[#29231d] bg-[#0f0d0b] text-[#73695e]'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{info.name}</span>
                    {has ? <Check className="h-3.5 w-3.5 text-[#7ce2ff]" /> : <Lock className="h-3.5 w-3.5" />}
                  </div>
                  <p className="text-[11px] opacity-85 mt-0.5">{info.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="obsidian-card p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-display font-semibold uppercase tracking-wider text-[#f5b971]">
              <Zap className="h-4 w-4" />
              <span>{e.spellsTitle}</span>
            </span>
            <span className="text-[11px] font-mono-num text-[#7ce2ff]">
              {e.focusLabel}: {getMaxFocus(save)}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {ASH_SPELLS.map((sp) => {
              const has = save.unlockedSpells.includes(sp.id);
              const info = getSpellText(lang, sp.id);
              return (
                <div
                  key={sp.id}
                  className={`p-2.5 border text-xs ${
                    has
                      ? 'border-[#b58742]/65 bg-[#1b150e] text-[#f5ebd8]'
                      : 'border-[#29231d] bg-[#0f0d0b] text-[#73695e]'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold gap-2">
                    <span>{info.name}</span>
                    <span className="font-mono-num text-[10px]" style={{ color: has ? sp.color : undefined }}>
                      [{sp.hotkey}] · {sp.focusCost} {e.focusLabel}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-85 mt-0.5">{info.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface LoadoutModalProps {
  open: boolean;
  save: SaveData;
  lang: LanguageCode;
  initialTab?: 'charms' | 'skills';
  onToggleCharm: (charmId: CharmId) => void;
  onUnlockNode: (nodeId: SkillNodeId) => void;
  onBuySkillPoint: () => void;
  onClose: () => void;
}

export function LoadoutModal({
  open,
  save,
  lang,
  initialTab = 'charms',
  onToggleCharm,
  onUnlockNode,
  onBuySkillPoint,
  onClose,
}: LoadoutModalProps) {
  const t = getUiStrings(lang);
  const e = getExpansionStrings(lang);
  const [tab, setTab] = useState<'charms' | 'skills'>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/84 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] obsidian-panel animate-panel-enter flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#c69a52]/20 flex flex-wrap items-center justify-between gap-3 bg-[#14100d]/90">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('charms')}
              className={`min-h-[38px] px-3.5 text-xs sm:text-sm font-medium border transition-colors ${
                tab === 'charms'
                  ? 'border-[#7ce2ff]/80 bg-[#132129] text-[#dff6ff]'
                  : 'border-[#3a3126] bg-[#13100d] text-[#a89f91]'
              }`}
            >
              {e.loadoutTab}
            </button>
            <button
              type="button"
              onClick={() => setTab('skills')}
              className={`min-h-[38px] px-3.5 text-xs sm:text-sm font-medium border transition-colors inline-flex items-center gap-1.5 ${
                tab === 'skills'
                  ? 'border-[#d99b4c]/80 bg-[#271d13] text-[#f5d29c]'
                  : 'border-[#3a3126] bg-[#13100d] text-[#a89f91]'
              }`}
            >
              <span>{e.skillsTab}</span>
              {save.skillPoints > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono-num bg-[#d99b4c] text-[#140e08] font-bold leading-none">
                  {save.skillPoints}
                </span>
              )}
            </button>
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

        <div className="flex-1 overflow-y-auto no-scrollbar touch-auto p-4 sm:p-5">
          {tab === 'charms' ? (
            <CharmsLoadoutPanel save={save} lang={lang} onToggleCharm={onToggleCharm} />
          ) : (
            <SkillTreePanel
              save={save}
              lang={lang}
              onUnlockNode={onUnlockNode}
              onBuySkillPoint={onBuySkillPoint}
            />
          )}
        </div>
      </div>
    </div>
  );
}
