import type { DeviceId, Orientation } from './simulatorTypes';

export type ModelId =
  | 'iphone17'
  | 'iphone18pro'
  | 'iphone18promax'
  | 's26'
  | 's26plus'
  | 's26ultra'
  | 's24'
  | 's24plus'
  | 's24ultra';

export type SamsungFrameStyle = 'current' | 'boxed';

export interface DeviceSpec {
  id: ModelId;
  device: DeviceId;
  name: string;
  shortName: string;
  portrait: { width: number; height: number };
  landscape: { width: number; height: number };
  /** Outer frame / inner bezel / display corner radii (portrait, landscape). */
  frameRadius: [number, number];
  bezelRadius: [number, number];
  screenRadius: [number, number];
  framePad: number;
  bezelPad: number;
  statusBarHeight: number;
  hasSPen: boolean;
  samsungFrameStyle?: SamsungFrameStyle;
  punchHoleSize?: number;
}

const iphone = (
  id: ModelId,
  name: string,
  shortName: string,
  w: number,
  h: number,
  radius: number
): DeviceSpec => ({
  id,
  device: 'iphone',
  name,
  shortName,
  portrait: { width: w, height: h },
  landscape: { width: Math.round(w * 2.07), height: w },
  frameRadius: [radius, radius - 4],
  bezelRadius: [radius - 4.5, radius - 8.5],
  screenRadius: [radius - 9, radius - 13],
  framePad: 4.5,
  bezelPad: 4.5,
  statusBarHeight: 48,
  hasSPen: false,
});

const samsung = (
  id: ModelId,
  name: string,
  shortName: string,
  w: number,
  h: number,
  radius: number,
  hasSPen: boolean,
  frameStyle: SamsungFrameStyle = 'current',
  punchHoleSize = frameStyle === 'boxed' ? 22 : 13
): DeviceSpec => ({
  id,
  device: 'samsung',
  name,
  shortName,
  portrait: { width: w, height: h },
  landscape: { width: h, height: w },
  frameRadius: [radius, radius],
  bezelRadius: [radius - 3, radius - 3],
  screenRadius: [radius - 5.5, radius - 5.5],
  framePad: frameStyle === 'boxed' ? 2 : 3,
  bezelPad: frameStyle === 'boxed' ? 1.5 : 2.5,
  statusBarHeight: 40,
  hasSPen,
  samsungFrameStyle: frameStyle,
  punchHoleSize,
});

export const MODEL_SPECS: Record<ModelId, DeviceSpec> = {
  iphone17: iphone('iphone17', 'iPhone 17', '17', 393, 852, 52),
  iphone18pro: iphone('iphone18pro', 'iPhone 18 Pro', '18 Pro', 402, 874, 54),
  iphone18promax: iphone('iphone18promax', 'iPhone 18 Pro Max', '18 Pro Max', 428, 892, 56),
  s26: samsung('s26', 'Galaxy S26', 'S26', 360, 780, 40, false),
  s26plus: samsung('s26plus', 'Galaxy S26+', 'S26+', 384, 832, 38, false),
  s26ultra: samsung('s26ultra', 'Galaxy S26 Ultra', 'S26 Ultra', 412, 915, 34, true, 'current', 20),
  s24: samsung('s24', 'Galaxy S24', 'S24', 360, 780, 18, false, 'boxed'),
  s24plus: samsung('s24plus', 'Galaxy S24+', 'S24+', 384, 832, 16, false, 'boxed'),
  s24ultra: samsung('s24ultra', 'Galaxy S24 Ultra', 'S24 Ultra', 412, 915, 14, true, 'boxed'),
};

export const DEVICE_MODELS: Record<DeviceId, ModelId[]> = {
  iphone: ['iphone17', 'iphone18pro', 'iphone18promax'],
  samsung: ['s26', 's26plus', 's26ultra', 's24', 's24plus', 's24ultra'],
};

export const DEFAULT_MODELS: Record<DeviceId, ModelId> = {
  iphone: 'iphone18promax',
  samsung: 's26ultra',
};

export function getDeviceBase(device: DeviceId, orientation: Orientation, model?: ModelId) {
  const spec = MODEL_SPECS[model ?? DEFAULT_MODELS[device]];
  return orientation === 'portrait' ? spec.portrait : spec.landscape;
}
