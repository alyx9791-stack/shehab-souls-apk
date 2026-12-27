import { Crown, Flame, RotateCcw, Swords, Timer, Trophy, X } from 'lucide-react';
import { BOSS_TIERS } from '../game/bosses';
import { BossTierId, LanguageCode, SaveData } from '../game/types';
import { formatStr, getExpansionStrings, getTierName, getUiStrings } from '../i18n';

function formatStopwatch(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const tenths = Math.floor((sec * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
}

interface BossRushModalProps {
  open: boolean;
  save: SaveData;
  lang: LanguageCode;
  onStartRush: (mode: 'full' | 'tier', tier?: BossTierId) => void;
  onClose: () => void;
}

export function BossRushModal({
  open,
  save,
  lang,
  onStartRush,
  onClose,
}: BossRushModalProps) {
  const t = getUiStrings(lang);
  const e = getExpansionStrings(lang);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/84 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[92dvh] obsidian-panel animate-panel-enter flex flex-col overflow-hidden"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#c69a52]/20 bg-[#14100d]/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="h-5 w-5 text-[#f5c784] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold tracking-wider text-[#f5efe4] truncate">
                {e.bossRushTitle}
              </h2>
              <p className="text-[11px] text-[#a89f91] truncate">
                {e.bossRushBest}:{' '}
                {save.bossRushBestSec !== undefined ? formatStopwatch(save.bossRushBestSec) : '—'} ·{' '}
                ×{save.bossRushCompletedCount}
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

        <div className="flex-1 overflow-y-auto no-scrollbar touch-auto p-4 sm:p-5 flex flex-col gap-4">
          <p className="text-xs sm:text-sm text-[#c5b9a6] leading-relaxed">
            {e.bossRushSubtitle}
          </p>

          <button
            type="button"
            onClick={() => onStartRush('full')}
            className="min-h-[54px] w-full px-5 obsidian-btn-primary font-display text-sm sm:text-base font-semibold tracking-[0.12em] flex items-center justify-between gap-3"
          >
            <span className="inline-flex items-center gap-2.5">
              <Crown className="h-5 w-5 shrink-0" />
              <span>{e.bossRushFull}</span>
            </span>
            <span className="text-xs font-mono-num opacity-85">30</span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {BOSS_TIERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => onStartRush('tier', tier.id)}
                className="p-3.5 text-start border border-[#3d342a] bg-[#14110e] hover:border-[#d99b4c] transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-mono-num" style={{ color: tier.accentHex }}>
                    {formatStr(e.bossRushTier, { tier: tier.numeral })}
                  </div>
                  <div className="text-sm font-semibold text-[#f3ece0] truncate mt-0.5">
                    {getTierName(lang, tier.id)}
                  </div>
                </div>
                <Swords className="h-4 w-4 text-[#d99b4c] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface BossRushVictoryModalProps {
  open: boolean;
  elapsedSec: number;
  mode: 'full' | 'tier';
  tier?: BossTierId;
  ashReward: number;
  xpReward: number;
  bestSec?: number;
  lang: LanguageCode;
  onRematch: () => void;
  onReturnWorld: () => void;
}

export function BossRushVictoryModal({
  open,
  elapsedSec,
  mode,
  tier,
  ashReward,
  xpReward,
  bestSec,
  lang,
  onRematch,
  onReturnWorld,
}: BossRushVictoryModalProps) {
  const t = getUiStrings(lang);
  const e = getExpansionStrings(lang);
  const w = { returnBtn: lang === 'ar' ? 'العودة للعالم' : 'Return to World' };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/86 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto touch-auto obsidian-panel animate-panel-enter p-5 sm:p-7 flex flex-col gap-4 text-center">
        <div className="flex flex-col items-center gap-2">
          <Trophy className="h-9 w-9 text-[#f5d29c]" />
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.14em] text-[#f5d896]">
            {e.bossRushVictoryTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#c5b9a6]">{e.bossRushVictorySub}</p>
          <p className="text-xs font-mono-num text-[#d99b4c]">
            {mode === 'tier' && tier
              ? `${getTierName(lang, tier)} (5)`
              : `${e.bossRushFull} (30)`}
          </p>
        </div>

        <div className="editorial-divider" />

        <div className="grid grid-cols-3 gap-3 font-mono-num">
          <div>
            <p className="text-[11px] text-[#918779] flex items-center justify-center gap-1">
              <Timer className="h-3 w-3" />
              {e.bossRushBest}
            </p>
            <p className="text-sm sm:text-base text-[#f5efe4] mt-0.5">
              {formatStopwatch(elapsedSec)}
            </p>
            {bestSec !== undefined && (
              <p className="text-[10px] text-[#9c9284]">
                PB {formatStopwatch(bestSec)}
              </p>
            )}
          </div>
          <div>
            <p className="text-[11px] text-[#918779]">{t.ash}</p>
            <p className="text-sm sm:text-base text-[#f5b971] mt-0.5">+{ashReward}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#918779]">XP</p>
            <p className="text-sm sm:text-base text-[#7ce2ff] mt-0.5">+{xpReward}</p>
          </div>
        </div>

        <div className="editorial-divider" />

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRematch}
            className="min-h-[48px] w-full obsidian-btn-primary font-display text-sm font-semibold tracking-[0.12em] flex items-center justify-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            {t.fightAgain}
          </button>
          <button
            type="button"
            onClick={onReturnWorld}
            className="min-h-[44px] w-full obsidian-btn-ghost text-sm"
          >
            {w.returnBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

interface NgPlusModalProps {
  open: boolean;
  nextCycle: number;
  lang: LanguageCode;
  onConfirm: () => void;
  onClose: () => void;
}

export function NgPlusModal({
  open,
  nextCycle,
  lang,
  onConfirm,
  onClose,
}: NgPlusModalProps) {
  const t = getUiStrings(lang);
  const e = getExpansionStrings(lang);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/84 backdrop-blur-sm p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto touch-auto obsidian-panel animate-panel-enter p-5 sm:p-6 flex flex-col gap-4 text-center"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="flex flex-col items-center gap-2">
          <Flame className="h-8 w-8 text-[#f5b971]" />
          <h3 className="font-display text-xl font-semibold tracking-wider text-[#f5d896]">
            {formatStr(e.ngPlusTitle, { n: nextCycle })}
          </h3>
        </div>

        <p className="text-xs sm:text-sm text-[#c5b9a6] leading-relaxed">{e.ngPlusDesc}</p>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] obsidian-btn-ghost text-xs sm:text-sm"
          >
            {t.close}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] obsidian-btn-primary text-xs sm:text-sm font-semibold"
          >
            {formatStr(e.ngPlusConfirm, { n: nextCycle })}
          </button>
        </div>
      </div>
    </div>
  );
}
