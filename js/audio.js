/* 星穹防线 — WebAudio 合成音效与氛围音乐 */
(function (AB) {
  const A = {
    ctx: null, master: null, sfxGain: null, musicGain: null, comp: null,
    ready: false, soundOn: true, musicOn: true, theme: null,
    musicTimer: null, nextNote: 0, step: 0, noiseBuf: null,
    last: {},
  };

  A.init = function () {
    if (this.ctx) return true;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    try {
      this.ctx = new C();
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -18;
      this.comp.knee.value = 22;
      this.comp.ratio.value = 5;
      this.comp.attack.value = 0.004;
      this.comp.release.value = 0.2;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.72;
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicOn ? 0.34 : 0;
      this.sfxGain.connect(this.master);
      this.musicGain.connect(this.master);
      this.master.connect(this.comp);
      this.comp.connect(this.ctx.destination);
      this.makeNoise();
      this.ready = true;
      return true;
    } catch (e) { return false; }
  };

  A.makeNoise = function () {
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  };

  A.resume = function () {
    if (!this.ctx && !this.init()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
  };

  A.setSound = function (on) {
    this.soundOn = on;
    if (this.sfxGain) this.sfxGain.gain.value = on ? 0.9 : 0;
  };
  A.setMusic = function (on) {
    this.musicOn = on;
    if (this.musicGain) this.musicGain.gain.value = on ? 0.34 : 0;
    if (!on) this.stopMusic();
    else if (this.theme) this.startMusic(this.theme);
  };

  A.tone = function (freq, dur, type, vol, when, slide, dest) {
    if (!this.ctx) return;
    const t = when || this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.1), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  };

  A.noise = function (dur, vol, cutoff, when, type, q) {
    if (!this.ctx || !this.noiseBuf) return;
    const t = when || this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type || 'lowpass';
    f.frequency.setValueAtTime(cutoff || 1200, t);
    f.Q.value = q || 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxGain);
    s.start(t); s.stop(t + dur + 0.02);
  };

  const throttle = (A, key, ms) => {
    const now = performance.now();
    if (A.last[key] && now - A.last[key] < ms) return false;
    A.last[key] = now; return true;
  };

  A.sfx = function (name, opt) {
    if (!this.ready || !this.soundOn || !this.ctx) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'click':
        this.tone(720, 0.055, 'triangle', 0.06, t, 600);
        break;
      case 'select':
        this.tone(520, 0.06, 'sine', 0.05, t, 700);
        break;
      case 'build':
        this.tone(140, 0.16, 'sine', 0.14, t, 70);
        this.noise(0.12, 0.08, 900, t, 'lowpass');
        this.tone(420, 0.1, 'triangle', 0.05, t + 0.02, 640);
        break;
      case 'sell':
        this.tone(500, 0.08, 'triangle', 0.06, t, 320);
        this.tone(900, 0.1, 'sine', 0.04, t + 0.05, 1200);
        break;
      case 'upgrade':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.055, t + i * 0.055));
        this.tone(261, 0.3, 'sine', 0.06, t);
        break;
      case 'error':
        this.tone(180, 0.14, 'sawtooth', 0.07, t, 120);
        break;
      case 'shoot':
        if (!throttle(this, 'shoot', 45)) return;
        this.tone(880 + Math.random() * 180, 0.05, 'square', 0.018, t, 420);
        break;
      case 'heavy':
        this.tone(150, 0.16, 'sine', 0.07, t, 60);
        this.noise(0.1, 0.05, 500, t, 'lowpass');
        break;
      case 'hit':
        if (!throttle(this, 'hit', 55)) return;
        this.noise(0.045, 0.035, 3200, t, 'highpass');
        break;
      case 'boom':
        if (!throttle(this, 'boom', 60)) return;
        this.noise(0.32, 0.17, 1400, t, 'lowpass');
        this.tone(90, 0.3, 'sine', 0.16, t, 40);
        break;
      case 'freeze':
        this.tone(1400, 0.32, 'sine', 0.055, t, 420);
        this.noise(0.2, 0.035, 5200, t, 'highpass');
        break;
      case 'zap':
        if (!throttle(this, 'zap', 55)) return;
        this.noise(0.14, 0.045, 3800, t, 'highpass');
        this.tone(240, 0.1, 'sawtooth', 0.035, t, 1400);
        break;
      case 'poison':
        if (!throttle(this, 'poison', 80)) return;
        this.tone(220, 0.14, 'sine', 0.04, t, 150);
        this.noise(0.1, 0.025, 900, t, 'bandpass');
        break;
      case 'coin':
        if (!throttle(this, 'coin', 60)) return;
        this.tone(1180, 0.07, 'triangle', 0.045, t);
        this.tone(1680, 0.12, 'triangle', 0.04, t + 0.06);
        break;
      case 'coreHit':
        this.tone(70, 0.5, 'sine', 0.2, t, 36);
        this.noise(0.35, 0.1, 500, t, 'lowpass');
        break;
      case 'wave':
        [196, 247, 294].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.035, t + i * 0.03));
        this.noise(0.3, 0.03, 1600, t, 'bandpass');
        break;
      case 'boss':
        this.tone(55, 1.2, 'sawtooth', 0.12, t, 40);
        this.tone(82, 1.0, 'sine', 0.1, t, 55);
        this.noise(0.9, 0.08, 320, t, 'lowpass');
        break;
      case 'ult':
        this.tone(160, 0.5, 'sawtooth', 0.09, t, 640);
        this.noise(0.5, 0.12, 2600, t, 'bandpass');
        this.tone(880, 0.4, 'triangle', 0.06, t + 0.12, 1400);
        break;
      case 'ultReady':
        this.tone(880, 0.12, 'sine', 0.05, t);
        this.tone(1320, 0.2, 'sine', 0.045, t + 0.08);
        break;
      case 'victory':
        [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.06, t + i * 0.11));
        this.tone(130, 0.9, 'sine', 0.09, t);
        break;
      case 'defeat':
        [330, 294, 247, 196].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.06, t + i * 0.16));
        this.tone(65, 1.2, 'sine', 0.12, t, 40);
        break;
      case 'star':
        this.tone(1046, 0.22, 'sine', 0.06, t);
        this.tone(1568, 0.35, 'sine', 0.05, t + 0.1);
        break;
      case 'bossDie':
        this.noise(1.1, 0.2, 1800, t, 'lowpass');
        this.tone(110, 1.3, 'sawtooth', 0.12, t, 28);
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.05, t + 0.5 + i * 0.1));
        break;
    }
  };

  /* -------- ambient music -------- */
  const THEME_MUSIC = {
    desert: { root: 55, scale: [0, 3, 7, 10, 12, 15, 19], tempo: 0.62, wave: 'sawtooth' },
    ice: { root: 65.4, scale: [0, 2, 5, 7, 9, 12, 14], tempo: 0.7, wave: 'sine' },
    lava: { root: 49, scale: [0, 1, 5, 7, 8, 12, 13], tempo: 0.55, wave: 'sawtooth' },
    cyber: { root: 58.3, scale: [0, 2, 3, 7, 9, 10, 12], tempo: 0.5, wave: 'square' },
    void: { root: 46.2, scale: [0, 2, 5, 7, 9, 11, 12], tempo: 0.75, wave: 'sine' },
    menu: { root: 55, scale: [0, 3, 7, 10, 12, 15, 19], tempo: 0.8, wave: 'sine' },
  };
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  A.startMusic = function (theme) {
    if (!this.ready || !this.ctx) return;
    this.theme = theme;
    if (!this.musicOn) return;
    if (this.musicTimer) return;
    this.nextNote = this.ctx.currentTime + 0.15;
    this.step = 0;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 260);
    this.scheduleMusic();
  };

  A.stopMusic = function () {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  };

  A.scheduleMusic = function () {
    if (!this.ctx || !this.musicOn) return;
    const cfg = THEME_MUSIC[this.theme] || THEME_MUSIC.menu;
    const ahead = this.ctx.currentTime + 1.0;
    const scale = cfg.scale;
    while (this.nextNote < ahead) {
      const t = this.nextNote;
      const s = this.step % 16;
      const bar = Math.floor(this.step / 16) % 4;
      // pad every bar
      if (s === 0) {
        const chord = [0, bar === 1 ? 3 : 0, bar === 2 ? 5 : 7];
        chord.forEach((iv, i) => {
          const f = midi(48 + cfg.root % 12 + cfg.scale[iv % scale.length] + (iv >= 5 ? 12 : 0));
          this.musicTone(f / 2, 4.0, 0.018, t, cfg.wave);
        });
      }
      // bass
      if (s === 0 || s === 6 || s === 10) {
        this.musicTone(midi(36 + (cfg.root % 12) + (bar === 2 ? 5 : 0)), 0.9, 0.05, t, 'triangle');
      }
      // arpeggio
      if (s % 2 === 0) {
        const idx = (Math.floor(this.step / 2) + bar * 2) % scale.length;
        const oct = (s === 8 || s === 12) ? 24 : 12;
        this.musicTone(midi(48 + cfg.root % 12 + scale[idx] + oct), 1.1, 0.012, t, 'sine');
      }
      this.step++;
      this.nextNote += cfg.tempo;
    }
  };

  A.musicTone = function (freq, dur, vol, t, type) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    o.type = type || 'sine';
    o.frequency.value = freq;
    f.type = 'lowpass';
    f.frequency.value = 1600;
    f.Q.value = 0.6;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(this.musicGain);
    o.start(t); o.stop(t + dur + 0.03);
  };

  A.haptic = function (ms) {
    if (!this.soundOn) return;
    if (AB.Save && AB.Save.setting && !AB.Save.setting('shake')) return;
    if (AB.Platform) AB.Platform.vibrate(ms || 12);
    else { try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) { } }
  };

  AB.Audio = A;
})(window.AB);
