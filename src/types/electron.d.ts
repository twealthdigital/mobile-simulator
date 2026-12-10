import type React from 'react';
import type { WebSearchResponse } from '../core/webSearch';

export interface ElectronBridgeAPI {
  isElectron: boolean;
  platform: string;
  webviewPreloadUrl: string;
  minimizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  getWorkArea: () => Promise<{ width: number; height: number }>;
  setWindowSize: (width: number, height: number) => Promise<void>;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  webSearch: (query: string) => Promise<WebSearchResponse>;
  capturePhoneScreen: (request: {
    rect: { x: number; y: number; width: number; height: number };
    scale: number;
  }) => Promise<{ dataUrl: string; width: number; height: number; scale: number } | null>;
  savePhoneScreenshot: (dataUrl: string) => Promise<{ path: string } | null>;
}

export interface ElectronWebviewElement extends HTMLElement {
  src: string;
  preload: string;
  partition: string;
  canGoBack: () => boolean;
  canGoForward: () => boolean;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  stop: () => void;
  getURL: () => string;
  getTitle: () => string;
  getWebContentsId: () => number;
  send: (channel: string, ...args: unknown[]) => void;
  executeJavaScript: (code: string) => Promise<unknown>;
  loadURL: (url: string) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI?: ElectronBridgeAPI;
  }

  namespace JSX {
    interface IntrinsicElements {
      webview: React.DetailedHTMLProps<
        React.HTMLAttributes<ElectronWebviewElement> & {
          src?: string;
          preload?: string;
          partition?: string;
          allowpopups?: boolean;
          useragent?: string;
        },
        ElectronWebviewElement
      >;
    }
  }
}
