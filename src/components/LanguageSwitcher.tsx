import { Check, X } from 'lucide-react';
import { LanguageCode } from '../game/types';
import { getUiStrings, SUPPORTED_LANGUAGES } from '../i18n';

interface LanguageSwitcherModalProps {
  open: boolean;
  currentLang: LanguageCode;
  onSelect: (lang: LanguageCode) => void;
  onClose: () => void;
}

export function LanguageSwitcherModal({
  open,
  currentLang,
  onSelect,
  onClose,
}: LanguageSwitcherModalProps) {
  if (!open) return null;
  const t = getUiStrings(currentLang);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.chooseLanguage}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto obsidian-panel animate-panel-enter p-5 sm:p-6 touch-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3.5">
          <h2 className="font-display text-lg font-semibold tracking-[0.08em] text-[#f3ece0]">
            {t.chooseLanguage}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-10 w-10 items-center justify-center obsidian-btn-ghost"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="editorial-divider mb-4" />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {SUPPORTED_LANGUAGES.map((meta) => {
            const active = meta.code === currentLang;
            return (
              <button
                key={meta.code}
                type="button"
                dir={meta.dir}
                onClick={() => {
                  onSelect(meta.code);
                  onClose();
                }}
                className={`min-h-[52px] px-3.5 py-2.5 border text-start transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'border-[#d99b4c]/85 bg-[#261c12]/90 text-[#f5d29c] shadow-[inset_0_1px_0_rgba(245,210,156,0.12)]'
                    : 'obsidian-card text-[#e6dfd4]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{meta.nativeName}</p>
                  <p className="text-[11px] text-[#9b9080] truncate">
                    {meta.englishName}
                  </p>
                </div>
                {active && <Check className="h-4 w-4 text-[#d99b4c] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
