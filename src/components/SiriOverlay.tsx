import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUp, Mic, Sparkles } from 'lucide-react';
import { parseSiriCommand, type SiriIntent } from '../core/siriUtils';

interface SiriOverlayProps {
  open: boolean;
  variant?: 'siri' | 'bixby';
  keyboardOpen: boolean;
  onClose: () => void;
  onExecuteIntent: (intent: SiriIntent) => void;
  onFocusInput?: (el: HTMLInputElement) => void;
}

const SIRI_SUGGESTIONS = [
  'Open apple.com',
  'Search iPhone 18 Pro Max',
  'Rotate screen',
  'Trigger Face ID',
  'Toggle Touch Drag',
];

export const SiriOverlay: React.FC<SiriOverlayProps> = ({
  open,
  variant = 'siri',
  keyboardOpen,
  onClose,
  onExecuteIntent,
  onFocusInput,
}) => {
  const [prompt, setPrompt] = useState('');
  const [reply, setReply] = useState('Listening...');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isBixby = variant === 'bixby';

  useEffect(() => {
    if (open) {
      setPrompt('');
      setReply('Listening...');
    }
  }, [open]);

  const submitCommand = (raw: string) => {
    const intent = parseSiriCommand(raw);
    setReply(intent.reply);
    onExecuteIntent(intent);
    if (intent.type !== 'answer' && intent.type !== 'time') {
      window.setTimeout(() => {
        onClose();
      }, 850);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {!isBixby && (
            <>
          {/* Subtle glass refraction rim around screen edge */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            aria-hidden="true"
            className="siri-edge-halo absolute inset-0 z-40 rounded-[inherit]"
          />

          {/* Round 3D Realistic Liquid Glass Siri Sphere */}
          <motion.div
            initial={{ opacity: 0, scale: 0.38, y: -22 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.38, y: -18 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26, mass: 0.8 }}
            data-testid="siri-droplet"
            onClick={onClose}
            className="absolute top-[54px] left-1/2 -translate-x-1/2 z-[55] flex flex-col items-center gap-2 cursor-pointer select-none"
          >
            <div className="siri-glass-orb relative w-[118px] h-[118px] rounded-full overflow-hidden flex items-end justify-center">
              {/* Apple-Intelligence style Siri orb: dark glass sphere with drifting aurora light */}
              <div className="siri-orb-core absolute inset-0 rounded-full" aria-hidden="true">
                <span className="siri-blob siri-blob-blue" />
                <span className="siri-blob siri-blob-violet" />
                <span className="siri-blob siri-blob-pink" />
                <span className="siri-blob siri-blob-amber" />
                <span className="siri-orb-spin" />
                <span className="siri-orb-shade" />
                <span className="siri-orb-gloss" />
                <span className="siri-orb-rim" />
              </div>

              {/* Delicate Minimal Audio Listening Bars inside Lower Glass */}
              <div className="absolute bottom-2.5 inset-x-0 z-10 flex items-center justify-center gap-1 h-3 pointer-events-none">
                {[0, 0.16, 0.32, 0.2, 0.08].map((delay, i) => (
                  <span
                    key={i}
                    style={{
                      animation: `siri-audio-bar 1.05s ease-in-out ${delay}s infinite`,
                    }}
                    className="w-[2px] h-2.5 rounded-full bg-slate-800/45 shadow-[0_0_4px_rgba(255,255,255,0.95)]"
                  />
                ))}
              </div>
            </div>

            {/* Clean Compact Status Whisper */}
            <span className="px-3 py-1 rounded-full liquid-glass-pill text-[11px] font-medium text-white/95 max-w-[260px] truncate shadow-lg">
              {reply}
            </span>
          </motion.div>

            </>
          )}

          {isBixby && (
            <>
              {/* Tap-away scrim */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                aria-hidden="true"
                className="absolute inset-0 z-40 bg-black/30"
              />
              {/* Bixby bottom aurora glow */}
              <motion.div
                initial={{ opacity: 0, y: 60 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 60 }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                aria-hidden="true"
                className="bixby-glow pointer-events-none absolute inset-x-0 bottom-0 h-[220px] z-[50]"
              />
              {/* Reply bubble */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                data-testid="bixby-reply"
                className={`absolute inset-x-6 z-[55] flex justify-center ${
                  keyboardOpen ? 'bottom-[330px]' : 'bottom-[132px]'
                }`}
              >
                <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-900/90 border border-white/10 text-[12px] font-medium text-white max-w-full truncate">
                  <Sparkles className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  <span className="truncate">{reply}</span>
                </span>
              </motion.div>
            </>
          )}

          {/* Compact Liquid Glass Type-to-Siri Dock */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            data-testid="siri-overlay"
            className={`absolute inset-x-3 z-[55] rounded-[26px] liquid-glass-pill p-3 text-white space-y-2.5 transition-all ${
              keyboardOpen ? 'bottom-[242px]' : 'bottom-5'
            }`}
          >
            <div className="flex gap-1.5 overflow-x-auto ios-scroll-hide">
              {SIRI_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => submitCommand(s)}
                  className="shrink-0 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/18 text-[11px] font-medium text-zinc-200 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitCommand(prompt);
              }}
              className="relative flex items-center"
            >
              <label htmlFor="siri-prompt-input" className="sr-only">
                {isBixby ? 'Ask Bixby' : 'Type to Siri'}
              </label>
              <Mic className="w-3.5 h-3.5 text-zinc-300 absolute left-3.5 pointer-events-none" />
              <input
                ref={inputRef}
                id="siri-prompt-input"
                type="text"
                value={prompt}
                onFocus={(e) => onFocusInput?.(e.currentTarget)}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={isBixby ? 'Ask Bixby...' : 'Type to Siri...'}
                className="w-full h-9 rounded-full bg-black/35 border border-white/15 pl-9 pr-10 text-xs text-white placeholder:text-zinc-300/70 focus:outline-none focus:border-white/40"
              />
              <button
                type="submit"
                aria-label={isBixby ? 'Send Bixby Command' : 'Send Siri Command'}
                className="absolute right-1 w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
