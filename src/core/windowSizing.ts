import type { DeviceId, Orientation } from './simulatorTypes';
import { getDeviceBase, type ModelId } from './deviceSpecs';
import { snapScaleToDevicePixels } from './renderScale';

export const PHONE_BASE_PORTRAIT = { width: 428, height: 892 } as const;
export const PHONE_BASE_LANDSCAPE = { width: 886, height: 428 } as const;

export const PHONE_SCALE_STEPS = [0.78, 0.9, 1.05, 1.2, 1.35] as const;
export const DEFAULT_PHONE_SCALE = 0.9;

export function clampPhoneScale(scale: number): number {
  if (!Number.isFinite(scale)) return DEFAULT_PHONE_SCALE;
  return Math.max(0.65, Math.min(1.45, Number(scale.toFixed(2))));
}

export function getNextPhoneScale(current: number): number {
  const normalized = clampPhoneScale(current);
  for (const step of PHONE_SCALE_STEPS) {
    if (step > normalized + 0.02) return step;
  }
  return PHONE_SCALE_STEPS[0];
}

export interface FloatingLayoutInput {
  orientation: Orientation;
  device?: DeviceId;
  model?: ModelId;
  phoneScale: number;
  settingsOpen: boolean;
  maxWidth: number;
  maxHeight: number;
  /** Display pixel ratio. When given, the phone scale is snapped to whole device pixels. */
  deviceScaleFactor?: number;
}

export interface FloatingLayoutResult {
  phoneWidth: number;
  phoneHeight: number;
  effectiveScale: number;
  windowWidth: number;
  windowHeight: number;
}

/**
 * Computes tightly-fitted floating window dimensions and preserves exact
 * iPhone 18 Pro Max portrait or landscape proportions within screen bounds.
 */
export function computeFloatingWindowSize(input: FloatingLayoutInput): FloatingLayoutResult {
  const base = getDeviceBase(input.device ?? 'iphone', input.orientation, input.model);

  const dockRailWidth = 64;
  // The panel's room is always reserved (transparent + click-through) so that opening it
  // never resizes the window or moves the phone; it simply slides out into that space.
  const settingsPanelWidth = 332;
  const horizontalPadding = 44;
  // Includes the chassis' 12px visual bleed as well as the shell's 32px padding.
  const verticalPadding = 44;

  const reservedSideWidth = dockRailWidth + settingsPanelWidth + horizontalPadding;
  const minSettingsHeight = 640;

  const maxAvailPhoneW = Math.max(240, input.maxWidth - reservedSideWidth);
  const maxAvailPhoneH = Math.max(240, input.maxHeight - verticalPadding);

  const fitScaleW = maxAvailPhoneW / base.width;
  const fitScaleH = maxAvailPhoneH / base.height;
  const maxFitScale = Math.min(fitScaleW, fitScaleH);

  const requested = clampPhoneScale(input.phoneScale);
  const fittedScale = Math.max(0.55, Math.min(requested, maxFitScale));
  let effectiveScale = Number(fittedScale.toFixed(3));
  if (input.deviceScaleFactor !== undefined) {
    const snapped = snapScaleToDevicePixels(fittedScale, base.width, input.deviceScaleFactor);
    // Never snap up past the space that is actually available.
    effectiveScale = snapped <= maxFitScale + 1e-6 ? snapped : Number(fittedScale.toFixed(3));
  }

  const phoneWidth = Math.round(base.width * effectiveScale);
  const phoneHeight = Math.round(base.height * effectiveScale);

  const windowWidth = Math.min(
    input.maxWidth,
    phoneWidth + reservedSideWidth
  );
  const windowHeight = Math.min(
    input.maxHeight,
    Math.max(phoneHeight + verticalPadding, minSettingsHeight)
  );

  return {
    phoneWidth,
    phoneHeight,
    effectiveScale,
    windowWidth,
    windowHeight,
  };
}
