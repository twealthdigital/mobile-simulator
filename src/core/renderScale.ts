/**
 * Rendering-resolution helpers.
 *
 * On-screen sharpness comes from the chassis using CSS `zoom` (see IPhoneFrame):
 * the embedded <webview> is then rasterised natively at phoneScale x displayDpr,
 * with an unchanged CSS viewport. These helpers cover the snapping that keeps the
 * phone on whole device pixels and the resolution used for saved screenshots.
 */

export type PixelRatioMode = 'auto' | 1 | 2 | 3;

export const PIXEL_RATIO_MODES: readonly PixelRatioMode[] = ['auto', 1, 2, 3];

/** Native iPhone Pro Max pixel density, used for "Auto" screenshots. */
export const NATIVE_IPHONE_DPR = 3;

export function isPixelRatioMode(value: unknown): value is PixelRatioMode {
  return value === 'auto' || value === 1 || value === 2 || value === 3;
}

/** Pixel density used when saving a screenshot. Auto = native iPhone 3x. */
export function resolveCaptureScale(mode: PixelRatioMode): number {
  return mode === 'auto' ? NATIVE_IPHONE_DPR : mode;
}

/**
 * Snap a phone scale so the phone's CSS width lands on a whole number of
 * physical pixels. Fractional device pixels force the compositor to blend
 * edges, which softens the viewport border.
 */
export function snapScaleToDevicePixels(
  scale: number,
  baseWidth: number,
  displayDpr: number
): number {
  if (!Number.isFinite(scale) || scale <= 0) return scale;
  const dpr = Number.isFinite(displayDpr) && displayDpr > 0 ? displayDpr : 1;
  const physicalWidth = Math.max(1, Math.round(baseWidth * scale * dpr));
  return physicalWidth / (baseWidth * dpr);
}
