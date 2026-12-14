// Обучение действием: три первых дела (собрать, построить, поставить вплотную). Вместо окна вступления —
// маленькая карточка на месте трекера цели и подсветка того, что сейчас нажать. Всегда можно пропустить.
import { h, $ } from '../core/util.js';
import { G, N } from '../game/state.js';
import { BDEF } from '../data/buildings/index.js';
import { NDEF } from '../data/nodes.js';
import { ITEMS } from '../data/items.js';
import * as eco from '../game/eco.js';
import * as api from '../game/api.js';
import { explored } from '../game/fog.js';
import { R } from '../render/scene.js';
import { worldToScreen } from '../render/camera.js';
import { neighborsOfRect } from '../game/nets.js';
import { prefs, setPref } from '../core/prefs.js';
import { UI } from './state.js';
import { note, keepNote, closeNote } from './note.js';
import { toggleBar } from './buildbar.js';

let card, marker, spot = null, glow = null, sig = '', acc = 0, doneT = 0, tucked = false;

// только новичкам: кто уже играл на этом устройстве, окно не увидит
export function startCoach() { if (!prefs().tutorialSeen) G.flags.tut = 1; }
function stop() {
  delete G.flags.tut; setPref('tutorialSeen', true);
  closeNote(); setGlow(null); spot = null; sig = ''; doneT = 0;
  card.style.display = 'none'; marker.style.display = 'none';
  document.body.classList.remove('coaching');
}

export function initCoach() {
  card = h('div', { id: 'coach', role: 'status' });
  marker = h('div', { id: 'coach-mark' }, h('i'), h('b'));
  $('#goalhint').before(card);
  document.body.insertBefore(marker, $('#ui'));   // под интерфейсом: панели отметку перекрывают
}

// «коснись чего», но «нажми на что»
const tapOn = (what, ofWhat) => (UI.touch ? `Коснись ${ofWhat}` : `Нажми на ${what}`);
const linked = () => [...G.bMap.values()].some((b) => !b.bld && api.linksOf(b).length);
const builds = () => [...G.bMap.values()].filter((b) => b.t === 'campfire');

// ближайший узел, с которого прямо сейчас можно собрать нужное
function nearestNode(item) {
  const p = G.player; let best = null, bd = 1e9;
  for (const n of G.nodeMap.values()) {
    if (!explored(n.x, n.y)) continue;
    const g = NDEF[n.t].gather(n); if (!g || (g.tool && !eco.has(g.tool)) || (item && !g.give[item])) continue;
    const d = Math.hypot(n.x + .5 - p.x, n.y + .5 - p.y) + (g.tool ? 3 : 0);   // для первого раза — то, что берётся руками
    if (d < bd) { bd = d; best = n; }
  }
  return best && { x: best.x + .5, y: best.y + .5, z: 10 };
}
const mid = (x, y, w, d) => ({ x: x + w / 2, y: y + d / 2, z: 2, x0: x, y0: y, w, d });
// свободное место под костёр: чтобы потом было куда пристроить дровницу
function fireSpot() {
  const p = G.player, px = Math.floor(p.x), py = Math.floor(p.y), def = BDEF.campfire;
  let fallback = null;
  for (let r = 2; r < 7; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = px + dx, y = py + dy; if (!api.canPlace(def, x, y, 0).ok) continue;
    fallback ||= mid(x, y, 1, 1);
    if (api.canPlace(def, x + 1, y, 0).ok && api.canPlace(def, x + 2, y, 0).ok) return mid(x, y, 1, 1);
  }
  return fallback;
}
const touches = (x, y, w, d, fires) => neighborsOfRect(x, y, w, d).some((o) => fires.includes(o));
// отметка должна сработать с тем поворотом, что сейчас у призрака
const rotNow = () => (UI.tool === 'build' && UI.def === BDEF.woodshed ? UI.rot : 0);
function shedSpot(fires, rot) {
  const def = BDEF.woodshed, p = G.player; let best = null, bd = 1e9;
  for (const f of fires) for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 1; dx++) {
    const x = f.x + dx, y = f.y + dy, c = api.canPlace(def, x, y, rot);
    if (!c.ok || !touches(x, y, c.b.w, c.b.d, [f])) continue;
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < bd) { bd = d; best = mid(x, y, c.b.w, c.b.d); }
  }
  return best;
}

// что сейчас показать: { step, ic, title, sub, more, spot, glow }
function plan() {
  const cam = UI.touch ? 'Один палец двигает камеру, два — масштаб и поворот.' : 'Колесо — масштаб, ПКМ и перетаскивание — камера.';
  if (!(G.stats.gathered >= 1)) return { step: 1, ic: '🧺', title: 'Идти и собирать', sub: tapOn('отмеченное', 'отмеченного'), spot: () => nearestNode(), more: ['На землю — идти. На траву, камни, ветки и деревья — собрать.', cam, 'Здесь нет зомби и паники: только тихий остров и всё время мира.'] };
  const fires = builds();
  if (!(G.built.campfire >= 1) || !fires.length) return buildPlan(2, BDEF.campfire, '🔥', 'Построить костёр', fireSpot, () => true,
    ['Костёр греет, светит, и на нём готовят.', UI.touch ? 'Место выбирается касанием, ✓ ставит. Долгое нажатие на карточку — описание.' : 'R — повернуть, ПКМ или Esc — отмена.'], fires);
  const more = ['Постройки вплотную работают вместе: дровница сама подкладывает дрова в костёр.', 'Так же дружат бак и дождесборник, ящик и курятник. Цветная линия покажет, что соединится.'];
  const sheds = [...G.bMap.values()].filter((b) => b.t === 'woodshed');
  if (sheds.length && !sheds.some((b) => b.bld)) return movePlan(sheds[0], more);
  const spotNow = () => shedSpot(builds(), rotNow()) || null;
  const plan3 = buildPlan(3, BDEF.woodshed, '🪵', 'Дровницу — к костру', spotNow, (g) => touches(g.x, g.y, g.w, g.d, builds()), more, sheds);
  if (UI.tool === 'build' && UI.def === BDEF.woodshed && !spotNow() && shedSpot(builds(), 1 - UI.rot)) return { ...plan3, sub: UI.touch ? 'Поверни: ↻' : 'Поверни: R' };
  return plan3;
}
// поставили поодаль — не повод копить ещё раз: снести (вернётся часть или всё по «Вернуть») и переставить
function movePlan(shed, more) {
  const base = { step: 3, ic: '🪵', title: 'Дровницу — к костру', more };
  if (UI.tool === 'demolish') return { ...base, sub: tapOn('дровницу', 'дровницы'), spot: () => mid(shed.x, shed.y, shed.w, shed.d) };
  return { ...base, sub: 'Стоит не вплотную: снеси и переставь', glow: () => (G.scene === 'world' ? (UI.buildOpen ? $('.cat.tool') : $('.bb-handle')) : null) };
}
function buildPlan(step, def, ic, title, findSpot, fits, more, started) {
  const base = { step, ic, title, more };
  if (started.some((b) => b.bld)) return { ...base, sub: '⏳ Строится…' };
  const miss = eco.missing(def.cost)[0];
  if (miss) {
    const [item] = miss, node = () => nearestNode(item);
    return { ...base, sub: `Собери: ${ITEMS[item].n.toLowerCase()} ${eco.count(item)}/${def.cost[item]}`, spot: node };
  }
  if (G.scene !== 'world') return { ...base, sub: 'Выйди из дома' };
  if (UI.tool === 'build' && UI.def === def) {
    const g = R.ghost;
    if (UI.touch && g?.valid && fits(g)) return { ...base, sub: 'Нажми ✓', glow: () => $('#placebar .pb-btns button') };
    return { ...base, sub: UI.touch ? 'Коснись отмеченного места' : 'Нажми на отмеченное место', spot: findSpot };
  }
  if (step === 3 && !shedSpot(builds(), 0) && !shedSpot(builds(), 1)) return { ...base, sub: 'Освободи место у костра' };
  return {
    ...base, sub: `Выбери «${def.name}» внизу`,
    glow: () => (!UI.buildOpen ? $('.bb-handle') : UI.cat !== def.cat || UI.tool === 'demolish' ? $(`.cat[data-cat="${def.cat}"]`) : $(`.card[data-id="${def.id}"]`)),
  };
}

function setGlow(el) {
  if (el === glow) return;
  glow?.classList.remove('coach-glow'); glow = el;
  if (!el) return;
  el.classList.add('coach-glow');
  // карточка могла уехать за край ряда
  const row = el.parentElement;
  if (el.classList.contains('card')) row.scrollTo({ left: el.offsetLeft - row.offsetLeft - row.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' });
}

function render(p) {
  const s = p ? `${p.step}|${p.sub}|${UI.touch}` : 'done';
  if (s === sig) return;
  sig = s;
  card.replaceChildren(...(p
    ? [h('span', { class: 'co-ic' }, p.ic), h('div', { class: 'co-t' }, h('b', null, p.title), h('small', null, p.sub)),
      note(p.more, { key: 'coach' + p.step, label: 'Подробнее' }),
      h('button', { class: 'link co-skip', onclick: stop }, 'Пропустить'), h('em', null, `${p.step}/3`)]
    : [h('span', { class: 'co-ic' }, '🌿'), h('div', { class: 'co-t' }, h('b', null, 'Готово!'), h('small', null, 'Дальше — цели в журнале'))]));
  keepNote(card);
}

function placeMarker() {
  const t = spot; if (!t) { marker.style.display = 'none'; return; }
  const [sx, sy] = worldToScreen(t.x, t.y, t.z);
  const x = Math.max(36, Math.min(innerWidth - 36, sx)), y = Math.max(150, Math.min(innerHeight - 110, sy));
  marker.style.display = 'block';
  marker.style.transform = `translate(${x}px, ${y}px)`;
}

export function updateCoach(dt) {
  const on = !!G.flags.tut && !G.frozen;
  if (!on) { if (card.style.display === 'grid') { card.style.display = 'none'; marker.style.display = 'none'; setGlow(null); document.body.classList.remove('coaching'); } return; }
  acc -= dt;
  if (acc <= 0) {
    acc = .25;
    document.body.classList.add('coaching');
    card.style.display = 'grid';
    if (doneT || (G.built.campfire >= 1 && G.stats.gathered >= 1 && linked())) {
      doneT ||= performance.now() + 6000; spot = null; setGlow(null); render(null);
      if (performance.now() > doneT) stop();
    } else {
      const p = plan();
      // телефон лёжа: раскрытая стройка закрывает полэкрана вместе с первой целью — прячем один раз
      if (p.step === 1 && !tucked && matchMedia('(max-height: 520px)').matches) { tucked = true; if (UI.buildOpen) toggleBar(); }
      spot = (G.scene === 'world' && p.spot?.()) || null;
      setGlow(p.glow?.() || null);
      render(p);
    }
  }
  if (card.style.display === 'grid') { if (UI.modal) marker.style.display = 'none'; else placeMarker(); }
}
