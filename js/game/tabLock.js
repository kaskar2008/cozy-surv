// Одна играющая вкладка на браузер: кто запустил игру последним, тот и хозяин сохранения. Остальные вкладки замирают.
// (То же между устройствами делает сессия в cloud.js.)
const KEY = 'cozy-island-tab';
const ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
let claimed = false;

export function claimTab() { claimed = true; try { localStorage.setItem(KEY, ID); } catch (e) { } }
// пока вкладка не запускала игру (главный экран), она ничего и не сохраняет
export function ownsSave() {
  if (!claimed) return true;
  try { const owner = localStorage.getItem(KEY); return !owner || owner === ID; } catch (e) { return true; }
}
// событие storage приходит только чужим вкладкам; остальные проверки — на случай, если вкладка спала и событие потерялось
export function watchTab(onLost) {
  const check = () => { if (!ownsSave()) onLost(); };
  addEventListener('storage', (e) => { if (e.key === KEY) check(); });
  for (const ev of ['focus', 'pageshow']) addEventListener(ev, check);
  document.addEventListener('visibilitychange', check);
  check();
}
