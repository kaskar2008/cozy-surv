// Сноски: пояснения не висят на экране, а открываются по значку «i».
// Мышь — наведение показывает, клик закрепляет; касание — тап открывает, тап мимо закрывает.
import { h } from '../core/util.js';

let pop = null, anchor = null, pinned = false;

// строка или массив строк → абзацы; узлы и функция, возвращающая их, — как есть
const content = (c) => [typeof c === 'function' ? c() : c].flat().filter(Boolean).map((x) => (typeof x === 'string' ? h('p', null, x) : x));

export function openNote(at, body, pin) {
  // та же сноска (или панель перерисовалась под курсором и значок новый): не пересоздаём, иначе мигает
  if (pop && (anchor === at || (at.dataset.note && anchor?.dataset.note === at.dataset.note))) { adopt(at); pinned ||= !!pin; return; }
  closeNote();
  anchor = at; pinned = !!pin;
  pop = h('div', { id: 'note', role: 'tooltip' }, ...content(body));
  document.body.append(pop);
  at.classList.add('open');
  place(at);
}
function adopt(at) { anchor?.classList.remove('open'); anchor = at; at.classList.add('open'); }
export function closeNote() {
  if (!pop) return false;
  pop.remove(); anchor?.classList.remove('open'); pop = anchor = null; pinned = false;
  return true;
}
// под значком, а если не помещается — над ним; по горизонтали не выезжает за экран
function place(at) {
  const a = at.getBoundingClientRect(), r = pop.getBoundingClientRect();
  const below = a.bottom + 8, above = a.top - r.height - 8;
  pop.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, a.left + a.width / 2 - r.width / 2)) + 'px';
  pop.style.top = Math.max(8, below + r.height <= innerHeight - 8 || above < 8 ? Math.min(below, innerHeight - r.height - 8) : above) + 'px';
}

// Значок сноски. key позволяет не потерять открытую сноску, когда панель перерисовалась.
export function note(body, { label = 'Подробнее', key } = {}) {
  const b = h('button', { class: 'fn', type: 'button', 'aria-label': label, 'data-note': key || null }, 'i');
  b.addEventListener('click', (e) => {
    e.stopPropagation(); e.preventDefault();
    if (anchor === b && pinned) closeNote(); else openNote(b, body, true);
  });
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !pinned) openNote(b, body, false); });
  b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pinned && anchor === b) closeNote(); });
  return b;
}
// после перерисовки контейнера: вернуть открытую сноску на новый значок с тем же ключом (или закрыть)
export function keepNote(root) {
  if (!pop || anchor?.isConnected) return;
  const key = anchor?.dataset.note, next = key && root.querySelector(`[data-note="${key}"]`);
  if (!next) { closeNote(); return; }
  adopt(next);
}
// долгое нажатие на элемент без значка (карточка постройки): показать сноску и не считать это выбором
export function longPress(el, body) {
  let t = 0, x = 0, y = 0, fired = false;
  const stop = () => clearTimeout(t);
  el.addEventListener('pointerdown', (e) => {
    fired = false; if (e.pointerType === 'mouse') return;
    x = e.clientX; y = e.clientY; stop(); t = setTimeout(() => { fired = true; openNote(el, body, true); }, 450);
  });
  el.addEventListener('pointermove', (e) => { if (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 10) stop(); });
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);
  el.addEventListener('click', (e) => { if (fired) { e.stopImmediatePropagation(); e.preventDefault(); fired = false; } }, true);
}

addEventListener('pointerdown', (e) => { if (pop && !pop.contains(e.target) && !anchor?.contains(e.target)) closeNote(); }, true);
addEventListener('wheel', (e) => { if (pop && !pop.contains(e.target)) closeNote(); }, { capture: true, passive: true });
addEventListener('resize', closeNote);
