// Страница сравнения (только для разработки, в сборку не входит): наши процедурные модели рядом с моделями из паков,
// под той же камерой и тем же светом, что в игре.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BDEF } from '../data/buildings/index.js';
import { NDEF } from '../data/nodes.js';
import { getModel, geoFrom, MAT } from '../render/models.js';
import { Builder, hz } from '../core/iso.js';
import { buildPlayer, buildTraveler, buildPet } from '../render/entities.js';
import { ROWS, ACTORS, ACTIONS, KAYKIT_ANIMS } from './modelsData.js';
import { VARIANTS } from './plantVariants.js';

const W = 260, H = 210, DPR = Math.min(2, devicePixelRatio || 1), EL = Math.PI / 6;
const SEASON = { season: 1, dusk: false };
let az = Math.PI / 4, action = 'idle';
const cells = [];

// ───────── один WebGL-контекст на все карточки ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(DPR); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 100);
const sun = new THREE.DirectionalLight('#fff0d2', 1.8);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 60 });
sun.position.set(-7, 11, 3);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#9ccb6b' }));
ground.receiveShadow = true; ground.position.y = -0.005;
scene.add(new THREE.HemisphereLight('#fff4de', '#cdc4a6', 1.9), sun, sun.target, ground);

function draw(cell) {
  const r = cell.view.r, dir = new THREE.Vector3(Math.cos(EL) * Math.sin(az), Math.sin(EL), Math.cos(EL) * Math.cos(az));
  const hw = r, hh = r * H / W;
  Object.assign(camera, { left: -hw, right: hw, top: hh, bottom: -hh }); camera.updateProjectionMatrix();
  camera.position.set(0, cell.view.y, 0).addScaledVector(dir, 20); camera.lookAt(0, cell.view.y, 0);
  scene.add(cell.root);
  renderer.render(scene, camera);
  scene.remove(cell.root);
  const c = cell.ctx; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.drawImage(renderer.domElement, 0, 0);
}

// ───────── загрузка моделей паков ─────────
const loader = new GLTFLoader(), files = new Map();
const load = (id) => { if (!files.has(id)) files.set(id, loader.loadAsync(`models-demo/${id}.glb`)); return files.get(id); };
const trisOf = (root) => { let t = 0; root.traverse((m) => { if (m.isMesh) { const g = m.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return t; };

// модель из файла: материалы игры (Lambert) с родной текстурой или цветом
async function instance(id, stone) {
  const gltf = await load(id), root = cloneSkinned(gltf.scene);
  root.traverse((m) => {
    if (!m.isMesh) return;
    const to = (s) => new THREE.MeshLambertMaterial({ map: stone ? null : s.map, color: stone ? '#a9a9b2' : s.color, vertexColors: !!m.geometry.attributes.color, side: s.side });
    m.material = Array.isArray(m.material) ? m.material.map(to) : to(m.material);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  });
  return { root, clips: gltf.animations };
}
const sizeOf = (obj) => { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj); };

// ───────── наши модели ─────────
function ourBuilding(id, p) {
  const def = BDEF[id];
  let model;
  if (def.plantNode && NDEF[def.plantNode.t]) {
    const nd = NDEF[def.plantNode.t];
    model = getModel(`cmp|${id}`, 1, 1, nd.h, (c) => nd.draw(c, { t: def.plantNode.t, st: 'full', v: 7, fruit: true }, SEASON));
  } else {
    const [w, d] = p.lvl ? def.home.levels[p.lvl - 1].size : def.size || [1, 1];
    const b = { id: 1, t: id, x: 0, y: 0, rot: 0, cw: w, cd: d, w, d, lvl: p.lvl || 1, v: 7, nb: [], mask: p.mask || 0, st: {} };
    if (def.crops) b.st.plots = Array.from({ length: def.plotCount || 1 }, () => ({ crop: null, prog: 0, moist: 0.4, fert: 0 }));
    model = getModel(`cmp|${id}|${p.lvl || 1}`, w, d, def.h, (c) => def.draw(c, b, SEASON));
  }
  const root = new THREE.Group(), solid = new THREE.Box3();
  let tris = 0;
  for (const part of model.parts) {
    const m = new THREE.Mesh(part.geo, part.mat); m.renderOrder = part.order || 0;
    m.castShadow = part.mat === MAT.lit; m.receiveShadow = part.mat !== MAT.emi;
    root.add(m);
    if (part.mat.map || part.shd) continue;
    part.geo.computeBoundingBox(); solid.union(part.geo.boundingBox); tris += part.geo.attributes.position.count / 3;
  }
  if (solid.isEmpty()) { const [w, d] = def.size || [1, 1]; solid.set(new THREE.Vector3(0, 0, 0), new THREE.Vector3(w, hz(4), d)); }
  const c = solid.getCenter(new THREE.Vector3());
  root.position.set(-c.x, 0, -c.z);
  const holder = new THREE.Group(); holder.add(root);
  return { root: holder, tris, size: solid.getSize(new THREE.Vector3()), foot: def.size || [1, 1], name: def.name };
}

// наш новый вариант растения (не из пака): масштаб игровой, ничего не подгоняем
function ownModel(id, i) {
  const model = getModel(`var|${id}|${i}`, 1, 1, 70, (c) => VARIANTS[id][i].draw(c, { id: 1, v: 7, st: 'full' }, SEASON));
  const root = new THREE.Group(), inner = new THREE.Group(), solid = new THREE.Box3();
  let tris = 0;
  for (const part of model.parts) {
    const m = new THREE.Mesh(part.geo, part.mat); m.renderOrder = part.order || 0;
    m.castShadow = part.mat === MAT.lit; m.receiveShadow = part.mat !== MAT.emi;
    inner.add(m);
    if (part.mat.map || part.shd) continue;
    part.geo.computeBoundingBox(); solid.union(part.geo.boundingBox); tris += part.geo.attributes.position.count / 3;
  }
  inner.position.set(-.5, 0, -.5); root.add(inner);
  const size = solid.getSize(new THREE.Vector3());
  return { root, tris, width: Math.max(size.x, size.z) * 1.3, height: size.y };
}

// вариант из пака, подогнанный под размер нашей постройки
async function packBuilding(spec, ours, p) {
  const parts = await Promise.all(spec.split('+').map((id) => instance(id, p.stone && id.startsWith('pets/'))));
  const boxes = parts.map((x) => sizeOf(x.root)), sizes = boxes.map((b) => b.getSize(new THREE.Vector3()));
  const mxz = Math.max(...sizes.map((s) => Math.max(s.x, s.z))), mh = Math.max(...sizes.map((s) => s.y));
  const oxz = Math.max(ours.size.x, ours.size.z);
  let k = Math.min(oxz / mxz, ours.size.y > 0.15 ? ours.size.y / mh : Infinity);
  if (p.fit === 'tile') k = Math.max(...ours.foot) / mxz;
  const root = new THREE.Group(), gap = 0.15;
  let x = 0;
  parts.forEach((part, i) => {
    const holder = new THREE.Group(), c = boxes[i].getCenter(new THREE.Vector3());
    part.root.position.set(-c.x, -boxes[i].min.y, -c.z);
    holder.add(part.root); holder.scale.setScalar(k);
    // детали раскладываются по горизонтали экрана
    const half = Math.max(sizes[i].x, sizes[i].z) * k / 2;
    holder.userData.at = x + half; x += half * 2 + gap;
    root.add(holder);
  });
  for (const h of root.children) h.userData.at -= (x - gap) / 2;
  return { root, tris: parts.reduce((s, q) => s + trisOf(q.root), 0), width: x - gap, height: mh * k };
}
const spread = (cell) => { for (const h of cell.root.children) if (h.userData.at !== undefined) h.position.set(Math.cos(az) * h.userData.at, 0, -Math.sin(az) * h.userData.at); };

// ───────── разметка ─────────
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
function card(title) {
  const node = el('div', 'card'), cv = el('canvas'), head = el('div', 'head', title), info = el('div', 'info'), tools = el('div', 'tools');
  cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  node.append(head, cv, info, tools);
  return { node, cv, ctx: cv.getContext('2d'), head, info, tools, root: new THREE.Group(), view: { r: 1, y: 0 }, visible: false };
}
const badge = (cell, tris, max) => {
  cell.info.textContent = '';
  cell.info.append(el('b', tris <= max ? 'ok' : 'bad', `${Math.round(tris)} △`), el('span', '', tris <= max ? ' в бюджете' : ` при потолке ${max}`));
};
const empty = (row, text) => { const node = el('div', 'card empty', text); row.append(node); return node; };

// ───────── отметки «что взять» ─────────
const status = document.getElementById('status'), total = ACTORS.length + ROWS.length;
let choice = {}, saving = Promise.resolve(), loadedChoice = false;
try { const res = await fetch('__models-choice'); if (res.ok) { choice = await res.json(); loadedChoice = true; } } catch { /* без dev-сервера отметки не читаются */ }
const report = (text, bad) => { status.textContent = `Отмечено ${Object.keys(choice).length} из ${total}${text ? ' · ' + text : ''}`; status.className = bad ? 'bad' : ''; };
report(loadedChoice ? '' : 'сохранение недоступно', !loadedChoice);
function save() {
  if (!loadedChoice) return report('сохранение недоступно', true);
  const body = JSON.stringify(choice);
  saving = saving.then(async () => {
    const res = await fetch('__models-choice', { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    if (!res.ok) throw new Error(res.status);
    report('сохранено');
  }).catch(() => report('не сохранилось', true));
}
const picks = new Map();   // ключ строки → галочки этой строки
function syncRow(key) {
  for (const x of picks.get(key)) { x.input.checked = choice[key]?.variant === x.variant; x.node.classList.toggle('taken', x.input.checked); }
}
// одна отметка на строку: variant — 'ours' | 'A' | 'B', model() — что именно выбрано
function addPick(node, key, name, variant, model) {
  const label = el('label', 'take'), input = el('input');
  input.type = 'checkbox';
  label.append(input, variant === 'ours' ? ' оставить нашу' : ' взять этот вариант');
  node.append(label);
  if (!picks.has(key)) picks.set(key, []);
  picks.get(key).push({ input, node, variant });
  input.onchange = () => {
    if (input.checked) choice[key] = { name, variant, model: model() }; else delete choice[key];
    syncRow(key); report(); save();
  };
  syncRow(key);
}
const watcher = new IntersectionObserver((list) => { for (const e of list) { const c = e.target.cell; c.visible = e.isIntersecting; if (c.visible && c.ready) draw(c); } }, { rootMargin: '200px' });
const register = (cell) => { cells.push(cell); cell.node.cell = cell; watcher.observe(cell.node); };

async function buildRow(holder, [, id, a, b, p = {}]) {
  const row = el('div', 'row'), ours = ourBuilding(id, p);
  const title = p.lvl ? BDEF[id].home.levels[p.lvl - 1].name : ours.name;
  row.append(el('div', 'name', title));
  holder.append(row);
  const key = p.lvl ? `${id}:${p.lvl}` : id;
  const max = p.max || 700, made = [];
  const first = card('Сейчас'); first.root = ours.root; badge(first, ours.tris, max); row.append(first.node);
  addPick(first.node, key, title, 'ours', () => null);
  made.push({ cell: first, width: Math.max(ours.size.x, ours.size.z) * 1.3, height: ours.size.y });
  for (const [letter, spec] of [['A', a], ['B', b]]) {
    if (!spec) { empty(row, letter === 'B' ? 'второго варианта в скачанных паках нет' : 'нет варианта'); continue; }
    const own = spec.startsWith('own/') ? Number(spec.slice(4)) : null;
    const cell = card(`${letter} · ${own === null ? spec.split('+').join(' + ') : VARIANTS[id][own].name}`);
    row.append(cell.node);
    try {
      const m = own === null ? await packBuilding(spec, ours, p) : ownModel(id, own);
      cell.root = m.root; badge(cell, m.tris, max);
      if (p.parts) cell.tools.textContent = 'детали рядом, постройку нужно собирать';
      if (p.note) cell.tools.textContent = p.note;
      made.push({ cell, width: m.width, height: m.height });
      addPick(cell.node, key, title, letter, () => (own === null ? spec : `own/${VARIANTS[id][own].draw.name}`));
    } catch (e) { cell.info.textContent = 'не загрузилась: ' + e.message; }
  }
  // общий масштаб в строке — сравнение честное
  const r = Math.max(0.55, ...made.map((m) => m.width * 0.62), ...made.map((m) => m.height * 0.95)), y = Math.max(...made.map((m) => m.height)) / 2;
  for (const { cell } of made) { cell.view = { r, y }; cell.ready = true; spread(cell); register(cell); }
}

// ───────── персонажи ─────────
function ourActor(kind) {
  const holder = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), MAT.lit);
  mesh.castShadow = true; mesh.frustumCulled = false; holder.add(mesh);
  const update = (t) => {
    const b = new Builder(1, 1, 40); b.dyn = true;
    const a = ACTIONS[action], e = { x: 0, y: 0, moving: !!a.moving, fx: a.fx, outfit: { shirt: 0, hat: 0 }, workT: t, kind };
    // лицом к камере, чуть боком
    const pose = { x: 0, y: 0, ang: Math.PI / 2 - az - 0.35 };
    if (kind === 'player') buildPlayer(b, e, t, pose);
    else if (kind === 'traveler') buildTraveler(b, { ...e, sit: a.fx === 'sit' }, t, pose);
    else buildPet(b, e, t, pose);
    mesh.geometry.dispose(); mesh.geometry = geoFrom(b.lit);
    return b.lit.n / 3;
  };
  const tris = update(0);
  mesh.geometry.computeBoundingBox();
  return { root: holder, update, tris, height: mesh.geometry.boundingBox.getSize(new THREE.Vector3()).y };
}

let kayClips;
const kaykitClips = () => (kayClips ||= Promise.all(KAYKIT_ANIMS.map(load)).then((l) => l.flatMap((g) => g.animations)));

async function actorModel(cell, id, height, max) {
  const inst = await instance(id), clips = id.startsWith('kaykit/') ? await kaykitClips() : inst.clips;
  cell.mixer = new THREE.AnimationMixer(inst.root);
  // рост меряем по вершинам в позе «стоит»: у скелетных моделей рамка в позе привязки врёт
  const stand = clips.find((c) => ACTIONS.idle.clips.includes(c.name));
  if (stand) { cell.mixer.clipAction(stand).play(); cell.mixer.update(0); }
  inst.root.updateMatrixWorld(true);
  inst.root.traverse((m) => m.isSkinnedMesh && m.skeleton.update());
  const box = new THREE.Box3().setFromObject(inst.root, true), size = box.getSize(new THREE.Vector3()), k = height / size.y;
  inst.root.position.y = -box.min.y;
  const holder = new THREE.Group(); holder.add(inst.root); holder.scale.setScalar(k);
  cell.root = new THREE.Group(); cell.root.add(holder);
  const sel = el('select');
  for (const c of clips) sel.append(new Option(c.name, c.name));
  const play = (name) => {
    const clip = clips.find((c) => c.name === name); if (!clip) return false;
    cell.mixer.stopAllAction(); cell.mixer.clipAction(clip).play(); sel.value = name; return true;
  };
  const note = el('span', 'note');
  cell.setAction = () => {
    const found = ACTIONS[action].clips.find(play);
    if (!found) play(ACTIONS.idle.clips.find((n) => clips.some((c) => c.name === n)));
    note.textContent = found ? '' : 'такого клипа нет';
  };
  sel.onchange = () => { play(sel.value); note.textContent = ''; };
  cell.tools.textContent = ''; cell.tools.append(el('span', '', `${clips.length} клипов: `), sel, note);
  cell.setAction();
  cell.update = (t, dt) => { cell.mixer.update(dt); holder.rotation.y = az - 0.35; };
  badge(cell, trisOf(inst.root), max);
}

async function buildActor(holder, a) {
  const row = el('div', 'row'); row.append(el('div', 'name', a.name)); holder.append(row);
  let height = 0.6;
  const key = a.ours || 'chicken';
  if (a.ours) {
    const o = ourActor(a.ours), cell = card('Сейчас');
    height = o.height; cell.root = o.root; cell.update = (t) => o.update(t);
    badge(cell, o.tris, a.max); cell.tools.textContent = 'процедурный, анимации в коде';
    cell.view = { r: Math.max(0.75, height * 1.15), y: height / 2 }; cell.ready = true; row.append(cell.node); register(cell);
    addPick(cell.node, key, a.name, 'ours', () => null);
  } else addPick(empty(row, 'куры сейчас — часть анимации курятника'), key, a.name, 'ours', () => null);
  const view = { r: Math.max(0.75, height * 1.15), y: height / 2 };
  for (const [i, col] of a.cols.entries()) {
    const letter = 'AB'[i];
    if (!col) { empty(row, 'вариант B (Quaternius) не скачан'); continue; }
    const cell = card(col.title), pick = el('select', 'model');
    for (const id of col.models) pick.append(new Option(id.split('/')[1], id));
    cell.head.append(' ', pick); cell.view = view; row.append(cell.node);
    const show = async (id) => {
      cell.ready = false;
      try { await actorModel(cell, id, height, a.max); cell.ready = true; draw(cell); } catch (e) { cell.info.textContent = 'не загрузилась: ' + e.message; }
    };
    const saved = choice[key]?.variant === letter && col.models.includes(choice[key].model) ? choice[key].model : col.models[0];
    pick.value = saved;
    // сменили модель в отмеченной карточке — отметка следует за списком
    pick.onchange = () => {
      if (choice[key]?.variant === letter) { choice[key].model = pick.value; report(); save(); }
      show(pick.value);
    };
    register(cell);
    await show(saved);
    addPick(cell.node, key, a.name, letter, () => pick.value);
  }
}

// ───────── управление и цикл ─────────
const redraw = () => { for (const c of cells) if (c.ready && c.visible) { c.update?.(last / 1000, 0); spread(c); draw(c); } };
document.querySelectorAll('[data-turn]').forEach((btn) => { btn.onclick = () => { az += Number(btn.dataset.turn) * Math.PI / 4; redraw(); }; });
const actions = document.getElementById('action');
for (const [k, a] of Object.entries(ACTIONS)) actions.append(new Option(a.title, k));
actions.onchange = () => { action = actions.value; for (const c of cells) c.setAction?.(); redraw(); };

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 33) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  for (const c of cells) if (c.ready && c.visible && c.update) { c.update(now / 1000, dt); draw(c); }
}
requestAnimationFrame(frame);

const actorsBox = document.getElementById('actors'), bldBox = document.getElementById('buildings');
for (const a of ACTORS) await buildActor(actorsBox, a);
let section = '';
for (const r of ROWS) {
  if (r[0] !== section) { section = r[0]; bldBox.append(el('h3', '', section)); }
  try { await buildRow(bldBox, r); } catch (e) { bldBox.append(el('div', 'bad', `${r[1]}: ${e.message}`)); console.error(r[1], e); }
}
document.body.dataset.ready = '1';
