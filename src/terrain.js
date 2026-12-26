// NÁUFRAGO / LOST ISLAND — terreno ilustrado por código.
// Texturas base en caché por secciones de 16×16 casillas + bordes orgánicos
// (espuma, arena húmeda, hierba que muerde la arena) y agua animada.
import { TILE, T } from './world.js';
import { hash2, mulberry32 } from './utils.js';

const TS = TILE;
const CHUNK = 16;
const CS = CHUNK * TS;

const WATERISH = new Set([T.DEEP, T.WATER, T.SHALLOW, T.CAVE_WATER]);
const LANDISH = new Set([T.SAND, T.GRASS, T.JUNGLE, T.DRY, T.HIGHLAND, T.ROCK, T.PATH]);
const SOFT_LAND = new Set([T.GRASS, T.JUNGLE, T.DRY, T.HIGHLAND]);
const RANK = { [T.DEEP]: 0, [T.WATER]: 1, [T.SHALLOW]: 2, [T.CAVE_WATER]: 1 };

// Paleta maestra del terreno: verdes salvia, arena tostada, mar de tinta.
export const PAL = {
  [T.DEEP]:       { base: '#0d3744', lo: '#0a2e3b', hi: '#154a56', glint: '#2b6f78' },
  [T.WATER]:      { base: '#14525f', lo: '#104754', hi: '#1e6671', glint: '#4c9ba0' },
  [T.SHALLOW]:    { base: '#2b8a8d', lo: '#247b80', hi: '#48a6a1', glint: '#b7e8d8' },
  [T.SAND]:       { base: '#e6c98f', lo: '#d3b47b', hi: '#f3dcaa', pale: '#fbf0cf', deep: '#bd9a68' },
  [T.GRASS]:      { base: '#5f9b5b', lo: '#4d8852', hi: '#7fb767', pale: '#a8c979', dark: '#386c47' },
  [T.JUNGLE]:     { base: '#3e7f58', lo: '#2f6c4d', hi: '#589c68', pale: '#82ba70', dark: '#225342' },
  [T.DRY]:        { base: '#b39a65', lo: '#9c8454', hi: '#cdb47d', pale: '#e5cf9c', dark: '#836d47' },
  [T.HIGHLAND]:   { base: '#8a9077', lo: '#747b66', hi: '#a7ab8d', pale: '#c6c7a6', dark: '#5f6758' },
  [T.ROCK]:       { base: '#5d6b6c', lo: '#47555a', hi: '#7f8d8c', pale: '#a8b2aa', dark: '#333f46' },
  [T.PATH]:       { base: '#c5a572', lo: '#ad8d5d', hi: '#dfc08c', pale: '#f0d8ab', dark: '#8d714d' },
  [T.CAVE_FLOOR]: { base: '#2d3b43', lo: '#222f37', hi: '#3f5058', pale: '#5b6f76', dark: '#162128' },
  [T.CAVE_WALL]:  { base: '#13212a', lo: '#0c171e', hi: '#1f323c', pale: '#334b55', dark: '#070f15' },
  [T.CAVE_WATER]: { base: '#1a4c60', lo: '#143f52', hi: '#2a687a', glint: '#69c5c4' },
};

const chunkCache = new Map();
export function clearTerrainCache() { chunkCache.clear(); }

function canvas2d(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [cv, g];
}
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
function pxEllipse(g, cx, cy, rx, ry, color) {
  g.fillStyle = color;
  const cxi = Math.round(cx), cyi = Math.round(cy), rxi = Math.round(rx), ryi = Math.max(1, Math.round(ry));
  for (let y = -ryi; y <= ryi; y++) {
    const k = y / (ryi + 0.5);
    const w = Math.round(rxi * Math.sqrt(Math.max(0, 1 - k * k)));
    if (w > 0) g.fillRect(cxi - w, cyi + y, w * 2, 1);
  }
}
function poly(g, pts, color) {
  g.fillStyle = color; g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(Math.round(x), Math.round(y)) : g.moveTo(Math.round(x), Math.round(y)));
  g.closePath(); g.fill();
}

// ---------------------------------------------------------------------------
// Decoración por bioma (se pinta dentro de cada casilla, sin rejilla visible)
// ---------------------------------------------------------------------------
function grassTuft(g, x, y, pal, s = 1) {
  R(g, x, y - 2 * s, 1, 3 * s, pal.dark);
  R(g, x - 2 * s, y - 1 * s, 1, 3 * s, pal.dark);
  R(g, x + 2 * s, y - 2 * s, 1, 3 * s, pal.lo);
  R(g, x - 1 * s, y - 2 * s, 1, 2 * s, pal.hi);
  R(g, x + 1 * s, y - 3 * s, 1, 3 * s, pal.pale);
  R(g, x + 2 * s, y - 3 * s, 1, 1, pal.pale);
}
function flower(g, x, y, petal, center, leaf) {
  R(g, x, y + 1, 1, 3, leaf);
  R(g, x - 1, y, 1, 1, petal); R(g, x + 1, y, 1, 1, petal);
  R(g, x, y - 1, 1, 1, petal); R(g, x, y + 1, 1, 1, petal);
  R(g, x, y, 1, 1, center);
  R(g, x - 2, y + 3, 1, 1, leaf);
  R(g, x + 2, y + 2, 1, 1, leaf);
}
function pebble(g, x, y, pal, big = false) {
  if (big) {
    R(g, x, y, 4, 3, pal.dark); R(g, x + 1, y - 1, 3, 2, pal.hi); R(g, x + 1, y - 1, 2, 1, pal.pale);
  } else {
    R(g, x, y, 2, 2, pal.dark); R(g, x, y - 1, 2, 1, pal.hi);
  }
}

function decorateTile(g, type, ox, oy, wx, wy, seed, rng) {
  const pal = PAL[type];
  const h = hash2(wx, wy, seed + 17);
  const h2 = hash2(wx, wy, seed + 73);
  switch (type) {
    case T.GRASS: {
      // manchas suaves de hierba
      if (h > 0.42) { g.globalAlpha = 0.45; pxEllipse(g, ox + 8 + h2 * 16, oy + 10 + h * 14, 7 + h * 4, 4, h2 > 0.5 ? pal.lo : pal.hi); g.globalAlpha = 1; }
      if (h < 0.22) { g.globalAlpha = 0.35; pxEllipse(g, ox + 20, oy + 22, 6, 3, pal.lo); g.globalAlpha = 1; }
      const tufts = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < tufts; i++) {
        const tx = ox + 4 + Math.floor(rng() * 24), ty = oy + 6 + Math.floor(rng() * 23);
        grassTuft(g, tx, ty, pal, rng() > 0.72 ? 2 : 1);
      }
      if (rng() < 0.32) {
        const fx = ox + 5 + Math.floor(rng() * 22), fy = oy + 7 + Math.floor(rng() * 18);
        const kind = rng();
        if (kind < 0.45) { flower(g, fx, fy, '#f7ecd0', '#e6b04e', pal.dark); if (rng() < 0.5) flower(g, fx + 4, fy + 3, '#f7ecd0', '#e6b04e', pal.dark); }
        else if (kind < 0.78) flower(g, fx, fy, '#e87555', '#f5d27a', pal.dark);
        else flower(g, fx, fy, '#7fc8c2', '#f7ecd0', pal.dark);
      }
      if (rng() < 0.12) { R(g, ox + 6 + rng() * 18, oy + 8 + rng() * 16, 2, 1, '#d8c98a'); R(g, ox + 10 + rng() * 14, oy + 14 + rng() * 12, 1, 1, '#f2e6b8'); }
      break;
    }
    case T.JUNGLE: {
      g.globalAlpha = 0.5; pxEllipse(g, ox + 6 + h2 * 20, oy + 8 + h * 18, 8 + h * 3, 5, pal.lo); g.globalAlpha = 1;
      g.globalAlpha = 0.35; pxEllipse(g, ox + 10 + h * 14, oy + 16 + h2 * 12, 6, 4, pal.dark); g.globalAlpha = 1;
      // hojas anchas y helechos
      const plants = 2 + Math.floor(rng() * 2);
      for (let i = 0; i < plants; i++) {
        const px = ox + 5 + Math.floor(rng() * 22), py = oy + 8 + Math.floor(rng() * 20);
        const big = rng() > 0.45;
        if (big) {
          R(g, px - 4, py - 2, 4, 2, pal.dark); R(g, px - 5, py - 3, 4, 2, pal.hi); R(g, px - 4, py - 3, 2, 1, pal.pale);
          R(g, px + 1, py - 1, 4, 2, pal.dark); R(g, px + 1, py - 2, 4, 2, pal.hi); R(g, px + 2, py - 2, 2, 1, pal.pale);
          R(g, px, py, 1, 4, pal.hi);
        } else {
          for (let k = 0; k < 3; k++) { R(g, px + k * 3, py - 2 - (k % 2), 1, 4, pal.dark); R(g, px + k * 3, py - 4 - (k % 2), 1, 2, pal.hi); }
        }
      }
      if (rng() < 0.25) { R(g, ox + 5 + rng() * 20, oy + 21 + rng() * 6, 3, 2, rng() > 0.5 ? '#d8724f' : '#e6b04e'); }
      if (rng() < 0.22) {
        const fx = ox + 6 + Math.floor(rng() * 20), fy = oy + 8 + Math.floor(rng() * 16);
        R(g, fx, fy, 2, 2, '#f4eed8'); R(g, fx + 3, fy + 4, 2, 2, '#f4eed8'); R(g, fx + 2, fy + 2, 1, 1, '#e9c765');
      }
      break;
    }
    case T.DRY: {
      g.globalAlpha = 0.42; pxEllipse(g, ox + 8 + h2 * 16, oy + 9 + h * 16, 8, 4, h > 0.5 ? pal.lo : pal.hi); g.globalAlpha = 1;
      // tierra agrietada
      if (h2 > 0.45) {
        const sx = ox + 5 + h * 12, sy = oy + 8 + h2 * 12;
        R(g, sx, sy, 7, 1, pal.dark); R(g, sx + 5, sy + 1, 1, 4, pal.dark); R(g, sx + 2, sy - 1, 1, 2, pal.lo);
        R(g, sx + 1, sy, 3, 1, pal.hi);
      }
      // matas secas
      for (let i = 0; i < 3; i++) {
        const tx = ox + 4 + Math.floor(rng() * 24), ty = oy + 6 + Math.floor(rng() * 23);
        for (let k = -2; k <= 2; k++) {
          R(g, tx + k * 2, ty - 4 + Math.abs(k), 1, 4 - Math.abs(k), k % 2 ? pal.pale : pal.hi);
          R(g, tx + k * 2, ty, 1, 2, pal.dark);
        }
      }
      if (rng() < 0.3) pebble(g, ox + 6 + Math.floor(rng() * 20), oy + 8 + Math.floor(rng() * 20), pal, rng() > 0.6);
      if (rng() < 0.18) { R(g, ox + 6 + rng() * 18, oy + 10 + rng() * 16, 2, 2, '#8aa35f'); R(g, ox + 7 + rng() * 16, oy + 13 + rng() * 14, 1, 1, '#b9c77f'); }
      break;
    }
    case T.HIGHLAND: {
      g.globalAlpha = 0.45; pxEllipse(g, ox + 8 + h * 16, oy + 10 + h2 * 14, 8, 4, h > 0.5 ? pal.lo : pal.hi); g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        const tx = ox + 4 + Math.floor(rng() * 24), ty = oy + 7 + Math.floor(rng() * 22);
        grassTuft(g, tx, ty, { dark: pal.dark, lo: pal.lo, hi: pal.hi, pale: pal.pale }, 1);
      }
      if (rng() < 0.4) pebble(g, ox + 5 + Math.floor(rng() * 20), oy + 8 + Math.floor(rng() * 20), pal, rng() > 0.55);
      if (rng() < 0.22) { // brezo
        const fx = ox + 6 + Math.floor(rng() * 18), fy = oy + 8 + Math.floor(rng() * 16);
        R(g, fx, fy, 2, 2, '#9a8ec4'); R(g, fx + 3, fy + 2, 2, 1, '#b3a4dd'); R(g, fx + 1, fy + 1, 1, 2, pal.dark);
      }
      if (h > 0.68) { R(g, ox + 8 + h * 12, oy + 18, 5, 2, pal.dark); R(g, ox + 9 + h * 12, oy + 17, 3, 1, pal.pale); }
      break;
    }
    case T.SAND: {
      // ondulaciones de arena
      if (h > 0.25) {
        const sx = ox + 3 + Math.floor(rng() * 18), sy = oy + 6 + Math.floor(rng() * 21);
        const long = 6 + Math.floor(rng() * 6);
        R(g, sx, sy, long, 1, pal.hi); R(g, sx + 2, sy + 1, long - 3, 1, pal.lo);
      }
      for (let i = 0; i < 4; i++) R(g, ox + 2 + rng() * 29, oy + 2 + rng() * 29, 1, 1, rng() > 0.5 ? pal.pale : pal.deep);
      if (rng() < 0.09) { // concha
        const sx = ox + 6 + Math.floor(rng() * 18), sy = oy + 7 + Math.floor(rng() * 18);
        R(g, sx, sy, 4, 3, pal.deep); R(g, sx + 1, sy - 1, 2, 5, pal.pale); R(g, sx, sy, 1, 2, '#f7d9bd'); R(g, sx + 3, sy, 1, 2, '#f7d9bd'); R(g, sx + 1, sy, 1, 2, '#d9775a');
      } else if (rng() < 0.14) pebble(g, ox + 6 + Math.floor(rng() * 20), oy + 8 + Math.floor(rng() * 18), { dark: pal.deep, hi: pal.pale, pale: pal.pale });
      if (h2 < 0.16) { R(g, ox + 4 + rng() * 18, oy + 8 + rng() * 18, 2, 3, '#8aa35f'); R(g, ox + 5 + rng() * 18, oy + 10 + rng() * 14, 3, 2, '#7b9c5e'); }
      break;
    }
    case T.PATH: {
      g.globalAlpha = 0.5; pxEllipse(g, ox + 8 + h * 16, oy + 10 + h2 * 14, 7, 4, pal.lo); g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) pebble(g, ox + 4 + Math.floor(rng() * 23), oy + 5 + Math.floor(rng() * 23), { dark: pal.dark, hi: pal.hi, pale: pal.pale }, i === 0 && rng() > 0.55);
      R(g, ox + 5 + rng() * 20, oy + 8 + rng() * 20, 4, 1, pal.pale);
      R(g, ox + 8 + rng() * 16, oy + 8 + rng() * 20, 3, 1, pal.dark);
      break;
    }
    case T.ROCK: {
      // bloques angulosos
      const bx = ox + 4 + Math.floor(rng() * 12), by = oy + 6 + Math.floor(rng() * 12);
      poly(g, [[bx - 5, by + 8], [bx - 3, by + 1], [bx + 2, by - 3], [bx + 8, by], [bx + 11, by + 6], [bx + 7, by + 10], [bx, by + 10]], pal.lo);
      poly(g, [[bx - 3, by + 1], [bx + 2, by - 3], [bx + 7, by], [bx + 3, by + 4], [bx - 2, by + 5]], pal.hi);
      poly(g, [[bx + 2, by - 3], [bx + 8, by], [bx + 4, by + 2]], pal.pale);
      R(g, bx + 1, by + 6, 7, 1, pal.dark); R(g, bx + 5, by + 4, 1, 5, pal.dark);
      if (h > 0.5) { R(g, bx - 2, by + 3, 3, 2, '#6f9663'); R(g, bx + 6, by + 8, 3, 2, '#5d8058'); }
      break;
    }
    case T.CAVE_FLOOR: {
      g.globalAlpha = 0.5; pxEllipse(g, ox + 8 + h * 16, oy + 10 + h2 * 14, 8, 4, h > 0.5 ? pal.lo : pal.hi); g.globalAlpha = 1;
      const cx = ox + 4 + Math.floor(rng() * 18), cy = oy + 6 + Math.floor(rng() * 18);
      R(g, cx, cy, 7, 1, pal.dark); R(g, cx + 4, cy, 1, 4, pal.dark); R(g, cx + 7, cy + 1, 1, 3, pal.dark); R(g, cx + 1, cy - 1, 4, 1, pal.hi);
      pebble(g, ox + 5 + Math.floor(rng() * 22), oy + 6 + Math.floor(rng() * 22), { dark: pal.dark, hi: pal.hi, pale: pal.pale });
      if (rng() < 0.3) pebble(g, ox + 5 + Math.floor(rng() * 22), oy + 6 + Math.floor(rng() * 22), { dark: pal.dark, hi: pal.hi, pale: pal.pale }, true);
      if (rng() < 0.16) { R(g, ox + 6 + rng() * 18, oy + 6 + rng() * 18, 2, 2, '#5fd0c8'); R(g, ox + 8 + rng() * 16, oy + 9 + rng() * 16, 1, 1, '#a7efe2'); }
      break;
    }
    case T.CAVE_WALL: {
      // roca estratificada
      const top = h > 0.5 ? pal.hi : pal.base;
      R(g, ox, oy, TS, TS, pal.base);
      poly(g, [[ox, oy + 6 + h * 4], [ox + 8, oy + 1 + h * 3], [ox + 18, oy + 4 + h2 * 4], [ox + 24, oy + 9], [ox + 15, oy + 14], [ox + 3, oy + 12]], top);
      poly(g, [[ox + 18, oy + 4 + h2 * 4], [ox + 31, oy + 2 + h * 3], [ox + 31, oy + 15], [ox + 24, oy + 9]], pal.lo);
      R(g, ox + 4, oy + 19, 12, 2, pal.lo); R(g, ox + 10, oy + 22, 10, 1, pal.dark); R(g, ox + 18, oy + 17, 8, 1, pal.hi);
      R(g, ox + 7, oy + 4 + h * 3, 5, 1, pal.hi); R(g, ox + 22, oy + 7, 4, 1, pal.pale);
      if (h2 > 0.55) { R(g, ox + 2, oy + 24, 6, 3, pal.lo); R(g, ox + 4, oy + 23, 3, 1, pal.hi); }
      break;
    }
    default: break;
  }
}

function renderChunk(g, world, type, cx, cy) {
  const seed = world.seed;
  const rng = mulberry32((seed ^ (type * 2654435761) ^ (cx * 73856093) ^ (cy * 19349663)) >>> 0);
  const x0 = cx * CHUNK, y0 = cy * CHUNK;
  const tiles = world.tiles, w = world.w, h = world.h;
  for (let ly = 0; ly < CHUNK; ly++) {
    const wy = y0 + ly; if (wy < 0 || wy >= h) continue;
    for (let lx = 0; lx < CHUNK; lx++) {
      const wx = x0 + lx; if (wx < 0 || wx >= w) continue;
      if (tiles[wy * w + wx] !== type) continue;
      const ox = lx * TS, oy = ly * TS;
      R(g, ox, oy, TS, TS, PAL[type].base);
      if (type === T.DEEP || type === T.WATER || type === T.SHALLOW || type === T.CAVE_WATER) {
        // variación muy sutil para que el mar no sea plano
        if (hash2(wx, wy, seed + 201) > 0.6) { g.globalAlpha = 0.18; pxEllipse(g, ox + 16, oy + 16, 12, 6, PAL[type].lo); g.globalAlpha = 1; }
      } else {
        decorateTile(g, type, ox, oy, wx, wy, seed, rng);
      }
    }
  }
}

function getChunk(world, type, cx, cy) {
  const key = `${world.id}:${world.seed}:${type}:${cx},${cy}`;
  let cv = chunkCache.get(key);
  if (cv) { chunkCache.delete(key); chunkCache.set(key, cv); return cv; }
  const [c, g] = canvas2d(CS, CS);
  renderChunk(g, world, type, cx, cy);
  chunkCache.set(key, c);
  if (chunkCache.size > 72) chunkCache.delete(chunkCache.keys().next().value);
  return c;
}

// ---------------------------------------------------------------------------
// Dibujo principal del terreno
// ---------------------------------------------------------------------------
export function drawTerrain(ctx, world, x0, y0, x1, y1, now) {
  const w = world.w, h = world.h, tiles = world.tiles;
  const c0x = Math.floor(x0 / CHUNK), c1x = Math.floor(x1 / CHUNK);
  const c0y = Math.floor(y0 / CHUNK), c1y = Math.floor(y1 / CHUNK);
  // 1. Bloques base en caché
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    const seen = new Set();
    for (let ly = Math.max(0, cy * CHUNK); ly <= Math.min(h - 1, (cy + 1) * CHUNK - 1); ly++) {
      for (let lx = Math.max(0, cx * CHUNK); lx <= Math.min(w - 1, (cx + 1) * CHUNK - 1); lx++) {
        const type = tiles[ly * w + lx];
        if (seen.has(type)) continue;
        seen.add(type);
        ctx.drawImage(getChunk(world, type, cx, cy), cx * CS, cy * CS);
      }
    }
  }
  // 2. Agua animada y espuma
  drawWaterLife(ctx, world, x0, y0, x1, y1, now);
  // 3. Bordes orgánicos entre biomas
  drawEdges(ctx, world, x0, y0, x1, y1, now);
  // 4. Muros de cueva con relieve frontal
  if (world.isCave) drawCaveWalls(ctx, world, x0, y0, x1, y1);
}

function tileSafe(world, x, y) {
  if (x < 0 || y < 0 || x >= world.w || y >= world.h) return T.DEEP;
  return world.tiles[y * world.w + x];
}

function drawWaterLife(ctx, world, x0, y0, x1, y1, t) {
  const { tiles, w, seed } = world;
  const cave = world.isCave;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const type = tiles[ty * w + tx];
    if (!WATERISH.has(type)) continue;
    const px = tx * TS, py = ty * TS;
    const pal = PAL[type];
    const h = hash2(tx, ty, seed + 41);
    const h2 = hash2(tx, ty, seed + 57);
    if (type === T.SHALLOW || type === T.CAVE_WATER) {
      gWash(ctx, px, py, pal, type, h, t);
      // destellos de corriente
      const ph = t * 1.15 + tx * 0.83 + ty * 0.61;
      const s = Math.sin(ph);
      if (s > 0.1) {
        const a = 0.25 + 0.5 * s;
        const wx = px + 5 + (h * 18), wy = py + 6 + (h2 * 18);
        R(ctx, wx, wy, 6 + (h2 > 0.5 ? 3 : 0), 1, `rgba(214,246,232,${a * 0.6})`);
        R(ctx, wx + 2, wy + 1, 4, 1, `rgba(214,246,232,${a * 0.3})`);
      }
      const caust = Math.sin(ph * 0.5 + 1.3);
      if (caust > 0.45) {
        const cx = px + 4 + h2 * 20, cy = py + 5 + h * 20;
        R(ctx, cx, cy, 4, 1, `rgba(20,80,86,${0.35 * caust})`);
        R(ctx, cx + 1, cy + 1, 2, 1, `rgba(20,80,86,${0.25 * caust})`);
      }
    } else {
      // olas largas y suaves en aguas profundas
      const ph = t * 0.8 + tx * 0.47 + ty * 0.39 + h * 3;
      const s = Math.sin(ph);
      if (s > 0.52) {
        const a = (s - 0.52) * 0.85;
        const wx = px + 4 + h2 * 14, wy = py + 5 + h * 20;
        R(ctx, wx, wy, 7 + (h > 0.5 ? 4 : 0), 1, `rgba(108,177,184,${a * 0.5})`);
        R(ctx, wx + 2, wy + 1, 4, 1, `rgba(108,177,184,${a * 0.28})`);
      }
      if (h2 > 0.78) {
        const b = Math.sin(t * 1.6 + h * 14 + tx);
        if (b > 0.86) R(ctx, px + 8 + h * 16, py + 12 + h2 * 10, 2, 2, 'rgba(190,235,220,.5)');
      }
    }
    // espuma y calado en costas
    for (let d = 0; d < 4; d++) {
      const nx = tx + [0, 1, 0, -1][d], ny = ty + [-1, 0, 1, 0][d];
      const nt = tileSafe(world, nx, ny);
      const isLandN = LANDISH.has(nt);
      if (isLandN) drawSurfEdge(ctx, px, py, d, tx, ty, type, t, h, seed, cave);
      else if (WATERISH.has(nt) && !cave) {
        const rT = RANK[type], rN = RANK[nt];
        if (rT !== undefined && rN !== undefined && rT < rN) {
          // agua profunda junto a agua somera: mezcla punteada
          drawRippleBlend(ctx, px, py, d, tiles[ny * world.w + nx], tx, ty, type);
        }
      }
    }
  }
}

function gWash(ctx, px, py, pal, type, h, t) {
  // parches de luz submarina que respiran despacio
  const k = Math.sin(t * 0.7 + h * 6.28);
  if (k > 0.2) {
    ctx.globalAlpha = 0.14 * k;
    R(ctx, px + 5, py + 7 + h * 8, 12, 2, pal.hi);
    R(ctx, px + 10, py + 9 + h * 8, 7, 1, pal.hi);
    ctx.globalAlpha = 1;
  }
}

function drawRippleBlend(ctx, px, py, dir, deeperNeighborType, tx, ty, curType) {
  const deep = curType, shallowT = deeperNeighborType;
  // Mezcla directamente el color del vecino más somero sobre el borde del tile profundo.
  const col = PAL[shallowT]?.base || '#2b8a8d';
  const colHi = PAL[shallowT]?.hi || '#48a6a1';
  ctx.save();
  ctx.globalAlpha = 0.55;
  for (let u = 0; u < TS; u += 4) {
    const ph = hash2(tx * 4 + (dir === 0 || dir === 2 ? u : 0), ty * 4 + (dir === 0 || dir === 2 ? 0 : u), 311);
    const dep = 2 + Math.floor(ph * 3) * 2;
    if (dir === 0) { R(ctx, px + u, py, 4, dep, col); R(ctx, px + u, py, 4, 1, colHi); }
    else if (dir === 1) { R(ctx, px + TS - dep, py + u, dep, 4, col); R(ctx, px + TS - 1, py + u, 1, 4, colHi); }
    else if (dir === 2) { R(ctx, px + u, py + TS - dep, 4, dep, col); R(ctx, px + u, py + TS - 1, 4, 1, colHi); }
    else { R(ctx, px, py + u, dep, 4, col); R(ctx, px, py + u, 1, 4, colHi); }
  }
  ctx.restore();
}

function drawSurfEdge(ctx, px, py, dir, tx, ty, type, t, h, seed, cave) {
  const horiz = dir === 0 || dir === 2;
  const len = TS;
  const baseDepth = (type === T.SHALLOW ? 7 : 5);
  // franja de agua somera/clara junto a la orilla
  ctx.save();
  // 1. halo turquesa
  for (let u = 0; u < len; u += 2) {
    const n = hash2((tx * 32 + (horiz ? u : 0)), (ty * 32 + (horiz ? 0 : u)), seed + dir * 7);
    const pulse = Math.sin(t * 1.9 + u * 0.28 + tx * 0.6 + ty * 0.45 + (horiz ? 0 : 1.4));
    const d = baseDepth + Math.round(n * 3 + pulse * 1.6);
    paintEdgeBand(ctx, px, py, dir, u, 2, d, cave ? 'rgba(66,170,174,.26)' : 'rgba(124,214,196,.34)');
  }
  // 2. espuma que respira
  for (let u = 0; u < len; u += 2) {
    const n = hash2(tx * 17 + (horiz ? u : 3), ty * 17 + (horiz ? 5 : u), seed + 91 + dir * 13);
    const wave = Math.sin(t * 2.4 + u * 0.38 + tx * 0.9 + ty * 0.7 + dir * 1.1);
    const foamD = 2 + (n > 0.62 ? 1 : 0) + (wave > 0.15 ? 1 : 0);
    if (wave > -0.72 || n > 0.45) {
      paintEdgeBand(ctx, px, py, dir, u, 2, foamD, cave ? 'rgba(150,230,225,.7)' : 'rgba(238,248,231,.86)');
    }
    // línea fina de espuma retirada
    if (wave > 0.55) {
      const off = 3 + Math.round((wave - 0.55) * 6 + n * 2);
      paintEdgeBand(ctx, px, py, dir, u, 2, 1, cave ? 'rgba(160,236,230,.42)' : 'rgba(232,247,236,.5)', off);
    }
  }
  ctx.restore();
}

function paintEdgeBand(ctx, px, py, dir, u, width, depth, color, offset = 0) {
  ctx.fillStyle = color;
  if (dir === 0) ctx.fillRect(px + u, py + offset, width, depth);
  else if (dir === 1) ctx.fillRect(px + TS - offset - depth, py + u, depth, width);
  else if (dir === 2) ctx.fillRect(px + u, py + TS - offset - depth, width, depth);
  else ctx.fillRect(px + offset, py + u, depth, width);
}

function drawEdges(ctx, world, x0, y0, x1, y1, t) {
  const { tiles, w, seed } = world;
  for (let ty = y0; ty <= y1 + 1; ty++) {
    if (ty < 0 || ty >= world.h) continue;
    for (let tx = x0 - 1; tx <= x1 + 1; tx++) {
      if (tx < 0 || tx >= w) continue;
      const type = tiles[ty * w + tx];
      if (WATERISH.has(type)) continue; // la costa de agua ya se pinta en drawWaterLife
      const px = tx * TS, py = ty * TS;
      const curSand = type === T.SAND, curSoft = SOFT_LAND.has(type), curPath = type === T.PATH, curRock = type === T.ROCK;
      const caveFloor = type === T.CAVE_FLOOR;
      for (let d = 0; d < 4; d++) {
        const nx = tx + [0, 1, 0, -1][d], ny = ty + [-1, 0, 1, 0][d];
        if (nx < 0 || ny < 0 || nx >= w || ny >= world.h) continue;
        const nt = tiles[ny * w + nx];
        if (nt === type) continue;
        const nWater = WATERISH.has(nt), nSand = nt === T.SAND, nSoft = SOFT_LAND.has(nt), nPath = nt === T.PATH, nRock = nt === T.ROCK;
        if (nWater) {
          // orilla seca: arena húmeda y sombra de tierra
          if (curSand) {
            for (let u = 0; u < TS; u += 2) {
              const n = hash2(tx * 13 + (d < 2 ? u : 0), ty * 13 + (d < 2 ? 0 : u), seed + 133 + d);
              const dep = 5 + Math.floor(n * 2) * 2;
              paintEdgeBand(ctx, px, py, d, u, 2, dep, '#b59465');
              paintEdgeBand(ctx, px, py, d, u, 2, 2 + (n > 0.5 ? 2 : 0), '#9e7e57');
              if (n > 0.68) paintEdgeBand(ctx, px, py, d, u, 2, 1, 'rgba(255,244,214,.35)', 1);
            }
          } else {
            for (let u = 0; u < TS; u += 2) {
              const n = hash2(tx * 11 + (d < 2 ? u : 0), ty * 11 + (d < 2 ? 0 : u), seed + 151 + d);
              const dep = 2 + (n > 0.5 ? 2 : 0);
              paintEdgeBand(ctx, px, py, d, u, 2, dep, 'rgba(24,44,39,.28)');
              paintEdgeBand(ctx, px, py, d, u, 2, 1, 'rgba(15,28,28,.35)');
            }
          }
        } else if (curSand && nSoft) {
          // la hierba se derrama sobre la arena
          const sp = nSoft ? edgeSpecies(nt) : null;
          for (let u = 0; u < TS; u += 2) {
            const n = hash2(tx * 19 + (d < 2 ? u : 0), ty * 19 + (d < 2 ? 0 : u), seed + 211 + d * 3);
            const n2 = hash2(tx * 23 + (d < 2 ? u : 7), ty * 23 + (d < 2 ? 5 : u), seed + 307 + d);
            const dep = 2 + Math.floor(n * 2) + (n2 > 0.74 ? 2 : 0) + (n2 > 0.92 ? 2 : 0);
            paintEdgeBand(ctx, px, py, d, u, 2, dep, sp.spill);
            paintEdgeBand(ctx, px, py, d, u, 2, 2, sp.dark, Math.max(0, Math.min(dep - 2, 0)));
            paintEdgeBand(ctx, px, py, d, u, 2, 1, sp.spill, dep - 1); // borde de hojas
            paintEdgeBand(ctx, px, py, d, u, 2, 1, 'rgba(32,52,38,.28)', dep);
            if (n2 > 0.88) paintEdgeBand(ctx, px, py, d, u, 2, 3, sp.tip, dep + 1); // brizna
          }
        } else if (curSoft && nSand) {
          // lengua de arena que entra en el prado
          for (let u = 0; u < TS; u += 2) {
            const n = hash2(tx * 29 + (d < 2 ? u : 0), ty * 29 + (d < 2 ? 0 : u), seed + 401 + d);
            if (n > 0.28) {
              const dep = 1 + Math.floor(n * 3);
              paintEdgeBand(ctx, px, py, d, u, 2, dep, PAL[T.SAND].base);
              paintEdgeBand(ctx, px, py, d, u, 2, 1, PAL[T.SAND].hi, 0);
              if (n > 0.75) paintEdgeBand(ctx, px, py, d, u, 2, 1, PAL[T.SAND].lo, dep - 1);
            }
          }
        } else if ((curSoft || curPath || curSand) && nPath && !curPath) {
          for (let u = 0; u < TS; u += 2) {
            const n = hash2(tx * 31 + (d < 2 ? u : 0), ty * 31 + (d < 2 ? 0 : u), seed + 503 + d);
            if (n > 0.3) {
              const dep = 1 + Math.floor(n * 3);
              paintEdgeBand(ctx, px, py, d, u, 2, dep, PAL[T.PATH].lo);
              if (n > 0.6) paintEdgeBand(ctx, px, py, d, u, 2, 1, PAL[T.PATH].base, 0);
            }
          }
        } else if (curPath && (nSoft || nSand)) {
          for (let u = 0; u < TS; u += 2) {
            const n = hash2(tx * 37 + (d < 2 ? u : 0), ty * 37 + (d < 2 ? 0 : u), seed + 601 + d);
            const dep = 1 + Math.floor(n * 2.4);
            const sp = nSand ? PAL[T.SAND] : edgeSpecies(nt);
            paintEdgeBand(ctx, px, py, d, u, 2, dep, nSand ? sp.base : sp.spill);
            if (n > 0.55) paintEdgeBand(ctx, px, py, d, u, 2, 1, nSand ? sp.hi : sp.tip, 0);
          }
        } else if (curSoft && nSoft) {
          // transición entre prados (p. ej. sabana → pradera): mezcla suave
          const sp = edgeSpecies(nt);
          for (let u = 0; u < TS; u += 2) {
            const n = hash2(tx * 43 + (d < 2 ? u : 0), ty * 43 + (d < 2 ? 0 : u), seed + 701 + d);
            if (n > 0.42) paintEdgeBand(ctx, px, py, d, u, 2, 1 + Math.floor(n * 2.5), sp.spill);
          }
        }
        if (nRock && !curRock && !caveFloor) {
          for (let u = 0; u < TS; u += 2) {
            const n = hash2(tx * 47 + (d < 2 ? u : 0), ty * 47 + (d < 2 ? 0 : u), seed + 809 + d);
            paintEdgeBand(ctx, px, py, d, u, 2, 2 + (n > 0.45 ? 2 : 0), 'rgba(24,36,40,.26)');
          }
        }
      }
    }
  }
}

const SPECIES = {
  [T.GRASS]:  { spill: '#5f9b5b', dark: '#3f774c', tip: '#86ba6b' },
  [T.JUNGLE]: { spill: '#3e7f58', dark: '#2a6047', tip: '#62a36d' },
  [T.DRY]:    { spill: '#b39a65', dark: '#8d764b', tip: '#d8bf88' },
  [T.HIGHLAND]: { spill: '#8a9077', dark: '#666f5d', tip: '#b5b696' },
};
const edgeSpecies = t => SPECIES[t] || SPECIES[T.GRASS];

function drawCaveWalls(ctx, world, x0, y0, x1, y1) {
  const { tiles, w } = world;
  for (let ty = y0; ty <= y1 + 1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (ty < 0 || tx < 0 || ty >= world.h || tx >= w) continue;
    if (tiles[ty * w + tx] !== T.CAVE_WALL) continue;
    const px = tx * TS, py = ty * TS;
    if (tileSafe(world, tx, ty + 1) === T.CAVE_FLOOR) {
      // frente del muro: cornisa iluminada + sombra proyectada en el suelo
      R(ctx, px, py + TS - 10, TS, 10, '#1b2b34');
      R(ctx, px, py + TS - 10, TS, 2, '#3a515a');
      R(ctx, px + 2, py + TS - 8, 9, 2, '#263b45'); R(ctx, px + 15, py + TS - 6, 11, 2, '#13222b');
      R(ctx, px, py + TS - 3, TS, 3, '#0a141b');
      // sombra sobre el suelo
      for (let k = 0; k < 4; k++) R(ctx, px, py + TS + k * 2, TS, 2, `rgba(5,12,18,${0.32 - k * 0.07})`);
    } else if (tileSafe(world, tx, ty - 1) === T.CAVE_FLOOR) {
      R(ctx, px, py, TS, 3, '#415862'); R(ctx, px, py + 3, TS, 2, '#243842');
    }
    if (tileSafe(world, tx - 1, ty) === T.CAVE_FLOOR) {
      R(ctx, px, py, 3, TS, '#2e444e'); R(ctx, px + 3, py, 2, TS, 'rgba(8,16,22,.45)');
    } else if (tileSafe(world, tx + 1, ty) === T.CAVE_FLOOR) {
      R(ctx, px + TS - 4, py, 4, TS, '#0b151c'); R(ctx, px + TS - 6, py, 2, TS, 'rgba(8,16,22,.35)');
    }
  }
}
