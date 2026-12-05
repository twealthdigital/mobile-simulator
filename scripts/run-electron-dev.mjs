import { spawn } from 'node:child_process';
import waitOn from 'wait-on';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

// 1. Build Electron main & preload bundles
const buildProc = spawn(
  npmCmd,
  ['run', 'build:electron'],
  { stdio: 'inherit', shell: false }
);

buildProc.on('exit', async (code) => {
  if (code !== 0) process.exit(code ?? 1);

  // 2. Start Vite dev server on port 3000
  const viteProc = spawn(npmCmd, ['run', 'dev'], {
    stdio: 'inherit',
    shell: false,
  });

  try {
    await waitOn({ resources: ['http://localhost:3000'], timeout: 30000 });
  } catch (err) {
    console.error('Timed out waiting for Vite dev server:', err);
    viteProc.kill();
    process.exit(1);
  }

  // 3. Launch Electron pointing to http://localhost:3000
  const electronBin = isWin ? 'node_modules\\.bin\\electron.cmd' : './node_modules/.bin/electron';
  const electronProc = spawn(electronBin, ['.'], {
    stdio: 'inherit',
    shell: isWin,
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: 'http://localhost:3000',
    },
  });

  electronProc.on('exit', (electronCode) => {
    viteProc.kill();
    process.exit(electronCode ?? 0);
  });
});
