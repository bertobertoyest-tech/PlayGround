// Sprites pixel art dibujados por código (sin imágenes externas).
// Todas las coordenadas de mundo están en píxeles lógicos; 1 celda = 32 px.

export function pxEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const rxi = Math.round(rx), ryi = Math.round(ry), cxi = Math.round(cx), cyi = Math.round(cy);
  for (let y = -ryi; y <= ryi; y++) {
    const t = y / (ryi || 1);
    const w = Math.round(rxi * Math.sqrt(Math.max(0, 1 - t * t)));
    if (w > 0) ctx.fillRect(cxi - w, cyi + y, w * 2, 1);
  }
}
export function pxRect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
export function pxLine(ctx, x0, y0, x1, y1, c, thick = 1) {
  ctx.fillStyle = c;
  const dx = x1 - x0, dy = y1 - y0, steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + dx * i / steps), y = Math.round(y0 + dy * i / steps);
    ctx.fillRect(x, y, thick, thick);
  }
}
export function pxPoly(ctx, pts, color) {
  ctx.fillStyle = color; ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y)));
  ctx.closePath(); ctx.fill();
}
export function drawShadow(ctx, x, y, rx = 11, ry = 4, alpha = 0.28) {
  ctx.save(); ctx.globalAlpha = alpha; pxEllipse(ctx, x, y, rx, ry, '#06131f'); ctx.restore();
}

// ---------------------------------------------------------------------------
// VEGETACIÓN Y RECURSOS
// ---------------------------------------------------------------------------
export function drawPalm(ctx, x, y, { sway = 0, depleted = false, scale = 1, seed = 0 } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale, scale);
  drawShadow(ctx, 0, 0, 13, 4.5, 0.26);
  if (depleted) {
    pxRect(ctx, -5, -7, 10, 7, '#6b4426'); pxRect(ctx, -5, -7, 10, 2, '#9a6a3c'); pxRect(ctx, -2, -6, 4, 2, '#c99a5e');
    pxRect(ctx, -8, -2, 4, 2, '#5a3820'); pxRect(ctx, 5, -2, 4, 2, '#5a3820');
    ctx.restore(); return;
  }
  const lean = (seed % 2 ? 1 : -1) * 3;
  // tronco curvo
  for (let i = 0; i < 9; i++) {
    const ty = -i * 4 - 4, tx = Math.round(lean * (i / 8) * (i / 8) * 2.2);
    pxRect(ctx, tx - 3, ty, 6, 4, i % 2 ? '#7a4d2a' : '#8f5c33');
    pxRect(ctx, tx - 3, ty, 2, 4, '#b07a45'); pxRect(ctx, tx + 2, ty, 1, 4, '#5c3a20');
  }
  const cx = Math.round(lean * 2.2), cy = -37;
  const fronds = [-2.95, -2.35, -1.75, -1.15, -0.55, 0.05, 0.65, 1.25, 1.85, 2.45, 2.95];
  for (let fi = 0; fi < fronds.length; fi++) {
    const a = fronds[fi];
    const len = fi % 2 ? 7 : 8;
    for (let s = 1; s <= len; s++) {
      const t = s / len;
      const fx = cx + Math.cos(a) * s * 3.3 + sway * t * 1.6;
      const fy = cy + Math.sin(a) * s * 2.1 + t * t * 9 + (Math.sin(a) < -0.5 ? -2 : 0);
      const col = s < 3 ? '#3f9a55' : (s % 2 ? '#2f8449' : '#3fa35a');
      pxRect(ctx, fx - 2, fy - 1, 4, 3, col);
      if (s > 1 && s < len) {
        pxRect(ctx, fx - 1, fy - 3, 2, 2, '#62c26a');
        pxRect(ctx, fx - 2, fy + 2, 3, 2, '#1f6b3e');
      }
      if (s === len) { pxRect(ctx, fx - 1, fy, 3, 2, '#7bd474'); }
    }
  }
  // cocos
  pxEllipse(ctx, cx - 4, cy + 3, 3, 3, '#5a3a20'); pxEllipse(ctx, cx + 3, cy + 4, 3, 3, '#6b4526');
  pxRect(ctx, cx - 5, cy + 1, 2, 2, '#9a6a3c'); pxRect(ctx, cx + 2, cy + 2, 2, 2, '#9a6a3c');
  ctx.restore();
}

export function drawTree(ctx, x, y, { variant = 'jungle', sway = 0, depleted = false, scale = 1, seed = 0 } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale, scale);
  drawShadow(ctx, 0, 0, 18, 5.5, 0.28);
  if (depleted) {
    pxRect(ctx, -6, -8, 12, 8, '#5c3d24'); pxRect(ctx, -6, -8, 12, 2, '#8a6038'); pxRect(ctx, -3, -7, 6, 2, '#c49a62');
    pxRect(ctx, -10, -2, 5, 2, '#4a301c'); pxRect(ctx, 6, -2, 5, 2, '#4a301c');
    ctx.restore(); return;
  }
  const dry = variant === 'dry';
  const trunk = dry ? '#6f5236' : '#5e3f27', trunkHi = dry ? '#9a7650' : '#8a6038', trunkDk = dry ? '#4a3522' : '#3f2a1a';
  pxRect(ctx, -4, -24, 8, 24, trunk); pxRect(ctx, -4, -24, 2, 24, trunkHi); pxRect(ctx, 2, -24, 2, 24, trunkDk);
  pxRect(ctx, -7, -3, 4, 3, trunk); pxRect(ctx, 4, -3, 4, 3, trunk);
  if (dry) {
    pxLine(ctx, 0, -20, -11, -31, trunk, 3); pxLine(ctx, 0, -22, 11, -33, trunk, 3);
    pxLine(ctx, -11, -31, -16, -36, trunkHi, 2); pxLine(ctx, 11, -33, 17, -37, trunkHi, 2);
    const cols = ['#4d6b3c', '#6b8a45', '#8aa653', '#a9bd63'];
    pxEllipse(ctx, -8 + sway, -37, 15, 7, cols[0]); pxEllipse(ctx, 9 + sway, -39, 16, 7, cols[0]);
    pxEllipse(ctx, 0 + sway, -42, 19, 8, cols[1]); pxEllipse(ctx, -6 + sway, -44, 12, 5, cols[2]);
    pxEllipse(ctx, 8 + sway, -44, 9, 4, cols[2]); pxRect(ctx, -10 + sway, -47, 8, 2, cols[3]); pxRect(ctx, 4 + sway, -46, 7, 2, cols[3]);
  } else {
    const cols = variant === 'lush' ? ['#174c36', '#1f6b42', '#2f8a4f', '#4fb05f', '#7ed474'] : ['#1b5238', '#236b43', '#2f8750', '#49a85e', '#72cc70'];
    pxEllipse(ctx, -11 + sway, -30, 14, 12, cols[0]); pxEllipse(ctx, 11 + sway, -31, 14, 12, cols[0]);
    pxEllipse(ctx, 0 + sway, -38, 20, 15, cols[1]);
    pxEllipse(ctx, -8 + sway, -41, 13, 10, cols[2]); pxEllipse(ctx, 9 + sway, -39, 11, 9, cols[2]);
    pxEllipse(ctx, -3 + sway, -45, 11, 7, cols[3]); pxEllipse(ctx, 8 + sway, -44, 7, 5, cols[3]);
    pxRect(ctx, -8 + sway, -49, 9, 2, cols[4]); pxRect(ctx, 5 + sway, -47, 6, 2, cols[4]); pxRect(ctx, -15 + sway, -42, 5, 2, cols[4]);
    // textura de hojas
    for (let i = 0; i < 12; i++) {
      const hx = ((seed * 37 + i * 53) % 34) - 17, hy = ((seed * 19 + i * 29) % 22) - 48;
      pxRect(ctx, hx + sway, hy, 3, 2, i % 3 === 0 ? cols[4] : cols[0]);
    }
    if (variant === 'lush') {
      pxLine(ctx, -14, -30, -17, -19, '#3f7a45', 2); pxLine(ctx, 15, -28, 18, -16, '#3f7a45', 2);
      pxRect(ctx, -18, -20, 3, 3, '#7ed474'); pxRect(ctx, 17, -17, 3, 3, '#7ed474');
    }
  }
  ctx.restore();
}

export function drawBush(ctx, x, y, kind = 'fiber', { depleted = false, sway = 0, seed = 0 } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  drawShadow(ctx, 0, 0, 11, 3.5, 0.24);
  if (depleted) {
    pxRect(ctx, -5, -3, 10, 3, '#3c5a34'); pxRect(ctx, -3, -5, 3, 3, '#4f7440'); pxRect(ctx, 2, -4, 3, 2, '#4f7440');
    ctx.restore(); return;
  }
  if (kind === 'fiber') {
    for (let i = 0; i < 9; i++) {
      const a = -2.7 + i * 0.34, len = 9 + ((seed + i * 7) % 5);
      pxLine(ctx, 0, -2, Math.cos(a) * len + sway, -2 + Math.sin(a) * len * 0.9, i % 2 ? '#3f9a55' : '#57b85e', 2);
      pxRect(ctx, Math.cos(a) * len + sway - 1, -2 + Math.sin(a) * len * 0.9 - 2, 2, 3, i % 3 ? '#8edb7a' : '#d9e88a');
    }
    pxEllipse(ctx, 0, -4, 8, 4, '#2f7d49');
  } else if (kind === 'fruit') {
    pxEllipse(ctx, 0, -8, 12, 9, '#1f6b42'); pxEllipse(ctx, -5, -11, 8, 6, '#2f8a4f'); pxEllipse(ctx, 5, -9, 7, 6, '#3a9a58');
    pxRect(ctx, -8, -14, 6, 2, '#6fc86e');
    const spots = [[-6, -8], [4, -11], [7, -5], [-1, -5], [-8, -3], [2, -2]];
    for (const [sx, sy] of spots) { pxEllipse(ctx, sx, sy, 2.2, 2.2, '#ff7a4d'); pxRect(ctx, sx - 1, sy - 2, 2, 1, '#ffd08a'); }
  } else if (kind === 'herb') {
    for (let i = 0; i < 7; i++) {
      const a = -2.6 + i * 0.42, len = 8 + (i % 3) * 2;
      pxLine(ctx, 0, -2, Math.cos(a) * len + sway, -2 + Math.sin(a) * len * 0.85, i % 2 ? '#4aa85a' : '#6cc46a', 2);
      pxEllipse(ctx, Math.cos(a) * len + sway, -2 + Math.sin(a) * len * 0.85, 2.5, 2, i % 2 ? '#8edb7a' : '#b6e88a');
    }
    pxRect(ctx, -1, -16, 2, 6, '#3f8a4c'); pxEllipse(ctx, 0, -17, 3, 2.5, '#ffe08a'); pxRect(ctx, -1, -18, 2, 2, '#fff4d6');
  } else if (kind === 'mushroom') {
    pxEllipse(ctx, 0, -2, 9, 3, '#1d4a5a');
    for (const [mx, my, r] of [[-5, -7, 5], [4, -9, 6], [0, -3, 4]]) {
      pxRect(ctx, mx - 1, my, 2, 5, '#bfe9ef'); pxEllipse(ctx, mx, my, r, r * 0.7, '#4fd2e8'); pxEllipse(ctx, mx - 1, my - 1, r * 0.55, r * 0.35, '#b8f6ff');
    }
  } else if (kind === 'crystal') {
    pxPoly(ctx, [[-8, 0], [-5, -14], [-1, -6], [2, -20], [6, -8], [9, 0]], '#3a6f9a');
    pxPoly(ctx, [[-4, 0], [-2, -11], [1, -4], [3, -15], [5, -5], [6, 0]], '#6fd6ef');
    pxLine(ctx, 2, -18, 2, -7, '#d6fbff', 1); pxLine(ctx, -4, -11, -3, -3, '#b5f0ff', 1);
  } else if (kind === 'wild_yuca') {
    for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.6; pxLine(ctx, 0, -2, Math.cos(a) * 10 + sway, -4 + Math.sin(a) * 8, '#3f9a55', 2); pxEllipse(ctx, Math.cos(a) * 10 + sway, -4 + Math.sin(a) * 8, 3, 2, '#6fc86e'); }
    pxEllipse(ctx, 0, -2, 6, 3, '#b98a52'); pxRect(ctx, -5, -1, 3, 3, '#e0bd7a'); pxRect(ctx, 2, -1, 3, 3, '#e0bd7a');
  } else if (kind === 'wild_corn') {
    for (const sx of [-6, 0, 6]) { pxLine(ctx, sx, 0, sx + sway, -16, '#4f9a4a', 2); pxLine(ctx, sx, -8, sx - 5, -13, '#6cc46a', 2); pxLine(ctx, sx, -10, sx + 5, -15, '#6cc46a', 2); pxRect(ctx, sx - 2, -18, 4, 8, '#ffd24a'); pxRect(ctx, sx - 1, -17, 1, 6, '#fff09a'); pxRect(ctx, sx + 1, -16, 1, 5, '#e0a52e'); }
  } else if (kind === 'wild_pumpkin') {
    for (let i = 0; i < 4; i++) { const a = -2.5 + i * 0.7; pxLine(ctx, 0, -4, Math.cos(a) * 11 + sway, -6 + Math.sin(a) * 7, '#3f9a55', 2); pxEllipse(ctx, Math.cos(a) * 11 + sway, -6 + Math.sin(a) * 7, 3.5, 2.5, '#57b85e'); }
    pxEllipse(ctx, 0, -6, 9, 7, '#e07a2a'); pxEllipse(ctx, -3, -7, 5, 5, '#ff9d3c'); pxRect(ctx, -1, -14, 3, 4, '#4f8a3a'); pxLine(ctx, 2, -13, 6, -15, '#6cc46a', 2);
  }
  ctx.restore();
}

export function drawRock(ctx, x, y, kind = 'boulder', { depleted = false, seed = 0 } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  drawShadow(ctx, 0, 0, 13, 4, 0.26);
  if (depleted) {
    pxEllipse(ctx, -5, -1, 4, 2, '#6f7c82'); pxEllipse(ctx, 4, -1, 3, 2, '#8a979b'); pxRect(ctx, -1, -2, 3, 2, '#a8b3b5');
    ctx.restore(); return;
  }
  if (kind === 'clay') {
    pxEllipse(ctx, 0, -4, 14, 7, '#9a5a3a'); pxEllipse(ctx, -2, -6, 10, 5, '#b96b45'); pxEllipse(ctx, 2, -4, 6, 3, '#d98a5c');
    pxRect(ctx, -7, -8, 5, 2, '#e0a070'); pxRect(ctx, 5, -3, 4, 2, '#7a432b');
    pxEllipse(ctx, 0, -1, 13, 3, '#6f3d28');
  } else {
    const ore = kind === 'ore';
    const base = ore ? '#6b6f78' : '#7d8a8e', mid = ore ? '#8a8f98' : '#9aa6a8', hi = ore ? '#b3b8be' : '#c4cdcb', dk = ore ? '#4a4e57' : '#5c696e';
    pxEllipse(ctx, 0, -6, 14, 9, dk); pxEllipse(ctx, -2, -8, 12, 8, base); pxEllipse(ctx, -4, -10, 8, 5, mid); pxEllipse(ctx, -5, -11, 4, 2.5, hi);
    pxRect(ctx, 7, -8, 5, 6, dk); pxRect(ctx, 9, -9, 3, 3, base);
    if (ore) {
      const flecks = [[-6, -9], [2, -11], [5, -5], [-2, -4], [8, -2], [-9, -4]];
      for (const [fx, fy] of flecks) { pxRect(ctx, fx, fy, 3, 2, '#e08a3c'); pxRect(ctx, fx, fy, 1, 1, '#ffd08a'); }
    } else {
      pxLine(ctx, -7, -8, -2, -5, dk, 1); pxLine(ctx, 3, -10, 6, -6, dk, 1);
      if (seed % 3 === 0) { pxRect(ctx, -8, -11, 4, 2, '#6fae5e'); pxRect(ctx, -5, -12, 3, 2, '#8fd47a'); }
    }
  }
  ctx.restore();
}

export function drawDriftwood(ctx, x, y, { depleted = false } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  drawShadow(ctx, 0, 0, 12, 3.5, 0.22);
  if (depleted) { pxRect(ctx, -4, -2, 8, 2, '#8a6a48'); ctx.restore(); return; }
  pxLine(ctx, -11, -3, 10, -8, '#8a6a48', 4); pxLine(ctx, -11, -4, 10, -9, '#b08a5c', 1);
  pxLine(ctx, -6, -6, 6, -2, '#75573a', 3); pxLine(ctx, 2, -8, 11, -12, '#9a7850', 2);
  pxRect(ctx, -9, -5, 2, 2, '#d6b27c'); pxRect(ctx, 5, -9, 2, 2, '#d6b27c');
  ctx.restore();
}

export function drawNode(ctx, node, px, py, time = 0) {
  const sway = Math.sin(time * 1.4 + (node.seed || 0)) * 0.9;
  const opts = { depleted: node.depleted, sway, seed: node.seed || 0 };
  switch (node.kind) {
    case 'palm': drawPalm(ctx, px, py, opts); break;
    case 'tree': drawTree(ctx, px, py, { ...opts, variant: node.variant || 'jungle' }); break;
    case 'dry_tree': drawTree(ctx, px, py, { ...opts, variant: 'dry' }); break;
    case 'fiber_bush': drawBush(ctx, px, py, 'fiber', opts); break;
    case 'fruit_bush': drawBush(ctx, px, py, 'fruit', opts); break;
    case 'herb_patch': drawBush(ctx, px, py, 'herb', opts); break;
    case 'wild_yuca': drawBush(ctx, px, py, 'wild_yuca', opts); break;
    case 'wild_corn': drawBush(ctx, px, py, 'wild_corn', opts); break;
    case 'wild_pumpkin': drawBush(ctx, px, py, 'wild_pumpkin', opts); break;
    case 'driftwood': drawDriftwood(ctx, px, py, opts); break;
    case 'boulder': drawRock(ctx, px, py, 'boulder', opts); break;
    case 'ore_rock': drawRock(ctx, px, py, 'ore', opts); break;
    case 'clay_pit': drawRock(ctx, px, py, 'clay', opts); break;
    case 'cave_mushroom': drawBush(ctx, px, py, 'mushroom', opts); break;
    case 'cave_crystal': drawBush(ctx, px, py, 'crystal', opts); break;
    default: drawBush(ctx, px, py, 'fiber', opts);
  }
}

// ---------------------------------------------------------------------------
// LLAMA / FUEGO
// ---------------------------------------------------------------------------
export function drawFlame(ctx, x, y, time = 0, scale = 1) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale, scale);
  const f = Math.sin(time * 9) * 0.5 + Math.sin(time * 14.3) * 0.3;
  pxEllipse(ctx, 0, -2, 9, 4, 'rgba(255,120,40,.25)');
  pxPoly(ctx, [[-6, 0], [-7 + f, -8], [-3, -13 - f], [-1, -8], [1 + f, -19], [4, -11], [7, -14 - f * 0.5], [7, -5], [4, 0]], '#ff7a2e');
  pxPoly(ctx, [[-4, 0], [-4 + f * 0.6, -6], [-1, -10], [1, -6], [2 + f * 0.5, -14], [4, -8], [5, -4], [3, 0]], '#ffc24a');
  pxPoly(ctx, [[-2, 0], [-1 + f * 0.3, -4], [1, -8 + f * 0.4], [2, -4], [2, 0]], '#fff2b0');
  // chispas
  for (let i = 0; i < 3; i++) {
    const t = (time * (0.7 + i * 0.17) + i * 0.37) % 1;
    pxRect(ctx, Math.sin(time * 3 + i * 2) * 5, -14 - t * 20, 2, 2, `rgba(255,200,90,${1 - t})`);
  }
  ctx.restore();
}

function drawCrop(ctx, crop, stage, mature, time = 0) {
  // stage: 0 brote, 1 crecimiento, 2 maduro (según días)
  const sway = Math.sin(time * 1.8 + crop.length) * 0.6;
  if (crop === 'yuca') {
    if (stage === 0) { pxLine(ctx, 0, 0, -3, -5, '#6cc46a', 2); pxLine(ctx, 0, 0, 3, -5, '#8edb7a', 2); }
    else {
      for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.6; pxLine(ctx, 0, 0, Math.cos(a) * (mature ? 8 : 5) + sway, -3 + Math.sin(a) * (mature ? 7 : 4), i % 2 ? '#3f9a55' : '#57b85e', 2); }
      if (mature) { pxEllipse(ctx, 0, -1, 5, 2.5, '#c99a5e'); pxRect(ctx, -4, 0, 3, 3, '#e8c98a'); pxRect(ctx, 2, 0, 3, 3, '#e8c98a'); }
    }
  } else if (crop === 'maiz') {
    const h = stage === 0 ? 6 : mature ? 17 : 11;
    for (const sx of [-5, 0, 5]) {
      pxLine(ctx, sx, 0, sx + sway, -h, '#4f9a4a', 2);
      pxLine(ctx, sx, -h * 0.45, sx - 4, -h * 0.75, '#6cc46a', 2); pxLine(ctx, sx, -h * 0.55, sx + 4, -h * 0.85, '#6cc46a', 2);
      if (mature) { pxRect(ctx, sx - 2, -h - 3, 4, 8, '#ffd24a'); pxRect(ctx, sx - 1, -h - 2, 1, 6, '#fff09a'); pxRect(ctx, sx + 1, -h - 1, 1, 5, '#e0a52e'); }
    }
  } else if (crop === 'calabaza') {
    for (let i = 0; i < 4; i++) { const a = -2.5 + i * 0.7; pxLine(ctx, 0, -2, Math.cos(a) * (mature ? 10 : 6) + sway, -4 + Math.sin(a) * 5, '#3f9a55', 2); pxEllipse(ctx, Math.cos(a) * (mature ? 10 : 6) + sway, -4 + Math.sin(a) * 5, 3, 2, '#57b85e'); }
    if (mature) { pxEllipse(ctx, 0, -5, 8, 6, '#e07a2a'); pxEllipse(ctx, -3, -6, 4, 4, '#ff9d3c'); pxRect(ctx, -1, -12, 3, 4, '#4f8a3a'); }
    else if (stage === 1) { pxEllipse(ctx, 0, -3, 4, 3, '#7fbf4a'); }
  } else if (crop === 'hierba') {
    for (let i = 0; i < 6; i++) { const a = -2.5 + i * 0.45; pxLine(ctx, 0, 0, Math.cos(a) * (mature ? 8 : 5) + sway, -2 + Math.sin(a) * (mature ? 7 : 4), i % 2 ? '#4aa85a' : '#6cc46a', 2); pxEllipse(ctx, Math.cos(a) * (mature ? 8 : 5) + sway, -2 + Math.sin(a) * (mature ? 7 : 4), 2.2, 1.8, mature ? '#b6e88a' : '#8edb7a'); }
    if (mature) { pxRect(ctx, -1, -13, 2, 5, '#3f8a4c'); pxEllipse(ctx, 0, -14, 3, 2.5, '#ffe08a'); }
  }
}

export function drawBuilding(ctx, type, px, py, opts = {}) {
  const time = opts.time || 0;
  ctx.save(); ctx.translate(Math.round(px), Math.round(py));
  const shadowW = type === 'refugio' || type === 'horno' || type === 'muelle' || type === 'banco_trabajo' ? 30 : 14;
  drawShadow(ctx, 0, 0, shadowW, type === 'muelle' ? 8 : 6, 0.3);
  switch (type) {
    case 'refugio': {
      // base de madera
      pxRect(ctx, -28, -8, 56, 8, '#5a3b22'); pxRect(ctx, -28, -8, 56, 2, '#8a6038');
      // pared
      pxRect(ctx, -24, -30, 48, 23, '#8a5a34'); pxRect(ctx, -24, -30, 48, 3, '#b07a45');
      for (let i = 0; i < 5; i++) pxRect(ctx, -22 + i * 10, -27, 2, 19, '#6b4426');
      // puerta
      pxRect(ctx, -8, -24, 16, 17, '#2a1a10'); pxRect(ctx, -6, -22, 12, 15, '#3a2414'); pxRect(ctx, -6, -22, 12, 2, '#5a3a20');
      pxRect(ctx, -1, -22, 2, 15, '#24150c'); pxRect(ctx, 3, -15, 2, 2, '#ffd27a');
      // luz interior
      pxRect(ctx, -4, -18, 8, 5, 'rgba(255,190,90,.22)');
      // techo de paja
      pxPoly(ctx, [[-32, -28], [-22, -44], [-8, -55], [0, -58], [8, -55], [22, -44], [32, -28], [24, -26], [-24, -26]], '#c99a4e');
      pxPoly(ctx, [[-32, -28], [-22, -44], [-8, -55], [0, -58], [2, -54], [-8, -46], [-18, -34], [-24, -26]], '#e0b565');
      pxPoly(ctx, [[8, -55], [22, -44], [32, -28], [24, -26], [16, -38], [4, -52]], '#a87a3a');
      for (let i = 0; i < 7; i++) { const yy = -31 - i * 3.6; const half = 25 - i * 2.8; pxLine(ctx, -half, yy, half, yy, i % 2 ? '#8f652e' : '#f0cc7a', 1); }
      pxRect(ctx, -3, -60, 6, 5, '#8a6038'); pxRect(ctx, -3, -60, 6, 2, '#b98a52');
      // postes y detalles
      pxRect(ctx, -27, -30, 4, 24, '#6b4426'); pxRect(ctx, 23, -30, 4, 24, '#6b4426');
      pxRect(ctx, -31, -10, 7, 6, '#7a4d2a'); pxRect(ctx, 24, -10, 7, 6, '#7a4d2a');
      pxRect(ctx, 16, -8, 8, 8, '#9a6a3c'); pxRect(ctx, 16, -8, 8, 2, '#c99a5e'); pxRect(ctx, 18, -13, 4, 5, '#3f9a55'); pxRect(ctx, 20, -15, 3, 3, '#6cc46a');
      break;
    }
    case 'fogata': {
      pxEllipse(ctx, 0, -3, 14, 7, '#6f7c82'); pxEllipse(ctx, 0, -4, 12, 6, '#8a979b');
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pxEllipse(ctx, Math.cos(a) * 11, -4 + Math.sin(a) * 5, 3, 2.5, i % 2 ? '#a8b3b5' : '#6f7c82'); }
      pxEllipse(ctx, 0, -4, 8, 4, '#3a2414');
      pxLine(ctx, -8, -4, 8, -7, '#6b4426', 3); pxLine(ctx, -8, -7, 8, -4, '#8a5a34', 3);
      drawFlame(ctx, 0, -5, time, 1.15);
      break;
    }
    case 'banco_trabajo': {
      pxRect(ctx, -28, -14, 56, 8, '#a06a3c'); pxRect(ctx, -28, -14, 56, 2, '#d09a5e'); pxRect(ctx, -28, -6, 56, 3, '#6b4426');
      pxRect(ctx, -24, -4, 5, 8, '#6b4426'); pxRect(ctx, 19, -4, 5, 8, '#6b4426'); pxRect(ctx, -20, -4, 2, 8, '#8a6038'); pxRect(ctx, 23, -4, 2, 8, '#8a6038');
      // sierra y herramientas
      pxRect(ctx, -20, -20, 12, 5, '#c4cdcb'); pxRect(ctx, -20, -20, 12, 2, '#eef3f0'); pxRect(ctx, -9, -21, 5, 7, '#7a4d2a');
      pxRect(ctx, 4, -24, 4, 10, '#8a6038'); pxRect(ctx, 1, -26, 10, 5, '#9aa6a8'); pxRect(ctx, 2, -25, 8, 2, '#d6dedd');
      pxRect(ctx, 14, -19, 10, 4, '#c99a4e'); pxRect(ctx, 14, -19, 10, 1, '#f0cc7a');
      pxRect(ctx, -12, -10, 24, 2, '#5a3b22');
      break;
    }
    case 'colector': {
      pxRect(ctx, -9, -22, 18, 22, '#7a4d2a'); pxRect(ctx, -9, -22, 4, 22, '#a06a3c'); pxRect(ctx, 5, -22, 4, 22, '#5a3b22');
      pxRect(ctx, -10, -18, 20, 2, '#c4cdcb'); pxRect(ctx, -10, -8, 20, 2, '#c4cdcb');
      pxEllipse(ctx, 0, -22, 9, 4, '#3a2414'); pxEllipse(ctx, 0, -22, 7, 3, '#3aa7d6'); pxEllipse(ctx, -2, -23, 4, 1.5, '#8fe0f5');
      pxLine(ctx, 8, -26, 14, -30, '#c99a4e', 2); pxLine(ctx, 14, -30, 14, -20, '#c99a4e', 2); pxRect(ctx, 13, -20, 3, 4, '#57c9f2');
      pxRect(ctx, -3, -30, 2, 3, '#8fe0f5'); pxRect(ctx, 2, -32, 2, 2, '#8fe0f5');
      break;
    }
    case 'deposito_agua': {
      pxRect(ctx, -13, -28, 26, 28, '#6b4a32'); pxRect(ctx, -13, -28, 6, 28, '#9a6a45'); pxRect(ctx, 8, -28, 5, 28, '#4f3524');
      pxRect(ctx, -14, -24, 28, 3, '#c4cdcb'); pxRect(ctx, -14, -12, 28, 3, '#c4cdcb'); pxRect(ctx, -14, -4, 28, 3, '#8a979b');
      pxEllipse(ctx, 0, -28, 13, 5, '#4f3524'); pxEllipse(ctx, 0, -28, 11, 4, '#2f8fc0'); pxEllipse(ctx, -3, -29, 6, 2, '#7fd6f2');
      pxRect(ctx, 12, -16, 6, 3, '#c99a4e'); pxRect(ctx, 16, -14, 3, 6, '#57c9f2');
      break;
    }
    case 'parcela': {
      pxRect(ctx, -15, -13, 30, 14, '#5a3a22'); pxRect(ctx, -15, -13, 30, 2, '#7a5232'); pxRect(ctx, -15, -1, 30, 2, '#3f2817');
      for (let i = 0; i < 3; i++) pxRect(ctx, -13, -10 + i * 4, 26, 1, '#3f2817');
      const ci = opts.cropInfo;
      if (ci && ci.crop) {
        const positions = [[-8, -8], [0, -8], [8, -8], [-8, -2], [0, -2], [8, -2]];
        for (const [cx, cy] of positions) { ctx.save(); ctx.translate(cx, cy + 2); drawCrop(ctx, ci.crop, ci.stage, ci.mature, time); ctx.restore(); }
        if (ci.watered) { pxRect(ctx, -12, -12, 3, 2, '#57c9f2'); pxRect(ctx, 9, -12, 3, 2, '#57c9f2'); }
      }
      break;
    }
    case 'baul': {
      pxRect(ctx, -12, -12, 24, 12, '#8a5a34'); pxRect(ctx, -12, -12, 24, 3, '#b07a45');
      pxRect(ctx, -13, -18, 26, 7, '#a06a3c'); pxRect(ctx, -13, -18, 26, 2, '#d09a5e'); pxRect(ctx, -13, -12, 26, 2, '#5a3b22');
      pxRect(ctx, -2, -15, 4, 6, '#ffd166'); pxRect(ctx, -1, -13, 2, 2, '#5a3b22');
      pxRect(ctx, -10, -17, 2, 11, '#c4cdcb'); pxRect(ctx, 8, -17, 2, 11, '#c4cdcb');
      break;
    }
    case 'muelle': {
      // embarcadero de madera de 2x2
      pxRect(ctx, -30, -20, 60, 20, '#8a5a34'); pxRect(ctx, -30, -20, 60, 3, '#b07a45');
      for (let i = 0; i < 6; i++) pxRect(ctx, -28 + i * 10, -17, 2, 15, '#5a3b22');
      for (let i = 0; i < 3; i++) pxRect(ctx, -30, -14 + i * 5, 60, 1, '#6b4426');
      pxRect(ctx, -32, -24, 6, 28, '#6b4426'); pxRect(ctx, 26, -24, 6, 28, '#6b4426'); pxRect(ctx, -32, -24, 6, 3, '#a06a3c'); pxRect(ctx, 26, -24, 6, 3, '#a06a3c');
      pxRect(ctx, -18, -28, 5, 12, '#6b4426'); pxRect(ctx, 13, -28, 5, 12, '#6b4426');
      pxLine(ctx, -16, -26, 16, -26, '#d9c08a', 2); pxLine(ctx, -16, -22, 16, -22, '#d9c08a', 2);
      pxRect(ctx, 20, -8, 8, 8, '#9a6a3c'); pxRect(ctx, 20, -8, 8, 2, '#c99a5e');
      break;
    }
    case 'telar': {
      pxRect(ctx, -12, -26, 4, 26, '#7a4d2a'); pxRect(ctx, 8, -26, 4, 26, '#7a4d2a'); pxRect(ctx, -14, -28, 28, 4, '#a06a3c');
      pxRect(ctx, -9, -24, 18, 16, '#e8d8b0'); pxRect(ctx, -9, -24, 18, 2, '#c9b88a');
      for (let i = 0; i < 5; i++) pxRect(ctx, -7 + i * 4, -22, 1, 14, i % 2 ? '#b8a070' : '#f4e8c8');
      pxRect(ctx, -9, -12, 18, 3, '#c96a4a'); pxRect(ctx, -9, -8, 18, 2, '#e8d8b0');
      pxRect(ctx, -14, -4, 28, 4, '#6b4426'); pxRect(ctx, -10, -2, 4, 3, '#8a6038'); pxRect(ctx, 6, -2, 4, 3, '#8a6038');
      break;
    }
    case 'horno': {
      pxRect(ctx, -26, -10, 52, 10, '#6f7c82'); pxRect(ctx, -26, -10, 52, 2, '#9aa6a8');
      pxEllipse(ctx, 0, -24, 24, 22, '#8a5a45'); pxEllipse(ctx, -3, -27, 20, 18, '#a86a50'); pxEllipse(ctx, -7, -32, 11, 8, '#c98a68');
      for (let i = 0; i < 4; i++) { pxRect(ctx, -22 + i * 12, -30 + (i % 2) * 6, 10, 2, '#6b4434'); pxRect(ctx, -18 + i * 12, -22 + (i % 2) * 5, 9, 2, '#6b4434'); }
      pxRect(ctx, -9, -18, 18, 14, '#2a1a12'); pxRect(ctx, -7, -16, 14, 12, '#3a2216');
      pxEllipse(ctx, 0, -8, 6, 4, '#ff8a2e'); pxEllipse(ctx, 0, -7, 3, 2.5, '#ffe08a');
      pxRect(ctx, 8, -46, 10, 18, '#7a4d3a'); pxRect(ctx, 8, -46, 10, 3, '#a86a50'); pxRect(ctx, 10, -50, 6, 4, '#6b4434');
      pxRect(ctx, -20, -8, 8, 6, '#5a3a2a'); pxRect(ctx, 12, -8, 8, 6, '#5a3a2a');
      break;
    }
    case 'panel_solar': {
      pxRect(ctx, -2, -16, 4, 16, '#6f7c82'); pxRect(ctx, -8, -2, 16, 3, '#4f5a60');
      pxPoly(ctx, [[-15, -14], [13, -24], [17, -10], [-11, 0]], '#1f4f7a');
      pxPoly(ctx, [[-13, -14], [12, -22], [15, -11], [-10, -2]], '#2f7fc0');
      for (let i = 0; i < 3; i++) pxLine(ctx, -10 + i * 7, -14 - i * 2, -6 + i * 7, -2 - i * 1, '#8fd4ff', 1);
      pxLine(ctx, -12, -9, 14, -17, '#8fd4ff', 1);
      pxRect(ctx, -12, -14, 5, 2, '#d6f4ff');
      break;
    }
    case 'bateria': {
      pxRect(ctx, -11, -22, 22, 22, '#3f4a55'); pxRect(ctx, -11, -22, 22, 3, '#6f7c82'); pxRect(ctx, -11, -22, 4, 22, '#5a6772');
      pxRect(ctx, -6, -26, 4, 4, '#c4cdcb'); pxRect(ctx, 2, -26, 4, 4, '#c4cdcb');
      pxRect(ctx, -8, -17, 16, 10, '#162a38');
      pxPoly(ctx, [[1, -18], [-4, -11], [0, -11], [-2, -6], [5, -13], [1, -13]], '#ffe26e');
      pxRect(ctx, -8, -4, 16, 2, '#74d68a'); pxRect(ctx, -8, -4, 10, 2, '#a9efba');
      break;
    }
    case 'lampara': {
      pxRect(ctx, -2, -30, 4, 30, '#6b4426'); pxRect(ctx, -2, -30, 1, 30, '#9a6a3c'); pxRect(ctx, -6, -2, 12, 3, '#4f3524');
      pxRect(ctx, 2, -30, 10, 3, '#6b4426'); pxRect(ctx, 9, -28, 2, 5, '#4f3524');
      pxRect(ctx, 6, -24, 10, 12, '#3a2a1c'); pxRect(ctx, 8, -22, 6, 8, opts.powered === false ? '#5a6a70' : '#ffe08a');
      if (opts.powered !== false) { pxRect(ctx, 10, -20, 2, 4, '#fff8d6'); pxEllipse(ctx, 11, -18, 12, 12, 'rgba(255,205,110,.14)'); }
      pxRect(ctx, 5, -26, 12, 2, '#8a6038'); pxRect(ctx, 5, -13, 12, 2, '#8a6038');
      break;
    }
    default: pxRect(ctx, -12, -12, 24, 12, '#8a5a34');
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// PUNTOS DE INTERÉS
// ---------------------------------------------------------------------------
export function drawPOI(ctx, poi, px, py, opts = {}) {
  const time = opts.time || 0;
  ctx.save(); ctx.translate(Math.round(px), Math.round(py));
  switch (poi.type) {
    case 'diary': {
      drawShadow(ctx, 0, 0, 9, 3, 0.25);
      pxEllipse(ctx, 0, -3, 8, 4, '#8a979b'); pxEllipse(ctx, -1, -4, 6, 3, '#b3b8be');
      pxRect(ctx, -6, -9, 12, 7, '#7a3f2a'); pxRect(ctx, -5, -9, 10, 6, '#f0e2c0'); pxRect(ctx, -5, -9, 2, 6, '#c9a66b');
      pxRect(ctx, -2, -7, 5, 1, '#8a6a48'); pxRect(ctx, -2, -5, 4, 1, '#8a6a48');
      if (!opts.opened) { const b = Math.sin(time * 3) * 1.5; pxRect(ctx, 5, -17 + b, 2, 2, '#fff2b0'); pxRect(ctx, 8, -13 - b, 2, 2, '#ffe08a'); }
      break;
    }
    case 'wreck': {
      drawShadow(ctx, 0, 0, 34, 8, 0.32);
      // casco inclinado
      pxPoly(ctx, [[-32, -4], [-28, -22], [-10, -28], [12, -26], [28, -14], [34, -2], [20, 4], [-18, 4]], '#5a3b22');
      pxPoly(ctx, [[-28, -6], [-24, -20], [-9, -25], [10, -23], [24, -13], [28, -4], [16, 0], [-16, 0]], '#7a4d2a');
      for (let i = 0; i < 4; i++) { pxLine(ctx, -24 + i * 3, -8 - i * 4, 22 - i * 2, -4 - i * 3, '#4a2f1a', 2); }
      pxLine(ctx, -26, -18, -22, -2, '#9a6a3c', 2); pxLine(ctx, -12, -24, -8, 0, '#9a6a3c', 2); pxLine(ctx, 4, -24, 8, 0, '#9a6a3c', 2); pxLine(ctx, 18, -18, 22, -2, '#9a6a3c', 2);
      // mástil roto y vela rasgada
      pxLine(ctx, -4, -24, -10, -58, '#6b4426', 4); pxLine(ctx, -5, -24, -11, -58, '#9a6a3c', 1);
      pxLine(ctx, -10, -54, 20, -44, '#8a6038', 3);
      pxPoly(ctx, [[-8, -52], [18, -44], [14, -34], [8, -38], [4, -30], [-2, -36], [-6, -30]], '#e8d8b0');
      pxPoly(ctx, [[-8, -52], [4, -48], [0, -40], [-6, -30]], '#c9b88a');
      pxRect(ctx, 6, -44, 3, 3, '#a89060'); pxRect(ctx, 11, -40, 3, 3, '#a89060');
      // algas y tablones
      pxRect(ctx, -36, -2, 14, 4, '#8a5a34'); pxRect(ctx, -34, -4, 10, 2, '#b07a45');
      pxRect(ctx, 22, 2, 16, 4, '#6b4426'); pxRect(ctx, 26, 0, 9, 2, '#9a6a3c');
      pxRect(ctx, -22, -10, 5, 3, '#3f8a55'); pxRect(ctx, 14, -8, 6, 3, '#3f8a55');
      break;
    }
    case 'ruin': {
      drawShadow(ctx, 0, 0, 26, 7, 0.28);
      pxRect(ctx, -26, -6, 52, 6, '#6f7c82'); pxRect(ctx, -26, -6, 52, 2, '#9aa6a8');
      // pilares
      for (const sx of [-20, 16]) {
        pxRect(ctx, sx, -34, 9, 28, '#8a979b'); pxRect(ctx, sx, -34, 3, 28, '#b8c2c2'); pxRect(ctx, sx + 6, -34, 3, 28, '#5c696e');
        pxRect(ctx, sx - 3, -38, 15, 5, '#9aa6a8'); pxRect(ctx, sx - 3, -38, 15, 2, '#c4cdcb'); pxRect(ctx, sx - 2, -8, 13, 4, '#6f7c82');
        pxRect(ctx, sx - 1, -28, 4, 6, '#4f8a55'); pxRect(ctx, sx + 4, -18, 4, 5, '#3f7a4a'); pxRect(ctx, sx + 1, -12, 3, 4, '#6fae5e');
      }
      pxRect(ctx, -22, -42, 44, 6, '#8a979b'); pxRect(ctx, -22, -42, 44, 2, '#c4cdcb'); pxRect(ctx, -22, -36, 44, 2, '#5c696e');
      pxRect(ctx, -12, -42, 10, 5, '#2f6b4a'); pxRect(ctx, 2, -41, 8, 4, '#3f8a55');
      // inscripción brillante
      pxRect(ctx, -6, -24, 12, 8, '#4f5a60'); pxRect(ctx, -4, -22, 8, 4, '#57c9b8');
      const g = 0.55 + Math.sin(time * 2) * 0.25; pxRect(ctx, -2, -21, 4, 2, `rgba(180,255,240,${g})`);
      break;
    }
    case 'cave': {
      drawShadow(ctx, 0, 0, 30, 8, 0.32);
      pxEllipse(ctx, 0, -14, 30, 24, '#4f5a60'); pxEllipse(ctx, -6, -20, 24, 20, '#6f7c82'); pxEllipse(ctx, -12, -26, 14, 10, '#9aa6a8');
      pxEllipse(ctx, 0, -8, 16, 16, '#0b1622'); pxEllipse(ctx, 0, -5, 13, 13, '#060d16');
      pxPoly(ctx, [[-14, -2], [-10, -22], [-2, -14], [2, -28], [9, -14], [14, -2]], '#3a6f9a');
      pxPoly(ctx, [[-8, -2], [-6, -16], [-1, -10], [2, -20], [6, -10], [8, -2]], '#57b8d6');
      pxRect(ctx, -4, -12, 2, 6, '#b8f6ff'); pxRect(ctx, 3, -14, 2, 5, '#b8f6ff');
      pxRect(ctx, -28, -4, 10, 5, '#6f7c82'); pxRect(ctx, 20, -3, 10, 4, '#8a979b');
      break;
    }
    case 'tower': {
      drawShadow(ctx, 0, 0, 28, 7, 0.3);
      pxRect(ctx, -24, -6, 48, 6, '#6f7c82'); pxRect(ctx, -24, -6, 48, 2, '#9aa6a8');
      // celosía
      pxLine(ctx, -18, -6, -8, -62, '#8a979b', 3); pxLine(ctx, 18, -6, 8, -62, '#8a979b', 3);
      pxLine(ctx, -18, -6, -8, -62, '#c4cdcb', 1); pxLine(ctx, 18, -6, 8, -62, '#c4cdcb', 1);
      for (let i = 0; i < 5; i++) {
        const y0 = -10 - i * 11, y1 = y0 - 11, w0 = 16 - i * 2, w1 = 14 - i * 2;
        pxLine(ctx, -w0, y0, w1, y1, '#6f7c82', 2); pxLine(ctx, w0, y0, -w1, y1, '#6f7c82', 2);
        pxLine(ctx, -w1, y1, w1, y1, '#9aa6a8', 2);
      }
      // plataforma y antena
      pxRect(ctx, -16, -66, 32, 5, '#8a979b'); pxRect(ctx, -16, -66, 32, 2, '#c4cdcb');
      pxLine(ctx, 0, -66, 0, -88, '#c4cdcb', 2); pxLine(ctx, -8, -78, 8, -78, '#9aa6a8', 2);
      pxEllipse(ctx, 0, -90, 4, 4, opts.repaired ? '#ff6a55' : '#5a3a3a');
      if (opts.repaired) { pxEllipse(ctx, 0, -90, 9, 9, `rgba(255,100,80,${0.18 + Math.sin(time * 4) * 0.1})`); }
      // placa solar y caja
      pxPoly(ctx, [[-22, -30], [-10, -34], [-8, -26], [-20, -22]], '#2f7fc0'); pxRect(ctx, -18, -30, 6, 2, '#8fd4ff');
      pxRect(ctx, 8, -22, 10, 12, '#3f4a55'); pxRect(ctx, 10, -19, 6, 3, opts.repaired ? '#74d68a' : '#ffb454');
      break;
    }
    case 'station': {
      drawShadow(ctx, 0, 0, 24, 6, 0.28);
      pxRect(ctx, -22, -5, 44, 5, '#6f7c82'); pxRect(ctx, -22, -5, 44, 2, '#9aa6a8');
      pxRect(ctx, -3, -44, 6, 40, '#8a979b'); pxRect(ctx, -3, -44, 2, 40, '#c4cdcb');
      // caja de sensores
      pxRect(ctx, -12, -30, 24, 18, '#d9e3e6'); pxRect(ctx, -12, -30, 24, 3, '#f4f8f8'); pxRect(ctx, -12, -15, 24, 3, '#9aa6a8');
      pxRect(ctx, -8, -25, 16, 8, '#162a38'); pxRect(ctx, -6, -23, 12, 4, opts.repaired ? '#57e0a0' : '#ffb454');
      if (opts.repaired) { pxRect(ctx, -4, -22, 3, 2, '#d6ffe0'); pxRect(ctx, 1, -22, 4, 2, '#8ff0c0'); }
      // anemómetro
      pxLine(ctx, 0, -44, 0, -56, '#c4cdcb', 2); pxLine(ctx, -10, -56, 10, -56, '#c4cdcb', 2);
      pxEllipse(ctx, -11, -56, 3, 3, '#ffd166'); pxEllipse(ctx, 11, -56, 3, 3, '#ffd166'); pxEllipse(ctx, 0, -60, 3, 3, '#ffd166');
      // panel solar
      pxPoly(ctx, [[12, -34], [26, -40], [30, -28], [16, -22]], '#2f7fc0'); pxPoly(ctx, [[14, -34], [25, -38], [28, -29], [17, -25]], '#4f9fe0');
      pxLine(ctx, 17, -33, 26, -36, '#a8e0ff', 1); pxLine(ctx, 19, -28, 27, -31, '#a8e0ff', 1);
      pxRect(ctx, 10, -24, 4, 20, '#6f7c82');
      break;
    }
    case 'buoy': {
      const bob = Math.sin(time * 2.2) * 2;
      ctx.translate(0, bob);
      pxEllipse(ctx, 0, 2, 16, 5, 'rgba(220,250,255,.25)'); pxEllipse(ctx, 0, 3, 12, 3, 'rgba(255,255,255,.35)');
      pxEllipse(ctx, 0, -2, 11, 6, '#b83a2e'); pxEllipse(ctx, 0, -5, 9, 5, '#e05a45'); pxEllipse(ctx, -2, -7, 6, 2.5, '#ff8a70');
      pxRect(ctx, -8, -6, 16, 3, '#f4f0e0'); pxRect(ctx, -2, -22, 4, 16, '#8a979b'); pxRect(ctx, -2, -22, 1, 16, '#c4cdcb');
      pxEllipse(ctx, 0, -24, 4, 4, opts.repaired ? '#74f0c0' : '#ffd166');
      if (opts.repaired) pxEllipse(ctx, 0, -24, 9, 9, `rgba(116,240,192,${0.2 + Math.sin(time * 3) * 0.1})`);
      pxLine(ctx, -8, -10, 8, -10, '#6f7c82', 2);
      break;
    }
    case 'tidewreck': {
      const bob = Math.sin(time * 1.8) * 1.5;
      ctx.translate(0, bob);
      pxEllipse(ctx, 0, 2, 24, 7, 'rgba(220,250,255,.22)');
      pxPoly(ctx, [[-20, 0], [-16, -12], [4, -15], [20, -8], [24, 0], [10, 3], [-12, 3]], '#5a3b22');
      pxPoly(ctx, [[-16, -1], [-13, -10], [3, -12], [16, -7], [19, -1], [8, 1], [-10, 1]], '#7a4d2a');
      pxLine(ctx, -12, -8, 14, -4, '#4a2f1a', 2); pxLine(ctx, -8, -4, 16, -2, '#9a6a3c', 1);
      pxRect(ctx, -4, -18, 12, 8, '#8a5a34'); pxRect(ctx, -4, -18, 12, 2, '#b07a45'); pxRect(ctx, 0, -15, 4, 3, '#ffd166');
      pxRect(ctx, 14, -10, 4, 8, '#6b4426'); pxRect(ctx, 16, -12, 3, 3, '#3f8a55');
      break;
    }
    case 'port': {
      drawShadow(ctx, 0, 0, 24, 6, 0.26);
      pxRect(ctx, -26, -12, 52, 12, '#8a5a34'); pxRect(ctx, -26, -12, 52, 3, '#b07a45');
      for (let i = 0; i < 5; i++) pxRect(ctx, -24 + i * 11, -9, 2, 8, '#5a3b22');
      pxRect(ctx, -28, -20, 6, 22, '#6b4426'); pxRect(ctx, 22, -20, 6, 22, '#6b4426'); pxRect(ctx, -28, -20, 6, 3, '#a06a3c'); pxRect(ctx, 22, -20, 6, 3, '#a06a3c');
      pxLine(ctx, -25, -18, 25, -18, '#d9c08a', 2);
      pxRect(ctx, 10, -34, 4, 16, '#6b4426'); pxRect(ctx, 6, -38, 22, 10, '#c99a4e'); pxRect(ctx, 8, -36, 18, 6, '#e0b565'); pxRect(ctx, 12, -34, 10, 2, '#8a6038');
      break;
    }
    case 'chest': {
      drawShadow(ctx, 0, 0, 13, 4, 0.3);
      pxRect(ctx, -12, -12, 24, 12, '#8a5a34'); pxRect(ctx, -12, -12, 24, 3, '#b07a45');
      pxRect(ctx, -13, -19, 26, 8, opts.opened ? '#5a3b22' : '#a06a3c'); pxRect(ctx, -13, -19, 26, 2, '#d09a5e');
      pxRect(ctx, -2, -15, 4, 6, '#ffd166'); pxRect(ctx, -1, -13, 2, 2, '#5a3b22');
      pxRect(ctx, -10, -18, 2, 12, '#c4cdcb'); pxRect(ctx, 8, -18, 2, 12, '#c4cdcb');
      if (!opts.opened) { const b = Math.sin(time * 3) * 1.5; pxRect(ctx, -14, -26 + b, 2, 2, '#fff2b0'); pxRect(ctx, 13, -22 - b, 2, 2, '#ffe08a'); pxEllipse(ctx, 0, -12, 16, 10, 'rgba(255,205,110,.1)'); }
      break;
    }
    case 'cave_exit': {
      drawShadow(ctx, 0, 0, 16, 5, 0.3);
      pxEllipse(ctx, 0, -2, 16, 8, '#8a979b'); pxEllipse(ctx, 0, -4, 12, 6, '#c4cdcb');
      pxRect(ctx, -8, -34, 4, 32, '#8a6038'); pxRect(ctx, 4, -34, 4, 32, '#8a6038');
      for (let i = 0; i < 5; i++) pxRect(ctx, -8, -30 + i * 6, 16, 3, '#c99a4e');
      pxRect(ctx, -10, -36, 20, 4, '#e0b565');
      pxEllipse(ctx, 0, -40, 16, 10, 'rgba(255,225,150,.16)');
      pxRect(ctx, -2, -52, 2, 2, '#fff2b0'); pxRect(ctx, 5, -46, 2, 2, '#ffe08a');
      break;
    }
    default: drawShadow(ctx, 0, 0, 12, 4, 0.25);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// PERSONAS Y ANIMALES
// ---------------------------------------------------------------------------
export function drawCharacter(ctx, x, y, { dir = 'down', frame = 0, look = {}, torch = false, time = 0, scale = 1, ghost = false } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale, scale);
  if (ghost) ctx.globalAlpha = 0.55;
  drawShadow(ctx, 0, 0, 9, 3.2, 0.3);
  const skin = look.skin || '#c98a5b', hair = look.hair || '#3a2418', shirt = look.shirt || '#b4542e', pants = look.pants || '#4c4030', hat = look.hat || null;
  const step = frame === 1 ? 2 : 0, bob = frame === 1 ? -1 : 0;
  // piernas
  if (dir === 'left' || dir === 'right') {
    pxRect(ctx, -3, -8, 4, 8, pants); pxRect(ctx, 1 + (step ? 2 : -1), -8, 4, 8, pants);
    pxRect(ctx, -4, -2, 5, 2, '#3a2a1c'); pxRect(ctx, 1 + (step ? 2 : -1), -2, 5, 2, '#3a2a1c');
  } else {
    pxRect(ctx, -5, -8, 4, 8, pants); pxRect(ctx, 1, -8, 4, 8, pants);
    pxRect(ctx, -6, -2 + (step ? 0 : 0), 5, 2, '#3a2a1c'); pxRect(ctx, 1, -2, 5, 2, '#3a2a1c');
    if (step) { pxRect(ctx, -5, -8, 4, 3, '#00000022'); }
  }
  // torso
  pxRect(ctx, -6, -17 + bob, 12, 10, shirt); pxRect(ctx, -6, -17 + bob, 3, 10, 'rgba(255,255,255,.16)'); pxRect(ctx, 3, -17 + bob, 3, 10, 'rgba(0,0,0,.18)');
  pxRect(ctx, -6, -9 + bob, 12, 2, '#2a1a10');
  // brazos
  if (dir === 'left') { pxRect(ctx, -8, -16 + bob, 3, 8, shirt); pxRect(ctx, -8, -9 + bob, 3, 3, skin); }
  else if (dir === 'right') { pxRect(ctx, 5, -16 + bob, 3, 8, shirt); pxRect(ctx, 5, -9 + bob, 3, 3, skin); }
  else { pxRect(ctx, -9, -16 + bob, 3, 8, shirt); pxRect(ctx, 6, -16 + bob, 3, 8, shirt); pxRect(ctx, -9, -9 + bob, 3, 3, skin); pxRect(ctx, 6, -9 + bob, 3, 3, skin); }
  // cabeza
  pxRect(ctx, -6, -27 + bob, 12, 11, skin); pxRect(ctx, -6, -27 + bob, 12, 2, 'rgba(255,255,255,.14)'); pxRect(ctx, 4, -26 + bob, 2, 9, 'rgba(0,0,0,.12)');
  // pelo / sombrero
  if (hat) {
    pxRect(ctx, -8, -30 + bob, 16, 4, hat); pxRect(ctx, -6, -34 + bob, 12, 5, hat); pxRect(ctx, -6, -34 + bob, 12, 2, 'rgba(255,255,255,.22)'); pxRect(ctx, -8, -27 + bob, 16, 2, 'rgba(0,0,0,.22)');
  } else if (dir === 'up') {
    pxRect(ctx, -6, -28 + bob, 12, 10, hair); pxRect(ctx, -6, -28 + bob, 12, 2, 'rgba(255,255,255,.12)');
  } else {
    pxRect(ctx, -6, -28 + bob, 12, 4, hair); pxRect(ctx, -7, -26 + bob, 2, 5, hair); pxRect(ctx, 5, -26 + bob, 2, 5, hair);
    if (dir === 'left') pxRect(ctx, 4, -27 + bob, 3, 8, hair);
    if (dir === 'right') pxRect(ctx, -7, -27 + bob, 3, 8, hair);
  }
  // rostro
  if (dir === 'down') {
    pxRect(ctx, -4, -21 + bob, 2, 2, '#1c1410'); pxRect(ctx, 2, -21 + bob, 2, 2, '#1c1410');
    pxRect(ctx, -1, -18 + bob, 3, 1, '#7a4630'); pxRect(ctx, -5, -19 + bob, 2, 1, 'rgba(255,120,90,.35)'); pxRect(ctx, 3, -19 + bob, 2, 1, 'rgba(255,120,90,.35)');
  } else if (dir === 'left') {
    pxRect(ctx, -5, -21 + bob, 2, 2, '#1c1410'); pxRect(ctx, -6, -18 + bob, 2, 1, '#7a4630');
  } else if (dir === 'right') {
    pxRect(ctx, 3, -21 + bob, 2, 2, '#1c1410'); pxRect(ctx, 4, -18 + bob, 2, 1, '#7a4630');
  }
  // mochila visible de espaldas
  if (dir === 'up') { pxRect(ctx, -5, -16 + bob, 10, 8, '#7a5a3a'); pxRect(ctx, -5, -16 + bob, 10, 2, '#a07a4a'); pxRect(ctx, -1, -14 + bob, 2, 4, '#5a3f28'); }
  // antorcha en mano
  if (torch) {
    const tx = dir === 'left' ? -11 : 9, ty = -18 + bob;
    pxRect(ctx, tx, ty, 2, 9, '#6b4426'); drawFlame(ctx, tx + 1, ty - 1, time, 0.55);
  }
  ctx.restore();
}

export function drawAnimal(ctx, x, y, kind, { dir = 1, frame = 0, time = 0, hurt = 0, dead = false } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  if (dead) { ctx.globalAlpha = 0.55; ctx.rotate(dir * 0.2); }
  if (kind === 'boar') {
    drawShadow(ctx, 0, 0, 13, 4, 0.28);
    const step = frame ? 1 : 0;
    pxRect(ctx, -10, -8, 5, 8, '#4a3524'); pxRect(ctx, 5, -8, 5, 8, '#4a3524');
    pxRect(ctx, -12, -16, 22, 10, '#6b4a32'); pxRect(ctx, -12, -16, 22, 3, '#8a6244'); pxRect(ctx, -8, -8, 14, 2, '#4a3524');
    pxRect(ctx, dir > 0 ? 8 : -18, -18, 10, 9, '#7a563a'); pxRect(ctx, dir > 0 ? 8 : -18, -18, 10, 2, '#9a7250');
    pxRect(ctx, dir > 0 ? 16 : -20, -13, 4, 4, '#c99a7a');
    pxRect(ctx, dir > 0 ? 18 : -22, -12, 2, 3, '#f4f0e0'); pxRect(ctx, dir > 0 ? 18 : -22, -9, 2, 2, '#f4f0e0');
    pxRect(ctx, dir > 0 ? 12 : -15, -17, 2, 2, '#1c1410'); pxRect(ctx, dir > 0 ? 10 : -13, -21, 4, 4, '#5a3f2a');
    pxRect(ctx, -12, -17, 3, 3, '#3f2a1c');
    if (hurt > 0) { ctx.globalAlpha = hurt; pxRect(ctx, -12, -18, 24, 12, '#ff6a55'); }
  } else if (kind === 'crab') {
    drawShadow(ctx, 0, 0, 8, 2.5, 0.22);
    const wob = Math.sin(time * 8 + x) * 1;
    pxEllipse(ctx, 0, -5, 8, 5, '#d8553a'); pxEllipse(ctx, -1, -7, 5, 3, '#ff7a55');
    pxRect(ctx, -11, -7 + wob, 4, 3, '#e86a45'); pxRect(ctx, 7, -7 - wob, 4, 3, '#e86a45');
    pxRect(ctx, -12, -10 + wob, 3, 4, '#ff8a60'); pxRect(ctx, 9, -10 - wob, 3, 4, '#ff8a60');
    pxRect(ctx, -4, -11, 2, 3, '#f4f0e0'); pxRect(ctx, 2, -11, 2, 3, '#f4f0e0'); pxRect(ctx, -4, -12, 2, 2, '#1c1410'); pxRect(ctx, 2, -12, 2, 2, '#1c1410');
    pxLine(ctx, -5, -1, -8, 1, '#b83a2e', 1); pxLine(ctx, 5, -1, 8, 1, '#b83a2e', 1);
  } else if (kind === 'gull') {
    const f = Math.sin(time * 5 + x) * 2;
    pxLine(ctx, -8, -10 + f, -2, -12, '#f4f0e0', 2); pxLine(ctx, 2, -12, 8, -10 + f, '#f4f0e0', 2);
    pxEllipse(ctx, 0, -10, 3, 2.5, '#ffffff'); pxRect(ctx, 2, -11, 3, 2, '#ffb84a');
  }
  ctx.restore();
}

export function drawBag(ctx, x, y, { time = 0 } = {}) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  drawShadow(ctx, 0, 0, 11, 4, 0.28);
  pxEllipse(ctx, 0, -7, 10, 8, '#8a6038'); pxEllipse(ctx, -2, -9, 7, 5, '#b07a45');
  pxRect(ctx, -3, -16, 6, 4, '#6b4426'); pxRect(ctx, -5, -15, 10, 2, '#d9c08a');
  pxRect(ctx, -1, -12, 2, 6, '#5a3b22');
  const b = Math.sin(time * 3) * 1.5; pxRect(ctx, 8, -20 + b, 2, 2, '#fff2b0');
  ctx.restore();
}

// ---------------------------------------------------------------------------
// ESCENA ANIMADA DE LA PANTALLA DE TÍTULO (720 x 400)
// ---------------------------------------------------------------------------
function titleCoast(x) {
  const x0 = 292, u = Math.max(0, Math.min(1, (x - x0) / (720 - x0)));
  return 400 - 118 * Math.pow(u, 0.86) - 11 * Math.sin(u * Math.PI * 1.15) - 4 * Math.sin(u * 17);
}
function titleTop(x) {
  const x0 = 292, u = Math.max(0, Math.min(1, (x - x0) / (720 - x0)));
  const thick = 38 + 158 * (u * u * (3 - 2 * u));
  return titleCoast(x) - thick;
}
function scaled(ctx, x, y, s, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); fn(); ctx.restore(); }

export function drawTitleScene(ctx, W, H, t) {
  ctx.imageSmoothingEnabled = false;
  // ---- Cielo ----
  const sky = ctx.createLinearGradient(0, 0, 0, 176);
  sky.addColorStop(0, '#061a33'); sky.addColorStop(0.32, '#123f5f'); sky.addColorStop(0.58, '#3c6f86');
  sky.addColorStop(0.78, '#d97f5e'); sky.addColorStop(1, '#ffd489');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 176);
  // estrellas
  for (let i = 0; i < 46; i++) {
    const sx = (i * 137 + 31) % 720, sy = (i * 53 + 7) % 92;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + (i % 5) * 0.17) + i));
    pxRect(ctx, sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1, `rgba(255,240,200,${tw * (1 - sy / 130)})`);
  }
  // sol
  const sunX = 468, sunY = 148;
  pxEllipse(ctx, sunX, sunY, 92, 92, 'rgba(255,180,90,.08)'); pxEllipse(ctx, sunX, sunY, 68, 68, 'rgba(255,190,100,.13)');
  pxEllipse(ctx, sunX, sunY, 50, 50, 'rgba(255,205,120,.28)'); pxEllipse(ctx, sunX, sunY, 42, 42, '#ffcf7a'); pxEllipse(ctx, sunX, sunY, 36, 36, '#ffe6a8');
  pxEllipse(ctx, sunX - 6, sunY - 6, 24, 24, '#fff3cf');
  // nubes pixeladas
  const clouds = [[90, 62, 1.0, 2.2], [330, 96, 0.8, 1.5], [560, 54, 1.15, 1.8], [660, 112, 0.7, 2.6], [210, 126, 0.65, 1.9]];
  for (const [cx0, cy, sc, sp] of clouds) {
    const cx = ((cx0 + t * sp * 3) % 860) - 70;
    ctx.save(); ctx.globalAlpha = 0.82;
    pxEllipse(ctx, cx, cy, 42 * sc, 8 * sc, '#f0a27a'); pxEllipse(ctx, cx - 18 * sc, cy - 5 * sc, 24 * sc, 8 * sc, '#f7b88c');
    pxEllipse(ctx, cx + 16 * sc, cy - 7 * sc, 26 * sc, 9 * sc, '#ffd0a0'); pxEllipse(ctx, cx + 4 * sc, cy - 11 * sc, 16 * sc, 6 * sc, '#ffe0b8');
    pxRect(ctx, cx - 44 * sc, cy + 4 * sc, 88 * sc, 3 * sc, 'rgba(160,90,90,.35)');
    ctx.restore();
  }
  // aves
  for (let i = 0; i < 5; i++) {
    const bx = ((t * (7 + i * 1.7) + i * 150) % 860) - 60, by = 84 + i * 13 + Math.sin(t * 1.2 + i) * 5;
    const flap = Math.sin(t * 6 + i * 1.7) * 2.5;
    pxLine(ctx, bx - 6, by - flap, bx, by, '#0d2a3c', 2); pxLine(ctx, bx, by, bx + 6, by - flap, '#0d2a3c', 2);
  }
  // islas lejanas
  pxEllipse(ctx, 120, 176, 150, 16, '#0e3a52'); pxEllipse(ctx, 60, 172, 70, 14, '#0c3349'); pxEllipse(ctx, 190, 174, 55, 10, '#0c3349');
  pxRect(ctx, 0, 172, 270, 8, '#0e3a52');
  pxRect(ctx, 150, 148, 4, 24, '#0c3349'); pxRect(ctx, 146, 154, 12, 5, '#0c3349'); pxRect(ctx, 147, 147, 10, 5, '#0c3349');
  pxEllipse(ctx, 610, 176, 110, 12, '#0e3a52'); pxRect(ctx, 520, 172, 200, 8, '#0e3a52');
  // velero lejano
  pxPoly(ctx, [[300, 170], [316, 170], [312, 176], [303, 176]], '#0a2a3e'); pxRect(ctx, 307, 152, 2, 18, '#0a2a3e');
  pxPoly(ctx, [[309, 153], [322, 168], [309, 168]], '#e8d8b0'); pxPoly(ctx, [[306, 157], [297, 168], [306, 168]], '#c9b88a');

  // ---- Mar ----
  const sea = ctx.createLinearGradient(0, 174, 0, H);
  sea.addColorStop(0, '#2a8395'); sea.addColorStop(0.25, '#14647f'); sea.addColorStop(0.62, '#0d4b68'); sea.addColorStop(1, '#082f4a');
  ctx.fillStyle = sea; ctx.fillRect(0, 174, W, H - 174);
  pxRect(ctx, 0, 174, W, 2, 'rgba(180,235,225,.35)');
  // reflejo del sol
  for (let y = 178; y < 392; y += 5) {
    const k = (y - 178) / 214;
    const w = 10 + k * 46 + Math.sin(t * 2 + y * 0.3) * 5;
    const off = Math.sin(t * 1.6 + y * 0.21) * (4 + k * 9);
    const col = y % 10 === 3 ? 'rgba(255,240,190,.72)' : 'rgba(255,196,110,.55)';
    ctx.globalAlpha = Math.max(0.08, 0.72 - k * 0.55);
    pxRect(ctx, sunX + off - w / 2, y, w, 2, col);
    if (k > 0.15) pxRect(ctx, sunX - off * 0.6 - w * 0.25, y + 2, w * 0.5, 1, 'rgba(255,220,150,.35)');
  }
  ctx.globalAlpha = 1;
  // oleaje profundo
  for (let row = 0; row < 24; row++) {
    const y = 186 + row * 9;
    for (let i = 0; i < 9; i++) {
      const speed = 4 + (row % 4) * 2.2;
      const x = ((i * 97 + row * 53 + t * speed) % 820) - 50;
      const w = 10 + ((i * 7 + row * 3) % 18);
      pxRect(ctx, x, y + Math.sin(t * 1.1 + i + row) * 1.5, w, 1, `rgba(160,225,230,${0.08 + (row % 3) * 0.035})`);
    }
  }
  // destellos
  for (let i = 0; i < 26; i++) {
    const sx = (i * 173 + 40) % 720, sy = 190 + ((i * 61) % 190);
    const a = Math.max(0, Math.sin(t * 1.8 + i * 1.3));
    if (a > 0.72) pxRect(ctx, sx, sy, 3, 1, `rgba(220,250,245,${(a - 0.72) * 2.2})`);
  }

  // ---- Isla principal ----
  // halo de agua somera
  for (let x = 286; x <= 720; x += 4) {
    const bot = titleCoast(x);
    for (let d = 0; d < 26; d += 4) {
      ctx.fillStyle = `rgba(72,196,186,${0.34 * (1 - d / 28)})`;
      ctx.fillRect(x, Math.round(bot + d), 4, 4);
    }
  }
  // tierra: arena + hierba
  for (let x = 292; x <= 720; x += 4) {
    const top = Math.round(titleTop(x)), bot = Math.round(titleCoast(x));
    const n = Math.sin(x * 0.31) * 2 + Math.sin(x * 0.13) * 3;
    // arena
    pxRect(ctx, x, top, 4, bot - top + 2, '#e6c584');
    pxRect(ctx, x, bot - 9, 4, 10, '#c9a56a'); pxRect(ctx, x, bot - 3, 4, 4, '#b08c58');
    // hierba
    const gBot = Math.round(bot - 22 + n);
    pxRect(ctx, x, top, 4, Math.max(0, gBot - top), '#3f8f4f');
    pxRect(ctx, x, top, 4, 5, '#66b862'); pxRect(ctx, x, top + 5, 4, 5, '#55a65a');
    pxRect(ctx, x, top, 4, 2, '#2f7046');
    // manchas de hierba
    const patch = Math.sin(x * 0.19 + 1.3) + Math.sin(x * 0.07);
    if (patch > 0.7) pxRect(ctx, x, top + 14 + (x % 17), 4, 5, '#4a9c55');
    if (patch < -0.9) pxRect(ctx, x, top + 22 + (x % 13), 4, 4, '#357f48');
    // borde de hierba sobre arena
    pxRect(ctx, x, gBot - 2, 4, 3, '#2f7a45');
    if ((x / 4) % 3 === 0) pxRect(ctx, x, gBot, 3, 3, '#3f8f4f');
    if ((x / 4) % 5 === 0) pxRect(ctx, x + 1, gBot + 2, 2, 2, '#57a65a');
    // motas de arena
    if ((x / 4) % 4 === 0) pxRect(ctx, x + 1, bot - 12 - ((x * 7) % 8), 2, 1, '#f4dca6');
    if ((x / 4) % 7 === 0) pxRect(ctx, x + 2, bot - 7, 3, 2, '#f7e7c2');
  }
  // rocas en la punta y la orilla
  for (const [rx, ry, rr] of [[306, 386, 7], [330, 372, 5], [452, 330, 4], [690, 300, 6], [712, 290, 5]]) {
    pxEllipse(ctx, rx, ry, rr, rr * 0.65, '#5c696e'); pxEllipse(ctx, rx - 1, ry - 2, rr * 0.7, rr * 0.45, '#9aa6a8'); pxRect(ctx, rx - rr, ry + rr * 0.4, rr * 2, 2, 'rgba(255,255,255,.35)');
  }
  // sendero de tierra
  const pathPts = [[600, 250], [592, 262], [578, 272], [560, 282], [540, 290], [524, 296]];
  for (let i = 0; i < pathPts.length - 1; i++) pxLine(ctx, pathPts[i][0], pathPts[i][1], pathPts[i + 1][0], pathPts[i + 1][1], '#c9a56a', 6);
  for (let i = 0; i < pathPts.length - 1; i++) pxLine(ctx, pathPts[i][0], pathPts[i][1], pathPts[i + 1][0], pathPts[i + 1][1], '#e0bd7a', 2);
  // muelle
  pxLine(ctx, 640, 296, 664, 330, '#6b4426', 12); pxLine(ctx, 640, 294, 664, 328, '#a06a3c', 8);
  for (let i = 0; i < 5; i++) pxLine(ctx, 642 + i * 5, 295 + i * 6, 648 + i * 5, 302 + i * 6, '#5a3b22', 1);
  pxRect(ctx, 657, 322, 5, 14, '#5a3b22'); pxRect(ctx, 666, 318, 5, 14, '#6b4426'); pxRect(ctx, 656, 320, 6, 3, '#a06a3c'); pxRect(ctx, 665, 316, 6, 3, '#a06a3c');
  // barca amarrada
  pxPoly(ctx, [[676, 330], [696, 326], [700, 334], [680, 338]], '#7a4d2a'); pxPoly(ctx, [[679, 331], [694, 328], [696, 333], [682, 335]], '#b07a45'); pxLine(ctx, 666, 324, 682, 332, '#d9c08a', 1);

  // ---- Objetos ordenados por profundidad ----
  const items = [
    { y: 196, fn: () => scaled(ctx, 652, 202, 1.05, () => drawPalm(ctx, 0, 0, { sway: Math.sin(t * 1.2) * 0.8, seed: 1 })) },
    { y: 208, fn: () => scaled(ctx, 540, 214, 1.12, () => drawPalm(ctx, 0, 0, { sway: Math.sin(t * 1.1 + 1) * 0.8, seed: 2 })) },
    { y: 222, fn: () => scaled(ctx, 722, 228, 1.3, () => drawPalm(ctx, 0, 0, { sway: Math.sin(t * 1.3 + 2) * 0.8, seed: 3 })) },
    { y: 252, fn: () => scaled(ctx, 600, 252, 1.55, () => drawBuilding(ctx, 'refugio', 0, 0, { time: t })) },
    { y: 258, fn: () => scaled(ctx, 574, 264, 1.35, () => drawCharacter(ctx, 0, 0, { dir: 'right', frame: Math.floor(t * 1.2) % 2, look: { skin: '#c98a5b', hair: '#3a2418', shirt: '#b4542e', pants: '#4c4030' }, time: t })) },
    { y: 262, fn: () => scaled(ctx, 690, 262, 1.38, () => drawPalm(ctx, 0, 0, { sway: Math.sin(t * 1.25 + 3) * 0.8, seed: 4 })) },
    { y: 266, fn: () => scaled(ctx, 470, 268, 0.95, () => drawPalm(ctx, 0, 0, { sway: Math.sin(t * 1.15 + 4) * 0.8, seed: 5 })) },
    { y: 272, fn: () => { // cajas y barril
        pxRect(ctx, 622, 258, 14, 12, '#8a5a34'); pxRect(ctx, 622, 258, 14, 3, '#b07a45'); pxRect(ctx, 627, 258, 2, 12, '#5a3b22');
        pxRect(ctx, 636, 262, 10, 9, '#6b4426'); pxRect(ctx, 636, 262, 10, 2, '#9a6a3c');
      } },
    { y: 300, fn: () => scaled(ctx, 520, 300, 1.35, () => drawBuilding(ctx, 'fogata', 0, 0, { time: t })) },
    { y: 306, fn: () => scaled(ctx, 548, 306, 1.45, () => drawCharacter(ctx, 0, 0, { dir: 'left', frame: 0, look: { skin: '#8b5a3c', hair: '#1d1a26', shirt: '#2c8c88', pants: '#3b3550' }, time: t })) },
    { y: 312, fn: () => scaled(ctx, 706, 312, 1.5, () => drawPalm(ctx, 0, 0, { sway: Math.sin(t * 1.35 + 5) * 0.8, seed: 6 })) },
    { y: 330, fn: () => scaled(ctx, 446, 338, 1.0, () => drawBush(ctx, 0, 0, 'fruit', { sway: Math.sin(t * 1.5) * 0.5, seed: 3 })) },
    { y: 340, fn: () => scaled(ctx, 488, 344, 0.9, () => drawBush(ctx, 0, 0, 'herb', { sway: Math.sin(t * 1.6 + 1) * 0.5, seed: 4 })) },
    { y: 366, fn: () => scaled(ctx, 386, 364, 1.28, () => drawPOI(ctx, { type: 'wreck' }, 0, 0, { time: t })) },
    { y: 350, fn: () => scaled(ctx, 334, 356, 0.9, () => drawBush(ctx, 0, 0, 'fiber', { sway: Math.sin(t * 1.4 + 2) * 0.5, seed: 5 })) },
  ];
  items.sort((a, b) => a.y - b.y).forEach(it => it.fn());

  // resplandor cálido de la fogata
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(520, 284, 2, 520, 284, 78);
  glow.addColorStop(0, 'rgba(255,190,90,.34)'); glow.addColorStop(0.5, 'rgba(255,140,60,.12)'); glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow; ctx.fillRect(430, 200, 180, 170); ctx.restore();
  // humo de la chimenea
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.16 + i * 0.2) % 1;
    pxEllipse(ctx, 600 + Math.sin(t + i * 2) * 5 + k * 14, 160 - k * 46, 5 + k * 8, 4 + k * 5, `rgba(235,225,210,${0.22 * (1 - k)})`);
  }
  // chispas y luciérnagas
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.5 + i * 0.137) % 1;
    pxRect(ctx, 520 + Math.sin(t * 2 + i * 2.3) * (8 + k * 20), 282 - k * 44, 2, 2, `rgba(255,210,120,${(1 - k) * 0.9})`);
  }
  for (let i = 0; i < 12; i++) {
    const fx = 420 + ((i * 61) % 260) + Math.sin(t * 0.8 + i * 1.7) * 14, fy = 230 + ((i * 37) % 100) + Math.cos(t * 0.9 + i) * 8;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.7 + i * 2.1));
    pxRect(ctx, fx, fy, 2, 2, `rgba(255,230,150,${a})`);
  }

  // ---- Espuma y olas en primer plano ----
  for (let x = 286; x <= 720; x += 5) {
    const bot = titleCoast(x);
    const w = Math.sin(x * 0.085 - t * 1.9);
    if (w > 0.05) { pxRect(ctx, x, bot + 1 + Math.sin(x * 0.2 + t) * 1.2, 5, 2, `rgba(240,255,250,${0.55 + w * 0.4})`); }
    const w2 = Math.sin(x * 0.06 - t * 1.3 + 1.4);
    if (w2 > 0.35) pxRect(ctx, x, bot + 9 + Math.sin(x * 0.15 + t * 0.8) * 2, 5, 2, `rgba(225,250,245,${(w2 - 0.35) * 0.7})`);
    const w3 = Math.sin(x * 0.045 - t * 1.0 + 2.8);
    if (w3 > 0.55) pxRect(ctx, x, bot + 19, 4, 1, `rgba(225,250,245,${(w3 - 0.55) * 0.6})`);
  }
  // rocas y olas del margen inferior izquierdo
  for (const [rx, ry, rr] of [[58, 372, 16], [104, 388, 11], [22, 392, 9]]) {
    pxEllipse(ctx, rx, ry + 4, rr + 5, 5, 'rgba(8,40,60,.55)'); pxEllipse(ctx, rx, ry, rr, rr * 0.6, '#123a4e'); pxEllipse(ctx, rx - 2, ry - 3, rr * 0.7, rr * 0.4, '#1f566a');
    pxRect(ctx, rx - rr - 2, ry + rr * 0.35, rr * 2 + 4, 2, 'rgba(230,250,245,.55)');
  }
  for (let i = 0; i < 7; i++) {
    const x = ((i * 113 + t * 9) % 300), y = 350 + (i % 3) * 16;
    pxRect(ctx, x, y, 18 + (i % 4) * 6, 2, 'rgba(200,240,240,.16)');
  }
  // marco de viñeta inferior
  const vg = ctx.createLinearGradient(0, 330, 0, H); vg.addColorStop(0, 'rgba(3,13,26,0)'); vg.addColorStop(1, 'rgba(3,13,26,.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 330, W, H - 330);
}

