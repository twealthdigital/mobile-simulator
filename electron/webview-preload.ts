import { ipcRenderer } from 'electron';

// Notice: Nothing is exposed on window to untrusted guest pages.
// This script runs in an isolated context and communicates solely with the simulator host.

type VirtualKeyAction =
  | { type: 'char'; value: string }
  | { type: 'backspace' }
  | { type: 'space' }
  | { type: 'enter' }
  | { type: 'replace-word'; value: string };

let touchDragEnabled = false;
let lastFocusedElement: HTMLElement | null = null;

function isEditable(el: EventTarget | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type.toLowerCase();
    return !['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'range', 'color'].includes(type);
  }
  return el.isContentEditable;
}

function getInputValue(el: HTMLElement): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return el.value;
  }
  return el.innerText || '';
}

function setInputValue(el: HTMLElement, nextValue: string, caretPos?: number) {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const proto =
      el instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) {
      setter.call(el, nextValue);
    } else {
      el.value = nextValue;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (typeof caretPos === 'number') {
      try {
        el.setSelectionRange(caretPos, caretPos);
      } catch {
        // Ignore for input types that disallow selectionRange
      }
    }
  } else if (el.isContentEditable) {
    el.innerText = nextValue;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

document.addEventListener(
  'focusin',
  (e) => {
    if (isEditable(e.target)) {
      lastFocusedElement = e.target;
      const label =
        e.target.getAttribute('aria-label') ||
        (e.target as HTMLInputElement).placeholder ||
        e.target.id ||
        'Web Input';
      ipcRenderer.sendToHost('sim:input-focus', {
        label,
        value: getInputValue(e.target),
      });
    }
  },
  true
);

document.addEventListener(
  'input',
  (e) => {
    if (isEditable(e.target)) {
      ipcRenderer.sendToHost('sim:input-value', getInputValue(e.target));
    }
  },
  true
);

// A tap (not a scroll/drag) on anything that isn't a text field dismisses the
// simulated keyboard, like tapping outside a field on iOS.
let tapStart: { x: number; y: number } | null = null;
document.addEventListener(
  'pointerdown',
  (e) => {
    tapStart = { x: e.clientX, y: e.clientY };
  },
  true
);
document.addEventListener(
  'pointerup',
  (e) => {
    const start = tapStart;
    tapStart = null;
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) return;
    if (isEditable(e.target)) return;
    if (lastFocusedElement) {
      lastFocusedElement.blur();
      lastFocusedElement = null;
    }
    ipcRenderer.sendToHost('sim:input-blur');
  },
  true
);

ipcRenderer.on('sim:blur-active', () => {
  if (lastFocusedElement) {
    lastFocusedElement.blur();
    lastFocusedElement = null;
  }
});

ipcRenderer.on('sim:virtual-key', (_event, action: VirtualKeyAction) => {
  const el =
    (document.activeElement && isEditable(document.activeElement)
      ? document.activeElement
      : lastFocusedElement) || null;
  if (!el) return;

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const cur = el.value;
    const start = el.selectionStart ?? cur.length;
    const end = el.selectionEnd ?? cur.length;

    if (action.type === 'enter') {
      if (el instanceof HTMLInputElement && el.form) {
        el.form.requestSubmit();
      } else {
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      }
      el.blur();
      lastFocusedElement = null;
      ipcRenderer.sendToHost('sim:input-blur');
      return;
    }

    let next = cur;
    let nextCaret = start;

    if (action.type === 'char') {
      next = cur.slice(0, start) + action.value + cur.slice(end);
      nextCaret = start + action.value.length;
    } else if (action.type === 'space') {
      next = cur.slice(0, start) + ' ' + cur.slice(end);
      nextCaret = start + 1;
    } else if (action.type === 'backspace') {
      if (start !== end) {
        next = cur.slice(0, start) + cur.slice(end);
        nextCaret = start;
      } else if (start > 0) {
        const chars = Array.from(cur.slice(0, start));
        const removed = chars.pop() ?? '';
        next = chars.join('') + cur.slice(end);
        nextCaret = start - removed.length;
      }
    } else if (action.type === 'replace-word') {
      const before = cur.slice(0, start);
      const m = before.match(/([A-Za-z0-9']+)$/);
      const wordStart = m ? start - m[1].length : start;
      const inserted = action.value + ' ';
      next = cur.slice(0, wordStart) + inserted + cur.slice(end);
      nextCaret = wordStart + inserted.length;
    }

    setInputValue(el, next, nextCaret);
    ipcRenderer.sendToHost('sim:input-value', next);
    return;
  }

  if (el.isContentEditable) {
    const cur = el.innerText;
    if (action.type === 'char') setInputValue(el, cur + action.value);
    else if (action.type === 'space') setInputValue(el, cur + ' ');
    else if (action.type === 'backspace') {
      const arr = Array.from(cur);
      arr.pop();
      setInputValue(el, arr.join(''));
    }
    ipcRenderer.sendToHost('sim:input-value', getInputValue(el));
  }
});

// Touch / Drag Momentum Scrolling inside real web pages
let dragging = false;
let moved = false;
let startX = 0;
let startY = 0;
let lastX = 0;
let lastY = 0;
let vx = 0;
let vy = 0;
let rafId: number | null = null;
let suppressClick = false;
let scrollElX: HTMLElement | null = null;
let scrollElY: HTMLElement | null = null;
let samples: Array<{ x: number; y: number; t: number }> = [];

function findScrollable(target: HTMLElement | null, axis: 'x' | 'y'): HTMLElement | null {
  let node = target;
  while (node && node !== document.documentElement && node !== document.body) {
    const style = window.getComputedStyle(node);
    if (axis === 'x' && (style.overflowX === 'auto' || style.overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 2) {
      return node;
    }
    if (axis === 'y' && (style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function applyScrollDelta(dx: number, dy: number) {
  if (scrollElX) scrollElX.scrollLeft += dx;
  else window.scrollBy(dx, 0);

  if (scrollElY) scrollElY.scrollTop += dy;
  else window.scrollBy(0, dy);
}

function startMomentum() {
  if (rafId !== null) cancelAnimationFrame(rafId);
  const tick = () => {
    vx *= 0.94;
    vy *= 0.94;
    if (Math.abs(vx) < 0.2 && Math.abs(vy) < 0.2) {
      rafId = null;
      return;
    }
    applyScrollDelta(vx, vy);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

// Hide desktop scrollbars and scrollbar gutter space inside mobile webview
function injectMobileScrollbarReset() {
  const host = document.head || document.documentElement;
  if (!host || document.getElementById('__sim_scrollbar_reset')) return;
  const style = document.createElement('style');
  style.id = '__sim_scrollbar_reset';
  style.textContent = `
    html, body, * {
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }
    ::-webkit-scrollbar {
      width: 0 !important;
      height: 0 !important;
      display: none !important;
      background: transparent !important;
    }
  `;
  host.appendChild(style);
}

injectMobileScrollbarReset();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectMobileScrollbarReset);
}

let lastSentBottomBg = '';
let lastSentTopBg = '';

function resolveBgAt(cx: number, cy: number): string {
  const candidates: string[] = [];
  let el = document.elementFromPoint(cx, cy) as HTMLElement | null;
  let depth = 0;
  while (el && depth < 14) {
    candidates.push(window.getComputedStyle(el).backgroundColor);
    el = el.parentElement;
    depth += 1;
  }
  if (document.body) {
    candidates.push(window.getComputedStyle(document.body).backgroundColor);
  }
  if (document.documentElement) {
    candidates.push(window.getComputedStyle(document.documentElement).backgroundColor);
  }
  return (
    candidates.find((c) => {
      if (!c || c === 'transparent') return false;
      const m = c.match(/rgba?\([^)]*,\s*([0-9.]+)\s*\)$/);
      return !m || Number(m[1]) >= 0.2;
    }) || 'rgb(255, 255, 255)'
  );
}

function sampleAndEmitBottomBg() {
  try {
    const cx = Math.max(1, Math.floor(window.innerWidth / 2));
    const bottom = resolveBgAt(cx, Math.max(1, window.innerHeight - 6));
    if (bottom !== lastSentBottomBg) {
      lastSentBottomBg = bottom;
      ipcRenderer.sendToHost('sim:bottom-bg', bottom);
    }
    // Colour under the status bar, so its text/icons can flip dark/white.
    const top = resolveBgAt(cx, 6);
    if (top !== lastSentTopBg) {
      lastSentTopBg = top;
      ipcRenderer.sendToHost('sim:top-bg', top);
    }
  } catch {
    // Ignore transient DOM states
  }
}

let lastSentChromeAction: 'show' | 'hide' = 'show';
let prevScrollY = 0;
let accumScrollDelta = 0;
let chromeCooldownUntil = 0;

function trackWebviewScrollChrome() {
  const now = performance.now();
  const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
  if (now < chromeCooldownUntil) {
    prevScrollY = y;
    accumScrollDelta = 0;
    return;
  }
  const delta = y - prevScrollY;
  prevScrollY = y;

  if (y <= 4 && lastSentChromeAction === 'hide') {
    lastSentChromeAction = 'show';
    accumScrollDelta = 0;
    chromeCooldownUntil = now + 340;
    ipcRenderer.sendToHost('sim:scroll-chrome', 'show');
    return;
  }

  const sameDir =
    (accumScrollDelta >= 0 && delta >= 0) || (accumScrollDelta <= 0 && delta <= 0);
  accumScrollDelta = sameDir ? accumScrollDelta + delta : delta;

  if (lastSentChromeAction === 'show' && accumScrollDelta > 18 && y > 12) {
    lastSentChromeAction = 'hide';
    accumScrollDelta = 0;
    chromeCooldownUntil = now + 340;
    ipcRenderer.sendToHost('sim:scroll-chrome', 'hide');
  } else if (lastSentChromeAction === 'hide' && accumScrollDelta < -14) {
    lastSentChromeAction = 'show';
    accumScrollDelta = 0;
    chromeCooldownUntil = now + 340;
    ipcRenderer.sendToHost('sim:scroll-chrome', 'show');
  }
}

window.addEventListener('DOMContentLoaded', sampleAndEmitBottomBg);
window.addEventListener('load', () => {
  lastSentChromeAction = 'show';
  prevScrollY = window.scrollY || 0;
  accumScrollDelta = 0;
  sampleAndEmitBottomBg();
});
window.addEventListener(
  'scroll',
  () => {
    window.requestAnimationFrame(() => {
      sampleAndEmitBottomBg();
      trackWebviewScrollChrome();
    });
  },
  { passive: true }
);

ipcRenderer.on('sim:set-touch-drag', (_event, enabled: boolean) => {
  touchDragEnabled = Boolean(enabled);
  if (document.documentElement) {
    document.documentElement.style.cursor = touchDragEnabled ? 'grab' : '';
  }
});

window.addEventListener(
  'pointerdown',
  (e) => {
    if (!touchDragEnabled || e.button !== 0 || isEditable(e.target)) return;
    if (rafId !== null) cancelAnimationFrame(rafId);
    dragging = true;
    moved = false;
    suppressClick = false;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    const targetEl = e.target instanceof HTMLElement ? e.target : null;
    scrollElX = findScrollable(targetEl, 'x');
    scrollElY = findScrollable(targetEl, 'y');
  },
  true
);

window.addEventListener(
  'pointermove',
  (e) => {
    if (!dragging || !touchDragEnabled) return;
    if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 9) {
      moved = true;
      suppressClick = true;
      document.documentElement.style.userSelect = 'none';
      document.documentElement.style.cursor = 'grabbing';
    }
    if (moved) {
      e.preventDefault();
      applyScrollDelta(lastX - e.clientX, lastY - e.clientY);
      samples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (samples.length > 8) samples.shift();
    }
    lastX = e.clientX;
    lastY = e.clientY;
  },
  { passive: false, capture: true }
);

function endDrag() {
  if (!dragging) return;
  dragging = false;
  document.documentElement.style.userSelect = '';
  document.documentElement.style.cursor = touchDragEnabled ? 'grab' : '';
  if (moved && samples.length >= 2) {
    const last = samples[samples.length - 1];
    const first = samples[0];
    const dt = Math.max(10, last.t - first.t);
    const scale = 16.67 / dt;
    vx = Math.max(-40, Math.min(40, -(last.x - first.x) * scale));
    vy = Math.max(-40, Math.min(40, -(last.y - first.y) * scale));
    if (Math.abs(vx) > 0.6 || Math.abs(vy) > 0.6) {
      startMomentum();
    }
    setTimeout(() => {
      suppressClick = false;
    }, 50);
  } else {
    suppressClick = false;
  }
}

window.addEventListener('pointerup', endDrag, true);
window.addEventListener('pointercancel', endDrag, true);
window.addEventListener(
  'click',
  (e) => {
    if (suppressClick) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true
);
