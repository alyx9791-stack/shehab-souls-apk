import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowBigUp, CornerDownLeft, Delete, RotateCcw, Space } from 'lucide-react';
import { LanguageCode } from '../game/types';

const ROW_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;
const ROW_TOP = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'] as const;
const ROW_MID = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'] as const;
const ROW_BOT = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'] as const;

export interface InGameKeyboardProps {
  lang: LanguageCode;
  value: string;
  onChange: (next: string) => void;
  onSubmit?: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
  maxLength?: number;
  forceUppercase?: boolean;
  defaultUppercase?: boolean;
  allowCaseToggle?: boolean;
  showSpace?: boolean;
  compact?: boolean;
  sanitize?: (raw: string) => string;
  className?: string;
}

export function InGameKeyboard({
  lang,
  value,
  onChange,
  onSubmit,
  submitLabel,
  submitDisabled = false,
  maxLength,
  forceUppercase = false,
  defaultUppercase = false,
  allowCaseToggle = false,
  showSpace = false,
  compact = false,
  sanitize,
  className = '',
}: InGameKeyboardProps) {
  const [uppercase, setUppercase] = useState(forceUppercase || defaultUppercase);
  const [rippleKey, setRippleKey] = useState<{ id: string; seq: number } | null>(null);
  const rippleTimerRef = useRef<number | null>(null);
  const rippleSeqRef = useRef(0);
  const isUpper = forceUppercase ? true : uppercase;
  const isAr = lang === 'ar';

  useEffect(() => {
    return () => {
      if (rippleTimerRef.current !== null) window.clearTimeout(rippleTimerRef.current);
    };
  }, []);

  const triggerRipple = useCallback((id: string) => {
    rippleSeqRef.current += 1;
    setRippleKey({ id, seq: rippleSeqRef.current });
    if (rippleTimerRef.current !== null) window.clearTimeout(rippleTimerRef.current);
    rippleTimerRef.current = window.setTimeout(() => setRippleKey(null), 340);
  }, []);

  const applyValue = (raw: string) => {
    let next = sanitize ? sanitize(raw) : raw;
    if (forceUppercase) next = next.toUpperCase();
    if (typeof maxLength === 'number' && maxLength > 0) {
      next = next.slice(0, maxLength);
    }
    onChange(next);
  };

  const pressChar = (ch: string) => {
    triggerRipple(ch);
    if (typeof maxLength === 'number' && maxLength > 0 && value.length >= maxLength) return;
    const out = /[A-Z]/.test(ch) ? (isUpper ? ch : ch.toLowerCase()) : ch;
    applyValue(value + out);
  };

  const pressBackspace = () => {
    triggerRipple('BACKSPACE');
    if (!value.length) return;
    applyValue(value.slice(0, -1));
  };

  const pressClear = () => {
    triggerRipple('CLEAR');
    if (!value.length) return;
    applyValue('');
  };

  const keyHeight = compact
    ? 'h-[clamp(25px,7.8dvh,36px)]'
    : 'h-[clamp(30px,8.8dvh,42px)]';

  const keyText = compact
    ? 'text-[clamp(11px,2.2vw,13px)]'
    : 'text-[clamp(12px,2.4vw,14px)]';

  const renderRipple = (id: string) =>
    rippleKey && rippleKey.id === id ? (
      <span key={rippleKey.seq} aria-hidden="true" className="liquid-glass-ripple" />
    ) : null;

  const renderCharKey = (raw: string, isDigit = false) => {
    const label = /[A-Z]/.test(raw) ? (isUpper ? raw : raw.toLowerCase()) : raw;
    return (
      <button
        key={`${isDigit ? 'd' : 'c'}-${raw}`}
        type="button"
        tabIndex={-1}
        aria-label={label}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          pressChar(raw);
        }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`liquid-glass-key ${keyHeight} ${keyText} min-w-0 w-full rounded-[7px] ${
          isDigit ? 'font-mono-num' : 'font-sans'
        } font-semibold leading-none tracking-normal flex items-center justify-center select-none touch-manipulation`}
      >
        <span className="relative z-10 leading-none">{label}</span>
        {renderRipple(raw)}
      </button>
    );
  };

  const showShift = allowCaseToggle && !forceUppercase;
  const botGridStyle: CSSProperties = showShift
    ? { gridTemplateColumns: 'minmax(40px, 1.35fr) repeat(7, minmax(0, 1fr)) minmax(44px, 1.45fr)' }
    : { gridTemplateColumns: 'minmax(20px, 0.5fr) repeat(7, minmax(0, 1fr)) minmax(46px, 1.5fr)' };

  return (
    <div
      dir="ltr"
      role="group"
      aria-label={isAr ? 'لوحة مفاتيح داخل اللعبة' : 'In-game keyboard'}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`liquid-glass-kb w-full rounded-xl p-1.5 sm:p-2 flex flex-col gap-[4px] sm:gap-1.5 select-none ${className}`}
    >
      {/* Row 1: Strict 10-column digits 1 2 3 4 5 6 7 8 9 0 */}
      <div className="relative z-10 grid grid-cols-10 gap-[3px] sm:gap-1.5 w-full">
        {ROW_DIGITS.map((d) => renderCharKey(d, true))}
      </div>

      {/* Row 2: Strict 10-column Q-P */}
      <div className="relative z-10 grid grid-cols-10 gap-[3px] sm:gap-1.5 w-full">
        {ROW_TOP.map((ch) => renderCharKey(ch))}
      </div>

      {/* Row 3: Centered 9-column A-L */}
      <div className="relative z-10 grid grid-cols-9 gap-[3px] sm:gap-1.5 w-full px-[3.5%]">
        {ROW_MID.map((ch) => renderCharKey(ch))}
      </div>

      {/* Row 4: Shift (or visual spacer) + 7 full-width Z-M keys + Backspace */}
      <div className="relative z-10 grid gap-[3px] sm:gap-1.5 w-full" style={botGridStyle}>
        {showShift ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={isAr ? 'تبديل حالة الأحرف' : 'Toggle letter case'}
            aria-pressed={isUpper}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              triggerRipple('SHIFT');
              setUppercase((v) => !v);
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`liquid-glass-key ${
              isUpper ? 'liquid-glass-key-primary' : 'liquid-glass-key-special'
            } ${keyHeight} min-w-0 w-full rounded-[7px] flex items-center justify-center touch-manipulation`}
          >
            <ArrowBigUp className={`relative z-10 h-4 w-4 ${isUpper ? 'fill-current' : ''}`} />
            {renderRipple('SHIFT')}
          </button>
        ) : (
          <div aria-hidden="true" />
        )}

        {ROW_BOT.map((ch) => renderCharKey(ch))}

        <button
          type="button"
          tabIndex={-1}
          aria-label={isAr ? 'حذف حرف' : 'Backspace'}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            pressBackspace();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className={`liquid-glass-key liquid-glass-key-special ${keyHeight} min-w-0 w-full rounded-[7px] flex items-center justify-center touch-manipulation`}
        >
          <Delete className="relative z-10 h-4 w-4" />
          {renderRipple('BACKSPACE')}
        </button>
      </div>

      {/* Row 5: Clear (+ optional Space) + Join/Submit (fires onClick so modal swaps never ghost-close!) */}
      <div className="relative z-10 flex items-center gap-[4px] sm:gap-1.5 w-full pt-[1px]">
        <button
          type="button"
          tabIndex={-1}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            pressClear();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className={`liquid-glass-key liquid-glass-key-special ${keyHeight} px-3 sm:px-4 rounded-[7px] text-[10px] sm:text-[11px] font-semibold tracking-wider inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 touch-manipulation`}
        >
          <RotateCcw className="relative z-10 h-3 w-3 opacity-90 shrink-0" />
          <span className="relative z-10 leading-none">{isAr ? 'مسح' : 'CLEAR'}</span>
          {renderRipple('CLEAR')}
        </button>

        {showSpace && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={isAr ? 'مسافة' : 'Space'}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              pressChar(' ');
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`liquid-glass-key ${keyHeight} flex-1 min-w-0 rounded-[7px] inline-flex items-center justify-center touch-manipulation`}
          >
            <Space className="relative z-10 h-3.5 w-3.5 opacity-85" />
            {renderRipple(' ')}
          </button>
        )}

        {onSubmit && (
          <button
            type="button"
            tabIndex={-1}
            disabled={submitDisabled}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!submitDisabled) {
                triggerRipple('SUBMIT');
                onSubmit();
              }
            }}
            className={`liquid-glass-key liquid-glass-key-primary ${keyHeight} ${
              showSpace ? 'px-4 sm:px-5' : 'flex-1 min-w-0'
            } rounded-[7px] text-[11px] sm:text-xs font-bold tracking-[0.06em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap touch-manipulation`}
          >
            <CornerDownLeft className="relative z-10 h-3.5 w-3.5 shrink-0" />
            <span className="relative z-10 leading-none">
              {submitLabel ?? (isAr ? 'تأكيد' : 'ENTER')}
            </span>
            {renderRipple('SUBMIT')}
          </button>
        )}
      </div>
    </div>
  );
}
