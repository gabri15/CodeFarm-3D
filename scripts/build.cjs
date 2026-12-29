const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src');
const output = path.join(root, 'dist');

if (!fs.existsSync(path.join(source, 'index.html'))) {
  throw new Error('No se encuentra src/index.html');
}
fs.rmSync(output, { recursive: true, force: true });
fs.cpSync(source, output, { recursive: true });

// Al publicar, los datos de Supabase llegan de los secretos de GitHub y solo se escriben en dist/.
const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const key = (process.env.SUPABASE_KEY || '').trim();
if (url || key) {
  if (!/^https:\/\/[\w.-]+$/.test(url)) throw new Error('SUPABASE_URL debe ser como https://abcdefgh.supabase.co');
  let role = '';
  try { role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role; } catch { /* no es una clave antigua */ }
  // La clave acaba en la web: una secreta daría acceso total a cualquiera.
  if (!key.startsWith('sb_publishable_') && role !== 'anon') throw new Error('SUPABASE_KEY debe ser la clave pública (publishable o anon)');
  fs.writeFileSync(path.join(output, 'config.js'), 'globalThis.CLOUD_CONFIG = ' + JSON.stringify({ url, key }) + ';\n');
}
console.log('Distribución generada en dist/ ' + (url ? 'con cuentas' : 'sin cuentas'));
