import type { PixelRatioMode } from './renderScale';
import type { ModelId } from './deviceSpecs';

export type Orientation = 'portrait' | 'landscape';

export type DeviceId = 'iphone' | 'samsung';

export type FaceIdStatus = 'idle' | 'scanning' | 'success' | 'failed';

export type IslandMode =
  | 'idle'
  | 'loading'
  | 'siteInfo'
  | 'notification'
  | 'call'
  | 'faceId'
  | 'keyboard'
  | 'volume';

export interface SimulatorNotification {
  id: string;
  app: string;
  title: string;
  body: string;
  timestamp: string;
  category: 'message' | 'system' | 'security' | 'build';
}

export interface IncomingCallState {
  active: boolean;
  status: 'ringing' | 'connected';
  callerName: string;
  callerLabel: string;
  startedAt: number | null;
}

export interface SimulatorState {
  device: DeviceId;
  models: Record<DeviceId, ModelId>;
  orientation: Orientation;
  volume: number; // 0 to 100
  isMuted: boolean;
  volumeHudVisible: boolean;
  volumeHudTick: number;
  volumePressDirection: 'up' | 'down' | null;
  showAddressBar: boolean;
  showNavControls: boolean;
  showDesktopHeader: boolean;
  showTopSafeArea: boolean;
  showTopBlur: boolean;
  pushDefaultPagesDown: boolean;
  touchDragMode: boolean;
  settingsOpen: boolean;
  phoneScale: number;
  pixelRatioMode: PixelRatioMode;
  siriOpen: boolean;
  keyboardOpen: boolean;
  focusedInputLabel: string;
  isLoadingPage: boolean;
  loadingHost: string;
  currentSiteUrl: string;
  currentSiteHost: string;
  islandSiteInfoOpen: boolean;
  faceIdStatus: FaceIdStatus;
  faceIdShouldFail: boolean;
  activeNotification: SimulatorNotification | null;
  callState: IncomingCallState;
  resetCounter: number;
}
