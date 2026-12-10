import type { DeviceId, Orientation } from './simulatorTypes';

export interface DeviceSpec {
  id: DeviceId;
  name: string;
  portrait: { width: number; height: number };
  landscape: { width: number; height: number };
  /** Outer frame / inner bezel / display corner radii (portrait, landscape). */
  frameRadius: [number, number];
  bezelRadius: [number, number];
  screenRadius: [number, number];
  framePad: number;
  bezelPad: number;
  statusBarHeight: number;
}

export const DEVICE_SPECS: Record<DeviceId, DeviceSpec> = {
  iphone: {
    id: 'iphone',
    name: 'iPhone 18 Pro Max',
    portrait: { width: 428, height: 892 },
    landscape: { width: 886, height: 428 },
    frameRadius: [56, 52],
    bezelRadius: [51.5, 47.5],
    screenRadius: [47, 43],
    framePad: 4.5,
    bezelPad: 4.5,
    statusBarHeight: 48,
  },
  samsung: {
    id: 'samsung',
    name: 'Galaxy S24 Ultra',
    portrait: { width: 412, height: 915 },
    landscape: { width: 915, height: 412 },
    frameRadius: [34, 34],
    bezelRadius: [31, 31],
    screenRadius: [28.5, 28.5],
    framePad: 3,
    bezelPad: 2.5,
    statusBarHeight: 40,
  },
};

export function getDeviceBase(device: DeviceId, orientation: Orientation) {
  const spec = DEVICE_SPECS[device];
  return orientation === 'portrait' ? spec.portrait : spec.landscape;
}
