// Плашка после сноса: что снесли и кнопка «Вернуть».
import { h } from '../core/util.js';
import { lastRemoved, undo, UNDO_MS } from '../game/undo.js';
import { toast } from './ui.js';
import { sfx } from '../core/audio.js';

let bar, name, timer, shown = null;

export function buildUndoBar() {
  name = h('span'); timer = h('i');
  bar = h('div', { id: 'undobar', role: 'status' }, name, h('button', { class: 'primary', onclick: doUndo }, '↩ Вернуть'), timer);
  return bar;
}
export function updateUndoBar() {
  const e = lastRemoved();
  if (e === shown) return;
  shown = e;
  bar.style.display = e ? 'flex' : 'none';
  if (!e) return;
  name.textContent = `🗑️ ${e.name}`;
  // полоска начинается не с начала, если вернулись к более раннему сносу
  timer.style.animation = 'none'; void timer.offsetWidth; timer.style.animation = '';
  timer.style.animationDuration = UNDO_MS + 'ms';
  timer.style.animationDelay = (e.until - Date.now() - UNDO_MS) + 'ms';
}
export function doUndo() {
  const why = undo();
  if (why) { toast(why, 'warn'); sfx('no'); }
  updateUndoBar();
}
