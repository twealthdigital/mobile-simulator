import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (window.electronAPI?.isElectron || navigator.userAgent.includes('Electron')) {
  document.documentElement.classList.add('electron-floating');
}

createRoot(document.getElementById('root')!).render(<App />);
