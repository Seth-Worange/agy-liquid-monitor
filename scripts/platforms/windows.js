'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { assertAsarIntegrityDisabled } = require('./electron-fuses');

const executable = (target) => path.resolve(path.dirname(target), '../Antigravity.exe');

function detectTarget() {
  const dirs = [process.env.LOCALAPPDATA, path.join(os.homedir(), 'AppData', 'Local')].filter(Boolean)
    .map((dir) => path.join(dir, 'Programs', 'Antigravity'));
  if (process.env.ProgramFiles) dirs.push(path.join(process.env.ProgramFiles, 'Antigravity'));
  return dirs.map((dir) => path.join(dir, 'resources', 'app.asar')).find(fs.existsSync);
}

function isStopped() {
  const powershell = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  // Query the local process table without waiting for the Windows management service.
  const code = '$ErrorActionPreference = "Stop"; [Diagnostics.Process]::GetProcessesByName("Antigravity").Length';
  const count = execFileSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', code],
    { encoding: 'utf8', windowsHide: true, timeout: 5000 }).trim();
  if (!/^\d+$/.test(count)) throw new Error('无法确认 Antigravity 进程状态。');
  return Number(count) === 0;
}

const updateCall = /^([ \t]*)electron_updater_1\.autoUpdater\.quitAndInstall\(isSilent, true\);(?=\r?\n[ \t]+launched = Boolean\(updater\.quitAndInstallCalled\);)/gm;

module.exports = {
  detectTarget, isStopped, executable, updateCall,
  updateEntry: 'windows',
  assertCompatible: (target) => assertAsarIntegrityDisabled(executable(target)),
  receiptPrefix: (target) => target
};
