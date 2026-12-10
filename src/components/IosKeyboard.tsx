import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowBigUp, ChevronDown, Delete, Globe, Smile } from 'lucide-react';
import type { VirtualKeyAction } from '../core/keyboardUtils';
import { getPredictiveSuggestions } from '../core/keyboardUtils';

interface IosKeyboardProps {
  visible: boolean;
  currentText: string;
  returnLabel?: string;
  compact?: boolean;
  onKeyAction: (action: VirtualKeyAction) => void;
  onDismiss: () => void;
  /** Reports the rendered keyboard height (0 when hidden) so the host can float UI above it. */
  onHeightChange?: (height: number) => void;
}

type KeyboardLayer = 'letters' | 'numbers' | 'symbols' | 'emoji';

const LETTER_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const NUMBER_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
  ['.', ',', '?', '!', "'"],
];

const SYMBOL_ROWS = [
  ['[', ']', '{', '}', '#', '%', '^', '*', '+', '='],
  ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'],
  ['.', ',', '?', '!', "'"],
];

const EMOJI_LIST = [
  '😀', '😂', '🥰', '😎', '🤩', '🤔', '🙌', '👏',
  '🔥', '✨', '🚀', '💻', '📱', '⚡', '🎯', '✅',
  '💡', '🎨', '📸', '🎧', '🌍', '☕', '🫶', '❤️',
];

export const IosKeyboard: React.FC<IosKeyboardProps> = ({
  visible,
  currentText,
  returnLabel = 'Go',
  compact = false,
  onKeyAction,
  onDismiss,
  onHeightChange,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [layer, setLayer] = useState<KeyboardLayer>('letters');
  const [shiftMode, setShiftMode] = useState<'off' | 'once' | 'caps'>('off');
  const [lastShiftTap, setLastShiftTap] = useState<number>(0);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const suggestions = getPredictiveSuggestions(currentText);

  useEffect(() => {
    if (!onHeightChange) return;
    const el = sheetRef.current;
    if (!visible || !el) {
      onHeightChange(0);
      return;
    }
    const report = () => onHeightChange(el.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, onHeightChange, layer]);

  const handleShiftPress = () => {
    const now = Date.now();
    if (now - lastShiftTap < 320) {
      setShiftMode((prev) => (prev === 'caps' ? 'off' : 'caps'));
    } else {
      setShiftMode((prev) => (prev === 'off' ? 'once' : 'off'));
    }
    setLastShiftTap(now);
  };

  const handleCharPress = (rawChar: string) => {
    const isUpper = layer === 'letters' && shiftMode !== 'off';
    const finalChar = isUpper ? rawChar.toUpperCase() : rawChar;
    setPressedKey(finalChar);
    window.setTimeout(() => setPressedKey(null), 110);
    onKeyAction({ type: 'char', value: finalChar });
    if (shiftMode === 'once') {
      setShiftMode('off');
    }
  };

  const preventBlur = (e: React.MouseEvent | React.PointerEvent) => {
    e.preventDefault();
  };

  const keyHeight = compact ? 'h-8' : 'h-10';
  const rows =
    layer === 'letters'
      ? LETTER_ROWS
      : layer === 'numbers'
      ? NUMBER_ROWS
      : SYMBOL_ROWS;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={sheetRef}
          initial={{ y: '100%', opacity: 0.85 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0.85 }}
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          onMouseDown={preventBlur}
          data-testid="ios-keyboard"
          aria-label="iOS On-Screen Keyboard"
          className="absolute inset-x-0 bottom-0 z-40 w-full select-none bg-[#1c1d22] backdrop-blur-2xl border-t border-white/12 pt-1.5 pb-3 px-1.5 shadow-[0_-12px_36px_rgba(0,0,0,0.45)]"
        >
          {/* Predictive Text QuickType Bar */}
          <div className="flex items-center justify-between gap-1 px-1 pb-1.5">
            <div className="grid grid-cols-3 flex-1 divide-x divide-white/10">
              {suggestions.map((word, idx) => (
                <button
                  key={`${word}-${idx}`}
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => onKeyAction({ type: 'replace-word', value: word })}
                  className="px-2 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10 rounded transition-colors truncate"
                >
                  {word}
                </button>
              ))}
            </div>
            <button
              type="button"
              onMouseDown={preventBlur}
              onClick={onDismiss}
              aria-label="Hide keyboard"
              className="ml-1 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {layer === 'emoji' ? (
            <div className="px-1 py-1">
              <div className="grid grid-cols-8 gap-1.5 mb-2">
                {EMOJI_LIST.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onMouseDown={preventBlur}
                    onClick={() => onKeyAction({ type: 'char', value: emoji })}
                    className="h-9 rounded-lg bg-white/8 hover:bg-white/18 active:scale-95 text-lg flex items-center justify-center transition-all"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => setLayer('letters')}
                  className="px-3.5 h-9 rounded-lg bg-[#3a3c45] text-xs font-medium text-white hover:bg-[#494b55]"
                >
                  ABC
                </button>
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => onKeyAction({ type: 'space' })}
                  className="flex-1 h-9 rounded-lg bg-[#4a4c56] text-xs font-medium text-zinc-200 hover:bg-[#575965]"
                >
                  space
                </button>
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => onKeyAction({ type: 'backspace' })}
                  aria-label="Backspace"
                  className="px-3.5 h-9 rounded-lg bg-[#3a3c45] text-white hover:bg-[#494b55] flex items-center justify-center"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {/* Row 1 */}
              <div className="grid grid-cols-10 gap-1">
                {rows[0].map((ch) => {
                  const label =
                    layer === 'letters' && shiftMode !== 'off'
                      ? ch.toUpperCase()
                      : ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onMouseDown={preventBlur}
                      onClick={() => handleCharPress(ch)}
                      className={`relative ${keyHeight} rounded-[6px] bg-[#4b4d57] hover:bg-[#5b5d68] active:bg-[#6e717e] text-white text-[15px] font-normal shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center transition-colors`}
                    >
                      {pressedKey === label && (
                        <span className="absolute -top-9 left-1/2 -translate-x-1/2 w-9 h-10 rounded-lg bg-[#636673] text-white text-xl font-medium flex items-center justify-center shadow-lg pointer-events-none">
                          {label}
                        </span>
                      )}
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Row 2 */}
              <div
                className={`grid gap-1 ${
                  layer === 'letters' ? 'grid-cols-9 px-3.5' : 'grid-cols-10'
                }`}
              >
                {rows[1].map((ch) => {
                  const label =
                    layer === 'letters' && shiftMode !== 'off'
                      ? ch.toUpperCase()
                      : ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onMouseDown={preventBlur}
                      onClick={() => handleCharPress(ch)}
                      className={`relative ${keyHeight} rounded-[6px] bg-[#4b4d57] hover:bg-[#5b5d68] active:bg-[#6e717e] text-white text-[15px] font-normal shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center transition-colors`}
                    >
                      {pressedKey === label && (
                        <span className="absolute -top-9 left-1/2 -translate-x-1/2 w-9 h-10 rounded-lg bg-[#636673] text-white text-xl font-medium flex items-center justify-center shadow-lg pointer-events-none">
                          {label}
                        </span>
                      )}
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Row 3 */}
              <div className="flex items-center gap-1">
                {layer === 'letters' ? (
                  <button
                    type="button"
                    onMouseDown={preventBlur}
                    onClick={handleShiftPress}
                    aria-label={
                      shiftMode === 'caps'
                        ? 'Caps Lock On'
                        : shiftMode === 'once'
                        ? 'Shift Active'
                        : 'Shift'
                    }
                    className={`w-11 ${keyHeight} rounded-[6px] flex items-center justify-center shadow-[0_1px_0_rgba(0,0,0,0.45)] transition-colors ${
                      shiftMode !== 'off'
                        ? 'bg-zinc-100 text-zinc-900'
                        : 'bg-[#363841] text-white hover:bg-[#444650]'
                    }`}
                  >
                    <ArrowBigUp
                      className={`w-4 h-4 ${
                        shiftMode === 'caps' ? 'fill-current underline' : shiftMode === 'once' ? 'fill-current' : ''
                      }`}
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onMouseDown={preventBlur}
                    onClick={() =>
                      setLayer((prev) => (prev === 'numbers' ? 'symbols' : 'numbers'))
                    }
                    className={`w-11 ${keyHeight} rounded-[6px] bg-[#363841] hover:bg-[#444650] text-white text-xs font-medium shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center`}
                  >
                    {layer === 'numbers' ? '#+=' : '123'}
                  </button>
                )}

                <div className="flex-1 grid grid-flow-col auto-cols-fr gap-1">
                  {rows[2].map((ch) => {
                    const label =
                      layer === 'letters' && shiftMode !== 'off'
                        ? ch.toUpperCase()
                        : ch;
                    return (
                      <button
                        key={ch}
                        type="button"
                        onMouseDown={preventBlur}
                        onClick={() => handleCharPress(ch)}
                        className={`${keyHeight} rounded-[6px] bg-[#4b4d57] hover:bg-[#5b5d68] active:bg-[#6e717e] text-white text-[15px] font-normal shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center transition-colors`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => onKeyAction({ type: 'backspace' })}
                  aria-label="Backspace"
                  className={`w-11 ${keyHeight} rounded-[6px] bg-[#363841] hover:bg-[#444650] active:bg-[#535561] text-white shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center transition-colors`}
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>

              {/* Row 4: 123, Emoji, Space, Return */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() =>
                    setLayer((prev) => (prev === 'letters' ? 'numbers' : 'letters'))
                  }
                  className={`w-12 ${keyHeight} rounded-[6px] bg-[#363841] hover:bg-[#444650] text-white text-xs font-medium shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center`}
                >
                  {layer === 'letters' ? '123' : 'ABC'}
                </button>
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => setLayer('emoji')}
                  aria-label="Emoji keyboard"
                  className={`w-9 ${keyHeight} rounded-[6px] bg-[#363841] hover:bg-[#444650] text-zinc-200 shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center`}
                >
                  <Smile className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => onKeyAction({ type: 'space' })}
                  className={`flex-1 ${keyHeight} rounded-[6px] bg-[#4b4d57] hover:bg-[#5b5d68] active:bg-[#6e717e] text-zinc-200 text-xs font-medium shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center gap-1.5`}
                >
                  <Globe className="w-3 h-3 text-zinc-400" />
                  <span>space</span>
                </button>
                <button
                  type="button"
                  onMouseDown={preventBlur}
                  onClick={() => onKeyAction({ type: 'enter' })}
                  className={`w-20 ${keyHeight} rounded-[6px] bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-white text-xs font-semibold shadow-[0_1px_0_rgba(0,0,0,0.45)] flex items-center justify-center transition-colors`}
                >
                  {returnLabel}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
