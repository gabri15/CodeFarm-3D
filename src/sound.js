/* Efectos de sonido sintetizados con Web Audio: no hay archivos de audio. */
window.GameSound = class {
  // mode: 'on' música y efectos, 'effects' solo efectos, 'off' silencio.
  static modes = ['on', 'effects', 'off'];
  constructor(mode) { this.mode = GameSound.modes.includes(mode) ? mode : 'on'; this.context = null; this.lastMove = 0; }
  get enabled() { return this.mode !== 'off'; }
  // Los navegadores solo permiten sonido después de una pulsación.
  wake() {
    if (!this.enabled) return;
    try {
      if (!this.context) {
        this.context = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.context.createGain();
        this.master.gain.value = .32;
        this.master.connect(this.context.destination);
        const length = this.context.sampleRate / 2;
        this.noiseBuffer = this.context.createBuffer(1, length, this.context.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.context.state === 'suspended' && !document.hidden) this.context.resume().catch(() => {});
      if (this.mode === 'on') (this.music ||= new GameMusic(this.context, this.context.destination)).start();
      else this.music?.stop();
    } catch { this.mode = 'off'; }
  }
  nextMode() {
    const { modes } = GameSound;
    this.mode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
    if (this.enabled) this.wake();
    else { this.music?.stop(); this.context?.suspend().catch(() => {}); }
  }
  // Con la página oculta no suena nada.
  pause(hidden) {
    if (hidden) this.context?.suspend().catch(() => {});
    else if (this.context) this.wake();
  }
  envelope(start, length, volume) {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(.015, length / 4));
    gain.gain.exponentialRampToValueAtTime(.0001, start + length);
    gain.connect(this.master);
    return gain;
  }
  tone(frequency, { at = 0, length = .15, type = 'sine', volume = .3, to = frequency } = {}) {
    const start = this.context.currentTime + at;
    const osc = this.context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    osc.connect(this.envelope(start, length, volume));
    osc.start(start);
    osc.stop(start + length + .02);
  }
  noise(frequency, { at = 0, length = .15, volume = .25, to = frequency, filter = 'bandpass' } = {}) {
    const start = this.context.currentTime + at;
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    const biquad = this.context.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.setValueAtTime(frequency, start);
    biquad.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(biquad);
    biquad.connect(this.envelope(start, length, volume));
    source.start(start);
    source.stop(start + length + .02);
  }
  melody(notes, step, options) { notes.forEach((n, i) => this.tone(n, { at: i * step, ...options })); }
  play(name) {
    if (!this.enabled || !this.context || this.context.state === 'closed') return;
    switch (name) {
      case 'move': {
        // A velocidad máxima no se solapan los pasos.
        if (this.context.currentTime - this.lastMove < .11) return;
        this.lastMove = this.context.currentTime;
        this.tone(150, { to: 210, length: .1, type: 'triangle', volume: .2 });
        this.noise(700, { length: .06, volume: .05 });
        break;
      }
      case 'gps': this.tone(260, { to: 1050, length: .32, type: 'triangle', volume: .22 }); this.noise(500, { to: 3200, length: .32, volume: .08 }); break;
      case 'plant': this.noise(420, { to: 180, length: .13, volume: .35 }); this.tone(330, { at: .07, to: 440, length: .12, volume: .2 }); break;
      case 'harvest': this.noise(1800, { length: .07, volume: .16 }); this.melody([659, 880, 1175], .06, { length: .16, type: 'triangle', volume: .24 }); break;
      case 'water': for (let i = 0; i < 4; i++) this.tone(900 + (i % 2) * 380, { at: i * .055, to: 520, length: .08, volume: .14 }); this.noise(2600, { to: 1200, length: .28, volume: .1 }); break;
      case 'fertilize': this.noise(900, { to: 500, length: .16, volume: .2 }); this.melody([523, 784], .09, { length: .2, volume: .18 }); break;
      case 'till': this.noise(260, { to: 120, length: .2, volume: .4 }); break;
      case 'bump': this.tone(110, { to: 70, length: .16, type: 'square', volume: .12 }); this.noise(300, { length: .08, volume: .2 }); break;
      case 'swap': this.melody([440, 587, 440], .06, { length: .1, type: 'triangle', volume: .18 }); break;
      case 'rot': this.tone(240, { to: 120, length: .25, type: 'triangle', volume: .18 }); break;
      case 'giant': case 'treasure': this.melody([523, 659, 784, 1047, 1319], .08, { length: .3, type: 'triangle', volume: .24 }); this.noise(3000, { to: 7000, length: .5, volume: .07 }); break;
      case 'achievement': this.melody([880, 1175, 1480], .1, { length: .28, volume: .16 }); break;
      case 'wait': this.tone(520, { length: .05, type: 'square', volume: .05 }); break;
      case 'ripe': this.tone(1320, { to: 1560, length: .14, volume: .1 }); break;
      case 'fail': this.tone(190, { to: 130, length: .18, type: 'square', volume: .09 }); break;
      case 'error': this.melody([311, 233], .13, { length: .2, type: 'sawtooth', volume: .1 }); break;
      case 'print': this.tone(1100, { length: .04, volume: .1 }); break;
      case 'click': this.tone(620, { to: 760, length: .05, volume: .12 }); break;
      case 'unlock': this.melody([392, 523, 659, 784], .09, { length: .3, type: 'triangle', volume: .24 }); this.noise(4000, { at: .3, to: 7000, length: .4, volume: .05 }); break;
      case 'buy': this.melody([784, 1047, 1319], .07, { length: .18, type: 'triangle', volume: .22 }); this.noise(5200, { at: .12, length: .12, volume: .07 }); break;
      case 'pop': this.tone(480, { to: 720, length: .06, type: 'triangle', volume: .07 }); break;
      case 'complete': this.melody([523, 659, 784, 1047, 784, 1047], .12, { length: .34, type: 'triangle', volume: .26 }); this.tone(262, { length: .8, volume: .18 }); break;
    }
  }
};
