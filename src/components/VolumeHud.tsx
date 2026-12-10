import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { VolumeX } from 'lucide-react';
import type { Orientation } from '../core/simulatorTypes';

interface VolumeHudProps {
  visible: boolean;
  volume: number;
  isMuted: boolean;
  pressingDirection: 'up' | 'down' | null;
  orientation: Orientation;
}

export const VolumeHud: React.FC<VolumeHudProps> = ({
  visible,
  volume,
  isMuted,
  pressingDirection,
  orientation,
}) => {
  const effectiveVolume = isMuted ? 0 : volume;
  const isPortrait = orientation === 'portrait';

  const nudgeY = isPortrait
    ? pressingDirection === 'up'
      ? -5
      : pressingDirection === 'down'
      ? 5
      : 0
    : 0;
  const nudgeX = !isPortrait
    ? pressingDirection === 'up'
      ? 5
      : pressingDirection === 'down'
      ? -5
      : 0
    : 0;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{
            opacity: 0,
            x: isPortrait ? -16 : 0,
            y: isPortrait ? 0 : -14,
            scale: 0.88,
          }}
          animate={{
            opacity: 1,
            x: nudgeX,
            y: nudgeY,
            scale: 1,
            scaleY: isPortrait && pressingDirection ? 1.035 : 1,
            scaleX: !isPortrait && pressingDirection ? 1.035 : 1,
          }}
          exit={{
            opacity: 0,
            x: isPortrait ? -12 : 0,
            y: isPortrait ? 0 : -10,
            scale: 0.9,
          }}
          transition={{ type: 'spring', stiffness: 520, damping: 28, mass: 0.7 }}
          data-testid="ios-volume-hud"
          data-press-direction={pressingDirection ?? 'none'}
          data-volume={effectiveVolume}
          role="slider"
          aria-label="Volume level"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={effectiveVolume}
          className={`pointer-events-none absolute z-40 rounded-full overflow-hidden border border-white/30 bg-zinc-900/35 backdrop-blur-2xl shadow-[0_12px_28px_rgba(0,0,0,0.48),inset_1px_1px_2px_rgba(255,255,255,0.42),inset_-1px_-1px_2px_rgba(255,255,255,0.12)] ${
            isPortrait
              ? 'left-3 top-[134px] w-[14px] h-[146px]'
              : 'top-14 left-6 h-[14px] w-[146px]'
          }`}
        >
          {/* Specular liquid glass inner track */}
          <div className="relative w-full h-full bg-white/[0.08]">
            {/* Left/top curved glass reflection highlight */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute z-10 bg-white/30 rounded-full ${
                isPortrait ? 'left-[2.5px] top-2 bottom-2 w-[1.5px]' : 'top-[2.5px] left-2 right-2 h-[1.5px]'
              }`}
            />

            {isPortrait ? (
              <motion.div
                animate={{ height: `${effectiveVolume}%` }}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className={`absolute bottom-0 inset-x-0 rounded-t-[6px] ${
                  isMuted
                    ? 'bg-rose-400/90'
                    : 'bg-gradient-to-t from-white/88 via-white/95 to-white shadow-[0_0_14px_rgba(255,255,255,0.48)]'
                }`}
              />
            ) : (
              <motion.div
                animate={{ width: `${effectiveVolume}%` }}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className={`absolute left-0 inset-y-0 rounded-r-[6px] ${
                  isMuted
                    ? 'bg-rose-400/90'
                    : 'bg-gradient-to-r from-white/88 via-white/95 to-white shadow-[0_0_14px_rgba(255,255,255,0.48)]'
                }`}
              />
            )}

            {/* Subtle mute indicator icon inside pill only when muted */}
            {isMuted && (
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <VolumeX className="w-3 h-3 text-white drop-shadow" />
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
