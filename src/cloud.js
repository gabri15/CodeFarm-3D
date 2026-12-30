/* Cuentas y partidas en la nube. Sin configurar (config.js) el juego funciona igual que siempre.
   La partida se guarda primero en el navegador y se copia al servidor cada pocos segundos. */
(function (root) {
  const config = root.CLOUD_CONFIG || {};
  const enabled = !!(config.url && config.key);
  const GUEST_KEY = 'codefarm-v2';
  const LANGUAGE_KEY = 'codefarm-lang';
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* sin almacenamiento */ } },
    remove(key) { try { localStorage.removeItem(key); } catch { /* sin almacenamiento */ } }
  };
  const parse = text => { try { return JSON.parse(text); } catch { return null; } };
  const t = (key, ...values) => I18n.t('cloud.' + key, ...values);
  const page = location.origin + location.pathname;
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  // Una ventana que exige respuesta: el navegador cierra las demás al pulsar Escape dos veces.
  function lock(dialog) {
    dialog.addEventListener('cancel', event => event.preventDefault());
    dialog.addEventListener('close', () => { if (dialog.isConnected) dialog.showModal(); });
  }
  // Logotipo oficial, con los colores y proporciones que pide Google para su botón.
  const GOOGLE_LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  let keepalive = false;
  // El enlace para cambiar la contraseña. Se mira antes de que Supabase limpie la dirección.
  let recovering = /type=recovery/.test(location.hash), leaving = false;
  // Al cerrar la página, keepalive deja terminar el último guardado (el navegador admite hasta 64 KB).
  const client = enabled ? supabase.createClient(config.url, config.key, {
    global: { fetch: (url, options = {}) => fetch(url, keepalive && String(options.body || '').length < 60000 ? { ...options, keepalive: true } : options) }
  }) : null;

  const Cloud = root.Cloud = { enabled, client, user: null, name: '', admin: false, saveKey: GUEST_KEY, saved() {}, async flush() {} };
  client?.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') recovering = true;
    // La sesión se ha cerrado o cambiado en otra pestaña: esta ya no puede seguir guardando.
    if (Cloud.user && !leaving && session?.user.id !== Cloud.user.id && event !== 'INITIAL_SESSION') { leaving = true; location.reload(); }
  });

  const isNetwork = error => error?.name === 'AuthRetryableFetchError' || error?.status === 0 || error?.status >= 500 || /fetch|network|load failed/i.test(error?.message || '');
  const known = { invalid_credentials: 'badLogin', email_not_confirmed: 'unconfirmed', user_already_exists: 'exists', email_exists: 'exists', weak_password: 'weak', email_address_invalid: 'badEmail', validation_failed: 'badEmail', email_address_not_authorized: 'noMail', over_email_send_rate_limit: 'noMail', over_request_rate_limit: 'tooMany', signup_disabled: 'closed', same_password: 'samePassword', mismatch: 'mismatch' };
  const explain = error => isNetwork(error) ? t('offline') : known[error?.code] ? t(known[error.code]) : t('failed', error?.message || '');

  // --- Pantalla de entrada ---
  // Se resuelve con el usuario, o con null si no hay conexión y se juega sin cuenta.
  Cloud.signIn = async ({ guest = true } = {}) => {
    const { data, error } = await client.auth.getSession();
    if (data.session && !recovering) return data.session.user;
    return new Promise(resolve => {
      const dialog = el('dialog', 'gate'), form = el('form');
      let mode = recovering ? 'renew' : 'enter', google = false, busy = false, note = error || null, sent = '';
      const done = user => { dialog.remove(); resolve(user); };
      // Qué formas de entrar tiene activadas el proyecto.
      fetch(config.url + '/auth/v1/settings', { headers: { apikey: config.key } }).then(r => r.json()).then(s => { google = !!s.external?.google; const button = form.querySelector('.google'); if (button) button.hidden = !google; }).catch(() => {});
      const field = (name, type, autocomplete, limits = {}) => {
        const label = el('label', '', t(name)), input = Object.assign(el('input'), { name, type, autocomplete, required: true, ...limits });
        label.append(input);
        return label;
      };
      const link = (key, target) => { const b = el('button', 'textlink', t(key)); b.type = 'button'; b.onclick = () => { mode = target; note = null; sent = ''; draw(); }; return b; };
      function draw() {
        const email = form.elements.email?.value || '';
        const language = el('select');
        language.setAttribute('aria-label', I18n.t('ui.language'));
        language.append(...Object.entries(I18n.languages).map(([code, name]) => new Option(name, code, false, code === I18n.lang)));
        language.onchange = () => { I18n.set(language.value); store.set(LANGUAGE_KEY, I18n.lang); draw(); };
        const head = el('div', 'gateHead');
        head.append(el('div', 'logo', '✳'), el('b', '', 'CodeFarm 3D'), language);
        const body = [head, el('h2', '', t(mode + 'Title')), el('p', 'muted', t(mode + 'Text'))];
        if (mode === 'enter' || mode === 'join') {
          const button = el('button', 'google');
          button.innerHTML = GOOGLE_LOGO;
          button.append(el('span', '', t('google')));
          button.type = 'button';
          button.hidden = !google;
          button.onclick = () => run(() => client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: page } }));
          body.push(button);
        }
        if (mode === 'join') body.push(field('name', 'text', 'nickname', { maxLength: 40, pattern: '.*\\S.*' }));
        if (mode !== 'renew') body.push(field('email', 'email', 'email'));
        if (mode !== 'forgot') body.push(field('password', 'password', mode === 'enter' ? 'current-password' : 'new-password', mode === 'enter' ? {} : { minLength: 8 }));
        if (mode === 'join' || mode === 'renew') body.push(field('repeat', 'password', 'new-password'));
        const message = el('p', 'gateNote' + (note ? ' bad' : ''), note ? explain(note) : sent);
        message.setAttribute('role', 'status');
        const submit = el('button', 'primary', t(mode + 'Do'));
        submit.disabled = busy;
        body.push(message, submit);
        if (note && isNetwork(note) && guest) { const b = el('button', 'ghost', t('playGuest')); b.type = 'button'; b.onclick = () => done(null); body.push(b); }
        const links = el('div', 'gateLinks');
        if (mode === 'enter') links.append(link('toJoin', 'join'), link('toForgot', 'forgot'));
        else if (mode !== 'renew') links.append(link('toEnter', 'enter'));
        body.push(links);
        if (mode === 'join') body.push(el('p', 'muted privacy', t('privacy')));
        const policy = el('a', 'textlink policy', I18n.t('privacy.title'));
        Object.assign(policy, { href: 'privacy.html?lang=' + I18n.lang, target: '_blank', rel: 'noopener' });
        body.push(policy);
        form.replaceChildren(...body);
        const first = form.querySelector('input');
        first.autofocus = true;
        if (dialog.open) first.focus();
        if (form.elements.email) form.elements.email.value = email;
      }
      // Vuelve a dibujar para mostrar un aviso sin perder lo escrito.
      function redraw() {
        const typed = ['name', 'password', 'repeat'].map(key => [key, form.elements[key]?.value]);
        draw();
        for (const [key, value] of typed) if (value) form.elements[key].value = value;
      }
      async function run(action) {
        if (busy) return;
        busy = true;
        note = null;
        form.querySelector('.primary').disabled = true;
        const { data, error } = await action().catch(error => ({ error }));
        busy = false;
        if (error) { note = error; redraw(); return; }
        return data || {};
      }
      form.onsubmit = async event => {
        event.preventDefault();
        const value = name => form.elements[name]?.value || '';
        const email = value('email').trim(), password = value('password'), name = value('name').trim();
        if (form.elements.repeat && value('repeat') !== password) {
          note = { code: 'mismatch' };
          redraw();
          form.elements.repeat.select();
          return;
        }
        if (mode === 'enter') { const data = await run(() => client.auth.signInWithPassword({ email, password })); if (data) done(data.user); }
        else if (mode === 'join') {
          const data = await run(() => client.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: page } }));
          if (!data) return;
          if (data.session) return done(data.user);
          // Sin sesión: falta confirmar el correo, o ya existía (Supabase lo indica con una lista vacía).
          if (data.user?.identities?.length === 0) note = { code: 'user_already_exists' }; else sent = t('confirmSent', email);
          mode = 'enter';
          draw();
        }
        else if (mode === 'forgot') { if (await run(() => client.auth.resetPasswordForEmail(email, { redirectTo: page }))) { sent = t('resetSent', email); mode = 'enter'; draw(); } }
        else { const data = await run(() => client.auth.updateUser({ password })); if (data) { recovering = false; done(data.user); } }
      };
      lock(dialog);
      dialog.append(form);
      document.body.append(dialog);
      draw();
      dialog.showModal();
    });
  };
  Cloud.signOut = async () => {
    if (Cloud.user) await flush();
    leaving = true;
    const clean = Cloud.user && !meta.dirty;
    await client.auth.signOut({ scope: 'local' });
    // En un ordenador compartido no queda copia, salvo que falte algo por subir.
    if (clean) { store.remove(Cloud.saveKey); store.remove(metaKey); }
    location.reload();
  };

  // --- Partida ---
  // rev: última versión del servidor que conoce este navegador. dirty: hay cambios sin subir.
  let meta = { rev: 0, dirty: false, seconds: 0 }, metaKey = '', last = null, changes = 0, sending = null, total = 0, status = 'ok';
  const saveMeta = () => { if (!leaving) store.set(metaKey, JSON.stringify(meta)); };
  const setStatus = value => { status = value; drawAccount(); };
  const summary = text => { const s = Progression.sanitizeSave(typeof text === 'string' ? parse(text) : text); return t('summary', s.stars.filter(Boolean).length, s.stars.reduce((n, bits) => n + Progression.starCount(bits), 0)); };
  function ask(title, text, choices) {
    return new Promise(resolve => {
      const dialog = el('dialog', 'gate'), actions = el('div', 'gateChoices');
      dialog.append(el('h2', '', title), el('p', '', text), actions);
      choices.forEach(([label, value], i) => { const b = el('button', i ? 'ghost' : 'primary', label); b.onclick = () => { dialog.remove(); resolve(value); }; actions.append(b); });
      lock(dialog);
      document.body.append(dialog);
      dialog.showModal();
    });
  }
  // Hay cambios aquí y también en otro ordenador: decide el jugador. Devuelve true si gana la nube.
  const askConflict = remote => ask(t('conflictTitle'), t('conflictText'), [[t('useCloud') + ' · ' + summary(remote.data), true], [t('useLocal') + ' · ' + summary(last), false]]);
  function takeCloud(remote) {
    last = JSON.stringify(remote.data);
    store.set(Cloud.saveKey, last);
    meta.rev = remote.rev;
    meta.dirty = false;
    saveMeta();
  }
  // Un administrador ha dado de baja la cuenta: se cierra la sesión y se borra la copia local.
  const isGone = error => error?.code === '55000';
  async function goodbye() {
    if (leaving) return;
    leaving = true;
    store.remove(Cloud.saveKey);
    store.remove(metaKey);
    await client.auth.signOut({ scope: 'local' }).catch(() => {});
    await ask(t('goneTitle'), t('goneText'), [[I18n.t('ui.ok'), true]]);
    location.reload();
  }
  async function send() {
    const mark = changes, text = last, seconds = meta.seconds;
    try {
      const { data, error } = await client.rpc('save_game', { p_data: parse(text), p_rev: meta.rev, p_seconds: seconds });
      if (error) throw error;
      if (data.conflict) {
        if (!meta.dirty || await askConflict(data)) { takeCloud(data); leaving = true; location.reload(); return; }
        meta.rev = data.rev;
        saveMeta();
        return;
      }
      meta.rev = data.rev;
      meta.seconds -= seconds;
      total += seconds;
      if (mark === changes) meta.dirty = false;
      saveMeta();
      setStatus('ok');
    } catch (error) { if (isGone(error)) await goodbye(); else setStatus('error'); }
  }
  // Un solo envío a la vez: si coinciden dos, el segundo espera al primero.
  function flush() {
    if (!Cloud.user || !last || !(meta.dirty || meta.seconds)) return sending;
    return sending ||= send().finally(() => { sending = null; });
  }
  // Sube lo pendiente ya, incluido lo que cambie mientras se envía lo anterior.
  Cloud.flush = async () => { await flush(); if (meta.dirty) await flush(); };
  Cloud.saved = text => {
    if (!Cloud.user || leaving || text === last) return;
    last = text;
    changes++;
    meta.dirty = true;
    saveMeta();
    if (status === 'ok') setStatus('saving');
  };
  async function loadGame(user) {
    Cloud.saveKey = GUEST_KEY + ':' + user.id;
    metaKey = 'codefarm-cloud:' + user.id;
    meta = { ...meta, ...parse(store.get(metaKey)) };
    last = store.get(Cloud.saveKey);
    Cloud.name = user.user_metadata?.name || user.user_metadata?.full_name || user.email || '';
    const { data, error } = await client.rpc('load_game').then(r => r, error => ({ error }));
    Cloud.user = user;
    if (isGone(error)) { await goodbye(); return new Promise(() => {}); }
    if (error) {
      // Sin conexión se sigue con la copia de este navegador, si la hay.
      if (last) { status = 'error'; return true; }
      Cloud.user = null;
      Cloud.saveKey = GUEST_KEY;
      return await ask(t('loadTitle'), explain(error), [[t('retry'), true], [t('playGuest'), false]]) ? 'retry' : 'guest';
    }
    Cloud.name = data.name;
    Cloud.admin = data.admin;
    total = data.seconds;
    if (data.data) {
      if (!last || !meta.dirty) takeCloud(data);
      else if (meta.rev !== data.rev) { if (await askConflict(data)) takeCloud(data); else { meta.rev = data.rev; saveMeta(); } }
      return true;
    }
    meta.rev = 0;
    // Cuenta nueva en un navegador donde ya se había jugado sin cuenta.
    const guest = store.get(GUEST_KEY), played = Progression.sanitizeSave(parse(guest));
    if (!last && (played.stars.some(Boolean) || played.stats.runs)) {
      if (await ask(t('importTitle'), t('importText', summary(guest)), [[t('importYes'), true], [t('importNo'), false]])) {
        last = guest;
        store.set(Cloud.saveKey, guest);
        store.remove(GUEST_KEY);
      }
    }
    meta.dirty = !!last;
    saveMeta();
    return true;
  }

  // --- Tiempo de juego: solo cuenta con la página a la vista y actividad reciente ---
  let input = 0;
  function watch() {
    input = Date.now();
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(type, () => { input = Date.now(); }, { capture: true, passive: true });
    let beat = 0;
    setInterval(() => {
      if (document.hidden) return;
      const playing = typeof running !== 'undefined' && running;
      if (playing || Date.now() - input < 120000) meta.seconds++;
      if (++beat % 5 === 0) { saveMeta(); if (meta.dirty || meta.seconds >= 60) flush(); }
    }, 1000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { saveMeta(); keepalive = true; flush(); } else keepalive = false; });
    addEventListener('online', flush);
    if (meta.dirty) flush();
  }

  // --- Botón y ventana de la cuenta ---
  Cloud.duration = seconds => { const minutes = Math.floor(seconds / 60), hours = Math.floor(minutes / 60); return hours ? hours + ' h ' + minutes % 60 + ' min' : minutes + ' min'; };
  function drawAccount() {
    const button = document.getElementById('accountBtn');
    if (!button) return;
    button.replaceChildren(Cloud.user && status === 'error' ? '⚠️' : '👤', el('span', '', ' ' + (Cloud.user ? Cloud.name : t('noAccount'))));
    button.setAttribute('aria-label', I18n.t('ui.account') + ': ' + (Cloud.user ? Cloud.name : t('noAccount')));
    button.title = Cloud.user ? t('status_' + status) : t('noAccountText');
    const box = document.getElementById('accountBody');
    if (!enabled) { box.replaceChildren(el('p', '', t('noAccountText'))); return; }
    if (!Cloud.user) { const b = el('button', 'primary', t('enterDo')); b.onclick = () => location.reload(); box.replaceChildren(el('p', '', t('noAccountText')), b); return; }
    const out = el('button', 'ghost', t('signOut')), parts = [el('p', '', Cloud.name + ' · ' + (Cloud.user.email || '')), el('p', status === 'error' ? 'gateNote bad' : 'muted', t('status_' + status)), el('p', 'muted', t('playedTime', Cloud.duration(total + meta.seconds)))];
    if (Cloud.admin) { const a = el('a', 'adminLink', '📊 ' + t('adminTitle')); a.href = 'admin.html'; parts.push(a); }
    out.onclick = () => { out.disabled = true; Cloud.signOut(); };
    box.replaceChildren(...parts);
    // Cerrar sesión va al final, debajo del idioma.
    document.getElementById('accountOut').replaceChildren(out);
  }
  Cloud.drawAccount = drawAccount;

  // Entra, trae la partida y después arranca el juego.
  Cloud.start = async begin => {
    if (!enabled) return begin();
    I18n.set(I18n.detect([new URLSearchParams(location.search).get('lang'), store.get(LANGUAGE_KEY), ...(navigator.languages || [])].filter(Boolean)));
    for (;;) {
      const user = await Cloud.signIn();
      if (!user) break;
      const result = await loadGame(user);
      if (result === true) watch();
      if (result !== 'retry') break;
    }
    // La dirección del correo o de Google trae datos de la sesión que ya no hacen falta.
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    begin();
    drawAccount();
  };
})(window);
