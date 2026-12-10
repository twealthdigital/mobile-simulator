import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Globe,
  Home,
  Lock,
  Mic,
  RotateCw,
  X,
} from 'lucide-react';
import {
  canGoBack,
  canGoForward,
  computeIframeWidthStyle,
  createBrowserHistory,
  createScrollChromeState,
  formatDisplayHost,
  goBackHistory,
  goForwardHistory,
  normalizeUrlInput,
  pushBrowserHistory,
  resolveNearestScreenBg,
  stepScrollChromeState,
  type BrowserHistoryState,
} from '../core/browserUtils';
import { applyVirtualKeyToValue, type VirtualKeyAction } from '../core/keyboardUtils';
import type { DeviceId, Orientation } from '../core/simulatorTypes';
import type { ElectronWebviewElement } from '../types/electron';
import { useTouchDragScroll } from '../hooks/useTouchDragScroll';
import { BuiltinMobileSites } from './BuiltinMobileSites';
import { IosKeyboard } from './IosKeyboard';

export interface EmbeddedBrowserHandle {
  reload: () => void;
  navigate: (rawInput: string) => void;
  reset: () => void;
  focusExternalInput: (el: HTMLInputElement | HTMLTextAreaElement, label: string) => void;
}

interface EmbeddedBrowserProps {
  device: DeviceId;
  orientation: Orientation;
  showAddressBar: boolean;
  builtinTopInset?: number;
  onEdgeTonesChange?: (tones: { top: 'light' | 'dark'; bottom: 'light' | 'dark' }) => void;
  showNavControls: boolean;
  touchDragMode: boolean;
  siriOpen: boolean;
  keyboardOpen: boolean;
  resetCounter: number;
  onLoadingChange: (isLoading: boolean, host: string) => void;
  onSiteChange?: (url: string, host: string) => void;
  onKeyboardFocusChange: (open: boolean, label?: string) => void;
  onNotify: (title: string, body: string) => void;
  onOpenSiri: () => void;
  browserRef: React.MutableRefObject<EmbeddedBrowserHandle | null>;
}

const DEFAULT_HOME_URL = 'sim://home';

export const EmbeddedBrowser: React.FC<EmbeddedBrowserProps> = ({
  device,
  orientation,
  showAddressBar,
  builtinTopInset = 0,
  onEdgeTonesChange,
  showNavControls,
  touchDragMode,
  siriOpen,
  keyboardOpen,
  resetCounter,
  onLoadingChange,
  onSiteChange,
  onKeyboardFocusChange,
  onNotify,
  onOpenSiri,
  browserRef,
}) => {
  const isElectron = Boolean(window.electronAPI?.isElectron);
  const isSamsung = device === 'samsung';

  const [history, setHistory] = useState<BrowserHistoryState>(() =>
    createBrowserHistory(DEFAULT_HOME_URL)
  );
  const currentUrl = history.entries[history.index] ?? DEFAULT_HOME_URL;

  const [addressDraft, setAddressDraft] = useState('');
  const [addressFocused, setAddressFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState<{ code?: number; message: string; url: string } | null>(
    null
  );
  const [electronCanBack, setElectronCanBack] = useState(false);
  const [electronCanForward, setElectronCanForward] = useState(false);
  const [activeInputText, setActiveInputText] = useState('');
  const [webviewMounted, setWebviewMounted] = useState(false);
  const [osScrollbarWidth, setOsScrollbarWidth] = useState(0);
  const [dockTheme, setDockTheme] = useState<{ color: string; isLight: boolean }>({
    color: '#090a0e',
    isLight: false,
  });
  const [scrollChromeHidden, setScrollChromeHidden] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollChromeRef = useRef(createScrollChromeState());
  const addressInputRef = useRef<HTMLInputElement | null>(null);
  const webviewElRef = useRef<ElectronWebviewElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const activeDomInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const loadTimerRef = useRef<number | null>(null);

  const [topTheme, setTopTheme] = useState<{ color: string; isLight: boolean }>({
    color: '#090a0e',
    isLight: false,
  });

  const isBuiltinPage = currentUrl.startsWith('sim://');

  const topIsLight = topTheme.isLight;
  const bottomIsLight = dockTheme.isLight;
  useEffect(() => {
    onEdgeTonesChange?.({
      top: topIsLight ? 'light' : 'dark',
      bottom: bottomIsLight ? 'light' : 'dark',
    });
  }, [topIsLight, bottomIsLight, onEdgeTonesChange]);

  useEffect(() => {
    if (isElectron) return;
    const measure = () => {
      if (!document.body) return;
      const probe = document.createElement('div');
      probe.setAttribute('data-sb-probe', 'true');
      probe.style.cssText =
        'position:fixed;top:-9999px;left:-9999px;width:100px;height:100px;overflow:scroll;visibility:hidden;pointer-events:none;';
      document.body.appendChild(probe);
      const width = Math.max(0, probe.offsetWidth - probe.clientWidth);
      document.body.removeChild(probe);
      setOsScrollbarWidth(width);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isElectron]);

  const sampleBuiltinBottomColor = useCallback(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller) return;
    const rect = scroller.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return;
    const cx = rect.left + rect.width / 2;
    const cy = Math.max(rect.top + 4, rect.bottom - 10);
    const hitStack = document.elementsFromPoint(cx, cy);
    const candidates: string[] = [];
    for (const el of hitStack) {
      if (scroller.contains(el)) {
        candidates.push(window.getComputedStyle(el).backgroundColor);
      }
    }
    const nextDockTheme = resolveNearestScreenBg(candidates, '#090a0e');
    setDockTheme((current) =>
      current.color === nextDockTheme.color ? current : nextDockTheme
    );

    // Colour of the page right under the status bar (first content row)
    const topStack = document.elementsFromPoint(cx, rect.top + builtinTopInset + 2);
    const topCandidates: string[] = [];
    for (const el of topStack) {
      if (scroller.contains(el) && el !== scroller) {
        topCandidates.push(window.getComputedStyle(el).backgroundColor);
      }
    }
    setTopTheme(resolveNearestScreenBg(topCandidates, '#090a0e'));
  }, [builtinTopInset]);

  useEffect(() => {
    if (loadError) {
      setDockTheme({ color: '#090a0e', isLight: false });
      return;
    }
    if (!isBuiltinPage) {
      setDockTheme({ color: '#090a0e', isLight: false });
      setTopTheme({ color: '#090a0e', isLight: false });
      return;
    }

    const scroller = scrollContainerRef.current;
    const raf = window.requestAnimationFrame(sampleBuiltinBottomColor);
    const t = window.setTimeout(sampleBuiltinBottomColor, 90);

    if (!scroller) {
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(t);
      };
    }

    const onScroll = () => {
      window.requestAnimationFrame(() => {
        sampleBuiltinBottomColor();
        const next = stepScrollChromeState(
          scrollChromeRef.current,
          scroller.scrollTop,
          performance.now(),
          { lockVisible: addressFocused || keyboardOpen || siriOpen }
        );
        scrollChromeRef.current = next;
        setScrollChromeHidden(next.hidden);
      });
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    const observer = new MutationObserver(() => {
      window.requestAnimationFrame(sampleBuiltinBottomColor);
    });
    observer.observe(scroller, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
      scroller.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [
    isBuiltinPage,
    currentUrl,
    loadError,
    sampleBuiltinBottomColor,
    addressFocused,
    keyboardOpen,
    siriOpen,
  ]);

  useEffect(() => {
    scrollChromeRef.current = createScrollChromeState();
    setScrollChromeHidden(false);
  }, [currentUrl, resetCounter]);

  useEffect(() => {
    if (addressFocused || keyboardOpen || siriOpen) {
      scrollChromeRef.current = {
        ...scrollChromeRef.current,
        hidden: false,
        accumulatedDelta: 0,
      };
      setScrollChromeHidden(false);
    }
  }, [addressFocused, keyboardOpen, siriOpen]);

  const clearTimers = () => {
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
      loadTimerRef.current = null;
    }
  };

  useEffect(() => {
    onSiteChange?.(currentUrl, formatDisplayHost(currentUrl));
  }, [currentUrl, onSiteChange]);

  const triggerLoadingPulse = useCallback(
    (host: string) => {
      clearTimers();
      setIsLoading(true);
      setLoadProgress(42);
      onLoadingChange(true, host);

      window.setTimeout(() => setLoadProgress(84), 50);
      loadTimerRef.current = window.setTimeout(() => {
        setLoadProgress(100);
        setIsLoading(false);
        onLoadingChange(false, host);
        window.setTimeout(() => setLoadProgress(0), 120);
      }, 150);
    },
    [onLoadingChange]
  );

  const navigateTo = useCallback(
    (rawInput: string) => {
      const normalized = normalizeUrlInput(rawInput, {
        useLiveSearchEngine: false,
      });
      if (normalized.error) {
        setLoadError({ message: normalized.error, url: rawInput });
        onNotify('Blocked Navigation', normalized.error);
        return;
      }

      setLoadError(null);
      setAddressFocused(false);
      onKeyboardFocusChange(false);
      setHistory((prev) => pushBrowserHistory(prev, normalized.url));
      setAddressDraft(
        normalized.url === DEFAULT_HOME_URL ? '' : formatDisplayHost(normalized.url)
      );

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }

      if (normalized.url.startsWith('sim://')) {
        setWebviewMounted(false);
        triggerLoadingPulse(normalized.displayHost);
        return;
      }

      if (isElectron) {
        setWebviewMounted(true);
        setIsLoading(true);
        setLoadProgress(24);
        onLoadingChange(true, normalized.displayHost);
        if (webviewElRef.current) {
          webviewElRef.current.loadURL(normalized.url).catch(() => {
            setLoadError({
              message: `Unable to reach ${normalized.url}. Verify the server is running or check your connection.`,
              url: normalized.url,
            });
            setIsLoading(false);
            onLoadingChange(false, normalized.displayHost);
          });
        }
      } else {
        setIsLoading(true);
        setLoadProgress(30);
        onLoadingChange(true, normalized.displayHost);
        clearTimers();
        loadTimerRef.current = window.setTimeout(() => {
          setIsLoading(false);
          setLoadProgress(0);
          onLoadingChange(false, normalized.displayHost);
        }, 750);
      }
    },
    [isElectron, onKeyboardFocusChange, onLoadingChange, onNotify, triggerLoadingPulse]
  );

  const handleReload = useCallback(() => {
    setLoadError(null);
    const host = formatDisplayHost(currentUrl);
    if (isElectron && !isBuiltinPage && webviewElRef.current) {
      setIsLoading(true);
      setLoadProgress(25);
      onLoadingChange(true, host);
      webviewElRef.current.reload();
      return;
    }
    triggerLoadingPulse(host);
    if (!isBuiltinPage && iframeRef.current) {
      const isLocalTarget = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(
        currentUrl
      );
      iframeRef.current.src = isLocalTarget
        ? currentUrl
        : `/api/frame-proxy?url=${encodeURIComponent(currentUrl)}`;
    }
  }, [currentUrl, isBuiltinPage, isElectron, onLoadingChange, triggerLoadingPulse]);

  const handleBack = useCallback(() => {
    if (isElectron && webviewMounted && webviewElRef.current?.canGoBack()) {
      webviewElRef.current.goBack();
      return;
    }
    if (!canGoBack(history)) return;
    const next = goBackHistory(history);
    const targetUrl = next.entries[next.index];
    setHistory(next);
    setLoadError(null);
    setAddressDraft(targetUrl === DEFAULT_HOME_URL ? '' : formatDisplayHost(targetUrl));
    if (targetUrl.startsWith('sim://')) {
      setWebviewMounted(false);
    }
    triggerLoadingPulse(formatDisplayHost(targetUrl));
  }, [history, isElectron, triggerLoadingPulse, webviewMounted]);

  const handleForward = useCallback(() => {
    if (isElectron && webviewMounted && webviewElRef.current?.canGoForward()) {
      webviewElRef.current.goForward();
      return;
    }
    if (!canGoForward(history)) return;
    const next = goForwardHistory(history);
    const targetUrl = next.entries[next.index];
    setHistory(next);
    setLoadError(null);
    setAddressDraft(targetUrl === DEFAULT_HOME_URL ? '' : formatDisplayHost(targetUrl));
    if (targetUrl.startsWith('sim://')) {
      setWebviewMounted(false);
    }
    triggerLoadingPulse(formatDisplayHost(targetUrl));
  }, [history, isElectron, triggerLoadingPulse, webviewMounted]);

  useEffect(() => {
    browserRef.current = {
      reload: handleReload,
      navigate: navigateTo,
      reset: () => {
        setHistory(createBrowserHistory(DEFAULT_HOME_URL));
        setAddressDraft('');
        setLoadError(null);
        setWebviewMounted(false);
        setIsLoading(false);
        setLoadProgress(0);
        setAddressFocused(false);
        activeDomInputRef.current = null;
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
        }
      },
      focusExternalInput: (el, label) => {
        activeDomInputRef.current = el;
        setAddressFocused(false);
        setActiveInputText(el.value);
        onKeyboardFocusChange(true, label);
      },
    };
  }, [browserRef, handleReload, navigateTo, onKeyboardFocusChange]);

  useEffect(() => {
    if (resetCounter > 0) {
      browserRef.current?.reset();
    }
  }, [resetCounter, browserRef]);

  // Single-finger Touch / Drag scrolling with momentum (no indicator inside phone screen)
  const { isDragging } = useTouchDragScroll({
    enabled: touchDragMode && (isBuiltinPage || !isElectron),
    containerRef: scrollContainerRef,
  });

  // Track focus on inputs inside built-in web content
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        activeDomInputRef.current = target;
        setAddressFocused(false);
        setActiveInputText(target.value);
        const associatedLabel =
          target.labels && target.labels.length > 0
            ? target.labels[0].textContent?.trim()
            : '';
        const label =
          target.getAttribute('aria-label') ||
          associatedLabel ||
          target.placeholder ||
          target.id ||
          'Web Input';
        onKeyboardFocusChange(true, label);
      }
    };

    container.addEventListener('focusin', handleFocusIn);
    return () => container.removeEventListener('focusin', handleFocusIn);
  }, [onKeyboardFocusChange]);

  // Listen for link clicks inside proxied preview iframes
  useEffect(() => {
    if (isElectron) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data as { type?: string; url?: string } | null;
      if (data?.type === 'sim-frame-navigate' && typeof data.url === 'string') {
        navigateTo(data.url);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isElectron, navigateTo]);

  // Wire Electron <webview> lifecycle + IPC events
  useEffect(() => {
    const wv = webviewElRef.current;
    if (!isElectron || !webviewMounted || !wv) return;

    const onStartLoading = () => {
      setIsLoading(true);
      setLoadProgress(35);
      setLoadError(null);
      onLoadingChange(true, formatDisplayHost(wv.getURL() || currentUrl));
    };

    const onStopLoading = () => {
      setIsLoading(false);
      setLoadProgress(100);
      window.setTimeout(() => setLoadProgress(0), 160);
      const url = wv.getURL() || currentUrl;
      const host = formatDisplayHost(url);
      setAddressDraft(host);
      setElectronCanBack(wv.canGoBack());
      setElectronCanForward(wv.canGoForward());
      onLoadingChange(false, host);
      onSiteChange?.(url, host);
      wv.send('sim:set-touch-drag', touchDragMode);
    };

    const onFailLoad = (
      e: Event & {
        errorCode?: number;
        errorDescription?: string;
        validatedURL?: string;
        isMainFrame?: boolean;
      }
    ) => {
      if (e.isMainFrame === false || e.errorCode === -3) return;
      setIsLoading(false);
      setLoadProgress(0);
      setLoadError({
        code: e.errorCode,
        message: e.errorDescription || 'Failed to load website.',
        url: e.validatedURL || currentUrl,
      });
      onLoadingChange(false, formatDisplayHost(currentUrl));
    };

    const onIpcMessage = (e: Event & { channel?: string; args?: unknown[] }) => {
      if (e.channel === 'sim:input-focus') {
        const payload = (e.args?.[0] as { label?: string; value?: string }) || {};
        activeDomInputRef.current = null;
        setAddressFocused(false);
        setActiveInputText(payload.value ?? '');
        onKeyboardFocusChange(true, payload.label || 'Web Input');
      } else if (e.channel === 'sim:input-blur') {
        setAddressFocused(false);
        addressInputRef.current?.blur();
        onKeyboardFocusChange(false);
      } else if (e.channel === 'sim:input-value') {
        const val = String(e.args?.[0] ?? '');
        setActiveInputText(val);
      } else if (e.channel === 'sim:bottom-bg') {
        const rawColor = String(e.args?.[0] ?? '');
        if (rawColor) {
          setDockTheme(resolveNearestScreenBg([rawColor], '#090a0e'));
        }
      } else if (e.channel === 'sim:top-bg') {
        const rawTop = String(e.args?.[0] ?? '');
        if (rawTop) {
          setTopTheme(resolveNearestScreenBg([rawTop], '#090a0e'));
        }
      } else if (e.channel === 'sim:scroll-chrome') {
        const dir = String(e.args?.[0] ?? '');
        if (!addressFocused && !keyboardOpen && !siriOpen) {
          setScrollChromeHidden(dir === 'hide');
        }
      }
    };

    wv.addEventListener('did-start-loading', onStartLoading);
    wv.addEventListener('did-stop-loading', onStopLoading);
    wv.addEventListener('did-fail-load', onFailLoad as EventListener);
    wv.addEventListener('ipc-message', onIpcMessage as EventListener);

    return () => {
      wv.removeEventListener('did-start-loading', onStartLoading);
      wv.removeEventListener('did-stop-loading', onStopLoading);
      wv.removeEventListener('did-fail-load', onFailLoad as EventListener);
      wv.removeEventListener('ipc-message', onIpcMessage as EventListener);
    };
  }, [isElectron, webviewMounted, currentUrl, touchDragMode, onLoadingChange, onKeyboardFocusChange]);

  useEffect(() => {
    if (isElectron && webviewMounted && webviewElRef.current) {
      try {
        webviewElRef.current.send('sim:set-touch-drag', touchDragMode);
      } catch {
        // webview not ready yet
      }
    }
  }, [isElectron, webviewMounted, touchDragMode]);

  const handleVirtualKeyAction = useCallback(
    (action: VirtualKeyAction) => {
      if (addressFocused && addressInputRef.current) {
        const input = addressInputRef.current;
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        const res = applyVirtualKeyToValue(input.value, start, end, action);
        setAddressDraft(res.nextValue);
        setActiveInputText(res.nextValue);
        requestAnimationFrame(() => {
          input.setSelectionRange(res.nextCaret, res.nextCaret);
        });
        if (res.shouldSubmit) {
          navigateTo(res.nextValue);
        }
        return;
      }

      if (isElectron && webviewMounted && webviewElRef.current) {
        webviewElRef.current.send('sim:virtual-key', action);
        if (action.type === 'enter') {
          onKeyboardFocusChange(false);
        }
        return;
      }

      const target = activeDomInputRef.current;
      if (target) {
        const start = target.selectionStart ?? target.value.length;
        const end = target.selectionEnd ?? target.value.length;
        const res = applyVirtualKeyToValue(target.value, start, end, action);

        const proto =
          target instanceof HTMLTextAreaElement
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;
        const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(target, res.nextValue);
        } else {
          target.value = res.nextValue;
        }
        target.dispatchEvent(new Event('input', { bubbles: true }));
        setActiveInputText(res.nextValue);

        requestAnimationFrame(() => {
          try {
            target.setSelectionRange(res.nextCaret, res.nextCaret);
          } catch {
            // ignore
          }
        });

        if (res.shouldSubmit) {
          if (target instanceof HTMLInputElement && target.form) {
            target.form.requestSubmit();
          }
          target.blur();
          activeDomInputRef.current = null;
          onKeyboardFocusChange(false);
        }
      }
    },
    [addressFocused, isElectron, webviewMounted, navigateTo, onKeyboardFocusChange]
  );

  const handleKeyboardDismiss = useCallback(() => {
    setAddressFocused(false);
    addressInputRef.current?.blur();
    activeDomInputRef.current?.blur();
    activeDomInputRef.current = null;
    if (isElectron && webviewMounted && webviewElRef.current) {
      webviewElRef.current.send('sim:blur-active');
    }
    onKeyboardFocusChange(false);
  }, [isElectron, webviewMounted, onKeyboardFocusChange]);

  // Like iOS: tapping anywhere outside the keyboard (and outside the field being
  // edited) slides the keyboard away. Taps inside the embedded <webview> are
  // reported by the guest preload as `sim:input-blur`.
  useEffect(() => {
    const root = rootRef.current;
    if (!keyboardOpen || !root) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest) return;
      if (target.closest('[data-testid="ios-keyboard"], [data-testid="samsung-keyboard"]')) return;
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (addressFocused && target.closest('[data-testid="browser-chrome-dock"]')) return;
      handleKeyboardDismiss();
    };
    root.addEventListener('pointerdown', onPointerDown, true);
    return () => root.removeEventListener('pointerdown', onPointerDown, true);
  }, [keyboardOpen, addressFocused, handleKeyboardDismiss]);

  const focusAddressInput = () => {
    addressInputRef.current?.focus();
  };

  const canBack =
    isElectron && webviewMounted ? electronCanBack : canGoBack(history);
  const canForward =
    isElectron && webviewMounted ? electronCanForward : canGoForward(history);

  const showBottomDock = (showAddressBar || showNavControls) && !siriOpen;

  return (
    <div ref={rootRef} className="relative flex-1 min-h-0 flex flex-col bg-[#08090c]">
      {/* Top Loading Progress Hairline */}
      {loadProgress > 0 && (
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 z-30 h-[2.5px] bg-white/10"
        >
          <div
            className="h-full bg-sky-400 transition-all duration-200 ease-out"
            style={{ width: `${loadProgress}%` }}
          />
        </div>
      )}

      {/* Main Web Content Viewport (zero scrollbar, zero scrollbar gutter) */}
      <div
        ref={scrollContainerRef}
        data-testid="browser-viewport"
        style={isBuiltinPage && builtinTopInset > 0 ? { paddingTop: builtinTopInset, backgroundColor: topTheme.color } : undefined}
        className={`relative flex-1 min-h-0 overflow-x-hidden ios-scroll-hide ${
          isBuiltinPage ? 'overflow-y-auto' : 'overflow-y-hidden'
        } ${
          touchDragMode
            ? isDragging
              ? 'cursor-grabbing select-none'
              : 'cursor-grab select-none'
            : ''
        }`}
      >
        {loadError ? (
          <div className="h-full flex flex-col items-center justify-center px-6 text-center bg-zinc-950 text-zinc-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6 text-rose-400" />
            </div>
            <h2 className="text-base font-display font-semibold text-white">
              Cannot Load Page
            </h2>
            <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed max-w-[280px]">
              {loadError.message}
            </p>
            <div className="flex items-center gap-2 mt-4">
              <button
                type="button"
                onClick={handleReload}
                className="px-4 py-2 rounded-full bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white transition-colors"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => navigateTo(DEFAULT_HOME_URL)}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-medium text-zinc-200 transition-colors"
              >
                Home
              </button>
            </div>
          </div>
        ) : isBuiltinPage ? (
          <BuiltinMobileSites
            currentUrl={currentUrl}
            onNavigate={navigateTo}
            onNotify={onNotify}
            onFocusSearchBar={focusAddressInput}
          />
        ) : isElectron && webviewMounted ? (
          <webview
            ref={webviewElRef as React.RefObject<never>}
            src={currentUrl}
            preload={window.electronAPI?.webviewPreloadUrl}
            partition="persist:iphone18sim"
            allowpopups={false}
            className="w-full h-full border-0 bg-white"
          />
        ) : (
          <div className="relative w-full h-full overflow-hidden bg-zinc-950">
            <iframe
              ref={iframeRef}
              title="Simulated iPhone Web Viewport"
              src={
                /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(currentUrl)
                  ? currentUrl
                  : `/api/frame-proxy?url=${encodeURIComponent(currentUrl)}`
              }
              onLoad={() => {
                setIsLoading(false);
                setLoadProgress(0);
                onLoadingChange(false, formatDisplayHost(currentUrl));
                try {
                  const win = iframeRef.current?.contentWindow;
                  const doc = iframeRef.current?.contentDocument;
                  if (doc && win) {
                    const sampleSameOrigin = () => {
                      const cx = Math.max(1, Math.floor((doc.documentElement?.clientWidth || 300) / 2));
                      const cy = Math.max(1, (doc.documentElement?.clientHeight || 500) - 8);
                      const hit = doc.elementFromPoint(cx, cy) as HTMLElement | null;
                      const candidates: string[] = [];
                      let node: HTMLElement | null = hit;
                      while (node) {
                        candidates.push(win.getComputedStyle(node).backgroundColor || '');
                        node = node.parentElement;
                      }
                      if (doc.body) {
                        candidates.push(win.getComputedStyle(doc.body).backgroundColor || '');
                      }
                      if (doc.documentElement) {
                        candidates.push(win.getComputedStyle(doc.documentElement).backgroundColor || '');
                      }
                      setDockTheme(resolveNearestScreenBg(candidates, '#090a0e'));

                      const topHit = doc.elementFromPoint(cx, 6) as HTMLElement | null;
                      const topCandidates: string[] = [];
                      let topNode: HTMLElement | null = topHit;
                      while (topNode) {
                        topCandidates.push(win.getComputedStyle(topNode).backgroundColor || '');
                        topNode = topNode.parentElement;
                      }
                      if (doc.body) {
                        topCandidates.push(win.getComputedStyle(doc.body).backgroundColor || '');
                      }
                      if (doc.documentElement) {
                        topCandidates.push(win.getComputedStyle(doc.documentElement).backgroundColor || '');
                      }
                      const nextTopTheme = resolveNearestScreenBg(topCandidates, '#090a0e');
                      setTopTheme((current) =>
                        current.color === nextTopTheme.color ? current : nextTopTheme
                      );
                    };
                    let sampleFrame = 0;
                    const scheduleToneSample = () => {
                      if (sampleFrame) return;
                      sampleFrame = win.requestAnimationFrame(() => {
                        sampleFrame = 0;
                        sampleSameOrigin();
                      });
                    };
                    sampleSameOrigin();
                    win.setTimeout(sampleSameOrigin, 220);
                    win.setTimeout(sampleSameOrigin, 850);
                    win.addEventListener('scroll', scheduleToneSample, { passive: true });
                    win.addEventListener(
                      'scroll',
                      () => {
                        const y = win.scrollY || doc.documentElement?.scrollTop || 0;
                        const next = stepScrollChromeState(
                          scrollChromeRef.current,
                          y,
                          performance.now(),
                          { lockVisible: addressFocused || keyboardOpen || siriOpen }
                        );
                        scrollChromeRef.current = next;
                        setScrollChromeHidden(next.hidden);
                      },
                      { passive: true }
                    );
                  }
                } catch {
                  // Cross-origin iframe keeps nearest dark OLED fallback
                }
              }}
              onError={() => {
                setLoadError({
                  message:
                    'This site blocked embedded preview framing. Use the Windows Electron desktop app for unrestricted Chromium browsing.',
                  url: currentUrl,
                });
              }}
              style={{
                width: computeIframeWidthStyle(osScrollbarWidth),
                height: '100%',
              }}
              className="border-0 bg-white block"
              sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
            />
          </div>
        )}
      </div>

      {/* Latest iOS 26 Liquid Glass Bottom Dock (Collapses on scroll down, returns on scroll up) */}
      {showBottomDock && (() => {
        const isCollapsed = scrollChromeHidden && !(keyboardOpen && addressFocused);
        return (
          <div
            data-testid="browser-chrome-dock"
            data-dock-light={dockTheme.isLight ? 'true' : 'false'}
            data-scroll-hidden={isCollapsed ? 'true' : 'false'}
            style={{
              backgroundColor: isSamsung ? (dockTheme.isLight ? '#edf0f5' : '#1b1e25') : dockTheme.color,
              maxHeight: isCollapsed ? 0 : 120,
              opacity: isCollapsed ? 0 : 1,
              paddingTop: isCollapsed ? 0 : 8,
              paddingBottom: isCollapsed ? 0 : keyboardOpen && addressFocused ? 8 : 22,
              // Keeps the dock's in-flow height constant (8 + 14 = 22) so the page above never moves.
              marginBottom: !isCollapsed && keyboardOpen && addressFocused ? 14 : 0,
              borderTopWidth: isCollapsed ? 0 : 1,
              // While editing the address the dock floats above the keyboard sheet
              // instead of resizing the page.
              transform:
                keyboardOpen && addressFocused && keyboardHeight > 0
                  ? `translateY(-${Math.max(0, keyboardHeight - 14)}px)`
                  : undefined,
            }}
            className={`relative z-30 shrink-0 overflow-hidden px-3 flex flex-col items-center gap-2 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isCollapsed ? 'pointer-events-none' : ''
            } ${isSamsung ? (dockTheme.isLight ? 'border-black/10' : 'border-white/10') : dockTheme.isLight ? 'border-black/10' : 'border-white/[0.06]'}`}
          >
            <div
              className={`w-full flex flex-col items-center gap-2 transition-transform duration-200 ${
                isCollapsed ? 'translate-y-4' : 'translate-y-0'
              }`}
            >
          {showAddressBar && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigateTo(addressDraft);
              }}
              className="w-full flex items-center gap-2"
            >
              {showNavControls && !keyboardOpen && !isSamsung && (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={!canBack}
                  aria-label="Navigate Back"
                  className={`w-10 h-10 rounded-full hover:brightness-110 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center shrink-0 transition-all ${
                    dockTheme.isLight
                      ? 'liquid-glass-pill-light text-zinc-900'
                      : 'liquid-glass-pill text-white'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}

              <div
                className={`relative flex-1 flex items-center h-11 px-3.5 transition-all ${
                  isSamsung
                    ? dockTheme.isLight
                      ? 'rounded-[18px] bg-white border border-black/10 shadow-sm'
                      : 'rounded-[18px] bg-[#2b3039] border border-white/10 shadow-inner'
                    : `rounded-full ${dockTheme.isLight ? 'liquid-glass-pill-light' : 'liquid-glass-pill'}`
                }`}
              >
                <label htmlFor="safari-address-input" className="sr-only">
                  Browser Address Bar
                </label>
                <span className="mr-2 flex items-center pointer-events-none shrink-0">
                  {currentUrl.startsWith('https://') || isBuiltinPage ? (
                    <Lock
                      className={`w-3.5 h-3.5 ${
                        dockTheme.isLight ? 'text-emerald-600' : 'text-emerald-400'
                      }`}
                    />
                  ) : (
                    <Globe
                      className={`w-3.5 h-3.5 ${
                        dockTheme.isLight ? 'text-sky-600' : 'text-sky-400'
                      }`}
                    />
                  )}
                </span>
                <input
                  ref={addressInputRef}
                  id="safari-address-input"
                  type="text"
                  value={addressDraft}
                  onFocus={() => {
                    setAddressFocused(true);
                    activeDomInputRef.current = null;
                    const raw = isBuiltinPage && !currentUrl.startsWith('sim://search') ? '' : currentUrl;
                    setAddressDraft(raw);
                    setActiveInputText(raw);
                    onKeyboardFocusChange(true, 'Search or Website');
                  }}
                  onChange={(e) => {
                    setAddressDraft(e.target.value);
                    setActiveInputText(e.target.value);
                  }}
                  placeholder="Search or enter website"
                  className={`flex-1 min-w-0 bg-transparent text-[13px] font-medium focus:outline-none ${
                    isSamsung ? 'text-left' : 'text-center focus:text-left'
                  } ${
                    dockTheme.isLight
                      ? 'text-zinc-950 placeholder:text-zinc-500'
                      : 'text-white placeholder:text-zinc-300/75'
                  }`}
                />
                <div className="flex items-center gap-0.5 ml-1.5 shrink-0">
                  {addressFocused && addressDraft ? (
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setAddressDraft('');
                        setActiveInputText('');
                      }}
                      aria-label="Clear address bar"
                      className={`p-1.5 rounded-full transition-colors ${
                        dockTheme.isLight
                          ? 'text-zinc-500 hover:text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenSiri}
                      aria-label="Ask Siri"
                      className={`p-1.5 rounded-full transition-colors ${
                        dockTheme.isLight
                          ? 'text-zinc-600 hover:text-sky-600'
                          : 'text-zinc-200 hover:text-sky-300'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {keyboardOpen && addressFocused ? (
                    <button
                      type="submit"
                      onMouseDown={(e) => e.preventDefault()}
                      className="px-3 py-1 rounded-full bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white transition-colors"
                    >
                      Go
                    </button>
                  ) : (!isSamsung || !showNavControls || keyboardOpen) ? (
                    <button
                      type="button"
                      onClick={handleReload}
                      aria-label="Reload current page"
                      className={`p-1.5 rounded-full transition-colors ${
                        dockTheme.isLight
                          ? 'text-zinc-600 hover:text-zinc-950'
                          : 'text-zinc-200 hover:text-white'
                      }`}
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-sky-400' : ''}`} />
                    </button>
                  ) : null}
                </div>
              </div>

              {showNavControls && !keyboardOpen && !isSamsung && (
                <button
                  type="button"
                  onClick={handleForward}
                  disabled={!canForward}
                  aria-label="Navigate Forward"
                  className={`w-10 h-10 rounded-full hover:brightness-110 disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center shrink-0 transition-all ${
                    dockTheme.isLight
                      ? 'liquid-glass-pill-light text-zinc-900'
                      : 'liquid-glass-pill text-white'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </form>
          )}

          {/* Standalone compact Liquid Glass Nav Pill when Address Bar is hidden */}
          {!showAddressBar && showNavControls && !keyboardOpen && !isSamsung && (
            <div
              className={`rounded-full px-3 h-10 flex items-center gap-3 ${
                dockTheme.isLight ? 'liquid-glass-pill-light' : 'liquid-glass-pill'
              }`}
            >
              <button
                type="button"
                onClick={handleBack}
                disabled={!canBack}
                aria-label="Navigate Back"
                className={`p-1.5 rounded-full disabled:opacity-30 disabled:pointer-events-none transition-colors ${
                  dockTheme.isLight
                    ? 'text-zinc-800 hover:bg-black/5'
                    : 'text-zinc-100 hover:bg-white/10'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleForward}
                disabled={!canForward}
                aria-label="Navigate Forward"
                className={`p-1.5 rounded-full disabled:opacity-30 disabled:pointer-events-none transition-colors ${
                  dockTheme.isLight
                    ? 'text-zinc-800 hover:bg-black/5'
                    : 'text-zinc-100 hover:bg-white/10'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo(DEFAULT_HOME_URL)}
                aria-label="Go to Start Page"
                className={`p-1.5 rounded-full transition-colors ${
                  dockTheme.isLight
                    ? 'text-zinc-800 hover:bg-black/5'
                    : 'text-zinc-100 hover:bg-white/10'
                }`}
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleReload}
                aria-label="Reload current page"
                className={`p-1.5 rounded-full transition-colors ${
                  dockTheme.isLight
                    ? 'text-zinc-800 hover:bg-black/5'
                    : 'text-zinc-100 hover:bg-white/10'
                }`}
              >
                <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-sky-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onOpenSiri}
                aria-label="Ask Siri"
                className={`p-1.5 rounded-full transition-colors ${
                  dockTheme.isLight
                    ? 'text-sky-600 hover:bg-black/5'
                    : 'text-sky-300 hover:bg-white/10'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {isSamsung && showNavControls && !keyboardOpen && (
            <div
              data-testid="samsung-browser-navigation"
              className={`w-full h-9 flex items-center justify-around ${
                dockTheme.isLight ? 'text-slate-700' : 'text-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={handleBack}
                disabled={!canBack}
                aria-label="Android navigate back"
                className={`w-10 h-8 rounded-xl flex items-center justify-center disabled:opacity-30 ${
                  dockTheme.isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'
                }`}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo(DEFAULT_HOME_URL)}
                aria-label="Android home"
                className={`w-10 h-8 rounded-xl flex items-center justify-center ${
                  dockTheme.isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'
                }`}
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleForward}
                disabled={!canForward}
                aria-label="Android navigate forward"
                className={`w-10 h-8 rounded-xl flex items-center justify-center disabled:opacity-30 ${
                  dockTheme.isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'
                }`}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleReload}
                aria-label="Android reload page"
                className={`w-10 h-8 rounded-xl flex items-center justify-center ${
                  dockTheme.isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'
                }`}
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
          )}
            </div>
          </div>
        );
      })()}

      {/* Simulated iOS Keyboard */}
      <IosKeyboard
        variant={isSamsung ? 'samsung' : 'ios'}
        visible={keyboardOpen}
        currentText={activeInputText}
        returnLabel={addressFocused ? 'Go' : 'Return'}
        compact={orientation === 'landscape'}
        onKeyAction={handleVirtualKeyAction}
        onDismiss={handleKeyboardDismiss}
        onHeightChange={setKeyboardHeight}
      />
    </div>
  );
};
