// Варианты растений на выбор для models.html. Выбранные (тюльпаны, лиственный куст, три крупных, пять кустиков)
// живут в игре — js/data/plants.js; здесь остальные, чтобы на странице было с чем сравнить.
import { shadow, line3, leaf, box, plane } from '../core/iso.js';
import { shade } from '../core/util.js';
import { hash, rock, gem, disc, pair, BUSH, sunflower, lavenderTuft, tulipBox, leafBush, bigSunflowers, lavenderRows } from '../data/plants.js';

function daisyRing(c, b, o) {
  shadow(c, .5, .5, .44, .12);
  plane(c, 0, (g) => { g.fillStyle = '#6a4a32'; g.beginPath(); g.ellipse(.5, .5, .38, .38, 0, 0, 7); g.fill(); });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; rock(c, .5 + Math.cos(a) * .39, .5 + Math.sin(a) * .39, 3, 6 + hash(i) * 1.6, 4, shade('#b4b2ad', (hash(i, 2) - .5) * .16), i); }
  if (o.season === 3) { rock(c, .5, .5, 4, 14, 4, '#f4f8fa', 3); return; }
  const cols = pair(b);
  [[.5, .5, 17], [.34, .38, 12], [.66, .36, 13], [.35, .65, 11], [.66, .65, 12]].forEach(([x, y, h], i) => {
    for (let k = 0; k < 3; k++) leaf(c, x, y, 0, k * 2.1 + i, .13, .08, k % 2 ? '#62ad4c' : '#75bd58', 9);
    line3(c, [x, y, 0], [x, y, h], '#5da84e', 1.6);
    disc(c, x, y, h, .14, .05, 8, cols[i % 2], '#f5b02a', .95, i);
  });
}

// ───────── ягодный куст ─────────
const berryCol = (n) => ((n.v || 0) % 3 === 0 ? '#d6384c' : (n.v % 3 === 1 ? '#4a5bd0' : '#e8823a'));
function twigs(c, n) {
  for (let i = 0; i < 8; i++) {
    const a = i * .8 + n.v, h = 16 + hash(i, n.v) * 10, m = [.5 + Math.cos(a) * .15, .5 + Math.sin(a) * .15, h * .6];
    line3(c, [.5, .5, 0], m, '#8a5a34', 2.4);
    line3(c, m, [.5 + Math.cos(a + .4) * .27, .5 + Math.sin(a + .4) * .27, h], '#8a5a34', 1.6);
    if (i % 2) gem(c, m[0], m[1], m[2] + 1, 2.6, '#f4f8fa');
  }
}

function facetBush(c, n, o) {
  shadow(c, .5, .5, .36, .18);
  if (o.season === 3) return twigs(c, n);
  const col = BUSH[o.season], balls = [[.5, .5, 15, 15], [.29, .57, 10, 10], [.7, .44, 11, 11], [.56, .7, 9, 9], [.42, .32, 10, 9.5]];
  balls.forEach(([x, y, z, r], i) => rock(c, x, y, z, r, r * .9, shade(col, (z - 11) / 60 + (i % 2) * .035 - .02), i + (n.v % 7)));
  if (n.st !== 'full') return;
  balls.forEach(([x, y, z, r], i) => {
    for (let j = 0; j < (i ? 2 : 5); j++) {
      const a = .2 + hash(i * 7 + j, n.v) * 1.9 - .5, e = .1 + hash(i + j, n.v + 1) * 1.0, R = r / 45.25 * Math.cos(e) * 1.02;
      gem(c, x + Math.cos(a) * R, y + Math.sin(a) * R, z + Math.sin(e) * r * .9, 3.2, berryCol(n));
    }
  });
}

function fenceSunflowers(c, b, o) {
  shadow(c, .5, .5, .42, .14);
  // низкий плетень сзади
  for (let i = 0; i < 5; i++) box(c, .1 + i * .19, .14, 0, .05, .05, 17 + (i % 2) * 3, '#8a6440');
  for (const z of [5, 12]) line3(c, [.1, .165, z], [.91, .165, z], '#a9774a', 2.6);
  [[.18, .4, 36], [.45, .32, 46], [.74, .38, 38], [.34, .66, 24], [.72, .68, 27]].forEach(([x, y, h], i) => sunflower(c, x, y, h, i > 2 ? .19 : .23, o, i));
}

function lavenderBush(c, b, o) {
  shadow(c, .5, .5, .4, .14);
  lavenderTuft(c, .5, .5, .33, 24, 24, 1, o.season === 3);
}
export const VARIANTS = {
  flower_bed: [{ name: 'тюльпаны в ящике', draw: tulipBox }, { name: 'ромашки в камнях', draw: daisyRing }],
  bush_sapling: [{ name: 'гранёный куст', draw: facetBush }, { name: 'лиственный куст', draw: leafBush }],
  sunflowers: [{ name: 'три крупных', draw: bigSunflowers }, { name: 'у плетня', draw: fenceSunflowers }],
  lavender: [{ name: 'пышный куст', draw: lavenderBush }, { name: 'пять кустиков', draw: lavenderRows }],
};
