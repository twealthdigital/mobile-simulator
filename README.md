# iPhone 18 Pro Max Simulator

A standalone Windows desktop application built with **Electron**, **React**, and **TypeScript** that recreates an iPhone 18 Pro Max Liquid Glass browsing experience inside a realistic Grade-5 titanium chassis.

## Features

- **Grade-5 Titanium Chassis & Liquid Glass Display**: Brushed titanium perimeter frame, clickable physical side buttons (Action/Mute, Volume Up/Down, Side Face ID), OLED corner radii, glass reflection sheen, and smooth portrait/landscape viewport rotation.
- **Embedded Chromium Browser (`<webview>`)**: Browse any website (`https://`, `http://`) and local development servers (`localhost:3000`, `localhost:5173`, `127.0.0.1`) directly inside the phone screen without redirecting to an external browser. Includes independent toggles for the address bar and navigation controls, loading progress indicator, history navigation, and error recovery.
- **Reactive Dynamic Island**: Event-driven pill that morphs smoothly for page loading, Face ID scanning (success/failure states), incoming & connected simulated calls, notification banners, silent mode, and active keyboard input.
- **Functional iOS Keyboard**: QWERTY, Shift/Caps Lock, `123` Numbers, `#+=` Symbols, Emoji picker, and QuickType predictive bar. Focusing any input field inside the embedded browser displays the keyboard and types directly into the active webpage input.
- **Touch / Drag Mode**: One-finger touchscreen drag scrolling (vertical & horizontal) with 60 FPS momentum deceleration physics and click suppression during drags.
- **External Hardware Control Panel**: Reload, Rotate Portrait/Landscape, Volume Up/Down/Mute with iOS HUD feedback, Address Bar toggle, Nav Bar toggle, Simulated Notification & Incoming Call triggers, Face ID animation trigger, Touch / Drag Mode toggle, Quick Destinations, and Reset Simulator.
- **Secure Electron Architecture**: Context isolation enabled, `nodeIntegration: false`, restricted `contextBridge` preload for window controls, and an isolated `<webview>` guest preload that never exposes Node.js APIs to loaded websites.

---

## Requirements (Local Development & Windows Build)

- **Node.js** 20+ (22 LTS recommended)
- **npm** 10+
- **Windows 10 / Windows 11 (64-bit)** to package and run the Windows `.exe` installer and portable executable locally (or push a `v*` tag to trigger the included GitHub Actions Windows build workflow).

---

## Installation & Development

```bash
# 1. Install dependencies
npm install

# 2. Run unit tests for core logic (URL parsing, keyboard editing, reducer, touch physics)
npm test

# 3. Type-check the codebase
npm run lint

# 4. Run the Electron desktop simulator in development mode
npm run electron:dev
```

To run only the Vite UI preview in a browser on `http://localhost:3000`:

```bash
npm run dev
```

---

## Building the Windows Installer (`.exe`) & Portable `.exe`

Run the following commands on Windows (PowerShell or Command Prompt):

```bash
# Build both the Windows 64-bit NSIS Installer (.exe) and Portable executable (.exe)
npm run dist:win
```

To build only the portable `.exe`:

```bash
npm run dist:win:portable
```

Generated Windows distribution artifacts are written to `release/`:
- `release/iPhone 18 Pro Max Simulator-1.0.0-win-x64-Setup.exe` (NSIS 64-bit installer)
- `release/iPhone 18 Pro Max Simulator-1.0.0-win-x64-Portable.exe` (Standalone portable executable; requires no Node.js or npm on the target PC)

---

## GitHub Releases Setup

This repository includes `.github/workflows/release.yml`, which automatically builds and attaches both Windows `.exe` files to a GitHub Release on `windows-latest`:

```bash
git init
git add .
git commit -m "Initial release: iPhone 18 Pro Max Simulator"
git tag v1.0.0
git push origin main --tags
```

You can also trigger the workflow manually from the **Actions** tab in GitHub (`Build & Release Windows Installer`).
