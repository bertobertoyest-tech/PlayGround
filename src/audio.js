// Audio procedural ligero (Web Audio). Sin archivos externos: 100% offline.
let ctx = null, master = null, ambient = null, ambientGain = null, noiseSrc = null, enabled = true, started = false;
let nightOsc = null, nightGain = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.55 : 0;
    master.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}

function tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0, attack = 0.008 } = {}) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.03);
}

function noiseBurst(dur = 0.2, vol = 0.2, freq = 1200, q = 0.8, delay = 0) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

export const AudioSys = {
  init() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  },
  setEnabled(v) {
    enabled = !!v;
    if (master) master.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.05);
    if (enabled) this.init();
  },
  isEnabled() { return enabled; },
  startAmbient() {
    if (!ensure() || started) return;
    started = true;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    // Mar de fondo: ruido rosa filtrado en bucle
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    }
    noiseSrc = ctx.createBufferSource(); noiseSrc.buffer = buf; noiseSrc.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.4;
    ambientGain = ctx.createGain(); ambientGain.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.055;
    lfo.connect(lfoGain); lfoGain.connect(ambientGain.gain);
    noiseSrc.connect(lp); lp.connect(ambientGain); ambientGain.connect(master);
    noiseSrc.start(); lfo.start();
    ambient = { lfo };
    // Zumbido nocturno muy suave (se modula desde el juego)
    nightOsc = ctx.createOscillator(); nightOsc.type = 'triangle'; nightOsc.frequency.value = 118;
    nightGain = ctx.createGain(); nightGain.gain.value = 0;
    const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 420;
    nightOsc.connect(nf); nf.connect(nightGain); nightGain.connect(master); nightOsc.start();
  },
  setNight(v) { if (nightGain && ctx) nightGain.gain.setTargetAtTime(enabled ? Math.max(0, Math.min(1, v)) * 0.035 : 0, ctx.currentTime, 0.8); },
  setStorm(v) { if (ambientGain && ctx) ambientGain.gain.setTargetAtTime(0.13 + Math.max(0, Math.min(1, v)) * 0.12, ctx.currentTime, 1.2); },
  sfx(name) {
    if (!ensure() || !enabled) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    switch (name) {
      case 'click': tone(620, 0.06, { type: 'triangle', vol: 0.12, slide: 140 }); break;
      case 'open': tone(440, 0.09, { type: 'triangle', vol: 0.12 }); tone(660, 0.12, { type: 'triangle', vol: 0.1, delay: 0.05 }); break;
      case 'close': tone(520, 0.08, { type: 'triangle', vol: 0.1, slide: -160 }); break;
      case 'collect': tone(520, 0.09, { type: 'square', vol: 0.07, slide: 180 }); tone(780, 0.12, { type: 'triangle', vol: 0.14, delay: 0.06 }); break;
      case 'chop': noiseBurst(0.12, 0.28, 420, 1.2); tone(150, 0.1, { type: 'square', vol: 0.1, slide: -60 }); break;
      case 'mine': noiseBurst(0.1, 0.3, 1900, 2.2); tone(240, 0.08, { type: 'square', vol: 0.08, slide: -80 }); break;
      case 'craft': tone(440, 0.1, { type: 'triangle', vol: 0.14 }); tone(554, 0.1, { type: 'triangle', vol: 0.14, delay: 0.08 }); tone(659, 0.18, { type: 'triangle', vol: 0.16, delay: 0.16 }); break;
      case 'build': noiseBurst(0.16, 0.3, 300, 0.9); tone(196, 0.16, { type: 'triangle', vol: 0.16, slide: 60 }); tone(392, 0.2, { type: 'triangle', vol: 0.14, delay: 0.12 }); break;
      case 'error': tone(190, 0.14, { type: 'sawtooth', vol: 0.09, slide: -40 }); tone(150, 0.16, { type: 'sawtooth', vol: 0.08, slide: -30, delay: 0.1 }); break;
      case 'success': tone(523, 0.12, { type: 'triangle', vol: 0.14 }); tone(659, 0.12, { type: 'triangle', vol: 0.14, delay: 0.1 }); tone(784, 0.2, { type: 'triangle', vol: 0.16, delay: 0.2 }); tone(1046, 0.3, { type: 'triangle', vol: 0.12, delay: 0.3 }); break;
      case 'unlock': tone(392, 0.16, { type: 'sine', vol: 0.16 }); tone(587, 0.18, { type: 'sine', vol: 0.16, delay: 0.12 }); tone(784, 0.3, { type: 'sine', vol: 0.16, delay: 0.24 }); break;
      case 'eat': noiseBurst(0.08, 0.16, 700, 1.5); tone(300, 0.08, { type: 'triangle', vol: 0.1, slide: 80, delay: 0.06 }); break;
      case 'drink': tone(360, 0.1, { type: 'sine', vol: 0.12, slide: 220 }); tone(520, 0.12, { type: 'sine', vol: 0.1, slide: 180, delay: 0.1 }); break;
      case 'hit': noiseBurst(0.12, 0.32, 260, 0.9); tone(110, 0.14, { type: 'square', vol: 0.12, slide: -40 }); break;
      case 'hurt': tone(220, 0.2, { type: 'sawtooth', vol: 0.14, slide: -110 }); noiseBurst(0.16, 0.2, 500, 0.8); break;
      case 'splash': noiseBurst(0.3, 0.22, 900, 0.6); break;
      case 'sail': noiseBurst(0.6, 0.2, 500, 0.5); tone(330, 0.3, { type: 'sine', vol: 0.1, slide: 80 }); tone(440, 0.4, { type: 'sine', vol: 0.1, slide: 60, delay: 0.2 }); break;
      case 'sleep': tone(330, 0.4, { type: 'sine', vol: 0.1, slide: -100 }); tone(262, 0.5, { type: 'sine', vol: 0.1, slide: -80, delay: 0.3 }); break;
      case 'cast': noiseBurst(0.22, 0.16, 1500, 1.2); tone(700, 0.15, { type: 'sine', vol: 0.08, slide: -300 }); break;
      case 'bite': tone(880, 0.08, { type: 'square', vol: 0.1 }); tone(1100, 0.08, { type: 'square', vol: 0.1, delay: 0.09 }); break;
      case 'fish': tone(523, 0.1, { type: 'triangle', vol: 0.14 }); tone(784, 0.18, { type: 'triangle', vol: 0.16, delay: 0.1 }); noiseBurst(0.18, 0.16, 1200, 0.8, 0.05); break;
      case 'page': noiseBurst(0.09, 0.12, 2400, 0.8); break;
      case 'thunder': noiseBurst(0.9, 0.32, 140, 0.4); tone(52, 0.8, { type: 'sine', vol: 0.2, slide: -18 }); break;
      default: tone(520, 0.07, { type: 'triangle', vol: 0.1 });
    }
  },
};
