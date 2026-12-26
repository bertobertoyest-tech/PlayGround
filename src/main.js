// NÁUFRAGO / LOST ISLAND — punto de entrada: bucle de juego, entrada, mundo vivo y progresión.
import {
  TILE, T, WALKABLE, isWater, key as tileKey, generateSurface, generateCave, setBuildingSolids,
  canStand, nearestWalkable, findPath, nodesNear, drawMinimap, tileAt,
} from './world.js';
import { ITEMS, RECIPES, BUILDINGS, CROPS } from './data_items.js';
import {
  ISLANDS, ISLAND_LIST, NPCS, JOBS, CLUES, RADIO_SIGNALS, KNOWLEDGE, GOALS, POI_NAMES,
} from './data_content.js';
import * as St from './state.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';
import { AudioSys } from './audio.js';
import { SaveService, clamp, dist, dayOf, hourOf, escapeHtml as esc } from './utils.js';

const $ = id => document.getElementById(id);

// ---------------------------------------------------------------------------
// Datos de saqueo y textos de nodos
// ---------------------------------------------------------------------------
const LOOT_POIS = {
  wreck_01: [{ id: 'scrap', n: 2 }, { id: 'plank', n: 2 }, { id: 'rope', n: 1 }, { id: 'cloth', n: 1 }],
  wreck_02: [{ id: 'scrap', n: 2 }, { id: 'glass', n: 1 }, { id: 'cloth', n: 1 }],
  wreck_03: [{ id: 'scrap', n: 2 }, { id: 'battery', n: 1 }, { id: 'glass', n: 1 }],
  wreck_04: [{ id: 'scrap', n: 2 }, { id: 'rope', n: 1 }, { id: 'cloth', n: 2 }],
  wreck_05: [{ id: 'scrap', n: 3 }, { id: 'plank', n: 1 }, { id: 'rope', n: 1 }],
  wreck_06: [{ id: 'scrap', n: 2 }, { id: 'battery', n: 1 }, { id: 'glass', n: 1 }],
  tidewreck_01: [{ id: 'scrap', n: 2 }, { id: 'rope', n: 1 }, { id: 'glass', n: 1 }],
  ruin_01: [{ id: 'stone', n: 2 }, { id: 'glass', n: 1 }, { id: 'pearl', n: 1 }],
  ruin_02: [{ id: 'stone', n: 2 }, { id: 'herbs', n: 2 }, { id: 'glass', n: 1 }],
  ruin_03: [{ id: 'stone', n: 2 }, { id: 'ore', n: 1 }, { id: 'medicine', n: 1 }],
};
const NODE_INFO = {
  palm: ['Talar palmera', 'Talar'], tree: ['Cortar árbol', 'Cortar'], dry_tree: ['Cortar árbol seco', 'Cortar'],
  fiber_bush: ['Recoger fibra', 'Recoger'], fruit_bush: ['Recoger fruta', 'Recoger'], herb_patch: ['Recoger hierbas', 'Recoger'],
  wild_yuca: ['Cosechar yuca silvestre', 'Cosechar'], wild_corn: ['Cosechar maíz silvestre', 'Cosechar'], wild_pumpkin: ['Cosechar calabaza', 'Cosechar'],
  driftwood: ['Recoger madera de deriva', 'Recoger'], boulder: ['Picar piedra', 'Picar'], ore_rock: ['Extraer mineral de cobre', 'Picar'],
  clay_pit: ['Extraer arcilla', 'Cavar'], cave_mushroom: ['Recoger hongo luminoso', 'Recoger'], cave_crystal: ['Extraer cristal luminoso', 'Extraer'],
};
// Rendimiento base de cada nodo y herramienta que lo mejora.
const NODE_DROPS = {
  palm: { wood_log: 2, coconut: 1 }, tree: { wood_log: 2 }, dry_tree: { wood_log: 2 },
  fiber_bush: { fiber: 2 }, fruit_bush: { fruit: 2 }, herb_patch: { herbs: 2 },
  wild_yuca: { tuber: 1, seed_yuca: 1 }, wild_corn: { corn: 1, seed_maiz: 1 }, wild_pumpkin: { pumpkin: 1, seed_calabaza: 1 },
  driftwood: { wood_log: 1 }, boulder: { stone: 2 }, ore_rock: { ore: 2 }, clay_pit: { clay: 2 },
  cave_mushroom: { mushroom: 2 }, cave_crystal: { glass: 1 },
};
const NODE_TOOL = {
  palm: 'axe', tree: 'axe', dry_tree: 'axe', boulder: 'pick', ore_rock: 'pick', cave_crystal: 'pick',
  clay_pit: 'shovel', fiber_bush: 'knife', herb_patch: 'knife', wild_yuca: 'knife', wild_corn: 'knife', wild_pumpkin: 'knife',
};
const NODE_REQUIRED_TOOL = new Set(['ore_rock', 'cave_crystal']);
const POI_LABEL = type => POI_NAMES[type] || 'Lugar';

const ENDINGS = {
  escape: {
    kicker: 'FINAL ALCANZADO · LA ESTELA DEL ESTRELLA DEL SUR', emblem: 'boat', title: 'Zarpar al continente',
    text: 'Con el velero reparado y las bodegas llenas de agua segura, la aldea te despide desde el muelle. La estela del Estrella del Sur se abre paso entre el arrecife y, por primera vez en meses, el horizonte no da miedo: es una promesa. El archipiélago queda atrás, pero la isla que te salvó viaja contigo.',
  },
  observation: {
    kicker: 'FINAL ALCANZADO · EL OCÉANO CONTESTA', emblem: 'radio', title: 'La red vuelve a hablar',
    text: 'Al amanecer, las tres estaciones, la torre y la boya transmiten a la vez. La torre dibuja el mapa completo de la red y por fin escuchas la voz del océano: no era una despedida, era una invitación a volver. Durante un instante, todo el archipiélago parece respirar al mismo ritmo.',
  },
  community: {
    kicker: 'FINAL ALCANZADO · LA ISLA QUE RESPIRA', emblem: 'village', title: 'La isla que respira',
    text: 'Ocho supervivientes, cuatro refugios, agua corriente y un trabajo para cada mano. La asamblea del campamento se reúne junto al fuego y decide que este lugar ya no es un naufragio: es un hogar. La isla que respira tiene por fin quien la escuche.',
  },
};
const STORY_INTRO = `
  <p>Aquel día, el <b>Estrella del Sur</b> se partió en dos cuando la tormenta lo alcanzó frente al arrecife. Despiertas en la arena de una isla que no aparece en ningún mapa, con el sol alto y un silbido de olas en los oídos.</p>
  <p>Una senda de tierra se interna en la vegetación. Al final del camino humea una hoguera abandonada y alguien ha dejado huellas recientes. <b>No estás solo.</b></p>
  <p>Recolecta lo que encuentres, construye un refugio, ayuda a los demás supervivientes y decide cómo quieres cerrar esta historia: <b>escapar</b>, <b>restaurar la red de observación</b> o <b>levantar una comunidad</b>.</p>
  <p class="story-hint"><b>WASD</b> o el joystick para moverte · <b>E</b> o el botón naranja para interactuar · <b>I</b> mochila · <b>C</b> fabricar · <b>B</b> construir · <b>M</b> carta náutica · <b>J</b> diario</p>`;

function freshRuntime() {
  return {
    cam: null, project: null, camSnap: false,
    interact: null, placement: null, placeInfo: null,
    attackT: 0, attackCd: 0, flash: 0, floaters: [], animals: [], villagers: [],
    darkness: 0, modal: null, nearFire: false, path: null,
    goalNotified: {}, lastDay: 1, weatherType: null, sickWarned: false, dead: false,
  };
}

class Game {
  constructor() {
    this.mode = 'title';
    this.S = null;
    this.world = null;
    this.worlds = new Map();
    this.runtime = freshRuntime();
    this.renderer = new Renderer(this);
    this.ui = new UI(this);
    this.keys = new Set();
    this.joystick = { active: false, id: null, x: 0, y: 0 };
    this.fishing = null;
    this.tap = null;
    this.placePointer = false;
    this.lastTs = 0;
    this.hudTimer = 0; this.miniTimer = 0; this.slowTimer = 0; this.saveTimer = 0;
    this.settings = SaveService.loadSettings();
    this.audioEnabled = this.settings.sound !== false;
    AudioSys.setEnabled(this.audioEnabled);
    this.bind();
    this.updateSoundUI();
    this.refreshTitle();
    this.ui.fitTitle();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  // -------------------------------------------------------------------------
  // Pantalla de título y sesión
  // -------------------------------------------------------------------------
  refreshTitle() {
    const latest = SaveService.latest();
    const btn = $('btn-continue'), meta = $('continue-meta');
    if (!btn) return;
    if (latest) {
      btn.classList.remove('hidden');
      const d = latest.data;
      const isl = ISLANDS[d.player?.island]?.name || 'Isla Coral';
      const day = d.stats2?.days || dayOf(d.time || 360);
      meta.textContent = `Ranura ${latest.slot} · Día ${day} · ${isl}`;
    } else {
      btn.classList.add('hidden');
      if (meta) meta.textContent = '';
    }
  }
  updateSoundUI() {
    const use = document.querySelector('#title-sound use');
    if (use) use.setAttribute('href', this.audioEnabled ? '#i-sound' : '#i-mute');
    const b = $('title-sound');
    if (b) b.classList.toggle('off', !this.audioEnabled);
  }
  setSound(on, persist = true) {
    this.audioEnabled = !!on;
    AudioSys.setEnabled(this.audioEnabled);
    if (this.S) this.S.settings.sound = this.audioEnabled;
    if (persist) {
      this.settings = { ...this.settings, sound: this.audioEnabled };
      SaveService.saveSettings(this.settings);
    }
    this.updateSoundUI();
  }
  returnToTitle() {
    if (this.mode === 'playing') this.saveGame(false);
    this.ui.closeModal();
    this.ui.hideEnding();
    this.ui.hideStory();
    this.endFishing(true);
    this.cancelPlacement(true);
    this.ui.fade(false);
    $('hud').classList.add('hidden');
    $('title-screen').classList.remove('leaving');
    this.mode = 'title';
    this.S = null; this.world = null; this.worlds.clear();
    this.runtime = freshRuntime();
    this.keys.clear(); this.resetJoystick();
    this.refreshTitle();
    this.ui.fitTitle();
  }

  startNewGame(slot = null) {
    AudioSys.init(); AudioSys.startAmbient();
    const s = slot || SaveService.firstFreeOrOldest();
    const S = St.createState(s);
    S.settings.sound = this.audioEnabled;
    S.seedBase = 0;
    S.time = 360;
    this.loadSession(S, { intro: true });
  }
  loadSlot(slot) {
    const r = SaveService.read(slot);
    if (!r || r.corrupt || r.empty) { this.ui.toast('No se pudo cargar la ranura', 'error', 'warning'); return; }
    AudioSys.init(); AudioSys.startAmbient();
    const S = St.normalizeState(r.data, slot);
    this.loadSession(S, { intro: false });
  }
  loadSession(S, { intro = false } = {}) {
    this.ui.closeModal();
    this.ui.hideEnding();
    this.ui.hideStory();
    this.endFishing(true);
    this.cancelPlacement(true);
    this.keys.clear(); this.resetJoystick();
    this.S = S;
    this.worlds = new Map();
    this.runtime = freshRuntime();
    this.fishing = null;
    if (typeof S.settings?.sound === 'boolean') {
      this.audioEnabled = S.settings.sound;
      AudioSys.setEnabled(this.audioEnabled);
      this.updateSoundUI();
      this.settings = { ...this.settings, sound: this.audioEnabled };
      SaveService.saveSettings(this.settings);
    }
    this.mode = 'playing';
    $('title-screen').classList.add('leaving');
    $('hud').classList.remove('hidden');
    $('placement-bar').classList.add('hidden');
    $('hud').classList.remove('placing');
    $('fishing-overlay').classList.add('hidden');

    const islandId = ISLANDS[S.player.island] ? S.player.island : 'major_00';
    S.player.island = islandId;
    const inCave = !!S.player.inCave && !!S.player.caveIsland;
    this.world = this.getWorld(islandId, inCave);
    this.placePlayerForLoad(S, inCave);
    this.syncWorldState();
    this.spawnAnimals();
    this.spawnVillagers();
    this.renderer.snapCamera();
    this.runtime.lastDay = dayOf(S.time);
    S.stats2.days = Math.max(S.stats2.days || 1, dayOf(S.time));
    this.runtime.weatherType = St.getWeather(S).type;
    AudioSys.sfx('open');
    this.ui.updateHUD(true);
    this.drawMini(0);
    if (intro) {
      S.quest.intro = false;
      this.showIntro();
    } else {
      this.ui.toast(`Partida cargada · Día ${dayOf(S.time)} · ${ISLANDS[islandId].name}`, 'success', 'box', 3000);
    }
  }
  showIntro() {
    this.ui.showStory({
      kicker: 'PRÓLOGO · EL NAUFRAGIO',
      title: 'Has despertado en una playa que no conoces.',
      html: STORY_INTRO,
      button: 'Despertar en la playa',
    }, () => {
      this.S.quest.intro = true;
      this.runtime.lastDay = dayOf(this.S.time);
      this.ui.showArrival('ISLA CORAL · TU HOGAR', 'Isla Coral', 'Sigue el sendero hasta el claro del campamento');
      this.ui.toast('Explora la orilla y recoge madera, fibra y fruta', 'info', 'compass', 4200);
      this.saveGame(false);
    });
  }
  placePlayerForLoad(S, inCave) {
    const w = this.world, P = S.player;
    const ok = Number.isFinite(P.x) && Number.isFinite(P.y) && canStand(w, P.x, P.y);
    if (inCave) {
      if (!ok) { P.x = w.entry.x; P.y = w.entry.y; }
      if (P.x < 1 || P.y < 1 || P.x > w.w - 1 || P.y > w.h - 1) { P.x = w.entry.x; P.y = w.entry.y; }
    } else if (!ok) {
      const start = S.quest.intro ? w.arrival : w.arrival;
      const nw = nearestWalkable(w, start.x, start.y, 10);
      if (nw) { P.x = nw.x; P.y = nw.y; }
      if (!canStand(w, P.x, P.y)) {
        const nw2 = nearestWalkable(w, w.camp?.x ?? w.w / 2, w.camp?.y ?? w.h / 2, 20);
        if (nw2) { P.x = nw2.x; P.y = nw2.y; }
      }
    }
    P.dir = P.dir || 'down';
    P.moving = false;
    P.torchOn = !!P.torchOn && (S.inv.torch || 0) > 0;
  }
  saveGame(silent = true) {
    if (!this.S || this.mode !== 'playing') return;
    try {
      this.S.stats2.days = Math.max(this.S.stats2.days || 1, dayOf(this.S.time));
      SaveService.write(this.S.slot, this.S);
      this.saveTimer = 0;
      if (!silent) this.ui.toast('Partida guardada', 'success', 'save', 2200);
      this.refreshTitle();
    } catch (e) {
      console.error('Error guardando', e);
      if (!silent) this.ui.toast('No se pudo guardar la partida', 'error', 'warning', 3000);
    }
  }
  getWorld(islandId, cave = false) {
    const k = cave ? 'cave_' + islandId : islandId;
    if (this.worlds.has(k)) return this.worlds.get(k);
    const w = cave ? generateCave(islandId, this.S?.seedBase || 0) : generateSurface(islandId, this.S?.seedBase || 0);
    w.nodeTiles = new Set(w.nodes.map(n => tileKey(n.tx, n.ty)));
    if (this.S) setBuildingSolids(w, this.S.buildings);
    this.worlds.set(k, w);
    return w;
  }
  syncWorldState() {
    if (!this.S) return;
    for (const w of this.worlds.values()) setBuildingSolids(w, this.S.buildings);
  }

  // -------------------------------------------------------------------------
  // Bucle principal
  // -------------------------------------------------------------------------
  loop(ts) {
    const now = ts / 1000;
    const dt = this.lastTs ? clamp(now - this.lastTs, 0, 0.05) : 0;
    this.lastTs = now;
    if (this.mode === 'title') {
      this.ui.drawTitle(now);
    } else if (this.S) {
      const paused = this.isPaused();
      if (!paused) {
        this.updateWorld(dt, now);
        if (this.fishing) this.updateFishing(dt);
        if (this.S) this.updateInteractions();
      }
      this.renderer.draw(paused ? 0 : dt, now);
      this.hudTimer -= dt;
      if (this.hudTimer <= 0) { this.hudTimer = 0.12; this.ui.updateHUD(); }
      this.miniTimer -= dt;
      if (this.miniTimer <= 0) { this.miniTimer = 0.15; this.drawMini(now); }
    }
    requestAnimationFrame(this.loop);
  }
  isPaused() {
    if (this.mode !== 'playing' || !this.S) return true;
    if (this.runtime.modal) return true;
    if (!$('ending-overlay').classList.contains('hidden')) return true;
    if (!$('story-card').classList.contains('hidden')) return true;
    return false;
  }
  drawMini(now) {
    if (!this.world || !this.S) return;
    const cv = $('minimap'); if (!cv) return;
    const S = this.S;
    const pois = this.world.pois.filter(p => !(p.type === 'npc' && S.npcs[p.npcId]?.recruited));
    drawMinimap(cv, this.world, S.player, pois, S.buildings, now);
    const lbl = $('minimap-label');
    if (lbl) lbl.textContent = this.world.isCave ? 'CUEVA · ' + ISLANDS[S.player.island].name.toUpperCase() : ISLANDS[S.player.island].name.toUpperCase();
  }

  // -------------------------------------------------------------------------
  // Entrada: teclado, joystick, puntero y botones
  // -------------------------------------------------------------------------
  key(x, y) {
    const a = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const d = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const w = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const s = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    return { x: (d ? 1 : 0) - (a ? 1 : 0), y: (s ? 1 : 0) - (w ? 1 : 0) };
  }
  resetJoystick() {
    this.joystick.active = false; this.joystick.id = null; this.joystick.x = 0; this.joystick.y = 0;
    const knob = $('joystick-knob');
    if (knob) knob.style.transform = 'translate(0px, 0px)';
    const base = $('joystick'); if (base) base.classList.remove('active');
  }
  bind() {
    // ---- Título ----
    $('btn-new')?.addEventListener('click', () => { AudioSys.sfx('click'); this.startNewGame(); });
    $('btn-continue')?.addEventListener('click', () => {
      const latest = SaveService.latest();
      if (latest) { AudioSys.sfx('click'); this.loadSlot(latest.slot); }
    });
    $('btn-slots')?.addEventListener('click', () => { AudioSys.sfx('open'); this.ui.openModal('slots', { titleMode: true }); });
    $('btn-howto')?.addEventListener('click', () => { AudioSys.sfx('open'); this.ui.openModal('help', { titleMode: true }); });
    $('title-sound')?.addEventListener('click', () => {
      AudioSys.init();
      this.setSound(!this.audioEnabled);
      if (this.audioEnabled) AudioSys.sfx('click');
    });

    // ---- Botones del HUD ----
    $('hud-tools')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-tool]'); if (!btn) return;
      this.openTool(btn.dataset.tool);
    });
    $('btn-pause')?.addEventListener('click', () => { if (this.canOpenUI()) { AudioSys.sfx('open'); this.ui.openModal('pause'); } });
    $('minimap-wrap')?.addEventListener('click', () => this.openTool('map'));
    $('objective-box')?.addEventListener('click', () => this.openTool('journal'));
    $('torch-btn')?.addEventListener('click', () => this.toggleTorch());
    $('action-btn')?.addEventListener('click', () => this.doAction());
    $('hotbar')?.addEventListener('click', e => {
      const slot = e.target.closest('.slot[data-slot]'); if (!slot) return;
      const i = Number(slot.dataset.slot);
      const id = this.S?.hotbar[i]; if (!id) return;
      this.S.selected = this.S.selected === id ? null : id;
      AudioSys.sfx('click'); this.ui.updateHUD(true);
    });
    $('placement-cancel')?.addEventListener('click', () => this.cancelPlacement());
    $('placement-confirm')?.addEventListener('click', () => this.confirmPlacement());
    $('fishing-cancel')?.addEventListener('click', () => this.endFishing(false, 'Recoges el sedal.'));
    $('fishing-reel')?.addEventListener('click', () => this.reelFishing());
    $('story-btn')?.addEventListener('click', () => {
      const cb = this.ui.storyCb; this.ui.storyCb = null;
      this.ui.hideStory(); AudioSys.sfx('click');
      if (cb) cb();
    });
    $('ending-continue')?.addEventListener('click', () => {
      const wasDead = this.runtime.dead;
      this.ui.hideEnding(); AudioSys.sfx('click');
      if (wasDead) this.revive(); else { this.afterModalClosed(); this.saveGame(false); }
    });
    $('ending-title-btn')?.addEventListener('click', () => { AudioSys.sfx('click'); this.returnToTitle(); });

    // ---- Modal ----
    $('modal-backdrop')?.addEventListener('click', () => { if (this.runtime.modal?.kind === 'confirm') return; AudioSys.sfx('close'); this.ui.closeModal(); this.afterModalClosed(); });
    $('modal-card')?.addEventListener('click', e => this.onModalClick(e));

    // ---- Teclado ----
    window.addEventListener('keydown', e => this.onKeyDown(e));
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.resetJoystick(); });
    window.addEventListener('resize', () => { this.renderer.resize(); this.ui.fitTitle(); });

    // ---- Guardado al salir ----
    window.addEventListener('beforeunload', () => { if (this.mode === 'playing' && this.S) this.saveGame(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'playing' && this.S) this.saveGame(true); });

    // ---- Lienzo: caminar / colocar construcciones ----
    const canvas = $('game-canvas');
    canvas?.addEventListener('pointerdown', e => this.onCanvasDown(e));
    canvas?.addEventListener('pointermove', e => this.onCanvasMove(e));
    canvas?.addEventListener('pointerup', e => this.onCanvasUp(e));
    canvas?.addEventListener('pointercancel', () => { this.tap = null; });
    canvas?.addEventListener('contextmenu', e => e.preventDefault());

    // ---- Joystick táctil ----
    const joy = $('joystick');
    if (joy) {
      const updateJoy = e => {
        if (!this.joystick.active || e.pointerId !== this.joystick.id) return;
        const r = joy.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let dx = e.clientX - cx, dy = e.clientY - cy;
        const max = r.width * 0.32;
        const len = Math.hypot(dx, dy);
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        this.joystick.x = dx / max; this.joystick.y = dy / max;
        const knob = $('joystick-knob');
        if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      joy.addEventListener('pointerdown', e => {
        if (!this.canOpenUI()) return;
        e.preventDefault();
        this.joystick.active = true; this.joystick.id = e.pointerId;
        joy.classList.add('active');
        try { joy.setPointerCapture(e.pointerId); } catch { /* noop */ }
        updateJoy(e);
      });
      joy.addEventListener('pointermove', e => { if (this.joystick.active && e.pointerId === this.joystick.id) { e.preventDefault(); updateJoy(e); } });
      const endJoy = e => { if (e.pointerId === this.joystick.id) this.resetJoystick(); };
      joy.addEventListener('pointerup', endJoy);
      joy.addEventListener('pointercancel', endJoy);
    }
  }
  canOpenUI() {
    return this.mode === 'playing' && !!this.S && !this.runtime.modal && !this.fishing &&
      $('ending-overlay').classList.contains('hidden') && $('story-card').classList.contains('hidden');
  }
  openTool(tool) {
    if (!this.canOpenUI() || this.runtime.placement) return;
    if (tool === 'build' && this.world?.isCave) { this.ui.toast('No se puede construir bajo tierra', 'error', 'warning', 2600); return; }
    AudioSys.sfx('open');
    this.ui.openModal(tool);
  }
  onKeyDown(e) {
    const code = e.code;
    if (this.mode !== 'playing' || !this.S) return;
    if (code === 'Escape') {
      e.preventDefault();
      if (this.runtime.modal) {
        if (this.runtime.modal.kind === 'confirm') return;
        AudioSys.sfx('close'); this.ui.closeModal(); this.afterModalClosed(); return;
      }
      if (!$('ending-overlay').classList.contains('hidden')) return;
      if (!$('story-card').classList.contains('hidden')) return;
      if (this.runtime.placement) { this.cancelPlacement(); return; }
      if (this.fishing) { this.endFishing(false, 'Recoges el sedal.'); return; }
      AudioSys.sfx('open'); this.ui.openModal('pause');
      return;
    }
    if (this.runtime.modal || !$('ending-overlay').classList.contains('hidden') || !$('story-card').classList.contains('hidden')) return;
    if (this.runtime.placement) {
      if (code === 'Enter' || code === 'NumpadEnter') { e.preventDefault(); this.confirmPlacement(); }
      else if (code === 'Space') { e.preventDefault(); }
      return;
    }
    if (this.fishing) {
      if (code === 'Space' || code === 'KeyE' || code === 'Enter') { e.preventDefault(); if (!e.repeat) this.reelFishing(); }
      else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
      return;
    }
    const moveCodes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (moveCodes.includes(code)) { e.preventDefault(); this.keys.add(code); return; }
    if (e.repeat) { if (code === 'KeyE' || code === 'Space') e.preventDefault(); return; }
    switch (code) {
      case 'KeyE': e.preventDefault(); this.doAction(); break;
      case 'Space': e.preventDefault(); this.doAttack(); break;
      case 'KeyI': this.openTool('inventory'); break;
      case 'KeyC': this.openTool('craft'); break;
      case 'KeyB': this.openTool('build'); break;
      case 'KeyM': this.openTool('map'); break;
      case 'KeyJ': this.openTool('journal'); break;
      case 'KeyR': this.toggleTorch(); break;
      default:
        if (/^Digit[1-8]$/.test(code)) {
          const i = Number(code.slice(5)) - 1;
          const id = this.S.hotbar[i];
          if (id && (this.S.inv[id] || 0) > 0) { this.S.selected = this.S.selected === id ? null : id; AudioSys.sfx('click'); this.ui.updateHUD(true); }
        }
    }
  }
  clientToWorld(clientX, clientY) {
    const pr = this.runtime.project, canvas = $('game-canvas');
    if (!pr) return null;
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - pr.W / 2) / pr.zoom + pr.camX;
    const y = (clientY - rect.top - pr.H / 2) / pr.zoom + pr.camY;
    return { px: x, py: y, tx: x / TILE, ty: y / TILE };
  }
  onCanvasDown(e) {
    if (!this.canOpenUI()) return;
    if (this.runtime.placement) {
      e.preventDefault();
      this.placePointer = true;
      this.movePlacementToPointer(e.clientX, e.clientY);
      return;
    }
    this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  }
  onCanvasMove(e) {
    if (this.runtime.placement && (this.placePointer || e.pointerType === 'mouse')) {
      this.movePlacementToPointer(e.clientX, e.clientY);
      return;
    }
    if (this.tap && e.pointerId === this.tap.id) {
      if (Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) > 12) this.tap.moved = true;
    }
  }
  onCanvasUp(e) {
    if (this.runtime.placement) { this.placePointer = false; return; }
    const t = this.tap;
    this.tap = null;
    if (!t || e.pointerId !== t.id || t.moved) return;
    if (performance.now() - t.t > 650) return;
    const p = this.clientToWorld(e.clientX, e.clientY);
    if (!p || !this.world) return;
    const path = findPath(this.world, this.S.player.x, this.S.player.y, p.tx, p.ty);
    if (path && path.length) {
      this.runtime.path = path;
      this.floater(p.tx, p.ty, '•', 'rgba(255,240,200,.9)', 0.45);
    } else {
      this.runtime.path = null;
    }
  }
  afterModalClosed() {
    // Al cerrar un modal (pausa, ranuras, etc.) el juego se reanuda solo.
    this.lastTs = performance.now() / 1000;
  }

  // =========================================================================
  // Utilidades de mundo, estaciones, metas y eventos
  // =========================================================================
  distToBuilding(b, x, y) {
    const nx = clamp(x, b.x, b.x + b.w);
    const ny = clamp(y, b.y, b.y + b.h);
    return Math.hypot(x - nx, y - ny);
  }
  getStationsNear() {
    const out = new Set();
    const S = this.S, w = this.world;
    if (!S || !w || w.isCave) return out;
    for (const b of S.buildings) {
      if (b.island !== w.id) continue;
      const def = BUILDINGS[b.type];
      if (!def || !def.station) continue;
      if (this.distToBuilding(b, S.player.x, S.player.y) <= 2.4) out.add(def.station);
    }
    return out;
  }
  travelWaterNeed(sectors) {
    const base = Math.max(2, Math.ceil(sectors * 1.25));
    const unlocked = this.S && St.knowledgeProgress(this.S, 'rosa_mareas').unlocked;
    return unlocked ? Math.max(2, Math.round(base * 0.85)) : base;
  }
  addEvent(evt) {
    if (!this.S || !evt) return;
    const unlocked = St.eventsAdd(this.S, evt);
    if (unlocked && unlocked.length) {
      for (const def of unlocked) this.ui.toast(`Conocimiento desbloqueado: ${def.name}`, 'success', 'knowledge', 4200);
      AudioSys.sfx('unlock');
    }
  }
  checkGoals(notify = false) {
    const S = this.S; if (!S) return;
    const R = this.runtime;
    const goals = St.computeGoals(S);
    for (const key of Object.keys(goals)) {
      const g = goals[key];
      if (g.ready && !g.done && !R.goalNotified[key] && notify && this.canOpenUI()) {
        R.goalNotified[key] = true;
        this.ui.toast(`Meta lista: ${g.def.name}. Ábrela en Diario → Metas`, 'success', 'target', 4800);
        AudioSys.sfx('success');
      }
      if (!g.ready) R.goalNotified[key] = false;
    }
  }
  floater(wx, wy, text, color = '#fff4d6', life = 0.9) {
    const R = this.runtime;
    R.floaters.push({ wx, wy, text, color, life, max: life });
    if (R.floaters.length > 40) R.floaters.shift();
  }
  warnOnce(key, cond, text, ico = 'warning') {
    const R = this.runtime;
    if (!R.warn) R.warn = {};
    if (cond && !R.warn[key]) { R.warn[key] = true; this.ui.toast(text, 'gold', ico, 3200); }
    else if (!cond) R.warn[key] = false;
  }
  autoHotbar(id) {
    const def = ITEMS[id]; if (!def || !this.S) return;
    if (def.tool || ['comida', 'bebida', 'medico'].includes(def.cat)) St.hotbarEnsure(this.S, id);
  }
  damageTool(id) {
    const S = this.S; if (!S || !ITEMS[id] || !ITEMS[id].dur) return;
    const max = ITEMS[id].dur;
    const cur = S.toolDur[id] ?? max;
    const next = cur - 1;
    if (next <= 0) {
      delete S.toolDur[id];
      St.invRemove(S, id, 1);
      this.ui.toast(`${ITEMS[id].name} se ha roto`, 'gold', 'craft', 2800);
      AudioSys.sfx('error');
    } else S.toolDur[id] = next;
  }

  // =========================================================================
  // Día, aldeanos y clima
  // =========================================================================
  onNewDay(dayNow) {
    const S = this.S; if (!S) return;
    const R = this.runtime;
    R.lastDay = dayNow;
    S.stats2.days = Math.max(S.stats2.days || 1, dayNow);
    const wth = St.getWeather(S);
    if (wth.rain > 0.45) {
      for (const b of S.buildings) {
        if (b.type === 'parcela' && b.crop && b.crop.wateredDay !== dayNow) {
          b.crop.wateredDay = dayNow;
          b.crop.wateredDays = (b.crop.wateredDays || 0) + 1;
        }
      }
    }
    this.processVillagers(false);
    const d = St.getDayInfo(S);
    this.ui.toast(`Día ${dayNow} · ${d.season}`, 'info', 'sunrise', 3200);
  }
  handleTimeSkip(oldDay) {
    const S = this.S; if (!S) return;
    const day = dayOf(S.time);
    S.stats2.days = Math.max(S.stats2.days || 1, day);
    if (day !== oldDay) this.onNewDay(day); else this.runtime.lastDay = day;
    this.processVillagers(false);
  }
  processVillagers(announce = false) {
    const S = this.S; if (!S) return 0;
    let produced = 0;
    for (const [id, st] of Object.entries(S.npcs)) {
      if (!st || !st.recruited) continue;
      const npc = NPCS[id];
      const job = JOBS[st.job || (npc ? npc.job : null)];
      if (!job) continue;
      if (!st.nextWorkAt || st.nextWorkAt <= 0) { st.nextWorkAt = S.time + 240; continue; }
      let guard = 0;
      while (S.time >= st.nextWorkAt && guard++ < 24) {
        for (const [item, n] of Object.entries(job.out)) {
          if (St.addToStore(S, item, n) > 0) produced += n;
        }
        st.nextWorkAt += 240;
      }
    }
    if (produced > 0 && announce) this.ui.toast(`Los aldeanos han depositado ${produced} objetos en el almacén`, 'info', 'box', 2800);
    return produced;
  }

  // =========================================================================
  // Bucle de mundo: movimiento, supervivencia, animales, edificios
  // =========================================================================
  updateWorld(dt, now) {
    const S = this.S, R = this.runtime, w = this.world;
    if (!S || !w) return;
    S.time += dt * St.MIN_PER_SEC;
    S.stats2.playSec = (S.stats2.playSec || 0) + dt;
    const d = St.getDayInfo(S), wth = St.getWeather(S);
    const dayNow = dayOf(S.time);
    if (dayNow !== R.lastDay) this.onNewDay(dayNow);

    if (wth.type !== R.weatherType) {
      const prev = R.weatherType;
      R.weatherType = wth.type;
      if (wth.type === 'tormenta') this.ui.toast('Se acerca una tormenta: busca refugio', 'gold', 'storm', 3600);
      else if (wth.type === 'lluvia' && prev !== 'tormenta') this.ui.toast('Empieza a llover', 'info', 'rain', 2800);
      else if (wth.type === 'calor') this.ui.toast('Calor intenso: bebe agua con frecuencia', 'gold', 'heat', 3200);
    }

    R.attackCd = Math.max(0, R.attackCd - dt);
    R.attackT = Math.max(0, R.attackT - dt);
    R.flash = Math.max(0, R.flash - dt * 1.8);
    for (let i = R.floaters.length - 1; i >= 0; i--) {
      R.floaters[i].life -= dt;
      if (R.floaters[i].life <= 0) R.floaters.splice(i, 1);
    }

    if (!R.placement && !this.fishing) this.updatePlayerMovement(dt);
    else S.player.moving = false;

    this.updateNearFlags();
    this.updateSurvival(dt, d, wth);
    if (!this.S) return;
    this.updateBuildings(dt, d, wth);
    St.tickPower(S, dt * St.MIN_PER_SEC / 60);
    this.updateAnimals(dt, now);
    this.updateVillagers(dt);
    R.darkness = 0;

    if (!w.isCave && wth.type === 'tormenta') {
      if (R.thunderT === undefined) R.thunderT = 3 + Math.random() * 5;
      R.thunderT -= dt;
      if (R.thunderT <= 0) {
        R.thunderT = 4 + Math.random() * 8;
        R.flash = 1;
        AudioSys.sfx('thunder');
      }
    }

    this.slowTimer -= dt;
    if (this.slowTimer <= 0) {
      this.slowTimer = 0.5;
      this.processVillagers(false);
      this.checkGoals(true);
      AudioSys.setNight(d.night);
      AudioSys.setStorm(!w.isCave && wth.type === 'tormenta' ? 1 : wth.rain * 0.6);
    }

    this.saveTimer += dt;
    if (this.saveTimer >= 20) { this.saveTimer = 0; this.saveGame(true); }
  }

  updateNearFlags() {
    const S = this.S, R = this.runtime, w = this.world;
    if (!S || !w) return;
    let nearFire = false, nearShelter = false;
    if (!w.isCave) {
      for (const b of S.buildings) {
        if (b.island !== w.id) continue;
        if (b.type === 'fogata' && this.distToBuilding(b, S.player.x, S.player.y) <= 2.35) nearFire = true;
        if (b.type === 'refugio' && this.distToBuilding(b, S.player.x, S.player.y) <= 2.5) nearShelter = true;
      }
    }
    R.nearFire = nearFire;
    R.nearShelter = nearShelter;
  }

  updatePlayerMovement(dt) {
    const S = this.S, P = S.player, R = this.runtime, w = this.world;
    let ix = 0, iy = 0;
    const k = this.key(0, 0);
    ix += k.x; iy += k.y;
    if (this.joystick.active) { ix += this.joystick.x; iy += this.joystick.y; }
    let moved = false;
    const len = Math.hypot(ix, iy);
    if (len > 0.12) {
      R.path = null;
      const ux = ix / len, uy = iy / len;
      const sp = 2.9 * Math.min(1, len);
      const nx = P.x + ux * sp * dt;
      if (canStand(w, nx, P.y)) { P.x = nx; moved = true; }
      const ny = P.y + uy * sp * dt;
      if (canStand(w, P.x, ny)) { P.y = ny; moved = true; }
      if (Math.abs(ux) > Math.abs(uy)) P.dir = ux > 0 ? 'right' : 'left';
      else P.dir = uy > 0 ? 'down' : 'up';
      S.stats2.steps = (S.stats2.steps || 0) + sp * dt;
    } else if (R.path && R.path.length) {
      const tgt = R.path[0];
      const dx = tgt.x - P.x, dy = tgt.y - P.y;
      const dd = Math.hypot(dx, dy);
      if (dd < 0.16) {
        R.path.shift();
        if (!R.path.length) R.path = null;
      } else {
        const step = Math.min(dd, 2.9 * dt);
        const vx = dx / dd * step, vy = dy / dd * step;
        let ok = true;
        if (canStand(w, P.x + vx, P.y)) P.x += vx; else ok = false;
        if (canStand(w, P.x, P.y + vy)) P.y += vy; else ok = false;
        if (!ok) R.path = null;
        if (Math.abs(vx) > Math.abs(vy)) P.dir = vx > 0 ? 'right' : 'left';
        else P.dir = vy > 0 ? 'down' : 'up';
        moved = true;
        S.stats2.steps = (S.stats2.steps || 0) + step;
      }
    }
    P.moving = moved;
  }

  updateSurvival(dt, d, wth) {
    const S = this.S, st = S.stats, R = this.runtime, P = S.player, w = this.world;
    if (R.dead) return;
    const inCave = w.isCave;
    const rain = inCave ? 0 : wth.rain * (R.nearShelter ? 0.12 : 1);
    if (rain > 0) st.wet = clamp(st.wet + dt * 0.30 * rain, 0, 1);
    else if (R.nearFire) st.wet = clamp(st.wet - dt * 0.5, 0, 1);
    else st.wet = clamp(st.wet - dt * 0.06, 0, 1);

    st.hydration = clamp(st.hydration - dt * (0.050 + (wth.type === 'calor' ? 0.028 : 0)), 0, 100);
    st.satiety = clamp(st.satiety - dt * (0.060 + (P.moving ? 0.006 : 0)), 0, 100);
    st.energy = clamp(st.energy - dt * (0.020 + (P.moving ? 0.022 : 0)), 0, 100);

    let target;
    if (inCave) target = 58 + (P.torchOn ? 10 : 0) - st.wet * 10;
    else {
      target = wth.type === 'calor' ? 72 : wth.type === 'tormenta' ? 38 : wth.type === 'lluvia' ? 46 : wth.type === 'nublado' ? 62 : 74;
      target -= d.night * 15;
      target -= st.wet * 32;
      if (R.nearFire) target += 44;
      if (R.nearShelter) target += 8;
      if (P.torchOn) target += 4;
    }
    target = clamp(target, 5, 100);
    st.comfort += (target - st.comfort) * Math.min(1, dt * 0.14);

    let moodT = 55 + (st.comfort - 50) * 0.25 + (R.nearFire ? 6 : 0) - st.sick * 24 - st.wet * 8 + (R.nearShelter ? 5 : 0) + (S.quest.intro ? 4 : 0);
    if (inCave) moodT -= 8;
    st.mood = clamp(st.mood + (clamp(moodT, 5, 100) - st.mood) * Math.min(1, dt * 0.06) - dt * 0.004, 0, 100);

    if (st.comfort < 22 && st.wet > 0.45) st.sick = clamp(st.sick + dt * 0.014, 0, 1);
    if (st.sick > 0) {
      st.health = clamp(st.health - dt * 0.045 * st.sick, 0, 100);
      if (st.hydration > 50 && st.satiety > 50 && st.comfort > 40) st.sick = clamp(st.sick - dt * 0.006, 0, 1);
    }
    if (st.hydration <= 0.01) st.health = clamp(st.health - dt * 0.17, 0, 100);
    if (st.satiety <= 0.01) st.health = clamp(st.health - dt * 0.11, 0, 100);
    if (st.energy <= 0.01) st.health = clamp(st.health - dt * 0.035, 0, 100);
    if (st.health > 0 && st.hydration > 30 && st.satiety > 30 && st.energy > 20 && st.sick < 0.25) {
      st.health = clamp(st.health + dt * 0.045, 0, 100);
    }

    this.warnOnce('hydration', st.hydration < 20, 'Tienes mucha sed. Bebe agua segura.', 'water');
    this.warnOnce('satiety', st.satiety < 20, 'Tienes hambre. Come algo para recuperar fuerzas.', 'food');
    this.warnOnce('energy', st.energy < 15, 'Estás agotado. Duerme en un refugio.', 'bolt');
    this.warnOnce('comfort', st.comfort < 24, 'Tienes frío. Acércate a una fogata o refúgiate.', 'temp');
    this.warnOnce('health', st.health < 25, 'Tu salud es crítica. Cúrate con vendas o comida.', 'heart');
    this.warnOnce('sick', st.sick > 0.45, 'Estás enfermo. Toma antibióticos o descansa.', 'warning');

    const low = $('damage-vfx');
    if (low) low.classList.toggle('low', st.health > 0 && st.health < 25);
    if (st.health <= 0) this.die();
  }

  updateBuildings(dt, d, wth) {
    const S = this.S, w = this.world;
    if (!w || w.isCave) return;
    const rain = wth.rain || 0;
    for (const b of S.buildings) {
      if (b.island !== w.id) continue;
      if (b.type === 'colector') {
        if (rain > 0) b.water = Math.min(4, (b.water || 0) + rain * 0.03 * dt);
      } else if (b.type === 'deposito_agua') {
        if (rain > 0) b.water = Math.min(8, (b.water || 0) + rain * 0.022 * dt);
      }
    }
  }

  hurtPlayer(amount, source = '') {
    const S = this.S; if (!S || this.runtime.dead) return;
    const st = S.stats;
    st.health = clamp(st.health - amount, 0, 100);
    this.floater(S.player.x, S.player.y - 0.3, `-${Math.round(amount)}`, '#ff8a78', 0.85);
    const vfx = $('damage-vfx');
    if (vfx) { vfx.classList.add('hit'); setTimeout(() => vfx.classList.remove('hit'), 130); }
    AudioSys.sfx('hurt');
    if (st.health <= 0) this.die(source);
  }

  die(source = '') {
    const S = this.S, R = this.runtime; if (!S || R.dead) return;
    R.dead = true;
    S.stats.health = 0;
    S.stats2.deaths = (S.stats2.deaths || 0) + 1;
    R.path = null;
    const day = dayOf(S.time);
    this.ui.showEnding({
      defeat: true,
      kicker: 'DERROTA · LA ISLA NO PERDONA',
      emblem: 'skull',
      title: 'Te has desmayado',
      text: source === 'jabalí'
        ? 'Un jabalí te embistió cuando estabas demasiado débil. Despiertas horas más tarde, magullado y con la boca seca, pero con una segunda oportunidad.'
        : 'El hambre, la sed o el agotamiento pudieron contigo. Despiertas horas más tarde junto al campamento, con una segunda oportunidad para cuidarte mejor.',
      stats: [[String(day), 'día'], [String(St.myResidents(S)), 'aldea'], [String(Object.keys(S.clues).filter(k => S.clues[k]).length), 'diarios']],
      continueLabel: 'Despertar de nuevo',
      titleLabel: 'Volver al título',
    });
  }

  revive() {
    const S = this.S, R = this.runtime; if (!S) return;
    R.dead = false;
    if (S.player.inCave) this.exitCave(true);
    const oldDay = dayOf(S.time);
    S.time += 8 * 60;
    const st = S.stats;
    st.health = 55; st.hydration = 50; st.satiety = 50; st.energy = 45; st.comfort = 65;
    st.sick = Math.max(0, st.sick - 0.45); st.wet = 0; st.mood = Math.max(st.mood, 45);
    const w = this.world;
    const refuge = S.buildings.find(b => b.island === w.id && b.type === 'refugio');
    let pos = null;
    if (refuge) pos = nearestWalkable(w, refuge.x + refuge.w + 0.5, refuge.y + refuge.h + 0.5, 3);
    if (!pos && w.camp) pos = nearestWalkable(w, w.camp.x, w.camp.y, 6);
    if (!pos) pos = nearestWalkable(w, w.arrival.x, w.arrival.y, 8);
    if (pos) { S.player.x = pos.x; S.player.y = pos.y; }
    R.path = null;
    this.handleTimeSkip(oldDay);
    this.renderer.snapCamera();
    this.ui.toast('Despiertas magullado, pero con otra oportunidad', 'info', 'sunrise', 3600);
    this.afterModalClosed();
    this.saveGame(true);
  }

  // =========================================================================
  // Animales y aldeanos
  // =========================================================================
  spawnAnimals() {
    const R = this.runtime, w = this.world, S = this.S;
    R.animals = [];
    if (!w || !S || w.isCave) return;
    const P = S.player;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const gulls = w.id === 'major_00' ? 5 : 4;
    for (let i = 0; i < gulls; i++) {
      const gx = rnd(6, w.w - 6), gy = rnd(6, w.h - 6);
      R.animals.push({ kind: 'gull', x: gx, y: gy, hp: 1, maxHp: 1, dir: 1, moving: true, timer: 0, ang: rnd(0, 6.28), speed: rnd(1.4, 2.4), hurt: 0, dead: false, deadT: 0, atkCd: 0 });
    }
    const count = w.id === 'major_00' ? 7 : 6;
    for (let i = 0; i < count; i++) {
      let kind = Math.random() < 0.55 ? 'boar' : 'crab';
      let pos = null;
      for (let tries = 0; tries < 120 && !pos; tries++) {
        const tx = 2 + Math.floor(Math.random() * (w.w - 4)), ty = 2 + Math.floor(Math.random() * (w.h - 4));
        const t = tileAt(w, tx, ty);
        if (kind === 'boar' && ![T.GRASS, T.DRY, T.HIGHLAND].includes(t)) { if (tries % 3 === 2) kind = 'crab'; continue; }
        if (kind === 'crab' && t !== T.SAND) { if (tries % 3 === 2) kind = 'boar'; continue; }
        const x = tx + 0.5, y = ty + 0.5;
        if (!canStand(w, x, y)) continue;
        if (dist(x, y, P.x, P.y) < 7) continue;
        if (w.camp && dist(x, y, w.camp.x, w.camp.y) < 5) continue;
        pos = { x, y };
      }
      if (!pos) continue;
      const hp = kind === 'boar' ? 34 : 16;
      R.animals.push({ kind, x: pos.x, y: pos.y, hp, maxHp: hp, dir: Math.random() < 0.5 ? 1 : -1, moving: false, timer: Math.random() * 2, tx: pos.x, ty: pos.y, speed: kind === 'boar' ? 0.75 : 0.9, hurt: 0, dead: false, deadT: 0, atkCd: 0, aggro: false });
    }
  }
  updateAnimals(dt) {
    const R = this.runtime, w = this.world, S = this.S;
    if (!R.animals || !R.animals.length || !w || !S) return;
    const P = S.player;
    for (let i = R.animals.length - 1; i >= 0; i--) {
      const a = R.animals[i];
      if (a.hurt > 0) a.hurt -= dt;
      if (a.atkCd > 0) a.atkCd -= dt;
      if (a.dead) { a.deadT -= dt; if (a.deadT <= 0) R.animals.splice(i, 1); continue; }
      if (a.kind === 'gull') {
        a.x += Math.cos(a.ang) * a.speed * dt; a.y += Math.sin(a.ang) * a.speed * dt;
        if (a.x < 3 || a.y < 3 || a.x > w.w - 3 || a.y > w.h - 3) {
          a.ang += Math.PI * 0.8 + Math.random() * 0.6;
          a.x = clamp(a.x, 3, w.w - 3); a.y = clamp(a.y, 3, w.h - 3);
        }
        if (Math.random() < dt * 0.25) a.ang += (Math.random() - 0.5) * 0.8;
        a.dir = Math.cos(a.ang) >= 0 ? 1 : -1; a.moving = true;
        continue;
      }
      const dx = P.x - a.x, dy = P.y - a.y; const d = Math.hypot(dx, dy);
      let vx = 0, vy = 0, sp = 0;
      if (a.kind === 'boar' && (a.aggro || d < 4.2)) {
        a.aggro = true;
        if (d > 0.85) { sp = 2.05; vx = dx / d; vy = dy / d; }
        if (d < 1.15 && a.atkCd <= 0) { a.atkCd = 1.5; this.hurtPlayer(8, 'jabalí'); }
        if (d > 9) a.aggro = false;
      } else if (a.kind === 'crab' && d < 2.0) {
        sp = 1.7; vx = d > 0.01 ? -dx / d : 1; vy = d > 0.01 ? -dy / d : 0;
      } else {
        a.timer -= dt;
        if (a.timer <= 0) {
          a.timer = 1.6 + Math.random() * 3.2;
          const ang = Math.random() * Math.PI * 2, r = 1 + Math.random() * 3;
          const ntx = a.x + Math.cos(ang) * r, nty = a.y + Math.sin(ang) * r;
          if (canStand(w, ntx, nty)) { a.tx = ntx; a.ty = nty; }
        }
        if (a.tx !== undefined && a.ty !== undefined) {
          const tdx = a.tx - a.x, tdy = a.ty - a.y, td = Math.hypot(tdx, tdy);
          if (td > 0.12) { sp = a.speed; vx = tdx / td; vy = tdy / td; }
        }
      }
      a.moving = sp > 0;
      if (sp > 0) {
        const nx = a.x + vx * sp * dt, ny = a.y + vy * sp * dt;
        if (canStand(w, nx, a.y)) a.x = nx; else a.tx = undefined;
        if (canStand(w, a.x, ny)) a.y = ny; else a.ty = undefined;
        if (Math.abs(vx) > 0.08) a.dir = vx >= 0 ? 1 : -1;
      }
      if (!a.aggro && d > 16) {
        a.timer -= dt * 0.5;
      }
    }
  }
  spawnVillagers() {
    const R = this.runtime, w = this.world, S = this.S;
    R.villagers = [];
    if (!w || !S || w.isCave || w.id !== 'major_00' || !w.camp) return;
    const cx = w.camp.x, cy = w.camp.y;
    for (const [id, st] of Object.entries(S.npcs)) {
      if (!st || !st.recruited || !NPCS[id]) continue;
      let pos = null;
      for (let tries = 0; tries < 40 && !pos; tries++) {
        const tx = Math.round(cx + (Math.random() - 0.5) * 8), ty = Math.round(cy + (Math.random() - 0.5) * 8);
        if (canStand(w, tx + 0.5, ty + 0.5)) pos = { x: tx + 0.5, y: ty + 0.5 };
      }
      if (!pos) pos = nearestWalkable(w, cx, cy, 4) || { x: cx, y: cy };
      R.villagers.push({ npcId: id, x: pos.x, y: pos.y, tx: pos.x, ty: pos.y, dir: 'down', frame: 0, timer: 0.5 + Math.random() * 2.5, moving: false, speed: 0.7 + Math.random() * 0.35 });
    }
  }
  updateVillagers(dt) {
    const R = this.runtime, w = this.world, S = this.S;
    if (!R.villagers || !R.villagers.length || !w || w.isCave || w.id !== 'major_00' || !S) return;
    const cx = w.camp.x, cy = w.camp.y;
    for (const v of R.villagers) {
      v.timer -= dt;
      if (v.timer <= 0) {
        v.timer = 2 + Math.random() * 4;
        const tx = Math.round(cx + (Math.random() - 0.5) * 9) + 0.5, ty = Math.round(cy + (Math.random() - 0.5) * 9) + 0.5;
        if (canStand(w, tx, ty) && dist(tx, ty, cx, cy) < 6.5) { v.tx = tx; v.ty = ty; }
      }
      const dx = v.tx - v.x, dy = v.ty - v.y, dd = Math.hypot(dx, dy);
      if (dd > 0.12) {
        const step = Math.min(dd, v.speed * dt);
        const nx = v.x + dx / dd * step, ny = v.y + dy / dd * step;
        let moved = false;
        if (canStand(w, nx, v.y)) { v.x = nx; moved = true; }
        if (canStand(w, v.x, ny)) { v.y = ny; moved = true; }
        v.moving = moved;
        if (Math.abs(dx) > Math.abs(dy)) v.dir = dx > 0 ? 'right' : 'left';
        else v.dir = dy > 0 ? 'down' : 'up';
        v.frame = Math.floor((S.time + v.x * 3) * 0.12) % 2;
      } else { v.moving = false; v.frame = 0; }
    }
  }

  // =========================================================================
  // Interacción contextual
  // =========================================================================
  nodeActionInfo(node) {
    const info = NODE_INFO[node.kind] || ['Recolectar', 'Recoger'];
    const need = NODE_TOOL[node.kind];
    const selected = this.S.selected && ITEMS[this.S.selected] && ITEMS[this.S.selected].tool === need;
    if (NODE_REQUIRED_TOOL.has(node.kind) && !selected) {
      return { short: info[1], prompt: `${info[0]} · necesitas un pico seleccionado`, icon: 'i-hand', enabled: false, reason: 'Selecciona un pico de piedra en la mochila para extraerlo' };
    }
    return { short: info[1], prompt: info[0] + (selected ? ' · herramienta lista' : ''), icon: 'i-hand', enabled: true };
  }
  buildingAction(b) {
    const S = this.S, today = dayOf(S.time);
    switch (b.type) {
      case 'refugio': return { short: 'Dormir', prompt: 'Dormir en el refugio hasta el amanecer', icon: 'i-star', enabled: true };
      case 'fogata': return { short: 'Cocinar', prompt: 'Cocinar, hervir agua y fabricar en la fogata', icon: 'i-fire', enabled: true };
      case 'banco_trabajo': return { short: 'Fabricar', prompt: 'Usar el banco de trabajo', icon: 'i-craft', enabled: true };
      case 'horno': return { short: 'Fundir', prompt: 'Usar el horno', icon: 'i-fire', enabled: true };
      case 'telar': return { short: 'Tejer', prompt: 'Usar el telar', icon: 'i-craft', enabled: true };
      case 'colector': {
        const n = Math.floor(b.water || 0);
        if (n >= 1) return { short: 'Recoger', prompt: `Recoger ${n} agua bruta del colector`, icon: 'i-drop-plus', enabled: true };
        return { short: 'Vacío', prompt: 'El colector se llena cuando llueve', icon: 'i-drop-plus', enabled: false, reason: 'El colector aún no ha recogido agua de lluvia' };
      }
      case 'deposito_agua': {
        const n = Math.floor(b.water || 0);
        if (n >= 1) return { short: 'Recoger', prompt: `Llenar ${n} agua bruta del depósito`, icon: 'i-drop-plus', enabled: true };
        return { short: 'Vacío', prompt: 'El depósito se llena con la lluvia', icon: 'i-drop-plus', enabled: false, reason: 'El depósito aún está vacío' };
      }
      case 'parcela': {
        if (!b.crop) {
          const seed = this.findSeed();
          if (seed) return { short: 'Plantar', prompt: `Plantar ${CROPS[seed.type].name.toLowerCase()} (${CROPS[seed.type].days} días)`, icon: 'i-hand', enabled: true };
          return { short: 'Plantar', prompt: 'Necesitas semillas para sembrar', icon: 'i-hand', enabled: false, reason: 'Consigue semillas cosechando plantas silvestres' };
        }
        const info = St.getCropInfo(S, b);
        if (!info) return { short: 'Parcela', prompt: 'Parcela vacía', icon: 'i-hand', enabled: false };
        if (info.mature) return { short: 'Cosechar', prompt: `Cosechar ${info.name.toLowerCase()} madura`, icon: 'i-hand', enabled: true };
        if (info.watered) return { short: 'Regado', prompt: `${info.name} · regado hoy (${info.wateredDays}/${info.days} días)`, icon: 'i-drop-plus', enabled: false, reason: 'Ya está regado hoy; vuelve mañana' };
        if (St.invCount(S, 'raw_water') > 0 || St.invCount(S, 'fresh_water') > 0) {
          return { short: 'Regar', prompt: `Regar ${info.name.toLowerCase()} (${info.wateredDays}/${info.days} días)`, icon: 'i-drop-plus', enabled: true };
        }
        return { short: 'Regar', prompt: 'Necesitas agua para regar el cultivo', icon: 'i-drop-plus', enabled: false, reason: 'Consigue agua bruta o segura para regar' };
      }
      case 'baul': return { short: 'Almacén', prompt: 'Abrir el almacén del campamento', icon: 'i-bag', enabled: true };
      case 'muelle': return { short: 'Zarpar', prompt: 'Abrir la carta náutica desde el muelle', icon: 'i-map', enabled: true };
      case 'panel_solar': case 'bateria': case 'lampara':
        return { short: 'Revisar', prompt: 'Revisar la red eléctrica del campamento', icon: 'i-compass', enabled: true };
      default: return { short: 'Usar', prompt: `Usar ${BUILDINGS[b.type]?.name || b.type}`, icon: 'i-hand', enabled: true };
    }
  }
  poiActionInfo(poi) {
    const S = this.S, st = S.poi[poi.id] || {};
    switch (poi.type) {
      case 'diary': {
        const clue = CLUES[poi.clueId];
        if (st.read || (clue && S.clues[clue.id])) return { short: 'Releer', prompt: 'Releer diario en el cuaderno', icon: 'i-book', enabled: true };
        return { short: 'Leer', prompt: `Leer ${POI_LABEL(poi.type).toLowerCase()}`, icon: 'i-book', enabled: true };
      }
      case 'npc': {
        const npc = NPCS[poi.npcId];
        return { short: 'Hablar', prompt: npc ? `Hablar con ${npc.name} (${npc.role})` : 'Hablar con el superviviente', icon: 'i-smile', enabled: true };
      }
      case 'wreck': case 'ruin': case 'tidewreck': {
        if (st.looted) return { short: 'Saqueado', prompt: `${POI_LABEL(poi.type)} · ya saqueado`, icon: 'i-bag', enabled: false, reason: 'Ya has saqueado este lugar' };
        return { short: 'Saquear', prompt: `Saquear ${POI_LABEL(poi.type).toLowerCase()}`, icon: 'i-bag', enabled: true };
      }
      case 'cave': return { short: 'Entrar', prompt: `Entrar en ${POI_LABEL(poi.type).toLowerCase()}`, icon: 'i-compass', enabled: true };
      case 'cave_exit': return { short: 'Salir', prompt: 'Salir a la superficie', icon: 'i-compass', enabled: true };
      case 'chest': {
        const island = this.world.islandId || S.player.caveIsland || S.player.island;
        if (S.caveChests[island]) return { short: 'Vacío', prompt: 'El cofre del fondo ya está vacío', icon: 'i-bag', enabled: false, reason: 'Ya abriste este cofre' };
        return { short: 'Abrir', prompt: 'Abrir el cofre del fondo de la cueva', icon: 'i-bag', enabled: true };
      }
      case 'port': return { short: 'Zarpar', prompt: 'Abrir la carta náutica y zarpar', icon: 'i-map', enabled: true };
      case 'tower': case 'station': case 'buoy': {
        if (st.repaired) return { short: 'Sintonizar', prompt: `${POI_LABEL(poi.type)} reparada · sintonizar la radio`, icon: 'i-compass', enabled: true };
        const rk = poi.type === 'tower' ? 'tower' : poi.type === 'buoy' ? 'buoy' : 'station';
        const cost = St.REPAIR_COSTS[rk];
        const afford = St.canAfford(S, cost);
        if (afford) return { short: 'Reparar', prompt: `Reparar ${POI_LABEL(poi.type).toLowerCase()}`, icon: 'i-craft', enabled: true };
        const missing = Object.entries(cost).filter(([id, n]) => St.invCount(S, id) < n).map(([id, n]) => `${ITEMS[id].name} ${St.invCount(S, id)}/${n}`).join(', ');
        return { short: 'Reparar', prompt: `Reparar ${POI_LABEL(poi.type).toLowerCase()} · faltan: ${missing}`, icon: 'i-craft', enabled: false, reason: `Faltan materiales: ${missing}` };
      }
      default: return { short: 'Examinar', prompt: POI_LABEL(poi.type), icon: 'i-hand', enabled: true };
    }
  }
  nearWater() {
    const w = this.world, P = this.S?.player; if (!w || !P) return false;
    const ptx = Math.floor(P.x), pty = Math.floor(P.y);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const tx = ptx + dx, ty = pty + dy;
      const t = tileAt(w, tx, ty);
      if (t === T.WATER || t === T.SHALLOW || t === T.DEEP || t === T.CAVE_WATER) {
        if (Math.hypot(tx + 0.5 - P.x, ty + 0.5 - P.y) <= 2.25) return true;
      }
    }
    return false;
  }
  updateInteractions() {
    const S = this.S, R = this.runtime, w = this.world, P = S?.player;
    if (!S || !w || !P) return;
    if (this.fishing) { R.interact = null; return; }
    if (R.placement) {
      R.interact = null;
      this.ui.setPrompt('Toca el terreno para colocarla y pulsa Colocar');
      this.ui.setAction('Colocar', 'i-build', R.placeInfo?.valid !== false);
      return;
    }
    let best = null, bestScore = 1e9;
    const consider = (score, it) => { if (score < bestScore) { bestScore = score; best = it; } };

    for (const n of nodesNear(w, P.x, P.y, 2.1)) {
      const until = S.depleted[w.id + '|' + n.id] || 0;
      if (S.time < until) continue;
      const d = dist(n.x, n.y, P.x, P.y);
      if (d > 1.9) continue;
      const info = this.nodeActionInfo(n);
      consider(d + 0.55, { type: 'node', node: n, ...info, hx: n.tx, hy: n.ty });
    }
    for (const b of S.buildings) {
      if (b.island !== w.id) continue;
      const d = this.distToBuilding(b, P.x, P.y);
      if (d > 1.75) continue;
      const info = this.buildingAction(b);
      consider(d - 0.35, {
        type: 'building', building: b, ...info,
        hx: clamp(b.x + Math.floor(b.w / 2), 0, w.w - 1),
        hy: clamp(b.y + Math.floor(b.h / 2), 0, w.h - 1),
      });
    }
    for (const poi of w.pois) {
      const radius = poi.type === 'diary' ? 1.75 : poi.type === 'npc' ? 2.1 : poi.type === 'port' || poi.type === 'cave_exit' ? 1.9
        : poi.type === 'chest' ? 1.8 : poi.type === 'tidewreck' ? 2.9 : poi.type === 'cave' ? 2.35 : 2.7;
      const d = dist(poi.x, poi.y, P.x, P.y);
      if (d > radius) continue;
      if (poi.type === 'npc' && S.npcs[poi.npcId]?.recruited) continue;
      const info = this.poiActionInfo(poi);
      consider(d - 0.45, { type: 'poi', poi, ...info, hx: poi.tx, hy: poi.ty });
    }
    const nearW = this.nearWater();
    if ((!best || bestScore > 1.85) && St.invCount(S, 'fishing_rod') > 0 && nearW) {
      consider(2.1, { type: 'fish', short: 'Pescar', prompt: 'Lanzar el sedal y pescar en la orilla', icon: 'i-hand', enabled: true });
    }
    if (nearW && !w.isCave && (!best || bestScore > 1.95)) {
      consider(2.35, { type: 'saltwater', short: 'Agua salada', prompt: 'Llenar agua salada en la orilla', icon: 'i-drop-plus', enabled: true });
    }
    if (best) {
      R.interact = best;
      this.ui.setPrompt(best.prompt);
      this.ui.setAction(best.short, best.icon, best.enabled);
    } else {
      R.interact = null;
      this.ui.setPrompt('Explora la isla');
      this.ui.setAction('Acción', 'i-hand', false);
    }
  }
  doAction() {
    if (this.mode !== 'playing' || !this.S || this.isPaused()) return;
    if (this.runtime.placement) { this.confirmPlacement(); return; }
    if (this.fishing) return;
    const it = this.runtime.interact;
    if (!it) return;
    if (!it.enabled) {
      this.ui.toast(it.reason || 'No puedes hacer eso ahora', 'error', 'warning', 2400);
      AudioSys.sfx('error');
      return;
    }
    if (it.type === 'node') this.gatherNode(it.node);
    else if (it.type === 'building') this.useBuilding(it.building);
    else if (it.type === 'poi') this.usePOI(it.poi);
    else if (it.type === 'fish') this.startFishing();
    else if (it.type === 'saltwater') this.collectSaltWater();
  }
  collectSaltWater() {
    const S = this.S; if (!S) return;
    if (S.player.inCave) return;
    St.invAdd(S, 'salt_water', 1); this.autoHotbar('salt_water');
    S.stats2.gathered = (S.stats2.gathered || 0) + 1;
    AudioSys.sfx('splash');
    this.floater(S.player.x, S.player.y - 0.3, '+1 Agua salada', '#8fd4ff', 0.9);
    this.ui.toast('Llenas una botella de agua salada. Hiérvela en la fogata para obtener sal.', 'info', 'water', 2800);
    this.ui.updateHUD(true);
  }
  doAttack() {
    if (!this.canOpenUI() || !this.S || this.runtime.placement) return;
    const R = this.runtime; if (R.attackCd > 0) return;
    R.attackCd = 0.42; R.attackT = 0.26;
    const S = this.S, P = S.player, w = this.world;
    const sel = S.selected && ITEMS[S.selected];
    let bonus = 0;
    if (sel && sel.tool === 'knife') bonus = 10; else if (sel && sel.tool === 'axe') bonus = 8; else if (sel && sel.tool === 'pick') bonus = 6;
    let target = null, bestD = 1.65;
    for (const a of R.animals || []) {
      if (a.dead || a.kind === 'gull') continue;
      const d = dist(a.x, a.y, P.x, P.y);
      if (d < bestD) { bestD = d; target = a; }
    }
    if (!target) { if (sel && sel.tool) this.damageTool(S.selected); return; }
    const dmg = 9 + bonus;
    target.hp -= dmg; target.hurt = 0.3;
    if (target.kind === 'boar') target.aggro = true;
    if (Math.abs(target.x - P.x) > Math.abs(target.y - P.y)) P.dir = target.x > P.x ? 'right' : 'left';
    else P.dir = target.y > P.y ? 'down' : 'up';
    this.floater(target.x, target.y - 0.3, `-${dmg}`, '#ffd166', 0.7);
    AudioSys.sfx('hit');
    if (sel && sel.tool) this.damageTool(S.selected);
    if (target.hp <= 0) {
      target.dead = true; target.deadT = 2.6;
      const drops = target.kind === 'boar' ? { raw_meat: 2 } : { raw_fish: 1 };
      const parts = [];
      for (const [id, n] of Object.entries(drops)) {
        St.invAdd(S, id, n); this.autoHotbar(id);
        parts.push(`+${n} ${ITEMS[id].name}`);
      }
      this.floater(target.x, target.y - 0.5, parts.join(' · '), '#ffe9a8', 1.1);
      AudioSys.sfx('collect');
      this.ui.updateHUD(true);
    }
  }
  toggleTorch() {
    const S = this.S; if (!S) return;
    if (St.invCount(S, 'torch') < 1) { this.ui.toast('Necesitas una antorcha para iluminar', 'error', 'fire', 2400); return; }
    S.player.torchOn = !S.player.torchOn;
    AudioSys.sfx(S.player.torchOn ? 'collect' : 'click');
    this.ui.toast(S.player.torchOn ? 'Antorcha encendida' : 'Antorcha apagada', 'info', 'fire', 1600);
    this.ui.updateHUD(true);
  }

  // =========================================================================
  // Recolección, POIs, construcciones y NPC
  // =========================================================================
  gatherNode(node) {
    const S = this.S, w = this.world;
    const dkey = w.id + '|' + node.id;
    if (S.time < (S.depleted[dkey] || 0)) return;
    const drops = { ...(NODE_DROPS[node.kind] || {}) };
    const tool = NODE_TOOL[node.kind];
    const selected = S.selected && ITEMS[S.selected] && ITEMS[S.selected].tool === tool;
    if (NODE_REQUIRED_TOOL.has(node.kind) && !selected) {
      this.ui.toast('Necesitas seleccionar un pico de piedra', 'error', 'hammer', 2600);
      return;
    }
    const ids = Object.keys(drops);
    if (selected && ids.length) drops[ids[0]] += 1;
    if (node.kind === 'herb_patch' && Math.random() < 0.35) drops.seed_hierba = (drops.seed_hierba || 0) + 1;
    const parts = [];
    let total = 0;
    for (const [id, n] of Object.entries(drops)) {
      if (!ITEMS[id] || n <= 0) continue;
      St.invAdd(S, id, n); total += n; this.autoHotbar(id);
      parts.push(`+${n} ${ITEMS[id].name}`);
    }
    if (selected) this.damageTool(S.selected);
    S.depleted[dkey] = S.time + St.regrowMinutes(node.kind);
    node.depleted = true;
    S.stats2.gathered = (S.stats2.gathered || 0) + total;
    if (node.kind === 'ore_rock' || node.kind === 'cave_crystal') this.addEvent('ore_mined');
    const sfx = ['tree', 'palm', 'dry_tree'].includes(node.kind) ? 'chop'
      : ['boulder', 'ore_rock', 'clay_pit', 'cave_crystal'].includes(node.kind) ? 'mine' : 'collect';
    AudioSys.sfx(sfx);
    this.floater(node.x, node.y, parts.slice(0, 2).join(' · '), '#ffe9a8', 1.0);
    this.ui.updateHUD(true);
    this.checkGoals();
  }
  readDiary(poi, st) {
    const S = this.S;
    const clue = CLUES[poi.clueId];
    if (!clue) return;
    if (S.clues[clue.id]) {
      this.ui.openModal('journal', { tab: 'diarios', clue: clue.id });
      AudioSys.sfx('open');
      return;
    }
    S.clues[clue.id] = true;
    st.read = true; st.opened = true;
    S.stats2.clues = Object.keys(S.clues).filter(k => S.clues[k]).length;
    AudioSys.sfx('page');
    this.ui.showStory({
      kicker: `DIARIO DE CAMPO · ${clue.date.toUpperCase()}`,
      title: clue.title,
      html: `<p class="story-hint">Escrito por ${esc(clue.author)}</p><p>${esc(clue.text)}</p>`,
      button: 'Guardar en el cuaderno',
    }, () => {
      this.afterModalClosed();
      this.ui.toast('Diario añadido al cuaderno de bitácora', 'success', 'book', 3200);
      this.checkGoals();
      this.saveGame(true);
    });
  }
  lootPoi(poi, st) {
    const S = this.S, w = this.world;
    if (st.looted) { this.ui.toast('Ya has saqueado este lugar', 'info', 'box', 2200); return; }
    const loot = LOOT_POIS[poi.id] || [{ id: 'scrap', n: 1 }, { id: 'cloth', n: 1 }];
    const parts = []; let total = 0;
    for (const it of loot) {
      if (!ITEMS[it.id] || !it.n) continue;
      St.invAdd(S, it.id, it.n); total += it.n; this.autoHotbar(it.id);
      parts.push(`+${it.n} ${ITEMS[it.id].name}`);
    }
    st.looted = true; st.used = true; st.opened = true;
    S.stats2.looted = (S.stats2.looted || 0) + 1;
    let gotFragment = false;
    if (St.FRAGMENT_POIS.has(poi.id) && !S.fragments[poi.id]) {
      S.fragments[poi.id] = true;
      S.stats2.fragments = (S.stats2.fragments || 0) + 1;
      gotFragment = true;
      this.addEvent('map_fragment');
    }
    AudioSys.sfx('collect');
    this.floater(poi.x, poi.y - 0.5, parts.slice(0, 2).join(' · '), '#ffe9a8', 1.2);
    this.ui.toast(`Saqueas ${POI_LABEL(poi.type).toLowerCase()}: ${parts.join(', ')}`, 'success', 'box', 3600);
    if (gotFragment) this.ui.toast('Fragmento de carta náutica archivado en el diario', 'success', 'map', 4200);
    if (w.id === 'major_00' && poi.id === 'wreck_01') S.quest.intro = true;
    this.ui.updateHUD(true);
    this.checkGoals();
  }
  usePOI(poi) {
    const S = this.S, st = S.poi[poi.id] || (S.poi[poi.id] = {});
    switch (poi.type) {
      case 'diary': this.readDiary(poi, st); break;
      case 'npc': {
        if (!S.npcs[poi.npcId]) S.npcs[poi.npcId] = { recruited: false, job: NPCS[poi.npcId]?.job || null, met: false, nextWorkAt: 0 };
        S.npcs[poi.npcId].met = true;
        AudioSys.sfx('open');
        this.ui.openModal('npc', { npcId: poi.npcId });
        break;
      }
      case 'wreck': case 'ruin': case 'tidewreck': this.lootPoi(poi, st); break;
      case 'cave': this.enterCave(); break;
      case 'cave_exit': this.exitCave(); break;
      case 'chest': this.openCaveChest(); break;
      case 'port': this.openTool('map'); break;
      case 'tower': case 'station': case 'buoy': {
        if (st.repaired) { AudioSys.sfx('open'); this.ui.openModal('journal', { tab: 'radio' }); break; }
        const rk = poi.type === 'tower' ? 'tower' : poi.type === 'buoy' ? 'buoy' : 'station';
        const cost = St.REPAIR_COSTS[rk];
        if (!St.canAfford(S, cost)) {
          this.ui.toast('Faltan materiales para repararla', 'error', 'warning', 2600);
          AudioSys.sfx('error');
          break;
        }
        St.payCost(S, cost);
        st.repaired = true; st.repairedAt = S.time;
        S.stats2.repairs = (S.stats2.repairs || 0) + 1;
        this.addEvent('station_repaired');
        const repairs = St.STATION_POIS.filter(id => S.poi[id]?.repaired).length + (S.poi.tower_01?.repaired ? 1 : 0) + (S.poi.buoy_01?.repaired ? 1 : 0);
        if (repairs > (S.radio || 0)) {
          S.radio = Math.min(RADIO_SIGNALS.length, repairs);
          this.ui.toast(`Nueva señal de radio sintonizada (${S.radio}/${RADIO_SIGNALS.length})`, 'success', 'radio', 4200);
        } else {
          this.ui.toast(`${POI_LABEL(poi.type)} reparada`, 'success', 'radio', 3200);
        }
        AudioSys.sfx('unlock');
        this.floater(poi.x, poi.y - 0.8, '¡Reparada!', '#8ff0c0', 1.3);
        this.ui.updateHUD(true);
        this.checkGoals();
        break;
      }
    }
  }
  openCaveChest() {
    const S = this.S, w = this.world;
    const island = w.islandId || S.player.caveIsland || S.player.island;
    if (S.caveChests[island]) { this.ui.toast('El cofre ya está vacío', 'info', 'box', 2000); return; }
    S.caveChests[island] = true;
    S.visitedCaves[island] = true;
    for (const [id, n] of Object.entries({ scrap: 2, battery: 1, medicine: 1, pearl: 1, cloth: 2 })) {
      St.invAdd(S, id, n); this.autoHotbar(id);
    }
    S.clues.c8 = true;
    S.stats2.clues = Object.keys(S.clues).filter(k => S.clues[k]).length;
    AudioSys.sfx('unlock');
    const clue = CLUES.c8;
    this.ui.showStory({
      kicker: 'COFRE DEL FONDO DE LA CUEVA',
      title: 'El cuaderno de Elena',
      html: `<p>Entre cristales y viejas herramientas encuentras un cofre del <b>Estrella del Sur</b>: chatarra, una batería, antibióticos, una perla negra y un cuaderno de campo.</p><p class="story-hint">Escrito por ${esc(clue.author)}</p><p>${esc(clue.text)}</p>`,
      button: 'Guardar el cuaderno',
    }, () => {
      this.afterModalClosed();
      this.ui.toast('Objetos del cofre guardados en la mochila', 'success', 'box', 3200);
      this.checkGoals();
      this.saveGame(true);
    });
  }
  sleepNow() {
    const S = this.S; if (!S) return;
    const oldDay = dayOf(S.time);
    S.time = oldDay * 1440 + 360; // siguiente amanecer a las 06:00
    const st = S.stats, bonus = St.knowledgeProgress(S, 'refugio_reforzado').unlocked ? 10 : 0;
    st.energy = clamp(st.energy + 70 + bonus, 0, 100);
    st.health = clamp(st.health + 18, 0, 100);
    st.mood = clamp(st.mood + 12, 0, 100);
    st.comfort = 82;
    st.wet = 0;
    st.sick = Math.max(0, st.sick - 0.22);
    st.satiety = clamp(st.satiety - 16, 0, 100);
    st.hydration = clamp(st.hydration - 12, 0, 100);
    this.runtime.path = null;
    AudioSys.sfx('sleep');
    this.handleTimeSkip(oldDay);
    this.ui.fade(true);
    setTimeout(() => { this.ui.fade(false); }, 280);
    this.ui.toast('Duermes hasta el amanecer y recuperas energías', 'success', 'sunrise', 3400);
    this.ui.updateHUD(true);
    this.saveGame(true);
  }
  findSeed() {
    const S = this.S;
    for (const type of ['yuca', 'maiz', 'calabaza', 'hierba']) {
      const seed = CROPS[type]?.seed;
      if (seed && St.invCount(S, seed) > 0) return { type, seed };
    }
    return null;
  }
  useBuilding(b) {
    const S = this.S;
    switch (b.type) {
      case 'refugio': this.sleepNow(); break;
      case 'fogata': AudioSys.sfx('open'); this.ui.openModal('craft', { tab: 'fogata' }); break;
      case 'banco_trabajo': AudioSys.sfx('open'); this.ui.openModal('craft', { tab: 'banco' }); break;
      case 'horno': AudioSys.sfx('open'); this.ui.openModal('craft', { tab: 'horno' }); break;
      case 'telar': AudioSys.sfx('open'); this.ui.openModal('craft', { tab: 'telar' }); break;
      case 'colector': case 'deposito_agua': {
        const n = Math.floor(b.water || 0);
        if (n < 1) { this.ui.toast('Está vacío; se llena cuando llueve', 'info', 'water', 2200); break; }
        b.water = Math.max(0, (b.water || 0) - n);
        St.invAdd(S, 'raw_water', n); this.autoHotbar('raw_water');
        AudioSys.sfx('collect');
        this.floater(b.x + 0.5, b.y, `+${n} Agua bruta`, '#8fd4ff', 1.0);
        this.ui.toast(`Recoges ${n} agua bruta`, 'info', 'water', 2200);
        this.ui.updateHUD(true);
        break;
      }
      case 'parcela': {
        const today = dayOf(S.time);
        if (!b.crop) {
          const seed = this.findSeed();
          if (!seed) { this.ui.toast('Necesitas semillas para sembrar', 'error', 'grow', 2400); break; }
          St.invRemove(S, seed.seed, 1);
          b.crop = { type: seed.type, wateredDays: 0, wateredDay: 0 };
          S.stats2.planted = (S.stats2.planted || 0) + 1;
          this.addEvent('crop_planted');
          AudioSys.sfx('collect');
          this.floater(b.x + 0.5, b.y, `+${CROPS[seed.type].name}`, '#9bf0b0', 1.0);
          this.ui.toast(`Plantas ${CROPS[seed.type].name.toLowerCase()} en la parcela`, 'success', 'grow', 2400);
        } else {
          const def = CROPS[b.crop.type];
          const info = St.getCropInfo(S, b);
          if (!def || !info) { b.crop = null; break; }
          if (info.mature) {
            const bonus = St.knowledgeProgress(S, 'semillero').unlocked ? 1 : 0;
            const parts = [];
            let first = true;
            for (const [id, n] of Object.entries(def.yield)) {
              const qty = n + (first ? bonus : 0); first = false;
              St.invAdd(S, id, qty); this.autoHotbar(id);
              parts.push(`+${qty} ${ITEMS[id].name}`);
            }
            if (def.seedBack) {
              St.invAdd(S, def.seed, def.seedBack);
              parts.push(`+${def.seedBack} ${ITEMS[def.seed].name}`);
            }
            b.crop = null;
            S.stats2.harvested = (S.stats2.harvested || 0) + 1;
            this.addEvent('crop_harvested');
            AudioSys.sfx('collect');
            this.floater(b.x + 0.5, b.y, parts.slice(0, 2).join(' · '), '#ffe9a8', 1.1);
            this.ui.toast(`Cosechas ${def.name.toLowerCase()}: ${parts.join(', ')}`, 'success', 'grow', 3200);
            this.checkGoals();
          } else if (info.watered) {
            this.ui.toast('Ya está regado hoy; vuelve mañana', 'info', 'water', 2000);
          } else {
            const waterId = St.invCount(S, 'raw_water') > 0 ? 'raw_water' : (St.invCount(S, 'fresh_water') > 0 ? 'fresh_water' : null);
            if (!waterId) { this.ui.toast('Necesitas agua para regar', 'error', 'water', 2400); break; }
            St.invRemove(S, waterId, 1);
            b.crop.wateredDay = today;
            b.crop.wateredDays = (b.crop.wateredDays || 0) + 1;
            this.addEvent('crop_watered');
            AudioSys.sfx('splash');
            this.floater(b.x + 0.5, b.y, 'Regada', '#8fd4ff', 0.9);
            this.ui.toast(`${def.name} regada (${b.crop.wateredDays}/${def.days} días)`, 'info', 'water', 2200);
          }
        }
        this.ui.updateHUD(true);
        break;
      }
      case 'baul': AudioSys.sfx('open'); this.ui.openModal('inventory'); break;
      case 'muelle': this.openTool('map'); break;
      case 'panel_solar': case 'bateria': case 'lampara': {
        const p = St.getPower(S);
        this.addEvent('grid_checked');
        this.ui.toast(`Red: ${p.solarW} W solares · batería ${Math.round(p.wh)}/${p.cap} Wh · ${p.powered ? 'con corriente' : 'sin batería'}`, 'info', 'bolt', 3600);
        AudioSys.sfx('click');
        break;
      }
    }
  }

  // =========================================================================
  // Cuevas, viajes, velero y reparaciones
  // =========================================================================
  enterCave() {
    const S = this.S; if (!S || S.player.inCave) return;
    const island = S.player.island;
    S.player.surface = { x: S.player.x, y: S.player.y };
    S.player.inCave = true;
    S.player.caveIsland = island;
    S.visitedCaves[island] = true;
    this.world = this.getWorld(island, true);
    const w = this.world;
    const nw = nearestWalkable(w, w.entry.x, w.entry.y, 5) || w.entry;
    S.player.x = nw.x; S.player.y = nw.y; S.player.dir = 'down';
    this.runtime.path = null; this.runtime.animals = []; this.runtime.villagers = []; this.runtime.interact = null;
    this.syncWorldState();
    this.renderer.snapCamera();
    AudioSys.sfx('open');
    this.ui.fade(true); setTimeout(() => this.ui.fade(false), 260);
    this.ui.showArrival('BAJO TIERRA', POI_NAMES.cave, `${ISLANDS[island].name} · enciende una antorcha con R`);
    this.ui.toast('Usa una antorcha (R) para iluminar la cueva', 'info', 'fire', 4000);
    this.saveGame(true);
  }
  exitCave(silent = false) {
    const S = this.S; if (!S) return;
    const island = S.player.caveIsland || S.player.island;
    S.player.inCave = false;
    S.player.caveIsland = null;
    this.world = this.getWorld(island, false);
    const w = this.world;
    let pos = null;
    if (S.player.surface && canStand(w, S.player.surface.x, S.player.surface.y)) pos = S.player.surface;
    if (!pos) {
      const cave = w.pois.find(p => p.type === 'cave');
      if (cave) { const nw = nearestWalkable(w, cave.x, cave.y, 4); if (nw) pos = { x: nw.x, y: nw.y }; }
    }
    if (!pos) { const nw = nearestWalkable(w, w.arrival.x, w.arrival.y, 8); if (nw) pos = { x: nw.x, y: nw.y }; }
    if (pos) { S.player.x = pos.x; S.player.y = pos.y; }
    delete S.player.surface;
    this.runtime.path = null; this.runtime.villagers = []; this.runtime.interact = null;
    this.spawnAnimals();
    this.spawnVillagers();
    this.renderer.snapCamera();
    if (!silent) {
      AudioSys.sfx('close');
      this.ui.toast('Vuelves a la superficie', 'info', 'sun', 2400);
    }
    this.saveGame(true);
  }
  repairBoat() {
    const S = this.S; if (!S || S.boat.repaired) return;
    if (!St.canAfford(S, St.BOAT_COST)) { this.ui.toast('Faltan materiales para reparar el velero', 'error', 'boat', 2600); AudioSys.sfx('error'); return; }
    St.payCost(S, St.BOAT_COST);
    S.boat.repaired = true;
    S.stats2.repairs = (S.stats2.repairs || 0) + 1;
    AudioSys.sfx('success');
    this.ui.toast('El velero Estrella del Sur está listo para zarpar', 'success', 'boat', 4200);
    this.ui.updateHUD(true);
    this.checkGoals();
  }
  travelTo(id) {
    const S = this.S; if (!S) return;
    const def = ISLANDS[id];
    if (!def || id === S.player.island) return;
    if (this.world?.isCave) { this.ui.toast('Vuelve a la superficie para zarpar', 'error', 'boat', 2400); return; }
    if (!S.boat.repaired) { this.ui.toast('El velero está averiado', 'error', 'boat', 2400); return; }
    const need = this.travelWaterNeed(def.sectors);
    if (St.invCount(S, 'fresh_water') < need) { this.ui.toast(`Necesitas ${need} aguas seguras para la travesía`, 'error', 'water', 2800); return; }
    St.invRemove(S, 'fresh_water', need);
    const oldDay = dayOf(S.time);
    S.time += def.sectors * 2 * 60;
    S.player.island = id;
    S.player.inCave = false; S.player.caveIsland = null;
    delete S.player.surface;
    S.visited[id] = true; S.discovered[id] = true;
    this.world = this.getWorld(id, false);
    const nw = nearestWalkable(this.world, this.world.arrival.x, this.world.arrival.y, 8) || { x: this.world.arrival.x, y: this.world.arrival.y };
    S.player.x = nw.x; S.player.y = nw.y; S.player.dir = 'down';
    this.runtime.path = null; this.runtime.animals = []; this.runtime.villagers = []; this.runtime.interact = null;
    this.syncWorldState();
    this.spawnAnimals();
    this.spawnVillagers();
    this.runtime.weatherType = St.getWeather(S).type;
    this.renderer.snapCamera();
    S.stats2.sailed = (S.stats2.sailed || 0) + 1;
    this.addEvent('voyage');
    AudioSys.sfx('sail');
    this.ui.closeModal();
    this.ui.fade(true);
    setTimeout(() => {
      this.ui.fade(false);
      this.ui.showArrival('NUEVO DESTINO', def.name, def.temp);
    }, 320);
    this.handleTimeSkip(oldDay);
    this.ui.toast(`${def.name} descubierta · Día ${dayOf(S.time)}`, 'success', 'compass', 3400);
    this.ui.updateHUD(true);
    this.checkGoals();
    this.saveGame(true);
  }

  // =========================================================================
  // Fabricación, objetos, almacén y NPC
  // =========================================================================
  craftRecipe(id) {
    const S = this.S; if (!S) return;
    const r = RECIPES[id]; if (!r) return;
    const near = this.getStationsNear();
    const c = St.canCraftRecipe(S, id, near);
    if (!c.ok) { this.ui.toast(c.reason || 'No puedes fabricarlo', 'error', 'warning', 2400); AudioSys.sfx('error'); return; }
    St.payCost(S, r.inputs);
    const inputs = Object.entries(r.inputs).map(([k, n]) => `${n} ${ITEMS[k]?.name || k} ${St.invCount(S, k)}/${n}`).join(', ');
    const parts = [];
    let total = 0;
    for (const [outId, n] of Object.entries(r.out)) {
      if (!ITEMS[outId]) continue;
      St.invAdd(S, outId, n); total += n; this.autoHotbar(outId);
      const def = ITEMS[outId];
      if (def.dur) {
        const bonus = St.knowledgeProgress(S, 'horno_simple').unlocked ? 1.1 : 1;
        S.toolDur[outId] = Math.round(def.dur * bonus);
      }
      parts.push(`+${n} ${def.name}`);
    }
    S.stats2.crafted = (S.stats2.crafted || 0) + total;
    const evt = St.CRAFT_EVENT[id] || Object.keys(r.out).map(o => St.CRAFT_EVENT[o]).find(Boolean);
    if (evt) this.addEvent(evt);
    else if (r.out.fresh_water) this.addEvent('water_boiled');
    if (r.station === 'fogata') S.stats2.cooked = (S.stats2.cooked || 0) + total;
    AudioSys.sfx('craft');
    this.ui.toast(`Fabricado: ${parts.join(', ')}`, 'success', 'craft', 2800);
    this.ui.updateHUD(true);
    this.ui.refreshModal();
    this.checkGoals();
  }
  useItem(id) {
    const S = this.S; if (!S) return;
    const def = ITEMS[id];
    if (!def || !def.use || St.invCount(S, id) < 1) return;
    const u = def.use, st = S.stats;
    if (u.health) st.health = clamp(st.health + u.health, 0, 100);
    if (u.hydr) st.hydration = clamp(st.hydration + u.hydr, 0, 100);
    if (u.satiety) st.satiety = clamp(st.satiety + u.satiety, 0, 100);
    if (u.sick) {
      const filtro = St.knowledgeProgress(S, 'filtro_basico').unlocked && id === 'raw_water';
      st.sick = clamp(st.sick + u.sick * (filtro ? 0.9 : 1), 0, 1);
      if (u.sick > 0.2) this.ui.toast('Puede que te siente mal…', 'gold', 'warning', 2600);
    }
    if (id === 'medicine') st.sick = Math.max(0, st.sick - 0.7);
    if (id === 'herbs') st.sick = Math.max(0, st.sick - 0.2);
    if (id === 'bandage' || id === 'medicine') this.addEvent('injury_treated');
    St.invRemove(S, id, 1);
    const cat = def.cat;
    AudioSys.sfx(cat === 'bebida' ? 'drink' : 'eat');
    this.floater(S.player.x, S.player.y - 0.3, `+${def.name}`, '#9bf0b0', 0.9);
    this.ui.toast(`Usas ${def.name}`, 'success', 'check', 1800);
    this.ui.updateHUD(true);
    this.checkGoals();
  }
  recruitNpc(id) {
    const S = this.S, npc = NPCS[id]; if (!S || !npc) return;
    const st = S.npcs[id] || (S.npcs[id] = { recruited: false, job: npc.job, met: true, nextWorkAt: 0 });
    if (st.recruited) return;
    if (!St.canAfford(S, npc.request)) { this.ui.toast('Faltan materiales para su petición', 'error', 'warning', 2400); return; }
    St.payCost(S, npc.request);
    st.recruited = true; st.met = true; st.job = npc.job; st.nextWorkAt = S.time + 240;
    S.npcs[id] = st;
    AudioSys.sfx('success');
    this.ui.toast(`${npc.name} se une a tu aldea como ${JOBS[npc.job].name.toLowerCase()}`, 'success', 'hand', 3800);
    this.spawnVillagers();
    if (this.runtime.modal?.kind === 'npc') {
      this.runtime.modal.justRecruited = id;
      this.ui.refreshModal();
    }
    this.ui.updateHUD(true);
    this.checkGoals();
  }
  setJob(id, job) {
    const S = this.S; if (!S || !JOBS[job]) return;
    const npc = NPCS[id];
    const st = S.npcs[id] || (S.npcs[id] = { recruited: false, job: npc?.job || null, met: true, nextWorkAt: 0 });
    if (!st.recruited) return;
    st.job = job;
    if (!st.nextWorkAt) st.nextWorkAt = S.time + 240;
    AudioSys.sfx('click');
    this.ui.toast(`${npc?.name || 'Aldeano'} ahora trabaja como ${JOBS[job].name.toLowerCase()}`, 'info', 'compass', 2400);
    this.ui.refreshModal();
    this.ui.updateHUD(true);
  }

  // =========================================================================
  // Construcción: colocación y confirmación
  // =========================================================================
  startPlacement(type) {
    const S = this.S, w = this.world;
    if (!S || !w || !BUILDINGS[type]) return;
    if (w.isCave) { this.ui.toast('No se puede construir bajo tierra', 'error', 'warning', 2400); return; }
    const lock = St.BUILD_LOCK[type];
    const built = new Set(S.buildings.map(b => b.type));
    if (lock && !built.has(lock.needs)) { this.ui.toast(lock.label, 'error', 'lock', 2400); return; }
    if (!St.canAfford(S, BUILDINGS[type].cost)) { this.ui.toast('Faltan materiales', 'error', 'warning', 2400); return; }
    const def = BUILDINGS[type];
    this.ui.closeModal();
    this.runtime.placement = { type };
    const P = S.player;
    let tx = Math.floor(P.x), ty = Math.floor(P.y);
    if (P.dir === 'left') tx -= 1; else if (P.dir === 'right') tx += 1; else if (P.dir === 'up') ty -= 1; else ty += 1;
    this.setPlacementTile(Math.round(tx - def.size[0] / 2 + 0.5), Math.round(ty - def.size[1] / 2 + 0.5));
    AudioSys.sfx('click');
    this.ui.updateHUD(true);
  }
  setPlacementTile(x, y) {
    const S = this.S, w = this.world, pl = this.runtime.placement;
    if (!S || !w || !pl) return;
    const def = BUILDINGS[pl.type];
    const pw = def.size[0], ph = def.size[1];
    x = Math.round(x); y = Math.round(y);
    let valid = true, reason = '';
    if (x < 1 || y < 1 || x + pw > w.w - 1 || y + ph > w.h - 1) { valid = false; reason = 'Fuera del mapa'; }
    const occupied = new Set();
    for (const b of S.buildings) {
      if (b.island !== w.id) continue;
      for (let dy = 0; dy < b.h; dy++) for (let dx = 0; dx < b.w; dx++) occupied.add(tileKey(b.x + dx, b.y + dy));
    }
    const poiTiles = new Set();
    for (const p of w.pois) {
      poiTiles.add(tileKey(p.tx, p.ty));
      if (['wreck', 'ruin', 'tower', 'station', 'cave'].includes(p.type)) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) poiTiles.add(tileKey(p.tx + dx, p.ty + dy));
      }
    }
    const nodeTiles = w.nodeTiles || new Set(w.nodes.map(n => tileKey(n.tx, n.ty)));
    if (valid) {
      for (let dy = 0; dy < ph && valid; dy++) for (let dx = 0; dx < pw && valid; dx++) {
        const tx = x + dx, ty = y + dy, k = tileKey(tx, ty);
        const t = tileAt(w, tx, ty);
        if (![T.SAND, T.GRASS, T.DRY, T.HIGHLAND].includes(t)) { valid = false; reason = t === T.PATH ? 'No puedes construir sobre el sendero' : 'Terreno no válido para construir'; }
        else if (w.solids.has(k)) { valid = false; reason = 'Hay un obstáculo aquí'; }
        else if (occupied.has(k)) { valid = false; reason = 'Demasiado cerca de otra estructura'; }
        else if (nodeTiles.has(k)) { valid = false; reason = 'Hay un recurso en el terreno'; }
        else if (poiTiles.has(k)) { valid = false; reason = 'No puedes construir junto a un punto de interés'; }
        else if (Math.floor(S.player.x) === tx && Math.floor(S.player.y) === ty) { valid = false; reason = 'Estás ocupando ese espacio'; }
      }
    }
    const info = { type: pl.type, x, y, w: pw, h: ph, valid, reason };
    this.runtime.placeInfo = info;
    this.ui.setPlacementUI(info);
  }
  movePlacementToPointer(clientX, clientY) {
    const p = this.clientToWorld(clientX, clientY);
    const pl = this.runtime.placement;
    if (!p || !pl) return;
    const def = BUILDINGS[pl.type];
    this.setPlacementTile(p.tx - def.size[0] / 2, p.ty - def.size[1] / 2);
  }
  confirmPlacement() {
    const S = this.S, w = this.world, pl = this.runtime.placement, info = this.runtime.placeInfo;
    if (!S || !w || !pl || !info) return;
    if (!info.valid) {
      this.ui.toast(info.reason || 'No se puede construir aquí', 'error', 'warning', 2400);
      AudioSys.sfx('error');
      return;
    }
    const def = BUILDINGS[pl.type];
    if (!St.canAfford(S, def.cost)) {
      this.ui.toast('Faltan materiales para construir', 'error', 'warning', 2600);
      AudioSys.sfx('error');
      this.cancelPlacement(true);
      return;
    }
    St.payCost(S, def.cost);
    const b = {
      id: `b_${Date.now().toString(36)}_${Math.floor(Math.random() * 46656).toString(36)}`,
      type: pl.type, x: info.x, y: info.y, w: info.w, h: info.h, island: w.id,
      crop: null, water: 0, builtAt: S.time,
    };
    S.buildings.push(b);
    this.syncWorldState();
    S.stats2.built = (S.stats2.built || 0) + 1;
    this.addEvent(St.BUILD_EVENT(b.type));
    AudioSys.sfx('build');
    this.ui.toast(`${def.name} construido`, 'success', def.icon || 'hammer', 2800);
    this.floater(b.x + b.w / 2, b.y + b.h / 2, `+${def.name}`, '#b8f6ff', 1.1);
    this.cancelPlacement(true);
    this.ui.updateHUD(true);
    this.checkGoals();
    this.saveGame(true);
  }
  cancelPlacement(silent = false) {
    if (!this.runtime.placement) return;
    this.runtime.placement = null;
    this.runtime.placeInfo = null;
    this.placePointer = false;
    this.ui.setPlacementUI(null);
    if (!silent) AudioSys.sfx('close');
  }

  // =========================================================================
  // Pesca
  // =========================================================================
  startFishing() {
    const S = this.S, w = this.world; if (!S || !w || this.fishing) return;
    if (St.invCount(S, 'fishing_rod') < 1) { this.ui.toast('Necesitas una caña de pescar', 'error', 'fish', 2400); return; }
    if (!this.nearWater()) { this.ui.toast('Acércate al agua para pescar', 'error', 'water', 2400); return; }
    S.selected = 'fishing_rod';
    this.keys.clear(); this.resetJoystick(); this.runtime.path = null; S.player.moving = false;
    this.fishing = {
      phase: 'cast', t: 0, wait: 0.9 + Math.random() * 1.3, mark: 0.5,
      dir: Math.random() < 0.5 ? 1 : -1, speed: 0.95 + Math.random() * 0.5,
      zoneL: 0.28 + Math.random() * 0.44, zoneW: 0.22,
    };
    const ov = $('fishing-overlay'); if (ov) ov.classList.remove('hidden');
    $('fishing-title').textContent = 'Lanzando el sedal…';
    $('fishing-sub').textContent = 'Espera a que pique el anzuelo';
    $('fishing-reel').disabled = true;
    const zone = $('fishing-zone');
    if (zone) { zone.style.left = `${this.fishing.zoneL * 100}%`; zone.style.width = `${this.fishing.zoneW * 100}%`; }
    this.positionFishingUI();
    AudioSys.sfx('cast');
    this.ui.setPrompt('Pesca en curso');
    this.ui.setAction('Pescar', 'i-hand', false);
    this.ui.updateHUD(true);
  }
  positionFishingUI() {
    const mark = $('fishing-marker'), f = this.fishing;
    if (mark && f) mark.style.left = `${clamp(f.mark, 0, 1) * 100}%`;
  }
  updateFishing(dt) {
    const f = this.fishing; if (!f) return;
    f.t += dt;
    if (f.phase === 'cast') {
      f.mark = 0.5 + Math.sin(f.t * 5) * 0.3;
      if (f.t >= f.wait) {
        f.phase = 'ready'; f.t = 0; f.wait = 0;
        $('fishing-title').textContent = '¡Ha picado!';
        $('fishing-sub').textContent = 'Pulsa ¡Tirar! cuando el marcador esté en la zona verde';
        const btn = $('fishing-reel'); if (btn) btn.disabled = false;
        AudioSys.sfx('bite');
      }
    } else if (f.phase === 'ready') {
      f.mark += f.dir * f.speed * dt;
      if (f.mark >= 0.96) { f.mark = 0.96; f.dir = -1; }
      if (f.mark <= 0.04) { f.mark = 0.04; f.dir = 1; }
      f.speed += dt * 0.14;
      f.wait += dt;
      if (f.wait > 6.5) { this.endFishing(false, 'El pez se escapó.'); return; }
    }
    this.positionFishingUI();
  }
  reelFishing() {
    const f = this.fishing; if (!f) return;
    if (f.phase !== 'ready') { this.endFishing(false, 'Recoges el sedal antes de tiempo.'); return; }
    const inZone = f.mark >= f.zoneL - 0.005 && f.mark <= f.zoneL + f.zoneW + 0.005;
    if (inZone) {
      const S = this.S;
      const center = f.mark > f.zoneL + f.zoneW * 0.28 && f.mark < f.zoneL + f.zoneW * 0.72;
      const n = center && Math.random() < 0.4 ? 2 : 1;
      St.invAdd(S, 'raw_fish', n); this.autoHotbar('raw_fish');
      S.stats2.fish = (S.stats2.fish || 0) + n;
      this.damageTool('fishing_rod');
      this.floater(S.player.x, S.player.y - 0.3, `+${n} Pescado crudo`, '#8fd4ff', 1.1);
      AudioSys.sfx('fish');
      this.endFishing(true);
      this.ui.toast(`¡Has pescado ${n === 2 ? '2 pescados' : 'un pescado'}!`, 'success', 'fish', 3200);
      this.ui.updateHUD(true);
    } else {
      AudioSys.sfx('splash');
      this.endFishing(false, 'Se escapó… ¡inténtalo de nuevo!');
    }
  }
  endFishing(silent = false, msg = null) {
    const ov = $('fishing-overlay'); if (ov) ov.classList.add('hidden');
    const btn = $('fishing-reel'); if (btn) btn.disabled = true;
    const had = !!this.fishing;
    this.fishing = null;
    if (had && !silent) {
      if (msg) this.ui.toast(msg, 'info', 'fish', 2400);
      this.ui.setPrompt('Explora la isla');
      this.ui.setAction('Acción', 'i-hand', false);
    }
    this.ui.updateHUD(true);
  }

  // =========================================================================
  // Finales
  // =========================================================================
  triggerGoal(key) {
    const S = this.S; if (!S) return;
    const goals = St.computeGoals(S);
    const g = goals[key];
    if (!g || !g.ready || g.done) return;
    S.goalsDone[key] = true;
    this.runtime.goalNotified[key] = true;
    this.runtime.path = null;
    this.ui.closeModal();
    const e = ENDINGS[key];
    if (!e) return;
    const day = dayOf(S.time);
    const clues = Object.keys(S.clues).filter(k => S.clues[k]).length;
    const done = Object.values(S.goalsDone).filter(Boolean).length;
    this.ui.showEnding({
      ...e,
      stats: [[String(day), 'día'], [String(St.myResidents(S)), 'aldea'], [String(clues), 'diarios'], [String(S.buildings.length), 'construcciones'], [`${done}/3`, 'finales']],
    });
    AudioSys.sfx('success');
    this.ui.updateHUD(true);
    this.saveGame(true);
  }

  // =========================================================================
  // Modales: acciones de la interfaz
  // =========================================================================
  confirmAction(opts) {
    this.ui.openModal('confirm', opts);
  }
  onModalClick(e) {
    const S = this.S, m = this.runtime.modal;
    const actEl = e.target.closest('[data-act]');
    if (m && m.kind === 'map' && !actEl) {
      const island = this.ui.pickChartIsland(e.clientX, e.clientY);
      if (island) { m.island = island; AudioSys.sfx('click'); this.ui.renderModal(); }
      return;
    }
    if (!actEl) return;
    const act = actEl.dataset.act;
    const id = actEl.dataset.id;
    const refresh = () => this.ui.refreshModal();
    switch (act) {
      case 'close-modal': case 'pause-resume':
        AudioSys.sfx('close'); this.ui.closeModal(); this.afterModalClosed(); break;
      case 'inv-select': if (m) { m.sel = id; refresh(); } break;
      case 'inv-use': this.useItem(id); if (this.runtime.modal) refresh(); break;
      case 'inv-tool': {
        if (!S || !ITEMS[id]?.tool) break;
        S.selected = S.selected === id ? null : id;
        AudioSys.sfx('click'); refresh(); this.ui.updateHUD(true); break;
      }
      case 'inv-hotbar': {
        if (!S) break;
        if (S.hotbar.includes(id)) St.hotbarRemove(S, id); else St.hotbarEnsure(S, id);
        AudioSys.sfx('click'); refresh(); this.ui.updateHUD(true); break;
      }
      case 'store-put': {
        if (!S || St.invCount(S, id) < 1) break;
        if (St.addToStore(S, id, 1) > 0) { St.invRemove(S, id, 1); AudioSys.sfx('click'); refresh(); }
        else { this.ui.toast('El almacén está lleno', 'error', 'box', 2200); AudioSys.sfx('error'); }
        break;
      }
      case 'store-take': {
        if (!S || !St.removeFromStore(S, id, 1)) break;
        St.invAdd(S, id, 1); this.autoHotbar(id); AudioSys.sfx('click'); refresh(); break;
      }
      case 'store-take-all': {
        if (!S) break;
        const n = St.storeCount(S, id); if (n <= 0) break;
        St.removeFromStore(S, id, n); St.invAdd(S, id, n); this.autoHotbar(id);
        AudioSys.sfx('click'); refresh(); break;
      }
      case 'inv-drop': {
        if (!S || St.invCount(S, id) < 1) break;
        St.invRemove(S, id, 1); AudioSys.sfx('click'); refresh(); break;
      }
      case 'craft-tab': if (m) { m.tab = actEl.dataset.tab; m.recipe = null; AudioSys.sfx('click'); refresh(); } break;
      case 'recipe-select': if (m) { m.recipe = id; AudioSys.sfx('click'); refresh(); } break;
      case 'craft-do': this.craftRecipe(id); break;
      case 'build-choose': this.startPlacement(actEl.dataset.type); break;
      case 'map-select': if (m) { m.island = id; AudioSys.sfx('click'); refresh(); } break;
      case 'travel-repair': this.repairBoat(); if (this.runtime.modal) refresh(); break;
      case 'travel-go': this.travelTo(id); break;
      case 'journal-tab': if (m) { m.tab = actEl.dataset.tab; AudioSys.sfx('click'); refresh(); } break;
      case 'clue-select': if (m) { m.clue = id; AudioSys.sfx('click'); refresh(); } break;
      case 'radio-select': if (m) { m.radioSel = Number(actEl.dataset.i); AudioSys.sfx('click'); refresh(); } break;
      case 'village-job': case 'npc-job': this.setJob(actEl.dataset.npc, actEl.dataset.job); break;
      case 'grid-check': {
        if (!S) break;
        this.addEvent('grid_checked');
        const p = St.getPower(S);
        this.ui.toast(`Red: ${p.solarW} W solares · batería ${Math.round(p.wh)}/${p.cap} Wh · ${p.powered ? 'con corriente' : 'sin batería'}`, 'info', 'bolt', 3600);
        AudioSys.sfx('click'); refresh(); break;
      }
      case 'goal-go': this.triggerGoal(actEl.dataset.goal); break;
      case 'npc-give': this.recruitNpc(actEl.dataset.npc); break;
      case 'pause-save': this.saveGame(false); break;
      case 'pause-slots': AudioSys.sfx('open'); this.ui.openModal('slots'); break;
      case 'pause-help': AudioSys.sfx('open'); this.ui.openModal('help'); break;
      case 'toggle-sound': this.setSound(!this.audioEnabled); if (this.audioEnabled) AudioSys.sfx('click'); refresh(); break;
      case 'pause-title':
        this.confirmAction({
          title: 'Volver al título', sub: 'Tu progreso se guardará antes de salir',
          body: '¿Quieres guardar la partida y volver a la pantalla de título?',
          okLabel: 'Guardar y salir', cancelLabel: 'Seguir jugando',
          onYes: () => this.returnToTitle(),
        });
        break;
      case 'slot-load': {
        const slot = Number(actEl.dataset.slot);
        AudioSys.sfx('click'); this.loadSlot(slot); break;
      }
      case 'slot-new': {
        const slot = Number(actEl.dataset.slot);
        const existing = SaveService.read(slot);
        if (existing && !existing.corrupt) {
          this.confirmAction({
            title: 'Nueva partida', sub: `Ranura ${slot}`,
            body: 'Esta ranura ya contiene una partida. ¿Quieres sobrescribirla con una nueva aventura?',
            okLabel: 'Empezar de nuevo', cancelLabel: 'Cancelar', danger: true,
            onYes: () => this.startNewGame(slot),
          });
        } else { this.startNewGame(slot); }
        break;
      }
      case 'slot-delete': {
        const slot = Number(actEl.dataset.slot);
        this.confirmAction({
          title: 'Borrar partida', sub: `Ranura ${slot}`,
          body: 'Esta acción eliminará la partida guardada de forma permanente.',
          okLabel: 'Borrar', cancelLabel: 'Cancelar', danger: true,
          onYes: () => {
            SaveService.remove(slot);
            if (this.mode === 'title') this.refreshTitle();
            if (this.runtime.modal) { this.ui.openModal('slots', { titleMode: this.mode === 'title' }); }
            else if (this.mode === 'title') this.ui.openModal('slots', { titleMode: true });
          },
        });
        break;
      }
      case 'slot-save': {
        if (!S) break;
        const slot = Number(actEl.dataset.slot);
        S.slot = slot;
        this.saveGame(false);
        refresh(); break;
      }
      case 'confirm-no':
        AudioSys.sfx('close'); this.ui.closeModal(); break;
      case 'confirm-yes': {
        const cb = m?.onYes;
        AudioSys.sfx('click');
        this.ui.closeModal();
        if (cb) cb();
        break;
      }
      default: break;
    }
  }
}

const game = new Game();
window.__game = game;
