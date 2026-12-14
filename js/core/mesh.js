// Готовые модели из паков (js/data/meshes.js) в той же «кисти», что и процедурные: треугольники пишутся в буферы Builder,
// поэтому инстансинг, призрак постройки, анимация стройки и контур работают без отдельного кода.
import { MESHES } from '../data/meshes.js';
import { rgba, isSwap, KZ } from './iso.js';

const bytes = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
const cache = new Map();
export function meshData(id) {
  let m = cache.get(id);
  if (m) return m;
  const src = MESHES[id];
  if (!src) throw new Error('нет модели ' + id);
  const q = new Int16Array(bytes(src.v).buffer);
  const pos = Float32Array.from(q, (v) => v * src.step);
  m = { pos, idx: new Uint16Array(bytes(src.i).buffer), col: new Uint16Array(bytes(src.c).buffer), colors: src.colors, parts: src.parts, min: src.min, max: src.max };
  cache.set(id, m);
  return m;
}

// Записать модель в буфер. xf(x, y, z) — точка модели -> [клетка x, клетка y, высота px].
// part — только одна подвижная часть; paint(цвет) — перекрасить (null — пропустить треугольник); to: 'emi' — светящееся
export function drawMesh(c, id, xf, { part, paint, to } = {}) {
  const m = meshData(id), buf = to === 'emi' ? c.emi : c.lit, sw = isSwap();
  const from = part ? m.parts[part]?.at : 0, n = part ? m.parts[part]?.n : m.col.length;
  if (from === undefined) return;
  const done = new Array(m.pos.length / 3);   // вершины общие у соседних треугольников — считаем каждую один раз
  const vert = (i) => {
    let p = done[i];
    if (!p) { const q = xf(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]); p = done[i] = sw ? c.V(q[1], q[0], q[2]) : c.V(q[0], q[1], q[2]); }
    return p;
  };
  const cols = m.colors.map((s) => { const k = paint ? paint(s) : s; return k && rgba(k); });
  for (let t = from; t < from + n; t++) {
    const col = cols[m.col[t]];
    if (!col) continue;
    const a = vert(m.idx[t * 3]), b = vert(m.idx[t * 3 + 1]), d = vert(m.idx[t * 3 + 2]);
    buf.tri(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], col);
  }
}

// Поставить модель на землю: at — клетка под серединой основания, z — подъём (px), k — масштаб (единиц мира на единицу модели),
// s — растяжение по осям модели, yaw — поворот вокруг вертикали. origin: серединой считать начало координат модели (для модулей стен)
export function place(id, { at, z = 0, k = 1, s = [1, 1, 1], yaw = 0, origin = false } = {}) {
  const { min, max } = meshData(id);
  const ax = origin ? 0 : (min[0] + max[0]) / 2, ay = origin ? 0 : min[1], az = origin ? 0 : (min[2] + max[2]) / 2;
  const cs = Math.cos(yaw), sn = Math.sin(yaw), kx = k * s[0], ky = k * s[1] * KZ, kz = k * s[2];
  return (x, y, zz) => {
    const dx = (x - ax) * kx, dz = (zz - az) * kz;
    return [at[0] + dx * cs + dz * sn, at[1] - dx * sn + dz * cs, z + (y - ay) * ky];
  };
}
export const stamp = (c, id, o) => drawMesh(c, id, place(id, o), o);
