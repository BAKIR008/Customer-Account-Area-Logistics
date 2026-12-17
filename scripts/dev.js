import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const api = spawn(process.execPath, ['server/index.js'], { cwd: root, stdio: 'inherit' })
const web = spawn(npm, ['run', 'dev'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
let stopped = false
function stop(code = 0) {
  if (stopped) return
  stopped = true
  api.kill(); web.kill()
  process.exitCode = code
}
api.on('error', error => { console.error('Could not start API:', error.message); stop(1) })
web.on('error', error => { console.error('Could not start Vite:', error.message); stop(1) })
api.on('exit', code => { if (!stopped) { console.error(`API exited (${code ?? 'signal'}).`); stop(code || 1) } })
web.on('exit', code => { if (!stopped) { console.error(`Vite exited (${code ?? 'signal'}).`); stop(code || 1) } })
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
