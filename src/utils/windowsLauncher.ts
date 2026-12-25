import type { AdoptedCreature, PlacedDecor, PondSettings } from '../types/pond';

/**
 * Downloads a tiny, transparent Windows .bat desktop widget launcher.
 * Double-clicking it on Windows 10/11 opens Pixel Pond in a clean frameless app window
 * using the system's built-in Microsoft Edge or Google Chrome.
 */
export function downloadWindowsLauncher(appUrl: string) {
  const safeUrl = appUrl.replace(/[\r\n"&|<>^]/g, '');
  const batLines = [
    '@echo off',
    'chcp 65001 >nul',
    'title 像素小池塘 — Windows 桌面挂件',
    `set "POND_URL=${safeUrl}"`,
    '',
    'set "EDGE1=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'set "EDGE2=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'set "CHROME1=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    'set "CHROME2=%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"',
    'set "CHROME3=%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"',
    '',
    'if exist "%EDGE1%" (',
    '  start "" "%EDGE1%" --app="%POND_URL%" --window-size=640,470',
    '  exit /b',
    ')',
    'if exist "%EDGE2%" (',
    '  start "" "%EDGE2%" --app="%POND_URL%" --window-size=640,470',
    '  exit /b',
    ')',
    'if exist "%CHROME1%" (',
    '  start "" "%CHROME1%" --app="%POND_URL%" --window-size=640,470',
    '  exit /b',
    ')',
    'if exist "%CHROME2%" (',
    '  start "" "%CHROME2%" --app="%POND_URL%" --window-size=640,470',
    '  exit /b',
    ')',
    'if exist "%CHROME3%" (',
    '  start "" "%CHROME3%" --app="%POND_URL%" --window-size=640,470',
    '  exit /b',
    ')',
    '',
    'start "" "%POND_URL%"',
    '',
  ].join('\r\n');

  const blob = new Blob([batLines], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '像素小池塘-Windows桌面启动器.bat';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports the user's current pond creatures, decor, and settings as a lightweight JSON backup file.
 */
export function downloadPondBackup(
  creatures: AdoptedCreature[],
  decor: PlacedDecor[],
  settings: PondSettings,
) {
  const payload = {
    app: '像素小池塘',
    version: '2.1',
    exportedAt: new Date().toISOString(),
    creatures,
    decor,
    settings,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `像素小池塘-生态存档-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
