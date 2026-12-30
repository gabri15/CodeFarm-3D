/* Editor: numeración, colores, línea en ejecución y autocompletado. */
window.CodeEditor = class {
  constructor({ onChange, getContext }) {
    const $ = id => document.getElementById(id);
    this.input = $('code');
    this.numbers = $('lineNums');
    this.colored = $('highlight');
    this.active = $('activeLine');
    this.popup = $('suggestions');
    this.status = $('lineStatus');
    this.onChange = onChange;
    this.getContext = getContext;
    this.items = [];
    this.selected = 0;
    this.leaveWithTab = false;
    const t = this.input;
    t.addEventListener('input', e => { this.changed(); if (e.inputType !== 'insertFromPaste' && !e.inputType?.startsWith('history')) this.suggest(); });
    t.addEventListener('scroll', () => { this.sync(); this.hide(); });
    t.addEventListener('keydown', e => this.keydown(e));
    t.addEventListener('keyup', () => this.showPosition());
    t.addEventListener('click', () => { this.hide(); this.showPosition(); });
    t.addEventListener('blur', () => this.hide());
    // mousedown conserva el foco en el editor.
    this.popup.addEventListener('mousedown', e => { e.preventDefault(); const row = e.target.closest('[data-i]'); if (row) { this.selected = +row.dataset.i; this.accept(); } });
  }
  get value() { return this.input.value; }
  set value(text) { this.input.value = text; this.hide(); this.setLine(null); this.draw(); }
  set readOnly(on) { this.input.readOnly = on; if (on) this.hide(); }
  changed() { this.setLine(null); this.draw(); this.onChange(this.value); }

  // insertText conserva el historial de deshacer del navegador.
  insert(text, from = this.input.selectionStart, to = this.input.selectionEnd) {
    const t = this.input;
    if (t.readOnly) return;
    t.focus();
    t.setSelectionRange(from, to);
    const before = t.value;
    let done = false;
    this.quiet = true;
    try { done = document.execCommand('insertText', false, text); } catch { /* sin soporte */ }
    this.quiet = false;
    if (!done || t.value === before && text) { t.setRangeText(text, from, to, 'end'); this.changed(); }
  }
  // Mueve un nivel las líneas marcadas, o la del cursor, y conserva la selección.
  indent(back) {
    const t = this.input, { value, selectionStart: start, selectionEnd: end, selectionDirection } = t;
    this.hide();
    const from = value.lastIndexOf('\n', start - 1) + 1;
    // Si la selección acaba al principio de una línea, esa línea no cuenta.
    const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
    const stop = value.indexOf('\n', last), to = stop < 0 ? value.length : stop;
    const lines = value.slice(from, to).split('\n');
    const moved = lines.map(line => back ? line.replace(/^(?: {1,4}|\t)/, '') : line.trim() ? '    ' + line : line);
    const text = moved.join('\n');
    if (text === value.slice(from, to)) return;
    this.insert(text, from, to);
    const first = Math.max(from, start + moved[0].length - lines[0].length);
    t.setSelectionRange(start === from ? from : first, Math.max(first, end + text.length - (to - from)), selectionDirection);
    this.showPosition();
  }
  insertWithCaret(text, from, to) {
    const caret = text.indexOf('|');
    this.insert(text.replace('|', ''), from, to);
    if (caret >= 0) this.input.setSelectionRange(from + caret, from + caret);
  }
  // Inserta un comando desde los botones. Las instrucciones van en su propia línea.
  insertItem(item) {
    const t = this.input;
    const line = t.value.slice(t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart);
    const own = (item.start || item.action) && line.trim();
    this.insertWithCaret((own ? '\n' + line.match(/^ */)[0] : '') + item.insert, t.selectionStart, t.selectionEnd);
    this.hide();
    if (/\(\|/.test(item.insert)) this.suggest();
  }

  keydown(e) {
    const t = this.input;
    // Mayús sola no cuenta: así Escape y Mayús + Tab también sale del editor.
    if (t.readOnly || e.key === 'Shift') return;
    const open = !this.popup.hidden;
    if ((e.ctrlKey || e.metaKey) && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); this.suggest(true); return; }
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      this.selected = (this.selected + (e.key === 'ArrowDown' ? 1 : -1) + this.items.length) % this.items.length;
      this.drawPopup();
      return;
    }
    if (e.key === 'Escape') { if (open) { e.preventDefault(); this.hide(); } else this.leaveWithTab = true; return; }
    if (open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End')) this.hide();
    if (e.key === 'Tab') {
      // Escape y después Tab (o Mayús + Tab) permiten salir del editor con el teclado.
      if (this.leaveWithTab) { this.leaveWithTab = false; return; }
      e.preventDefault();
      if (e.shiftKey || t.selectionStart !== t.selectionEnd) this.indent(e.shiftKey);
      else if (open) this.accept(); else this.insert('    ');
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && !this.exact) { this.accept(); return; }
      this.hide();
      const before = t.value.slice(t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart);
      const rest = t.value.slice(t.selectionEnd).match(/^[^\n]*/)[0];
      // En «if condición|:» o «mover(Este|)» el cursor salta por encima del cierre.
      const tail = /^[)\]]*:?$/.test(rest) ? rest : '';
      if (tail) t.setSelectionRange(t.selectionEnd + rest.length, t.selectionEnd + rest.length);
      const line = before + tail;
      this.insert('\n' + line.match(/^ */)[0] + (line.replace(/#.*$/, '').trim().endsWith(':') ? '    ' : ''));
      this.hide();
    } else if (e.key === 'Backspace' && t.selectionStart === t.selectionEnd) {
      // Borra un nivel completo de indentación.
      const at = t.selectionStart;
      const before = t.value.slice(t.value.lastIndexOf('\n', at - 1) + 1, at);
      if (before.length && !before.trim() && before.length % 4 === 0) { e.preventDefault(); this.insert('', at - 4, at); }
    } else if (e.key === ')' && t.value[t.selectionStart] === ')' && t.selectionStart === t.selectionEnd) {
      e.preventDefault();
      t.setSelectionRange(t.selectionStart + 1, t.selectionStart + 1);
      this.hide();
    }
    this.leaveWithTab = false;
  }

  // --- Autocompletado ---
  suggest(all = false) {
    const t = this.input;
    if (this.quiet || t.readOnly || t.selectionStart !== t.selectionEnd) return this.hide();
    const { owned, recommended } = this.getContext();
    const result = Autocomplete.suggest(t.value, t.selectionStart, owned, { recommended, all });
    const typed = t.value.slice(result.from, t.selectionStart);
    this.exact = !all && result.items.some(i => i.insert.replace('|', '') === typed);
    this.items = result.items.filter(i => i.insert.replace('|', '') !== typed);
    this.from = result.from;
    this.selected = 0;
    if (!this.items.length) return this.hide();
    this.drawPopup();
  }
  drawPopup() {
    this.popup.replaceChildren(...this.items.map((item, i) => {
      const row = document.createElement('div');
      row.dataset.i = i;
      row.id = 'suggestion-' + i;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', i === this.selected);
      const code = document.createElement('code');
      code.textContent = item.label;
      const help = document.createElement('span');
      help.textContent = item.help;
      row.append(code, help);
      if (item.recommended) { const tag = document.createElement('em'); tag.textContent = I18n.t('ui.missionTag'); row.append(tag); }
      return row;
    }));
    this.popup.hidden = false;
    this.input.setAttribute('aria-activedescendant', 'suggestion-' + this.selected);
    this.place();
    this.popup.children[this.selected].scrollIntoView({ block: 'nearest' });
  }
  place() {
    const t = this.input;
    const box = this.popup.parentElement.getBoundingClientRect();
    const area = t.getBoundingClientRect();
    const style = getComputedStyle(t);
    const lineHeight = parseFloat(style.lineHeight);
    const before = t.value.slice(0, this.from);
    const row = before.split('\n').length;
    const column = before.length - before.lastIndexOf('\n') - 1;
    if (!this.charWidth || this.font !== style.font) {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = style.font;
      this.charWidth = ctx.measureText('0'.repeat(50)).width / 50;
      this.font = style.font;
    }
    const x = area.left - box.left + parseFloat(style.paddingLeft) + column * this.charWidth - t.scrollLeft;
    const y = area.top - box.top + parseFloat(style.paddingTop) + row * lineHeight - t.scrollTop;
    const height = this.popup.offsetHeight;
    // Si no cabe debajo de la ventana, se abre por encima de la línea.
    const above = box.top + y + height > innerHeight - 8 && box.top + y - lineHeight - height > 0;
    this.popup.style.left = Math.max(4, Math.min(x, box.width - this.popup.offsetWidth - 4)) + 'px';
    this.popup.style.top = (above ? y - lineHeight - height - 4 : y + 2) + 'px';
  }
  accept() {
    const item = this.items[this.selected];
    if (!item) return;
    const end = this.input.selectionStart + (item.over || 0);
    this.hide();
    this.insertWithCaret(item.insert, this.from, end);
    this.hide();
    // Dentro de mover( o sembrar( se ofrecen enseguida los valores posibles.
    if (/\((?:"|')?\|/.test(item.insert)) this.suggest();
  }
  hide() { this.popup.hidden = true; this.items = []; this.exact = false; this.input.removeAttribute('aria-activedescendant'); }

  // --- Dibujo ---
  draw() {
    const lines = this.value.split('\n');
    this.numbers.textContent = lines.map((_, i) => i + 1).join('\n');
    this.colored.replaceChildren(CodeEditor.color(this.value));
    this.sync();
  }
  // Colorea un programa; también lo usan los ejemplos de las explicaciones.
  static color(text) {
    const token = /(#.*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|\b(for|in|if|elif|else|while|def|return|break|continue|pass|and|or|not|global|True|False|None)\b|([\p{L}_][\p{L}\p{N}_]*)(?=\s*\()|\b(\d+(?:\.\d+)?)\b/gu;
    const kinds = ['comment', 'string', 'keyword', 'call', 'number'];
    const out = document.createDocumentFragment();
    let last = 0;
    for (const m of text.matchAll(token)) {
      out.append(text.slice(last, m.index));
      const span = document.createElement('span');
      span.className = 'tk-' + kinds[m.slice(1).findIndex(g => g !== undefined)];
      span.textContent = m[0];
      out.append(span);
      last = m.index + m[0].length;
    }
    out.append(text.slice(last) + '\n');
    return out;
  }
  sync() {
    const { scrollTop, scrollLeft } = this.input;
    this.numbers.scrollTop = scrollTop;
    this.colored.style.transform = 'translate(' + -scrollLeft + 'px,' + -scrollTop + 'px)';
    this.active.style.transform = 'translateY(' + -scrollTop + 'px)';
  }
  // Resalta la línea que se está ejecutando y la mantiene a la vista.
  setLine(line, failed = false) {
    this.active.hidden = line === null;
    if (line === null) return;
    this.active.className = failed ? 'failed' : '';
    const style = getComputedStyle(this.input);
    const height = parseFloat(style.lineHeight);
    const top = parseFloat(style.paddingTop) + (line - 1) * height;
    this.active.style.top = top + 'px';
    if (top < this.input.scrollTop || top + height * 2 > this.input.scrollTop + this.input.clientHeight) this.input.scrollTop = top - this.input.clientHeight / 2;
    this.sync();
  }
  showPosition() {
    const lines = this.value.slice(0, this.input.selectionStart).split('\n');
    this.status.textContent = I18n.t('ui.position', lines.length, lines.at(-1).length + 1);
  }
};
