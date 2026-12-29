// Python se sirve desde nuestro propio servidor, sin depender de un CDN.
import { cpSync } from 'node:fs'
cpSync('node_modules/pyodide', 'public/pyodide', {
  recursive: true,
  filter: (ruta) => !/\.(map|d\.ts|html|md)$/.test(ruta),
})
