import { useEffect, useRef, useState } from 'react';
import {
  computeReleaseVelocity,
  detectSwipeDirection,
  stepMomentumDecay,
  type SwipeDirection,
  type VelocitySample,
} from '../core/touchPhysics';

interface UseTouchDragScrollOptions {
  enabled: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  onSwipe?: (direction: Exclude<SwipeDirection, null>) => void;
}

function findScrollableAncestor(
  target: HTMLElement | null,
  root: HTMLElement,
  axis: 'x' | 'y'
): HTMLElement {
  let node: HTMLElement | null = target;
  while (node && node !== root) {
    const style = window.getComputedStyle(node);
    if (axis === 'x') {
      if (
        (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
        node.scrollWidth > node.clientWidth + 2
      ) {
        return node;
      }
    } else {
      if (
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        node.scrollHeight > node.clientHeight + 2
      ) {
        return node;
      }
    }
    node = node.parentElement;
  }
  return root;
}

function isTextInputElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  );
}

export function useTouchDragScroll({
  enabled,
  containerRef,
  onSwipe,
}: UseTouchDragScrollOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const rafRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const root = containerRef.current;
    if (!enabled || !root) {
      setIsDragging(false);
      return;
    }

    let active = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let scrollTargetX: HTMLElement = root;
    let scrollTargetY: HTMLElement = root;
    let samples: VelocitySample[] = [];
    let vx = 0;
    let vy = 0;

    const stopMomentum = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const runMomentum = () => {
      let lastTime = performance.now();
      const step = (now: number) => {
        const dt = Math.min(34, Math.max(8, now - lastTime));
        lastTime = now;
        const res = stepMomentumDecay(vx, vy, dt);
        vx = res.vx;
        vy = res.vy;

        if (res.dx !== 0) {
          scrollTargetX.scrollLeft += res.dx;
        }
        if (res.dy !== 0) {
          scrollTargetY.scrollTop += res.dy;
        }

        if (!res.stopped) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(step);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (isTextInputElement(e.target)) return;

      stopMomentum();
      active = true;
      moved = false;
      suppressClickRef.current = false;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];

      const targetEl = e.target instanceof HTMLElement ? e.target : root;
      scrollTargetX = findScrollableAncestor(targetEl, root, 'x');
      scrollTargetY = findScrollableAncestor(targetEl, root, 'y');
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!active) return;
      const totalDx = e.clientX - startX;
      const totalDy = e.clientY - startY;

      if (!moved && Math.hypot(totalDx, totalDy) > 9) {
        moved = true;
        suppressClickRef.current = true;
        setIsDragging(true);
      }

      if (moved) {
        e.preventDefault();
        const stepDx = lastX - e.clientX;
        const stepDy = lastY - e.clientY;
        scrollTargetX.scrollLeft += stepDx;
        scrollTargetY.scrollTop += stepDy;

        const now = performance.now();
        samples.push({ x: e.clientX, y: e.clientY, t: now });
        if (samples.length > 8) samples.shift();
      }

      lastX = e.clientX;
      lastY = e.clientY;
    };

    const finishDrag = (e: PointerEvent) => {
      if (!active) return;
      active = false;
      setIsDragging(false);

      if (moved) {
        const swipe = detectSwipeDirection(e.clientX - startX, e.clientY - startY, 56);
        if (swipe && onSwipe) {
          onSwipe(swipe);
        }
        const release = computeReleaseVelocity(samples);
        vx = release.vx;
        vy = release.vy;
        if (Math.abs(vx) > 0.6 || Math.abs(vy) > 0.6) {
          runMomentum();
        }
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 50);
      } else {
        suppressClickRef.current = false;
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (suppressClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    root.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    root.addEventListener('click', onClickCapture, true);

    return () => {
      stopMomentum();
      root.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      root.removeEventListener('click', onClickCapture, true);
    };
  }, [enabled, containerRef, onSwipe]);

  return { isDragging };
}
