/* Panel de administración: clasificación de jugadores. Los permisos los comprueba el servidor. */
(async () => {
  const $ = id => document.getElementById(id);
  const t = (key, ...values) => I18n.t('cloud.' + key, ...values);
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  I18n.set(I18n.detect([new URLSearchParams(location.search).get('lang'), localStorage.getItem('codefarm-lang'), ...navigator.languages].filter(Boolean)));
  const total = CodeFarm.missions.length;
  const date = value => new Date(value).toLocaleString(I18n.lang, { dateStyle: 'medium', timeStyle: 'short' });
  const dayName = day => new Date(day + 'T12:00').toLocaleDateString(I18n.lang, { dateStyle: 'medium' });
  function translate() {
    document.documentElement.lang = I18n.lang;
    for (const node of document.querySelectorAll('[data-c]')) node.textContent = t(node.dataset.c);
    $('search').placeholder = t('search');
    $('search').setAttribute('aria-label', t('search'));
    $('cancelDelete').textContent = I18n.t('ui.cancel');
    $('playerClose').setAttribute('aria-label', I18n.t('ui.close'));
  }
  const message = text => { $('message').textContent = text; $('board').hidden = !!text; };
  translate();
  if (!Cloud.enabled) return message(t('notConfigured'));

  // Columnas que se pueden ordenar. Empates: estrellas, retos y nombre.
  const columns = {
    name: { show: p => p.name },
    alias: { show: p => p.alias },
    stars: { show: p => '⭐ ' + p.stars + '/' + total * 3 },
    missions: { show: p => p.missions + '/' + total },
    challenges: { show: p => p.challenges },
    streak: { show: p => p.streak },
    purchases: { show: p => p.purchases },
    achievements: { show: p => p.achievements },
    seconds: { show: p => Cloud.duration(p.seconds) },
    last_seen: { show: p => date(p.last_seen) }
  };
  let players = [], sort = 'stars', down = true;
  const compare = (a, b, key) => typeof a[key] === 'string' ? a[key].localeCompare(b[key], I18n.lang) : a[key] - b[key];
  function draw() {
    const week = Date.now() - 7 * 864e5;
    $('tiles').replaceChildren(...[['players', players.length], ['active', players.filter(p => Date.parse(p.last_seen) > week).length], ['totalTime', Cloud.duration(players.reduce((n, p) => n + p.seconds, 0))], ['totalChallenges', players.reduce((n, p) => n + p.challenges, 0)]].map(([key, value]) => { const tile = el('div'); tile.append(el('small', '', t(key)), el('strong', '', value)); return tile; }));
    $('heads').replaceChildren(el('th', '', '#'), ...Object.keys(columns).map(key => {
      const th = el('th'), button = el('button', '', t('col_' + key) + (key === sort ? (down ? ' ↓' : ' ↑') : ''));
      if (key === sort) th.setAttribute('aria-sort', down ? 'descending' : 'ascending');
      button.onclick = () => { down = key === sort ? !down : key !== 'name' && key !== 'alias'; sort = key; draw(); };
      th.append(button);
      return th;
    }));
    const ranked = [...players].sort((a, b) => (down ? -1 : 1) * compare(a, b, sort) || b.stars - a.stars || b.challenges - a.challenges || compare(a, b, 'name'));
    const wanted = $('search').value.trim().toLowerCase();
    const shown = ranked.map((p, i) => [p, i + 1]).filter(([p]) => (p.name + ' ' + (p.email || '') + ' ' + p.alias + ' ' + (p.phrase || '')).toLowerCase().includes(wanted));
    $('rows').replaceChildren(...shown.map(([p, place]) => {
      const row = el('tr');
      row.append(el('td', '', down && sort !== 'name' && sort !== 'alias' && sort !== 'last_seen' ? ['🥇', '🥈', '🥉'][place - 1] || place : place));
      for (const key of Object.keys(columns)) {
        const cell = el('td');
        if (key === 'name') cell.append(el('button', 'who', p.name + (p.admin ? ' 🛡️' : '')), el('small', '', p.email || ''));
        else if (key === 'alias') cell.append((p.hidden ? '🚫 ' : '') + p.alias, el('small', '', p.phrase || ''));
        else cell.textContent = columns[key].show(p);
        row.append(cell);
      }
      row.onclick = () => open(p);
      return row;
    }));
    $('empty').hidden = !!shown.length;
    $('empty').textContent = t('noPlayers');
  }
  // Nombre legible de cada cosa conseguida.
  const names = {
    mission: id => { const m = CodeFarm.missions[id - 1]; return m ? id + '. ' + I18n.t('missions.' + m.id + '.title') : id; },
    challenge: dayName,
    purchase: id => { const item = Market.items.find(i => i.id === id); return item ? (item.icon || '') + ' ' + I18n.t('goods.' + id)[0] : id; },
    achievement: id => { const a = Progression.achievements.find(a => a.id === id); return a ? a.icon + ' ' + I18n.t('achievement.' + id)[0] : id; }
  };
  async function open(p) {
    $('playerName').textContent = p.name;
    $('playerBody').replaceChildren(el('p', 'muted', t('loading')));
    if (!$('player').open) $('player').showModal();
    const { data, error } = await Cloud.client.rpc('admin_player', { p_id: p.id });
    if ($('playerName').textContent !== p.name) return;
    if (error) return $('playerBody').replaceChildren(el('p', '', t('failed', error.message)));
    const list = (title, items) => { const ul = el('ul'); ul.append(...items.map(([a, b]) => { const li = el('li'); li.append(el('span', '', a), el('span', '', b)); return li; })); return [el('h3', '', title + ' · ' + items.length), items.length ? ul : el('p', 'muted', t('nothing'))]; };
    const of = kind => data.events.filter(e => e.kind === kind);
    $('playerBody').replaceChildren(
      el('p', 'muted', (p.email || '') + ' · ' + t('since', date(p.created_at))),
      ...list(t('days'), data.days.map(d => [dayName(d.day), Cloud.duration(d.seconds)])),
      ...list(t('col_challenges'), of('challenge').map(e => [names.challenge(e.item), date(e.at)])),
      ...list(t('col_purchases'), of('purchase').map(e => [names.purchase(e.item), date(e.at)])),
      ...list(t('col_missions'), of('mission').sort((a, b) => a.item - b.item).map(e => [names.mission(e.item) + ' ' + '★'.repeat(data.stars[e.item] || 0), date(e.at)])),
      ...list(t('col_achievements'), of('achievement').map(e => [names.achievement(e.item), date(e.at)])));
    if (p.alias) {
      const hide = el('button', '', t(p.hidden ? 'showDo' : 'hideDo'));
      hide.onclick = async () => {
        hide.disabled = true;
        const { error } = await Cloud.client.rpc('admin_hide', { p_id: p.id, p_hidden: !p.hidden });
        hide.disabled = false;
        if (error) { hide.after(el('p', 'gateNote bad', t('failed', error.message))); return; }
        p.hidden = !p.hidden;
        draw();
        open(p);
      };
      $('playerBody').append(el('h3', '', p.alias + (p.hidden ? ' · ' + t('isHidden') : '')), el('p', '', p.phrase || ''), hide);
    }
    // Los administradores no se pueden dar de baja desde aquí.
    if (p.admin) return $('playerBody').append(el('p', 'muted', t('isAdmin')));
    const button = el('button', 'danger', t('deleteDo'));
    button.onclick = () => askDelete(p);
    $('playerBody').append(button);
  }
  function askDelete(p) {
    $('deleteTitle').textContent = t('deleteTitle', p.name);
    $('deleteError').textContent = '';
    $('confirmDelete').showModal();
    $('acceptDelete').onclick = async () => {
      $('acceptDelete').disabled = true;
      const { error } = await Cloud.client.rpc('admin_delete', { p_id: p.id });
      $('acceptDelete').disabled = false;
      // La función no existe hasta volver a ejecutar schema.sql.
      if (error) { $('deleteError').textContent = error.code === 'PGRST202' ? t('needSchema') : t('failed', error.message); return; }
      $('confirmDelete').close();
      $('player').close();
      players = players.filter(other => other.id !== p.id);
      draw();
      $('notice').textContent = t('deleted', p.name);
    };
  }
  async function load() {
    $('refresh').disabled = true;
    const { data, error } = await Cloud.client.rpc('admin_board');
    $('refresh').disabled = false;
    if (error) return message(error.code === '42501' ? t('notAdmin') : t('failed', error.message));
    message('');
    // Si la base de datos es anterior a la clasificación, no hay alias.
    players = data.map(p => ({ ...p, alias: p.alias || '' }));
    draw();
  }
  $('search').oninput = draw;
  $('refresh').onclick = () => { $('notice').textContent = ''; load(); };
  $('cancelDelete').onclick = () => $('confirmDelete').close();
  $('playerClose').onclick = () => $('player').close();
  $('outBtn').onclick = () => Cloud.signOut();
  await Cloud.signIn({ guest: false });
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  translate();
  $('outBtn').hidden = false;
  message(t('loading'));
  load();
})();
