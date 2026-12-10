export interface NormalizedNavigation {
  url: string;
  displayHost: string;
  isSearch: boolean;
  isLocalhost: boolean;
  isBuiltin: boolean;
  error?: string;
}

export interface BrowserHistoryState {
  entries: string[];
  index: number;
}

const UNSAFE_PROTOCOL_RE = /^(javascript|vbscript|data|file):/i;
const LOCALHOST_RE = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/.*)?$/i;
const HAS_PROTOCOL_RE = /^https?:\/\//i;
const BUILTIN_PROTOCOL_RE = /^sim:\/\/[a-z0-9-]+(\?.*)?$/i;
const DOMAIN_LIKE_RE = /^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i;

export function normalizeUrlInput(
  rawInput: string,
  options: { useLiveSearchEngine?: boolean } = {}
): NormalizedNavigation {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      url: 'sim://home',
      displayHost: 'Search or enter website',
      isSearch: false,
      isLocalhost: false,
      isBuiltin: true,
    };
  }

  if (UNSAFE_PROTOCOL_RE.test(trimmed)) {
    return {
      url: '',
      displayHost: 'Blocked URL',
      isSearch: false,
      isLocalhost: false,
      isBuiltin: false,
      error: 'Blocked unsafe protocol. Only http, https, localhost, and simulator pages are permitted.',
    };
  }

  if (BUILTIN_PROTOCOL_RE.test(trimmed)) {
    const lowerUrl = trimmed.startsWith('sim://search')
      ? `sim://search${trimmed.slice('sim://search'.length)}`
      : trimmed.toLowerCase();
    return {
      url: lowerUrl,
      displayHost: formatDisplayHost(lowerUrl),
      isSearch: lowerUrl.startsWith('sim://search'),
      isLocalhost: false,
      isBuiltin: true,
    };
  }

  if (HAS_PROTOCOL_RE.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const isLocalhost =
        parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname === '::1';
      return {
        url: parsed.toString(),
        displayHost: formatDisplayHost(parsed.toString()),
        isSearch: false,
        isLocalhost,
        isBuiltin: false,
      };
    } catch {
      return {
        url: '',
        displayHost: 'Invalid URL',
        isSearch: false,
        isLocalhost: false,
        isBuiltin: false,
        error: 'The address entered is not a valid URL.',
      };
    }
  }

  if (LOCALHOST_RE.test(trimmed)) {
    const url = `http://${trimmed}`;
    return {
      url,
      displayHost: formatDisplayHost(url),
      isSearch: false,
      isLocalhost: true,
      isBuiltin: false,
    };
  }

  if (!trimmed.includes(' ') && DOMAIN_LIKE_RE.test(trimmed)) {
    const url = `https://${trimmed}`;
    return {
      url,
      displayHost: formatDisplayHost(url),
      isSearch: false,
      isLocalhost: false,
      isBuiltin: false,
    };
  }

  // Treat as search query: Electron webview loads live search engine; browser preview uses sim://search (live API, no X-Frame-Options refusal)
  const searchUrl = options.useLiveSearchEngine
    ? `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`
    : `sim://search?q=${encodeURIComponent(trimmed)}`;

  return {
    url: searchUrl,
    displayHost: trimmed,
    isSearch: true,
    isLocalhost: false,
    isBuiltin: !options.useLiveSearchEngine,
  };
}

export function formatDisplayHost(url: string): string {
  if (url === 'sim://home') return 'Search or enter website';
  if (url.startsWith('sim://search')) {
    const qIdx = url.indexOf('?q=');
    if (qIdx !== -1) {
      return decodeURIComponent(url.slice(qIdx + 3));
    }
    return 'Search';
  }
  if (url === 'sim://lab') return 'Touch & Input Lab';
  if (url === 'sim://shop') return 'Titanium Studio';
  if (url === 'sim://notes') return 'Liquid Notes';
  if (url.startsWith('sim://')) return url.replace('sim://', '');

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('duckduckgo.com') && parsed.searchParams.get('q')) {
      return parsed.searchParams.get('q') || 'Search';
    }
    const host = parsed.hostname.replace(/^www\./, '');
    return parsed.port ? `${host}:${parsed.port}` : host;
  } catch {
    return url;
  }
}

export function createBrowserHistory(initialUrl: string): BrowserHistoryState {
  return {
    entries: [initialUrl],
    index: 0,
  };
}

export function pushBrowserHistory(state: BrowserHistoryState, url: string): BrowserHistoryState {
  if (state.entries[state.index] === url) {
    return state;
  }
  const truncated = state.entries.slice(0, state.index + 1);
  return {
    entries: [...truncated, url],
    index: truncated.length,
  };
}

export function canGoBack(state: BrowserHistoryState): boolean {
  return state.index > 0;
}

export function canGoForward(state: BrowserHistoryState): boolean {
  return state.index < state.entries.length - 1;
}

export function goBackHistory(state: BrowserHistoryState): BrowserHistoryState {
  if (!canGoBack(state)) return state;
  return { ...state, index: state.index - 1 };
}

export function goForwardHistory(state: BrowserHistoryState): BrowserHistoryState {
  if (!canGoForward(state)) return state;
  return { ...state, index: state.index + 1 };
}

export function computeIframeWidthStyle(nativeScrollbarWidth: number): string {
  if (!Number.isFinite(nativeScrollbarWidth) || nativeScrollbarWidth <= 0) {
    return '100%';
  }
  const clamped = Math.min(32, Math.round(nativeScrollbarWidth));
  return `calc(100% + ${clamped}px)`;
}

function parseRgbChannels(cssColor: string): [number, number, number, number] | null {
  const trimmed = cssColor.trim().toLowerCase();
  if (!trimmed || trimmed === 'transparent') return null;

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([0-9.]+))?\s*\)$/
  );
  if (rgbMatch) {
    const r = Math.min(255, Number(rgbMatch[1]));
    const g = Math.min(255, Number(rgbMatch[2]));
    const b = Math.min(255, Number(rgbMatch[3]));
    const a = rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1;
    return [r, g, b, Number.isFinite(a) ? a : 1];
  }

  const hexMatch = trimmed.match(/^#([0-9a-f]{6})$/i);
  if (hexMatch) {
    const hex = hexMatch[1];
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
      1,
    ];
  }

  return null;
}

export function isOpaqueCssColor(cssColor: string): boolean {
  const channels = parseRgbChannels(cssColor);
  if (!channels) return false;
  return channels[3] >= 0.2;
}

export function isLightCssColor(cssColor: string): boolean {
  const channels = parseRgbChannels(cssColor);
  if (!channels) return false;
  const [r, g, b] = channels;
  const linearize = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
  return luminance > 0.179;
}

export function resolveNearestScreenBg(
  candidates: string[],
  fallback = '#090a0e'
): { color: string; isLight: boolean } {
  for (const candidate of candidates) {
    if (isOpaqueCssColor(candidate)) {
      const channels = parseRgbChannels(candidate)!;
      const solid = `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
      return { color: solid, isLight: isLightCssColor(solid) };
    }
  }
  return { color: fallback, isLight: isLightCssColor(fallback) };
}

export interface ScrollChromeState {
  hidden: boolean;
  lastScrollTop: number;
  accumulatedDelta: number;
  cooldownUntil: number;
}

export function createScrollChromeState(): ScrollChromeState {
  return {
    hidden: false,
    lastScrollTop: 0,
    accumulatedDelta: 0,
    cooldownUntil: 0,
  };
}

export function stepScrollChromeState(
  prev: ScrollChromeState,
  currentScrollTop: number,
  nowMs: number,
  options: { lockVisible?: boolean } = {}
): ScrollChromeState {
  const clampedTop = Math.max(0, currentScrollTop);
  if (options.lockVisible) {
    return {
      hidden: false,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: prev.cooldownUntil,
    };
  }

  if (nowMs < prev.cooldownUntil) {
    return {
      ...prev,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
    };
  }

  const delta = clampedTop - prev.lastScrollTop;
  if (clampedTop <= 4 && prev.hidden) {
    return {
      hidden: false,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: nowMs + 340,
    };
  }

  const sameDirection =
    (prev.accumulatedDelta >= 0 && delta >= 0) ||
    (prev.accumulatedDelta <= 0 && delta <= 0);
  const nextAccum = sameDirection ? prev.accumulatedDelta + delta : delta;

  if (!prev.hidden && nextAccum > 18 && clampedTop > 12) {
    return {
      hidden: true,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: nowMs + 340,
    };
  }

  if (prev.hidden && nextAccum < -14) {
    return {
      hidden: false,
      lastScrollTop: clampedTop,
      accumulatedDelta: 0,
      cooldownUntil: nowMs + 340,
    };
  }

  return {
    ...prev,
    lastScrollTop: clampedTop,
    accumulatedDelta: nextAccum,
  };
}

