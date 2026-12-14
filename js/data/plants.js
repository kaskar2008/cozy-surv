// Растения в low-poly: клумба с тюльпанами, ягодный куст, подсолнухи, лаванда.
// «Гранёные» формы (шары в 20 граней вместо 80, плоские лепестки) — треугольников в разы меньше, чем у шаров и стержней.
import { rgba, shadow, blob, frustum, line3, leaf, box, isSwap, KZ } from '../core/iso.js';
import { shade } from '../core/util.js';

export const hash = (a, b = 0) => { const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return h - Math.floor(h); };
export const rock = (c, x, y, z, rx, ry, col, seed) => blob(c, x, y, z, rx, ry, col, { detail: 0, rough: .18, seed });
export const gem = (c, x, y, z, r, col) => blob(c, x, y, z, r, r, col, { detail: 0, rough: 0 });
// треугольник по точкам [клетка x, клетка y, высота px]; один раз — материал двусторонний. Повёрнутая постройка меняет x и y местами
export const tri = (c, a, b, d, col) => {
  const V = (p) => (isSwap() ? c.V(p[1], p[0], p[2]) : c.V(p[0], p[1], p[2]));
  c.lit.tri(...V(a), ...V(b), ...V(d), rgba(col));
};

// цветок-диск, повёрнутый лицом к камере: n лепестков радиуса r (клетки), серединка r0
export function disc(c, x, y, z, r, r0, n, petal, core, tilt = .55, turn = 0) {
  const D = Math.SQRT1_2, up = Math.cos(tilt), back = Math.sin(tilt);
  // u — вбок (поперёк взгляда), v — вверх по диску с наклоном назад, f — наружу к камере
  const pt = (u, v, f) => [x + u * D - v * back * D + f * D * up, y - u * D - v * back * D + f * D * up, z + (v * up + f * back) * KZ];
  const at = (a, rr, f = 0) => pt(Math.cos(a) * rr, Math.sin(a) * rr, f);
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * 6.2832, w = 4.4 / n, f = i % 2 ? 0 : .006;   // лепестки шире промежутка: соседние заходят друг на друга
    tri(c, at(a - w, r0 * .8, f), at(a, r, f), at(a + w, r0 * .8, f), i % 2 ? petal : shade(petal, .1));
  }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; tri(c, pt(0, 0, .03), at(a, r0, .012), at(a + 1.0472, r0, .012), shade(core, i % 2 ? 0 : .08)); }
}

// ───────── клумба ─────────
export const BED = [['#f08ac0', '#ffffff'], ['#f5d34a', '#f08a4a'], ['#8aa8f0', '#f0a8e0'], ['#ff7a6a', '#ffe08a'], ['#c3a6ee', '#ffffff']];
export const pair = (b) => BED[(b.v || 0) % 5];

export function tulipBox(c, b, o) {
  shadow(c, .5, .5, .42, .14);
  box(c, .1, .22, 0, .8, .56, 9, '#9a6a44', { tex: 'planks' });
  for (const [x, y] of [[.08, .2], [.84, .2], [.08, .72], [.84, .72]]) box(c, x, y, 0, .08, .08, 11, '#7b5535');
  box(c, .14, .26, 8.4, .72, .48, 1, '#6a4a32');
  if (o.season === 3) { for (let i = 0; i < 5; i++) rock(c, .24 + i * .13, .5 + (i % 2) * .1 - .05, 10, 5, 2.4, '#f4f8fa', i); return; }
  const cols = pair(b);
  [[.24, .38], [.42, .36], [.6, .39], [.77, .37], [.3, .61], [.51, .63], [.71, .6]].forEach(([x, y], i) => {
    const h = 17 + hash(i, b.v) * 5, col = cols[i % 2];
    line3(c, [x, y, 9], [x, y, h], '#5da84e', 1.7);
    leaf(c, x, y, 9, i * 2.3, .1, .07, '#6fb85a', 8);
    frustum(c, x, y, h - 1, .022, .058, 4, col, { n: 6, rot: i });
    frustum(c, x, y, h + 3, .058, .03, 3.2, shade(col, .1), { n: 6, rot: i });
  });
}

// ───────── ягодный куст ─────────
export const BUSH = ['#80cf5c', '#62b24b', '#b3a43c', '#86ad90'];
const vv = (n) => (Math.floor((n.v % 15) / 3) - 2) * 0.025;   // чуть разная зелень у соседних кустов

// взрослый куст: 'full' — с ягодами (или белыми цветами), 'empty' — обобран
export function leafBush(c, n, o) {
  shadow(c, .5, .5, .4, .18);
  const a0 = (n.v % 13) * .5;
  if (o.season === 3) {   // зимой — голые ветки со снегом
    for (let i = 0; i < 9; i++) {
      const a = i * .7 + a0, h = 15 + hash(i, n.v) * 11, b0 = [.5 + Math.cos(a) * .04, .5 + Math.sin(a) * .04], b1 = [.5 + Math.cos(a) * .17, .5 + Math.sin(a) * .17];
      line3(c, [b0[0], b0[1], 0], [b1[0], b1[1], h * .6], '#8a5a34', 2.6);
      for (const d of [-.5, .5]) { const t = [b1[0] + Math.cos(a + d) * .1, b1[1] + Math.sin(a + d) * .1, h]; line3(c, [b1[0], b1[1], h * .6], t, '#8a5a34', 1.8); if (i % 2) gem(c, t[0], t[1], t[2] + 1, 2.4, '#f4f8fa'); }
    }
    return;
  }
  const col = shade(BUSH[o.season], vv(n));
  rock(c, .5, .5, 9, 11, 10, shade(col, -.14), n.v % 5);
  // три яруса широких листьев веером
  [[0, 4, .36, 22, 9], [1, 10, .3, 22, 8], [2, 17, .2, 18, 6]].forEach(([tier, z, len, H, num]) => {
    for (let i = 0; i < num; i++) {
      const a = a0 + i / num * 6.2832 + tier * .4 + (hash(i, tier) - .5) * .4;
      leaf(c, .5, .5, z, a, len + hash(i, tier + 3) * .06, .2, shade(col, tier * .07 + ((i % 2) ? -.04 : .02)), H * .6);
    }
  });
  if (n.st !== 'full') return;
  const kind = n.v % 3;
  for (let i = 0; i < 6; i++) {   // гроздья по три
    const a = i * 1.07 + n.v, r = .24 + (i % 2) * .08, x = .5 + Math.cos(a) * r, y = .5 + Math.sin(a) * r, z = 18 - (i % 2) * 5;
    for (let j = 0; j < 3; j++) {
      const bx = x + Math.cos(j * 2.1) * .035, by = y + Math.sin(j * 2.1) * .035, bz = z + (j === 2 ? 3 : 0);
      if (kind === 2) { gem(c, bx, by, bz, 2.8, '#ffffff'); gem(c, bx, by, bz + 2, 1.3, '#f5c42a'); }
      else gem(c, bx, by, bz, 2.8, kind === 0 ? '#d6384c' : '#4a5bd0');
    }
  }
}

// ───────── подсолнухи ─────────
export function sunflower(c, x, y, h, r, o, i) {
  const dry = o.season === 3;
  line3(c, [x, y, 0], [x, y, h - 2], dry ? '#9a8a6a' : '#5da84e', 2.8);
  for (const [k, z] of [[0, h * .3], [1, h * .55]]) leaf(c, x, y, z, i * 2.1 + k * 3, .2, .15, dry ? '#a0966e' : k ? '#6aae56' : '#5d9e4c', 9);
  if (dry) { disc(c, x, y, h - 4, r * .7, r * .5, 8, '#9a8a5a', '#5a4230', 1.1, i); return; }
  disc(c, x, y, h, r, r * .42, 12, '#ffd32e', '#6a4a2a', .62, i * .4);
}
export function bigSunflowers(c, b, o) {
  shadow(c, .5, .5, .36, .14);
  sunflower(c, .3, .46, 42, .3, o, 0);
  sunflower(c, .64, .34, 56, .33, o, 1);
  sunflower(c, .66, .7, 32, .26, o, 2);
}
// ───────── лаванда ─────────
// колосок — веретено из восьми граней на стебле-травинке: 9 треугольников вместо полусотни
function spike(c, x0, y0, z0, x, y, z, dry) {
  tri(c, [x0 - .014, y0 + .014, z0], [x0 + .014, y0 - .014, z0], [x, y, z], dry ? '#a0a08a' : '#7aa860');
  const col = dry ? ['#9a8a80', '#a89a8c'] : ['#8a68c8', '#a98ae4'], r = dry ? .022 : .04, mid = z + 3.5, top = [x, y, z + (dry ? 7 : 11)], low = [x, y, z - 1];
  const ring = [[x + r, y, mid], [x, y + r, mid], [x - r, y, mid], [x, y - r, mid]];
  for (let i = 0; i < 4; i++) { tri(c, ring[i], ring[(i + 1) % 4], top, col[1]); tri(c, ring[(i + 1) % 4], ring[i], low, col[0]); }
}
export function lavenderTuft(c, cx, cy, R, H, n, seed, dry) {
  rock(c, cx, cy, 4, R * 34, 6.5, dry ? '#a4a690' : '#86a878', seed);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed, r = R * Math.sqrt((i + .5) / n), dx = Math.cos(a) * r, dy = Math.sin(a) * r;
    spike(c, cx + dx * .4, cy + dy * .4, 4, cx + dx * 1.25, cy + dy * 1.25, H - r / R * H * .32 + hash(i, seed) * 3, dry);
  }
}
export function lavenderRows(c, b, o) {
  shadow(c, .5, .5, .4, .1);
  [[.27, .3], [.71, .31], [.49, .52], [.28, .73], [.72, .72]].forEach(([x, y], i) => lavenderTuft(c, x, y, .15, 16 + (i % 2) * 2, 7, i * 1.7, o.season === 3));
}
