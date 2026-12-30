/* Clasificación: muro de la fama, tabla del reto diario, liga semanal y comparación de marcas.
   Se carga antes que app.js y usa sus funciones cuando ya existen. Todo lo calcula el servidor (supabase/schema.sql). */
const fama = (key, ...values) => t('fama.' + key, ...values);
const TIER_ICONS = ['🌱', '🌿', '🌻', '🎃', '🏆'];
const MIN_PLAYERS = 5;
async function ask(name, args) {
  const { data, error } = await Cloud.client.rpc(name, args);
  if (error) throw error;
  return data;
}
const button = (className, label, action) => { const b = el('button', className, label); b.type = 'button'; b.onclick = action; return b; };

// --- Ventana con tres pestañas ---
const fame = { tab: 'wall', day: 0, turn: 0 };
function openFame(tab = fame.tab) {
  fame.day = 0;
  openDialog('fame');
  drawFame(tab);
}
async function drawFame(tab = fame.tab, focus = false) {
  fame.tab = tab;
  const turn = ++fame.turn, views = { wall: drawWall, daily: drawDailyBoard, league: drawLeague };
  $('fameTabs').replaceChildren(...Object.keys(views).map(id => {
    const b = button('bloque', fama(id), () => drawFame(id, true));
    b.id = 'fameTab-' + id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', id === tab);
    b.setAttribute('aria-controls', 'fameBody');
    b.tabIndex = id === tab ? 0 : -1;
    return b;
  }));
  $('fameBody').setAttribute('aria-labelledby', 'fameTab-' + tab);
  if (focus) $('fameTab-' + tab).focus();
  if (!Cloud.user) { $('fameBody').replaceChildren(el('p', '', fama('guest')), button('bloque principal', t('cloud.enterDo'), () => location.reload())); return; }
  $('fameBody').replaceChildren(el('p', 'muted', t('cloud.loading')));
  let content;
  try {
    // Lo último que se ha conseguido tiene que estar ya en el servidor.
    await Cloud.flush();
    const card = await ask('fame_card');
    content = [fameCard(card), ...await views[tab](card)];
  } catch (error) {
    content = [el('p', '', error.code === 'PGRST202' ? t('cloud.needSchema') : fama('error')), button('bloque', fama('retry'), () => drawFame())];
  }
  // Mientras cargaba se ha podido cambiar de pestaña.
  if (turn === fame.turn) $('fameBody').replaceChildren(...content);
}
function moveTab(event) {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key], tabs = ['wall', 'daily', 'league'];
  if (step) { event.preventDefault(); drawFame(tabs[(tabs.indexOf(fame.tab) + step + tabs.length) % tabs.length], true); }
}

// --- Alias y frase: nadie aparece sin haberlo elegido ---
function fameCard(card) {
  const box = el('section', 'fameCard');
  if (!card.alias) { box.append(fameForm(card)); return box; }
  const row = el('div', 'fameAs');
  row.append(el('b', '', fama('as', card.alias)), button('llano', card.finished && !card.phrase ? fama('sign') : fama('edit'), () => box.replaceChildren(fameForm(card))));
  box.append(row);
  if (card.hidden) box.append(el('p', 'gateNote bad', fama('hidden')));
  return box;
}
function fameForm(card) {
  const form = el('form', 'fameForm'), note = el('p', 'gateNote bad'), actions = el('div', 'fameActions');
  const field = (label, value, limits) => {
    const wrap = el('label', '', label), input = Object.assign(el('input'), { type: 'text', value: value || '', autocomplete: 'off', ...limits });
    wrap.append(input);
    form.append(wrap);
    return input;
  };
  if (!card.alias) form.append(el('h3', '', fama('joinTitle')), el('p', 'muted', fama('joinText')));
  const alias = field(fama('alias'), card.alias, { required: true, minLength: 2, maxLength: 20 });
  const phrase = card.finished ? field(fama('phrase'), card.phrase, { maxLength: 80 }) : null;
  if (phrase) form.append(el('p', 'muted', fama('phraseHelp')));
  note.setAttribute('role', 'alert');
  const send = async (name, words) => {
    note.textContent = '';
    for (const b of actions.children) b.disabled = true;
    try { await ask('set_fame', { p_alias: name, p_phrase: words }); drawFame(); } catch (error) {
      note.textContent = { alias: fama('badAlias'), phrase: fama('badPhrase'), taken: fama('taken') }[error.message] || fama('error');
      for (const b of actions.children) b.disabled = false;
    }
  };
  const submit = el('button', 'bloque principal', fama(card.alias ? 'save' : 'join'));
  actions.append(submit);
  if (card.alias) actions.append(button('bloque', fama('cancel'), () => drawFame()), button('llano', fama('leave'), () => send('', '')));
  form.onsubmit = event => { event.preventDefault(); send(alias.value, phrase ? phrase.value : card.phrase); };
  form.append(note, actions);
  return form;
}

// --- Muro ---
// La cara de NEO, con la pintura de cada jugador.
function neoFace(paint) {
  const face = el('span', 'neoFace');
  face.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2" stroke="#7A9C89" stroke-width="2"/><rect x="3" y="5" width="18" height="16" rx="4" fill="' + (paints[paint] || paints[0]) + '"/><rect x="6" y="9" width="12" height="7" rx="2" fill="#182A14"/><path d="M9.5 11v3M14.5 11v3" stroke="#C7EB83" stroke-width="2"/></svg>';
  return face;
}
async function drawWall(card) {
  const rows = await ask('fame_wall'), body = [el('p', 'muted', fama('wallIntro'))];
  if (!card.finished) body.push(el('p', 'lessonBranch', fama('wallLocked')));
  else if (card.alias && card.wait) body.push(el('p', 'lessonBranch', fama('wallWait', Math.ceil(card.wait / 60))));
  if (!rows.length) return [...body, el('p', '', fama('wallEmpty'))];
  const list = el('ol', 'wall');
  list.append(...rows.map(row => {
    const item = el('li', row.me ? 'me' : ''), text = el('div'), head = el('div', 'wallHead');
    head.append(el('b', '', row.alias), el('small', '', new Date(row.at).toLocaleDateString(I18n.lang, { dateStyle: 'medium' })));
    text.append(head);
    if (row.phrase) text.append(el('p', '', row.phrase));
    text.append(el('small', '', '⭐ ' + row.stars + '/' + missions.length * 3 + (row.streak > 1 ? ' · ' + fama('streak', row.streak) : '')));
    item.append(el('span', 'wallPlace', '#' + row.place), neoFace(row.paint), text);
    return item;
  }));
  return [...body, list];
}

// --- Tablas del reto y de la liga ---
function fameTable(heads, rows) {
  const table = el('table', 'fameTable'), top = el('tr'), body = el('tbody'), head = el('thead');
  top.append(...heads.map(text => { const th = el('th', '', text); th.scope = 'col'; return th; }));
  head.append(top);
  body.append(...rows.map(({ me, cells }) => {
    const row = el('tr', me ? 'me' : '');
    if (me) row.setAttribute('aria-current', 'true');
    row.append(...cells.map(cell => { const td = el('td'); td.append(cell); return td; }));
    return row;
  }));
  table.append(head, body);
  return table;
}
const dayBefore = (day, n) => new Date(Date.parse(day) - n * 864e5).toISOString().slice(0, 10);
async function drawDailyBoard() {
  const data = await ask('daily_board', { p_day: dayBefore(today(), fame.day) }), days = el('div', 'fameDays');
  days.append(...['today', 'yesterday'].map((key, i) => {
    const b = button('llano', fama(key), () => { fame.day = i; drawFame(); });
    b.setAttribute('aria-pressed', i === fame.day);
    return b;
  }));
  const body = [days, el('p', 'muted', fama('dailyIntro'))];
  if (data.mine) body.push(el('p', 'lessonBranch', fama('dailyMine', data.mine.place, data.total, data.mine.ticks, data.mine.lines)));
  else if (!fame.day) body.push(el('p', 'lessonBranch', fama('dailyNone')));
  if (data.rows.length) body.push(fameTable([fama('place'), fama('player'), fama('ticks'), fama('lines')], data.rows.map(r => ({ me: r.me, cells: [r.place, r.alias, r.ticks, r.lines] }))));
  else if (!data.total) body.push(el('p', '', fama('dailyEmpty')));
  return body;
}
const tierName = tier => TIER_ICONS[tier - 1] + ' ' + fama('tiers.' + (tier - 1));
async function drawLeague(card) {
  const data = await ask('league_board'), hours = Math.max(0, Math.floor((Date.parse(data.ends) - Date.now()) / 36e5));
  const head = el('div', 'leagueHead');
  head.append(el('h3', '', TIER_ICONS[data.tier - 1] + ' ' + fama('tier', fama('tiers.' + (data.tier - 1)))), el('span', 'muted', fama('ends', Math.floor(hours / 24), hours % 24)));
  const body = [head, el('p', 'muted', fama('leagueIntro'))], { last } = data;
  if (last) body.push(el('p', 'lessonBranch', fama(last.moved > 0 ? 'lastUp' : last.moved < 0 ? 'lastDown' : 'lastSame', last.place, last.size)));
  if (!data.rows.some(r => r.me) && !card.hidden) body.push(el('p', 'lessonBranch', fama(card.alias ? 'leagueStart' : 'leagueJoin')));
  if (card.alias && data.rows.length) body.push(fameTable([fama('place'), fama('player'), fama('points'), ''], data.rows.map(r => {
    const name = el('span');
    // En un grupo que mezcla divisiones se dice la de cada uno.
    name.append(r.alias, el('small', '', ' ' + tierName(r.tier)));
    return { me: r.me, cells: [r.place, name, r.points, el('span', r.moved > 0 ? 'goesUp' : 'goesDown', r.moved > 0 ? '▲ ' + fama('up') : r.moved < 0 ? '▼ ' + fama('down') : '')] };
  })));
  return body;
}

// --- Comparación con los demás, sin nombres ---
// Agrupa [[valor, jugadores], ...] en 14 barras como mucho. La última reúne los valores más altos,
// para que un programa muy lento no aplaste el resto.
function histogramBins(data, mine) {
  const total = data.reduce((sum, [, n]) => sum + n, 0), low = Math.min(data[0][0], mine);
  let seen = 0, high = low;
  for (const [value, n] of data) { if (seen >= total * .95) break; seen += n; high = value; }
  high = Math.max(high, mine);
  const width = Math.ceil((high - low + 1) / 14), count = Math.ceil((high - low + 1) / width);
  const bins = Array.from({ length: count }, (_, i) => ({ from: low + i * width, to: low + (i + 1) * width - 1, players: 0, more: false }));
  for (const [value, n] of data) {
    const bin = bins[Math.min(count - 1, Math.floor((value - low) / width))];
    bin.players += n;
    if (value > bin.to) bin.more = true;
  }
  const worse = data.reduce((sum, [value, n]) => sum + (value > mine ? n : 0), 0);
  // El propio jugador está en los datos: se compara con los demás.
  return { bins, mine: Math.floor((mine - low) / width), beats: Math.min(100, Math.round(100 * worse / Math.max(1, total - 1))), best: mine <= data[0][0] };
}
function histogram(title, data, value) {
  const { bins, mine, beats, best } = histogramBins(data, value), most = Math.max(...bins.map(b => b.players));
  const figure = el('figure', 'histogram'), chart = el('div', 'bars'), axis = el('div', 'barsAxis'), verdict = best ? fama('best') : fama('beats', beats);
  const range = b => b.from + (b.more ? '+' : b.to > b.from ? '–' + b.to : '');
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', title + '. ' + fama('you', value) + '. ' + verdict + ' ' + bins.filter(b => b.players).map(b => fama('bar', range(b), b.players)).join('; '));
  chart.append(...bins.map((b, i) => {
    const bar = el('i', i === mine ? 'mine' : ''), fill = el('b');
    fill.style.height = b.players ? Math.max(4, 100 * b.players / most) + '%' : '0';
    bar.title = fama('bar', range(b), b.players);
    bar.append(fill);
    return bar;
  }));
  axis.append(el('span', '', range(bins[0])), el('span', '', bins.length > 1 ? range(bins.at(-1)) : ''));
  const caption = el('figcaption');
  caption.append(el('b', '', title), el('span', 'youMark', fama('you', value)));
  figure.append(caption, chart, axis, el('p', '', verdict));
  return figure;
}
// Se rellena cuando llegan los datos. Tras una misión, un fallo no molesta: no se enseña nada.
function comparison(i, quiet = false) {
  const box = el('div', 'comparison'), [ticks, lines] = marks[i];
  if (!quiet) box.append(el('p', 'muted', t('cloud.loading')));
  Cloud.flush().then(() => ask('mission_histogram', { p_mission: i + 1 })).then(data => {
    if (data.total < MIN_PLAYERS) box.replaceChildren(...quiet ? [] : [el('p', '', fama('few', data.total))]);
    else box.replaceChildren(histogram(fama('ticks'), data.ticks, ticks), histogram(fama('lines'), data.lines, lines));
  }).catch(error => box.replaceChildren(...quiet ? [] : [el('p', '', error.code === 'PGRST202' ? t('cloud.needSchema') : fama('error'))]));
  return box;
}
const canCompare = () => !!Cloud.user && !daily && !!marks[level];
function openComparison() {
  if (running) { stop(); update(); }
  explain({ icon: '', kind: fama('compareTitle'), title: text(level, 'title'), body: [comparison(level)] });
}

// --- Lo que se añade a las ventanas de resultado ---
const fromLesson = tab => () => { $('lessonDialog').close(); openFame(tab); };
function dailyPlace() {
  const box = el('div'), { day } = daily;
  Cloud.flush().then(() => ask('daily_board', { p_day: day })).then(({ mine, total }) => {
    if (mine) box.replaceChildren(el('p', 'lessonBranch', fama('dailyMine', mine.place, total, mine.ticks, mine.lines)), button('llano', ui('dailyBoard'), fromLesson('daily')));
  }).catch(() => {});
  return box;
}
const signWall = () => button('bloque', fama('sign'), fromLesson('wall'));

// Las mejores marcas de una misión: ciclos y líneas se guardan por separado.
const bestMarks = (old, ticks, lines) => old ? [Math.min(old[0], ticks), Math.min(old[1], lines)] : [ticks, lines];
// En el reto cuenta un solo programa: primero los ciclos y después las líneas.
const bestDaily = (old, fresh) => old?.day === fresh.day && (old.ticks - fresh.ticks || old.lines - fresh.lines) <= 0 ? old : fresh;
