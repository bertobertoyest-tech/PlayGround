// NÁUFRAGO / LOST ISLAND — renderizador del mundo: terreno, entidades, clima y luz.
import { TILE, T, isWater, key } from './world.js';
import {
  drawNode, drawPOI, drawBuilding, drawCharacter, drawAnimal, drawFlame,
} from './sprites.js';
import { HERO_LOOK } from './icons.js';
import { NPCS } from './data_content.js';
import { hash2, clamp } from './utils.js';
import { getWeather, getDayInfo, getPower, getCropInfo, nightAmount, knowledgeProgress } from './state.js';

const TILE_COLORS = {
  [T.DEEP]: '#0a3654', [T.WATER]: '#0e4a6b', [T.SHALLOW]: '#238391',
  [T.SAND]: '#e2c07c', [T.GRASS]: '#57a35a', [T.JUNGLE]: '#3e884e',
  [T.DRY]: '#b89f5e', [T.HIGHLAND]: '#99997d', [T.ROCK]: '#74828a',
  [T.PATH]: '#c7a268', [T.CAVE_FLOOR]: '#394854', [T.CAVE_WALL]: '#121c27',
  [T.CAVE_WATER]: '#1f5a78',
};

export class Renderer {
  constructor(game) {
    this.game = game;
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.light = document.createElement('canvas');
    this.lctx = this.light.getContext('2d');
    this.zoom = 1.5; this.W = 0; this.H = 0; this.dpr = 1;
    this.cam = { x: 0, y: 0 };
    this.camInit = false;
    this.resize();
  }

  resize() {
    const W = window.innerWidth, H = window.innerHeight;
    this.W = W; this.H = H;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(W * this.dpr));
    this.canvas.height = Math.max(1, Math.round(H * this.dpr));
    this.zoom = W < 700 ? 1 : (W < 1100 ? 1.25 : 1.5);
    this.camInit = false;
    this.light.width = Math.max(1, Math.ceil(W / 2));
    this.light.height = Math.max(1, Math.ceil(H / 2));
  }

  snapCamera() { this.camInit = false; }

  // -------------------------------------------------------------------------
  // Bucle de dibujo
  // -------------------------------------------------------------------------
  draw(dt, now) {
    const g = this.game, S = g.S, R = g.runtime, world = g.world;
    const ctx = this.ctx, W = this.W, H = this.H, dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0a3654';
    ctx.fillRect(0, 0, W, H);
    if (!S || !world) return;

    const zoom = this.zoom, T_ = TILE;
    const ppx = S.player.x * T_, ppy = S.player.y * T_;
    // Cámara suave con límites del mapa
    const viewW = W / zoom, viewH = H / zoom;
    let tx = ppx, ty = ppy - 14;
    const wxPx = world.w * T_, wyPx = world.h * T_;
    tx = wxPx > viewW ? clamp(tx, viewW / 2, wxPx - viewW / 2) : wxPx / 2;
    ty = wyPx > viewH ? clamp(ty, viewH / 2, wyPx - viewH / 2) : wyPx / 2;
    if (!this.camInit || R.camSnap) {
      this.cam.x = tx; this.cam.y = ty; this.camInit = true; R.camSnap = false;
    } else {
      const k = 1 - Math.exp(-Math.max(0, dt) * 6.5);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
    }
    const camX = this.cam.x, camY = this.cam.y;
    R.cam = { x: camX, y: camY, zoom, W, H };
    const sx = x => (x - camX) * zoom + W / 2;
    const sy = y => (y - camY) * zoom + H / 2;
    R.project = { sx, sy, zoom, camX, camY, W, H };

    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (W / 2 - camX * zoom), dpr * (H / 2 - camY * zoom));

    const x0 = Math.max(0, Math.floor((camX - viewW / 2) / T_) - 1);
    const y0 = Math.max(0, Math.floor((camY - viewH / 2) / T_) - 1);
    const x1 = Math.min(world.w - 1, Math.ceil((camX + viewW / 2) / T_) + 1);
    const y1 = Math.min(world.h - 1, Math.ceil((camY + viewH / 2) / T_) + 2);

    this.drawTiles(ctx, world, x0, y0, x1, y1, now);
    this.drawTargetRing(ctx, R, now);
    this.drawEntities(ctx, world, S, R, g, x0, y0, x1, y1, now);
    this.drawPlacement(ctx, R, S, world, now);
    this.drawCaveAmbient(ctx, world, R, now, x0, y0, x1, y1);

    // ---- Iluminación / noche / clima ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawLighting(ctx, world, S, R, g, now, ppx, ppy);
    this.drawWeather(ctx, S, R, g, now);
    this.drawFloaters(ctx, R, now);
  }

  // -------------------------------------------------------------------------
  // Terreno
  // -------------------------------------------------------------------------
  drawTiles(ctx, world, x0, y0, x1, y1, t) {
    const { tiles, edges, variant, seed, w } = world;
    const cave = world.isCave;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const i = ty * w + tx, tile = tiles[i];
        const px = tx * TILE, py = ty * TILE;
        ctx.fillStyle = TILE_COLORS[tile] || '#0a3654';
        ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
        const h = hash2(tx, ty, seed + 99);
        const h2 = hash2(tx, ty, seed + 131);
        const v = variant[i];
        if (tile === T.DEEP || tile === T.WATER || tile === T.SHALLOW || tile === T.CAVE_WATER) {
          // reflejos y oleaje
          if (tile === T.SHALLOW) {
            ctx.fillStyle = 'rgba(120,220,215,.10)'; ctx.fillRect(px, py, TILE, TILE);
          }
          const ph = t * (tile === T.SHALLOW ? 1.3 : 0.85) + tx * 0.7 + ty * 0.45;
          const wave = Math.sin(ph + h * 6.28);
          if (wave > 0.35) {
            const wy = py + 6 + ((tx * 7 + ty * 13) % 20);
            ctx.fillStyle = tile === T.DEEP ? 'rgba(130,200,225,.14)' : 'rgba(175,235,240,.24)';
            const wlen = 7 + ((tx + ty) % 3) * 4;
            ctx.fillRect(px + 4 + ((Math.sin(ph * 0.7) + 1) * 4), wy, wlen, 2);
            if (h2 > 0.6) ctx.fillRect(px + 16, wy + 9, 5, 1.5);
          }
          if (tile === T.CAVE_WATER && wave > 0.6) {
            ctx.fillStyle = 'rgba(120,220,230,.25)'; ctx.fillRect(px + 9, py + 12 + Math.sin(ph) * 3, 8, 1.5);
          }
          if (!cave && edges[i]) {
            const e = edges[i];
            ctx.fillStyle = tile === T.SHALLOW ? 'rgba(238,253,248,.62)' : 'rgba(215,245,246,.42)';
            const off = Math.sin(t * 2.1 + tx * 0.6 + ty * 0.4) * 1.5;
            if (e & 1) ctx.fillRect(px, py, TILE, 3);
            if (e & 4) ctx.fillRect(px, py + TILE - 3 + off * 0.4, TILE, 3);
            if (e & 8) ctx.fillRect(px, py, 3, TILE);
            if (e & 2) ctx.fillRect(px + TILE - 3, py, 3, TILE);
            if (Math.sin(t * 1.6 + tx * 1.3 + ty) > 0.82) {
              ctx.fillStyle = 'rgba(245,255,252,.5)';
              ctx.fillRect(px + 6, py + 14 + Math.sin(t * 2 + h * 9) * 3, 9, 2);
            }
          }
        } else if (tile === T.SAND) {
          ctx.fillStyle = h > 0.5 ? 'rgba(255,238,190,.35)' : 'rgba(176,140,80,.22)';
          ctx.fillRect(px + 4 + h * 20, py + 5 + h2 * 20, 3, 2);
          if (v === 0 && h2 > 0.55) { ctx.fillStyle = 'rgba(255,246,220,.7)'; ctx.fillRect(px + 8 + h * 12, py + 16, 2, 2); ctx.fillRect(px + 11 + h * 12, py + 16, 2, 2); }
          if (!cave && edges[i]) {
            // borde de arena que toca hierba: motas verdes
            const e = edges[i];
            ctx.fillStyle = 'rgba(87,163,90,.55)';
            if (e & 1) { ctx.fillRect(px + 3, py, 5, 3); ctx.fillRect(px + 15, py, 6, 3); ctx.fillRect(px + 25, py, 4, 3); }
            if (e & 4) { ctx.fillRect(px + 2, py + TILE - 3, 6, 3); ctx.fillRect(px + 14, py + TILE - 3, 5, 3); ctx.fillRect(px + 25, py + TILE - 3, 5, 3); }
            if (e & 8) { ctx.fillRect(px, py + 4, 3, 5); ctx.fillRect(px, py + 17, 3, 6); }
            if (e & 2) { ctx.fillRect(px + TILE - 3, py + 3, 3, 6); ctx.fillRect(px + TILE - 3, py + 18, 3, 5); }
          }
        } else if (tile === T.GRASS || tile === T.JUNGLE || tile === T.DRY || tile === T.HIGHLAND) {
          // textura del suelo
          if (tile === T.GRASS) {
            ctx.fillStyle = v % 2 ? 'rgba(118,205,110,.30)' : 'rgba(48,128,76,.30)';
            ctx.fillRect(px + 5 + h * 18, py + 6 + h2 * 16, 4, 3);
            if (h2 > 0.72) {
              ctx.fillStyle = '#7acb6c'; ctx.fillRect(px + 8 + h * 14, py + 17, 2, 6); ctx.fillRect(px + 12 + h * 14, py + 18, 2, 5);
            }
            if (v === 3 && h > 0.7) { ctx.fillStyle = '#fff0a8'; ctx.fillRect(px + 20, py + 10, 3, 3); ctx.fillStyle = '#ff9d6c'; ctx.fillRect(px + 21, py + 11, 1, 1); }
            if (v === 4 && h < 0.18) { ctx.fillStyle = '#f4f0e0'; ctx.fillRect(px + 11, py + 13, 2, 2); ctx.fillRect(px + 14, py + 15, 2, 2); }
          } else if (tile === T.JUNGLE) {
            ctx.fillStyle = 'rgba(30,95,58,.42)'; ctx.fillRect(px + 3 + h * 16, py + 4 + h2 * 20, 10, 5);
            ctx.fillStyle = 'rgba(108,190,100,.26)'; ctx.fillRect(px + 6 + h * 12, py + 9 + h2 * 16, 6, 3);
            if (h > 0.55) { ctx.fillStyle = '#2f7a48'; for (let k = 0; k < 3; k++) ctx.fillRect(px + 7 + k * 7, py + 20 + (k % 2) * 4, 2, 6); }
            if (v === 1 && h2 > 0.6) { ctx.fillStyle = '#d8553a'; ctx.fillRect(px + 22, py + 9, 3, 3); }
          } else if (tile === T.DRY) {
            ctx.fillStyle = 'rgba(140,110,55,.35)'; ctx.fillRect(px + 4 + h * 18, py + 5 + h2 * 18, 5, 2);
            if (h > 0.6) { ctx.fillStyle = 'rgba(96,78,44,.45)'; ctx.fillRect(px + 10 + h * 10, py + 12, 8, 2); ctx.fillRect(px + 18 + h * 8, py + 22, 5, 2); }
            if (v === 2) { ctx.fillStyle = '#d8c68a'; ctx.fillRect(px + 8 + h * 12, py + 18, 2, 5); ctx.fillRect(px + 12 + h * 12, py + 19, 2, 4); }
          } else {
            ctx.fillStyle = 'rgba(90,92,86,.35)'; ctx.fillRect(px + 5 + h * 16, py + 6 + h2 * 18, 7, 4);
            ctx.fillStyle = 'rgba(196,198,178,.35)'; ctx.fillRect(px + 9 + h * 14, py + 10 + h2 * 16, 5, 2);
            if (h2 > 0.7) { ctx.fillStyle = '#7d8f6a'; ctx.fillRect(px + 12 + h * 12, py + 20, 6, 5); }
          }
          if (!cave && edges[i] && tile !== T.HIGHLAND) {
            // transición con arena
            const e = edges[i];
            ctx.fillStyle = 'rgba(226,192,124,.55)';
            if (e & 1) { ctx.fillRect(px + 2, py, 6, 2); ctx.fillRect(px + 16, py, 8, 2); }
            if (e & 4) { ctx.fillRect(px + 4, py + TILE - 2, 7, 2); ctx.fillRect(px + 19, py + TILE - 2, 5, 2); }
            if (e & 8) { ctx.fillRect(px, py + 5, 2, 6); ctx.fillRect(px, py + 19, 2, 6); }
            if (e & 2) { ctx.fillRect(px + TILE - 2, py + 6, 2, 6); ctx.fillRect(px + TILE - 2, py + 20, 2, 5); }
          }
        } else if (tile === T.ROCK) {
          ctx.fillStyle = 'rgba(40,52,60,.42)'; ctx.fillRect(px + 3 + h * 14, py + 4 + h2 * 16, 12, 3);
          ctx.fillStyle = 'rgba(190,204,208,.32)'; ctx.fillRect(px + 6 + h * 12, py + 7 + h2 * 13, 8, 2);
          if (h > 0.55) { ctx.fillStyle = 'rgba(30,42,52,.5)'; ctx.fillRect(px + 12 + h * 8, py + 14 + h2 * 8, 2, 9); }
        } else if (tile === T.PATH) {
          ctx.fillStyle = 'rgba(240,212,158,.45)'; ctx.fillRect(px + 4 + h * 16, py + 5 + h2 * 18, 4, 3);
          ctx.fillStyle = 'rgba(130,98,58,.4)'; ctx.fillRect(px + 10 + h * 10, py + 14, 3, 2);
          if (h2 > 0.68) { ctx.fillStyle = 'rgba(255,236,192,.5)'; ctx.fillRect(px + 20, py + 22, 4, 2); }
        } else if (tile === T.CAVE_FLOOR) {
          ctx.fillStyle = 'rgba(112,138,155,.25)'; ctx.fillRect(px + 4 + h * 18, py + 5 + h2 * 18, 5, 3);
          if (h > 0.68) { ctx.fillStyle = 'rgba(24,36,48,.45)'; ctx.fillRect(px + 8 + h * 12, py + 16 + h2 * 8, 8, 3); }
          if (h2 > 0.82) { ctx.fillStyle = 'rgba(120,214,224,.35)'; ctx.fillRect(px + 18, py + 9, 2, 2); }
        } else if (tile === T.CAVE_WALL) {
          // pared rocosa con relieve
          ctx.fillStyle = '#1c2a38'; ctx.fillRect(px, py, TILE, 6);
          ctx.fillStyle = '#263748'; ctx.fillRect(px + 2, py, TILE - 4, 3);
          ctx.fillStyle = '#0b131c'; ctx.fillRect(px + 3 + h * 12, py + 12 + h2 * 8, 9, 5);
          ctx.fillStyle = '#2d3f52'; ctx.fillRect(px + 10 + h * 10, py + 20, 7, 3);
          // borde superior iluminado si la casilla de abajo es suelo
          if (ty + 1 < world.h && tiles[(ty + 1) * w + tx] === T.CAVE_FLOOR) {
            ctx.fillStyle = '#3c4f62'; ctx.fillRect(px, py + TILE - 5, TILE, 5);
            ctx.fillStyle = 'rgba(150,200,220,.16)'; ctx.fillRect(px, py + TILE - 2, TILE, 2);
          }
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Anillo de objetivo de interacción
  // -------------------------------------------------------------------------
  drawTargetRing(ctx, R, now) {
    const it = R.interact;
    if (!it || it.hx === undefined || R.placement) return;
    const px = it.hx * TILE, py = it.hy * TILE;
    const pulse = 0.55 + Math.sin(now * 4) * 0.25;
    ctx.save();
    ctx.strokeStyle = `rgba(255,214,120,${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -now * 14;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Entidades ordenadas por profundidad
  // -------------------------------------------------------------------------
  drawEntities(ctx, world, S, R, g, x0, y0, x1, y1, now) {
    const list = [];
    const inView = (x, y, pad = 2) => x >= x0 - pad && x <= x1 + pad && y >= y0 - pad && y <= y1 + pad + 2;
    const wid = world.id;
    // Nodos de recursos (por cubos)
    const b0x = Math.floor((x0 - 1) / 6), b1x = Math.floor((x1 + 1) / 6);
    const b0y = Math.floor((y0 - 1) / 6), b1y = Math.floor((y1 + 3) / 6);
    for (let by = b0y; by <= b1y; by++) for (let bx = b0x; bx <= b1x; bx++) {
      const arr = world.buckets.get(`${bx},${by}`); if (!arr) continue;
      for (const n of arr) {
        if (!inView(n.tx, n.ty, 2)) continue;
        const until = S.depleted[wid + '|' + n.id] || 0;
        n.depleted = S.time < until;
        list.push({ y: (n.y + 0.28) * TILE, kind: 'node', n });
      }
    }
    // POIs
    for (const poi of world.pois) {
      if (!inView(poi.tx, poi.ty, 3)) continue;
      if (poi.type === 'npc') {
        const st = S.npcs[poi.npcId];
        if (st && st.recruited) continue;
      }
      list.push({ y: poi.y * TILE + (poi.solid ? 12 : 8), kind: 'poi', poi });
    }
    // Construcciones
    const buildings = S.buildings.filter(b => b.island === world.id);
    for (const b of buildings) {
      const cx = b.x + b.w / 2, bottom = b.y + b.h;
      if (!inView(cx, bottom, 4)) continue;
      list.push({ y: bottom * TILE - 2, kind: 'building', b });
    }
    // Aldeanos (solo en la isla Coral)
    if (world.id === 'major_00' && !world.isCave && R.villagers) {
      for (const v of R.villagers) {
        if (!inView(v.x, v.y, 2)) continue;
        list.push({ y: v.y * TILE, kind: 'villager', v });
      }
    }
    // Animales
    const animals = R.animals || [];
    for (const a of animals) {
      if (!inView(a.x, a.y, 2)) continue;
      list.push({ y: a.y * TILE, kind: 'animal', a });
    }
    // Jugador
    list.push({ y: S.player.y * TILE, kind: 'player' });
    list.sort((a, b) => a.y - b.y);

    const power = getPower(S);
    for (const it of list) {
      switch (it.kind) {
        case 'node': {
          const n = it.n;
          drawNode(ctx, n, n.x * TILE, n.y * TILE, now);
          if (n.depleted && n.kind === 'cave_crystal') {
            // brillo tenue de cristal agotado
          }
          break;
        }
        case 'poi': {
          const poi = it.poi;
          if (poi.type === 'npc') {
            const npc = NPCS[poi.npcId];
            if (npc) {
              drawCharacter(ctx, poi.x * TILE, poi.y * TILE, {
                dir: 'down', frame: 0, look: npc.look, time: now,
              });
            }
            break;
          }
          const st = S.poi[poi.id] || {};
          const opts = { time: now, repaired: !!st.repaired, opened: !!(st.read || st.opened), used: !!st.used };
          if (poi.type === 'chest') {
            opts.opened = !!st.opened || !!S.caveChests[poi.id.replace('cave_chest_', '')];
          }
          drawPOI(ctx, poi, poi.x * TILE, poi.y * TILE, opts);
          break;
        }
        case 'building': {
          const b = it.b;
          const px = (b.x + b.w / 2) * TILE;
          const py = (b.y + b.h) * TILE - 5;
          const opts = { time: now, powered: power.powered };
          if (b.type === 'parcela') {
            const ci = getCropInfo(S, b);
            opts.cropInfo = ci ? { crop: ci.crop, stage: ci.stage, mature: ci.mature, watered: ci.watered } : null;
          }
          drawBuilding(ctx, b.type, px, py, opts);
          if (b.type === 'colector' && (b.water || 0) >= 1) {
            ctx.fillStyle = 'rgba(87,201,242,.85)';
            ctx.fillRect(px - 5, py - 26 - Math.min(4, b.water) * 1.5, 10, 3);
          }
          if (b.type === 'deposito_agua' && (b.water || 0) >= 1) {
            ctx.fillStyle = 'rgba(127,214,242,.7)';
            ctx.fillRect(px - 9, py - 31, 18, 2);
          }
          break;
        }
        case 'villager': {
          const v = it.v;
          const npc = NPCS[v.npcId];
          drawCharacter(ctx, v.x * TILE, v.y * TILE, {
            dir: v.dir, frame: v.frame, look: npc.look, time: now,
          });
          break;
        }
        case 'animal': {
          const a = it.a;
          if (a.kind === 'gull') {
            drawAnimal(ctx, a.x * TILE, a.y * TILE, 'gull', { dir: a.dir, time: now });
          } else {
            drawAnimal(ctx, a.x * TILE, a.y * TILE, a.kind, {
              dir: a.dir, frame: a.moving ? (Math.floor(now * 8) % 2) : 0, time: now,
              hurt: a.hurt > 0 ? Math.min(1, a.hurt * 3) : 0, dead: a.dead,
            });
            if (!a.dead && a.hp < a.maxHp) {
              const w = 22, hpk = Math.max(0, a.hp / a.maxHp), bx = a.x * TILE - w / 2, by = a.y * TILE - (a.kind === 'boar' ? 28 : 16);
              ctx.fillStyle = 'rgba(6,18,30,.75)'; ctx.fillRect(bx - 1, by - 1, w + 2, 6);
              ctx.fillStyle = a.kind === 'boar' ? '#ff7a5c' : '#ffd166'; ctx.fillRect(bx, by, w * hpk, 4);
            }
          }
          break;
        }
        case 'player': {
          const P = S.player;
          const hasTorch = (S.inv.torch || 0) > 0;
          const moving = P.moving;
          const frame = moving ? Math.floor(now * 9) % 2 : 0;
          // sombra de salto / ataque
          drawCharacter(ctx, P.x * TILE, P.y * TILE, {
            dir: P.dir, frame, look: HERO_LOOK, torch: P.torchOn && hasTorch, time: now,
          });
          if (R.attackT > 0) {
            const ang = P.dir === 'left' ? Math.PI : P.dir === 'right' ? 0 : P.dir === 'up' ? -Math.PI / 2 : Math.PI / 2;
            const k = 1 - R.attackT / 0.26;
            ctx.save(); ctx.translate(P.x * TILE, P.y * TILE - 14);
            ctx.strokeStyle = `rgba(255,244,214,${0.85 * (1 - k)})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.arc(0, 0, 20, ang - 0.8 + k * 1.2, ang + 0.5 + k * 1.2); ctx.stroke();
            ctx.restore();
          }
          break;
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Vista previa de construcción
  // -------------------------------------------------------------------------
  drawPlacement(ctx, R, S, world, now) {
    const pl = R.placement, info = R.placeInfo;
    if (!pl || !info) return;
    const { x, y, w, h, valid, type } = info;
    if (world.isCave) return;
    ctx.save();
    // celdas de huella
    const col = valid ? 'rgba(116,214,138,.30)' : 'rgba(240,90,79,.34)';
    const stroke = valid ? 'rgba(170,255,190,.85)' : 'rgba(255,150,135,.9)';
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
      const px = (x + dx) * TILE, py = (y + dy) * TILE;
      ctx.fillStyle = col; ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(px + 1.5, py + 1.5, TILE - 3, TILE - 3);
    }
    // silueta del edificio
    ctx.globalAlpha = valid ? 0.78 : 0.5;
    ctx.save();
    ctx.beginPath(); ctx.rect((x - 1) * TILE, (y - 3) * TILE, (w + 2) * TILE, (h + 4) * TILE); ctx.clip();
    const px = (x + w / 2) * TILE, py = (y + h) * TILE - 5;
    drawBuilding(ctx, type, px, py, { time: now, powered: false, cropInfo: null });
    ctx.restore();
    ctx.globalAlpha = 1;
    if (!valid) {
      ctx.strokeStyle = 'rgba(255,120,100,.95)'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo((x + 0.5) * TILE, (y + 0.5) * TILE); ctx.lineTo((x + w - 0.5) * TILE, (y + h - 0.5) * TILE);
      ctx.moveTo((x + w - 0.5) * TILE, (y + 0.5) * TILE); ctx.lineTo((x + 0.5) * TILE, (y + h - 0.5) * TILE);
      ctx.stroke();
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Ambiente de cueva (luciérnagas de esporas)
  // -------------------------------------------------------------------------
  drawCaveAmbient(ctx, world, R, now, x0, y0, x1, y1) {
    if (!world.isCave) return;
    const t = now;
    for (let i = 0; i < 14; i++) {
      const bx = x0 + ((i * 5.3) % Math.max(1, x1 - x0));
      const by = y0 + ((i * 2.7) % Math.max(1, y1 - y0));
      const px = (bx + Math.sin(t * 0.5 + i) * 1.2) * TILE, py = (by + Math.cos(t * 0.4 + i * 1.7) * 0.8) * TILE;
      const a = 0.25 + 0.4 * Math.abs(Math.sin(t * 1.3 + i));
      ctx.fillStyle = `rgba(130,220,235,${a})`;
      ctx.fillRect(px, py, 2.5, 2.5);
    }
  }

  // -------------------------------------------------------------------------
  // Iluminación por la noche y en cuevas
  // -------------------------------------------------------------------------
  drawLighting(ctx, world, S, R, g, now, ppx, ppy) {
    const W = this.W, H = this.H, zoom = this.zoom;
    const camX = this.cam.x, camY = this.cam.y;
    const w = getWeather(S), d = getDayInfo(S);
    const hasTorch = (S.inv.torch || 0) > 0 && S.player.torchOn;
    let dark;
    if (world.isCave) {
      dark = 0.84;
    } else {
      dark = d.night * (0.50 + (1 - clamp(w.light, 0.3, 1)) * 0.30) + (w.type === 'tormenta' ? 0.10 : 0);
      dark = clamp(dark, 0, 0.78);
    }
    R.darkness = dark;
    if (dark < 0.03) return;

    const lc = this.lctx, lw = this.light.width, lh = this.light.height;
    const k = lw / W;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, lw, lh);
    lc.fillStyle = world.isCave ? `rgba(4,8,20,${dark})` : `rgba(7,14,38,${dark})`;
    lc.fillRect(0, 0, lw, lh);
    lc.globalCompositeOperation = 'destination-out';

    const lights = [];
    const addLight = (wx, wy, rTiles, strength = 1, kind = 'warm') => {
      const sxp = ((wx - camX) * zoom + W / 2) * k;
      const syp = ((wy - camY) * zoom + H / 2) * k;
      const rad = rTiles * TILE * zoom * k;
      if (sxp + rad < 0 || syp + rad < 0 || sxp - rad > lw || syp - rad > lh) return;
      lights.push({ sxp, syp, rad, strength, kind, wx, wy, rTiles });
    };
    // Luz del jugador
    if (hasTorch) addLight(ppx, ppy - 12, world.isCave ? 6.6 : 5.2, 1, 'warm');
    else addLight(ppx, ppy - 10, world.isCave ? 2.5 : 1.7, world.isCave ? 0.85 : 0.6, 'cool');
    // Construcciones con luz (la mejora Circuito seguro amplía el radio de las lámparas)
    const lampR = knowledgeProgress(S, 'circuito_seguro').unlocked ? 5.0 : 3.6;
    for (const b of S.buildings) {
      if (b.island !== world.id) continue;
      const cx = (b.x + b.w / 2) * TILE, cy = (b.y + b.h / 2) * TILE;
      if (b.type === 'fogata') addLight(cx, cy, 4.3 + Math.sin(now * 7 + b.x) * 0.15, 1, 'warm');
      else if (b.type === 'refugio') addLight(cx, cy - 8, 2.8, 0.75, 'warm');
      else if (b.type === 'lampara' && getPower(S).powered) addLight(cx, cy - 8, lampR, 0.95, 'warm');
      else if (b.type === 'parcela' && getCropInfo(S, b)?.mature) addLight(cx, cy, 1.1, 0.35, 'cool');
    }
    // POIs que emiten luz
    for (const poi of world.pois) {
      const st = S.poi[poi.id] || {};
      if ((poi.type === 'tower' || poi.type === 'station' || poi.type === 'buoy') && st.repaired) {
        addLight(poi.x * TILE, poi.y * TILE - 10, poi.type === 'tower' ? 4.2 : 3.0, 1, 'teal');
      }
      if (poi.type === 'cave' && !world.isCave) {
        if (R.darkness > 0.25) addLight(poi.x * TILE, poi.y * TILE - 8, 1.8, 0.5, 'cool');
      }
      if (poi.type === 'chest' && world.isCave) addLight(poi.x * TILE, poi.y * TILE - 8, 2.4, 0.8, 'warm');
    }
    // Cristales y setas luminosas en cuevas / bosque
    if (world.isCave) {
      for (const n of world.nodes) {
        if (n.depleted) continue;
        if (n.kind === 'cave_crystal') addLight(n.x * TILE, n.y * TILE - 8, 2.2, 0.85, 'teal');
        else if (n.kind === 'cave_mushroom') addLight(n.x * TILE, n.y * TILE - 6, 1.5, 0.55, 'teal');
      }
    }
    // Recortar luces
    for (const L of lights) {
      const grad = lc.createRadialGradient(L.sxp, L.syp, 0, L.sxp, L.syp, L.rad);
      grad.addColorStop(0, `rgba(0,0,0,${L.strength})`);
      grad.addColorStop(0.55, `rgba(0,0,0,${L.strength * 0.78})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = grad;
      lc.beginPath(); lc.arc(L.sxp, L.syp, L.rad, 0, Math.PI * 2); lc.fill();
    }
    lc.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.light, 0, 0, W, H);

    // Resplandor cálido aditivo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (L.kind === 'cool') continue;
      const x = (L.wx - camX) * zoom + W / 2, y = (L.wy - camY) * zoom + H / 2;
      const rad = L.rTiles * TILE * zoom * 0.9;
      if (x + rad < 0 || y + rad < 0 || x - rad > W || y - rad > H) continue;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
      if (L.kind === 'teal') { grad.addColorStop(0, 'rgba(80,220,210,.16)'); grad.addColorStop(1, 'rgba(80,220,210,0)'); }
      else { grad.addColorStop(0, 'rgba(255,180,90,.16)'); grad.addColorStop(0.6, 'rgba(255,140,60,.06)'); grad.addColorStop(1, 'rgba(255,140,60,0)'); }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Lluvia, tormenta y relámpagos (espacio de pantalla)
  // -------------------------------------------------------------------------
  drawWeather(ctx, S, R, g, now) {
    const w = getWeather(S), W = this.W, H = this.H;
    if (w.rain > 0) {
      const n = Math.floor(w.rain * 110);
      const slant = w.windK > 0.6 ? 0.42 : 0.22;
      ctx.save();
      ctx.strokeStyle = `rgba(186,226,255,${0.26 + w.rain * 0.22})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const sp = 520 + (i % 7) * 55;
        const x = ((i * 173.3 + now * sp * slant * 0.4) % (W + 160)) - 80;
        const y = ((i * 91.7 + now * sp) % (H + 80)) - 40;
        const len = 12 + (i % 5) * 3;
        ctx.moveTo(x, y); ctx.lineTo(x - len * slant * 2.2, y + len);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (R.flash > 0) {
      ctx.fillStyle = `rgba(210,232,255,${Math.min(0.55, R.flash * 1.4)})`;
      ctx.fillRect(0, 0, W, H);
    }
    // Niebla ligera en islas brumosas / amanecer
    const d = getDayInfo(S);
    if (w.type === 'lluvia' || w.type === 'tormenta' || (d.hour >= 5 && d.hour < 7.2)) {
      const a = w.type === 'tormenta' ? 0.18 : w.type === 'lluvia' ? 0.12 : 0.1;
      ctx.fillStyle = `rgba(196,212,220,${a})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // -------------------------------------------------------------------------
  // Textos flotantes
  // -------------------------------------------------------------------------
  drawFloaters(ctx, R, now) {
    if (!R.floaters || !R.floaters.length) return;
    const pr = R.project; if (!pr) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '800 14px Nunito, sans-serif';
    for (const f of R.floaters) {
      const k = f.life / f.max;
      const x = pr.sx(f.wx * TILE), y = pr.sy(f.wy * TILE) - (1 - k) * 38 - 20;
      ctx.globalAlpha = Math.min(1, k * 2.2);
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(4,14,26,.85)';
      ctx.strokeText(f.text, x, y);
      ctx.fillStyle = f.color || '#fff4d6';
      ctx.fillText(f.text, x, y);
    }
    ctx.restore();
  }
}
