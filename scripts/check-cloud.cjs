// Comprueba que el proyecto de Supabase responde y está preparado. Solo avisa: no impide publicar.
const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const key = (process.env.SUPABASE_KEY || '').trim();
const headers = { apikey: key, 'content-type': 'application/json' };
const warn = text => { console.log('::warning::' + text); process.exitCode = 1; };
(async () => {
  if (!url || !key) return console.log('::notice::Sin SUPABASE_URL y SUPABASE_KEY: el juego se publica sin cuentas.');
  const settings = await fetch(url + '/auth/v1/settings', { headers });
  if (!settings.ok) return warn('Supabase no acepta la conexión (' + settings.status + '). Revisa la URL, la clave y que el proyecto no esté pausado.');
  const { external, mailer_autoconfirm: auto, disable_signup: closed } = await settings.json();
  console.log('Entrada con correo:', external.email, '· Google:', external.google, '· sin confirmar correo:', auto, '· registro cerrado:', closed);
  if (!external.email || closed) warn('El registro con correo está desactivado en Supabase.');
  if (!auto) warn('Está activado Confirm email: sin un servidor SMTP propio, los jugadores no recibirán el correo.');
  // Sin sesión debe responder «permiso denegado»; si la función no existe, falta ejecutar schema.sql.
  for (const [name, args] of [['load_game', {}], ['admin_board', {}], ['fame_wall', {}], ['league_board', {}], ['mission_histogram', { p_mission: 1 }], ['daily_board', { p_day: '2026-01-01' }], ['admin_delete', { p_id: '00000000-0000-0000-0000-000000000000' }]]) {
    const reply = await fetch(url + '/rest/v1/rpc/' + name, { method: 'POST', headers, body: JSON.stringify(args) });
    const body = await reply.json().catch(() => ({}));
    if (body?.code === '42501') console.log(name + ': preparada');
    else warn(name + ': ' + (body?.code === 'PGRST202' ? 'no existe. Vuelve a ejecutar supabase/schema.sql en el SQL Editor.' : 'respuesta inesperada ' + reply.status + ' ' + (body?.code || '')));
  }
})().catch(error => warn('No se puede conectar con Supabase: ' + (error.cause?.code || error.message)));
