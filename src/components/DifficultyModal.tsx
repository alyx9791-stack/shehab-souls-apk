import { useState } from 'react';
import { AlertTriangle, Check, Flame, Shield, Skull, Swords, X } from 'lucide-react';
import { DIFFICULTY_LIST, isDifficultyLower } from '../game/difficulty';
import { DifficultyId, LanguageCode } from '../game/types';
import { getDifficultyText, getUiStrings, getWorldStrings } from '../i18n';

interface DifficultyModalProps {
  open: boolean;
  mode: 'new_game' | 'change';
  currentDifficulty: DifficultyId;
  startingDifficulty?: DifficultyId;
  difficultyLockedDown?: boolean;
  lang: LanguageCode;
  onConfirm: (id: DifficultyId) => void;
  onClose: () => void;
}

export function DifficultyModal({
  open,
  mode,
  currentDifficulty,
  startingDifficulty,
  difficultyLockedDown,
  lang,
  onConfirm,
  onClose,
}: DifficultyModalProps) {
  const [selected, setSelected] = useState<DifficultyId>(currentDifficulty);

  if (!open) return null;

  const t = getUiStrings(lang);
  const w = getWorldStrings(lang);

  const willForfeitBadge =
    mode === 'change' &&
    !difficultyLockedDown &&
    startingDifficulty !== undefined &&
    isDifficultyLower(selected, startingDifficulty);

  const getIcon = (id: DifficultyId) => {
    switch (id) {
      case 'pilgrim':
        return <Flame className="h-5 w-5" />;
      case 'penitent':
        return <Shield className="h-5 w-5" />;
      case 'zealot':
        return <Swords className="h-5 w-5" />;
      case 'torment':
        return <Skull className="h-5 w-5" />;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-6">
      <div className="relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto obsidian-panel animate-panel-enter flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-[#120f0c]/95 border-b border-[#c69a52]/20 backdrop-blur-md">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-2xl font-semibold tracking-[0.12em] text-[#f3ece0] truncate">
              {mode === 'new_game' ? w.selectDifficulty : w.difficulty}
            </h2>
            {mode === 'change' && difficultyLockedDown && (
              <p className="text-[11px] text-[#c97b63] mt-0.5">{w.badgeLost}</p>
            )}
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

        {/* Difficulty Cards */}
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DIFFICULTY_LIST.map((cfg) => {
            const loc = getDifficultyText(lang, cfg.id);
            const active = selected === cfg.id;
            const isCurrent = mode === 'change' && currentDifficulty === cfg.id;

            return (
              <button
                key={cfg.id}
                type="button"
                onClick={() => setSelected(cfg.id)}
                className={`text-start p-4 flex flex-col justify-between gap-3 ${
                  active
                    ? 'border bg-[#211a14]/90 shadow-[0_10px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(245,210,156,0.1)]'
                    : 'obsidian-card'
                }`}
                style={active ? { borderColor: cfg.badgeColor } : undefined}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span style={{ color: cfg.badgeColor }} className="shrink-0">
                        {getIcon(cfg.id)}
                      </span>
                      <span className="font-display text-base font-semibold tracking-wide text-[#f3ece0] truncate">
                        {loc.name}
                      </span>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] font-mono-num uppercase tracking-wider text-[#b8ae9f] shrink-0">
                        {t.active}
                      </span>
                    )}
                    {active && !isCurrent && (
                      <Check className="h-4 w-4 shrink-0" style={{ color: cfg.badgeColor }} />
                    )}
                  </div>
                  <p className="text-xs text-[#b5aa99] leading-relaxed">{loc.desc}</p>
                </div>

                {/* Compact Stat Matrix */}
                <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 pt-2.5 border-t border-[#c69a52]/14 text-[10px] sm:text-[11px] font-mono-num">
                  <div>
                    <div className="text-[#8e8373]">{w.enemyHpLabel}</div>
                    <div className="text-[#e6dfd4]">{Math.round(cfg.hpMult * 100)}%</div>
                  </div>
                  <div>
                    <div className="text-[#8e8373]">{w.enemyDmgLabel}</div>
                    <div className="text-[#e6dfd4]">{Math.round(cfg.damageMult * 100)}%</div>
                  </div>
                  <div>
                    <div className="text-[#8e8373]">{w.telegraphLabel}</div>
                    <div className="text-[#e6dfd4]">{Math.round(cfg.telegraphMult * 100)}%</div>
                  </div>
                  <div>
                    <div className="text-[#8e8373]">{w.dropRateLabel}</div>
                    <div style={{ color: cfg.badgeColor }}>{Math.round(cfg.dropMult * 100)}%</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-[#8e8373]">{w.deathLossLabel}</div>
                    <div className="text-[#e6dfd4]">
                      {cfg.deathAshLossPct <= 0 ? w.deathLossNone : `${Math.round(cfg.deathAshLossPct * 100)}%`}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Badge-Lock Warning */}
        {willForfeitBadge && (
          <div className="mx-4 sm:mx-5 mb-3 px-3.5 py-2.5 border border-[#a8422d]/70 bg-[#291512]/90 flex items-start gap-2.5 text-xs text-[#f2b8a8]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#f08365]" />
            <span>{w.badgeLockedWarn}</span>
          </div>
        )}

        {/* Footer CTA */}
        <div className="sticky bottom-0 flex items-center justify-end gap-2.5 px-5 py-3.5 bg-[#120f0c]/95 border-t border-[#c69a52]/20 backdrop-blur-md">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 text-xs sm:text-sm obsidian-btn-ghost"
          >
            {w.cancel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selected)}
            className="min-h-[42px] px-6 text-xs sm:text-sm font-display font-semibold tracking-[0.1em] obsidian-btn-primary"
          >
            {mode === 'new_game' ? w.startPilgrimage : t.active}
          </button>
        </div>
      </div>
    </div>
  );
}
