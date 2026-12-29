/* Política de privacidad: los textos están en privacy, dentro de cada idioma. */
(() => {
  const UPDATED = '2026-12-29', CONTACT = 'https://github.com/gabri15/CodeFarm-3D/issues';
  const $ = id => document.getElementById(id), t = I18n.t;
  const el = (tag, content, className = '') => Object.assign(document.createElement(tag), { textContent: content, className });
  let stored = null;
  try { stored = localStorage.getItem('codefarm-lang'); } catch { /* sin almacenamiento */ }
  I18n.set(I18n.detect([new URLSearchParams(location.search).get('lang'), stored, ...(navigator.languages || [])].filter(Boolean)));
  function draw() {
    document.documentElement.lang = I18n.lang;
    document.title = 'CodeFarm 3D · ' + t('privacy.title');
    $('toGame').textContent = t('cloud.toGame');
    $('language').setAttribute('aria-label', t('ui.language'));
    const date = new Date(UPDATED + 'T12:00').toLocaleDateString(I18n.lang, { dateStyle: 'long' });
    const contact = Object.assign(el('a', t('privacy.contact')), { href: CONTACT });
    const link = el('p', '');
    link.append(contact);
    $('policy').replaceChildren(el('h1', t('privacy.title')), el('small', t('privacy.updated', date), 'muted'), el('p', t('privacy.summary'), 'summary'),
      ...t('privacy.sections').flatMap(([title, items]) => {
        const list = el('ul', '');
        list.append(...items.map(item => el('li', item)));
        return [el('h2', title), items.length > 1 ? list : el('p', items[0])];
      }), link);
  }
  $('language').append(...Object.entries(I18n.languages).map(([code, name]) => new Option(name, code, false, code === I18n.lang)));
  $('language').onchange = () => { I18n.set($('language').value); draw(); };
  draw();
})();
