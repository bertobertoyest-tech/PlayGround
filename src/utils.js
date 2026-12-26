// Utilidades generales: matemáticas, ruido determinista, bus de eventos y guardado.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const pad2 = n => String(n).padStart(2, '0');
export const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
export const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;

export function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
export function valueNoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = fade(xf), v = fade(yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm(x, y, seed = 0, octaves = 4) {
  let amp = 0.5, freq = 1, sum = 0, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * freq, y * freq, seed + i * 1013) * amp;
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return sum / norm;
}
export function pick(arr, rng = Math.random) { return arr[Math.floor(rng() * arr.length)]; }
export function randInt(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
export function fmtTime(totalMinutes) {
  const m = ((totalMinutes % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(m / 60))}:${pad2(Math.floor(m % 60))}`;
}
export function dayOf(totalMinutes) { return Math.floor(totalMinutes / 1440) + 1; }
export function hourOf(totalMinutes) { return (((totalMinutes % 1440) + 1440) % 1440) / 60; }
export function fmtDate(ts) {
  try { return new Date(ts).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  catch { return ''; }
}
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

// Bus de eventos desacoplado entre la lógica del juego y la interfaz.
export const bus = {
  handlers: new Map(),
  on(evt, fn) { if (!this.handlers.has(evt)) this.handlers.set(evt, new Set()); this.handlers.get(evt).add(fn); return () => this.off(evt, fn); },
  off(evt, fn) { this.handlers.get(evt)?.delete(fn); },
  emit(evt, payload) { const set = this.handlers.get(evt); if (set) for (const fn of [...set]) { try { fn(payload); } catch (e) { console.error(`[bus:${evt}]`, e); } } },
};

// ---------------------------------------------------------------------------
// Guardado local en 3 ranuras con checksum. Escritura atómica lógica:
// se valida, se escribe en clave temporal, se verifica y se promociona.
// ---------------------------------------------------------------------------
const SAVE_PREFIX = 'naufrago_save_v3_';
const ACTIVE_KEY = 'naufrago_active_slot';
const SETTINGS_KEY = 'naufrago_settings_v1';
export const SAVE_VERSION = 3;

function storageAvailable() {
  try { const k = '__n_test__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch { return false; }
}
const memoryStore = new Map();
const store = {
  get(k) { try { return storageAvailable() ? localStorage.getItem(k) : (memoryStore.get(k) ?? null); } catch { return memoryStore.get(k) ?? null; } },
  set(k, v) { try { if (storageAvailable()) localStorage.setItem(k, v); else memoryStore.set(k, v); } catch { memoryStore.set(k, v); } },
  remove(k) { try { if (storageAvailable()) localStorage.removeItem(k); else memoryStore.delete(k); } catch { memoryStore.delete(k); } },
};

export const SaveService = {
  slots: [1, 2, 3],
  key(slot) { return SAVE_PREFIX + slot; },
  getActiveSlot() { const n = Number(store.get(ACTIVE_KEY)); return [1, 2, 3].includes(n) ? n : 1; },
  setActiveSlot(slot) { store.set(ACTIVE_KEY, String(slot)); },
  write(slot, data) {
    const payload = { v: SAVE_VERSION, ts: Date.now(), sum: hashStr(JSON.stringify(data)), data };
    const raw = JSON.stringify(payload);
    const tmpKey = this.key(slot) + '_tmp';
    store.set(tmpKey, raw);
    const check = store.get(tmpKey);
    if (check !== raw) throw new Error('No se pudo verificar la escritura temporal');
    store.set(this.key(slot), raw);
    store.remove(tmpKey);
    this.setActiveSlot(slot);
    return payload;
  },
  read(slot) {
    const raw = store.get(this.key(slot));
    if (!raw) return null;
    try {
      const p = JSON.parse(raw);
      if (!p || p.v !== SAVE_VERSION || !p.data) return { corrupt: true, slot };
      if (hashStr(JSON.stringify(p.data)) !== p.sum) return { corrupt: true, slot };
      return { ...p, slot };
    } catch { return { corrupt: true, slot }; }
  },
  remove(slot) { store.remove(this.key(slot)); store.remove(this.key(slot) + '_tmp'); },
  list() {
    return this.slots.map(slot => {
      const r = this.read(slot);
      if (!r) return { slot, empty: true };
      if (r.corrupt) return { slot, corrupt: true };
      return { slot, empty: false, ts: r.ts, data: r.data };
    });
  },
  latest() {
    const all = this.list().filter(s => !s.empty && !s.corrupt).sort((a, b) => b.ts - a.ts);
    return all[0] || null;
  },
  firstFreeOrOldest() {
    const list = this.list();
    const free = list.find(s => s.empty || s.corrupt);
    if (free) return free.slot;
    return [...list].sort((a, b) => (a.ts || 0) - (b.ts || 0))[0].slot;
  },
  loadSettings() {
    try { return JSON.parse(store.get(SETTINGS_KEY) || '{}'); } catch { return {}; }
  },
  saveSettings(obj) { store.set(SETTINGS_KEY, JSON.stringify(obj)); },
};
