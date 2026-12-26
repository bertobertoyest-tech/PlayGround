// NÁUFRAGO / LOST ISLAND — estado de la partida, economía, clima, conocimiento y metas.
import { ITEMS, RECIPES, BUILDINGS, CROPS } from './data_items.js';
import {
  ISLANDS, WEATHER_DAYS, WEATHER_TYPES, SEASONS, NPCS, JOBS, CLUES,
  RADIO_SIGNALS, KNOWLEDGE, GOALS, BAND_NAMES,
} from './data_content.js';
import { clamp, dayOf, hourOf, smoothstep, SAVE_VERSION } from './utils.js';

export const MIN_PER_SEC = 1.25;          // minutos de juego por segundo real
export const BASE_WEIGHT = 24;             // kg que soporta la mochila
export const STORE_BASE = 12;              // espacios base del almacén del campamento
export const BOAT_COST = { plank: 6, rope: 4, cloth: 2, scrap: 3 };
export const REPAIR_COSTS = {
  station: { scrap: 2, copper_ingot: 1, glass: 1, battery: 1 },
  tower: { scrap: 3, copper_ingot: 1, glass: 1, battery: 1 },
  buoy: { scrap: 2, rope: 1, copper_ingot: 1, glass: 1 },
};
// Pecios y ruinas que guardan un fragmento de carta náutica.
export const FRAGMENT_POIS = new Set([
  'wreck_01', 'tidewreck_01', 'wreck_03', 'wreck_04', 'wreck_06', 'ruin_01', 'ruin_02',
]);
export const STATION_POIS = ['station_ceniza', 'station_espejo', 'station_faro'];

const REGROW = {
  palm: 900, tree: 1080, dry_tree: 1080, fiber_bush: 360, fruit_bush: 420, herb_patch: 480,
  wild_yuca: 600, wild_corn: 660, wild_pumpkin: 780, driftwood: 540, boulder: 900,
  ore_rock: 1440, clay_pit: 900, cave_mushroom: 480, cave_crystal: 900,
};
export const regrowMinutes = kind => REGROW[kind] || 600;

export const BUILD_LOCK = {
  horno: { needs: 'banco_trabajo', label: 'Requiere un banco de trabajo' },
  telar: { needs: 'refugio', label: 'Requiere un refugio' },
  deposito_agua: { needs: 'banco_trabajo', label: 'Requiere un banco de trabajo' },
  muelle: { needs: 'banco_trabajo', label: 'Requiere un banco de trabajo' },
  panel_solar: { needs: 'horno', label: 'Requiere un horno' },
  bateria: { needs: 'horno', label: 'Requiere un horno' },
  lampara: { needs: 'horno', label: 'Requiere un horno' },
};

export function createState(slot = 1) {
  return {
    v: SAVE_VERSION,
    slot,
    seedBase: 0,
    createdAt: Date.now(),
    time: 360, // Día 1 · 06:00
    player: { island: 'major_00', x: 0, y: 0, dir: 'down', inCave: false, caveIsland: null, torchOn: false },
    selected: null,
    hotbar: [],
    inv: { coconut: 1, fresh_water: 1 },
    toolDur: {},
    stats: { health: 82, hydration: 68, satiety: 62, energy: 80, mood: 66, comfort: 70, sick: 0, wet: 0 },
    buildings: [],
    poi: {},
    clues: {},
    radio: 0,
    fragments: {},
    caveChests: {},
    npcs: {},
    knowledge: {},
    goalsDone: {},
    visited: { major_00: true },
    discovered: { major_00: true },
    visitedCaves: {},
    boat: { repaired: false },
    power: { wh: 0 },
    store: {},
    depleted: {},
    stats2: {
      steps: 0, gathered: 0, crafted: 0, built: 0, fish: 0, cooked: 0, harvested: 0,
      repairs: 0, deaths: 0, sailed: 0, clues: 0, fragments: 0, days: 1, playSec: 0,
      planted: 0, harvested: 0, looted: 0,
    },
    quest: { intro: false },
    settings: { sound: true },
  };
}

function deepMerge(base, raw) {
  if (raw === null || raw === undefined) return base;
  if (Array.isArray(base)) return Array.isArray(raw) ? raw : base;
  if (typeof base === 'object') {
    if (typeof raw !== 'object' || Array.isArray(raw)) return base;
    const out = { ...base };
    for (const k of Object.keys(raw)) {
      out[k] = (k in base) ? deepMerge(base[k], raw[k]) : raw[k];
    }
    return out;
  }
  return typeof raw === typeof base ? raw : base;
}

export function normalizeState(raw, slot = 1) {
  const base = createState(slot);
  const s = deepMerge(base, raw || {});
  s.v = SAVE_VERSION; s.slot = slot;
  // Validaciones mínimas
  if (!ISLANDS[s.player.island]) s.player.island = 'major_00';
  for (const k of Object.keys(s.stats)) s.stats[k] = Number.isFinite(s.stats[k]) ? s.stats[k] : base.stats[k];
  if (!Array.isArray(s.hotbar)) s.hotbar = [];
  if (!Array.isArray(s.buildings)) s.buildings = [];
  if (!s.visitedCaves || typeof s.visitedCaves !== 'object') s.visitedCaves = {};
  s.stats2.planted = s.stats2.planted || 0;
  s.stats2.harvested = s.stats2.harvested || 0;
  s.stats2.looted = s.stats2.looted || 0;
  for (const k of Object.keys(s.inv)) if (!ITEMS[k] || !(s.inv[k] > 0)) delete s.inv[k];
  return s;
}

// ---------------------------------------------------------------------------
// Inventario, peso y almacén
// ---------------------------------------------------------------------------
export const invCount = (S, id) => S.inv[id] || 0;
export const storeCount = (S, id) => S.store[id] || 0;
export const totalCount = (S, id) => invCount(S, id) + storeCount(S, id);

export function invAdd(S, id, n = 1) {
  if (!ITEMS[id] || n <= 0) return 0;
  S.inv[id] = (S.inv[id] || 0) + n;
  return n;
}
export function invRemove(S, id, n = 1) {
  const have = S.inv[id] || 0;
  if (have < n) return false;
  if (have === n) delete S.inv[id]; else S.inv[id] = have - n;
  if (S.selected === id && !S.inv[id]) S.selected = null;
  const hi = S.hotbar.indexOf(id);
  if (hi >= 0 && !S.inv[id]) S.hotbar.splice(hi, 1);
  return true;
}
export function invWeight(S) {
  let w = 0;
  for (const [id, n] of Object.entries(S.inv)) w += (ITEMS[id]?.mass || 0) * n;
  return w;
}
export const invCapacity = () => BASE_WEIGHT;

export function hotbarEnsure(S, id) {
  if (!ITEMS[id]) return;
  if (S.hotbar.includes(id)) return;
  if (S.hotbar.length >= 8) return;
  S.hotbar.push(id);
}
export function hotbarRemove(S, id) {
  const i = S.hotbar.indexOf(id);
  if (i >= 0) S.hotbar.splice(i, 1);
  if (S.selected === id) S.selected = null;
}

export function storeCapacity(S) {
  return STORE_BASE + 8 * S.buildings.filter(b => b.type === 'baul').length;
}
export function addToStore(S, id, n = 1) {
  if (!ITEMS[id] || n <= 0) return 0;
  const cap = storeCapacity(S);
  const distinct = Object.keys(S.store).filter(k => S.store[k] > 0).length;
  if (!S.store[id] && distinct >= cap) return 0;
  S.store[id] = (S.store[id] || 0) + n;
  return n;
}
export function removeFromStore(S, id, n = 1) {
  const have = S.store[id] || 0;
  if (have < n) return false;
  if (have === n) delete S.store[id]; else S.store[id] = have - n;
  return true;
}

export function canAfford(S, cost) {
  for (const [id, n] of Object.entries(cost)) if (invCount(S, id) < n) return false;
  return true;
}
export function payCost(S, cost) {
  if (!canAfford(S, cost)) return false;
  for (const [id, n] of Object.entries(cost)) invRemove(S, id, n);
  return true;
}
export function costChipsData(S, cost) {
  return Object.entries(cost).map(([id, n]) => ({ id, need: n, have: invCount(S, id), ok: invCount(S, id) >= n }));
}

// ---------------------------------------------------------------------------
// Tiempo, clima y marea
// ---------------------------------------------------------------------------
export function nightAmount(hour) {
  if (hour >= 19.5 || hour < 5) return 1;
  if (hour >= 18) return smoothstep(18, 19.5, hour);
  if (hour < 6.5) return 1 - smoothstep(5, 6.5, hour);
  return 0;
}
export function getDayInfo(S) {
  const day = dayOf(S.time), hour = hourOf(S.time);
  return {
    day, hour,
    season: SEASONS[Math.floor((day - 1) / 7) % SEASONS.length],
    night: nightAmount(hour),
    dayCurve: 0.5 - 0.5 * Math.cos(((hour - 5) / 24) * Math.PI * 2),
  };
}
export function getWeather(S) {
  const day = dayOf(S.time), hour = hourOf(S.time);
  const pattern = WEATHER_DAYS[(day - 1) % WEATHER_DAYS.length];
  const period = pattern.periods.find(p => hour >= p.from && hour < p.to) || pattern.periods[pattern.periods.length - 1];
  const typeDef = WEATHER_TYPES[period.type];
  const dayCurve = 0.5 - 0.5 * Math.cos(((hour - 5) / 24) * Math.PI * 2);
  let temp = pattern.tempNight + (pattern.tempDay - pattern.tempNight) * dayCurve;
  if (period.type === 'lluvia') temp -= 2; else if (period.type === 'tormenta') temp -= 3;
  const label = period.type === 'despejado' && hour < 10.5 ? pattern.label : typeDef.label;
  return {
    pattern, period, typeDef, type: period.type, hour, temp: Math.round(temp), wind: pattern.wind,
    rain: typeDef.rain, windK: typeDef.wind, light: typeDef.light, icon: typeDef.icon, label,
    fullLabel: pattern.label,
  };
}
export function getTide(S) {
  const h = hourOf(S.time);
  const level = 0.5 + 0.5 * Math.sin(((h - 3) / 12) * Math.PI * 2);
  const band = level >= 0.72 ? 'pleamar' : level >= 0.5 ? 'alta' : level >= 0.25 ? 'baja' : 'bajamar';
  return { level, band, name: BAND_NAMES[band] };
}

// ---------------------------------------------------------------------------
// Energía del campamento y cultivos
// ---------------------------------------------------------------------------
export function getPower(S) {
  const solar = S.buildings.filter(b => b.type === 'panel_solar');
  const batts = S.buildings.filter(b => b.type === 'bateria');
  const lamps = S.buildings.filter(b => b.type === 'lampara');
  const w = getWeather(S), d = getDayInfo(S);
  const clearSky = clamp(w.light, 0.25, 1.1);
  const solarW = Math.round(80 * solar.length * (1 - d.night) * clamp(clearSky - 0.2, 0.1, 1));
  const lampW = 20 * lamps.length;
  const need = d.night > 0.12 ? lampW : 0;
  const cap = 1200 * batts.length;
  const wh = S.power.wh || 0;
  const powered = cap > 0 ? wh > 0.5 : false;
  return { solar: solar.length, batts: batts.length, lamps: lamps.length, cap, solarW, lampW, need, wh, powered, net: solarW - need };
}
export function tickPower(S, dh) {
  const p = getPower(S);
  if (p.cap > 0) S.power.wh = clamp((S.power.wh || 0) + (p.solarW - p.need) * dh, 0, p.cap);
  else S.power.wh = 0;
}
export function getCropInfo(S, b) {
  if (!b.crop || !CROPS[b.crop.type]) return null;
  const def = CROPS[b.crop.type];
  const wd = b.crop.wateredDays || 0;
  const today = dayOf(S.time);
  return {
    crop: b.crop.type, name: def.name, days: def.days, wateredDays: wd,
    stage: Math.min(2, Math.floor((wd / def.days) * 3)),
    mature: wd >= def.days,
    watered: b.crop.wateredDay === today,
  };
}

// ---------------------------------------------------------------------------
// Conocimiento (evidencias únicas por nodo)
// ---------------------------------------------------------------------------
export function eventsAdd(S, evt) {
  const unlocked = [];
  for (const def of Object.values(KNOWLEDGE)) {
    if (!def.events.includes(evt)) continue;
    const rec = S.knowledge[def.id] || (S.knowledge[def.id] = { evidence: [], unlocked: false });
    if (!rec.evidence.includes(evt)) rec.evidence.push(evt);
    if (!rec.unlocked && rec.evidence.length >= def.threshold) { rec.unlocked = true; unlocked.push(def); }
  }
  return unlocked;
}
export function knowledgeProgress(S, id) {
  const def = KNOWLEDGE[id];
  const rec = S.knowledge[id] || { evidence: [], unlocked: false };
  return { def, evidence: rec.evidence || [], count: (rec.evidence || []).length, threshold: def.threshold, unlocked: !!rec.unlocked };
}

// ---------------------------------------------------------------------------
// Metas finales
// ---------------------------------------------------------------------------
export function computeGoals(S) {
  const recruits = Object.values(S.npcs).filter(n => n.recruited).length;
  const residents = recruits + 1; // el protagonista también cuenta como habitante
  const shelters = S.buildings.filter(b => b.type === 'refugio').length;
  const deposits = S.buildings.filter(b => b.type === 'deposito_agua').length;
  const jobs = new Set(Object.values(S.npcs).filter(n => n.recruited && n.job).map(n => n.job)).size;
  const stations = STATION_POIS.filter(id => S.poi[id]?.repaired).length;
  const tower = !!S.poi.tower_01?.repaired;
  const buoy = !!S.poi.buoy_01?.repaired;
  const readings = stations + (tower ? 1 : 0) + (buoy ? 1 : 0);
  const out = {};
  const mk = (key, reqs) => {
    const def = GOALS[key];
    out[key] = { key, def, reqs, ready: reqs.every(r => r.ok), done: !!S.goalsDone[key], progress: reqs.filter(r => r.ok).length, total: reqs.length };
  };
  mk('escape', [
    { label: 'Velero reparado', ok: !!S.boat.repaired, cur: S.boat.repaired ? 'Listo' : 'Pendiente', need: 'Sí' },
    { label: 'Chatarra', ok: totalCount(S, 'scrap') >= 12, cur: `${totalCount(S, 'scrap')}/12`, need: '12' },
    { label: 'Cuerda', ok: totalCount(S, 'rope') >= 6, cur: `${totalCount(S, 'rope')}/6`, need: '6' },
    { label: 'Agua segura', ok: totalCount(S, 'fresh_water') >= 20, cur: `${totalCount(S, 'fresh_water')}/20`, need: '20' },
    { label: 'Supervivientes', ok: residents >= 5, cur: `${residents}/5`, need: '5' },
  ]);
  mk('observation', [
    { label: 'Estaciones reparadas', ok: stations >= 3, cur: `${stations}/3`, need: '3' },
    { label: 'Torre de radio', ok: tower, cur: tower ? 'Activa' : 'Pendiente', need: 'Sí' },
    { label: 'Lecturas de la red', ok: readings >= 5, cur: `${readings}/5`, need: '5' },
  ]);
  mk('community', [
    { label: 'Habitantes en la aldea', ok: residents >= 8, cur: `${residents}/8`, need: '8' },
    { label: 'Refugios construidos', ok: shelters >= 4, cur: `${shelters}/4`, need: '4' },
    { label: 'Depósito de agua', ok: deposits >= 1, cur: `${deposits}/1`, need: '1' },
    { label: 'Trabajos activos', ok: jobs >= 3, cur: `${jobs}/3`, need: '3' },
  ]);
  return out;
}

// ---------------------------------------------------------------------------
// Resúmenes para la interfaz
// ---------------------------------------------------------------------------
export function myResidents(S) {
  return Object.keys(S.npcs).filter(id => S.npcs[id].recruited).length + 1;
}
export function clueList() {
  return Object.values(CLUES);
}
export function radioList(S) {
  return RADIO_SIGNALS.map((sig, i) => ({ ...sig, index: i, unlocked: i < S.radio }));
}
export function npcState(S, id) {
  return S.npcs[id] || { recruited: false, job: NPCS[id]?.job || null, met: false, nextWorkAt: 0 };
}

// Eventos de conocimiento asociados a fabricar / cocinar objetos.
export const CRAFT_EVENT = {
  fresh_water: 'water_boiled', coal: 'coal_made', copper_ingot: 'copper_smelted',
  brick: 'brick_made', glass: 'glass_made',
};
export const BUILD_EVENT = type => `build_${type}`;
export function itemUsesLabel(id) {
  const u = ITEMS[id]?.use;
  if (!u) return null;
  return u.label || (ITEMS[id].cat === 'bebida' ? 'Beber' : 'Consumir');
}
export function canCraftRecipe(S, recipeId, stationNear) {
  const r = RECIPES[recipeId];
  if (!r) return { ok: false, reason: 'Receta desconocida' };
  if (r.station !== 'mano' && !stationNear.has(r.station)) return { ok: false, reason: 'Necesitas estar junto a una estación de ' + r.station };
  for (const [id, n] of Object.entries(r.inputs)) if (invCount(S, id) < n) return { ok: false, reason: 'Faltan materiales' };
  return { ok: true };
}
export const JOB_LIST = JOBS;
