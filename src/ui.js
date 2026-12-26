// NÁUFRAGO / LOST ISLAND — interfaz: HUD, modales, carta náutica, diario, aldea y pantallas.
import { ITEMS, RECIPES, BUILDINGS, STATIONS, CROPS } from './data_items.js';
import {
  ISLANDS, ISLAND_LIST, NPCS, NPC_LIST, JOBS, CLUES, RADIO_SIGNALS, KNOWLEDGE, GOALS, POI_NAMES, SEASONS,
} from './data_content.js';
import {
  SaveService, escapeHtml as esc, fmtTime, fmtDate, clamp, pad2, dayOf, hourOf, hashStr,
} from './utils.js';
import { drawItemIcon, drawPortrait, HERO_LOOK } from './icons.js';
import { drawBuilding, pxEllipse, drawTitleScene } from './sprites.js';
import * as St from './state.js';

const $ = id => document.getElementById(id);

const CAT_NAMES = { material: 'Material', comida: 'Comida', bebida: 'Bebida', medico: 'Médico', herramienta: 'Herramienta', semilla: 'Semilla', tesoro: 'Tesoro' };
export const CLUE_HINTS = {
  c1: 'Busca un diario de campo cerca del campamento de Isla Coral.',
  c2: 'Lee el diario que descansa junto a la torre de radio de Isla Coral.',
  c3: 'Explora la estación meteorológica de Isla Ceniza.',
  c4: 'Acércate a las ruinas antiguas de Isla Liana.',
  c5: 'La estación de Isla Espejo guarda una página.',
  c6: 'Las ruinas de Isla Hueso esconden un diario.',
  c7: 'La estación de Isla Faro aún conserva el cuaderno del farero.',
  c8: 'Baja a la cueva de Isla Coral y abre el cofre del fondo.',
};
const FRAGMENT_INFO = [
  ['wreck_01', 'Pecio del desembarco', 'Isla Coral'],
  ['tidewreck_01', 'Pecio intermareal', 'Isla Coral'],
  ['ruin_01', 'Ruinas de Coral', 'Isla Coral'],
  ['wreck_03', 'Pecio de Ceniza', 'Isla Ceniza'],
  ['ruin_02', 'Ruinas de Liana', 'Isla Liana'],
  ['wreck_04', 'Pecio de Espejo', 'Isla Espejo'],
  ['wreck_06', 'Pecio de Faro', 'Isla Faro'],
];
const POI_ISLAND = { diary_01: 'major_00', diary_02: 'major_00', diary_03: 'major_01', diary_04: 'major_02', diary_05: 'major_03', diary_06: 'major_04', diary_07: 'major_05' };
const JOB_ICON = { recolector: 'axe', aguador: 'bucket', pescador: 'fish', cocinero: 'pan', explorador: 'compass', artesano: 'saw' };
const ICON_ALIAS = { plank: 'box', battery: 'bolt', bulb: 'knowledge' };
const LEGACY_ICONS = {
  '⚠️': 'warning', '⚠': 'warning', '📂': 'box', '🧭': 'compass', '💾': 'save', '🚫': 'warning',
  '🧠': 'knowledge', '🎯': 'target', '🛠️': 'craft', '🛠': 'craft', '🌅': 'sunrise', '📦': 'box',
  '⛈️': 'storm', '⛈': 'storm', '🌧️': 'rain', '🌧': 'rain', '🌤️': 'heat', '🌤': 'heat',
  '💧': 'water', '🍖': 'food', '⚡': 'bolt', '❄️': 'temp', '❄': 'temp', '❤️': 'heart', '❤': 'heart',
  '🤒': 'warning', '🌊': 'water', '🔥': 'fire', '⛏️': 'hammer', '⛏': 'hammer', '📓': 'book',
  '🗺️': 'map', '🗺': 'map', '📡': 'radio', '🌱': 'grow', '🌾': 'grow', '☀️': 'sun', '☀': 'sun',
  '⛵': 'boat', '✅': 'check', '🤝': 'hand', '🔒': 'lock', '🔨': 'hammer', '🎣': 'fish', '✋': 'hand',
  '💡': 'info', '🖱️': 'tap', '🖱': 'tap', '🏘️': 'village', '🏘': 'village', '💀': 'skull', '🌙': 'moon', '✦': 'info',
};
function iconName(name) { return LEGACY_ICONS[name] || ICON_ALIAS[name] || name || 'info'; }
function icon(name, cls = '') { return `<svg class="ui-ico${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${iconName(name)}"/></svg>`; }

function iconCanvasHTML(id) { return `<canvas width="32" height="32" data-icon="${esc(id)}"></canvas>`; }
function portraitCanvasHTML(key) { return `<canvas width="32" height="32" data-portrait="${esc(key)}"></canvas>`; }
function costChips(S, cost) {
  return Object.entries(cost).map(([id, n]) => {
    const have = St.invCount(S, id), ok = have >= n, def = ITEMS[id];
    return `<span class="cost-chip ${ok ? '' : 'missing'}" title="${esc(def?.name || id)}: tienes ${have}">${iconCanvasHTML(id)}${esc(def?.name || id)} ${have}/${n}</span>`;
  }).join('');
}
function neutralChips(cost) {
  return Object.entries(cost).map(([id, n]) => `<span class="cost-chip neutral">${iconCanvasHTML(id)}${esc(ITEMS[id]?.name || id)} ×${n}</span>`).join('');
}
function statPill(value, label) { return `<span class="stat-pill"><b>${esc(value)}</b>${esc(label)}</span>`; }

export class UI {
  constructor(game) {
    this.game = game;
    this.titleCtx = $('title-canvas')?.getContext('2d');
    this.modalRoot = $('modal-root');
    this.modalCard = $('modal-card');
    this.toastsEl = $('toasts');
    this._hudSig = '';
    this._hotSig = '';
    this._prompt = null;
    this._action = null;
    this.chartHits = [];
    this.fadeCb = null;
    this.storyCb = null;
  }

  // -------------------------------------------------------------------------
  // Hidratación de canvas (iconos, retratos, previsualizaciones)
  // -------------------------------------------------------------------------
  hydrate(root) {
    if (!root) return;
    root.querySelectorAll('canvas[data-icon]').forEach(cv => {
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, cv.width, cv.height);
      c.save(); c.scale(cv.width / 16, cv.height / 16); drawItemIcon(c, cv.dataset.icon); c.restore();
    });
    root.querySelectorAll('canvas[data-portrait]').forEach(cv => {
      const key = cv.dataset.portrait;
      const look = key === 'hero' ? HERO_LOOK : (NPCS[key]?.look || NPCS.tomas.look);
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      drawPortrait(c, look, 32);
    });
    root.querySelectorAll('canvas[data-build-preview]').forEach(cv => {
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      const type = cv.dataset.buildPreview;
      c.clearRect(0, 0, cv.width, cv.height);
      c.save(); c.scale(cv.width / 96, cv.height / 96);
      pxEllipse(c, 48, 84, 34, 9, 'rgba(6,20,32,.45)');
      c.translate(48, 86); c.scale(1.18, 1.18);
      drawBuilding(c, type, 0, 0, { time: 0.6, cropInfo: type === 'parcela' ? { crop: 'yuca', stage: 2, mature: true, watered: true } : null, powered: true });
      c.restore();
    });
  }

  // -------------------------------------------------------------------------
  // Pantalla de título
  // -------------------------------------------------------------------------
  fitTitle() {
    const cv = $('title-canvas'); if (!cv) return;
    const W = window.innerWidth, H = window.innerHeight;
    const s = Math.max(W / 720, H / 400);
    cv.style.width = `${Math.round(720 * s)}px`;
    cv.style.height = `${Math.round(400 * s)}px`;
    cv.style.left = `${Math.round(W - 720 * s)}px`;
    cv.style.top = `${Math.round((H - 400 * s) / 2)}px`;
  }
  drawTitle(t) {
    const ctx = this.titleCtx; if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawTitleScene(ctx, 720, 400, t);
  }

  // -------------------------------------------------------------------------
  // Toasts, banner de llegada, fundido
  // -------------------------------------------------------------------------
  toast(text, kind = 'info', ico = 'info', ms = 3400) {
    if (!this.toastsEl) return;
    while (this.toastsEl.children.length >= 4) this.toastsEl.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `<span class="t-ico">${icon(ico)}</span><span>${text}</span>`;
    this.toastsEl.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
  }
  showArrival(kicker, title, sub) {
    const el = $('arrival-banner'); if (!el) return;
    $('arrival-kicker').textContent = kicker;
    $('arrival-title').textContent = title;
    $('arrival-sub').textContent = sub;
    el.classList.add('hidden');
    // reinicia la animación
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    el.classList.remove('hidden');
    clearTimeout(this._arrivalTimer);
    this._arrivalTimer = setTimeout(() => el.classList.add('hidden'), 5500);
  }
  fade(on = true) { $('fade')?.classList.toggle('active', on); }

  // -------------------------------------------------------------------------
  // HUD
  // -------------------------------------------------------------------------
  getStatusChips() {
    const g = this.game, S = g.S, R = g.runtime; if (!S) return [];
    const s = S.stats, out = [];
    const w = St.getWeather(S);
    if (s.sick > 0.35) out.push({ text: `Enfermo ${Math.round(s.sick * 100)}%`, cls: 'bad' });
    if (s.health < 30) out.push({ text: 'Herido', cls: 'bad' });
    if (s.hydration < 20) out.push({ text: 'Deshidratado', cls: 'bad' });
    if (s.satiety < 20) out.push({ text: 'Hambriento', cls: 'bad' });
    if (s.comfort < 30) out.push({ text: 'Con frío', cls: 'bad' });
    if (s.energy < 18) out.push({ text: 'Agotado', cls: 'warn' });
    if (s.mood < 25) out.push({ text: 'Desanimado', cls: 'warn' });
    if (s.wet > 0.55) out.push({ text: 'Mojado', cls: 'info' });
    if (S.player.torchOn && (S.inv.torch || 0) > 0) out.push({ text: 'Antorcha', cls: 'warn' });
    if (g.world?.isCave) out.push({ text: 'En la cueva', cls: 'info' });
    if (R.nearFire) out.push({ text: 'Junto al fuego', cls: 'good' });
    if (w.rain > 0 && !g.world?.isCave) out.push({ text: w.type === 'tormenta' ? 'Tormenta' : 'Lloviendo', cls: 'info' });
    return out;
  }

  getObjectives() {
    const g = this.game, S = g.S; if (!S) return [];
    const bset = new Set(S.buildings.map(b => b.type));
    const recruits = Object.values(S.npcs).filter(n => n.recruited).length;
    const stations = St.STATION_POIS.filter(id => S.poi[id]?.repaired).length;
    const wood = St.invCount(S, 'wood_log'), fiber = St.invCount(S, 'fiber');
    const doneGoals = Object.values(S.goalsDone).filter(Boolean).length;
    const steps = [
      { text: 'Recoge madera y fibra en la playa', ok: wood >= 2 && fiber >= 2, extra: `${Math.min(wood, 2)}/2 troncos · ${Math.min(fiber, 2)}/2 fibra` },
      { text: 'Construye una fogata', ok: bset.has('fogata'), extra: '3 piedra · 2 troncos' },
      { text: 'Levanta un refugio y duerme', ok: bset.has('refugio') && (S.stats2.days || 1) > 1, extra: bset.has('refugio') ? 'Busca tu cama' : '6 troncos · 4 fibra · 2 cuerda' },
      { text: 'Ayuda a un superviviente', ok: recruits >= 1, extra: `${recruits}/1 reclutado` },
      { text: 'Monta un banco de trabajo', ok: bset.has('banco_trabajo'), extra: '3 tablas · 2 piedra · 2 cuerda' },
      { text: 'Explora la cueva de Isla Coral', ok: !!S.visitedCaves?.major_00, extra: 'Cofre del fondo' },
      { text: 'Repara la red de observación', ok: (S.goalsDone.observation) || (stations >= 3 && S.poi.tower_01?.repaired), extra: `${stations}/3 estaciones` },
      { text: 'Elige tu final en el Diario', ok: doneGoals >= 1, extra: `${doneGoals}/3 finales` },
    ];
    if (!steps[0].ok) return steps.slice(0, 3);
    const idx = steps.findIndex(s => !s.ok);
    if (idx < 0) return steps.slice(-3).map(s => ({ ...s }));
    const out = [];
    out.push({ ...steps[idx], current: true });
    for (let i = idx + 1; i < steps.length && out.length < 3; i++) out.push({ ...steps[i] });
    return out;
  }

  updateHUD(force = false) {
    const g = this.game, S = g.S; if (!S) return;
    const d = St.getDayInfo(S), w = St.getWeather(S), tide = St.getTide(S);
    const chips = this.getStatusChips();
    const objs = this.getObjectives();
    const objHtml = objs.map(o => `<div class="obj-row ${o.ok ? '' : (o.current || objs.indexOf(o) === 0 ? 'current' : '')}"><span class="obj-check">${o.ok ? '✓' : ''}</span><span>${esc(o.text)}</span>${o.extra ? `<span class="obj-extra">${esc(o.extra)}</span>` : ''}</div>`).join('');
    const s = S.stats;
    const vitalsHtml = [
      ['health', 'Salud', 'i-heart', s.health, v => Math.round(v)],
      ['hydration', 'Hidratación', 'i-water', s.hydration, v => Math.round(v)],
      ['satiety', 'Saciedad', 'i-food', s.satiety, v => Math.round(v)],
      ['energy', 'Energía', 'i-bolt', s.energy, v => Math.round(v)],
      ['temp', 'Temperatura', 'i-temp', s.comfort, v => `${(35 + v * 0.03).toFixed(1)}°`],
      ['mood', 'Ánimo', 'i-smile', s.mood, v => Math.round(v)],
    ].map(([k, label, ico, val, fmt]) => `<div class="vital ${k} ${val < 20 || (k === 'temp' && val < 26) ? 'critical' : ''}"><svg><use href="#${ico}"/></svg><div class="vital-mid"><label>${label}</label><div class="vital-bar"><div class="vital-fill" style="width:${Math.round(clamp(val, 0, 100))}%"></div></div></div><b>${fmt(val)}</b></div>`).join('');
    const sig = [fmtTime(S.time), d.day, d.season, w.label, w.temp, tide.name, chips.map(c => c.text + c.cls).join(','), objHtml, vitalsHtml, S.player.island, S.player.inCave, St.myResidents(S), w.icon, d.night].join('|');
    if (force || sig !== this._hudSig) {
      this._hudSig = sig;
      $('hud-time').textContent = fmtTime(S.time);
      $('hud-day').textContent = `Día ${d.day} · ${d.season}`;
      $('hud-weather').textContent = w.label;
      $('hud-temp').textContent = `${w.temp} °C · ${tide.name}`;
      const isNight = d.night > 0.55;
      $('clock-icon').innerHTML = icon(isNight ? 'moon' : (w.icon || 'sun'));
      $('clock-icon').classList.toggle('night', isNight);
      $('vitals').innerHTML = vitalsHtml;
      $('status-chips').innerHTML = chips.slice(0, 5).map(c => `<span class="status-chip ${c.cls}">${esc(c.text)}</span>`).join('');
      $('objective-list').innerHTML = objHtml;
      $('hud-residents').textContent = St.myResidents(S);
      const tb = $('torch-btn');
      const hasTorch = (S.inv.torch || 0) > 0;
      tb.classList.toggle('hidden', !hasTorch);
      tb.classList.toggle('lit', hasTorch && S.player.torchOn);
      tb.querySelector('span').textContent = S.player.torchOn ? 'Antorcha encendida' : 'Antorcha';
    }
    this.renderHotbar();
  }

  renderHotbar(force = false) {
    const g = this.game, S = g.S; if (!S) return;
    const hb = $('hotbar'); if (!hb) return;
    const sig = S.hotbar.map(id => `${id}:${S.inv[id] || 0}`).join(',') + '|' + (S.selected || '');
    if (!force && sig === this._hotSig) return;
    this._hotSig = sig;
    let html = '';
    for (let i = 0; i < 8; i++) {
      const id = S.hotbar[i];
      if (id && (S.inv[id] || 0) > 0) {
        html += `<button class="slot ${S.selected === id ? 'selected' : ''}" data-slot="${i}" title="${esc(ITEMS[id]?.name || id)}"><span class="slot-key">${i + 1}</span>${iconCanvasHTML(id)}<span class="slot-count">${S.inv[id]}</span></button>`;
      } else {
        html += `<div class="slot empty"><span class="slot-key">${i + 1}</span></div>`;
      }
    }
    hb.innerHTML = html;
    this.hydrate(hb);
  }

  setPrompt(text) {
    if (text === this._prompt) return; this._prompt = text;
    const el = $('prompt-text'); if (el) el.textContent = text;
  }
  setAction(label, icon = 'i-hand', enabled = true) {
    const sig = label + '|' + icon + '|' + enabled;
    if (sig === this._action) return; this._action = sig;
    const btn = $('action-btn'); if (!btn) return;
    $('action-label').textContent = label;
    $('action-icon').innerHTML = `<use href="#${icon}"/>`;
    btn.classList.toggle('disabled', !enabled);
  }
  setPlacementUI(info) {
    const bar = $('placement-bar'); if (!bar) return;
    const nameEl = $('placement-name'), hintEl = $('placement-hint');
    if (!info) { bar.classList.add('hidden'); $('hud').classList.remove('placing'); return; }
    bar.classList.remove('hidden'); $('hud').classList.add('placing');
    bar.classList.toggle('invalid', !info.valid);
    nameEl.textContent = BUILDINGS[info.type]?.name || 'Construir';
    hintEl.textContent = info.valid ? 'Toca el terreno para mover la vista previa' : (info.reason || 'No se puede construir aquí');
  }

  // -------------------------------------------------------------------------
  // Sistema de modales
  // -------------------------------------------------------------------------
  openModal(kind, opts = {}) {
    this.game.runtime.modal = { kind, ...opts };
    this.modalRoot.classList.remove('hidden');
    this.renderModal();
  }
  closeModal() {
    this.modalRoot.classList.add('hidden');
    this.modalCard.innerHTML = '';
    this.game.runtime.modal = null;
  }
  refreshModal(keepScroll = true) {
    if (!this.game.runtime.modal) return;
    const body = this.modalCard.querySelector('.modal-body');
    const top = body ? body.scrollTop : 0;
    this.renderModal();
    if (keepScroll) { const b2 = this.modalCard.querySelector('.modal-body'); if (b2) b2.scrollTop = top; }
  }
  header(title, sub, icon = 'i-bag') {
    return `<div class="modal-header"><div class="modal-title"><span class="m-ico"><svg><use href="#${icon}"/></svg></span><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div></div><button class="modal-close" data-act="close-modal" aria-label="Cerrar"><svg><use href="#i-close"/></svg></button></div>`;
  }
  renderModal() {
    const m = this.game.runtime.modal; if (!m) return;
    let html = '', cls = 'modal-card';
    switch (m.kind) {
      case 'inventory': html = this.mInventory(m); cls += ' wide'; break;
      case 'craft': html = this.mCraft(m); cls += ' wide'; break;
      case 'build': html = this.mBuild(m); cls += ' wide'; break;
      case 'map': html = this.mMap(m); cls += ' wide'; break;
      case 'journal': html = this.mJournal(m); cls += ' wide'; break;
      case 'npc': html = this.mNpc(m); break;
      case 'pause': html = this.mPause(m); cls += ' narrow'; break;
      case 'slots': html = this.mSlots(m); break;
      case 'help': html = this.mHelp(m); break;
      case 'confirm': html = this.mConfirm(m); cls += ' narrow'; break;
      default: html = this.header('Náufrago', '') + '<div class="modal-body"></div>';
    }
    this.modalCard.className = cls;
    this.modalCard.innerHTML = html;
    this.hydrate(this.modalCard);
    if (m.kind === 'map') this.drawChart();
    const body = this.modalCard.querySelector('.modal-body');
    if (body) body.scrollTop = m._scroll || 0;
  }

  // ------------------------------ Inventario -------------------------------
  mInventory(m) {
    const S = this.game.S, d = St.getDayInfo(S);
    const ids = Object.keys(S.inv).filter(id => S.inv[id] > 0 && ITEMS[id]);
    if (!m.sel || !ids.includes(m.sel)) m.sel = ids[0] || null;
    const sel = m.sel;
    const weight = St.invWeight(S), cap = St.invCapacity();
    const pct = clamp((weight / cap) * 100, 0, 100);
    const slots = Math.max(30, Math.ceil(ids.length / 6) * 6);
    let grid = '';
    for (let i = 0; i < slots; i++) {
      const id = ids[i];
      if (id) grid += `<button class="inv-slot ${id === sel ? 'selected' : ''} ${S.hotbar.includes(id) ? 'quick' : ''}" data-act="inv-select" data-id="${id}" title="${esc(ITEMS[id].name)}">${iconCanvasHTML(id)}<span class="slot-count">${S.inv[id]}</span></button>`;
      else grid += '<div class="inv-slot empty"></div>';
    }
    let detail;
    if (sel) {
      const def = ITEMS[sel], n = S.inv[sel] || 0;
      const isTool = !!def.tool || !!def.dur;
      const maxDur = def.dur || (isTool ? 40 : 0);
      const dur = S.toolDur[sel] ?? maxDur;
      const useLabel = St.itemUsesLabel(sel);
      const inHb = S.hotbar.includes(sel);
      const canStore = St.addToStore && (S.store[sel] || Object.keys(S.store).length < St.storeCapacity(S));
      detail = `<div class="panel-inset item-detail">
        <div class="item-detail-head"><div class="item-detail-icon">${iconCanvasHTML(sel)}</div><div><h4>${esc(def.name)}</h4><span class="item-cat">${esc(CAT_NAMES[def.cat] || def.cat || 'Objeto')}</span></div></div>
        <p>${esc(def.desc || '')}</p>
        <div class="item-facts"><span class="fact-chip">Peso <b>${def.mass} kg</b></span><span class="fact-chip">Tienes <b>${n}</b></span>${maxDur ? `<span class="fact-chip">Duración <b>${Math.round(dur)}/${maxDur}</b></span>` : ''}${def.cat === 'herramienta' ? '<span class="fact-chip">Se usa desde <b>Acción</b></span>' : ''}</div>
        ${maxDur ? `<div class="dur-bar"><div class="dur-fill" style="width:${Math.round(clamp(dur / maxDur * 100, 0, 100))}%"></div></div>` : ''}
        <div class="detail-actions">
          ${useLabel ? `<button class="btn primary small" data-act="inv-use" data-id="${sel}">${esc(useLabel)}</button>` : ''}
          ${isTool ? `<button class="btn ghost small" data-act="inv-tool" data-id="${sel}">${S.selected === sel ? `${icon('check')} En la mano` : 'Seleccionar herramienta'}</button>` : ''}
          <button class="btn ghost small" data-act="inv-hotbar" data-id="${sel}">${inHb ? 'Quitar de acceso rápido' : `${icon('star')} Añadir a acceso rápido`}</button>
          <button class="btn ghost small" data-act="store-put" data-id="${sel}" ${canStore ? '' : 'disabled'}>Guardar 1 en almacén</button>
          <button class="btn ghost small" data-act="inv-drop" data-id="${sel}">Tirar 1</button>
        </div>
      </div>`;
    } else {
      detail = `<div class="panel-inset item-detail"><div class="empty-detail"><div class="empty-art">${icon('bag')}</div><b>Tu mochila está vacía</b><span>Recolecta recursos con el botón de acción.</span></div></div>`;
    }
    const storeIds = Object.keys(S.store).filter(id => S.store[id] > 0 && ITEMS[id]);
    const capS = St.storeCapacity(S);
    let storeHtml = `<div class="store-block"><h3 class="section-title">Almacén del campamento <small>${storeIds.length}/${capS} espacios · ${storeIds.reduce((a, id) => a + S.store[id] * (ITEMS[id].mass || 0), 0).toFixed(1)} kg</small></h3>`;
    if (storeIds.length) {
      storeHtml += '<div class="store-list">' + storeIds.map(id => `<div class="store-row">${iconCanvasHTML(id)}<b>${esc(ITEMS[id].name)}</b><span>×${S.store[id]}</span><button data-act="store-take" data-id="${id}">Sacar 1</button><button data-act="store-take-all" data-id="${id}">Todo</button></div>`).join('') + '</div>';
    } else {
      storeHtml += '<p class="empty-note" style="margin:0">Vacío. Los aldeanos depositan aquí lo que producen cada 4 h. Construye baúles para ampliar su capacidad.</p>';
    }
    storeHtml += '</div>';
    const chips = this.getStatusChips().slice(0, 4).map(c => `<span class="status-chip ${c.cls}">${esc(c.text)}</span>`).join('');
    const islandName = ISLANDS[S.player.island]?.name || '';
    return this.header('Mochila', `Peso ${weight.toFixed(1)} / ${cap} kg · ${ids.length} objetos distintos`, 'i-bag') + `
    <div class="modal-body"><div class="inv-layout">
      <div class="panel-inset hero-card">
        <div class="hero-avatar">${portraitCanvasHTML('hero')}</div>
        <h3>Superviviente</h3>
        <span>${esc(islandName)} · Día ${d.day} · ${fmtTime(S.time)}</span>
        <div class="weight-box ${pct > 88 ? 'heavy' : ''}"><div class="wb-top"><span>CARGA</span><span>${weight.toFixed(1)} / ${cap} kg</span></div><div class="weight-bar"><div class="weight-fill" style="width:${pct}%"></div></div></div>
        <div class="mini-stat-row">
          <div class="mini-stat"><span>Recolectado</span><b>${S.stats2.gathered || 0}</b></div>
          <div class="mini-stat"><span>Fabricado</span><b>${S.stats2.crafted || 0}</b></div>
          <div class="mini-stat"><span>Construido</span><b>${S.stats2.built || 0}</b></div>
          <div class="mini-stat"><span>Peces</span><b>${S.stats2.fish || 0}</b></div>
        </div>
        <div class="hero-status-list">${chips}</div>
      </div>
      <div>
        <div class="inv-main-head"><h3 class="section-title" style="margin:0">Objetos <small>toca uno para ver sus opciones</small></h3><span class="inv-count">${ids.length}/${slots} espacios</span></div>
        <div class="inv-grid">${grid}</div>
        ${storeHtml}
      </div>
      ${detail}
    </div></div>`;
  }

  // ------------------------------ Fabricación ------------------------------
  mCraft(m) {
    const S = this.game.S, near = this.game.getStationsNear();
    const tabList = [{ id: 'todas', label: 'Todas', icon: 'grid' }, ...Object.entries(STATIONS).map(([id, s]) => ({ id, label: s.name, icon: s.icon }))];
    if (!m.tab) m.tab = 'todas';
    const visible = Object.entries(RECIPES).filter(([, r]) => m.tab === 'todas' || r.station === m.tab)
      .sort((a, b) => {
        const oa = St.canCraftRecipe(S, a[0], near).ok ? 0 : 1, ob = St.canCraftRecipe(S, b[0], near).ok ? 0 : 1;
        return oa - ob;
      });
    if (!m.recipe || !visible.some(([id]) => id === m.recipe)) {
      m.recipe = (visible.find(([id]) => St.canCraftRecipe(S, id, near).ok) || visible[0] || [null])[0];
    }
    const tabs = `<div class="tabs craft-tabs">${tabList.map(t => {
      const dot = t.id === 'todas' || t.id === 'mano' ? '' : `<span class="tab-dot ${near.has(t.id) ? 'ok' : 'off'}"></span>`;
      return `<button class="tab ${m.tab === t.id ? 'active' : ''}" data-act="craft-tab" data-tab="${t.id}">${dot}${icon(t.icon)}<span>${esc(t.label)}</span></button>`;
    }).join('')}</div>`;
    const list = visible.map(([id, r]) => {
      const c = St.canCraftRecipe(S, id, near);
      const outId = Object.keys(r.out)[0];
      return `<button class="recipe-row ${m.recipe === id ? 'selected' : ''} ${c.ok ? '' : 'unavailable'}" data-act="recipe-select" data-id="${id}">
        <span class="recipe-ico">${iconCanvasHTML(outId)}</span>
        <span class="recipe-info"><b>${esc(r.name)}</b><span class="recipe-sub">${Object.entries(r.inputs).map(([k, n]) => `<span class="cost-chip ${St.invCount(S, k) >= n ? '' : 'missing'}">${iconCanvasHTML(k)}${St.invCount(S, k)}/${n}</span>`).join('')}</span></span>
        <span class="recipe-state ${c.ok ? 'ok' : 'no'}">${c.ok ? '✓' : '·'}</span>
      </button>`;
    }).join('');
    let detail;
    if (m.recipe) {
      const r = RECIPES[m.recipe], c = St.canCraftRecipe(S, m.recipe, near);
      const outId = Object.keys(r.out)[0], outDef = ITEMS[outId], station = STATIONS[r.station];
      const stationOk = r.station === 'mano' || near.has(r.station);
      detail = `<div class="craft-detail">
        <div class="craft-hero"><div class="big-ico">${iconCanvasHTML(outId)}</div><div><h3>${esc(r.name)}</h3><span>${icon(station.icon)} ${esc(station.name)}${r.station === 'mano' ? '' : stationOk ? ' · cerca de ti' : ' · lejos'}</span></div></div>
        <p>${esc(outDef?.desc || '')}</p>
        <div class="craft-note">${esc(r.note || '')}</div>
        <div class="craft-output">Produce: ${iconCanvasHTML(outId)} ${esc(outDef?.name || outId)} ×${r.out[outId]}${r.time ? ` · ${r.time} s` : ''}</div>
        <div class="build-costs" style="margin-bottom:13px">${Object.entries(r.inputs).map(([k, n]) => `<span class="cost-chip ${St.invCount(S, k) >= n ? '' : 'missing'}">${iconCanvasHTML(k)}${esc(ITEMS[k]?.name || k)} ${St.invCount(S, k)}/${n}</span>`).join('')}</div>
        ${!stationOk ? `<div class="craft-note warn">Acércate a una estación de tipo <b>${esc(station.name)}</b> para fabricar esta receta. ${esc(station.desc)}</div>` : ''}
        <button class="btn primary" data-act="craft-do" data-id="${m.recipe}" ${c.ok ? '' : 'disabled'}>${c.ok ? 'Fabricar' : (stationOk ? 'Faltan materiales' : 'Estación demasiado lejos')}</button>
      </div>`;
    } else {
      detail = `<div class="craft-detail"><div class="craft-unavailable"><div class="empty-art">${icon('craft')}</div>No hay recetas en esta estación.</div></div>`;
    }
    return this.header('Fabricar', 'Crea herramientas, comida y materiales en las estaciones del campamento', 'i-craft') + `
      <div class="modal-body">${tabs}<div class="craft-layout"><div class="recipe-list">${list || '<div class="craft-unavailable">Sin recetas.</div>'}</div>${detail}</div></div>`;
  }

  // ------------------------------ Construcción -----------------------------
  mBuild(m) {
    const S = this.game.S;
    const built = new Set(S.buildings.map(b => b.type));
    const cards = Object.entries(BUILDINGS).map(([type, def]) => {
      const lock = St.BUILD_LOCK[type];
      const locked = !!(lock && !built.has(lock.needs));
      const afford = St.canAfford(S, def.cost);
      const costs = Object.entries(def.cost).map(([k, n]) => `<span class="cost-chip ${St.invCount(S, k) >= n ? '' : 'missing'}">${iconCanvasHTML(k)}${esc(ITEMS[k]?.name || k)} ${St.invCount(S, k)}/${n}</span>`).join('');
      return `<div class="build-card ${locked ? 'locked' : ''}">
        <div class="build-preview"><canvas width="96" height="96" data-build-preview="${type}"></canvas>${locked ? `<div class="build-lock"><span class="lock-badge">${icon('lock')}</span><span>${esc(lock.label)}</span></div>` : ''}</div>
        <div class="build-info"><h4>${esc(def.name)} <small>${def.size[0]}×${def.size[1]}</small></h4><p>${esc(def.desc)}</p>
          <div class="build-costs">${costs}</div>
          <button class="btn primary small" data-act="build-choose" data-type="${type}" ${(!afford || locked) ? 'disabled' : ''}>${locked ? 'Bloqueado' : afford ? 'Construir' : 'Faltan materiales'}</button>
        </div>
      </div>`;
    }).join('');
    return this.header('Construir', 'Levanta tu asentamiento: toca una estructura para colocarla', 'i-build') + `
      <div class="modal-body"><div class="build-grid">${cards}</div>
      <div class="build-tip"><span class="tip-ico">${icon('info')}</span><span>Al elegir una estructura entrarás en <b>modo colocación</b>: toca el terreno para mover la vista previa y pulsa <b>Colocar</b> (o <kbd>Enter</kbd>). <kbd>Esc</kbd> cancela.</span></div></div>`;
  }

  // ------------------------------ Carta náutica ----------------------------
  chartXY(def, W = 880, H = 550) {
    const padX = 66, padY = 54;
    return { x: padX + def.chart.nx * (W - 2 * padX), y: padY + def.chart.ny * (H - 2 * padY) };
  }
  mMap(m) {
    const S = this.game.S, world = this.game.world;
    const curIsland = S.player.island;
    if (!m.island || !ISLANDS[m.island]) m.island = curIsland;
    const sel = ISLANDS[m.island];
    const same = m.island === curIsland;
    const sectors = same ? 0 : sel.sectors;
    const needWater = sectors > 0 ? this.game.travelWaterNeed(sectors) : 0;
    const haveWater = St.invCount(S, 'fresh_water');
    const boatOk = !!S.boat.repaired;
    const waterOk = haveWater >= needWater;
    const inCave = !!world?.isCave;
    const canSail = !same && boatOk && waterOk && !inCave;
    const chips = ISLAND_LIST.map(isl => {
      const vis = S.visited[isl.id] || S.discovered[isl.id];
      return `<button class="island-chip ${m.island === isl.id ? 'active' : ''}" data-act="map-select" data-id="${isl.id}"><i style="background:${vis ? isl.color : '#b7a17a'}"></i>${vis ? esc(isl.name) : '¿? ¿?'} <em>${isl.kind === 'major' ? 'MAYOR' : 'ISLOTE'}</em></button>`;
    }).join('');
    const npcCount = NPC_LIST.filter(n => n.island === sel.id).length;
    const visited = !!S.visited[sel.id] || !!S.discovered[sel.id];
    const tags = [`<span class="fact-chip">${sel.kind === 'major' ? 'Isla mayor' : 'Islote'}</span>`, `<span class="fact-chip">${esc(sel.temp)}</span>`, `<span class="fact-chip">${sel.sectors === 0 ? 'Tu hogar' : `${sel.sectors} sectores`}</span>`].join('');
    let note = '';
    if (same) note = 'Ya te encuentras en esta isla. Elige otro destino en la carta para trazar una ruta.';
    else if (inCave) note = 'Estás bajo tierra: vuelve a la superficie para poder zarpar.';
    else if (!boatOk) note = `El velero del desembarco está destrozado. Repáralo con ${Object.entries(St.BOAT_COST).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`).join(', ')}.`;
    else if (!waterOk) note = `Necesitas ${needWater} aguas seguras para esta travesía (tienes ${haveWater}).`;
    else note = `Viento favorable. La travesía consumirá ${needWater} aguas seguras y unas ${Math.round(sectors * 2)} h de navegación.`;
    const boatReq = `<div class="travel-req ${boatOk ? '' : 'missing'}"><span class="tr-ico">${icon('boat')}</span><span>Velero reparado</span><span>${boatOk ? '✓ Listo' : '✗ Averiado'}</span></div>`;
    const waterReq = same ? '' : `<div class="travel-req ${waterOk ? '' : 'missing'}"><span class="tr-ico">${iconCanvasHTML('fresh_water')}</span><span>Agua segura para la travesía</span><span>${haveWater}/${needWater}</span></div>`;
    const boatCost = Object.entries(St.BOAT_COST).map(([k, n]) => `<span class="cost-chip ${St.invCount(S, k) >= n ? '' : 'missing'}">${iconCanvasHTML(k)}${esc(ITEMS[k].name)} ${St.invCount(S, k)}/${n}</span>`).join('');
    const repairBtn = !boatOk ? `<button class="btn ghost" data-act="travel-repair" ${St.canAfford(S, St.BOAT_COST) ? '' : 'disabled'}>${St.canAfford(S, St.BOAT_COST) ? 'Reparar el velero' : 'Faltan materiales para el velero'}</button><div class="build-costs" style="margin-top:8px;justify-content:center">${boatCost}</div>` : '';
    return this.header('Carta náutica', 'Archipiélago Estrella del Sur · elige un destino y traza tu rumbo', 'i-map') + `
    <div class="modal-body"><div class="map-layout">
      <div>
        <div class="chart-wrap"><canvas id="chart-canvas" width="880" height="550"></canvas></div>
        <div class="chart-legend"><span><i style="background:#c9533a"></i>Tu isla</span><span><i style="background:#1f8a86"></i>Red de observación</span><span><i style="background:#c9577a"></i>Supervivientes</span><span><i style="background:#b7a17a"></i>Sin descubrir</span><span class="legend-tap">${icon('tap')} Toca un punto de la carta</span></div>
        <div class="island-chips">${chips}</div>
      </div>
      <div class="travel-card">
        <div class="tc-kicker">${same ? 'Destino actual' : 'Nuevo destino'}</div>
        <h3>${visited ? esc(sel.name) : 'Isla sin descubrir'}</h3>
        <div class="tc-tags">${tags}</div>
        <p class="tc-desc">${visited ? esc(sel.desc) : 'Los mapas antiguos solo muestran una silueta. Zarpa hacia allí para descubrir qué guarda.'}</p>
        <div class="travel-facts">
          <div class="travel-fact"><span>Sectores</span><b>${sel.sectors}</b></div>
          <div class="travel-fact"><span>Clima</span><b>${esc(sel.temp)}</b></div>
          <div class="travel-fact"><span>Habitantes</span><b>${visited ? npcCount : '?'}</b></div>
          <div class="travel-fact"><span>Marea actual</span><b>${esc(St.getTide(S).name)}</b></div>
        </div>
        <div class="travel-reqs">${boatReq}${waterReq}<div class="travel-req"><span class="tr-ico">${icon('compass')}</span><span>Rumbo</span><span>${same ? '—' : visited ? 'Conocido' : 'Por descubrir'}</span></div></div>
        <div class="travel-note">${esc(note)}</div>
        <button class="btn primary" data-act="travel-go" data-id="${sel.id}" ${canSail ? '' : 'disabled'}>${same ? 'Ya estás en esta isla' : `Zarpar a ${visited ? sel.name : 'lo desconocido'}`}</button>
        ${repairBtn}
      </div>
    </div></div>`;
  }
  drawChart() {
    const cv = $('chart-canvas'); if (!cv) return;
    const S = this.game.S, m = this.game.runtime.modal; if (!m) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    const INK = '#3a2818', INK_SOFT = 'rgba(58,40,24,.62)', INK_FAINT = 'rgba(58,40,24,.16)';
    ctx.clearRect(0, 0, W, H);
    // Pergamino envejecido: fibra, manchas de sal y borde tostado
    const sea = ctx.createLinearGradient(0, 0, W, H);
    sea.addColorStop(0, '#f5e8c8'); sea.addColorStop(0.48, '#ecd9b0'); sea.addColorStop(1, '#dcc38f');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
    for (const [sx, sy, sr] of [[0, 0, 240], [W, 0, 260], [0, H, 280], [W, H, 300], [W * 0.58, 0, 160], [W * 0.4, H, 180]]) {
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      g.addColorStop(0, 'rgba(124,86,40,.26)'); g.addColorStop(1, 'rgba(124,86,40,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = 'rgba(92,64,32,.10)';
    for (let i = 0; i < 340; i++) {
      const gx = (i * 197.3 + 31) % W, gy = (i * 89.7 + (i % 7) * 13) % H;
      ctx.fillRect(gx | 0, gy | 0, (i % 4) + 1, 1);
    }
    // Olas dibujadas a pluma
    ctx.strokeStyle = 'rgba(84,62,36,.11)'; ctx.lineWidth = 1.5;
    for (let y = 24; y < H; y += 36) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) { const yy = y + Math.sin(x * 0.032 + y * 0.05) * 4.5; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
      ctx.stroke();
    }
    // Retícula de meridiano y paralelos
    ctx.strokeStyle = INK_FAINT; ctx.lineWidth = 1;
    for (let gx = 66; gx <= W - 66; gx += (W - 132) / 8) { ctx.beginPath(); ctx.moveTo(gx, 40); ctx.lineTo(gx, H - 36); ctx.stroke(); }
    for (let gy = 54; gy <= H - 54; gy += (H - 108) / 5) { ctx.beginPath(); ctx.moveTo(52, gy); ctx.lineTo(W - 52, gy); ctx.stroke(); }
    // Rosa de los vientos y líneas de rumbo
    ctx.save(); ctx.translate(92, 104);
    ctx.strokeStyle = 'rgba(84,62,36,.12)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8, cos = Math.cos(a), sin = Math.sin(a);
      ctx.beginPath(); ctx.moveTo(cos * 50, sin * 50); ctx.lineTo(cos * 720, sin * 720); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(248,237,212,.7)'; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(58,40,24,.72)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(58,40,24,.32)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 39, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2, r1 = i % 2 === 0 ? 38 : 25, r2 = 7;
      if (i === 0) ctx.fillStyle = '#c4533a';
      else ctx.fillStyle = i % 2 === 0 ? 'rgba(58,40,24,.85)' : 'rgba(58,40,24,.4)';
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a + 1.57) * r2, Math.sin(a + 1.57) * r2); ctx.lineTo(Math.cos(a - 1.57) * r2, Math.sin(a - 1.57) * r2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e9b44c'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8a2f1e'; ctx.font = '700 14px "Pixelify Sans", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', 0, -54);
    ctx.restore();
    // Marco de la carta
    ctx.strokeStyle = 'rgba(58,40,24,.78)'; ctx.lineWidth = 3; ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = 'rgba(58,40,24,.32)'; ctx.lineWidth = 1; ctx.strokeRect(17, 17, W - 34, H - 34);
    ctx.fillStyle = '#8a5c2a';
    for (const [cx, cy] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) { ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill(); }
    // Título de la carta con subrayado
    ctx.fillStyle = '#3d2915'; ctx.font = '700 16px "Pixelify Sans", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ARCHIPIÉLAGO ESTRELLA DEL SUR', W / 2, 34);
    ctx.strokeStyle = 'rgba(58,40,24,.42)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(W / 2 - 184, 46); ctx.lineTo(W / 2 - 12, 46); ctx.moveTo(W / 2 + 12, 46); ctx.lineTo(W / 2 + 184, 46); ctx.stroke();
    ctx.fillStyle = '#a83f2a'; ctx.beginPath(); ctx.moveTo(W / 2, 42); ctx.lineTo(W / 2 + 5, 46); ctx.lineTo(W / 2, 50); ctx.lineTo(W / 2 - 5, 46); ctx.closePath(); ctx.fill();

    const cur = S.player.island, selId = m.island;
    const curDef = ISLANDS[cur], selDef = ISLANDS[selId];
    const curPos = this.chartXY(curDef, W, H), selPos = this.chartXY(selDef, W, H);
    // Ruta punteada a tinta coral
    if (selId !== cur) {
      ctx.save(); ctx.setLineDash([9, 8]); ctx.strokeStyle = 'rgba(168,63,42,.75)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(curPos.x, curPos.y); ctx.quadraticCurveTo((curPos.x + selPos.x) / 2, (curPos.y + selPos.y) / 2 - 34, selPos.x, selPos.y); ctx.stroke(); ctx.restore();
    }
    // Islas
    const hits = [];
    for (const def of ISLAND_LIST) {
      const pos = this.chartXY(def, W, H);
      const major = def.kind === 'major';
      const r = major ? 25 + (def.w % 9) : 13 + (def.w % 6);
      const visited = !!S.visited[def.id] || !!S.discovered[def.id];
      const selected = def.id === selId;
      const rr = r + 10;
      const traceIsle = () => {
        ctx.beginPath();
        for (let i = 0; i <= 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          const wob = 1 + 0.16 * Math.sin(a * 3 + def.chart.nx * 20) + 0.09 * Math.sin(a * 5 + def.chart.ny * 13);
          const x = pos.x + Math.cos(a) * rr * wob, y = pos.y + Math.sin(a) * rr * 0.82 * wob;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
      };
      // Halo de bajío
      if (major) { ctx.fillStyle = visited ? 'rgba(84,124,96,.15)' : 'rgba(124,98,58,.13)'; ctx.beginPath(); ctx.ellipse(pos.x, pos.y, rr + 10, rr + 6, 0, 0, Math.PI * 2); ctx.fill(); }
      // Silueta
      traceIsle();
      if (visited) {
        ctx.save(); ctx.globalAlpha = .86; ctx.fillStyle = def.color; ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalAlpha = .2; ctx.fillStyle = '#fff6df'; traceIsle(); ctx.fill(); ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(196,172,126,.55)'; ctx.fill();
      }
      // Achurado sepia en islas sin cartografiar
      if (!visited) {
        ctx.save(); traceIsle(); ctx.clip();
        ctx.strokeStyle = 'rgba(92,64,32,.28)'; ctx.lineWidth = 1.4;
        for (let d = -rr * 2; d <= rr * 2; d += 7) { ctx.beginPath(); ctx.moveTo(pos.x + d - rr, pos.y - rr); ctx.lineTo(pos.x + d + rr, pos.y + rr); ctx.stroke(); }
        ctx.restore();
      }
      // Contorno a pluma
      traceIsle();
      ctx.strokeStyle = visited ? INK : 'rgba(58,40,24,.58)';
      ctx.lineWidth = visited ? 2.4 : 2;
      if (!visited) ctx.setLineDash([5, 4]);
      ctx.stroke(); ctx.setLineDash([]);
      if (visited) {
        ctx.save(); ctx.globalAlpha = .24; ctx.fillStyle = '#fff8e4';
        ctx.beginPath(); ctx.ellipse(pos.x - rr * 0.2, pos.y - rr * 0.25, rr * 0.45, rr * 0.25, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(58,40,24,.28)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(pos.x + rr * 0.06, pos.y + rr * 0.05, rr * 0.6, rr * 0.42, 0.2, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(58,40,24,.62)'; ctx.font = '700 17px "Pixelify Sans", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', pos.x, pos.y - 1);
      }
      // Puntos de interés en islas visitadas
      if (visited) {
        const defPois = def.pois || [];
        defPois.forEach((p, i) => {
          if (p.type === 'npc') return;
          const a = (i / Math.max(1, defPois.length)) * Math.PI * 2 + 0.5;
          const px = pos.x + Math.cos(a) * rr * 0.62, py = pos.y + Math.sin(a) * rr * 0.5;
          const col = p.type === 'cave' ? '#7a5fb0' : p.type === 'wreck' || p.type === 'tidewreck' ? '#d1623f' : p.type === 'ruin' ? '#c9a35a' : p.type === 'diary' ? '#f8efd8' : '#1f8a86';
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(px, py, 4.3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 2.9, 0, Math.PI * 2); ctx.fill();
        });
      }
      // Selección
      if (selected) {
        ctx.strokeStyle = '#b8452d'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(pos.x, pos.y, rr + 12, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(184,69,45,.28)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, rr + 17, 0, Math.PI * 2); ctx.stroke();
      }
      // Etiqueta
      const label = visited ? def.name : '¿? ¿?';
      const nameY = pos.y + rr + (major ? 14 : 12);
      ctx.font = visited
        ? `${major ? '700 15px' : '600 12px'} "Pixelify Sans", Nunito, sans-serif`
        : `${major ? '800 14px' : '700 11px'} Nunito, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(242,228,197,.92)'; ctx.lineJoin = 'round'; ctx.strokeText(label, pos.x, nameY);
      ctx.fillStyle = visited ? '#33210f' : INK_SOFT; ctx.fillText(label, pos.x, nameY);
      if (major) {
        ctx.font = '700 10px Nunito, sans-serif'; ctx.lineWidth = 3; ctx.strokeText(visited ? def.temp : 'sin cartografiar', pos.x, nameY + 15);
        ctx.fillStyle = visited ? 'rgba(70,50,30,.74)' : 'rgba(70,50,30,.45)';
        ctx.fillText(visited ? def.temp : 'sin cartografiar', pos.x, nameY + 15);
      }
      hits.push({ id: def.id, x: pos.x, y: pos.y, r: rr + 12 });
    }
    // Marcador de posición actual
    if (!curDef) { this.chartHits = hits; return; }
    const bob = Math.sin((performance.now() / 1000) * 3) * 2;
    ctx.save(); ctx.translate(curPos.x, curPos.y - (curDef.kind === 'major' ? 44 : 30) + bob);
    ctx.fillStyle = '#fbf1d7'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(-8, -2); ctx.lineTo(8, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9533a'; ctx.beginPath(); ctx.arc(0, -7, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,244,214,.75)'; ctx.beginPath(); ctx.arc(-2, -9, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    this.chartHits = hits;
  }
  pickChartIsland(clientX, clientY) {
    const cv = $('chart-canvas'); if (!cv || !this.chartHits?.length) return null;
    const rect = cv.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * cv.width;
    const y = ((clientY - rect.top) / rect.height) * cv.height;
    let best = null, bd = 1e9;
    for (const h of this.chartHits) {
      const d = Math.hypot(x - h.x, y - h.y);
      if (d < h.r + 8 && d < bd) { bd = d; best = h.id; }
    }
    return best;
  }

  // ------------------------------ Diario -----------------------------------
  mJournal(m) {
    const S = this.game.S, d = St.getDayInfo(S);
    const cluesFound = Object.keys(S.clues).filter(id => S.clues[id]).length;
    const unlockedKnow = Object.values(KNOWLEDGE).filter(k => S.knowledge[k.id]?.unlocked).length;
    const goals = St.computeGoals(S);
    const anyReady = Object.values(goals).some(g => g.ready && !g.done);
    const doneGoals = Object.values(goals).filter(g => g.done).length;
    const tabs = [
      ['diarios', 'Diarios', `${cluesFound}/8`, 'book'],
      ['radio', 'Radio', `${S.radio}/5`, 'radio'],
      ['conocimiento', 'Conocimiento', `${unlockedKnow}/6`, 'knowledge'],
      ['aldea', 'Aldea', `${St.myResidents(S)}`, 'village'],
      ['metas', 'Metas', `${doneGoals}/3`, 'target', anyReady],
    ];
    if (!m.tab) m.tab = 'diarios';
    const tabHtml = `<div class="tabs">${tabs.map(([id, label, cnt, ic, dot]) => `<button class="tab ${m.tab === id ? 'active' : ''}" data-act="journal-tab" data-tab="${id}">${dot ? '<span class="tab-dot"></span>' : ''}${icon(ic)}<span>${label}</span><span class="tab-count">${cnt}</span></button>`).join('')}</div>`;
    let body = '';
    const clueList = Object.values(CLUES);
    if (m.tab === 'diarios') {
      if (!m.clue) m.clue = clueList.find(c => S.clues[c.id])?.id || 'c1';
      const found = clueList.map((c, i) => `<button class="clue-btn ${S.clues[c.id] ? '' : 'locked'} ${m.clue === c.id ? 'active' : ''}" data-act="clue-select" data-id="${c.id}"><span class="clue-num">${S.clues[c.id] ? pad2(i + 1) : icon('lock')}</span><span class="clue-meta"><b>${S.clues[c.id] ? esc(c.title) : 'Página sin descubrir'}</b><small>${S.clues[c.id] ? `${esc(c.author)} · ${esc(c.date)}` : 'Diario de campo'}</small></span></button>`).join('');
      let paper;
      const sel = CLUES[m.clue];
      if (sel && S.clues[sel.id]) {
        paper = `<div class="clue-paper"><div class="paper-kicker">Diario de campo · ${esc(sel.date)}</div><h3>${esc(sel.title)}</h3><div class="paper-by">Escrito por ${esc(sel.author)}</div><div class="paper-text">${esc(sel.text)}</div><span class="paper-stamp">NÁUFRAGO</span></div>`;
      } else {
        paper = `<div class="clue-paper locked"><div class="empty-art">${icon('lock')}</div><b>Página en blanco</b><p>${esc(CLUE_HINTS[m.clue] || 'Explora el archipiélago para encontrar este diario.')}</p></div>`;
      }
      const frags = FRAGMENT_INFO.map(([pid, name, island]) => `<div class="milestone ${S.fragments[pid] ? 'done' : ''}"><span class="ms-check">${S.fragments[pid] ? '✓' : ''}</span><span>${esc(name)} <small style="opacity:.7">· ${esc(island)}</small></span></div>`).join('');
      const fragCount = FRAGMENT_INFO.filter(([pid]) => S.fragments[pid]).length;
      body = `<div class="journal-layout"><div class="clue-list">${found}</div><div><div class="clue-paper-wrap">${paper}</div><div class="journal-side"><h3 class="section-title">Fragmentos de carta náutica <small>${fragCount}/${FRAGMENT_INFO.length} · saquea pecios y ruinas para reunirlos</small></h3><div class="milestone-list">${frags}</div></div></div></div>`;
    } else if (m.tab === 'radio') {
      if (!m.radioSel) m.radioSel = 0;
      const repairs = St.STATION_POIS.filter(id => S.poi[id]?.repaired).length + (S.poi.tower_01?.repaired ? 1 : 0) + (S.poi.buoy_01?.repaired ? 1 : 0);
      const list = RADIO_SIGNALS.map((sig, i) => `<button class="clue-btn ${i < S.radio ? '' : 'locked'} ${m.radioSel === i ? 'active' : ''}" data-act="radio-select" data-i="${i}"><span class="clue-num">${i < S.radio ? pad2(i + 1) : icon('lock')}</span><span class="clue-meta"><b>${i < S.radio ? `${esc(sig.freq)} · ${esc(sig.title)}` : 'Frecuencia desconocida'}</b><small>${i < S.radio ? 'Señal recuperada' : 'Pertenece a la red de observación'}</small></span></button>`).join('');
      const sel = RADIO_SIGNALS[m.radioSel];
      const unlocked = m.radioSel < S.radio;
      const paper = unlocked
        ? `<div class="clue-paper"><div class="paper-kicker">Señal de radio · ${esc(sel.freq)}</div><h3>${esc(sel.title)}</h3><div class="paper-by">Transmisión automática del observatorio</div><div class="paper-text">${esc(sel.text)}</div><span class="paper-stamp">${esc(sel.freq)}</span></div>`
        : `<div class="clue-paper locked"><div class="empty-art">${icon('radio')}</div><b>Sin sintonía</b><p>Repara las estaciones, la torre y la boya para reconstruir la red. Cada pieza activa una señal distinta (${S.radio}/${RADIO_SIGNALS.length} sintonizadas · ${repairs}/5 piezas activas).</p></div>`;
      body = `<div class="journal-layout"><div class="clue-list">${list}</div><div>${paper}</div></div>`;
    } else if (m.tab === 'conocimiento') {
      const cards = Object.values(KNOWLEDGE).map(def => {
        const kp = St.knowledgeProgress(S, def.id);
        const pips = Array.from({ length: def.threshold }, (_, i) => `<span class="pip ${i < kp.count ? 'on' : ''}"></span>`).join('');
        return `<div class="knowledge-card ${kp.unlocked ? 'unlocked' : 'locked'}">
          <div class="knowledge-head"><span class="knowledge-ico">${icon(def.icon)}</span><div><h4>${esc(def.name)}</h4><small>${esc(def.branch)}</small></div><span class="k-status">${kp.unlocked ? '✓ DESBLOQUEADO' : `${kp.count}/${kp.threshold} EVIDENCIAS`}</span></div>
          <div class="pips">${pips}</div>
          <p class="k-hint">${esc(def.hint)}</p>
          <p>${kp.evidence.length ? 'Evidencias: ' + kp.evidence.map(e => esc(e.replace(/_/g, ' '))).join(' · ') : 'Aún no has registrado ninguna evidencia de esta rama.'}</p>
          <div class="k-bonus">${kp.unlocked ? `${icon('check')} ` : `${icon('lock')} `}${esc(def.bonus)}</div>
        </div>`;
      }).join('');
      body = `<p class="paper-lead">Cada rama se desbloquea reuniendo evidencias únicas mientras juegas. Las ramas desbloqueadas aplican mejoras permanentes a tu supervivencia.</p><div class="knowledge-grid">${cards}</div>`;
    } else if (m.tab === 'aldea') {
      const isl = ISLANDS[S.player.island];
      const power = St.getPower(S);
      const capS = St.storeCapacity(S), storeIds = Object.keys(S.store).filter(id => S.store[id] > 0);
      const recruited = Object.values(S.npcs).filter(n => n.recruited).length;
      const shelters = S.buildings.filter(b => b.type === 'refugio').length;
      const residents = NPC_LIST.map(npc => {
        const st = St.npcState(S, npc.id);
        const met = st.recruited || st.met;
        const jobDef = JOBS[st.job || npc.job];
        return `<div class="resident-card ${st.recruited ? 'recruited' : ''}">
          <div class="resident-avatar">${portraitCanvasHTML(npc.id)}</div>
          <div class="resident-info">
            <h4>${esc(npc.name)} ${st.recruited ? `<small>${JOB_ICON[st.job] ? icon(JOB_ICON[st.job]) : ''}${esc(jobDef?.name || '')}</small>` : `<small class="soft">${met ? 'Aún sin reclutar' : 'Por conocer'}</small>`}</h4>
            <p>${st.recruited ? esc(jobDef?.desc || npc.story) : met ? `Pide: ${Object.entries(npc.request).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`).join(' · ')}` : `Te espera en ${esc(ISLANDS[npc.island].name)}.`}</p>
            <div class="job-btns">${npc.jobs.map(j => `<button class="job-btn ${st.recruited && (st.job || npc.job) === j ? 'active' : ''}" data-act="village-job" data-npc="${npc.id}" data-job="${j}" ${st.recruited ? '' : 'disabled'}>${icon(JOB_ICON[j])}${esc(JOBS[j].name)}</button>`).join('')}</div>
          </div>
        </div>`;
      }).join('');
      const milestones = [
        ['Primer refugio', shelters >= 1], ['Fogata encendida', S.buildings.some(b => b.type === 'fogata')],
        ['Primera siembra', S.stats2.planted >= 1 || S.stats2.harvested >= 1], ['Primera cosecha', (S.stats2.harvested || 0) >= 1],
        ['Tres islas visitadas', Object.keys(S.visited).filter(k => S.visited[k]).length >= 3],
        ['Cueva explorada', !!S.visitedCaves?.major_00], ['Cinco pecios saqueados', (S.stats2.looted || 0) >= 5],
        ['Torre de radio activa', !!S.poi.tower_01?.repaired], ['Tres estaciones', St.STATION_POIS.every(id => S.poi[id]?.repaired)],
        ['Red completa', S.radio >= 5], ['Tres reclutas', recruited >= 3], ['Diez peces pescados', (S.stats2.fish || 0) >= 10],
        ['Cuarenta objetos recolectados', (S.stats2.gathered || 0) >= 40], ['Todas las páginas', cluesFound >= 8],
      ].map(([label, ok]) => `<div class="milestone ${ok ? 'done' : ''}"><span class="ms-check">${ok ? '✓' : ''}</span><span>${esc(label)}</span></div>`).join('');
      body = `<div class="village-summary">
          <div class="vs-card"><span>Habitantes</span><b>${residents}</b><small>${recruited} reclutados + tú</small></div>
          <div class="vs-card"><span>Refugios</span><b>${shelters}</b><small>${shelters >= 4 ? 'meta cumplida' : 'meta: 4'}</small></div>
          <div class="vs-card"><span>Energía solar</span><b>${power.solarW} W</b><small>${power.powered ? 'lámparas activas' : 'sin batería'}</small></div>
          <div class="vs-card"><span>Almacén</span><b>${storeIds.length}/${capS}</b><small>${storeIds.reduce((a, id) => a + S.store[id], 0)} objetos</small></div>
        </div>
        <div class="resident-grid">${residents}</div>
        <div class="village-bottom">
          <div class="grid-card"><h4>${icon('bolt')} Red eléctrica del campamento</h4>
            <p>Los paneles solares generan hasta 80 W por unidad según la luz del día. Las lámparas consumen 20 W cada una por la noche y necesitan una batería con carga.</p>
            <div class="grid-meter"><i style="width:${power.cap ? Math.round(power.wh / power.cap * 100) : 0}%"></i></div>
            <p><b>Generación:</b> ${power.solarW} W · <b>Consumo nocturno:</b> ${power.lampW} W · <b>Batería:</b> ${Math.round(power.wh)}/${power.cap} Wh · <b>Estado:</b> ${power.powered ? 'lámparas encendidas' : (power.lamps ? 'lámparas sin energía' : 'sin lámparas')}</p>
            <button class="btn ghost small" data-act="grid-check">Revisar la red</button>
          </div>
          <div class="grid-card"><h4>${icon('box')} Almacén del campamento</h4>
            <p>Los aldeanos depositan su producción cada 4 h de juego. Capacidad: ${capS} espacios (12 base + 8 por baúl).</p>
            <div class="store-grid">${storeIds.length ? storeIds.map(id => `<span class="store-chip">${iconCanvasHTML(id)}${esc(ITEMS[id].name)} <b>×${S.store[id]}</b></span>`).join('') : '<span class="empty-note">Todavía no hay nada guardado.</span>'}</div>
          </div>
        </div>
        <h3 class="section-title" style="margin-top:16px">Hitos del náufrago <small>${esc(isl.name)} · día ${d.day}</small></h3>
        <div class="milestone-list">${milestones}</div>`;
    } else if (m.tab === 'metas') {
      const cards = Object.values(goals).map(g => {
        const def = g.def;
        const reqs = g.reqs.map(r => `<div class="req-row ${r.ok ? 'ok' : ''}"><span class="req-dot">${r.ok ? '✓' : ''}</span><span>${esc(r.label)}</span><span>${esc(r.cur)}</span></div>`).join('');
        const btnLabel = g.done ? 'Final completado' : g.ready ? def.final : `Requisitos pendientes (${g.progress}/${g.total})`;
        return `<div class="goal-card ${g.done ? 'complete' : g.ready ? 'ready' : ''}">
          ${g.done ? '<span class="goal-done-badge">COMPLETADA</span>' : ''}
          <div class="goal-ico">${icon(def.icon)}</div><h3>${esc(def.name)}</h3><p>${esc(def.desc)}</p>
          <div class="goal-reqs">${reqs}</div>
          <div class="goal-reward">${esc(def.reward)}</div>
          <button class="btn ${g.ready && !g.done ? 'primary' : 'ghost'}" data-act="goal-go" data-goal="${g.key}" ${g.ready && !g.done ? '' : 'disabled'}>${g.done ? `${icon('check')} ` : ''}${esc(btnLabel)}</button>
        </div>`;
      }).join('');
      body = `<p class="paper-lead">Tres caminos para cerrar tu historia en el archipiélago. Puedes completar los tres en la misma partida: los objetos y la aldea siguen siendo tuyos después de cada final.</p><div class="goals-grid">${cards}</div>`;
    }
    return this.header('Cuaderno de bitácora', `Día ${d.day} · ${esc(islName(S))} · ${fmtTime(S.time)}`, 'i-book') + `<div class="modal-body">${tabHtml}${body}</div>`;
  }

  // ------------------------------ NPC --------------------------------------
  mNpc(m) {
    const S = this.game.S, npc = NPCS[m.npcId]; if (!npc) return this.header('Superviviente', '') + '<div class="modal-body"></div>';
    const st = St.npcState(S, npc.id);
    const justRecruited = m.justRecruited === npc.id;
    const isl = ISLANDS[npc.island];
    let right = '';
    if (st.recruited) {
      const job = st.job || npc.job;
      const line = justRecruited ? npc.thanks : npc.lines[Math.floor(S.time / 53) % npc.lines.length];
      right += `<div class="npc-dialogue"><p>“${esc(line)}”</p></div>`;
      right += `<div class="npc-recruited-banner">${icon('check')} Vive en tu aldea y trabaja para la comunidad.</div>`;
      right += `<div class="npc-jobs">${npc.jobs.map(j => `<button class="npc-job-option ${job === j ? 'active' : ''}" data-act="npc-job" data-npc="${npc.id}" data-job="${j}"><span class="job-emoji">${icon(JOB_ICON[j])}</span><span><b>${esc(JOBS[j].name)}</b><small>${esc(JOBS[j].desc)}</small></span><span class="job-check">${job === j ? '✓' : ''}</span></button>`).join('')}</div>`;
    } else {
      right += `<div class="npc-dialogue"><p>“${esc(npc.ask)}”</p></div>`;
      right += `<p class="npc-story">${esc(npc.story)}</p>`;
      const afford = St.canAfford(S, npc.request);
      right += `<div class="npc-request"><h4>Petición para unirse a la aldea</h4><div class="costs">${costChips(S, npc.request)}</div><button class="btn primary" data-act="npc-give" data-npc="${npc.id}" ${afford ? '' : 'disabled'}>${afford ? 'Entregar y reclutar' : 'Faltan materiales'}</button></div>`;
      right += `<div class="npc-jobs">${npc.jobs.map(j => `<div class="npc-job-option"><span class="job-emoji">${icon(JOB_ICON[j])}</span><span><b>${esc(JOBS[j].name)}</b><small>${esc(JOBS[j].desc)}</small></span></div>`).join('')}</div>`;
    }
    return this.header('Superviviente', `${isl.name} · ${npc.role}`, 'i-smile') + `<div class="modal-body"><div class="npc-layout">
      <div class="npc-profile"><div class="npc-portrait">${portraitCanvasHTML(npc.id)}</div><h3>${esc(npc.name)}</h3><div class="npc-role">${esc(npc.role)}</div><div class="npc-origin">${esc(isl.name)}</div></div>
      <div>${right}</div>
    </div></div>`;
  }

  // ------------------------------ Pausa ------------------------------------
  mPause() {
    const S = this.game.S, d = St.getDayInfo(S), isl = ISLANDS[S.player.island];
    const sound = this.game.audioEnabled;
    return this.header('Pausa', 'El tiempo se detiene mientras decides', 'i-pause') + `<div class="modal-body">
      <div class="pause-info">${statPill(`Día ${d.day}`, `${fmtTime(S.time)} · ${d.season}`)}${statPill(isl.name, `${St.myResidents(S)} en la aldea`)}${statPill(`${Object.keys(S.clues).filter(k => S.clues[k]).length}/8`, 'diarios')}${statPill(`Ranura ${S.slot}`, 'guardado automático')}</div>
      <div class="menu-list">
        <button class="btn primary" data-act="pause-resume"><svg><use href="#i-play"/></svg>Continuar partida</button>
        <button class="btn ghost" data-act="pause-save"><svg><use href="#i-star"/></svg>Guardar ahora</button>
        <div class="menu-row">
          <button class="btn ghost" data-act="pause-slots"><svg><use href="#i-book"/></svg>Ranuras</button>
          <button class="btn ghost" data-act="pause-help"><svg><use href="#i-compass"/></svg>Cómo jugar</button>
        </div>
        <div class="toggle-row"><div>Sonido<small>Olas, efectos y ambiente procedural</small></div><button class="switch ${sound ? 'on' : ''}" data-act="toggle-sound" aria-label="Activar o desactivar sonido"></button></div>
        <button class="btn ghost" data-act="pause-title"><svg><use href="#i-close"/></svg>Guardar y volver al título</button>
      </div>
      <p class="pause-note">El progreso se guarda automáticamente cada 20 s, al dormir, al viajar y al cerrar la pestaña.</p>
    </div>`;
  }

  // ------------------------------ Ranuras ----------------------------------
  mSlots(m) {
    const active = SaveService.getActiveSlot();
    const list = SaveService.list();
    const rows = list.map(s => {
      const inGame = !m.titleMode;
      let title = 'Ranura vacía', meta = 'Sin datos guardados', actions = '';
      if (s.corrupt) { title = 'Partida dañada'; meta = 'La suma de comprobación no coincide. Puedes sobrescribirla.'; }
      else if (!s.empty) {
        const d = s.data, isl = ISLANDS[d.player?.island] || ISLANDS.major_00;
        const day = d.stats2?.days || dayOf(d.time || 360);
        const clues = Object.keys(d.clues || {}).filter(k => d.clues[k]).length;
        const res = Object.values(d.npcs || {}).filter(n => n.recruited).length + 1;
        title = `Día ${day} · ${isl.name}`;
        meta = `${fmtDate(s.ts)} · ${res} habitantes · ${clues}/8 diarios · ${(d.buildings || []).length} construcciones`;
      }
      if (m.titleMode) {
        if (!s.empty && !s.corrupt) actions += `<button class="btn primary small" data-act="slot-load" data-slot="${s.slot}">Cargar</button>`;
        if (s.empty || s.corrupt) actions += `<button class="btn primary small" data-act="slot-new" data-slot="${s.slot}">Nueva partida</button>`;
        if (!s.empty) actions += `<button class="btn ghost small" data-act="slot-delete" data-slot="${s.slot}">Borrar</button>`;
      } else {
        actions += `<button class="btn primary small" data-act="slot-save" data-slot="${s.slot}">${s.empty || s.corrupt ? 'Guardar aquí' : 'Sobrescribir'}</button>`;
        if (!s.empty && !s.corrupt) actions += `<button class="btn ghost small" data-act="slot-load" data-slot="${s.slot}">Cargar</button>`;
        if (!s.empty) actions += `<button class="btn ghost small" data-act="slot-delete" data-slot="${s.slot}">Borrar</button>`;
      }
      return `<div class="save-slot ${s.slot === active ? 'active' : ''} ${s.empty ? 'empty' : ''}"><div class="slot-num">${s.slot}</div><div class="slot-info"><b>${esc(title)}</b><span>${esc(meta)}</span></div><div class="slot-actions">${actions}</div></div>`;
    }).join('');
    return this.header('Partidas guardadas', 'Tres ranuras locales con verificación de integridad', 'i-book') + `<div class="modal-body"><div class="slot-list">${rows}</div><p class="pause-note">${m.titleMode ? 'Elige una ranura para cargar tu aventura o empezar una nueva.' : 'Puedes guardar en cualquier ranura. La partida activa se guarda automáticamente.'}</p></div>`;
  }
  mHelp() {
    return this.header('Cómo jugar', 'Guía rápida del náufrago', 'i-compass') + `<div class="modal-body"><div class="help-grid">
      <div class="help-card"><h4><span class="h-ico">${icon('compass')}</span>Primeros pasos</h4><ol class="help-steps"><li>Despiertas en la playa de <b>Isla Coral</b>. Sigue el sendero tierra adentro hasta el claro del campamento.</li><li>Recolecta <b>troncos, fibra, fruta y piedra</b> con el botón de acción.</li><li>Pulsa <b>Fabricar</b> para hacer cuerdas y <b>Construir</b> para levantar una fogata y un refugio.</li><li>Habla con <b>Tomás</b> y <b>Marina</b>: si les llevas lo que piden, se unirán a tu aldea y trabajarán para ti.</li><li>Fabrica un <b>banco de trabajo</b> y herramientas para explorar el resto del archipiélago.</li></ol></div>
      <div class="help-card"><h4><span class="h-ico">${icon('tap')}</span>Controles</h4><div class="help-keys"><kbd>WASD</kbd><span>Moverte por la isla</span><kbd>Flechas</kbd><span>Moverte (alternativa)</span><kbd>E</kbd><span>Acción contextual (o toca el botón grande)</span><kbd>Clic / toque</kbd><span>Caminar hasta ese punto del terreno</span><kbd>I</kbd><span>Mochila e inventario</span><kbd>C</kbd><span>Fabricar</span><kbd>B</kbd><span>Construir</span><kbd>M</kbd><span>Carta náutica y viajes</span><kbd>J</kbd><span>Diario, aldea y metas</span><kbd>R</kbd><span>Encender / apagar antorcha</span><kbd>1–8</kbd><span>Acceso rápido</span><kbd>Espacio</kbd><span>Atacar / tirar del sedal</span><kbd>Esc</kbd><span>Pausa o cerrar ventana</span></div></div>
      <div class="help-card"><h4><span class="h-ico">${icon('heart')}</span>Supervivencia</h4><p>Vigila <b>salud, hidratación, saciedad, energía, temperatura y ánimo</b>. El agua bruta y la carne cruda pueden enfermarte: hiérvelas o ásalas en una <b>fogata</b>.</p><p>Duerme en un <b>refugio</b> para recuperar energía y pasar al amanecer. Junto al fuego entrarás en calor; bajo la lluvia te mojarás y pasarás frío.</p><p>El <b>colector de lluvia</b> y el <b>depósito de agua</b> se llenan cuando llueve. En la orilla puedes llenar <b>agua salada</b> y hervirla en la fogata para obtener <b>sal</b>. Las <b>parcelas</b> producen cosechas si las riegas cada día.</p></div>
      <div class="help-card"><h4><span class="h-ico">${icon('boat')}</span>Exploración y finales</h4><p>Repara el <b>velero</b> desde la carta náutica y navega entre 6 islas mayores y 12 islotes. Cada travesía consume agua segura según los sectores.</p><p>Repara la <b>torre de radio</b>, las <b>tres estaciones meteorológicas</b> y la <b>boya</b> para restaurar la red de observación y escuchar las cinco señales.</p><p>Puedes perseguir tres finales: <b>escapar</b> al continente, <b>restaurar la red</b> o <b>consolidar la comunidad</b>. Los tres pueden completarse en la misma partida.</p></div>
    </div></div>`;
  }
  mConfirm(m) {
    return this.header(m.title || 'Confirmar', m.sub || 'Esta acción cambiará tu partida', 'i-compass') + `<div class="modal-body"><p class="confirm-body">${m.body || ''}</p><div class="confirm-actions"><button class="btn ghost" data-act="confirm-no">${esc(m.cancelLabel || 'Cancelar')}</button><button class="btn ${m.danger ? 'danger' : 'primary'}" data-act="confirm-yes">${esc(m.okLabel || 'Confirmar')}</button></div></div>`;
  }

  // ------------------------------ Historia / final --------------------------
  showStory({ kicker, title, html, button }, cb) {
    $('story-kicker').textContent = kicker || '';
    $('story-title').textContent = title || '';
    $('story-text').innerHTML = html || '';
    $('story-btn').querySelector('span').textContent = button || 'Continuar';
    this.storyCb = cb || null;
    $('story-card').classList.remove('hidden');
  }
  hideStory() { $('story-card').classList.add('hidden'); }
  showEnding(e) {
    const ov = $('ending-overlay');
    ov.classList.toggle('defeat', !!e.defeat);
    $('ending-kicker').textContent = e.kicker || 'FINAL ALCANZADO';
    $('ending-emblem').innerHTML = icon(e.emblem || 'sunrise');
    $('ending-title').textContent = e.title || '';
    $('ending-text').textContent = e.text || '';
    $('ending-stats').innerHTML = (e.stats || []).map(s => `<span class="stat-pill"><b>${esc(s[0])}</b>${esc(s[1])}</span>`).join('');
    $('ending-continue').textContent = e.continueLabel || 'Seguir explorando';
    $('ending-title-btn').textContent = e.titleLabel || 'Volver al título';
    ov.classList.remove('hidden');
  }
  hideEnding() { $('ending-overlay').classList.add('hidden'); }
}

function islName(S) { return ISLANDS[S.player.island]?.name || 'Archipiélago'; }
