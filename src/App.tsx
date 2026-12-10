import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  INITIAL_SIMULATOR_STATE,
  resolveActiveIslandMode,
  simulatorReducer,
} from './core/simulatorReducer';
import type { SimulatorNotification } from './core/simulatorTypes';
import type { SiriIntent } from './core/siriUtils';
import { computeFloatingWindowSize } from './core/windowSizing';
import { MODEL_SPECS } from './core/deviceSpecs';
import { PHONE_SCALE_STEPS } from './core/windowSizing';
import { resolveCaptureScale } from './core/renderScale';
import { useDisplayPixelRatio } from './hooks/useDisplayPixelRatio';
import { DesktopShell } from './components/DesktopShell';
import {
  EmbeddedBrowser,
  type EmbeddedBrowserHandle,
} from './components/EmbeddedBrowser';
import { FloatingControlDock } from './components/FloatingControlDock';
import { IPhoneFrame } from './components/IPhoneFrame';
import { ScreenshotReview, type PhoneScreenshot } from './components/ScreenshotReview';

const SAMPLE_NOTIFICATIONS: Array<Omit<SimulatorNotification, 'id' | 'timestamp'>> = [
  {
    app: 'Messages',
    title: 'Design Team',
    body: 'Titanium prototype viewport is ready for mobile review.',
    category: 'message',
  },
  {
    app: 'Localhost Dev',
    title: 'Vite HMR Connected',
    body: 'localhost:5173 compiled cleanly in 42ms.',
    category: 'build',
  },
  {
    app: 'Passkeys',
    title: 'Biometric Prompt Ready',
    body: 'Face ID verification requested for workspace sign-in.',
    category: 'security',
  },
];

export default function App() {
  const [state, dispatch] = useReducer(simulatorReducer, INITIAL_SIMULATOR_STATE);
  const isElectron = Boolean(window.electronAPI?.isElectron);
  const [capturedScreenshot, setCapturedScreenshot] = useState<PhoneScreenshot | null>(null);
  const [isCapturingScreenshot, setIsCapturingScreenshot] = useState(false);

  const [workArea, setWorkArea] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [edgeTones, setEdgeTones] = useState<{ top: 'light' | 'dark'; bottom: 'light' | 'dark' }>({
    top: 'dark',
    bottom: 'dark',
  });
  const handleEdgeTones = useCallback(
    (next: { top: 'light' | 'dark'; bottom: 'light' | 'dark' }) =>
      setEdgeTones((prev) => (prev.top === next.top && prev.bottom === next.bottom ? prev : next)),
    []
  );

  const browserRef = useRef<EmbeddedBrowserHandle | null>(null);
  const notifIndexRef = useRef(0);
  const volumeTimerRef = useRef<number | null>(null);
  const notifTimerRef = useRef<number | null>(null);
  const faceIdTimerRef = useRef<number | null>(null);
  const faceIdClearTimerRef = useRef<number | null>(null);
  const volumeHoldDelayRef = useRef<number | null>(null);
  const volumeHoldIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (isElectron && window.electronAPI?.getWorkArea) {
      window.electronAPI
        .getWorkArea()
        .then((wa) => setWorkArea(wa))
        .catch(() => {});
      return;
    }

    const handleResize = () => {
      setWorkArea({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isElectron]);

  const displayDpr = useDisplayPixelRatio();
  const floatingLayout = computeFloatingWindowSize({
    orientation: state.orientation,
    device: state.device,
    model: state.models[state.device],
    phoneScale: state.phoneScale,
    settingsOpen: state.settingsOpen,
    maxWidth: workArea.width,
    maxHeight: workArea.height,
    deviceScaleFactor: displayDpr,
  });

  useEffect(() => {
    if (!isElectron || !window.electronAPI?.setWindowSize) return;
    window.electronAPI
      .setWindowSize(floatingLayout.windowWidth, floatingLayout.windowHeight)
      .catch(() => {});
  }, [isElectron, floatingLayout.windowWidth, floatingLayout.windowHeight]);

  // Jump straight to the next size that actually looks different on this screen
  // (steps that are capped by the available space are skipped), so one click = one visible change.
  const handleCycleScale = useCallback(() => {
    const current = floatingLayout.effectiveScale;
    const candidates = [...PHONE_SCALE_STEPS];
    const ordered = [
      ...candidates.filter((s) => s > state.phoneScale + 0.02),
      ...candidates.filter((s) => s <= state.phoneScale + 0.02),
    ];
    for (const step of ordered) {
      const next = computeFloatingWindowSize({
        orientation: state.orientation,
        device: state.device,
        model: state.models[state.device],
        phoneScale: step,
        settingsOpen: state.settingsOpen,
        maxWidth: workArea.width,
        maxHeight: workArea.height,
        deviceScaleFactor: displayDpr,
      });
      if (Math.abs(next.effectiveScale - current) > 0.005) {
        dispatch({ type: 'SET_PHONE_SCALE', scale: step });
        return;
      }
    }
  }, [floatingLayout.effectiveScale, state.phoneScale, state.orientation, state.device, state.models, state.settingsOpen, workArea.width, workArea.height, displayDpr]);

  const clearVolumeHoldTimers = useCallback(() => {
    if (volumeHoldDelayRef.current !== null) {
      window.clearTimeout(volumeHoldDelayRef.current);
      volumeHoldDelayRef.current = null;
    }
    if (volumeHoldIntervalRef.current !== null) {
      window.clearInterval(volumeHoldIntervalRef.current);
      volumeHoldIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearVolumeHoldTimers();
  }, [clearVolumeHoldTimers]);

  const handleVolumeHoldStart = useCallback(
    (direction: 'up' | 'down') => {
      clearVolumeHoldTimers();
      dispatch({ type: 'SET_VOLUME_PRESS', direction });
      dispatch({ type: direction === 'up' ? 'VOLUME_UP' : 'VOLUME_DOWN', step: 5 });

      volumeHoldDelayRef.current = window.setTimeout(() => {
        volumeHoldIntervalRef.current = window.setInterval(() => {
          dispatch({ type: direction === 'up' ? 'VOLUME_UP' : 'VOLUME_DOWN', step: 3 });
        }, 50);
      }, 180);
    },
    [clearVolumeHoldTimers]
  );

  const handleVolumeHoldEnd = useCallback(() => {
    clearVolumeHoldTimers();
    dispatch({ type: 'SET_VOLUME_PRESS', direction: null });
  }, [clearVolumeHoldTimers]);

  useEffect(() => {
    if (!state.volumeHudVisible || state.volumePressDirection !== null) return;
    if (volumeTimerRef.current !== null) {
      window.clearTimeout(volumeTimerRef.current);
    }
    volumeTimerRef.current = window.setTimeout(() => {
      dispatch({ type: 'HIDE_VOLUME_HUD' });
    }, 1500);
    return () => {
      if (volumeTimerRef.current !== null) {
        window.clearTimeout(volumeTimerRef.current);
      }
    };
  }, [state.volumeHudVisible, state.volumeHudTick, state.volumePressDirection]);

  useEffect(() => {
    if (!state.activeNotification) return;
    if (notifTimerRef.current !== null) {
      window.clearTimeout(notifTimerRef.current);
    }
    notifTimerRef.current = window.setTimeout(() => {
      dispatch({ type: 'DISMISS_NOTIFICATION' });
    }, 4200);
    return () => {
      if (notifTimerRef.current !== null) {
        window.clearTimeout(notifTimerRef.current);
      }
    };
  }, [state.activeNotification]);

  const pushNotification = useCallback((title: string, body: string, app = 'Simulator') => {
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    dispatch({
      type: 'PUSH_NOTIFICATION',
      notification: {
        id: `notif-${Date.now()}`,
        app,
        title,
        body,
        timestamp,
        category: 'message',
      },
    });
  }, []);

  const handleCaptureScreenshot = useCallback(async () => {
    if (isCapturingScreenshot) return;
    if (capturedScreenshot) {
      pushNotification('Screenshot review open', 'Save or remove the current screenshot first.');
      return;
    }
    const api = window.electronAPI;
    if (!api?.capturePhoneScreen) {
      pushNotification('Screenshot unavailable', 'Capture is available in the desktop app.');
      return;
    }

    const screenElement = document.querySelector<HTMLElement>('[data-testid="phone-screen"]');
    if (!screenElement) {
      pushNotification('Screenshot failed', 'Could not find the phone display to capture.');
      return;
    }

    const rect = screenElement.getBoundingClientRect();
    setIsCapturingScreenshot(true);
    try {
      const screenshot = await api.capturePhoneScreen({
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        scale: resolveCaptureScale(state.pixelRatioMode),
      });
      if (!screenshot) {
        pushNotification('Screenshot failed', 'The phone display returned no image.');
        return;
      }
      setCapturedScreenshot(screenshot);
    } catch (error) {
      pushNotification(
        'Screenshot failed',
        error instanceof Error ? error.message : 'The phone display could not be captured.'
      );
    } finally {
      setIsCapturingScreenshot(false);
    }
  }, [capturedScreenshot, isCapturingScreenshot, pushNotification, state.pixelRatioMode]);

  const handleSaveScreenshot = useCallback(
    async (dataUrl: string) => {
      const api = window.electronAPI;
      if (!api?.savePhoneScreenshot) {
        pushNotification('Screenshot unavailable', 'Saving is available in the desktop app.');
        return false;
      }
      try {
        const saved = await api.savePhoneScreenshot(dataUrl);
        if (!saved) return false;
        const filename = saved.path.split(/[\\/]/).pop() || 'Screenshot.png';
        pushNotification('Screenshot saved', filename);
        setCapturedScreenshot(null);
        return true;
      } catch (error) {
        pushNotification(
          'Screenshot failed',
          error instanceof Error ? error.message : 'The screenshot could not be saved.'
        );
        return false;
      }
    },
    [pushNotification]
  );

  const handleTriggerSampleNotification = useCallback(() => {
    const sample = SAMPLE_NOTIFICATIONS[notifIndexRef.current % SAMPLE_NOTIFICATIONS.length];
    notifIndexRef.current += 1;
    const now = new Date();
    dispatch({
      type: 'PUSH_NOTIFICATION',
      notification: {
        ...sample,
        id: `notif-${Date.now()}`,
        timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    });
  }, []);

  const handleTriggerFaceId = useCallback(() => {
    if (faceIdTimerRef.current !== null) window.clearTimeout(faceIdTimerRef.current);
    if (faceIdClearTimerRef.current !== null) window.clearTimeout(faceIdClearTimerRef.current);

    dispatch({ type: 'START_FACE_ID' });
    faceIdTimerRef.current = window.setTimeout(() => {
      const outcome = state.faceIdShouldFail ? 'failed' : 'success';
      dispatch({ type: 'RESOLVE_FACE_ID', status: outcome });
      if (outcome === 'success') {
        faceIdClearTimerRef.current = window.setTimeout(() => {
          dispatch({ type: 'CLEAR_FACE_ID' });
        }, 1600);
      }
    }, 1150);
  }, [state.faceIdShouldFail]);

  const handleTriggerCall = useCallback(() => {
    dispatch({
      type: 'TRIGGER_INCOMING_CALL',
      callerName: 'Maya Lin',
      callerLabel: 'FaceTime Audio',
    });
  }, []);

  const handleLoadingChange = useCallback((isLoading: boolean, host: string) => {
    dispatch({ type: 'SET_LOADING', isLoading, host });
  }, []);

  const handleSiteChange = useCallback((url: string, host: string) => {
    dispatch({ type: 'SET_SITE_INFO', url, host });
  }, []);

  const handleKeyboardFocusChange = useCallback((open: boolean, label?: string) => {
    dispatch({ type: 'SET_KEYBOARD_OPEN', open, label });
  }, []);

  const handleExecuteSiriIntent = useCallback(
    (intent: SiriIntent) => {
      switch (intent.type) {
        case 'navigate':
          browserRef.current?.navigate(intent.target);
          break;
        case 'search':
          browserRef.current?.navigate(intent.query);
          break;
        case 'rotate':
          dispatch({ type: 'TOGGLE_ORIENTATION' });
          break;
        case 'face-id':
          handleTriggerFaceId();
          break;
        case 'mute':
          dispatch({ type: 'TOGGLE_MUTE' });
          break;
        case 'volume-up':
          dispatch({ type: 'VOLUME_UP' });
          break;
        case 'volume-down':
          dispatch({ type: 'VOLUME_DOWN' });
          break;
        case 'toggle-touch':
          dispatch({ type: 'TOGGLE_TOUCH_DRAG' });
          break;
        case 'reload':
          browserRef.current?.reload();
          break;
        default:
          break;
      }
    },
    [handleTriggerFaceId]
  );

  const islandMode = resolveActiveIslandMode(state);

  return (
    <DesktopShell>
      <div className="flex items-end justify-center gap-3">
        {/* Floating iPhone 18 Pro Max Centerpiece (no background outside phone) */}
        <IPhoneFrame
          orientation={state.orientation}
          device={state.device}
          modelId={state.models[state.device]}
          topTone={edgeTones.top}
          bottomTone={edgeTones.bottom}
          onQuickNavigate={(url) => browserRef.current?.navigate?.(url)}
          effectiveScale={floatingLayout.effectiveScale}
          showTopSafeArea={state.showTopSafeArea}
          showTopBlur={state.showTopBlur}
          volume={state.volume}
          isMuted={state.isMuted}
          volumeHudVisible={state.volumeHudVisible}
          volumePressDirection={state.volumePressDirection}
          islandMode={islandMode}
          isLoadingPage={state.isLoadingPage}
          loadingHost={state.loadingHost}
          currentSiteUrl={state.currentSiteUrl}
          currentSiteHost={state.currentSiteHost}
          faceIdStatus={state.faceIdStatus}
          notification={state.activeNotification}
          callState={state.callState}
          focusedInputLabel={state.focusedInputLabel}
          siriOpen={state.siriOpen}
          keyboardOpen={state.keyboardOpen}
          onVolumeHoldStart={handleVolumeHoldStart}
          onVolumeHoldEnd={handleVolumeHoldEnd}
          onToggleMute={() => dispatch({ type: 'TOGGLE_MUTE' })}
          onToggleSiteInfo={() => dispatch({ type: 'TOGGLE_ISLAND_SITE_INFO' })}
          onReloadSite={() => browserRef.current?.reload()}
          onTriggerFaceId={handleTriggerFaceId}
          onDismissNotification={() => dispatch({ type: 'DISMISS_NOTIFICATION' })}
          onAcceptCall={() => dispatch({ type: 'ACCEPT_CALL', timestamp: Date.now() })}
          onEndCall={() => dispatch({ type: 'END_CALL' })}
          onCloseFaceId={() => dispatch({ type: 'CLEAR_FACE_ID' })}
          onCloseSiri={() => dispatch({ type: 'SET_SIRI_OPEN', open: false })}
          onExecuteSiriIntent={handleExecuteSiriIntent}
          onFocusSiriInput={(el) => browserRef.current?.focusExternalInput(el, 'Ask Siri')}
          screenOverlay={
            capturedScreenshot ? (
              <ScreenshotReview
                screenshot={capturedScreenshot}
                onSave={handleSaveScreenshot}
                onUpdate={setCapturedScreenshot}
                onRemove={() => setCapturedScreenshot(null)}
              />
            ) : null
          }
        >
          <EmbeddedBrowser
            device={state.device}
            orientation={state.orientation}
            showAddressBar={state.showAddressBar}
            onEdgeTonesChange={handleEdgeTones}
            builtinTopInset={!state.showTopSafeArea && state.pushDefaultPagesDown ? MODEL_SPECS[state.models[state.device]].statusBarHeight : 0}
            showNavControls={state.showNavControls}
            touchDragMode={state.touchDragMode}
            siriOpen={state.siriOpen}
            keyboardOpen={state.keyboardOpen}
            resetCounter={state.resetCounter}
            onLoadingChange={handleLoadingChange}
            onSiteChange={handleSiteChange}
            onKeyboardFocusChange={handleKeyboardFocusChange}
            onNotify={(title, body) => pushNotification(title, body, 'Browser')}
            onOpenSiri={() => dispatch({ type: 'SET_SIRI_OPEN', open: true })}
            browserRef={browserRef}
          />
        </IPhoneFrame>

        {/* Floating Side Dock: Custom Minimize & Close above Cool Bottom Settings Button + Smooth Drop-Up Controls */}
        <FloatingControlDock
          state={state}
          onToggleSettings={() => dispatch({ type: 'TOGGLE_SETTINGS' })}
          onCyclePhoneScale={handleCycleScale}
          onSetPhoneScale={(scale) => dispatch({ type: 'SET_PHONE_SCALE', scale })}
          onSetPixelRatio={(mode) => dispatch({ type: 'SET_PIXEL_RATIO', mode })}
          onCaptureScreenshot={() => {
            void handleCaptureScreenshot();
          }}
          onMinimizeWindow={() => {
            window.electronAPI?.minimizeWindow().catch(() => {});
          }}
          onCloseWindow={() => {
            if (isElectron) {
              window.electronAPI?.closeWindow().catch(() => {});
            } else {
              dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
            }
          }}
          onReload={() => browserRef.current?.reload()}
          onToggleOrientation={() => dispatch({ type: 'TOGGLE_ORIENTATION' })}
          onVolumeHoldStart={handleVolumeHoldStart}
          onVolumeHoldEnd={handleVolumeHoldEnd}
          onToggleMute={() => dispatch({ type: 'TOGGLE_MUTE' })}
          onToggleAddressBar={() => dispatch({ type: 'TOGGLE_ADDRESS_BAR' })}
          onToggleNavControls={() => dispatch({ type: 'TOGGLE_NAV_CONTROLS' })}
          onToggleTopSafeArea={() => dispatch({ type: 'TOGGLE_TOP_SAFE_AREA' })}
          onToggleTopBlur={() => dispatch({ type: 'TOGGLE_TOP_BLUR' })}
          onToggleDevice={() => dispatch({ type: 'TOGGLE_DEVICE' })}
          onSetModel={(model) => dispatch({ type: 'SET_MODEL', model })}
          onTogglePushDefaultPages={() => dispatch({ type: 'TOGGLE_PUSH_DEFAULT_PAGES' })}
          onTriggerNotification={handleTriggerSampleNotification}
          onTriggerIncomingCall={handleTriggerCall}
          onTriggerFaceId={handleTriggerFaceId}
          onToggleFaceIdFailMode={() =>
            dispatch({ type: 'SET_FACE_ID_FAIL_MODE', shouldFail: !state.faceIdShouldFail })
          }
          onToggleSiri={() => dispatch({ type: 'SET_SIRI_OPEN', open: !state.siriOpen })}
          onToggleTouchDrag={() => dispatch({ type: 'TOGGLE_TOUCH_DRAG' })}
          onQuickNavigate={(url) => browserRef.current?.navigate(url)}
          onReset={() => dispatch({ type: 'RESET_SIMULATOR' })}
        />
      </div>
    </DesktopShell>
  );
}
