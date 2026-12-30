/* Secretos: los logros ocultos, el traje de código de NEO y la bandera de ESALAB, que lleva a su web.
   Se carga antes que app.js y usa sus funciones cuando ya existen. Los logros están en progression.js y los textos, en src/i18n/. */
const ESALAB = 'https://esalab.es/';
const secret = { visited: false };
const calmed = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- Lluvia de código: la misma en la pantalla y en la chapa de NEO ---
function codeRain(c, width, height, size) {
  const glyphs = 'アイウエカキクコサシセソタツナニネノハヒホマミムモヤラリワ0123456789{}[]:=+*<>', drops = Array.from({ length: Math.ceil(width / size) }, () => Math.random() * height / size);
  const glyph = () => glyphs[Math.floor(Math.random() * glyphs.length)];
  c.fillStyle = '#020a05';
  c.fillRect(0, 0, width, height);
  return () => {
    c.fillStyle = 'rgba(2,10,5,.13)';
    c.fillRect(0, 0, width, height);
    c.font = 'bold ' + size + 'px monospace';
    c.textBaseline = 'top';
    drops.forEach((y, k) => {
      const row = Math.floor(y) * size;
      // La punta es casi blanca y deja detrás el rastro verde.
      c.fillStyle = '#2bff77';
      c.fillText(glyph(), k * size, row - size);
      c.fillStyle = '#dcffe6';
      c.fillText(glyph(), k * size, row);
      drops[k] = row > height && Math.random() < .2 ? 0 : y + 1;
    });
  };
}

// --- Traje de código: cambia el material de cada pieza de NEO y guarda el suyo ---
Object.assign(FarmView.prototype, {
  setCode(on) {
    if (!on && !this.code) return;
    const B = BABYLON, code = this.code ||= this.buildCode();
    code.on = on;
    code.ring.setEnabled(on);
    for (const m of this.robot.getChildMeshes()) {
      if (m === this.flag || m === code.ring) continue;
      if (!on) { if (m.plain) { m.material = m.plain; m.useVertexColors = true; m.renderOutline = false; m.plain = null; } continue; }
      if (m.plain) continue;
      m.plain = m.material;
      // Chapa con código, metal negro y detalles de neón, con el borde encendido para que se distinga de lejos.
      m.material = this.eyes.includes(m) ? code.eyes : m.plain === this.mats.botteal ? code.neon : m.plain === this.mats.neo ? code.suit : code.dark;
      Object.assign(m, { renderOutline: !this.eyes.includes(m), outlineWidth: .014, outlineColor: code.neon.emissiveColor });
      m.useVertexColors = false;
      // Los modelos no traen coordenadas de textura: se proyecta de lado.
      if (!m.isVerticesDataPresent(B.VertexBuffer.UVKind)) {
        const p = m.getVerticesData(B.VertexBuffer.PositionKind), uv = [];
        for (let i = 0; i < p.length; i += 3) uv.push((p[i] + p[i + 2]) * 1.1, p[i + 1] * 1.1);
        m.setVerticesData(B.VertexBuffer.UVKind, uv);
      }
    }
  },
  buildCode() {
    const B = BABYLON, s = this.scene, texture = new B.DynamicTexture('code', 256, s, true), rain = codeRain(texture.getContext(), 256, 256, 42);
    const material = (name, options) => Object.assign(new B.StandardMaterial(name, s), { specularColor: B.Color3.Black(), backFaceCulling: false }, options);
    for (let i = 0; i < 40; i++) rain();
    texture.update();
    const suit = material('codeSuit', { diffuseColor: B.Color3.FromHexString('#0c2415'), emissiveTexture: texture });
    const dark = material('codeDark', { diffuseColor: B.Color3.FromHexString('#0b120e') });
    const neon = material('codeNeon', { emissiveColor: B.Color3.FromHexString('#2bff77'), disableLighting: true });
    const eyes = material('codeEyes', { emissiveColor: B.Color3.FromHexString('#eafff0'), disableLighting: true });
    // Un anillo de código gira alrededor de NEO.
    const ring = B.MeshBuilder.CreateCylinder('codeRing', { diameter: 1.55, height: .26, tessellation: 40, cap: B.Mesh.NO_CAP }, s);
    ring.material = material('codeRing', { emissiveTexture: texture, disableLighting: true, alpha: .95, alphaMode: B.Constants.ALPHA_ADD });
    ring.setVerticesData(B.VertexBuffer.UVKind, ring.getVerticesData(B.VertexBuffer.UVKind).map((v, i) => i % 2 ? v * .33 : v * 5));
    ring.parent = this.robot;
    ring.position.y = .45;
    ring.isPickable = false;
    return { on: false, texture, rain, suit, dark, neon, eyes, ring, wait: 0 };
  },
  // Rectángulo de la bandera del granero en la pantalla, con margen para acertar con el dedo.
  onBarnFlag(x, y) {
    const flag = this.barnFlag;
    if (!flag) return false;
    const B = BABYLON, world = flag.computeWorldMatrix(true), port = this.camera.viewport.toGlobal(this.canvas.clientWidth, this.canvas.clientHeight);
    const at = [[0, 0], [flag.span, 0], [0, -.43], [flag.span, -.43]].map(([u, v]) => B.Vector3.Project(new B.Vector3(u, v, 0), world, this.scene.getTransformMatrix(), port));
    return overBox(at.map(p => p.x), at.map(p => p.y), x, y);
  }
});
const overBox = (xs, ys, x, y, air = 8) => x > Math.min(...xs) - air && x < Math.max(...xs) + air && y > Math.min(...ys) - air && y < Math.max(...ys) + air;
const animateFarm = FarmView.prototype.animate;
FarmView.prototype.animate = function (dt) {
  animateFarm.call(this, dt);
  const { code } = this;
  if (!code?.on || this.calm) return;
  code.ring.rotation.y += dt * .9;
  code.ring.position.y = .45 + Math.sin(this.time * 2) * .12;
  // Al moverse deja un rastro verde.
  if (Math.random() < dt * (2 + 40 * Math.min(1, BABYLON.Vector3.Distance(this.target, this.robot.position) * 2))) this.burst('leaf2', this.robot.position, 1, { up: .9, y: .3, spread: .5, size: .7 });
  if ((code.wait -= dt) > 0) return;
  code.wait = .09;
  code.rain();
  code.texture.update();
};
// La vista sin WebGL pinta a NEO de verde.
Object.assign(FallbackView.prototype, {
  setCode(on) { if (on) this.paint = '#1f9d4d'; else this.dress(); },
  onBarnFlag(x, y) { return !!this.barnBox && overBox(...this.barnBox, x, y); }
});
const drawBarn = FallbackView.prototype.barn;
FallbackView.prototype.barn = function (x, z) {
  const [px, py] = this.point(x, z, 2.95), { s } = this.frame;
  this.barnBox = [[px, px + s * Market.flagSpan('esalab') * .94], [py, py + s * .44]];
  drawBarn.call(this, x, z);
};

// --- La bandera de ESALAB lleva a su web ---
function startSecrets() {
  const { canvas } = view || {};
  if (!canvas) return;
  let from = null;
  canvas.addEventListener('pointerdown', e => { from = [e.offsetX, e.offsetY]; });
  canvas.addEventListener('pointermove', e => {
    const over = !e.buttons && view.onBarnFlag(e.offsetX, e.offsetY);
    canvas.title = over ? 'esalab.es' : '';
    canvas.style.cursor = over ? 'pointer' : '';
    if (view.scene) view.scene.defaultCursor = over ? 'pointer' : '';
  });
  canvas.addEventListener('pointerup', e => {
    // Girar la cámara desde la bandera no cuenta como pulsarla.
    if (!from || e.button || Math.hypot(e.offsetX - from[0], e.offsetY - from[1]) > 6 || !view.onBarnFlag(e.offsetX, e.offsetY)) return;
    window.open(ESALAB, '_blank', 'noopener');
    secret.visited = true;
    checkAchievements();
  });
}

// --- Lo que pasa al descubrir cada secreto ---
function reveal(id) {
  if (id === 'konami') for (let k = 0; k < 6; k++) setTimeout(() => { view?.celebrate(); sound.play(k % 2 ? 'treasure' : 'complete'); }, k * 1200);
  // Después de lo que NEO dice al terminar el programa.
  if (id === 'answer') setTimeout(() => say('answer', { mood: 'wave', seconds: 6, force: true }), 1800);
  if (id === 'matrix') { wearCode(true); awaken(); }
}
function wearCode(on) { coded = on; save(); drawLook(); }
// NEO despierta: la pantalla se llena de código y aparece con el traje nuevo.
function awaken() {
  const resume = running, dialog = el('dialog'), canvas = el('canvas'), line = el('p'), lines = t('secret.awaken'), calm = calmed(), timers = [];
  if (resume) { stop(); update(); }
  dialog.id = 'awaken';
  dialog.setAttribute('aria-label', lines.join(' '));
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  const rain = codeRain(canvas.getContext('2d'), canvas.width, canvas.height, 20);
  if (calm) for (let i = 0; i < 60; i++) rain(); else timers.push(setInterval(rain, 50));
  lines.forEach((text, k) => timers.push(setTimeout(() => {
    sound.play('unlock');
    if (calm) { line.textContent = text; return; }
    let n = 0;
    const typing = setInterval(() => { line.textContent = text.slice(0, ++n); if (n >= text.length) clearInterval(typing); }, 45);
    timers.push(typing);
  }, 500 + k * 2100)));
  const close = () => dialog.close();
  timers.push(setTimeout(close, 700 + lines.length * 2100));
  dialog.onclick = dialog.onkeydown = close;
  dialog.onclose = () => {
    timers.forEach(clearInterval);
    dialog.remove();
    view?.celebrate();
    sound.play('complete');
    raiseToasts();
    if (resume) $('runBtn').click(); else showLesson();
  };
  dialog.append(canvas, line);
  document.body.append(dialog);
  dialog.showModal();
}

// --- Tienda ---
function codeCard() {
  const has = earned.has('matrix'), card = shopCard(has ? '🕶️' : '❓', has ? t('secret.skin') : '???', has ? t('secret.skinText') : t('achievement.matrix.2'), coded ? 'has' : '');
  const button = el('button', '', has ? coded ? '✓' : ui('putOut') : '🔒 ???');
  button.disabled = !has || coded;
  button.onclick = () => { wearCode(true); drawShop(); };
  card.append(button);
  return card;
}
