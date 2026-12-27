import { memo, useMemo } from 'react';
import { Flame, RotateCcw, Swords } from 'lucide-react';
import { BossId, LanguageCode, ShrineId } from '../game/types';
import {
  formatStr,
  getBossLocalized,
  getExpansionStrings,
  getRoomNameLocalized,
  getUiStrings,
  getWorldStrings,
} from '../i18n';

interface DefeatModalProps {
  open: boolean;
  lang: LanguageCode;
  wasBossFight: boolean;
  bossId: BossId | null;
  guiltEmbers: number | null;
  guiltXp: number | null;
  shadeLostOnLastDeath: boolean;
  bossRushActive: boolean;
  lastShrineId: ShrineId;
  checkpointRoomId?: string;
  onRespawnAtShrine: (shrineId: ShrineId) => void;
  onRespawnAtCheckpoint?: () => void;
  onRetryBossArena: () => void;
  onQuitToTitle: () => void;
}

export const DefeatModal = memo(function DefeatModal({
  open,
  lang,
  wasBossFight,
  bossId,
  guiltEmbers,
  guiltXp,
  shadeLostOnLastDeath,
  bossRushActive,
  lastShrineId,
  checkpointRoomId,
  onRespawnAtShrine,
  onRespawnAtCheckpoint,
  onRetryBossArena,
  onQuitToTitle,
}: DefeatModalProps) {
  const strings = useMemo(() => {
    const t = getUiStrings(lang);
    const w = getWorldStrings(lang);
    const e = getExpansionStrings(lang);
    const bossLoc = wasBossFight && bossId ? getBossLocalized(lang, bossId) : null;
    const cpRoomLabel = checkpointRoomId
      ? getRoomNameLocalized(lang, checkpointRoomId, checkpointRoomId)
      : '';
    return {
      banner: w.youFallenBanner,
      subtitle: bossLoc ? `${bossLoc.name} · ${bossLoc.title}` : t.youDied,
      guiltLabel:
        guiltEmbers !== null
          ? formatStr(w.guiltDropped, { n: guiltEmbers.toLocaleString() })
          : null,
      shadeLostPrev: e.shadeLostPrev,
      respawnShrine: w.respawnShrine,
      respawnCheckpoint: checkpointRoomId
        ? lang === 'ar'
          ? `نقطة الحفظ (${cpRoomLabel})`
          : `Checkpoint (${cpRoomLabel})`
        : '',
      retryBossArena: w.retryBossArena,
      quitToTitle: w.quitToTitle,
    };
  }, [lang, wasBossFight, bossId, guiltEmbers, checkpointRoomId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[88] flex items-center justify-center bg-[#070404]/90 p-4 sm:p-5">
      <div className="w-full max-w-md obsidian-panel-crimson obsidian-panel-no-blur animate-panel-enter p-5 sm:p-8 flex flex-col gap-4 sm:gap-5 text-center max-h-[92dvh] overflow-y-auto no-scrollbar">
        <div>
          <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-[0.16em] text-[#d64538]">
            {strings.banner}
          </h2>
          <p className="text-xs sm:text-sm text-[#c7b9a8] mt-1.5">{strings.subtitle}</p>
          <div className="editorial-divider mt-3" />
        </div>

        {strings.guiltLabel && (
          <div className="flex flex-col items-center justify-center gap-1 text-xs sm:text-sm font-mono-num text-[#7ce2ff] border-y border-[#3d4d57]/70 py-2.5">
            <div className="inline-flex items-center gap-2">
              <Flame className="h-4 w-4 shrink-0" />
              <span>
                {strings.guiltLabel}
                {guiltXp ? ` · ${guiltXp} XP` : ''}
              </span>
            </div>
            {shadeLostOnLastDeath && (
              <span className="text-[11px] text-[#e07b6c]">{strings.shadeLostPrev}</span>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {checkpointRoomId && onRespawnAtCheckpoint && !bossRushActive && (
            <button
              type="button"
              onClick={onRespawnAtCheckpoint}
              className="min-h-[48px] w-full border border-[#38bdf8]/75 bg-[#0e2230] hover:bg-[#133044] text-[#e0f2fe] font-display text-sm font-semibold tracking-[0.1em] flex items-center justify-center gap-2 transition-colors px-3"
            >
              <Flame className="h-4 w-4 shrink-0 text-[#7dd3fc]" />
              <span className="truncate">{strings.respawnCheckpoint}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onRespawnAtShrine(lastShrineId)}
            className="min-h-[48px] w-full obsidian-btn-primary font-display text-sm font-semibold tracking-[0.12em] flex items-center justify-center gap-2"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            {strings.respawnShrine}
          </button>
          {wasBossFight && !bossRushActive && (
            <button
              type="button"
              onClick={onRetryBossArena}
              className="min-h-[46px] w-full obsidian-btn-secondary font-display text-sm font-semibold tracking-[0.1em] flex items-center justify-center gap-2"
            >
              <Swords className="h-4 w-4 shrink-0" />
              {strings.retryBossArena}
            </button>
          )}
          <button
            type="button"
            onClick={onQuitToTitle}
            className="min-h-[42px] w-full obsidian-btn-ghost obsidian-panel-no-blur text-sm"
          >
            {strings.quitToTitle}
          </button>
        </div>
      </div>
    </div>
  );
});
