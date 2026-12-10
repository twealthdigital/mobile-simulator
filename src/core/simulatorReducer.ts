import { DEFAULT_MODELS, MODEL_SPECS, type ModelId } from './deviceSpecs';
import {
  FaceIdStatus,
  IslandMode,
  Orientation,
  SimulatorNotification,
  SimulatorState,
} from './simulatorTypes';
import { isPixelRatioMode, type PixelRatioMode } from './renderScale';
import { clampPhoneScale, DEFAULT_PHONE_SCALE, getNextPhoneScale } from './windowSizing';

export type SimulatorAction =
  | { type: 'TOGGLE_ORIENTATION' }
  | { type: 'SET_ORIENTATION'; orientation: Orientation }
  | { type: 'VOLUME_UP'; step?: number }
  | { type: 'VOLUME_DOWN'; step?: number }
  | { type: 'SET_VOLUME_PRESS'; direction: 'up' | 'down' | null }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'HIDE_VOLUME_HUD' }
  | { type: 'TOGGLE_ADDRESS_BAR' }
  | { type: 'TOGGLE_NAV_CONTROLS' }
  | { type: 'TOGGLE_DESKTOP_HEADER' }
  | { type: 'TOGGLE_TOP_SAFE_AREA' }
  | { type: 'TOGGLE_DEVICE' }
  | { type: 'SET_MODEL'; model: ModelId }
  | { type: 'TOGGLE_TOP_BLUR' }
  | { type: 'TOGGLE_PUSH_DEFAULT_PAGES' }
  | { type: 'TOGGLE_TOUCH_DRAG' }
  | { type: 'TOGGLE_SETTINGS' }
  | { type: 'SET_SETTINGS_OPEN'; open: boolean }
  | { type: 'SET_PHONE_SCALE'; scale: number }
  | { type: 'CYCLE_PHONE_SCALE' }
  | { type: 'SET_PIXEL_RATIO'; mode: PixelRatioMode }
  | { type: 'SET_SIRI_OPEN'; open: boolean }
  | { type: 'SET_KEYBOARD_OPEN'; open: boolean; label?: string }
  | { type: 'SET_LOADING'; isLoading: boolean; host?: string }
  | { type: 'SET_SITE_INFO'; url: string; host: string }
  | { type: 'TOGGLE_ISLAND_SITE_INFO'; open?: boolean }
  | { type: 'START_FACE_ID' }
  | { type: 'RESOLVE_FACE_ID'; status: Exclude<FaceIdStatus, 'idle' | 'scanning'> }
  | { type: 'CLEAR_FACE_ID' }
  | { type: 'SET_FACE_ID_FAIL_MODE'; shouldFail: boolean }
  | { type: 'PUSH_NOTIFICATION'; notification: SimulatorNotification }
  | { type: 'DISMISS_NOTIFICATION' }
  | { type: 'TRIGGER_INCOMING_CALL'; callerName: string; callerLabel: string }
  | { type: 'ACCEPT_CALL'; timestamp: number }
  | { type: 'END_CALL' }
  | { type: 'RESET_SIMULATOR' };

export const INITIAL_SIMULATOR_STATE: SimulatorState = {
  device: 'iphone',
  models: { ...DEFAULT_MODELS },
  orientation: 'portrait',
  volume: 65,
  isMuted: false,
  volumeHudVisible: false,
  volumeHudTick: 0,
  volumePressDirection: null,
  showAddressBar: true,
  showNavControls: true,
  showDesktopHeader: false,
  showTopSafeArea: true,
  showTopBlur: true,
  pushDefaultPagesDown: true,
  touchDragMode: false,
  settingsOpen: false,
  phoneScale: DEFAULT_PHONE_SCALE,
  pixelRatioMode: 'auto',
  siriOpen: false,
  keyboardOpen: false,
  focusedInputLabel: '',
  isLoadingPage: false,
  loadingHost: '',
  currentSiteUrl: 'sim://home',
  currentSiteHost: 'Search or enter website',
  islandSiteInfoOpen: false,
  faceIdStatus: 'idle',
  faceIdShouldFail: false,
  activeNotification: null,
  callState: {
    active: false,
    status: 'ringing',
    callerName: '',
    callerLabel: '',
    startedAt: null,
  },
  resetCounter: 0,
};

export function simulatorReducer(
  state: SimulatorState,
  action: SimulatorAction
): SimulatorState {
  switch (action.type) {
    case 'TOGGLE_ORIENTATION':
      return {
        ...state,
        orientation: state.orientation === 'portrait' ? 'landscape' : 'portrait',
      };

    case 'SET_ORIENTATION':
      return {
        ...state,
        orientation: action.orientation,
      };

    case 'VOLUME_UP': {
      const delta = action.step ?? 10;
      const nextVol = Math.min(100, state.volume + delta);
      return {
        ...state,
        volume: nextVol,
        isMuted: false,
        volumeHudVisible: true,
        volumeHudTick: state.volumeHudTick + 1,
      };
    }

    case 'VOLUME_DOWN': {
      const delta = action.step ?? 10;
      const nextVol = Math.max(0, state.volume - delta);
      return {
        ...state,
        volume: nextVol,
        isMuted: nextVol === 0 ? true : state.isMuted,
        volumeHudVisible: true,
        volumeHudTick: state.volumeHudTick + 1,
      };
    }

    case 'SET_VOLUME_PRESS':
      return {
        ...state,
        volumePressDirection: action.direction,
        volumeHudVisible: action.direction ? true : state.volumeHudVisible,
        volumeHudTick: action.direction ? state.volumeHudTick + 1 : state.volumeHudTick,
      };

    case 'TOGGLE_MUTE':
      return {
        ...state,
        isMuted: !state.isMuted,
        volumeHudVisible: true,
        volumeHudTick: state.volumeHudTick + 1,
      };

    case 'HIDE_VOLUME_HUD':
      if (state.volumePressDirection !== null) return state;
      return {
        ...state,
        volumeHudVisible: false,
      };

    case 'TOGGLE_ADDRESS_BAR':
      return {
        ...state,
        showAddressBar: !state.showAddressBar,
      };

    case 'TOGGLE_NAV_CONTROLS':
      return {
        ...state,
        showNavControls: !state.showNavControls,
      };

    case 'TOGGLE_DESKTOP_HEADER':
      return {
        ...state,
        showDesktopHeader: !state.showDesktopHeader,
      };

    case 'TOGGLE_TOP_SAFE_AREA':
      return {
        ...state,
        showTopSafeArea: !state.showTopSafeArea,
      };

    case 'TOGGLE_PUSH_DEFAULT_PAGES':
      return {
        ...state,
        pushDefaultPagesDown: !state.pushDefaultPagesDown,
      };

    case 'SET_MODEL': {
      const spec = MODEL_SPECS[action.model];
      if (!spec) return state;
      return {
        ...state,
        device: spec.device,
        models: { ...state.models, [spec.device]: action.model },
      };
    }

    case 'TOGGLE_DEVICE':
      return {
        ...state,
        device: state.device === 'iphone' ? 'samsung' : 'iphone',
        siriOpen: false,
        faceIdStatus: 'idle',
      };

    case 'TOGGLE_TOP_BLUR':
      return {
        ...state,
        showTopBlur: !state.showTopBlur,
      };

    case 'TOGGLE_TOUCH_DRAG':
      return {
        ...state,
        touchDragMode: !state.touchDragMode,
      };

    case 'TOGGLE_SETTINGS':
      return {
        ...state,
        settingsOpen: !state.settingsOpen,
      };

    case 'SET_SETTINGS_OPEN':
      return {
        ...state,
        settingsOpen: action.open,
      };

    case 'SET_PHONE_SCALE':
      return {
        ...state,
        phoneScale: clampPhoneScale(action.scale),
      };

    case 'SET_PIXEL_RATIO':
      return isPixelRatioMode(action.mode) ? { ...state, pixelRatioMode: action.mode } : state;

    case 'CYCLE_PHONE_SCALE':
      return {
        ...state,
        phoneScale: getNextPhoneScale(state.phoneScale),
      };

    case 'SET_SIRI_OPEN':
      return {
        ...state,
        siriOpen: action.open,
        keyboardOpen: action.open ? false : state.keyboardOpen,
        islandSiteInfoOpen: action.open ? false : state.islandSiteInfoOpen,
      };

    case 'SET_KEYBOARD_OPEN':
      return {
        ...state,
        keyboardOpen: action.open,
        focusedInputLabel: action.open ? action.label ?? 'Text Input' : '',
      };

    case 'SET_LOADING':
      return {
        ...state,
        isLoadingPage: action.isLoading,
        loadingHost: action.host ?? state.loadingHost,
      };

    case 'SET_SITE_INFO':
      return {
        ...state,
        currentSiteUrl: action.url,
        currentSiteHost: action.host,
      };

    case 'TOGGLE_ISLAND_SITE_INFO':
      return {
        ...state,
        islandSiteInfoOpen:
          typeof action.open === 'boolean' ? action.open : !state.islandSiteInfoOpen,
      };

    case 'START_FACE_ID':
      return {
        ...state,
        faceIdStatus: 'scanning',
        islandSiteInfoOpen: false,
      };

    case 'RESOLVE_FACE_ID':
      return {
        ...state,
        faceIdStatus: action.status,
      };

    case 'CLEAR_FACE_ID':
      return {
        ...state,
        faceIdStatus: 'idle',
      };

    case 'SET_FACE_ID_FAIL_MODE':
      return {
        ...state,
        faceIdShouldFail: action.shouldFail,
      };

    case 'PUSH_NOTIFICATION':
      return {
        ...state,
        activeNotification: action.notification,
        islandSiteInfoOpen: false,
      };

    case 'DISMISS_NOTIFICATION':
      return {
        ...state,
        activeNotification: null,
      };

    case 'TRIGGER_INCOMING_CALL':
      return {
        ...state,
        islandSiteInfoOpen: false,
        callState: {
          active: true,
          status: 'ringing',
          callerName: action.callerName,
          callerLabel: action.callerLabel,
          startedAt: null,
        },
      };

    case 'ACCEPT_CALL':
      if (!state.callState.active) return state;
      return {
        ...state,
        callState: {
          ...state.callState,
          status: 'connected',
          startedAt: action.timestamp,
        },
      };

    case 'END_CALL':
      return {
        ...state,
        callState: {
          active: false,
          status: 'ringing',
          callerName: '',
          callerLabel: '',
          startedAt: null,
        },
      };

    case 'RESET_SIMULATOR':
      return {
        ...INITIAL_SIMULATOR_STATE,
        device: state.device,
        models: state.models,
        resetCounter: state.resetCounter + 1,
      };

    default:
      return state;
  }
}

export function resolveActiveIslandMode(state: SimulatorState): IslandMode {
  if (state.faceIdStatus !== 'idle') return 'faceId';
  if (state.callState.active) return 'call';
  if (state.activeNotification) return 'notification';
  if (state.islandSiteInfoOpen) return 'siteInfo';
  if (state.isLoadingPage) return 'loading';
  if (state.volumeHudVisible && state.isMuted) return 'volume';
  if (state.keyboardOpen) return 'keyboard';
  return 'idle';
}
