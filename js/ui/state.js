// Состояние интерфейса (не сохраняется).
export const UI = {
  tool: 'select',   // select | build | demolish
  cat: 'camp', fcat: 'sleep', def: null, fdef: null, rot: 0,
  touch: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,   // дальше уточняется по первому касанию карты
  mouse: { x: 0, y: 0, in: false }, sel: null, modal: null, hidden: false, buildOpen: true,
};
