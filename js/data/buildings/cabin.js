// Сруб из модулей Kenney Holiday (стена, дверь, окно, угол, скат крыши) — общий для хижины и бани. Площадь 3×3 клетки.
import { P, poly, wallRect, KZ } from '../../core/iso.js';
import { stamp, drawMesh, meshData } from '../../core/mesh.js';

const EDGE = .2, FAR = 3 - EDGE, K = (FAR - EDGE) / 3;   // отступ от края участка и размер модуля
export const HUT_WALL = K * KZ;                          // высота стен, px
const mid = (i) => EDGE + K * (i + .5);
// стороны по кругу: перед (+y), право (+x), зад, лево. at(i) — середина i-го модуля: выступающая стена модели смотрит наружу
const SIDES = [
  { yaw: 0, at: (i) => [mid(i), FAR - K / 2] },
  { yaw: Math.PI / 2, at: (i) => [FAR - K / 2, mid(2 - i)] },
  { yaw: Math.PI, at: (i) => [mid(2 - i), EDGE + K / 2] },
  { yaw: -Math.PI / 2, at: (i) => [EDGE + K / 2, mid(i)] },
];
const WINDOWS = [[0, 0], [0, 2], [1, 0], [1, 2]];       // [сторона, модуль]
const piece = (side, i, windows) => (side === 0 && i === 1 ? 'holiday/cabin-doorway' : windows && WINDOWS.some(([s, m]) => s === side && m === i) ? 'holiday/cabin-window-a' : 'holiday/cabin-wall');

// свет в окне: тёплая плашка чуть перед ставнями модели
const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)).concat(1);
export function hutGlow(c) {
  const col = lin('#ffd27a'), half = .16 * K, out = .72 * K, z0 = .47 * HUT_WALL, z1 = .78 * HUT_WALL;
  for (const [s, i] of WINDOWS) {
    const { yaw, at } = SIDES[s], [x, y] = at(i);
    const pt = (dx, z) => c.V(x + dx * Math.cos(yaw) + out * Math.sin(yaw), y - dx * Math.sin(yaw) + out * Math.cos(yaw), z);
    const q = [pt(-half, z0), pt(half, z0), pt(half, z1), pt(-half, z1)];
    c.emi.tri(...q[0], ...q[1], ...q[2], col); c.emi.tri(...q[0], ...q[2], ...q[3], col);
  }
}

export function hut(c, { windows = false, rise = .85 } = {}) {
  SIDES.forEach(({ yaw, at }, side) => {
    for (let i = 0; i < 3; i++) stamp(c, piece(side, i, windows), { at: at(i), k: K, yaw, origin: true });
    stamp(c, 'holiday/cabin-corner', { at: at(0), k: K, yaw, origin: true });
  });
  // крыша: два ската от конька вдоль x. У модели конёк на x = −0.5, свес уходит в +x
  const roof = meshData('holiday/cabin-roof'), RUN = 1.7, sx = RUN / (roof.max[0] + .5), len = 3.2 / (roof.max[2] - roof.min[2]);
  for (const [yaw] of [[-Math.PI / 2], [Math.PI / 2]]) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    drawMesh(c, 'holiday/cabin-roof', (mx, my, mz) => {
      const dx = (mx + .5) * sx, dz = mz * len;
      return [1.5 + dx * cs + dz * sn, 1.5 - dx * sn + dz * cs, HUT_WALL + my * rise * KZ];
    });
  }
  // фронтоны над боковыми стенами
  for (const x of [EDGE + .06, FAR - .06]) poly(c, [P(x, EDGE, HUT_WALL), P(x, FAR, HUT_WALL), P(x, 1.5, HUT_WALL + rise * KZ)], '#cc7854');
}
