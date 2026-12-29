/* Música de fondo original, compuesta por el propio juego mientras suena: acordes largos,
   notas sueltas y mucha reverberación. No usa archivos ni obras de otros y nunca se repite igual. */
window.GameMusic = class {
  constructor(context, output, random = Math.random) {
    this.context = context;
    this.random = random;
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(output);
    // Sala: ruido que se apaga poco a poco.
    const seconds = 3.2, length = Math.floor(context.sampleRate * seconds), room = context.createBuffer(2, length, context.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = room.getChannelData(c);
      let soft = 0;
      for (let i = 0; i < length; i++) { soft += ((random() * 2 - 1) - soft) * .35; data[i] = soft * (1 - i / length) ** 2.6; }
    }
    // Los graves no entran en la sala: la enturbiarían.
    const reverb = context.createConvolver(), wet = context.createGain(), clear = context.createBiquadFilter();
    clear.type = 'highpass';
    clear.frequency.value = 260;
    reverb.buffer = room;
    wet.gain.value = .55;
    this.dry = context.createGain();
    this.dry.connect(this.gain);
    this.dry.connect(clear);
    clear.connect(reverb);
    reverb.connect(wet);
    wet.connect(this.gain);
    this.next = 0;
    this.chord = 0;
    this.note = 4;
    this.timer = null;
  }
  // Acordes en do mayor: bajo y voces (notas MIDI).
  static chords = { I: [36, 52, 55, 59, 62], ii: [38, 53, 57, 60, 64], iii: [40, 55, 59, 62, 67], IV: [41, 52, 57, 60, 67], V: [43, 50, 57, 59, 64], vi: [45, 55, 60, 64, 71] };
  static loops = [['I', 'vi', 'IV', 'V'], ['IV', 'I', 'ii', 'vi'], ['I', 'iii', 'IV', 'I'], ['vi', 'IV', 'I', 'V'], ['ii', 'V', 'I', 'vi'], ['IV', 'iii', 'ii', 'I']];
  // Cada dos minutos cambia a un tono cercano.
  static keys = [0, -5, 2, -3, 2, -5];
  static scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
  static BEAT = .92;

  start() {
    if (this.timer) return;
    const now = this.context.currentTime;
    this.next = Math.max(this.next, now + .15);
    this.fade(.8, 5);
    const tick = () => { this.schedule(this.context.currentTime + 4); };
    tick();
    this.timer = setInterval(tick, 1000);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.fade(0, .6);
  }
  fade(value, seconds) {
    const { gain } = this.gain, now = this.context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(value, now, seconds / 4);
  }
  // Prepara los acordes que empiezan antes de ese momento.
  schedule(until) { while (this.next < until) { this.bar(this.next); this.next += GameMusic.BEAT * 8; } }

  bar(at) {
    const { chords, loops, keys, scale, BEAT } = GameMusic, pick = list => list[Math.floor(this.random() * list.length)];
    if (this.chord % 8 === 0) {
      this.loop = pick(loops.filter(l => l !== this.loop));
      // Tras un tramo con melodía puede venir otro casi en silencio, para descansar.
      this.texture = this.chord === 0 ? 'sparse' : pick(['sparse', 'sparse', 'ripple', 'rest'].filter(x => x !== this.texture || x === 'sparse'));
    }
    const key = keys[Math.floor(this.chord / 16) % keys.length], [bass, ...voices] = chords[this.loop[this.chord % 4]], long = BEAT * 8;
    this.chord++;
    this.pad(bass + key, at, long, .034, 420, 1);
    voices.forEach((n, i) => this.pad(n + key, at + i * .09, long, .022, 1500));

    // Notas de la escala que no chocan con el acorde.
    const inside = voices.map(n => n % 12), notes = scale.filter(n => inside.includes(n % 12) || !inside.includes((n + 11) % 12));
    if (this.texture === 'ripple') {
      // Arpegio suave que sube y baja.
      const steps = notes.filter(n => inside.includes(n % 12));
      for (let i = 0; i < 16; i++) if (i % 8 < 6 && this.random() < .8) this.pluck(steps[[0, 1, 2, 3, 2, 1][i % 8] % steps.length] + key, at + i * BEAT / 2, .042 + this.random() * .016, (i % 2 ? 1 : -1) * .35);
      return;
    }
    const chance = this.texture === 'rest' ? .07 : .3;
    for (let i = 0; i < 16; i++) {
      if (this.random() > (i % 4 === 0 ? chance * 1.5 : i % 2 ? chance * .6 : chance)) continue;
      // La melodía camina a notas vecinas.
      this.note = Math.max(0, Math.min(notes.length - 1, this.note + Math.floor(this.random() * 5) - 2));
      this.pluck(notes[this.note] + key, at + i * BEAT / 2 + this.random() * .03, .06 + this.random() * .03, this.random() * .8 - .4);
    }
  }
  hertz(note) { return 440 * 2 ** ((note - 69) / 12); }
  // Voz sostenida: dos osciladores casi iguales con entrada y salida lentas.
  pad(note, at, length, volume, bright, spread = 4) {
    const { context } = this, gain = context.createGain(), filter = context.createBiquadFilter(), end = at + length + 2.6;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright * .6, at);
    filter.frequency.linearRampToValueAtTime(bright, at + length * .5);
    filter.frequency.linearRampToValueAtTime(bright * .6, end);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 2.4);
    gain.gain.setValueAtTime(volume, at + length - .4);
    gain.gain.linearRampToValueAtTime(0, end);
    filter.connect(gain);
    gain.connect(this.dry);
    for (const detune of [-spread, spread]) {
      const osc = context.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = this.hertz(note);
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(at);
      osc.stop(end);
    }
  }
  // Nota pulsada, entre piano eléctrico y kalimba.
  pluck(note, at, volume, side) {
    const { context } = this, pan = context.createStereoPanner();
    pan.pan.value = side;
    pan.connect(this.dry);
    for (const [ratio, level, length] of [[1, 1, 2.6], [2, .22, 1.3], [4, .05, .35]]) {
      const osc = context.createOscillator(), gain = context.createGain();
      osc.frequency.value = this.hertz(note) * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume * level, at + .012);
      gain.gain.setTargetAtTime(0, at + .012, length / 5);
      osc.connect(gain);
      gain.connect(pan);
      osc.start(at);
      osc.stop(at + length);
    }
  }
};
