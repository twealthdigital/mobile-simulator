import { app, BrowserWindow, ipcMain, Menu, screen, session } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fetchLiveWebSearch } from '../src/core/webSearch';

const isDev = !app.isPackaged && Boolean(process.env.VITE_DEV_SERVER_URL);

// Low-RAM & fast-startup Chromium switches for Windows 10/11 and entry-level laptops
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=256');
app.commandLine.appendSwitch('renderer-process-limit', '2');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('disable-features', 'MediaRouter,OptimizationHints,Translate');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;

function isAllowedWebviewUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getWorkAreaBounds() {
  return screen.getPrimaryDisplay().workArea;
}

function createMainWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'icon.ico')
    : path.join(app.getAppPath(), 'build', 'icon.ico');

  const workArea = getWorkAreaBounds();
  const initialW = Math.min(workArea.width, 500);
  const initialH = Math.min(workArea.height, 840);

  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: initialW,
    height: initialH,
    x: workArea.x + Math.round((workArea.width - initialW) / 2),
    y: workArea.y + Math.round((workArea.height - initialH) / 2),
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    minimizable: true,
    closable: true,
    icon: iconPath,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: true,
      spellcheck: false,
      backgroundThrottling: true,
    },
  });

  // Force-disable Windows maximize & fullscreen transitions
  mainWindow.setMaximizable(false);
  mainWindow.setFullScreenable(false);
  mainWindow.on('maximize', () => {
    mainWindow?.unmaximize();
  });
  mainWindow.on('enter-full-screen', () => {
    mainWindow?.setFullScreen(false);
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Never open external browsers from the simulator shell
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const indexHtml = path.join(app.getAppPath(), 'dist', 'index.html');
    mainWindow.loadFile(indexHtml);
  }
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

// Enforce strict security isolation on embedded <webview> guests
app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler((details) => {
      if (isAllowedWebviewUrl(details.url)) {
        contents.loadURL(details.url).catch(() => {});
      }
      return { action: 'deny' };
    });

    contents.on('will-navigate', (navEvent, navUrl) => {
      if (!isAllowedWebviewUrl(navUrl)) {
        navEvent.preventDefault();
      }
    });

    contents.on('dom-ready', () => {
      contents
        .insertCSS(
          `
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
        `
        )
        .catch(() => {});
    });
  }

  contents.on('will-attach-webview', (attachEvent, webPreferences, params) => {
    // Strip any unsafe options and enforce isolated guest preload
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.nodeIntegrationInSubFrames = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = false;
    webPreferences.preload = path.join(__dirname, 'webview-preload.cjs');

    if (params.src && !isAllowedWebviewUrl(params.src)) {
      attachEvent.preventDefault();
    }
  });
});

app.whenReady().then(() => {
  const simSession = session.fromPartition('persist:iphone18sim');
  simSession.setUserAgent(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
  );

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  ipcMain.handle('window:get-work-area', () => {
    const wa = getWorkAreaBounds();
    return { width: wa.width, height: wa.height };
  });

  ipcMain.handle('window:set-size', (_event, width: number, height: number) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const display = screen.getDisplayMatching(mainWindow.getBounds());
    const wa = display.workArea;
    const clampedW = Math.max(320, Math.min(Math.round(width), wa.width));
    const clampedH = Math.max(360, Math.min(Math.round(height), wa.height));

    const bounds = mainWindow.getBounds();
    let nextX = bounds.x;
    let nextY = bounds.y;
    if (nextX + clampedW > wa.x + wa.width) {
      nextX = Math.max(wa.x, wa.x + wa.width - clampedW);
    }
    if (nextY + clampedH > wa.y + wa.height) {
      nextY = Math.max(wa.y, wa.y + wa.height - clampedH);
    }
    mainWindow.setBounds({
      x: Math.max(wa.x, nextX),
      y: Math.max(wa.y, nextY),
      width: clampedW,
      height: clampedH,
    });
  });

  ipcMain.on('window:set-ignore-mouse', (_event, ignore: boolean) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (ignore) {
      mainWindow.setIgnoreMouseEvents(true, { forward: true });
    } else {
      mainWindow.setIgnoreMouseEvents(false);
    }
  });

  ipcMain.handle('web:search', async (_event, query: string) => {
    return fetchLiveWebSearch(typeof query === 'string' ? query : '');
  });

  ipcMain.on('app:get-webview-preload', (event) => {
    const preloadFile = path.join(__dirname, 'webview-preload.cjs');
    event.returnValue = pathToFileURL(preloadFile).toString();
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
