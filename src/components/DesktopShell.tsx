import React, { useEffect, useRef } from 'react';

interface DesktopShellProps {
  children: React.ReactNode;
}

export const DesktopShell: React.FC<DesktopShellProps> = ({ children }) => {
  const isElectron = Boolean(window.electronAPI?.isElectron);
  const lastIgnoreRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (!isElectron || !window.electronAPI?.setIgnoreMouseEvents) return;

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target;
      const isOverInteractive =
        target instanceof Element && Boolean(target.closest('[data-floating-surface="true"]'));
      const shouldIgnore = !isOverInteractive;
      if (lastIgnoreRef.current !== shouldIgnore) {
        lastIgnoreRef.current = shouldIgnore;
        window.electronAPI?.setIgnoreMouseEvents(shouldIgnore);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.electronAPI?.setIgnoreMouseEvents(false);
    };
  }, [isElectron]);

  return (
    <div
      className={`min-h-screen w-full flex relative overflow-hidden ${
        isElectron ? 'bg-transparent items-start justify-start' : 'bg-[#090a0d] text-zinc-100 items-center justify-center'
      }`}
    >
      <main className="relative z-10 flex items-center justify-center p-2 sm:p-4">
        {children}
      </main>
    </div>
  );
};
