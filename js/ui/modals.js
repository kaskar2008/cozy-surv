// Модальные окна: рюкзак, крафт, журнал, меню, гардероб, письма.
import { ecoLabel, toggleEco, textLabel, cycleText } from '../core/prefs.js';
import { h } from '../core/util.js';
import { G, day, season, isNight } from '../game/state.js';
import { ITEMS, CATS, itemIcon, itemName } from '../data/items.js';
import { STATIONS } from '../data/recipes.js';
import * as eco from '../game/eco.js';
import * as api from '../game/api.js';
import { S, toast as _t } from '../game/api.js';
import { GOALS } from '../game/goals.js';
import { ALL_SYN, cozyLevel } from '../game/cozy.js';
import { BDEF } from '../data/buildings/index.js';
import { SHIRTS, HATS } from '../render/entities.js';
import { WALL_STYLES, FLOOR_STYLES, WALL_NAMES, FLOOR_NAMES } from '../data/furniture.js';
import { homeOf, setStyle } from '../game/interior.js';
import { openModal, closeModal, toast, askConfirm } from './ui.js';
import { save, wipe, getMode } from '../game/save.js';
import { openCloudMenu } from './cloud.js';
import { doTrade } from '../game/events.js';
import { isMuted, setMuted, initAudio } from '../core/audio.js';
import { UI } from './state.js';
import { buffSum } from '../game/api.js';
import { SKILLS, SKILL_IDS, MAX_LVL, CONSTS } from '../data/skills.js';
import { levelOf, progressOf, recipeLock, lockText } from '../game/skills.js';
import { exploredPct } from '../game/fog.js';
import { note } from './note.js';

export function openInventory() {
  const body = h('div', { class: 'inv' });
  const draw = () => {
    body.replaceChildren();
    for (const [cat, name] of Object.entries(CATS)) {
      const items = Object.entries(ITEMS).filter(([id, it]) => it.c === cat && eco.count(id) > 0);
      if (!items.length) continue;
      body.append(h('h3', null, name + (cat === 'tool' ? '' : `  ·  лимит ${eco.capOf(items[0][0])}`)),
        h('div', { class: 'inv-grid' }, ...items.map(([id, it]) => h('button', { class: 'inv-it' + (it.e ? ' use' : ''), title: it.e ? 'Нажми, чтобы съесть/выпить' : it.n, onclick: () => { if (it.e) { closeModal(); api.eat(id); } } },
          h('span', { class: 'ic' }, it.ic), h('b', null, eco.count(id)), h('small', null, it.n),
          it.e ? h('em', null, [it.e.h && `🍞+${it.e.h}`, it.e.t && `💧+${it.e.t}`, it.e.m && `😊+${it.e.m}`, it.e.w && `🔥+${it.e.w}`].filter(Boolean).join(' ')) : null))));
    }
    if (!body.children.length) body.append(h('p', null, '🎒 Пусто. Нажимай на ветки, камни и траву.'));
  };
  draw();
  openModal('🎒 Рюкзак', body, { cls: 'wide' });
}
export function openCraft() {
  const st = STATIONS.hand;
  const list = h('div', { class: 'recipes big' });
  const draw = () => {
    list.replaceChildren(...st.recipes.filter((r) => !r.hidden).map((r, idx) => {
      const can = eco.canAfford(r.in) && !(r.once && Object.keys(r.out).every((k) => eco.has(k)));
      return h('div', { class: 'recipe' + (can ? '' : ' off') },
        h('div', { class: 'r-out' }, h('span', { class: 'big' }, itemIcon(Object.keys(r.out)[0])), h('div', null, h('b', null, (r.name || Object.keys(r.out).map(itemName).join(', ')) + (Object.values(r.out)[0] > 1 ? ` ×${Object.values(r.out)[0]}` : '')), h('small', null, `⏱ ${r.t} с${r.once ? ' · инструмент' : ''}`))),
        h('div', { class: 'r-in' }, ...Object.entries(r.in).map(([k, n]) => h('span', { class: 'chip ' + (eco.count(k) >= n ? '' : 'miss') }, `${n}${itemIcon(k)} ${itemName(k)}`))),
        h('div', { class: 'r-btn' }, h('button', { disabled: !can, onclick: () => { closeModal(); api.handCraft(idx); } }, r.once && Object.keys(r.out).every((k) => eco.has(k)) ? 'Уже есть' : 'Смастерить')));
    }));
  };
  draw();
  openModal('🛠️ Крафт', list, { cls: 'wide', note: 'Простые вещи делаются на ходу. Доски, гвозди и прочее — на верстаке, еда — на костре, в котелке и печи.' });
}

const CONTROLS_PC = [
  ['ЛКМ', 'идти / собирать / выбрать постройку'], ['ПКМ + перетаскивание / два пальца по тачпаду', 'двигать камеру'], ['Колесо / щипок / +−', 'приблизить, отдалить'], ['WASD / стрелки', 'камера'], ['Alt (⌥) + два пальца по тачпаду или перетаскивание; средняя кнопка мыши', 'крутить камеру'], ['Q · E', 'повернуть камеру на 90°'], ['Пробел', 'камера к персонажу'],
  ['B', 'свернуть панель строительства'], ['R', 'повернуть постройку'], ['Shift + ЛКМ', 'не выходить из режима постройки (ставить подряд)'], ['X', 'режим сноса'], ['Ctrl / ⌘ + Z', 'вернуть снесённое'], ['Esc', 'отмена / закрыть / меню'], ['I · C · J', 'рюкзак · крафт · журнал'],
  ['P · 1 · 2 · 3', 'пауза · скорость ×1 ×2 ×4'], ['F', 'сфотографировать остров'], ['M', 'звук'], ['Двойной клик по дому', 'войти внутрь'],
];
const CONTROLS_TOUCH = [
  ['Касание', 'идти / собирать / выбрать постройку'], ['Двойное касание дома', 'войти внутрь'], ['Один палец', 'двигать камеру'], ['Два пальца', 'масштаб и камера'], ['Поворот двумя пальцами', 'крутить камеру'],
  ['⌄ над панелью построек', 'свернуть / развернуть панель'], ['Касание в режиме постройки', 'выбрать место (или двигай карту под призраком)'], ['Долгое нажатие на карточку', 'что это за постройка'], ['✓ Поставить', 'подтвердить постройку'], ['↻', 'повернуть постройку'], ['✕', 'отменить постройку'],
  ['Вкладка «Снести»', 'режим сноса'], ['↩ Вернуть', 'отменить снос (несколько секунд)'], ['🎯 ⟲ ⟳ 🎒 🛠️ 📖 📷 📜 🔊 ⚙️', 'к персонажу · поворот камеры · рюкзак · крафт · журнал · фото · сообщения · звук · меню'], ['⏸ ▶ ⏩ ⏭', 'пауза и скорость времени'],
];
export const isTouch = () => UI.touch || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);

// ---------------------------------------------------------------- состояние персонажа
const NEED_INFO = [
  ['thirst', '💧', 'Жажда', '#5aa8e0', 'Убывает со временем (во сне медленнее). Без воды настроение сильно падает.', ['🛢️ Бак', '⛲ Колодец', '🪣 Ведро', '🌊 Водоём']],
  ['hunger', '🍞', 'Сытость', '#e0a24a', 'Убывает со временем (во сне медленнее). Горячая еда сытнее и радует.', ['🫐 Ягоды', '🥕 Овощи', '🍲 Готовка']],
  ['energy', '⚡', 'Бодрость', '#8fcf6a', 'Убывает, пока ты на ногах. Мало сил — работа идёт медленнее.', ['🛏️ Постель', '⛺ Палатка', '😴 Дрёма']],
  ['warmth', '🔥', 'Тепло', '#e8714a', 'Тянется к температуре вокруг: холоднее зимой, ночью, в дождь и снег.', ['🔥 Костёр', '🏠 Дом', '🛁 Ванна']],
  ['mood', '😊', 'Настроение', '#e87aa8', 'Складывается из остальных шкал, уюта, музыки, погоды и приятных занятий. Помогают радуга и северное сияние.', ['🧸 Уют', '🎵 Музыка', '📖 Чтение']],
];
const stateWord = (v) => (v >= 75 ? 'отлично' : v >= 50 ? 'хорошо' : v >= 25 ? 'так себе' : 'плохо');
function moodFactors() {
  const n = G.needs, f = [], add = (ic, txt, good) => f.push(h('li', { class: good ? 'up' : 'down' }, `${good ? '▲' : '▼'} ${ic} ${txt}`));
  if (G.cozy.total >= 6) add('🧸', `Уют острова (${Math.round(G.cozy.total)})`, true);
  if (n.hunger + n.thirst + n.energy + n.warmth >= 300) add('👍', 'Основные нужды в порядке', true);
  if (G.musicNear) add('🎵', 'Рядом музыка', true);
  if (G.scene !== 'world' && G.weather.type === 'rain') add('🌧️', 'Дождь за окном, а ты дома', true);
  if (G.scene === 'world' && G.weather.type === 'rain') add('🌧️', 'Мокнешь под дождём', false);
  if (n.hunger < 15) add('🍞', 'Голод', false);
  if (n.thirst < 15) add('💧', 'Сильная жажда', false);
  if (n.warmth < 25) add('🥶', 'Замёрз', false);
  if (n.energy < 15) add('😴', 'Нет сил', false);
  const b = buffSum('mood'); if (b > 0) add('✨', `Приятные дела недавно (+${Math.round(b)})`, true);
  return f;
}
export function openNeeds() {
  const rows = NEED_INFO.map(([k, ic, name, col, what, fix]) => {
    const val = h('span', { class: 'ni-v' }), fill = h('i', { style: `background:${col}` }), list = k === 'mood' ? h('ul', { class: 'mood-f' }) : null;
    const el = h('div', { class: 'ni' },
      h('div', { class: 'ni-top' }, h('span', { class: 'ni-ic' }, ic), h('b', null, name), note(what, { key: k }), val),
      h('div', { class: 'bar' }, fill),
      h('div', { class: 'ni-fix' }, ...fix.map((f) => h('span', { class: 'chip' }, f))),
      list);
    return { k, el, val, fill, list };
  });
  let timer = 0, moodSig = null;
  // обновляем значения на месте: пересборка окна сбрасывала бы наведение и нажатия по значкам «i»
  const draw = () => {
    for (const { k, el, val, fill, list } of rows) {
      const v = Math.round(G.needs[k]);
      el.classList.toggle('low', v < 25);
      val.textContent = `${v}% · ${stateWord(v)}`;
      fill.style.width = Math.max(2, v) + '%';
      if (!list) continue;
      const f = moodFactors(), sig = f.map((x) => x.textContent).join('|');
      if (sig !== moodSig) { moodSig = sig; list.replaceChildren(...f); }
    }
  };
  const body = h('div', { class: 'needs-info' }, ...rows.map((r) => r.el));
  draw();
  timer = setInterval(() => { if (!document.body.contains(body)) clearInterval(timer); else draw(); }, 700);
  openModal('🧍 Состояние', body, { onClose: () => clearInterval(timer), note: 'Шкалы не опасны: если их запустить, упадёт настроение, а работа и ходьба станут медленнее.' });
}

// ---------------------------------------------------------------- справочник рецептов
const RECIPE_GROUPS = [
  ['🛠️ Крафт и мастерская', ['hand', 'workbench']],
  ['🍲 Кухня и еда', ['campfire', 'pot', 'kettle', 'stove', 'oven', 'smoker', 'ferment', 'drying', 'quern']],
  ['🏺 Ремёсла и искусство', ['kiln', 'loom', 'easel']],
];
const HEAT_NOTE = { self: '🔥 на огне', near: '🔥 огонь рядом' };
function recipesView() {
  const bldOf = (st) => Object.values(BDEF).find((d) => d.station === st);
  const rows = (st) => STATIONS[st].recipes.filter((r) => !r.hidden).map((r) => {
    const outs = Object.entries(r.out), title = r.name || outs.map(([k, n]) => itemName(k) + (n > 1 ? ` ×${n}` : '')).join(', ');
    return h('div', { class: 'rc' },
      h('span', { class: 'rc-ic' }, itemIcon(outs[0][0])),
      h('div', { class: 'rc-body' },
        h('b', null, title),
        h('div', null, ...Object.entries(r.in).map(([k, n]) => h('span', { class: 'chip ' + (eco.count(k) >= n ? '' : 'miss') }, `${n}${itemIcon(k)} ${itemName(k)}`))),
        r.once || r.mood ? h('small', null, [r.once ? 'делается один раз' : '', r.mood ? `+${r.mood} к настроению` : ''].filter(Boolean).join(' · ')) : null,
        recipeLock(r) ? h('small', { class: 'lock' }, '🔒 ' + lockText(r)) : null),
      h('span', { class: 'rc-t' }, `${r.t} с`));
  });
  const out = [];
  for (const [title, ids] of RECIPE_GROUPS) {
    out.push(h('h3', null, title));
    for (const st of ids) {
      const S_ = STATIONS[st], d = bldOf(st), built = !d || api.isBuilt(d.id);
      const notes = [S_.heat ? HEAT_NOTE[S_.heat] : '', S_.heatBoost ? '⚡ быстрее у огня' : '', S_.water ? '💧 нужна вода' : ''].filter(Boolean).join(' · ');
      out.push(h('div', { class: 'rc-st' },
        h('div', { class: 'rc-sh' }, h('b', null, `${S_.icon} ${S_.name}`), d ? h('span', { class: 'chip ' + (built ? 'ok' : '') }, built ? '✓ построено' : '🔒 ещё не построено') : h('span', { class: 'chip ok' }, 'всегда под рукой')),
        notes ? h('small', null, notes) : null,
        ...rows(st)));
    }
  }
  return out;
}

// ---------------------------------------------------------------- навыки
function nextReward(id, lvl) {
  const s = SKILLS[id];
  for (let l = lvl + 1; l <= MAX_LVL; l++) {
    const parts = [];
    if (s.gifts?.[l]) parts.push('подарок ' + Object.entries(s.gifts[l]).map(([k, v]) => `${v}${itemIcon(k)}`).join(' '));
    if (s.perks?.[l]) parts.push(s.perks[l]);
    for (const st of Object.values(STATIONS)) for (const r of st.recipes) if (r.sk && r.sk[0] === id && r.sk[1] === l) parts.push('рецепт: ' + (r.name || Object.keys(r.out).map(itemName).join(', ')));
    if (parts.length) return `Ур. ${l}: ${parts.join(' · ')}`;
  }
  return null;
}
function skillsView() {
  const total = SKILL_IDS.reduce((a, id) => a + levelOf(id), 0);
  const out = [h('div', { class: 'jstat' }, h('span', { class: 'chip' }, `🌟 ${total} / ${SKILL_IDS.length * MAX_LVL}`), note('Навыки растут сами — от того, чем ты занимаешься. Никаких очков и веток.'))];
  const list = h('div', { class: 'skills' });
  for (const id of SKILL_IDS) {
    const s = SKILLS[id], pr = progressOf(id), lvl = pr.lvl, nr = nextReward(id, lvl);
    list.append(h('div', { class: 'sk' },
      h('div', { class: 'sk-top' }, h('span', { class: 'sk-ic' }, s.ic), h('div', { class: 'sk-t' }, h('b', null, s.n), note([s.how, h('ul', { class: 'sk-eff' }, ...s.eff.map((e) => h('li', null, lvl ? e.t(e.per * lvl) : e.t(e.per) + ' за уровень'))), nr ? '🎁 ' + nr : null])), h('span', { class: 'sk-lv' }, lvl >= MAX_LVL ? 'Макс. ★' : `Ур. ${lvl}`)),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.max(2, pr.p * 100)}%;background:${s.col}` })),
      h('small', { class: 'sk-xp' }, lvl >= MAX_LVL ? 'Мастер' : `${pr.cur} / ${pr.need} XP`),
      id === 'astro' && lvl >= 6 ? h('small', { class: 'sk-xp' }, `🌌 ${(G.flags.consts || []).length} / ${CONSTS.length}`) : null));
  }
  out.push(list);
  return out;
}

export function openJournal(tab = 'goals', focus) {
  const body = h('div', { class: 'journal' });
  const tabs = h('div', { class: 'tabs' });
  const content = h('div', { class: 'jcontent' });
  const draw = (t) => {
    tabs.replaceChildren(...[['goals', '🎯', 'Цели'], ['skills', '🌟', 'Навыки'], ['cozy', '🧸', 'Уют'], ['recipes', '📜', 'Рецепты'], ['help', '❓', 'Помощь']].map(([id, ic, nm]) => h('button', { class: id === t ? 'on' : '', onclick: () => draw(id) }, h('i', null, ic), h('span', null, nm))));
    content.replaceChildren();
    if (t === 'goals') {
      const done = GOALS.filter((g) => G.goals[g.id]).length;
      const sorted = [...GOALS].sort((a, b) => !!G.goals[a.id] - !!G.goals[b.id]);   // невыполненные — сверху
      content.append(h('div', { class: 'jstat' }, h('span', { class: 'chip' }, `🎯 ${done} / ${GOALS.length}`), h('span', { class: 'chip' }, `🧭 ${Math.floor(exploredPct() * 100)}%`), note('Спешить некуда: цели — просто идеи, чем заняться. За каждую — подарок. 🧭 — сколько острова разведано.')),
        h('div', { class: 'goals' }, ...sorted.map((g) => h('div', { 'data-id': g.id, class: 'goal' + (G.goals[g.id] ? ' done' : '') }, h('span', { class: 'gi' }, G.goals[g.id] ? '✅' : g.ic), h('div', null, h('b', null, g.t)), note([h('p', null, h('b', null, g.name)), g.desc]), h('em', null, Object.entries(g.reward).map(([k, v]) => `${v}${itemIcon(k)}`).join(' '))))));
    } else if (t === 'skills') {
      content.append(...skillsView());
    } else if (t === 'cozy') {
      const lv = cozyLevel(G.cozy.total);
      content.append(h('div', { class: 'cz-big' }, h('div', { class: 'num' }, G.cozy.total), h('div', null, h('b', null, lv.name), h('small', null, `🌳 ${G.cozy.out} · 🏠 ${G.cozy.inn}${lv.next ? ` · ещё ${lv.next - G.cozy.total}` : ''}`)), note('Уют повышает настроение. Его дают мебель, украшения и особенно — удачные сочетания построек. 🌳 снаружи, 🏠 внутри.')));
      const act = new Set(G.cozy.list.map((l) => l.id));
      for (const where of ['out', 'in']) {
        content.append(h('h3', null, where === 'out' ? '🌳 Снаружи' : '🏠 Внутри дома'));
        content.append(h('div', { class: 'goals' }, ...ALL_SYN.filter((s) => s.where === where).map((s) => h('div', { class: 'goal' + (act.has(s.id) ? ' done' : '') }, h('span', { class: 'gi' }, act.has(s.id) ? '✨' : '▫️'), h('div', null, h('b', null, s.name)), note(s.hint), h('em', null, `+${s.pts}`)))));
      }
    } else if (t === 'recipes') {
      content.append(...recipesView());
    } else {
      content.append(...helpView());
    }
  };
  draw(typeof tab === 'string' ? tab : 'goals');
  body.append(tabs, content);
  openModal('📖 Журнал', body, { cls: 'wide' });
  // прокрутить к нужной цели и мигнуть ею
  const el = focus && content.querySelector(`[data-id="${focus}"]`);
  if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); }
}
const root = document.documentElement;
export const canFullscreen = !!(root.requestFullscreen || root.webkitRequestFullscreen);
export const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
// в полном экране на телефоне системные панели прячутся, но вырез камеры и полоса жестов остаются — css берёт отступы из класса .fs
const syncFs = () => root.classList.toggle('fs', isFullscreen());
document.addEventListener('fullscreenchange', syncFs); document.addEventListener('webkitfullscreenchange', syncFs);
export function toggleFullscreen() {
  const p = isFullscreen()
    ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    : (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
  p && p.catch && p.catch(() => toast('Не удалось открыть полный экран'));
}
// «Как тут жить»: строка — действие, подробности в сноске
const HOW = [
  ['🔥', 'Костёр → палатка → верстак', 'Собери хворост, камни и волокна, построй костёр и палатку. Потом верстак — и всё остальное откроется само.'],
  ['🔗', 'Ставь вплотную', 'Постройки дружат: дождесборник + бак, котелок у огня, ящик у курятника, дровница у костра. Цветные линии покажут, что соединится.'],
  ['🏠', 'Дважды на дом — войти', 'Внутри расставляй мебель, картины и ковры. Хижине нужен дымоход снаружи для камина и плиты.'],
  ['😊', 'Потребности не убивают', 'Но с ними приятнее: поспи, поешь горячего, посиди у огня.'],
  ['💾', 'Сохранение автоматическое', 'Можно закрыть вкладку и вернуться.'],
];
// «Управление» и «Как тут жить»: общий вид для журнала и главного экрана
export const helpView = () => [
h('h3', null, 'Управление'), h('div', { class: 'ctrl' }, ...(isTouch() ? CONTROLS_TOUCH : CONTROLS_PC).map(([k, v]) => h('div', null, h('kbd', null, k), h('span', null, v)))),
        h('h3', null, 'Как тут жить'),
        h('div', { class: 'how' }, ...HOW.map(([ic, t, more]) => h('div', null, h('span', null, ic), h('b', null, t), note(more))))];
export const openHelp = () => openModal('❓ Как играть', h('div', null, ...helpView()), { cls: 'wide' });
export function openMenu() {
  const body = h('div', { class: 'menu' },
    h('button', { class: 'primary', onclick: () => closeModal() }, '▶ Продолжить'),
    h('button', { onclick: () => { save(); toast('Игра сохранена 💾'); } }, '💾 Сохранить сейчас'),
    h('button', { onclick: () => { initAudio(); setMuted(!isMuted()); closeModal(); } }, isMuted() ? '🔊 Включить звук' : '🔇 Выключить звук'),
    h('button', { onclick: (e) => { toggleEco(); e.currentTarget.textContent = ecoLabel(); } }, ecoLabel()),
    h('button', { onclick: (e) => { cycleText(); e.currentTarget.textContent = textLabel(); } }, textLabel()),
    h('button', { onclick: openCloudMenu }, getMode() === 'cloud' ? '☁️ Облако: сохранено в аккаунте' : '☁️ Облачное сохранение'),
    canFullscreen && h('button', { onclick: () => { closeModal(); toggleFullscreen(); } }, isFullscreen() ? '🗗 Выйти из полного экрана' : '⛶ Во весь экран'),
    h('button', { onclick: () => { closeModal(); openJournal('help'); } }, '❓ Управление и подсказки'),
    h('button', { onclick: () => S.hooks.toMenu && S.hooks.toMenu() }, '🏠 В главное меню'),
    h('button', { class: 'danger', onclick: () => askConfirm('🌱 Новая игра', 'Текущий остров будет удалён, и всё начнётся с самого начала.', 'Начать заново', () => S.hooks.newGame && S.hooks.newGame()) }, '🌱 Новая игра'),
    h('p', { class: 'muted' }, `День ${day() + 1} · 💾 авто`));
  openModal('⚙️ Меню', body, { cls: 'narrow' });
}
export function openWardrobe() {
  const p = G.player, home = homeOf();
  const body = h('div', { class: 'ward' });
  const draw = () => {
    body.replaceChildren(
      h('h3', null, 'Цвет одежды'), h('div', { class: 'swatches' }, ...SHIRTS.map((c, i) => h('button', { class: 'sw' + (p.outfit.shirt === i ? ' on' : ''), style: `background:${c}`, onclick: () => { p.outfit.shirt = i; draw(); } }))),
      h('h3', null, 'Головной убор'), h('div', { class: 'opts' }, ...HATS.map((n, i) => h('button', { class: p.outfit.hat === i ? 'on' : '', onclick: () => { p.outfit.hat = i; draw(); } }, n))));
    if (home && home.lvl > 1) body.append(
      h('h3', null, 'Стены'), h('div', { class: 'swatches' }, ...WALL_STYLES.map((c, i) => h('button', { class: 'sw' + (home.in.wall === i ? ' on' : ''), title: WALL_NAMES[i], style: `background:${c}`, onclick: () => { setStyle(home, 'wall', i); draw(); } }))),
      h('h3', null, 'Пол'), h('div', { class: 'swatches' }, ...FLOOR_STYLES.map((c, i) => h('button', { class: 'sw' + (home.in.floor === i ? ' on' : ''), title: FLOOR_NAMES[i], style: `background:linear-gradient(135deg,${c[0]} 50%,${c[1]} 50%)`, onclick: () => { setStyle(home, 'floor', i); draw(); } }))));
  };
  draw();
  openModal('👕 Гардероб и отделка', body, { cls: 'narrow' });
}
S.hooks.openWardrobe = openWardrobe;
S.hooks.showLetter = (L) => {
  openModal('✉️ Письмо', h('div', { class: 'letter' }, h('p', null, L.text), h('p', { class: 'from' }, '— ' + L.from), h('div', { class: 'gift' }, 'В конверте: ', ...Object.entries(L.gift).map(([k, v]) => h('span', { class: 'chip' }, `${v}${itemIcon(k)} ${itemName(k)}`)))), { cls: 'narrow paper' });
};
const goods = (o) => Object.entries(o).map(([k, v]) => h('span', { class: 'chip' }, `${v}${itemIcon(k)} ${itemName(k)}`));
S.hooks.openTraveler = (story, gift, trades) => {
  const list = h('div', { class: 'trades' });
  const draw = () => list.replaceChildren(...trades.map((t) => {
    const full = Object.entries(t.get).some(([k, v]) => eco.space(k) < v), poor = !eco.canAfford(t.give);
    return h('div', { class: 'trade' },
      h('div', null, ...goods(t.give), ' → ', ...goods(t.get),
        h('small', { class: poor || full ? 'miss' : '' }, full ? 'склад полон' : 'есть ' + Object.keys(t.give).map((k) => `${eco.count(k)}${itemIcon(k)}`).join(' '))),
      h('button', { disabled: t.done || poor || full, onclick: () => { if (doTrade(t)) draw(); } }, t.done ? '✓' : 'Обменять'));
  }));
  draw();
  openModal('🧳 Путник у костра', h('div', { class: 'letter' }, h('p', null, '«' + story + '»'),
    gift ? h('div', { class: 'gift' }, 'Путник оставил тебе: ', ...goods(gift)) : null,
    h('h3', null, 'Обмен'), list), { cls: 'narrow paper' });
};
export function openIntro(onStart) {
  const touch = isTouch();
  const step = (ic, title, more) => h('div', null, h('span', null, ic), h('b', null, title), note(more));
  openModal('🏝️ Уютный остров', h('div', { class: 'intro' },
    h('div', { class: 'how big' },
      step('🎯', 'Нажимай — идти и собирать', 'На землю — идти. На траву, камни, ягоды и деревья — собрать.'),
      step('🔨', 'Строй из панели снизу', touch ? 'Выбери постройку, коснись земли и нажми «✓». Один палец двигает камеру, два — масштаб и поворот. Долгое нажатие на карточку — описание.' : 'Выбери постройку и кликни по земле. R — повернуть, ПКМ — отмена, колесо — масштаб, Alt (⌥) + перетаскивание — крутить камеру.'),
      step('🔗', 'Ставь вплотную — работают вместе', 'Бак + дождесборник, котелок + костёр, ящик + курятник…')),
    h('button', { class: 'primary big', onclick: () => { closeModal(); onStart && onStart(); } }, 'Начать жить 🌿')), { cls: 'narrow paper', sticky: true, noClose: true, note: 'Здесь нет зомби и паники — только тихий остров, костёр, чайник и всё время мира.' });
}
