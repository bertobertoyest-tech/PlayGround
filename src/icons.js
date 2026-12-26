// Iconos pixel art de objetos, retratos y previsualizaciones de construcciones.
import { drawBuilding, drawCharacter, pxRect, pxEllipse, pxLine, pxPoly } from './sprites.js';

const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const E = (c, x, y, rx, ry, col) => pxEllipse(c, x, y, rx, ry, col);
const L = (c, x0, y0, x1, y1, col, th = 1) => pxLine(c, x0, y0, x1, y1, col, th);
const P = (c, pts, col) => pxPoly(c, pts, col);

function bottle(c, liquid, liquidHi, label = '#fff4d6', cap = '#c4cdcb') {
  R(c, 6, 2, 4, 2, cap); R(c, 6, 4, 4, 2, '#d9e3e6');
  R(c, 4, 6, 8, 9, 'rgba(220,245,250,.55)'); R(c, 5, 7, 6, 7, liquid); R(c, 5, 7, 2, 6, liquidHi);
  R(c, 4, 9, 8, 3, label); R(c, 5, 14, 6, 1, 'rgba(255,255,255,.45)');
  R(c, 4, 6, 1, 9, 'rgba(255,255,255,.6)'); R(c, 11, 6, 1, 9, 'rgba(10,30,50,.25)');
}
function fish(c, body, belly, cooked = false) {
  E(c, 7, 8, 5, 3, body); E(c, 7, 9, 4, 1.5, belly);
  P(c, [[11, 8], [15, 4], [14, 8], [15, 12]], body);
  R(c, 3, 7, 2, 2, '#fff4d6'); R(c, 3, 7, 1, 1, '#14202a');
  if (cooked) { R(c, 5, 6, 1, 4, '#8a4a22'); R(c, 8, 6, 1, 4, '#8a4a22'); R(c, 6, 4, 1, 2, 'rgba(255,255,255,.5)'); }
  else { R(c, 7, 6, 3, 1, 'rgba(255,255,255,.45)'); R(c, 5, 10, 3, 1, 'rgba(255,255,255,.3)'); }
}
function tool(c, handleCol, headCol, headHi, kind) {
  L(c, 4, 13, 11, 4, handleCol, 2); L(c, 4, 13, 11, 4, 'rgba(255,255,255,.18)', 1);
  if (kind === 'axe') { P(c, [[8, 3], [13, 2], [14, 6], [10, 7]], headCol); P(c, [[9, 3], [12, 3], [13, 5], [10, 5]], headHi); }
  if (kind === 'pick') { L(c, 6, 4, 12, 3, headCol, 2); L(c, 8, 2, 13, 5, headCol, 2); R(c, 11, 2, 2, 2, headHi); R(c, 6, 4, 2, 2, headHi); }
  if (kind === 'hammer') { R(c, 9, 2, 5, 4, headCol); R(c, 9, 2, 5, 1, headHi); R(c, 10, 6, 2, 2, '#5a3b22'); }
  if (kind === 'knife') { P(c, [[8, 7], [13, 2], [14, 4], [9, 9]], headCol); L(c, 10, 4, 13, 3, headHi, 1); R(c, 7, 8, 2, 2, '#5a3b22'); }
  if (kind === 'shovel') { P(c, [[10, 2], [14, 3], [13, 7], [10, 6]], headCol); R(c, 11, 3, 2, 3, headHi); }
}
function seeds(c, col, hi) {
  P(c, [[4, 6], [12, 6], [13, 14], [3, 14]], '#c9a66b'); R(c, 4, 6, 8, 2, '#e0bd7a'); R(c, 6, 4, 4, 2, '#8a6038'); R(c, 5, 9, 2, 2, col); R(c, 9, 10, 2, 2, col); R(c, 7, 12, 2, 2, hi); R(c, 10, 8, 1, 1, hi);
}

export function drawItemIcon(c, id) {
  c.clearRect(0, 0, 16, 16);
  switch (id) {
    case 'wood_log':
      R(c, 2, 5, 11, 4, '#8a5a34'); R(c, 2, 5, 11, 1, '#b07a45'); E(c, 12, 7, 2, 2, '#d9b27c'); E(c, 12, 7, 1, 1, '#8a5a34');
      R(c, 4, 10, 10, 4, '#7a4d2a'); R(c, 4, 10, 10, 1, '#a06a3c'); E(c, 13, 12, 2, 2, '#d9b27c'); E(c, 13, 12, 1, 1, '#8a5a34'); break;
    case 'plank':
      P(c, [[2, 10], [10, 3], [14, 5], [6, 12]], '#c99a5e'); P(c, [[2, 10], [10, 3], [12, 4], [4, 11]], '#e0b87a'); L(c, 5, 9, 11, 4, '#a87a45', 1); R(c, 3, 11, 2, 2, '#8a6038'); break;
    case 'stone':
      E(c, 8, 9, 6, 5, '#6f7c82'); E(c, 7, 8, 5, 4, '#9aa6a8'); E(c, 6, 6, 3, 2, '#c4cdcb'); R(c, 10, 10, 3, 2, '#5c696e'); break;
    case 'fiber':
      for (let i = 0; i < 5; i++) L(c, 3 + i * 2, 13, 5 + i * 2, 3, i % 2 ? '#57b85e' : '#3f9a55', 1);
      R(c, 6, 8, 5, 2, '#c9a66b'); R(c, 7, 7, 3, 1, '#e0bd7a'); break;
    case 'rope':
      E(c, 8, 9, 6, 5, '#b98a52'); E(c, 8, 9, 4, 3, '#8a6038'); E(c, 8, 9, 2, 1.5, '#e0bd7a');
      L(c, 3, 7, 6, 5, '#e0bd7a', 1); L(c, 10, 13, 13, 11, '#e0bd7a', 1); R(c, 12, 11, 2, 3, '#b98a52'); break;
    case 'clay':
      E(c, 8, 10, 6, 4, '#9a5a3a'); E(c, 7, 8, 4, 3, '#c97a50'); R(c, 5, 6, 3, 2, '#e0a070'); R(c, 10, 11, 2, 2, '#7a432b'); break;
    case 'brick':
      R(c, 2, 6, 12, 7, '#b5532f'); R(c, 2, 6, 12, 2, '#d9744a'); R(c, 2, 9, 12, 1, '#7a3320'); R(c, 7, 6, 1, 3, '#7a3320'); R(c, 4, 10, 1, 3, '#7a3320'); R(c, 10, 10, 1, 3, '#7a3320'); break;
    case 'ore':
      E(c, 8, 9, 6, 5, '#5c656e'); E(c, 7, 8, 5, 4, '#8a929a'); R(c, 5, 7, 2, 2, '#e08a3c'); R(c, 9, 9, 2, 2, '#ffb454'); R(c, 10, 6, 2, 2, '#e08a3c'); R(c, 6, 11, 2, 1, '#ffd08a'); break;
    case 'copper_ingot':
      P(c, [[2, 11], [5, 6], [12, 6], [14, 11]], '#c96a2e'); P(c, [[4, 10], [6, 7], [11, 7], [12, 10]], '#f08a3c'); R(c, 6, 7, 5, 1, '#ffc27a'); R(c, 3, 11, 11, 2, '#8a4420'); break;
    case 'scrap':
      P(c, [[2, 9], [5, 4], [9, 6], [8, 9], [13, 7], [14, 12], [7, 13], [5, 11]], '#8a979b'); P(c, [[4, 8], [6, 5], [8, 7], [7, 9]], '#c4cdcb'); R(c, 9, 9, 3, 2, '#e08a3c'); R(c, 3, 11, 2, 2, '#5c696e'); break;
    case 'glass':
      P(c, [[8, 2], [13, 12], [5, 13]], '#6fd6ef'); P(c, [[8, 4], [11, 11], [7, 11]], '#b8f6ff'); L(c, 8, 3, 8, 12, 'rgba(255,255,255,.65)', 1); R(c, 5, 13, 8, 1, '#3a8fb0'); break;
    case 'coal':
      E(c, 6, 9, 4, 3.5, '#2a2f38'); E(c, 10, 10, 4, 3.5, '#3a404a'); E(c, 8, 7, 3, 2.5, '#4a525e'); R(c, 5, 7, 2, 1, '#7a8490'); R(c, 10, 8, 2, 1, '#6a7480'); break;
    case 'cloth':
      P(c, [[3, 5], [12, 4], [14, 11], [5, 13]], '#e8d8b0'); P(c, [[4, 6], [11, 5], [12, 9], [6, 10]], '#fff4d6'); L(c, 5, 11, 12, 10, '#c9b88a', 1); R(c, 11, 4, 3, 2, '#c96a4a'); break;
    case 'battery':
      R(c, 3, 5, 10, 9, '#3f4a55'); R(c, 3, 5, 10, 2, '#6f7c82'); R(c, 5, 3, 2, 2, '#c4cdcb'); R(c, 9, 3, 2, 2, '#c4cdcb');
      P(c, [[9, 6], [5, 10], [8, 10], [6, 13], [11, 9], [8, 9]], '#ffe26e'); R(c, 4, 12, 8, 1, '#74d68a'); break;
    case 'bandage':
      R(c, 3, 5, 10, 8, '#f4f0e0'); R(c, 3, 5, 10, 2, '#ffffff'); R(c, 3, 11, 10, 2, '#c9c2b0'); E(c, 8, 9, 3, 3, '#ffffff'); R(c, 7, 7, 2, 5, '#e05a45'); R(c, 6, 8, 4, 2, '#e05a45'); break;
    case 'medicine':
      R(c, 4, 5, 8, 9, '#e8eef0'); R(c, 4, 5, 8, 2, '#ffffff'); R(c, 6, 2, 4, 3, '#c4cdcb'); R(c, 5, 8, 6, 4, '#57c9b8'); R(c, 7, 8, 2, 4, '#fff4d6'); R(c, 6, 9, 4, 2, '#fff4d6'); break;
    case 'salt':
      P(c, [[3, 12], [6, 7], [9, 9], [11, 5], [14, 12]], '#e8f0f2'); P(c, [[5, 11], [7, 8], [9, 10], [11, 7], [12, 11]], '#ffffff'); R(c, 4, 12, 9, 2, '#b8c8d0'); R(c, 8, 6, 1, 1, '#d6e6ee'); break;
    case 'fresh_water': bottle(c, '#3aa7e8', '#8fe0ff'); R(c, 6, 10, 4, 1, '#3aa7e8'); break;
    case 'raw_water': bottle(c, '#6a9a8a', '#a8c9b8', '#e8e0c8'); R(c, 6, 10, 4, 1, '#6a9a8a'); break;
    case 'salt_water': bottle(c, '#2f8fb0', '#7fd6e8', '#ffe08a'); R(c, 6, 10, 4, 1, '#2f8fb0'); R(c, 8, 11, 1, 1, '#fff4d6'); break;
    case 'fruit':
      E(c, 8, 9, 5, 5, '#ff7a4d'); E(c, 7, 8, 4, 4, '#ff9d5c'); E(c, 6, 6, 2, 2, '#ffd08a'); R(c, 8, 3, 2, 3, '#6b4426'); P(c, [[10, 4], [14, 3], [12, 6]], '#57b85e'); break;
    case 'coconut':
      E(c, 8, 9, 5.5, 5.5, '#6b4426'); E(c, 7, 8, 4, 4, '#8a5a34'); E(c, 8, 9, 3, 3, '#f4ead2'); E(c, 8, 9, 1.5, 1.5, '#6b4426'); R(c, 5, 5, 2, 1, '#b07a45'); break;
    case 'raw_fish': fish(c, '#5aa8c8', '#c9e8f0'); break;
    case 'cooked_fish': fish(c, '#c98a4a', '#f0c27a', true); break;
    case 'raw_meat':
      E(c, 8, 9, 5.5, 4, '#d85a5a'); E(c, 7, 8, 4, 2.5, '#f08a80'); R(c, 5, 7, 2, 2, '#ffd0c0'); L(c, 10, 11, 14, 13, '#f4ead2', 2); E(c, 14, 13, 1.5, 1.5, '#fff4d6'); break;
    case 'cooked_meat':
      E(c, 8, 9, 5.5, 4, '#8a4a2a'); E(c, 7, 8, 4, 2.5, '#b86a3a'); L(c, 5, 8, 8, 11, '#5a2e18', 1); L(c, 8, 7, 11, 10, '#5a2e18', 1); L(c, 11, 11, 14, 13, '#f4ead2', 2); break;
    case 'tuber':
      P(c, [[3, 9], [6, 5], [11, 4], [14, 8], [12, 12], [6, 13]], '#c99a5e'); P(c, [[5, 9], [7, 6], [10, 6], [12, 8], [10, 10], [7, 11]], '#e8c98a'); R(c, 5, 7, 2, 1, '#f4dca6'); R(c, 10, 10, 2, 1, '#a87a45'); break;
    case 'corn':
      P(c, [[5, 4], [11, 4], [12, 12], [8, 14], [4, 12]], '#ffd24a'); R(c, 6, 5, 1, 7, '#fff09a'); R(c, 9, 5, 1, 7, '#e0a52e'); R(c, 7, 6, 2, 1, '#e0a52e'); R(c, 7, 9, 2, 1, '#e0a52e');
      P(c, [[4, 12], [2, 7], [5, 9]], '#57b85e'); P(c, [[12, 12], [14, 7], [11, 9]], '#3f9a55'); break;
    case 'pumpkin':
      E(c, 8, 9, 6, 5, '#e07a2a'); E(c, 6, 9, 3, 4.5, '#ff9d3c'); E(c, 10, 9, 3, 4.5, '#c9661e'); R(c, 7, 3, 2, 3, '#4f8a3a'); P(c, [[9, 4], [13, 3], [11, 6]], '#6cc46a'); break;
    case 'herbs':
      for (let i = 0; i < 5; i++) { L(c, 8, 13, 3 + i * 2.5, 5 + (i % 2) * 2, i % 2 ? '#57b85e' : '#3f9a55', 1); E(c, 3 + i * 2.5, 5 + (i % 2) * 2, 1.8, 1.5, i % 2 ? '#8edb7a' : '#6cc46a'); }
      R(c, 7, 11, 2, 3, '#c9a66b'); E(c, 8, 4, 2, 2, '#ffe08a'); break;
    case 'mushroom':
      R(c, 6, 8, 4, 6, '#c9e8ee'); R(c, 6, 8, 1, 6, '#f4fbfc'); E(c, 8, 7, 6, 4, '#4fd2e8'); E(c, 6, 6, 3, 2, '#a8f2ff'); R(c, 10, 6, 2, 2, '#e8fbff'); R(c, 4, 8, 2, 1, '#2f9ab8'); break;
    case 'stew':
      P(c, [[2, 8], [14, 8], [12, 13], [4, 13]], '#8a5a34'); P(c, [[3, 8], [13, 8], [12, 10], [4, 10]], '#e0a040'); E(c, 8, 8, 5, 2, '#ffb454'); R(c, 5, 7, 2, 1, '#74d68a'); R(c, 9, 7, 2, 1, '#ff7a4d'); R(c, 7, 6, 1, 2, '#fff4d6'); R(c, 4, 13, 8, 1, '#5a3b22');
      R(c, 5, 3, 1, 3, 'rgba(255,255,255,.45)'); R(c, 9, 2, 1, 3, 'rgba(255,255,255,.35)'); break;
    case 'seed_yuca': seeds(c, '#c99a5e', '#f0d090'); break;
    case 'seed_maiz': seeds(c, '#ffd24a', '#fff09a'); break;
    case 'seed_calabaza': seeds(c, '#ff9d3c', '#ffe08a'); break;
    case 'seed_hierba': seeds(c, '#57b85e', '#b6e88a'); break;
    case 'axe': tool(c, '#8a6038', '#9aa6a8', '#e0e8e8', 'axe'); break;
    case 'pick': tool(c, '#8a6038', '#8a979b', '#d6dedd', 'pick'); break;
    case 'knife': tool(c, '#8a6038', '#c4cdcb', '#ffffff', 'knife'); break;
    case 'shovel': tool(c, '#8a6038', '#9aa6a8', '#e0e8e8', 'shovel'); break;
    case 'hammer': tool(c, '#8a6038', '#9aa6a8', '#e0e8e8', 'hammer'); break;
    case 'fishing_rod':
      L(c, 3, 13, 12, 3, '#8a6038', 2); L(c, 12, 3, 13, 11, '#e8f0f0', 1); E(c, 13, 12, 1.5, 1.5, '#ff6a55'); R(c, 4, 11, 3, 2, '#c4cdcb'); break;
    case 'torch':
      L(c, 5, 14, 9, 8, '#8a6038', 2); R(c, 7, 6, 4, 3, '#c99a4e'); P(c, [[8, 6], [6, 3], [9, 1], [10, 4], [12, 2], [11, 6]], '#ff8a2e'); P(c, [[9, 6], [8, 4], [10, 3], [10, 6]], '#ffe08a'); break;
    case 'map_fragment':
      P(c, [[3, 4], [13, 3], [12, 12], [4, 13]], '#f0e2c0'); P(c, [[3, 4], [8, 5], [8, 12], [4, 13]], '#d9c79a'); L(c, 5, 7, 10, 6, '#b8a070', 1); L(c, 6, 10, 11, 9, '#b8a070', 1); L(c, 9, 6, 11, 9, '#e05a45', 1); L(c, 9, 9, 11, 6, '#e05a45', 1); break;
    case 'pearl':
      E(c, 8, 9, 5, 5, '#1d1a2e'); E(c, 7, 8, 4, 4, '#3a3558'); E(c, 6, 6, 2, 2, '#b59cff'); R(c, 5, 6, 1, 1, '#ffffff'); R(c, 9, 11, 2, 1, '#6a5aa0'); break;
    default:
      R(c, 4, 4, 8, 8, '#8a979b'); R(c, 5, 5, 6, 2, '#c4cdcb');
  }
}

const iconCache = new Map();
export function itemIconURL(id) {
  if (iconCache.has(id)) return iconCache.get(id);
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  drawItemIcon(c, id);
  const url = cv.toDataURL('image/png'); iconCache.set(id, url); return url;
}
export function itemIconImg(id, cls = '') { return `<img src="${itemIconURL(id)}" alt="" class="${cls}" draggable="false">`; }

export const HERO_LOOK = { skin: '#c98a5b', hair: '#3a2418', shirt: '#2c8c88', pants: '#3b3550', hat: null };

export function drawPortrait(c, look, size = 32) {
  c.clearRect(0, 0, size, size);
  const s = size / 32;
  c.save(); c.scale(s, s);
  const skin = look.skin || '#c98a5b', hair = look.hair || '#3a2418', shirt = look.shirt || '#b4542e', hat = look.hat || null;
  // hombros
  E(c, 16, 31, 13, 8, shirt); R(c, 6, 27, 20, 5, shirt); R(c, 6, 27, 20, 2, 'rgba(255,255,255,.16)'); R(c, 14, 26, 4, 6, 'rgba(0,0,0,.2)');
  // cuello
  R(c, 13, 22, 6, 5, skin); R(c, 13, 22, 6, 2, 'rgba(0,0,0,.15)');
  // cabeza
  R(c, 8, 7, 16, 17, skin); R(c, 8, 7, 16, 2, 'rgba(255,255,255,.16)'); R(c, 21, 8, 3, 15, 'rgba(0,0,0,.12)');
  // orejas
  R(c, 6, 14, 2, 4, skin); R(c, 24, 14, 2, 4, skin);
  // pelo / sombrero
  if (hat) {
    R(c, 5, 5, 22, 4, hat); R(c, 8, 1, 16, 6, hat); R(c, 8, 1, 16, 2, 'rgba(255,255,255,.25)'); R(c, 5, 8, 22, 2, 'rgba(0,0,0,.25)');
    R(c, 8, 9, 2, 5, hair); R(c, 22, 9, 2, 5, hair);
  } else {
    R(c, 7, 5, 18, 6, hair); R(c, 7, 8, 3, 8, hair); R(c, 22, 8, 3, 8, hair); R(c, 9, 5, 14, 2, 'rgba(255,255,255,.14)');
    R(c, 10, 10, 4, 2, hair); R(c, 18, 10, 4, 2, hair);
  }
  // ojos
  R(c, 11, 14, 3, 3, '#1c1410'); R(c, 18, 14, 3, 3, '#1c1410'); R(c, 11, 14, 1, 1, '#fff4d6'); R(c, 18, 14, 1, 1, '#fff4d6');
  // cejas
  R(c, 10, 12, 4, 1, hair); R(c, 18, 12, 4, 1, hair);
  // nariz y boca
  R(c, 15, 16, 2, 3, 'rgba(0,0,0,.14)'); R(c, 13, 21, 6, 1, '#7a4630'); R(c, 14, 22, 4, 1, 'rgba(255,255,255,.35)');
  // mejillas
  R(c, 9, 18, 3, 2, 'rgba(255,120,90,.3)'); R(c, 20, 18, 3, 2, 'rgba(255,120,90,.3)');
  c.restore();
}
const portraitCache = new Map();
export function portraitURL(look, key = '') {
  const k = key || JSON.stringify(look);
  if (portraitCache.has(k)) return portraitCache.get(k);
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32;
  drawPortrait(cv.getContext('2d'), look, 32);
  const url = cv.toDataURL('image/png'); portraitCache.set(k, url); return url;
}
export function portraitImg(look, key = '', cls = '') { return `<img src="${portraitURL(look, key)}" alt="" class="${cls}" draggable="false">`; }

const buildCache = new Map();
export function buildingPreviewURL(type) {
  if (buildCache.has(type)) return buildCache.get(type);
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  // suelo
  pxEllipse(c, 48, 84, 34, 9, 'rgba(6,20,32,.45)');
  c.save(); c.translate(48, 86); c.scale(1.18, 1.18);
  drawBuilding(c, type, 0, 0, { time: 0.6, cropInfo: type === 'parcela' ? { crop: 'yuca', stage: 2, mature: true, watered: true } : null, powered: true, water: 3 });
  c.restore();
  const url = cv.toDataURL('image/png'); buildCache.set(type, url); return url;
}
export function buildingPreviewImg(type, cls = '') { return `<img src="${buildingPreviewURL(type)}" alt="" class="${cls}" draggable="false">`; }

export function heroPortraitURL() { return portraitURL(HERO_LOOK, 'hero'); }
