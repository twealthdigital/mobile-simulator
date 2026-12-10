import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Crop, Save, Trash2, X } from 'lucide-react';

export interface PhoneScreenshot {
  dataUrl: string;
  width: number;
  height: number;
  scale: number;
}

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ScreenshotReviewProps {
  screenshot: PhoneScreenshot;
  onSave: (dataUrl: string) => Promise<boolean>;
  onUpdate: (screenshot: PhoneScreenshot) => void;
  onRemove: () => void;
}

const FULL_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };

export const ScreenshotReview: React.FC<ScreenshotReviewProps> = ({
  screenshot,
  onSave,
  onUpdate,
  onRemove,
}) => {
  const [isCompact, setIsCompact] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [crop, setCrop] = useState(FULL_CROP);
  const [cropError, setCropError] = useState('');
  const cropAreaRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const isLandscape = screenshot.width > screenshot.height;

  useEffect(() => {
    setIsCompact(false);
    setCropMode(false);
    setCrop(FULL_CROP);
    const timer = window.setTimeout(() => setIsCompact(true), 260);
    return () => window.clearTimeout(timer);
  }, [screenshot.dataUrl]);

  const getCropPoint = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = cropAreaRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  };

  const handleCropStart = (event: React.PointerEvent<HTMLDivElement>) => {
    const point = getCropPoint(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = point;
    setCrop({ ...point, width: 0, height: 0 });
    setCropError('');
  };

  const handleCropMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    const point = getCropPoint(event);
    if (!start || !point) return;
    setCrop({
      x: Math.min(start.x, point.x),
      y: Math.min(start.y, point.y),
      width: Math.abs(point.x - start.x),
      height: Math.abs(point.y - start.y),
    });
  };

  const handleCropEnd = () => {
    dragStartRef.current = null;
  };

  const applyCrop = async () => {
    if (crop.width < 0.02 || crop.height < 0.02) {
      setCropError('Drag across the screenshot to select a crop area.');
      return;
    }

    try {
      const image = new Image();
      image.src = screenshot.dataUrl;
      await image.decode();

      const sourceX = Math.round(crop.x * screenshot.width);
      const sourceY = Math.round(crop.y * screenshot.height);
      const width = Math.max(1, Math.round(crop.width * screenshot.width));
      const height = Math.max(1, Math.round(crop.height * screenshot.height));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not prepare the screenshot crop.');
      context.drawImage(image, sourceX, sourceY, width, height, 0, 0, width, height);

      onUpdate({
        ...screenshot,
        dataUrl: canvas.toDataURL('image/png'),
        width,
        height,
      });
      setCropMode(false);
    } catch (error) {
      setCropError(error instanceof Error ? error.message : 'Could not crop the screenshot.');
    }
  };

  const saveScreenshot = async () => {
    setIsSaving(true);
    try {
      await onSave(screenshot.dataUrl);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      data-testid="phone-screenshot-review"
      className="pointer-events-none absolute inset-0 z-[70]"
    >
      {!cropMode ? (
        <>
          <motion.div
            layout
            initial={false}
            transition={{ type: 'spring', stiffness: 300, damping: 30, mass: 0.8 }}
            className={`pointer-events-auto absolute overflow-hidden border border-white/40 bg-black shadow-[0_12px_34px_rgba(0,0,0,0.55)] ${
              isCompact
                ? `left-2 bottom-[52px] ${isLandscape ? 'w-[132px] h-[74px]' : 'w-[74px] h-[132px]'} rounded-xl`
                : 'inset-0 rounded-none'
            }`}
          >
            <img
              src={screenshot.dataUrl}
              alt="Captured phone screen"
              className="h-full w-full object-fill"
            />
            {!isCompact && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/70 px-4 py-2 text-xs font-semibold text-white backdrop-blur">
                Screenshot captured
              </div>
            )}
          </motion.div>

          <AnimatePresence>
            {isCompact && (
              <motion.div
                initial={{ y: 18, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 12, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="pointer-events-auto absolute inset-x-1 bottom-1 flex items-center justify-between gap-1 rounded-2xl border border-white/15 bg-zinc-950/95 p-1.5 shadow-[0_12px_34px_rgba(0,0,0,0.58)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setCrop(FULL_CROP);
                    setCropError('');
                    setCropMode(true);
                  }}
                  className="flex-1 inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-white/10 px-2 text-[11px] font-semibold text-zinc-100 hover:bg-white/18"
                >
                  <Crop className="h-3.5 w-3.5" />
                  Crop
                </button>
                <button
                  type="button"
                  onClick={() => void saveScreenshot()}
                  disabled={isSaving}
                  className="flex-1 inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-sky-500 px-2 text-[11px] font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSaving ? 'Saving' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={onRemove}
                  aria-label="Remove screenshot"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      ) : (
        <div className="pointer-events-auto absolute inset-0 flex flex-col bg-black/95 p-2">
          <div className="flex h-10 shrink-0 items-center justify-between px-1 text-white">
            <button
              type="button"
              onClick={() => setCropMode(false)}
              aria-label="Cancel crop"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold">Drag to select crop</span>
            <button
              type="button"
              onClick={() => void applyCrop()}
              aria-label="Apply crop"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 hover:bg-sky-400"
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
          <div
            ref={cropAreaRef}
            onPointerDown={handleCropStart}
            onPointerMove={handleCropMove}
            onPointerUp={handleCropEnd}
            onPointerCancel={handleCropEnd}
            className="relative min-h-0 flex-1 touch-none overflow-hidden rounded-xl border border-white/20"
          >
            <img
              src={screenshot.dataUrl}
              alt="Select a screenshot crop area"
              draggable={false}
              className="absolute inset-0 h-full w-full select-none object-fill"
            />
            <div className="absolute inset-x-0 top-0 bg-black/55" style={{ height: `${crop.y * 100}%` }} />
            <div
              className="absolute inset-x-0 bottom-0 bg-black/55"
              style={{ height: `${Math.max(0, 1 - crop.y - crop.height) * 100}%` }}
            />
            <div
              className="absolute bg-black/55"
              style={{
                left: 0,
                top: `${crop.y * 100}%`,
                width: `${crop.x * 100}%`,
                height: `${crop.height * 100}%`,
              }}
            />
            <div
              className="absolute right-0 bg-black/55"
              style={{
                top: `${crop.y * 100}%`,
                width: `${Math.max(0, 1 - crop.x - crop.width) * 100}%`,
                height: `${crop.height * 100}%`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_1px_rgba(14,165,233,0.9)]"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`,
                height: `${crop.height * 100}%`,
              }}
            />
          </div>
          <div className="flex h-9 shrink-0 items-center justify-center">
            {cropError && <p role="alert" className="text-center text-[11px] text-rose-300">{cropError}</p>}
          </div>
        </div>
      )}
    </div>
  );
};
