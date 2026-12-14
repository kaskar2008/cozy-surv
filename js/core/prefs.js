// Настройки устройства (не часть сохранения игры): движение фона, экономия батареи, размер текста.
const KEY = 'cozy-island-prefs';
let cache = null;
export const prefs = () => { if (!cache) { try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { cache = {}; } } return cache; };
export const setPref = (k, v) => { cache = { ...prefs(), [k]: v }; try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { } };
export const ecoLabel = () => (prefs().eco ? '🔋 Экономия батареи: включена (30 к/с)' : '🔋 Экономия батареи: выключена');
export const toggleEco = () => setPref('eco', !prefs().eco);
const TEXT = [['обычный', 1], ['крупный', 1.15], ['очень крупный', 1.3]];
const textSize = () => TEXT[prefs().text] || TEXT[0];
export const textScale = () => textSize()[1];
export const textLabel = () => `🔎 Размер текста: ${textSize()[0]}`;
export const applyText = () => document.documentElement.style.setProperty('--ts', textScale());
export const cycleText = () => { setPref('text', (TEXT.indexOf(textSize()) + 1) % TEXT.length); applyText(); };
export const canvasPx = (px) => Math.max(13, px) * textScale();   // подписи на canvas
