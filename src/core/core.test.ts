import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeUrlInput,
  createBrowserHistory,
  pushBrowserHistory,
  canGoBack,
  canGoForward,
  goBackHistory,
  goForwardHistory,
  computeIframeWidthStyle,
  resolveNearestScreenBg,
  createScrollChromeState,
  stepScrollChromeState,
} from './browserUtils';
import { applyVirtualKeyToValue, getPredictiveSuggestions } from './keyboardUtils';
import {
  INITIAL_SIMULATOR_STATE,
  simulatorReducer,
  resolveActiveIslandMode,
} from './simulatorReducer';
import {
  computeReleaseVelocity,
  stepMomentumDecay,
  detectSwipeDirection,
} from './touchPhysics';
import { parseSiriCommand } from './siriUtils';
import {
  computeFloatingWindowSize,
  DEFAULT_PHONE_SCALE,
  PHONE_BASE_LANDSCAPE,
  PHONE_BASE_PORTRAIT,
} from './windowSizing';
import { DEFAULT_MODELS, DEVICE_MODELS, MODEL_SPECS } from './deviceSpecs';
import {
  isSafePublicProxyUrl,
  isWikipediaDomain,
  parseBingImageResults,
  parseBingRssResults,
} from './webSearch';

test('normalizeUrlInput handles localhost ports, domains, searches, and blocks unsafe schemes', () => {
  const local3000 = normalizeUrlInput('localhost:3000');
  assert.equal(local3000.url, 'http://localhost:3000');
  assert.equal(local3000.isLocalhost, true);
  assert.equal(local3000.error, undefined);

  const local5173 = normalizeUrlInput('http://localhost:5173/dashboard');
  assert.equal(local5173.url, 'http://localhost:5173/dashboard');
  assert.equal(local5173.isLocalhost, true);

  const domain = normalizeUrlInput('apple.com');
  assert.equal(domain.url, 'https://apple.com');
  assert.equal(domain.isSearch, false);

  const queryPreview = normalizeUrlInput('liquid glass ios 26');
  assert.equal(queryPreview.isSearch, true);
  assert.equal(queryPreview.url, 'sim://search?q=liquid%20glass%20ios%2026');

  const queryLive = normalizeUrlInput('liquid glass ios 26', { useLiveSearchEngine: true });
  assert.equal(queryLive.isSearch, true);
  assert.ok(queryLive.url.includes('duckduckgo.com/?q='));

  const blocked = normalizeUrlInput('javascript:alert(1)');
  assert.ok(blocked.error);
  assert.equal(blocked.url, '');
});

test('browser history stack supports push, back, forward, and branch truncation', () => {
  let h = createBrowserHistory('sim://home');
  assert.equal(canGoBack(h), false);
  assert.equal(canGoForward(h), false);

  h = pushBrowserHistory(h, 'sim://lab');
  h = pushBrowserHistory(h, 'http://localhost:3000');
  assert.equal(canGoBack(h), true);
  assert.equal(canGoForward(h), false);

  h = goBackHistory(h);
  assert.equal(h.entries[h.index], 'sim://lab');
  assert.equal(canGoForward(h), true);

  h = pushBrowserHistory(h, 'sim://notes');
  assert.equal(canGoForward(h), false);
  assert.deepEqual(h.entries, ['sim://home', 'sim://lab', 'sim://notes']);

  h = goBackHistory(h);
  h = goForwardHistory(h);
  assert.equal(h.entries[h.index], 'sim://notes');
});

test('applyVirtualKeyToValue edits text, handles emoji backspace, word replacement, and enter', () => {
  let res = applyVirtualKeyToValue('Hel', 3, 3, { type: 'char', value: 'lo' });
  assert.equal(res.nextValue, 'Hello');
  assert.equal(res.nextCaret, 5);

  res = applyVirtualKeyToValue('Hello', 5, 5, { type: 'space' });
  assert.equal(res.nextValue, 'Hello ');

  res = applyVirtualKeyToValue('Hi 😀', 5, 5, { type: 'backspace' });
  assert.equal(res.nextValue, 'Hi ');
  assert.equal(res.nextCaret, 3);

  res = applyVirtualKeyToValue('Tit', 3, 3, { type: 'replace-word', value: 'Titanium' });
  assert.equal(res.nextValue, 'Titanium ');
  assert.equal(res.nextCaret, 9);

  const enter = applyVirtualKeyToValue('search', 6, 6, { type: 'enter' });
  assert.equal(enter.shouldSubmit, true);

  const suggestions = getPredictiveSuggestions('loc');
  assert.equal(suggestions[0], 'localhost:3000');
});

test('simulatorReducer manages volume clamping, mute, orientation, Face ID, and Dynamic Island priority', () => {
  let state = INITIAL_SIMULATOR_STATE;
  state = simulatorReducer(state, { type: 'VOLUME_UP', step: 5 });
  assert.equal(state.volume, 70);
  assert.equal(state.volumeHudVisible, true);

  state = simulatorReducer(state, { type: 'SET_VOLUME_PRESS', direction: 'up' });
  assert.equal(state.volumePressDirection, 'up');
  state = simulatorReducer(state, { type: 'HIDE_VOLUME_HUD' });
  assert.equal(state.volumeHudVisible, true);
  state = simulatorReducer(state, { type: 'SET_VOLUME_PRESS', direction: null });

  state = simulatorReducer(state, { type: 'TOGGLE_ISLAND_SITE_INFO' });
  assert.equal(resolveActiveIslandMode(state), 'siteInfo');
  state = simulatorReducer(state, { type: 'TOGGLE_ISLAND_SITE_INFO', open: false });

  state = simulatorReducer(state, { type: 'TOGGLE_MUTE' });
  assert.equal(state.isMuted, true);
  assert.equal(resolveActiveIslandMode(state), 'volume');

  state = simulatorReducer(state, { type: 'TOGGLE_ORIENTATION' });
  assert.equal(state.orientation, 'landscape');

  state = simulatorReducer(state, { type: 'START_FACE_ID' });
  assert.equal(resolveActiveIslandMode(state), 'faceId');

  state = simulatorReducer(state, { type: 'RESOLVE_FACE_ID', status: 'success' });
  assert.equal(state.faceIdStatus, 'success');

  assert.equal(state.showTopSafeArea, true);
  state = simulatorReducer(state, { type: 'TOGGLE_TOP_SAFE_AREA' });
  assert.equal(state.showTopSafeArea, false);

  state = simulatorReducer(state, { type: 'RESET_SIMULATOR' });
  assert.equal(state.orientation, 'portrait');
  assert.equal(state.volume, 65);
  assert.equal(state.isMuted, false);
  assert.equal(state.showTopSafeArea, true);
  assert.equal(state.resetCounter, 1);
});

test('Samsung model picker keeps the current design as S26 and adds the boxed S24 family', () => {
  assert.deepEqual(DEVICE_MODELS.samsung, [
    's26',
    's26plus',
    's26ultra',
    's24',
    's24plus',
    's24ultra',
  ]);
  assert.equal(MODEL_SPECS.s26ultra.samsungFrameStyle, 'current');
  assert.equal(MODEL_SPECS.s24ultra.samsungFrameStyle, 'boxed');
  assert.ok((MODEL_SPECS.s26ultra.punchHoleSize ?? 0) > (MODEL_SPECS.s26.punchHoleSize ?? 0));
  assert.ok((MODEL_SPECS.s24ultra.punchHoleSize ?? 0) > (MODEL_SPECS.s26ultra.punchHoleSize ?? 0));
  assert.ok(MODEL_SPECS.s24ultra.frameRadius[0] < MODEL_SPECS.s26ultra.frameRadius[0]);
  assert.ok(
    MODEL_SPECS.s24ultra.framePad + MODEL_SPECS.s24ultra.bezelPad <
      MODEL_SPECS.s26ultra.framePad + MODEL_SPECS.s26ultra.bezelPad
  );
  assert.equal(MODEL_SPECS.s24ultra.hasSPen, true);
  assert.equal(DEFAULT_MODELS.samsung, 's26ultra');
});

test('touchPhysics computes release velocity, momentum decay, and swipe direction', () => {
  const velocity = computeReleaseVelocity([
    { x: 100, y: 300, t: 0 },
    { x: 100, y: 220, t: 50 },
  ]);
  assert.ok(velocity.vy > 0, 'Dragging finger upward produces positive downward scroll velocity');

  let vx = 10;
  let vy = 20;
  for (let i = 0; i < 120; i++) {
    const step = stepMomentumDecay(vx, vy);
    vx = step.vx;
    vy = step.vy;
    if (step.stopped) break;
  }
  assert.equal(vx, 0);
  assert.equal(vy, 0);

  assert.equal(detectSwipeDirection(-90, 10), 'left');
  assert.equal(detectSwipeDirection(90, -8), 'right');
  assert.equal(detectSwipeDirection(10, 15), null);
});

test('parseSiriCommand maps natural voice/text prompts to simulator intents', () => {
  const nav = parseSiriCommand('open localhost:3000');
  assert.equal(nav.type, 'navigate');
  if (nav.type === 'navigate') assert.equal(nav.target, 'localhost:3000');

  const search = parseSiriCommand('search iphone 18 pro max');
  assert.equal(search.type, 'search');
  if (search.type === 'search') assert.equal(search.query, 'iphone 18 pro max');

  assert.equal(parseSiriCommand('rotate screen to landscape').type, 'rotate');
  assert.equal(parseSiriCommand('unlock with face id').type, 'face-id');
  assert.equal(parseSiriCommand('turn on touch drag').type, 'toggle-touch');
});

test('computeIframeWidthStyle clips native classic scrollbars cleanly', () => {
  assert.equal(computeIframeWidthStyle(0), '100%');
  assert.equal(computeIframeWidthStyle(-5), '100%');
  assert.equal(computeIframeWidthStyle(17), 'calc(100% + 17px)');
  assert.equal(computeIframeWidthStyle(100), 'calc(100% + 32px)');
});

test('resolveNearestScreenBg picks first opaque background and classifies light vs dark', () => {
  const light = resolveNearestScreenBg(['rgba(0, 0, 0, 0)', 'rgb(245, 245, 247)', '#090a0e']);
  assert.equal(light.color, 'rgb(245, 245, 247)');
  assert.equal(light.isLight, true);

  const dark = resolveNearestScreenBg(['transparent', 'rgb(9, 10, 14)']);
  assert.equal(dark.color, 'rgb(9, 10, 14)');
  assert.equal(dark.isLight, false);

  const mediumGray = resolveNearestScreenBg(['rgb(128, 128, 128)']);
  assert.equal(mediumGray.isLight, true);

  const fallback = resolveNearestScreenBg(['rgba(0, 0, 0, 0)', 'transparent'], '#090a0e');
  assert.equal(fallback.color, '#090a0e');
  assert.equal(fallback.isLight, false);
});

test('stepScrollChromeState hides bottom dock on downward scroll and shows on upward scroll with cooldown', () => {
  let s = createScrollChromeState();
  s = stepScrollChromeState(s, 30, 1000);
  assert.equal(s.hidden, true);

  // Cooldown prevents immediate bounce when viewport expands
  s = stepScrollChromeState(s, 2, 1100);
  assert.equal(s.hidden, true);

  // After cooldown, scrolling upward reveals the bottom dock
  s = stepScrollChromeState(s, 40, 1500);
  s = stepScrollChromeState(s, 20, 1550);
  assert.equal(s.hidden, false);
});

test('floating settings and phone enlargement preserve portrait/landscape orientation inside screen bounds', () => {
  let state = INITIAL_SIMULATOR_STATE;
  assert.equal(state.settingsOpen, false);
  assert.equal(state.phoneScale, DEFAULT_PHONE_SCALE);

  state = simulatorReducer(state, { type: 'TOGGLE_SETTINGS' });
  assert.equal(state.settingsOpen, true);

  state = simulatorReducer(state, { type: 'CYCLE_PHONE_SCALE' });
  assert.ok(state.phoneScale > DEFAULT_PHONE_SCALE);

  state = simulatorReducer(state, { type: 'SET_PHONE_SCALE', scale: 99 });
  assert.equal(state.phoneScale, 1.45);

  const portraitTight = computeFloatingWindowSize({
    orientation: 'portrait',
    phoneScale: 1.35,
    settingsOpen: false,
    maxWidth: 1366,
    maxHeight: 740,
  });
  assert.ok(portraitTight.windowHeight <= 740);
  assert.ok(portraitTight.phoneHeight > portraitTight.phoneWidth);
  const portraitRatio = portraitTight.phoneWidth / portraitTight.phoneHeight;
  assert.ok(
    Math.abs(portraitRatio - PHONE_BASE_PORTRAIT.width / PHONE_BASE_PORTRAIT.height) < 0.02
  );

  const landscapeExpanded = computeFloatingWindowSize({
    orientation: 'landscape',
    phoneScale: 1.2,
    settingsOpen: true,
    maxWidth: 1600,
    maxHeight: 900,
  });
  assert.ok(landscapeExpanded.phoneWidth > landscapeExpanded.phoneHeight);
  assert.ok(landscapeExpanded.windowWidth <= 1600);
  const landscapeRatio = landscapeExpanded.phoneWidth / landscapeExpanded.phoneHeight;
  assert.ok(
    Math.abs(landscapeRatio - PHONE_BASE_LANDSCAPE.width / PHONE_BASE_LANDSCAPE.height) < 0.02
  );
});

test('webSearch filters Wikipedia by default, parses Bing RSS/images, and blocks private proxy targets', () => {
  assert.equal(isWikipediaDomain('https://en.wikipedia.org/wiki/Nike'), true);
  assert.equal(isWikipediaDomain('https://commons.wikimedia.org/wiki/File:Test.jpg'), true);
  assert.equal(isWikipediaDomain('https://www.nike.com/shoes'), false);

  const sampleXml = `<?xml version="1.0" encoding="utf-8"?>
    <rss version="2.0"><channel>
      <item><title>Nike - Wikipedia</title><link>https://en.wikipedia.org/wiki/Nike</link><description>Wiki summary</description></item>
      <item><title>Nike. Just Do It. Nike.com</title><link>https://www.nike.com/</link><description>Shop shoes &amp; apparel.</description></item>
    </channel></rss>`;
  const parsed = parseBingRssResults(sampleXml);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].domain, 'nike.com');
  assert.equal(parsed[0].snippet, 'Shop shoes & apparel.');

  const sampleImgHtml = `<a m="{&quot;turl&quot;:&quot;https://ts3.mm.bing.net/th?id=OIP.1&quot;,&quot;murl&quot;:&quot;https://static.nike.com/shoe.png&quot;,&quot;purl&quot;:&quot;https://www.nike.com/shoe&quot;,&quot;t&quot;:&quot;Air Max&quot;}"></a>
    <a m="{&quot;turl&quot;:&quot;https://ts3.mm.bing.net/th?id=OIP.2&quot;,&quot;murl&quot;:&quot;https://upload.wikimedia.org/foo.jpg&quot;,&quot;purl&quot;:&quot;https://en.wikipedia.org/wiki/Shoe&quot;,&quot;t&quot;:&quot;Wiki Shoe&quot;}"></a>`;
  const imgs = parseBingImageResults(sampleImgHtml);
  assert.equal(imgs.length, 1);
  assert.equal(imgs[0].domain, 'nike.com');

  assert.equal(isSafePublicProxyUrl('https://www.apple.com/iphone-18-pro/'), true);
  assert.equal(isSafePublicProxyUrl('http://localhost:3000'), false);
  assert.equal(isSafePublicProxyUrl('http://127.0.0.1:8080'), false);
  assert.equal(isSafePublicProxyUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicProxyUrl('http://192.168.1.10'), false);
  assert.equal(isSafePublicProxyUrl('file:///etc/passwd'), false);
});

test('render scale: screenshot scale resolves 1x/2x/3x, auto = native iPhone 3x', async () => {
  const { resolveCaptureScale } = await import('./renderScale');
  for (const mode of [1, 2, 3] as const) assert.equal(resolveCaptureScale(mode), mode);
  assert.equal(resolveCaptureScale('auto'), 3);
});

test('render scale: snapping lands the phone width on whole device pixels', async () => {
  const { snapScaleToDevicePixels } = await import('./renderScale');
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    for (const scale of [0.78, 0.9, 1.05, 1.2, 1.35]) {
      const snapped = snapScaleToDevicePixels(scale, 428, dpr);
      const px = 428 * snapped * dpr;
      assert.ok(Math.abs(px - Math.round(px)) < 1e-3, `dpr ${dpr} scale ${scale} -> ${px}`);
      assert.ok(Math.abs(snapped - scale) < 0.01, 'snap must not visibly change the size');
    }
  }
});

test('window sizing: snapping is opt-in and never exceeds the available space', () => {
  const base = { orientation: 'portrait' as const, phoneScale: 0.9, settingsOpen: false, maxWidth: 1920, maxHeight: 1080 };
  const legacy = computeFloatingWindowSize(base);
  const snapped = computeFloatingWindowSize({ ...base, deviceScaleFactor: 1.25 });
  assert.equal(legacy.effectiveScale, 0.9);
  assert.ok(Math.abs(snapped.effectiveScale - 0.9) < 0.01);
  assert.ok(legacy.windowHeight >= legacy.phoneHeight + 44);
  const tight = computeFloatingWindowSize({ ...base, maxHeight: 700, phoneScale: 1.35, deviceScaleFactor: 2 });
  const untouched = computeFloatingWindowSize({ ...base, maxHeight: 700, phoneScale: 1.35 });
  assert.ok(tight.effectiveScale <= untouched.effectiveScale + 0.001);
});

test('reducer: pixel ratio mode is selectable, validated and reset', () => {
  assert.equal(INITIAL_SIMULATOR_STATE.pixelRatioMode, 'auto');
  const s2 = simulatorReducer(INITIAL_SIMULATOR_STATE, { type: 'SET_PIXEL_RATIO', mode: 3 });
  assert.equal(s2.pixelRatioMode, 3);
  const bad = simulatorReducer(s2, { type: 'SET_PIXEL_RATIO', mode: 7 as never });
  assert.equal(bad.pixelRatioMode, 3);
  assert.equal(simulatorReducer(s2, { type: 'RESET_SIMULATOR' }).pixelRatioMode, 'auto');
});
