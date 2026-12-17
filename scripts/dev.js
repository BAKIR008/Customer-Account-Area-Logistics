import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const backend = spawn(process.execPath, ['server.js'], {
  cwd: resolve(root, 'backend'),
  stdio: 'inherit',
});

const frontend = spawn(npm, ['run', 'dev'], {
  cwd: resolve(root, 'frontend'),
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

let stopped = false;

function stop(code = 0) {
  if (stopped) return;
  stopped = true;
  backend.kill();
  frontend.kill();
  process.exitCode = code;
}

backend.on('error', (err) => {
  console.error('Could not start backend:', err.message);
  stop(1);
});

frontend.on('error', (err) => {
  console.error('Could not start frontend:', err.message);
  stop(1);
});

backend.on('exit', (code) => {
  if (!stopped) {
    console.error(`Backend exited (${code ?? 'signal'})`);
    stop(code || 1);
  }
});

frontend.on('exit', (code) => {
  if (!stopped) {
    console.error(`Frontend exited (${code ?? 'signal'})`);
    stop(code || 1);
  }
});

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
