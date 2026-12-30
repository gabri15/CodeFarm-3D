/* Clasificación: muro de la fama, tabla del reto diario, liga semanal y comparación de marcas.
   Se carga antes que app.js y usa sus funciones cuando ya existen. Todo lo calcula el servidor (supabase/schema.sql). */
const fama = (key, ...values) => t('fama.' + key, ...values);
const MIN_PLAYERS = 5;
async function ask(name, args) {
  const { data, error } = await Cloud.client.rpc(name, args);
  if (error) throw error;
  return data;
}
const button = (className, label, action) => { const b = el('button', className, label); b.type = 'button'; b.onclick = action; return b; };

// --- Ventana con tres pestañas ---
const FAME_TABS = { daily: 'diario', league: 'podio', wall: 'logros' };
const fame = { tab: 'daily', day: 0, turn: 0 };
function openFame(tab = fame.tab) {
  fame.day = 0;
  openDialog('fame');
  drawFame(tab);
}
async function drawFame(tab = fame.tab, focus = false) {
  const turn = ++fame.turn, views = { daily: drawDailyBoard, league: drawLeague, wall: drawWall }, body = $('fameBody');
  if (tab !== fame.tab) body.scrollTop = 0;
  fame.tab = tab;
  $('fameTabs').replaceChildren(...Object.keys(FAME_TABS).map(id => {
    const b = button('', '', () => drawFame(id, true)), icon = el('i');
    icon.innerHTML = Iconos.interfaz[FAME_TABS[id]];
    b.append(icon, fama(id));
    b.id = 'fameTab-' + id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', id === tab);
    b.setAttribute('aria-controls', 'fameBody');
    b.tabIndex = id === tab ? 0 : -1;
    return b;
  }));
  body.setAttribute('aria-labelledby', 'fameTab-' + tab);
  if (focus) $('fameTab-' + tab).focus();
  if (!Cloud.user) {
    $('fameFoot').replaceChildren();
    body.replaceChildren(fameScene(tab), el('p', 'fameNote', fama('guest')), button('bloque principal', t('cloud.enterDo'), () => location.reload()));
    return;
  }
  body.replaceChildren(fameScene(tab), el('p', 'fameNote muted', t('cloud.loading')));
  let content, foot = [];
  try {
    // Lo último que se ha conseguido tiene que estar ya en el servidor.
    await Cloud.flush();
    const card = await ask('fame_card');
    content = await views[tab](card);
    foot = fameCard(card);
  } catch (error) {
    content = [fameScene(tab), el('p', 'fameNote', error.code === 'PGRST202' ? t('cloud.needSchema') : fama('error')), button('bloque', fama('retry'), () => drawFame())];
  }
  // Mientras cargaba se ha podido cambiar de pestaña.
  if (turn !== fame.turn) return;
  body.replaceChildren(...content);
  $('fameFoot').replaceChildren(...foot);
}
function moveTab(event) {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key], tabs = Object.keys(FAME_TABS);
  if (step) { event.preventDefault(); drawFame(tabs[(tabs.indexOf(fame.tab) + step + tabs.length) % tabs.length], true); }
}

// --- La escena de cada pestaña: un paisaje de la granja y los NEO encima ---
// Las imágenes salen de los modelos del juego y cada NEO, del aspecto de su dueño (neo.js).
// x e y son el sitio de las ruedas, en % desde abajo a la izquierda. look: lo que manda el servidor, sin comprobar.
const knownFlag = id => id === 'vip' || Market.freeFlags.includes(id) || Object.hasOwn(Market.flags, id) ? id : 'classic';
function neoPicture(raw, className, plano, width, height) {
  const picture = el('canvas', className);
  Object.assign(picture, { width, height });
  Neo.retratar(picture, Skins.clean(raw), { plano, bandera: knownFlag(raw?.flag) });
  return picture;
}
const neoFace = raw => neoPicture(raw, 'neoFace', 'cara', 88, 88);
function fameScene(tab, robots = [], ...over) {
  const scene = el('div', 'fameScene ' + tab);
  scene.append(Object.assign(el('img'), { src: 'img/fama-' + { daily: 'reto', league: 'liga', wall: 'muro' }[tab] + '.webp', alt: '', width: 1760, height: 600 }));
  for (const { x, y, look: raw } of robots) {
    const robot = neoPicture(raw, 'neo', 'cartel', ...tab === 'league' ? [280, 280] : [390, 390]);
    robot.style.left = x + '%';
    robot.style.bottom = y + '%';
    scene.append(robot);
  }
  scene.append(...over);
  return scene;
}

// --- Alias y frase: nadie aparece sin haberlo elegido ---
function fameCard(card) {
  const text = el('p'), open = label => button(card.alias ? 'llano' : 'bloque principal', label, () => { $('fameFoot').replaceChildren(fameForm(card)); $('fameFoot').querySelector('input').focus(); });
  text.append(el('b', '', card.alias ? fama('as', card.alias) : fama('joinTitle')));
  if (card.hidden) text.append(el('span', 'gateNote bad', fama('hidden')));
  return [neoFace(publicLook()), text, open(fama(!card.alias ? 'join' : card.finished && !card.phrase ? 'sign' : 'edit'))];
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
  actions.append(button('bloque', fama('cancel'), () => $('fameFoot').replaceChildren(...fameCard(card))));
  if (card.alias) actions.append(button('llano', fama('leave'), () => send('', '')));
  form.onsubmit = event => { event.preventDefault(); send(alias.value, phrase ? phrase.value : card.phrase); };
  form.append(note, actions);
  return form;
}

// --- Tablas del reto y de la liga ---
// groups: [{ title, className, rows }]. La fila propia se queda siempre a la vista (ver .fameTable .me).
function fameTable(heads, groups) {
  const table = el('table', 'fameTable'), top = el('tr'), head = el('thead');
  top.append(...heads.map(text => { const th = el('th', '', text); th.scope = 'col'; return th; }));
  head.append(top);
  table.append(head, ...groups.filter(g => g.rows.length).map(({ title, className, rows }) => {
    const body = el('tbody', className);
    if (title) {
      const row = el('tr', 'zone'), th = el('th', '', title);
      th.colSpan = heads.length;
      th.scope = 'rowgroup';
      row.append(th);
      body.append(row);
    }
    body.append(...rows.map(({ me, cells }) => {
      const row = el('tr', me ? 'me' : '');
      if (me) row.setAttribute('aria-current', 'true');
      row.append(...cells.map(cell => { const td = el('td'); td.append(cell); return td; }));
      return row;
    }));
    return body;
  }));
  return table;
}
const dayBefore = (day, n) => new Date(Date.parse(day) - n * 864e5).toISOString().slice(0, 10);
// Quién va en cada escalón. Puede faltar un puesto (alguien sin alias) o repetirse (un empate).
function podium(rows) {
  const steps = [null, null, null];
  let free = 0;
  for (const row of rows) {
    const at = Math.max(free, row.place - 1);
    if (at > 2) break;
    steps[at] = row;
    free = at + 1;
  }
  return steps;
}
const STEPS = [{ x: 50, y: 37 }, { x: 23.7, y: 27.5 }, { x: 76.3, y: 20 }];
async function drawDailyBoard() {
  const data = await ask('daily_board', { p_day: dayBefore(today(), fame.day) }), days = el('div', 'fameDays');
  days.append(...['today', 'yesterday'].map((key, i) => {
    const b = button('', fama(key), () => { fame.day = i; drawFame(); });
    b.setAttribute('aria-pressed', i === fame.day);
    return b;
  }));
  const steps = podium(data.rows), rest = data.rows.filter(r => !steps.includes(r)), best = data.rows[0]?.ticks;
  const robots = steps.flatMap((row, i) => row ? [{ ...STEPS[i], look: row.me ? publicLook() : row.paint }] : []);
  const body = [fameScene('daily', robots, days)];
  if (data.total) {
    const list = el('ol', 'podium');
    list.append(...steps.map((row, i) => {
      const item = el('li', row?.me ? 'me' : '');
      if (!row) { item.append(el('span', 'muted', fama(data.total > i ? 'noAlias' : 'free'))); return item; }
      const ticks = el('span');
      ticks.append(el('strong', '', row.ticks), ' ' + fama('ticks').toLowerCase());
      item.append(el('b', '', row.alias), ticks, el('small', '', row.lines + ' ' + fama('lines').toLowerCase() + (row.place <= i ? ', ' + fama('tie', row.place) : '')));
      return item;
    }));
    body.push(list);
  }
  body.push(el('p', 'fameNote', data.mine ? fama('dailyMine', data.mine.place, data.total, data.mine.ticks, data.mine.lines) : fama(fame.day ? data.total ? 'dailyIntro' : 'dailyEmpty' : 'dailyNone')));
  if (rest.length) body.push(fameTable([fama('place'), fama('player'), fama('ticks'), fama('lines')], [{ rows: rest.map(r => {
    const ticks = el('span');
    ticks.append(el('small', '', '+' + (r.ticks - best)), r.ticks);
    return { me: r.me, cells: [r.place, r.alias, ticks, r.lines] };
  }) }]));
  if (data.mine || !fame.day) body.push(el('p', 'fameNote muted', fama('dailyIntro')));
  return body;
}
async function drawLeague(card) {
  const data = await ask('league_board'), hours = Math.max(0, Math.floor((Date.parse(data.ends) - Date.now()) / 36e5)), { last, rows, tier } = data;
  const tiers = el('ol', 'tiers'), head = el('div', 'leagueHead'), text = el('div');
  tiers.append(...[1, 2, 3, 4, 5].map(n => {
    const item = el('li', n === tier ? 'now' : n > tier ? 'later' : '', fama('tiers.' + (n - 1)));
    if (n === tier) item.setAttribute('aria-current', 'true');
    return item;
  }));
  text.append(el('h3', '', fama('tier', fama('tiers.' + (tier - 1)))));
  if (last) text.append(el('p', 'muted', fama(last.moved > 0 ? 'lastUp' : last.moved < 0 ? 'lastDown' : 'lastSame', last.place, last.size)));
  head.append(text, el('span', 'ends', fama('ends', Math.floor(hours / 24), hours % 24)));
  // NEO espera en el bancal de su división, a la derecha del cultivo.
  const body = [fameScene('league', [{ x: 13.3 + 20.2 * (tier - 1), y: 17 + 6.1 * (tier - 1), look: publicLook() }]), tiers, head];
  if (!rows.some(r => r.me) && !card.hidden) body.push(el('p', 'fameNote', fama(card.alias ? 'leagueStart' : 'leagueJoin')));
  if (card.alias && rows.length) {
    const most = Math.max(1, ...rows.map(r => r.points)), moving = rows.some(r => r.moved);
    const zone = (moved, key, className) => ({ title: moving && fama(key), className, rows: rows.filter(r => r.moved === moved).map(r => {
      const name = el('span', '', r.alias), points = el('span', 'points'), bar = el('i');
      // En un grupo que mezcla divisiones se dice la de quien no comparte la propia.
      if (r.tier !== tier) name.append(el('small', '', fama('tiers.' + (r.tier - 1))));
      bar.style.setProperty('--part', 100 * r.points / most + '%');
      points.append(bar, el('b', '', r.points));
      return { me: r.me, cells: [r.place, name, points] };
    }) });
    body.push(fameTable([fama('place'), fama('player'), fama('points')], [zone(1, 'up', 'goesUp'), zone(0, 'stay', ''), zone(-1, 'down', 'goesDown')]));
  }
  body.push(el('p', 'fameNote muted', fama('leagueIntro')));
  return body;
}

// --- Muro ---
async function drawWall(card) {
  const rows = await ask('fame_wall'), front = rows.slice(0, 7), mine = rows.find(r => r.me);
  // Posan los últimos en llegar, y siempre quien mira si está en el muro.
  if (mine && !front.includes(mine)) front[3] = mine;
  const robots = front.map((row, i) => ({ x: 50 + (i - (front.length - 1) / 2) * 12.6, y: i % 2 ? 11 : 6, look: row.me ? publicLook() : row.paint })).sort((a, b) => b.y - a.y);
  const body = [fameScene('wall', robots), el('p', 'fameNote', fama('wallIntro'))];
  if (!card.finished) body.push(el('p', 'fameNote muted', fama('wallLocked')));
  else if (card.alias && card.wait) body.push(el('p', 'fameNote muted', fama('wallWait', Math.ceil(card.wait / 60))));
  if (!rows.length) return [...body, el('p', 'fameNote', fama('wallEmpty'))];
  const list = el('ol', 'wall');
  list.append(...rows.map(row => {
    const item = el('li', row.me ? 'me' : ''), text = el('div'), facts = el('div', 'wallFacts'), stars = el('span', 'wallStars'), star = el('i');
    text.append(el('b', '', row.alias));
    if (row.phrase) text.append(el('p', '', row.phrase));
    star.innerHTML = Iconos.interfaz.estrella;
    stars.append(star, row.stars + '/' + missions.length * 3);
    if (row.streak > 1) stars.append(el('small', '', fama('streak', row.streak)));
    facts.append(stars, el('small', '', new Date(row.at).toLocaleDateString(I18n.lang, { dateStyle: 'medium' })));
    item.append(el('span', 'wallPlace', row.place), neoFace(row.me ? publicLook() : row.paint), text, facts);
    return item;
  }));
  return [...body, list];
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
