// Базовые элементы интерфейса: тосты, модальные окна, подсказки.
import { h, $ } from '../core/util.js';
import { UI } from './state.js';
import { S } from '../game/api.js';
import { sfx } from '../core/audio.js';
import { note, closeNote } from './note.js';
import { G, day, fmtClock } from '../game/state.js';

export function initUI() {
  S.toastFn = toast;
}
// всё, что всплывало, можно перечитать: пропустить сообщение не страшно
const LOG_MAX = 60, log = [];
function remember(msg, kind) {
  const when = G.t === undefined ? '' : `Д${day() + 1} · ${fmtClock()}`, last = log[0];
  if (last && last.msg === msg) { last.n++; last.when = when; return; }
  log.unshift({ msg, kind, when, n: 1 });
  if (log.length > LOG_MAX) log.pop();
}
export function openLog() {
  openModal('📜 Сообщения', log.length
    ? h('div', { class: 'log' }, ...log.map((m) => h('div', { class: 'log-row ' + m.kind }, h('small', null, m.when), h('span', null, m.n > 1 ? `${m.msg} ×${m.n}` : m.msg))))
    : h('p', { class: 'muted' }, 'Пока тихо'), { cls: 'narrow' });
}
// на телефоне и планшете уведомления внизу: там двух достаточно, а на телефоне лёжа — одного
const toastRoom = () => (matchMedia('(max-height: 520px)').matches ? 1 : compact.matches ? 2 : 4);
export const compact = typeof matchMedia === 'function' ? matchMedia('(max-width: 1100px), (max-height: 520px)') : { matches: false, addEventListener() { } };
export function toast(msg, kind = '') {
  remember(msg, kind);
  const root = $('#toasts'); if (!root) return;
  while (root.children.length >= toastRoom()) root.firstChild.remove();
  const el = h('div', { class: 'toast ' + kind }, msg);
  root.append(el);
  const life = kind === 'goal' ? 4500 : 2800 + Math.min(1800, String(msg).length * 25);   // чем длиннее, тем дольше
  setTimeout(() => el.classList.add('out'), life);
  setTimeout(() => el.remove(), life + 500);
}
export function openModal(title, body, opts = {}) {
  closeModal(true);
  const wrap = h('div', { class: 'modal-wrap', onclick: (e) => { if (e.target === wrap && !opts.sticky) closeModal(); } },
    h('div', { class: 'modal ' + (opts.cls || '') },
      h('div', { class: 'modal-head' }, h('h2', null, title), opts.note ? note(opts.note) : null, opts.noClose ? null : h('button', { class: 'x', onclick: () => closeModal() }, '✕')),
      h('div', { class: 'modal-body' }, body)));
  $('#modal-root').append(wrap);
  UI.modal = { wrap, onClose: opts.onClose };
  sfx('ui');
  return wrap;
}
// Подтверждение внутри игры (системный confirm() в некоторых окнах и встроенных браузерах молча отклоняется)
export function askConfirm(title, text, okLabel, onYes) {
  openModal(title, h('div', { class: 'menu' }, h('p', null, text),
    h('button', { class: 'danger', onclick: () => { closeModal(); onYes(); } }, okLabel),
    h('button', { onclick: () => closeModal() }, 'Отмена')), { cls: 'narrow' });
}
export function closeModal(silent) {
  closeNote();
  if (!UI.modal) return;
  const m = UI.modal; UI.modal = null; m.wrap.remove(); if (m.onClose && !silent) m.onClose();
}
let tipEl = null, tipHtmlNow = '', tipW = 0, tipH = 0;
let tipT = 0;
export function showTip(html, x, y) {
  clearTimeout(tipT); if (UI.touch) tipT = setTimeout(hideTip, 2200);
  if (!tipEl) { tipEl = h('div', { id: 'tooltip' }); document.body.append(tipEl); }
  // содержимое и размеры обновляем, только когда текст сменился: иначе каждое движение мыши пересобирает DOM и значки
  const fresh = html !== tipHtmlNow || tipEl.style.display !== 'block';
  if (fresh) {
    tipHtmlNow = html; tipEl.innerHTML = html; tipEl.style.display = 'block';
    const r = tipEl.getBoundingClientRect(); tipW = r.width; tipH = r.height;
  }
  moveTip(x, y);
}
export function moveTip(x, y) {
  if (!tipEl || tipEl.style.display !== 'block') return;
  tipEl.style.left = Math.min(innerWidth - tipW - 8, Math.max(8, x + 14)) + 'px';
  tipEl.style.top = Math.min(innerHeight - tipH - 8, Math.max(8, y - tipH - 12 < 8 ? y + 18 : y - tipH - 12)) + 'px';
}
export function hideTip() { if (tipEl) tipEl.style.display = 'none'; }
export const chip = (ic, txt, cls = '') => h('span', { class: 'chip ' + cls }, ic + ' ' + txt);
