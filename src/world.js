// Generación procedural determinista de islas, cuevas, recursos, POIs y navegación.
import { ISLANDS, MAJOR_IDS, MINOR_IDS } from './data_content.js';
import { mulberry32, hash2, fbm, clamp, smoothstep, dist } from './utils.js';

export const TILE = 32;
export const T = { DEEP: 0, WATER: 1, SHALLOW: 2, SAND: 3, GRASS: 4, JUNGLE: 5, DRY: 6, HIGHLAND: 7, ROCK: 8, PATH: 9, CAVE_FLOOR: 10, CAVE_WALL: 11, CAVE_WATER: 12 };
export const WALKABLE = new Set([T.SAND, T.GRASS, T.JUNGLE, T.DRY, T.HIGHLAND, T.PATH, T.CAVE_FLOOR]);
export const WATERISH = new Set([T.DEEP, T.WATER, T.SHALLOW, T.CAVE_WATER]);
export const LAND = new Set([T.SAND, T.GRASS, T.JUNGLE, T.DRY, T.HIGHLAND, T.ROCK, T.PATH]);
export const GRASSY = new Set([T.GRASS, T.JUNGLE, T.DRY, T.HIGHLAND]);
export const key = (x, y) => `${x},${y}`;
export const isWater = t => WATERISH.has(t);
export const isLand = t => LAND.has(t);

// ---------------------------------------------------------------------------
// Utilidades de rejilla
// ---------------------------------------------------------------------------
function computeWaterDist(w, h, tiles) {
  const d = new Int16Array(w * h).fill(9999);
  const q = new Int32Array(w * h); let qh = 0, qt = 0;
  for (let i = 0; i < w * h; i++) if (WATERISH.has(tiles[i])) { d[i] = 0; q[qt++] = i; }
  while (qh < qt) {
    const i = q[qh++], x = i % w, y = (i / w) | 0, nd = d[i] + 1;
    if (x > 0 && d[i - 1] > nd) { d[i - 1] = nd; q[qt++] = i - 1; }
    if (x < w - 1 && d[i + 1] > nd) { d[i + 1] = nd; q[qt++] = i + 1; }
    if (y > 0 && d[i - w] > nd) { d[i - w] = nd; q[qt++] = i - w; }
    if (y < h - 1 && d[i + w] > nd) { d[i + w] = nd; q[qt++] = i + w; }
  }
  return d;
}
function flatness(tiles, w, h, cx, cy, r) {
  let ok = 0, total = 0;
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    total++; if (x >= 0 && y >= 0 && x < w && y < h && WALKABLE.has(tiles[y * w + x])) ok++;
  }
  return ok / total;
}
function findSettlement(w, h, tiles, distW, targetX, targetY, mode = 'camp') {
  let best = null, bestScore = -1e9;
  for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) {
    const t = tiles[y * w + x];
    if (!WALKABLE.has(t)) continue;
    const dw = distW[y * w + x];
    const flat = flatness(tiles, w, h, x, y, mode === 'camp' ? 4 : 2);
    let score;
    if (mode === 'camp') {
      if (dw < 4 || dw > 13 || flat < 0.62) continue;
      score = flat * 5 - Math.abs(dw - 7.5) * 0.55 - dist(x, y, targetX, targetY) * 0.11;
      if (t === T.SAND) score -= 0.8;
    } else {
      if (dw !== 1 || t === T.ROCK) continue;
      const nearWater = (() => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const tt = tiles[(y + dy) * w + (x + dx)]; if (tt === T.SHALLOW || tt === T.WATER) return true; } return false; })();
      if (!nearWater) continue;
      score = flat * 4 - dist(x, y, targetX, targetY) * 0.16 + (t === T.SAND ? 1.4 : 0) + (y / h) * 0.8;
    }
    if (score > bestScore) { bestScore = score; best = { x, y }; }
  }
  if (!best) {
    // Respaldo: cualquier tierra transitable
    for (let y = 2; y < h - 2 && !best; y++) for (let x = 2; x < w - 2 && !best; x++) if (WALKABLE.has(tiles[y * w + x])) best = { x, y };
  }
  return best || { x: (w / 2) | 0, y: (h / 2) | 0 };
}

// ---------------------------------------------------------------------------
// Generación de isla de superficie
// ---------------------------------------------------------------------------
export function generateSurface(islandId, seedBase = 0) {
  const def = ISLANDS[islandId];
  const w = def.w, h = def.h, seed = (def.seed ^ (seedBase * 7919)) >>> 0;
  const rng = mulberry32(seed);
  const tiles = new Uint8Array(w * h), elev = new Float32Array(w * h), variant = new Uint8Array(w * h), edges = new Uint8Array(w * h);
  const off = (seed % 1000) * 0.013;
  const b = def.biome || {};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = ((x + 0.5) / w) * 2 - 1, ny = ((y + 0.5) / h) * 2 - 1;
    let rx = nx, ry = ny;
    const ang = Math.atan2(ny, nx);
    if (def.shape === 'pear') { ry = ny < 0 ? ny * 1.13 : ny * 0.86; rx *= 1.02; }
    else if (def.shape === 'lobed') { const m = 1 - 0.16 * Math.cos(3 * ang) - 0.08 * Math.sin(5 * ang); rx *= m; ry *= m; }
    else if (def.shape === 'claw') { const m = 1 - 0.14 * Math.cos(4 * ang + 0.6) - 0.06 * Math.sin(3 * ang); rx *= m; ry *= m; }
    else if (def.shape === 'needle') { rx *= 1.28; ry *= 0.92; }
    const r = Math.sqrt(rx * rx + ry * ry);
    let base = 1 - r * 1.12;
    if (def.shape === 'lagoon') base -= 0.82 * smoothstep(0.36, 0.1, r);
    const n1 = fbm((x / w) * 4.2 + off, (y / h) * 4.2 + off, seed, 4) - 0.5;
    const n2 = fbm((x / w) * 11 + off * 2, (y / h) * 11 + off * 2, seed + 91, 3) - 0.5;
    const val = base + n1 * 0.62 + n2 * 0.16;
    elev[y * w + x] = val;
    let t;
    if (val < 0.0) t = T.DEEP;
    else if (val < 0.07) t = T.WATER;
    else if (val < 0.15) t = T.SHALLOW;
    else if (val < 0.215) t = T.SAND;
    else {
      const lush = fbm((x / w) * 7 + off, (y / h) * 7 + off, seed + 33, 3);
      if (val > 0.88 + (b.rock || 0) * 0.22) t = T.ROCK;
      else if (val > 0.74 + (b.rock || 0) * 0.14) t = T.HIGHLAND;
      else if ((b.mos || 0) > 0.12 || lush > 0.58) t = T.JUNGLE;
      else if ((b.heat || 0) > 0.08 || (b.rock || 0) > 0.18) t = T.DRY;
      else t = T.GRASS;
    }
    tiles[y * w + x] = t;
    variant[y * w + x] = Math.floor(hash2(x, y, seed + 5) * 6);
  }
  // Asegurar un núcleo de tierra en el centro si el ruido lo rompió
  const cx0 = (w / 2) | 0, cy0 = (h / 2) | 0;
  if (def.shape !== 'lagoon' && !WALKABLE.has(tiles[cy0 * w + cx0])) {
    for (let y = cy0 - 3; y <= cy0 + 3; y++) for (let x = cx0 - 3; x <= cx0 + 3; x++) if (x > 0 && y > 0 && x < w - 1 && y < h - 1) tiles[y * w + x] = T.GRASS;
  }
  const distW = computeWaterDist(w, h, tiles);
  const world = {
    id: islandId, def, isCave: false, w, h, tiles, elev, variant, edges, distW, seed,
    nodes: [], pois: [], solids: new Set(), buildingSolids: new Set(), buckets: new Map(), camp: null, port: null, arrival: null,
  };
  // Campamento / puerto
  let campTile, portTile;
  if (islandId === 'major_00') {
    campTile = findSettlement(w, h, tiles, distW, w * 0.47, h * 0.56, 'camp');
    // Puerto: orilla transitable más cercana al campamento
    let best = null, bd = 1e9;
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      if (tiles[y * w + x] !== T.SAND || distW[y * w + x] !== 1) continue;
      const d = dist(x, y, campTile.x, campTile.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    portTile = best || findSettlement(w, h, tiles, distW, campTile.x, campTile.y + 12, 'port');
  } else {
    portTile = findSettlement(w, h, tiles, distW, w * 0.5, h * 0.62, 'port');
    campTile = portTile;
  }
  // Despeje del campamento
  if (islandId === 'major_00') {
    for (let y = campTile.y - 5; y <= campTile.y + 5; y++) for (let x = campTile.x - 5; x <= campTile.x + 5; x++) {
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
      const d = dist(x, y, campTile.x, campTile.y);
      if (d > 5.2) continue;
      const i = y * w + x;
      if (WALKABLE.has(tiles[i])) tiles[i] = d < 1.9 ? T.PATH : T.GRASS;
    }
  }
  // Despeje suave del puerto
  for (let y = portTile.y - 3; y <= portTile.y + 3; y++) for (let x = portTile.x - 3; x <= portTile.x + 3; x++) {
    if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
    const i = y * w + x;
    if (WALKABLE.has(tiles[i]) && tiles[i] !== T.SAND && dist(x, y, portTile.x, portTile.y) < 2.6) tiles[i] = T.GRASS;
  }
  world.camp = { x: campTile.x + 0.5, y: campTile.y + 0.5, tx: campTile.x, ty: campTile.y };
  world.port = { x: portTile.x + 0.5, y: portTile.y + 0.5, tx: portTile.x, ty: portTile.y };
  world.arrival = { x: portTile.x + 0.5, y: portTile.y + 0.5 };
  // Sendero del campamento al puerto
  if (islandId === 'major_00') {
    const steps = Math.ceil(dist(campTile.x, campTile.y, portTile.x, portTile.y) * 2);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, px = Math.round(campTile.x + (portTile.x - campTile.x) * t), py = Math.round(campTile.y + (portTile.y - campTile.y) * t);
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) {
        const x = px + ox, y = py + oy; if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
        const i = y * w + x; if (WALKABLE.has(tiles[i]) && tiles[i] !== T.SAND && tiles[i] !== T.PATH) tiles[i] = T.PATH;
      }
    }
  }
  // Recalcular distancias de agua tras despejar (no cambia la tierra, pero sí para colocación)
  // Resolución de POIs
  const pois = [];
  const occupied = new Map(); // "x,y" -> poi
  const isFree = (x, y, margin = 2) => {
    for (let dy = -margin; dy <= margin; dy++) for (let dx = -margin; dx <= margin; dx++) if (occupied.has(key(x + dx, y + dy))) return false;
    return true;
  };
  const markFootprint = (poi, solidRadius = 0) => {
    const r = solidRadius;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = Math.round(poi.x - 0.5) + dx, y = Math.round(poi.y - 0.5) + dy;
      occupied.set(key(x, y), poi);
      if (r > 0 && dx >= 0 && dy >= 0) world.solids.add(key(x, y));
    }
  };
  const terrainScore = (t, where) => {
    if (where === 'beach') return t === T.SAND ? 0 : 100;
    if (where === 'high') return t === T.HIGHLAND ? 0 : (GRASSY.has(t) ? 2 : 100);
    if (where === 'dry') return (t === T.GRASS || t === T.DRY || t === T.HIGHLAND) ? 0 : 100;
    if (where === 'cave') return (t === T.GRASS || t === T.DRY || t === T.HIGHLAND || t === T.JUNGLE) ? 0 : 100;
    return WALKABLE.has(t) ? 0 : 100;
  };
  const findSpot = (tx, ty, where, maxR = 26) => {
    const wantWater = where === 'shallow';
    let best = null, bestScore = 1e9;
    for (let r = 0; r <= maxR; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = Math.round(tx) + dx, y = Math.round(ty) + dy;
        if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) continue;
        const t = tiles[y * w + x];
        let ok = false;
        if (wantWater) {
          if (t !== T.SHALLOW) continue;
          let adj = false;
          for (let oy = -1; oy <= 1 && !adj; oy++) for (let ox = -1; ox <= 1; ox++) if (WALKABLE.has(tiles[(y + oy) * w + (x + ox)])) { adj = true; break; }
          if (!adj) continue; ok = true;
        } else {
          if (!WALKABLE.has(t)) continue;
          const ts = terrainScore(t, where);
          if (ts >= 100) continue;
          ok = true;
        }
        if (!ok) continue;
        const sc = r + terrainScore(t, where) * 0.6 + (isFree(x, y, 2) ? 0 : 12);
        if (sc < bestScore) { bestScore = sc; best = { x, y, t }; }
      }
      if (best && r >= 4) break;
    }
    if (!best) {
      // último recurso: cualquier tierra transitable
      for (let r = 0; r < 40 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r && !best; dx++) {
        const x = Math.round(tx) + dx, y = Math.round(ty) + dy;
        if (x > 1 && y > 1 && x < w - 2 && y < h - 2 && WALKABLE.has(tiles[y * w + x])) best = { x, y, t: tiles[y * w + x] };
      }
    }
    return best || { x: Math.round(tx), y: Math.round(ty), t: T.GRASS };
  };
  const resolveTarget = (p) => {
    if (p.near === 'camp') return { x: world.camp.tx + (p.dx || 0), y: world.camp.ty + (p.dy || 0) };
    if (p.near === 'port') return { x: world.port.tx + (p.dx || 0), y: world.port.ty + (p.dy || 0) };
    if (p.near === 'poi' && p.anchor) {
      const a = pois.find(q => q.id === p.anchor);
      if (a) return { x: Math.round(a.x - 0.5) + (p.dx || 0), y: Math.round(a.y - 0.5) + (p.dy || 0) };
    }
    if (p.near === 'frac') return { x: (p.fx ?? 0.5) * w, y: (p.fy ?? 0.5) * h };
    return { x: w / 2, y: h / 2 };
  };
  const solidRadiusFor = (type) => (type === 'tower' || type === 'station' || type === 'ruin' || type === 'wreck') ? 1 : (type === 'cave' ? 0 : 0);
  // Orden: primero los anclas, luego el resto
  const defs = def.pois || [];
  const ordered = [...defs.filter(p => p.near !== 'poi'), ...defs.filter(p => p.near === 'poi')];
  for (const p of ordered) {
    const target = resolveTarget(p);
    const spot = findSpot(target.x, target.y, p.where || 'land');
    const poi = { ...p, x: spot.x + 0.5, y: spot.y + 0.5, tx: spot.x, ty: spot.y, solid: solidRadiusFor(p.type) > 0 };
    pois.push(poi);
    markFootprint(poi, solidRadiusFor(p.type));
  }
  // Rasgo característico de los islotes: un pecio o unas ruinas que saquear
  if (def.kind === 'minor' && (def.feature === 'wreck' || def.feature === 'ruin') && !pois.some(q => q.type === def.feature)) {
    const feat = def.feature;
    const fx = feat === 'wreck' ? 0.68 : 0.48, fy = feat === 'wreck' ? 0.66 : 0.40;
    const spot = findSpot(fx * w, fy * h, feat === 'wreck' ? 'beach' : 'dry');
    const fpoi = { id: `${feat}_${islandId}`, type: feat, feature: true, x: spot.x + 0.5, y: spot.y + 0.5, tx: spot.x, ty: spot.y, solid: true };
    pois.push(fpoi);
    markFootprint(fpoi, 1);
  }
  // Puerto como POI interaccionable
  const portPoi = { id: 'port_' + islandId, type: 'port', x: world.port.x, y: world.port.y, tx: world.port.tx, ty: world.port.ty, solid: false, special: true };
  pois.push(portPoi); occupied.set(key(world.port.tx, world.port.ty), portPoi);
  world.pois = pois;
  // Generar recursos
  const nodes = [], nodeBuckets = new Map();
  const nodeAt = new Map();
  const nearPOI = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (occupied.has(key(x + dx, y + dy))) return true; return false; };
  const tooCloseNode = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (nodeAt.has(key(x + dx, y + dy))) return true; return false; };
  const addNode = (kind, x, y, extra = {}) => {
    const id = `n_${x}_${y}`;
    if (nodeAt.has(key(x, y))) return null;
    const node = { id, kind, x: x + 0.5, y: y + 0.5, tx: x, ty: y, seed: Math.floor(hash2(x, y, seed + 17) * 1000), depletedUntil: 0, depleted: false, ...extra };
    nodes.push(node); nodeAt.set(key(x, y), node);
    const bk = `${Math.floor(x / 6)},${Math.floor(y / 6)}`;
    if (!nodeBuckets.has(bk)) nodeBuckets.set(bk, []);
    nodeBuckets.get(bk).push(node);
    return node;
  };
  const campClear = islandId === 'major_00' ? 6.5 : 0;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const t = tiles[y * w + x];
    if (!WALKABLE.has(t) || t === T.PATH) continue;
    if (islandId === 'major_00' && dist(x, y, world.camp.tx, world.camp.ty) < campClear) continue;
    if (dist(x, y, world.port.tx, world.port.ty) < 4.5) continue;
    if (nearPOI(x, y, 2)) continue;
    const r = rng();
    let kind = null, spacing = 1;
    if (t === T.SAND) {
      if (r < 0.024) { kind = 'palm'; spacing = 2; }
      else if (r < 0.046) { kind = 'fiber_bush'; }
      else if (r < 0.06) { kind = 'driftwood'; }
      else if (r < 0.066) { kind = 'fruit_bush'; }
    } else if (t === T.GRASS) {
      if (r < 0.016) { kind = 'palm'; spacing = 2; }
      else if (r < 0.05) { kind = 'tree'; spacing = 2; }
      else if (r < 0.08) { kind = 'fiber_bush'; }
      else if (r < 0.095) { kind = 'fruit_bush'; }
      else if (r < 0.108) { kind = 'herb_patch'; }
      else if (r < 0.121) { kind = 'wild_yuca'; }
      else if (r < 0.129) { kind = 'wild_corn'; }
      else if (r < 0.135) { kind = 'wild_pumpkin'; }
      else if (r < 0.143) { kind = 'boulder'; }
    } else if (t === T.JUNGLE) {
      if (r < 0.052) { kind = 'tree'; spacing = 2; }
      else if (r < 0.065) { kind = 'palm'; spacing = 2; }
      else if (r < 0.095) { kind = 'fiber_bush'; }
      else if (r < 0.116) { kind = 'fruit_bush'; }
      else if (r < 0.132) { kind = 'herb_patch'; }
      else if (r < 0.146) { kind = 'wild_yuca'; }
      else if (r < 0.154) { kind = 'wild_corn'; }
      else if (r < 0.162) { kind = 'wild_pumpkin'; }
      else if (r < 0.168) { kind = 'boulder'; }
    } else if (t === T.DRY) {
      if (r < 0.026) { kind = 'dry_tree'; spacing = 2; }
      else if (r < 0.036) { kind = 'palm'; spacing = 2; }
      else if (r < 0.06) { kind = 'fiber_bush'; }
      else if (r < 0.074) { kind = 'herb_patch'; }
      else if (r < 0.09) { kind = 'wild_yuca'; }
      else if (r < 0.1) { kind = 'wild_corn'; }
      else if (r < 0.108) { kind = 'wild_pumpkin'; }
      else if (r < 0.126) { kind = 'boulder'; }
      else if (r < 0.13) { kind = 'ore_rock'; }
    } else if (t === T.HIGHLAND) {
      if (r < 0.034) { kind = 'boulder'; }
      else if (r < 0.05) { kind = 'ore_rock'; }
      else if (r < 0.058) { kind = 'herb_patch'; }
      else if (r < 0.066) { kind = 'dry_tree'; spacing = 2; }
      else if (r < 0.072) { kind = 'clay_pit'; }
    } else if (t === T.ROCK) {
      if (r < 0.07) { kind = 'boulder'; }
      else if (r < 0.11) { kind = 'ore_rock'; }
      else if (r < 0.12) { kind = 'clay_pit'; }
    }
    if (!kind) continue;
    if (tooCloseNode(x, y, spacing)) continue;
    const extra = {};
    if (kind === 'tree') extra.variant = (b.mos || 0) > 0.12 ? 'lush' : 'jungle';
    addNode(kind, x, y, extra);
  }
  // Garantizar recursos iniciales junto al campamento de Isla Coral
  if (islandId === 'major_00') {
    const want = [['palm', 6, -2], ['fiber_bush', -5, 3], ['fiber_bush', 4, 5], ['fruit_bush', -3, -5], ['tree', 7, 4], ['herb_patch', -7, -2], ['wild_yuca', 2, -7], ['boulder', -8, 5], ['driftwood', 3, 8]];
    for (const [kind, dx, dy] of want) {
      const tx = world.camp.tx + dx, ty = world.camp.ty + dy;
      let placed = false;
      for (let r = 0; r < 5 && !placed; r++) for (let oy = -r; oy <= r && !placed; oy++) for (let ox = -r; ox <= r && !placed; ox++) {
        const x = tx + ox, y = ty + oy;
        if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) continue;
        const t = tiles[y * w + x];
        if (!WALKABLE.has(t) || t === T.PATH) continue;
        if (nearPOI(x, y, 1) || nodeAt.has(key(x, y))) continue;
        if (dist(x, y, world.camp.tx, world.camp.ty) < 4.2) continue;
        addNode(kind, x, y, kind === 'tree' ? { variant: 'jungle' } : {});
        placed = true;
      }
    }
  }
  // Descartar recursos en bolsas de tierra desconectadas de la llegada.
  const reach = new Set([key(portTile.x, portTile.y)]);
  const rq = [[portTile.x, portTile.y]];
  for (let h = 0; h < rq.length; h++) {
    const [x, y] = rq[h];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (reach.has(k) || !isWalkableTile(world, nx, ny)) continue;
      reach.add(k); rq.push([nx, ny]);
    }
  }
  const reachableNodes = nodes.filter(n => reach.has(key(n.tx, n.ty)));
  if (reachableNodes.length !== nodes.length) {
    nodes.length = 0; nodes.push(...reachableNodes);
    nodeBuckets.clear();
    for (const n of nodes) {
      const bk = `${Math.floor(n.tx / 6)},${Math.floor(n.ty / 6)}`;
      if (!nodeBuckets.has(bk)) nodeBuckets.set(bk, []);
      nodeBuckets.get(bk).push(n);
    }
  }
  world.nodes = nodes; world.buckets = nodeBuckets;
  // Calcular bordes
  computeEdges(world);
  return world;
}

export function computeEdges(world) {
  const { w, h, tiles, edges } = world;
  edges.fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, t = tiles[i];
    let m = 0;
    const check = (nx, ny, bit) => {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
      const nt = tiles[ny * w + nx];
      const waterEdge = (isWater(t) && isLand(nt)) || (isLand(t) && isWater(nt));
      const grassEdge = (GRASSY.has(t) && nt === T.SAND) || (t === T.SAND && GRASSY.has(nt));
      if (waterEdge || grassEdge) m |= bit;
    };
    check(x, y - 1, 1); check(x + 1, y, 2); check(x, y + 1, 4); check(x - 1, y, 8);
    edges[i] = m;
  }
}

// ---------------------------------------------------------------------------
// Generación de cueva
// ---------------------------------------------------------------------------
export function generateCave(islandId, seedBase = 0) {
  const def = ISLANDS[islandId];
  const w = 52, h = 38, seed = ((def.seed * 3) ^ 0x9e3779b9 ^ (seedBase * 131)) >>> 0;
  const rng = mulberry32(seed);
  let grid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) grid[y * w + x] = (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) ? 1 : (rng() < 0.44 ? 1 : 0);
  for (let it = 0; it < 4; it++) {
    const next = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) { next[y * w + x] = 1; continue; }
      let walls = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (ox || oy) walls += grid[(y + oy) * w + (x + ox)];
      next[y * w + x] = walls >= 5 ? 1 : (walls <= 3 ? 0 : grid[y * w + x]);
    }
    grid = next;
  }
  const tiles = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) tiles[i] = grid[i] ? T.CAVE_WALL : T.CAVE_FLOOR;
  const carve = (cx, cy, r) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) continue;
      if (dist(x, y, cx, cy) <= r) tiles[y * w + x] = T.CAVE_FLOOR;
    }
  };
  const corridor = (x0, y0, x1, y1, r = 1.6) => {
    const steps = Math.ceil(dist(x0, y0, x1, y1) * 2);
    for (let s = 0; s <= steps; s++) carve(x0 + (x1 - x0) * s / steps + Math.sin(s * 0.4) * 1.2, y0 + (y1 - y0) * s / steps + Math.cos(s * 0.33) * 1.2, r);
  };
  const entry = { x: 8, y: 30 }, chest = { x: 44, y: 10 };
  carve(entry.x, entry.y, 3.4); carve(26, 20, 5.5); carve(chest.x, chest.y, 3.6);
  corridor(entry.x, entry.y, 18, 24, 1.8); corridor(18, 24, 26, 20, 1.8); corridor(26, 20, 36, 15, 1.8); corridor(36, 15, chest.x, chest.y, 1.8);
  // pequeña laguna subterránea
  for (let y = 24; y <= 30; y++) for (let x = 27; x <= 35; x++) if (tiles[y * w + x] === T.CAVE_FLOOR && dist(x, y, 31, 27) < 3.2) tiles[y * w + x] = T.CAVE_WATER;
  const variant = new Uint8Array(w * h), edges = new Uint8Array(w * h), elev = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) variant[i] = Math.floor(hash2(i % w, (i / w) | 0, seed + 3) * 6);
  const world = {
    id: 'cave_' + islandId, islandId, def, isCave: true, w, h, tiles, elev, variant, edges, seed,
    nodes: [], pois: [], solids: new Set(), buildingSolids: new Set(), buckets: new Map(), camp: null, port: null, arrival: null,
    entry: { x: entry.x + 0.5, y: entry.y + 0.5 }, chestPos: { x: chest.x + 0.5, y: chest.y + 0.5 },
  };
  world.pois.push({ id: 'cave_exit_' + islandId, type: 'cave_exit', x: entry.x + 0.5, y: entry.y + 0.5, tx: entry.x, ty: entry.y, solid: false, special: true });
  world.pois.push({ id: 'cave_chest_' + islandId, type: 'chest', x: chest.x + 0.5, y: chest.y + 0.5, tx: chest.x, ty: chest.y, solid: false, special: true });
  const nodes = [], nodeBuckets = new Map(), used = new Set([key(entry.x, entry.y), key(chest.x, chest.y)]);
  const add = (kind, x, y) => {
    if (used.has(key(x, y)) || tiles[y * w + x] !== T.CAVE_FLOOR) return;
    if (dist(x, y, entry.x, entry.y) < 3 || dist(x, y, chest.x, chest.y) < 2) return;
    used.add(key(x, y));
    const node = { id: `c_${x}_${y}`, kind, x: x + 0.5, y: y + 0.5, tx: x, ty: y, seed: Math.floor(hash2(x, y, seed + 9) * 1000), depletedUntil: 0, depleted: false };
    nodes.push(node);
    const bk = `${Math.floor(x / 6)},${Math.floor(y / 6)}`;
    if (!nodeBuckets.has(bk)) nodeBuckets.set(bk, []);
    nodeBuckets.get(bk).push(node);
  };
  const floorTiles = [];
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) if (tiles[y * w + x] === T.CAVE_FLOOR) floorTiles.push([x, y]);
  for (let i = floorTiles.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [floorTiles[i], floorTiles[j]] = [floorTiles[j], floorTiles[i]]; }
  let placed = { cave_mushroom: 0, cave_crystal: 0, ore_rock: 0, boulder: 0 };
  for (const [x, y] of floorTiles) {
    const r = rng();
    if (placed.cave_mushroom < 12 && r < 0.12) { add('cave_mushroom', x, y); placed.cave_mushroom++; }
    else if (placed.cave_crystal < 9 && r < 0.2) { add('cave_crystal', x, y); placed.cave_crystal++; }
    else if (placed.ore_rock < 4 && r < 0.24) { add('ore_rock', x, y); placed.ore_rock++; }
    else if (placed.boulder < 4 && r < 0.27) { add('boulder', x, y); placed.boulder++; }
  }
  world.nodes = nodes; world.buckets = nodeBuckets;
  return world;
}

// ---------------------------------------------------------------------------
// Colisiones y navegación
// ---------------------------------------------------------------------------
export function tileAt(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return T.DEEP;
  return world.tiles[ty * world.w + tx];
}
export function isWalkableTile(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h) return false;
  const t = world.tiles[ty * world.w + tx];
  if (!WALKABLE.has(t)) return false;
  const k = key(tx, ty);
  return !world.solids.has(k) && !world.buildingSolids.has(k);
}
export function canStand(world, x, y, radius = 0.28) {
  for (const [ox, oy] of [[-radius, -radius], [radius, -radius], [-radius, radius], [radius, radius], [0, 0]]) {
    if (!isWalkableTile(world, Math.floor(x + ox), Math.floor(y + oy))) return false;
  }
  return true;
}
export function setBuildingSolids(world, buildings) {
  world.buildingSolids = new Set();
  for (const b of buildings) {
    if (b.island !== world.id) continue;
    const def = b.def || null;
    const bw = b.w || (def ? def.size[0] : 1), bh = b.h || (def ? def.size[1] : 1);
    for (let dy = 0; dy < bh; dy++) for (let dx = 0; dx < bw; dx++) world.buildingSolids.add(key(b.x + dx, b.y + dy));
  }
}
export function nearestWalkable(world, tx, ty, maxR = 8, avoid = null) {
  const cx = Math.floor(tx), cy = Math.floor(ty);
  if (isWalkableTile(world, cx, cy) && !(avoid && avoid(cx, cy))) return { x: cx + 0.5, y: cy + 0.5, tx: cx, ty: cy };
  for (let r = 1; r <= maxR; r++) {
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = cx + dx, y = cy + dy;
      if (!isWalkableTile(world, x, y) || (avoid && avoid(x, y))) continue;
      const d = dist(x, y, tx, ty);
      if (d < bd) { bd = d; best = { x: x + 0.5, y: y + 0.5, tx: x, ty: y }; }
    }
    if (best) return best;
  }
  return null;
}
export function lineWalkable(world, x0, y0, x1, y1) {
  const d = dist(x0, y0, x1, y1), steps = Math.max(1, Math.ceil(d / 0.2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!isWalkableTile(world, Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t))) return false;
  }
  return true;
}
export function findPath(world, sx, sy, tx, ty, maxNodes = 5000) {
  const w = world.w, h = world.h;
  const stx = Math.floor(sx), sty = Math.floor(sy);
  let gx = Math.floor(tx), gy = Math.floor(ty);
  if (!isWalkableTile(world, gx, gy)) {
    const nw = nearestWalkable(world, tx, ty, 6);
    if (!nw) return null;
    gx = nw.tx; gy = nw.ty;
  }
  if (stx === gx && sty === gy) return [];
  const parent = new Int32Array(w * h).fill(-1);
  const queue = new Int32Array(maxNodes); let qh = 0, qt = 0;
  const start = sty * w + stx, goal = gy * w + gx;
  queue[qt++] = start; parent[start] = start;
  let found = false, visited = 0;
  while (qh < qt && visited < maxNodes) {
    const cur = queue[qh++]; visited++;
    if (cur === goal) { found = true; break; }
    const cx = cur % w, cy = (cur / w) | 0;
    const tryPush = (nx, ny) => {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
      const ni = ny * w + nx;
      if (parent[ni] !== -1) return;
      if (!isWalkableTile(world, nx, ny)) return;
      parent[ni] = cur; queue[qt++] = ni;
    };
    tryPush(cx + 1, cy); tryPush(cx - 1, cy); tryPush(cx, cy + 1); tryPush(cx, cy - 1);
  }
  if (!found) return null;
  const raw = [];
  let cur = goal, guard = 0;
  while (cur !== start && guard++ < 10000) { raw.push({ x: (cur % w) + 0.5, y: ((cur / w) | 0) + 0.5 }); cur = parent[cur]; }
  raw.reverse();
  // Suavizar con línea de visión
  const out = [];
  let px = sx, py = sy, i = 0;
  while (i < raw.length) {
    let far = i;
    for (let j = raw.length - 1; j > i; j--) {
      if (lineWalkable(world, px, py, raw[j].x, raw[j].y)) { far = j; break; }
    }
    out.push(raw[far]); px = raw[far].x; py = raw[far].y; i = far + 1;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Consulta de recursos cercanos
// ---------------------------------------------------------------------------
export function nodesNear(world, x, y, radiusTiles = 2.5) {
  const out = [];
  const b0x = Math.floor((x - radiusTiles) / 6), b1x = Math.floor((x + radiusTiles) / 6);
  const b0y = Math.floor((y - radiusTiles) / 6), b1y = Math.floor((y + radiusTiles) / 6);
  for (let by = b0y; by <= b1y; by++) for (let bx = b0x; bx <= b1x; bx++) {
    const arr = world.buckets.get(`${bx},${by}`); if (!arr) continue;
    for (const n of arr) if (dist(n.x, n.y, x, y) <= radiusTiles) out.push(n);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Minimapa
// ---------------------------------------------------------------------------
const MINI_COLORS = {
  [T.DEEP]: '#0a314b', [T.WATER]: '#0f4a66', [T.SHALLOW]: '#2a8794', [T.SAND]: '#e2c07c', [T.GRASS]: '#4f9e58',
  [T.JUNGLE]: '#2f7a4a', [T.DRY]: '#b39c5c', [T.HIGHLAND]: '#9a9a7c', [T.ROCK]: '#6f7c82', [T.PATH]: '#c9a56a',
  [T.CAVE_FLOOR]: '#3d4d58', [T.CAVE_WALL]: '#111c28', [T.CAVE_WATER]: '#1f5a78',
};
export function drawMinimap(canvas, world, player, pois, buildings, time = 0) {
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const W = canvas.width, H = canvas.height, px = 4;
  const cols = Math.ceil(W / px), rows = Math.ceil(H / px);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = world.isCave ? '#0a121b' : '#0a314b'; ctx.fillRect(0, 0, W, H);
  const ox = player.x - cols / 2, oy = player.y - rows / 2;
  for (let ry = 0; ry < rows; ry++) for (let rx = 0; rx < cols; rx++) {
    const tx = Math.floor(ox + rx), ty = Math.floor(oy + ry);
    const t = tileAt(world, tx, ty);
    ctx.fillStyle = MINI_COLORS[t] || '#0a314b';
    ctx.fillRect(rx * px, ry * px, px, px);
  }
  const toMini = (wx, wy) => [Math.round((wx - ox) * px), Math.round((wy - oy) * px)];
  if (!world.isCave) {
    for (const b of buildings) {
      if (b.island !== world.id) continue;
      const [mx, my] = toMini(b.x + 0.5, b.y + 0.5);
      ctx.fillStyle = b.type === 'refugio' ? '#ffd166' : '#f4e6c0'; ctx.fillRect(mx - 2, my - 2, 4, 4);
    }
  }
  for (const p of pois) {
    const [mx, my] = toMini(p.x, p.y);
    if (mx < -4 || my < -4 || mx > W + 4 || my > H + 4) continue;
    let col = '#ffd166';
    if (p.type === 'npc') col = '#ff9cc8'; else if (p.type === 'cave') col = '#b59cff'; else if (p.type === 'diary') col = '#f4e6c0';
    else if (p.type === 'station' || p.type === 'tower' || p.type === 'buoy') col = '#57e0d0'; else if (p.type === 'wreck' || p.type === 'tidewreck') col = '#ff9d5c';
    else if (p.type === 'port') col = '#8fd4ff'; else if (p.type === 'chest') col = '#ffd166'; else if (p.type === 'cave_exit') col = '#8fd4ff';
    ctx.fillStyle = '#06131f'; ctx.fillRect(mx - 3, my - 3, 6, 6);
    ctx.fillStyle = col; ctx.fillRect(mx - 2, my - 2, 4, 4);
  }
  const [pxm, pym] = toMini(player.x, player.y);
  const pulse = 3 + Math.round(Math.sin(time * 4) * 1);
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(pxm, pym, pulse + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(pxm - 2, pym - 2, 4, 4);
  ctx.fillStyle = '#ffb84a'; ctx.fillRect(pxm - 1, pym - 1, 2, 2);
  // borde interior
  ctx.strokeStyle = 'rgba(255,225,170,.18)'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, W - 2, H - 2);
}
