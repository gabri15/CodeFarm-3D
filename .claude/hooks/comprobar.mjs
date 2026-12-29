// Al terminar cada turno: si hay código sin confirmar, tipos y pruebas tienen que pasar.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Ya se ha devuelto el error una vez en este turno: no entrar en bucle.
if (JSON.parse(readFileSync(0, 'utf8') || '{}').stop_hook_active) process.exit(0)

const opciones = { cwd: fileURLToPath(new URL('../..', import.meta.url)), encoding: 'utf8', shell: true }
const cambios = spawnSync('git status --porcelain -- src package.json tsconfig.json vite.config.ts', opciones)
if (!cambios.stdout.trim()) process.exit(0)

const r = spawnSync('npm run -s check', opciones)
if (r.status !== 0) {
  console.error('npm run check ha fallado:\n' + (r.stdout + r.stderr).slice(-6000))
  process.exit(2)
}
