// Отмена сноса: несколько секунд снесённое можно вернуть — тем же объектом, со всем, что на нём было.
import { G } from './state.js';
import * as eco from './eco.js';

export const UNDO_MS = 8000;
const stack = [];

// before — склад до сноса: при отмене забираем ровно то, что вернулось на склад
export function remember(icon, name, before, restore) {
  const gained = Object.keys(G.inv).map((k) => [k, G.inv[k] - (before[k] || 0)]).filter(([, v]) => v > 0);
  stack.push({ icon, name, gained, restore, until: Date.now() + UNDO_MS });
}
export function lastRemoved() {
  while (stack.length && stack[stack.length - 1].until <= Date.now()) stack.pop();   // более ранние записи истекли ещё раньше
  return stack[stack.length - 1] || null;
}
// '' — вернули, строка — почему нельзя, null — возвращать уже нечего
export function undo() {
  const e = lastRemoved(); if (!e) return null;
  if (e.gained.some(([k, v]) => eco.count(k) < v)) return 'Материалы уже потрачены';
  const why = e.restore(); if (why) return why;
  for (const [k, v] of e.gained) eco.unadd(k, v);
  stack.pop();
  return '';
}
