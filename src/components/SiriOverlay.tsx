import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUp, Mic } from 'lucide-react';
import { parseSiriCommand, type SiriIntent } from '../core/siriUtils';

interface SiriOverlayProps {
  open: boolean;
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
  keyboardOpen,
  onClose,
  onExecuteIntent,
  onFocusInput,
}) => {
  const [prompt, setPrompt] = useState('');
  const [reply, setReply] = useState('Listening...');
  const inputRef = useRef<HTMLInputElement | null>(null);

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
              {/* Photorealistic 3D Smoked Glass & Iridescent S-Curve Caustic Shader */}
              <svg
                viewBox="0 0 200 200"
                className="w-full h-full block"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id="siri-sphere-clip">
                    <circle cx="100" cy="100" r="99" />
                  </clipPath>

                  {/* Deep obsidian upper glass -> luminous pearl-silver lower bowl */}
                  <linearGradient id="siri-body-grad" x1="0.46" y1="0" x2="0.54" y2="1">
                    <stop offset="0%" stopColor="#12141a" />
                    <stop offset="28%" stopColor="#1e222b" />
                    <stop offset="46%" stopColor="#3c424f" />
                    <stop offset="56%" stopColor="#727988" />
                    <stop offset="76%" stopColor="#c4cad4" />
                    <stop offset="93%" stopColor="#eef2f6" />
                    <stop offset="100%" stopColor="#a7b0be" />
                  </linearGradient>

                  {/* Dark upper shadow cap */}
                  <radialGradient id="siri-top-obsidian" cx="50%" cy="22%" r="58%">
                    <stop offset="0%" stopColor="#090a0e" stopOpacity="0.96" />
                    <stop offset="58%" stopColor="#14171f" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#14171f" stopOpacity="0" />
                  </radialGradient>

                  {/* Bright frosted silver-white bottom interior reflection */}
                  <radialGradient id="siri-bottom-pearl" cx="52%" cy="84%" r="52%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                    <stop offset="42%" stopColor="#dde3ec" stopOpacity="0.72" />
                    <stop offset="78%" stopColor="#9aa3b2" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#9aa3b2" stopOpacity="0" />
                  </radialGradient>

                  {/* Warm amber-gold edge dispersion (left) & cool azure-violet (right) */}
                  <radialGradient id="siri-left-amber" cx="4%" cy="44%" r="44%">
                    <stop offset="0%" stopColor="#fb923c" stopOpacity="0.85" />
                    <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="siri-right-azure" cx="95%" cy="56%" r="46%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
                    <stop offset="45%" stopColor="#6366f1" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                  </radialGradient>

                  {/* Warm upper crest & cool lower trough of S-wave caustic */}
                  <linearGradient id="siri-caustic-warm" x1="0%" y1="0%" x2="100%" y2="25%">
                    <stop offset="0%" stopColor="#f97316" stopOpacity="0.15" />
                    <stop offset="22%" stopColor="#fb923c" stopOpacity="0.92" />
                    <stop offset="48%" stopColor="#fde047" stopOpacity="0.98" />
                    <stop offset="76%" stopColor="#fb7185" stopOpacity="0.82" />
                    <stop offset="100%" stopColor="#f97316" stopOpacity="0.3" />
                  </linearGradient>

                  <linearGradient id="siri-caustic-cool" x1="0%" y1="0%" x2="100%" y2="25%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
                    <stop offset="25%" stopColor="#60a5fa" stopOpacity="0.92" />
                    <stop offset="52%" stopColor="#67e8f9" stopOpacity="0.98" />
                    <stop offset="78%" stopColor="#818cf8" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.25" />
                  </linearGradient>

                  <linearGradient id="siri-rim-stroke" x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
                    <stop offset="48%" stopColor="rgba(160,185,220,0.22)" />
                    <stop offset="100%" stopColor="rgba(255,255,255,0.85)" />
                  </linearGradient>

                  <filter id="siri-blur-wide" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur stdDeviation="8" />
                  </filter>
                  <filter id="siri-blur-core" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2.4" />
                  </filter>
                </defs>

                <g clipPath="url(#siri-sphere-clip)">
                  {/* Base 3D spherical glass body */}
                  <circle cx="100" cy="100" r="100" fill="url(#siri-body-grad)" />
                  <circle cx="100" cy="100" r="100" fill="url(#siri-top-obsidian)" />
                  <circle cx="100" cy="100" r="100" fill="url(#siri-bottom-pearl)" />

                  {/* Perimeter chromatic glass refraction */}
                  <circle cx="100" cy="100" r="100" fill="url(#siri-left-amber)" />
                  <circle cx="100" cy="100" r="100" fill="url(#siri-right-azure)" />

                  {/* Animated S-curve iridescent caustic dispersion */}
                  <g className="siri-wave-layer-a">
                    <path
                      d="M -6 84 C 46 66, 98 118, 152 108 C 176 104, 190 120, 204 134"
                      fill="none"
                      stroke="url(#siri-caustic-warm)"
                      strokeWidth="18"
                      strokeLinecap="round"
                      filter="url(#siri-blur-wide)"
                    />
                    <path
                      d="M -6 94 C 46 76, 98 128, 152 118 C 176 114, 190 130, 204 144"
                      fill="none"
                      stroke="url(#siri-caustic-cool)"
                      strokeWidth="17"
                      strokeLinecap="round"
                      filter="url(#siri-blur-wide)"
                    />
                  </g>

                  {/* Crisp glowing white-hot caustic spine */}
                  <g className="siri-wave-layer-b">
                    <path
                      d="M -4 89 C 48 70, 98 122, 152 112 C 174 108, 188 126, 196 146"
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity="0.96"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                      filter="url(#siri-blur-core)"
                    />
                    <path
                      d="M 14 86 C 58 76, 100 122, 150 112"
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity="0.92"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Specular top lens crescent & bottom meniscus rim */}
                  <ellipse
                    cx="100"
                    cy="24"
                    rx="54"
                    ry="16"
                    fill="rgba(255,255,255,0.09)"
                    filter="url(#siri-blur-core)"
                  />
                  <path
                    d="M 28 152 Q 100 202 172 152"
                    fill="none"
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="2.4"
                    filter="url(#siri-blur-core)"
                  />
                </g>

                {/* Crisp outer glass lens ring */}
                <circle
                  cx="100"
                  cy="100"
                  r="98.2"
                  fill="none"
                  stroke="url(#siri-rim-stroke)"
                  strokeWidth="1.6"
                />
              </svg>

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
                Type to Siri
              </label>
              <Mic className="w-3.5 h-3.5 text-zinc-300 absolute left-3.5 pointer-events-none" />
              <input
                ref={inputRef}
                id="siri-prompt-input"
                type="text"
                value={prompt}
                onFocus={(e) => onFocusInput?.(e.currentTarget)}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Type to Siri..."
                className="w-full h-9 rounded-full bg-black/35 border border-white/15 pl-9 pr-10 text-xs text-white placeholder:text-zinc-300/70 focus:outline-none focus:border-white/40"
              />
              <button
                type="submit"
                aria-label="Send Siri Command"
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
