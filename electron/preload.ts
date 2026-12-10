import { contextBridge, ipcRenderer } from 'electron';

const webviewPreloadUrl = ipcRenderer.sendSync('app:get-webview-preload') as string;

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  webviewPreloadUrl,
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  getWorkArea: () => ipcRenderer.invoke('window:get-work-area'),
  setWindowSize: (width: number, height: number) =>
    ipcRenderer.invoke('window:set-size', width, height),
  setIgnoreMouseEvents: (ignore: boolean) =>
    ipcRenderer.send('window:set-ignore-mouse', ignore),
  webSearch: (query: string) => ipcRenderer.invoke('web:search', query),
  captureWebview: (request: { webContentsId: number; scale: number }) =>
    ipcRenderer.invoke('webview:capture', request),
});
