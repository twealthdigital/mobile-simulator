import { useEffect, useState } from 'react';

/**
 * Tracks the host display's pixel ratio (1, 1.25, 1.5, 2, 3...). It changes when
 * the window moves between monitors or the OS / browser zoom changes.
 */
export function useDisplayPixelRatio(): number {
  const [dpr, setDpr] = useState(() => window.devicePixelRatio || 1);

  useEffect(() => {
    let media: MediaQueryList | null = null;
    const update = () => {
      setDpr(window.devicePixelRatio || 1);
      listen();
    };
    const listen = () => {
      media?.removeEventListener('change', update);
      media = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      media.addEventListener('change', update);
    };
    listen();
    window.addEventListener('resize', update);
    return () => {
      media?.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return dpr;
}
