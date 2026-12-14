// Настройки устройства (не часть сохранения игры): движение фона, экономия батареи.
const KEY = 'cozy-island-prefs';
let cache = null;
export const prefs = () => { if (!cache) { try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { cache = {}; } } return cache; };
export const setPref = (k, v) => { cache = { ...prefs(), [k]: v }; try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { } };
export const ecoLabel = () => (prefs().eco ? '🔋 Экономия батареи: включена (30 к/с)' : '🔋 Экономия батареи: выключена');
export const toggleEco = () => setPref('eco', !prefs().eco);
