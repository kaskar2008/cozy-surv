// Модели из паков (Kenney, KayKit — всё CC0) -> js/data/meshes.js: треугольники с плоским цветом, без текстур.
// Игра рисует их той же «кистью», что и свои постройки, поэтому GLB и загрузчик в сборку не попадают.
// Запуск: node tools/convert-models.mjs   (исходные .glb лежат в models-demo/, в репозиторий они не входят)
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// ───────── что берём ─────────
// перекраска Nature Kit: родные бирюза и персик не ложатся в палитру игры
const NATURE = { leafsGreen: '#6fb24e', leafsFall: '#b98557', woodBark: '#7b5535', wood: '#9a6a44', stone: '#b4b2ad', stoneDark: '#8d8a85', colorRed: '#d9694f', _defaultMat: '#c9c4b8' };
const MODELS = [
  'nature/tent_detailedOpen', 'nature/tree_oak', 'nature/path_stone', 'nature/canoe',
  'holiday/cabin-wall', 'holiday/cabin-doorway', 'holiday/cabin-window-a', 'holiday/cabin-corner', 'holiday/cabin-roof', 'holiday/bench', 'holiday/snowman',
  'town/chimney', 'town/windmill', 'town/lantern', 'town/fence', 'town/fence-gate',
  'survival/campfire-fishing-stand', 'survival/box', 'survival/floor-hole', 'survival/workbench', 'survival/floor', 'survival/signpost-single',
  'pets/animal-cat', 'pets/animal-dog', 'kaykit/Rogue_Hooded',
];
// на какие подвижные части делим; всё, что не названо, идёт в 'main'
const PARTS = {
  'nature/tree_oak': (node, mat) => (mat === 'leafsGreen' ? 'leaves' : 'main'),
  'pets/animal-cat': petPart, 'pets/animal-dog': petPart,
  'kaykit/Rogue_Hooded': (node) => {
    const m = node.replace('RogueHooded_', '');
    return { ArmLeft: 'armL', ArmRight: 'armR', LegLeft: 'legL', LegRight: 'legR', Head: 'head', Mask: 'head' }[m] || 'main';
  },
};
function petPart(node) {
  const leg = /^leg-(back|front)-(left|right)$/.exec(node);
  return leg ? `leg_${leg[1]}_${leg[2]}` : node === 'tail' ? 'tail' : 'main';
}
// вокруг чего часть вращается: имя узла, чьё начало координат — шарнир
const PIVOTS = {
  'pets/animal-cat': petPivots(), 'pets/animal-dog': petPivots(),
  'kaykit/Rogue_Hooded': { armL: 'upperarm.l', armR: 'upperarm.r', legL: 'upperleg.l', legR: 'upperleg.r', head: 'head' },
};
function petPivots() { return { tail: 'tail', leg_back_left: 'leg-back-left', leg_back_right: 'leg-back-right', leg_front_left: 'leg-front-left', leg_front_right: 'leg-front-right' }; }

// ───────── PNG (8 бит, без чересстрочности) ─────────
function png(buf) {
  let off = 8, w = 0, h = 0, type = 0, plte = null;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), kind = buf.toString('ascii', off + 4, off + 8), data = buf.subarray(off + 8, off + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9]; if (data[8] !== 8 || data[12]) throw new Error('PNG: только 8 бит без interlace'); }
    if (kind === 'PLTE') plte = data;
    if (kind === 'IDAT') idat.push(data);
    off += len + 12;
  }
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], raw = inflateSync(Buffer.concat(idat)), line = w * bpp, px = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const v = raw[y * (line + 1) + 1 + x], a = x >= bpp ? px[y * line + x - bpp] : 0, b = y ? px[(y - 1) * line + x] : 0, c = y && x >= bpp ? px[(y - 1) * line + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[y * line + x] = v + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    }
  }
  return (u, v) => {
    const x = Math.min(w - 1, Math.floor((u - Math.floor(u)) * w)), y = Math.min(h - 1, Math.floor((v - Math.floor(v)) * h)), i = y * line + x * bpp;
    if (type === 3) return [plte[px[i] * 3], plte[px[i] * 3 + 1], plte[px[i] * 3 + 2]];
    return type === 0 || type === 4 ? [px[i], px[i], px[i]] : [px[i], px[i + 1], px[i + 2]];
  };
}

// ───────── GLB ─────────
const mul = (a, b) => { const r = new Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return r; };
function local(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const apply = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const hex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');

function read(id) {
  const file = join(root, 'models-demo', id + '.glb'), b = readFileSync(file);
  const n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n, 28 + n + b.readUInt32LE(20 + n));
  const view = (i) => { const v = g.bufferViews[i]; return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); };
  const accessor = (i) => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [bytes, get] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
    const stride = v.byteStride || bytes * size, data = view(a.bufferView), off = a.byteOffset || 0;
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: size }, (_, c) => data[get](off + k * stride + c * bytes)));
  };
  const images = (g.images || []).map((im) => png(im.uri ? readFileSync(join(dirname(file), decodeURIComponent(im.uri))) : view(im.bufferView)));

  const tris = [], origins = {};
  const walk = (i, parent) => {
    const node = g.nodes[i], world = mul(parent, local(node));
    origins[node.name] = [world[12], world[13], world[14]];
    if (node.mesh !== undefined) for (const prim of g.meshes[node.mesh].primitives) {
      const skinned = node.skin !== undefined;   // у скелетной модели вершины уже в позе привязки
      const pos = accessor(prim.attributes.POSITION).map((p) => (skinned ? p : apply(world, p)));
      const mat = g.materials[prim.material], pbr = mat.pbrMetallicRoughness || {}, tex = pbr.baseColorTexture;
      const uv = tex ? accessor(prim.attributes.TEXCOORD_0) : null, tt = tex?.extensions?.KHR_texture_transform || {};
      const sample = tex ? images[g.textures[tex.index].source] : null;
      const factor = (pbr.baseColorFactor || [1, 1, 1, 1]).slice(0, 3).map(srgb);
      const idx = prim.indices === undefined ? pos.map((_, k) => k) : accessor(prim.indices).map((v) => v[0]);
      for (let k = 0; k < idx.length; k += 3) {
        const t = [idx[k], idx[k + 1], idx[k + 2]];
        let color;
        if (id.startsWith('nature/')) color = NATURE[mat.name] || hex(factor);
        else if (sample) {
          const c = [0, 1].map((a) => (uv[t[0]][a] + uv[t[1]][a] + uv[t[2]][a]) / 3 * (tt.scale?.[a] ?? 1) + (tt.offset?.[a] ?? 0));
          color = hex(sample(c[0], c[1]).map((v) => Math.min(255, Math.round(v / 6) * 6)));   // чуть округляем: меньше палитра
        } else color = hex(factor);
        const part = PARTS[id]?.(node.name, mat.name) || 'main';
        tris.push({ part, color, v: t.map((j) => pos[j]) });
      }
    }
    (node.children || []).forEach((c) => walk(c, world));
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  g.scenes[g.scene || 0].nodes.forEach((i) => walk(i, I));
  return { tris, origins };
}

// ───────── упаковка ─────────
const b64 = (arr) => Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength).toString('base64');
const round = (v) => +v.toFixed(4);
function pack(id) {
  const { tris, origins } = read(id);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of tris) for (const p of t.v) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
  const step = Math.max(...hi.map((v, a) => Math.max(Math.abs(v), Math.abs(lo[a])))) / 32000;
  const colors = [], verts = [], seen = new Map(), parts = {};
  const names = [...new Set(tris.map((t) => t.part))];
  const index = [], paint = [];
  for (const name of names) {
    const start = paint.length;
    for (const t of tris) {
      if (t.part !== name) continue;
      for (const p of t.v) {
        const q = p.map((v) => Math.round(v / step)), key = q.join();
        if (!seen.has(key)) { seen.set(key, verts.length / 3); verts.push(...q); }
        index.push(seen.get(key));
      }
      let c = colors.indexOf(t.color); if (c < 0) c = colors.push(t.color) - 1;
      paint.push(c);
    }
    const pivot = origins[PIVOTS[id]?.[name]];
    parts[name] = { at: start, n: paint.length - start, ...(pivot && { pivot: pivot.map(round) }) };
  }
  if (verts.length / 3 > 65535 || colors.length > 65535) throw new Error(id + ': не помещается в Uint16');
  return { step, min: lo.map(round), max: hi.map(round), colors, parts, v: b64(Int16Array.from(verts)), i: b64(Uint16Array.from(index)), c: b64(Uint16Array.from(paint)) };
}

const out = MODELS.map((id) => {
  const m = pack(id), n = Object.values(m.parts).reduce((s, p) => s + p.n, 0);
  console.log(id.padEnd(34), String(n).padStart(5), '△', String(m.colors.length).padStart(3), 'цв.', Object.keys(m.parts).join(' '));
  return `  '${id}': ${JSON.stringify(m)},`;
});
const text = `// Сгенерировано tools/convert-models.mjs — руками не править.
// Модели: Kenney (kenney.nl: Nature, Holiday, Fantasy Town, Survival Kit, Cube Pets) и KayKit Adventurers (kaylousberg.com). Лицензия CC0.
export const MESHES = {
${out.join('\n')}
};
`;
writeFileSync(join(root, 'js/data/meshes.js'), text);
console.log('js/data/meshes.js', (text.length / 1024).toFixed(0), 'КБ');
