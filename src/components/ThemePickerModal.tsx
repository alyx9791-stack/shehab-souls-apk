import { Check, Palette, X } from 'lucide-react';
import { UI_THEMES, UiThemeId, getUiThemeById } from '../game/themes';
import { LanguageCode } from '../game/types';

interface ThemePickerModalProps {
  open: boolean;
  currentTheme?: string;
  lang: LanguageCode;
  onSelectTheme: (themeId: UiThemeId) => void;
  onClose: () => void;
}

export function ThemePickerModal({
  open,
  currentTheme,
  lang,
  onSelectTheme,
  onClose,
}: ThemePickerModalProps) {
  if (!open) return null;
  const activeId = getUiThemeById(currentTheme).id;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-4 select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'اختر الثيم' : 'Select Theme'}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col obsidian-panel animate-panel-enter overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-[var(--theme-border)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Palette className="h-4 w-4 text-[var(--theme-accent-bright)] shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-semibold tracking-wider text-[#f5efe4] truncate">
              {lang === 'ar'
                ? `ثيمات القلعة (${UI_THEMES.length} ثيماً)`
                : `Citadel Color Themes (${UI_THEMES.length})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            className="flex h-8 w-8 items-center justify-center obsidian-btn-ghost shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto touch-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {UI_THEMES.map((theme) => {
              const isActive = theme.id === activeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  className={`p-2.5 text-start border transition-all flex flex-col gap-2 ${
                    isActive
                      ? 'border-[var(--theme-border-strong)] bg-white/10 shadow-[0_0_16px_var(--theme-btn-pri-glow)]'
                      : 'obsidian-card hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <div className="flex items-center gap-1">
                      {theme.swatch.map((hex, i) => (
                        <span
                          key={`${theme.id}-${i}`}
                          className="h-3.5 w-3.5 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {isActive && (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: theme.swatch[2] }}
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#f5efe4] truncate">
                      {lang === 'ar' ? theme.nameAr : theme.nameEn}
                    </p>
                    <p className="text-[10px] text-[#a89d8e] truncate">
                      {lang === 'ar' ? theme.nameEn : theme.nameAr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
