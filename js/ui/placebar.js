// Телефон: панель постановки. Пока выбрана постройка, она стоит на месте панели построек:
// название, материалы «есть/нужно» и кнопки ✓ ↻ ✕.
import { h, $ } from '../core/util.js';
import { UI } from './state.js';
import { itemIcon, itemName } from '../data/items.js';
import * as eco from '../game/eco.js';
import { R } from '../render/scene.js';
import { confirmPlace, rotateGhost } from '../input.js';
import { cancelBuild, defNote } from './buildbar.js';
import { note } from './note.js';

let bar, title, mats, ok, lastSig = '';
export function buildPlaceBar() {
  title = h('div', { class: 'pb-name' });
  mats = h('div', { class: 'pb-mats' });
  ok = h('button', { class: 'primary', title: 'Поставить', onclick: confirmPlace }, '✓');
  bar = h('div', { id: 'placebar' }, title, mats, h('div', { class: 'pb-btns' }, ok,
    h('button', { title: 'Повернуть', onclick: rotateGhost }, '↻'),
    h('button', { title: 'Отмена', onclick: cancelBuild }, '✕')));
  $('#ui').append(bar);
  document.body.classList.toggle('touch', UI.touch);
}
export function updatePlaceBar() {
  const def = UI.tool === 'build' ? UI.def || UI.fdef : null, on = UI.touch && !!def;
  document.body.classList.toggle('placing', on);
  if (!on) return;
  ok.disabled = !R.ghost?.valid;
  const cost = Object.entries(def.cost).map(([k, need]) => ({ k, need, have: eco.count(k) }));
  const sig = def.id + cost.map((c) => c.have).join();
  if (sig === lastSig) return;   // эмодзи подменяются картинками — не пересоздаём без нужды
  lastSig = sig;
  title.replaceChildren(def.icon + ' ' + def.name, note(() => defNote(def, !!UI.fdef), { label: 'Что это' }));
  mats.replaceChildren(...(cost.length
    ? cost.map((c) => h('div', { class: 'pb-mat' + (c.have < c.need ? ' miss' : '') },
      h('span', null, itemIcon(c.k)), h('b', null, `${c.have}/${c.need}`), h('small', null, itemName(c.k))))
    : [h('div', { class: 'pb-mat' }, h('b', null, 'бесплатно'))]));
}
