// Мягкие цели: журнал «Что бы ещё сделать». Никаких штрафов — только приятные награды.
import { G, season } from './state.js';
import { BDEF } from '../data/buildings/index.js';
import { S, toast } from './api.js';
import { itemIcon } from '../data/items.js';
import * as eco from './eco.js';
import { sfx } from '../core/audio.js';
import { SKILL_IDS } from '../data/skills.js';
import { levelOf } from './skills.js';
import { exploredPct } from './fog.js';

const st = (k) => G.stats[k] || 0;
const built = (id) => (G.built[id] || 0) > 0;
const anyB = (f) => { for (const b of G.bMap.values()) if (!b.bld && f(b, BDEF[b.t])) return true; return false; };
export const GOALS = [
  { id: 'fire', ic: '🔥', name: 'Первый огонь', t: 'Построй и разожги костёр', desc: 'Построй костёр (меню «Лагерь») и разожги его. Огонь — это тепло, свет и горячая еда.', ok: () => st('fires') >= 1, reward: { sticks: 6 } },
  { id: 'gather', ic: '🧺', name: 'Всё своими руками', t: 'Собери 10 ресурсов', desc: 'Собери 10 ресурсов: хворост, камни, ягоды, волокна… Просто нажимай на них.', ok: () => st('gathered') >= 10, reward: { fiber: 6 } },
  { id: 'tent', ic: '⛺', name: 'Крыша над головой', t: 'Поставь палатку', desc: 'Поставь палатку — твой первый дом.', ok: () => built('home'), reward: { cloth: 2 } },
  { id: 'drink', ic: '💧', name: 'Глоток воды', t: 'Напейся', desc: 'Напейся: из пруда, из ведра (нажми на воду в инвентаре) или из колодца.', ok: () => st('drinks') >= 1 || st('eaten') >= 1, reward: { berries: 3 } },
  { id: 'cook', ic: '🍠', name: 'Горячая еда', t: 'Приготовь еду на костре', desc: 'Приготовь что-нибудь на костре: например, печёную картошку или рыбу.', ok: () => st('cooked') >= 1, reward: { seed_tomato: 2 } },
  { id: 'bench', ic: '🔨', name: 'Верстак', t: 'Построй верстак', desc: 'Построй верстак: доски, верёвка, гвозди и всё остальное.', ok: () => built('workbench'), reward: { wood: 8 } },
  { id: 'furnish', ic: '🛏️', name: 'Домашний уют', t: '3 предмета внутри дома', desc: 'Войди в дом (нажми на него дважды) и расставь внутри 3 предмета.', ok: () => st('furn') >= 3, reward: { cloth: 4 } },
  { id: 'sleep', ic: '😴', name: 'Сладкий сон', t: 'Поспи в постели', desc: 'Поспи в постели. Ночью это особенно приятно.', ok: () => st('sleeps') >= 1, reward: { feather: 2 } },
  { id: 'plant', ic: '🌱', name: 'Первый посев', t: 'Посади что-нибудь', desc: 'Построй грядку, выбери семена и посади что-нибудь.', ok: () => st('planted') >= 1, reward: { seed_cabbage: 2 } },
  { id: 'harvest', ic: '🥕', name: 'Первый урожай', t: 'Собери урожай', desc: 'Дождись, пока вырастет, и собери урожай.', ok: () => st('harvested') >= 1, reward: { seed_wheat: 3 } },
  { id: 'tea', ic: '🍵', name: 'Время чая', t: 'Выпей травяной чай', desc: 'Поставь чайник рядом с горящим костром, завари травяной чай и выпей его.', ok: () => st('teas') >= 1, reward: { honey: 1 } },
  { id: 'rain', ic: '🌧️', name: 'Дождь в бочку', t: 'Набери дождевой воды', desc: 'Построй дождесборник и дождись дождя. Внутри — песчано-угольный фильтр.', ok: () => anyB((b, d) => d.tags.includes('rain') && (b.st.water || 0) >= 2) || st('rainstock') > 0, reward: { cloth: 2 } },
  { id: 'tank', ic: '🛢️', name: 'Про запас', t: 'Бак вплотную к дождесборнику', desc: 'Поставь бак вплотную к дождесборнику — вода начнёт копиться про запас.', ok: () => anyB((b, d) => d.tags.includes('rain') && G.comp.water.get(b.id) && S.netOf(b, 'water').cap >= 48), reward: { rope: 3 } },
  { id: 'cabin', ic: '🏠', name: 'Хижина', t: 'Улучши палатку до хижины', desc: 'Улучши палатку до хижины — комната станет просторнее.', ok: () => st('upgrades') >= 1, reward: { planks: 6 } },
  { id: 'lights', ic: '🕯️', name: 'Огоньки вечера', t: '3 источника света', desc: 'Поставь три источника света: факелы, фонари или костры.', ok: () => [...G.bMap.values()].filter((b) => BDEF[b.t].light).length >= 3, reward: { wax: 2 } },
  { id: 'eggs', ic: '🥚', name: 'Свежие яйца', t: 'Собери яйца', desc: 'Построй курятник, накорми и напои кур — и собери яйца.', ok: () => st('eggs') >= 1, reward: { feather: 2 } },
  { id: 'honey', ic: '🍯', name: 'Сладкая жизнь', t: 'Получи мёд', desc: 'Улей и цветы рядом — мёд не заставит себя ждать.', ok: () => st('honey') >= 1, reward: { wax: 2 } },
  { id: 'fish', ic: '🎣', name: 'Рыбацкая удача', t: 'Поймай 3 рыбы', desc: 'Сделай удочку (кнопка 🛠️ — крафт) и поймай 3 рыбы.', ok: () => st('fish') >= 3, reward: { rope: 2 } },
  { id: 'bread', ic: '🍞', name: 'Запах хлеба', t: 'Испеки хлеб', desc: 'Пшеница → жернова → мука → печь. Испеки хлеб.', ok: () => !!(G.stats.cookedItems || {}).bread, reward: { honey: 2 } },
  { id: 'pie', ic: '🥧', name: 'Пирог на столе', t: 'Испеки пирог', desc: 'Испеки яблочный или ягодный пирог.', ok: () => !!((G.stats.cookedItems || {}).apple_pie || (G.stats.cookedItems || {}).berry_pie), reward: { seed_strawberry: 3 } },
  { id: 'sprinkler', ic: '💦', name: 'Автополив', t: 'Поставь дождеватель у грядок', desc: 'Проведи трубы и поставь дождеватель рядом с грядками.', ok: () => anyB((b) => b.t === 'sprinkler' && G.comp.water.get(b.id) && S.netOf(b, 'water').stock > 0), reward: { scrap: 3 } },
  { id: 'winter', ic: '❄️', name: 'Дожить до зимы', t: 'Дождись зимы', desc: 'Дождись первого снега. Запасись дровами и горячим чаем.', ok: () => season() === 3 || st('seasons') >= 3, reward: { cloth: 4 } },
  { id: 'wint_harv', ic: '🏡', name: 'Зимний урожай', t: 'Урожай в теплице зимой', desc: 'Собери урожай в теплице, когда за стеклом снег.', ok: () => st('winterHarvest') >= 1, reward: { seed_pumpkin: 2 } },
  { id: 'solar', ic: '☀️', name: 'Электричество', t: 'Фонарь на солнечной панели', desc: 'Солнечная панель + провод + фонарь: пусть вечером загорится свет.', ok: () => anyB((b, d) => d.light?.on === 'power' && b.st.powered), reward: { glass: 2 } },
  { id: 'bath', ic: '🛁', name: 'Банный день', t: 'Прими ванну или баню', desc: 'Прими ванну в купели, в доме или попарься в бане.', ok: () => st('baths') + st('saunas') >= 1, reward: { rope: 2 } },
  { id: 'pet', ic: '🐈', name: 'Новый друг', t: 'Погладь нового друга', desc: 'Построй кошкин дом или будку — и погладь того, кто там поселится.', ok: () => st('pets') >= 1, reward: { fish: 2 } },
  { id: 'stars', ic: '🔭', name: 'Звёздная ночь', t: 'Посмотри в телескоп ночью', desc: 'Посмотри на звёзды в телескоп ночью.', ok: () => st('stars') >= 1, reward: { glass: 1 } },
  { id: 'letters', ic: '✉️', name: 'Весточки', t: 'Прочти 3 письма', desc: 'Почтовый ящик: прочти три письма.', ok: () => st('letters') >= 3, reward: { seed_flower: 3 } },
  { id: 'paint', ic: '🎨', name: 'Художник', t: 'Нарисуй и повесь картину', desc: 'Нарисуй картину на мольберте и повесь её на стену.', ok: () => st('paintings') >= 1 && built('painting'), reward: { cloth: 3 } },
  { id: 'guest', ic: '🧳', name: 'Гость у костра', t: 'Поговори с путником', desc: 'Вечером к огню иногда выходят путники. Поговори с одним из них.', ok: () => st('guests') >= 1, reward: { honey: 2 } },
  { id: 'photo', ic: '📷', name: 'Фотограф', t: 'Сделай снимок', desc: 'Сделай снимок острова — кнопка 📷 сверху.', ok: () => st('photos') >= 1, reward: { flowers: 3 } },
  { id: 'rainbow', ic: '🌈', name: 'Радуга', t: 'Дождись радуги', desc: 'Иногда после дождя на небе появляется радуга. Подожди.', ok: () => st('rainbows') >= 1, reward: { honey: 1 } },
  { id: 'concert', ic: '🎹', name: 'Домашний концерт', t: 'Сыграй музыку', desc: 'Сыграй на гитаре или пианино.', ok: () => st('played') >= 1, reward: { wax: 2 } },
  { id: 'garden', ic: '🧑‍🌾', name: 'Огородник', t: 'Собери 10 урожаев', desc: 'Собери 10 урожаев.', ok: () => st('harvested') >= 10, reward: { seed_corn: 3 } },
  { id: 'snowman', ic: '⛄', name: 'Снеговик', t: 'Слепи снеговика', desc: 'Зимой слепи снеговика (меню «Уют снаружи»).', ok: () => built('snowman'), reward: { cloth: 2 } },
  { id: 'house', ic: '🏡', name: 'Настоящий дом', t: 'Улучши хижину до дома', desc: 'Улучши хижину до дома.', ok: () => anyB((b, d) => d.home && b.lvl >= 3), reward: { glass: 4 } },
  { id: 'cozy40', ic: '☕', name: 'Уютно', t: 'Уют 40', desc: 'Доведи «уют» до 40.', ok: () => G.cozy.total >= 40, reward: { wax: 3 } },
  { id: 'cozy100', ic: '🧸', name: 'Очень уютно', t: 'Уют 100', desc: 'Доведи «уют» до 100.', ok: () => G.cozy.total >= 100, reward: { glass: 4 } },
  { id: 'explore30', ic: '🧭', name: 'За околицей', t: 'Разведай 30% острова', desc: 'Разведай 30% острова: туман отступает там, где ты ходишь.', ok: () => exploredPct() >= .3, reward: { rope: 3 } },
  { id: 'explore60', ic: '🗺️', name: 'Знаток острова', t: 'Разведай 60% острова', desc: 'Разведай 60% острова.', ok: () => exploredPct() >= .6, reward: { glass: 3 } },
  { id: 'explore95', ic: '🏝️', name: 'Весь остров как на ладони', t: 'Разведай 95% острова', desc: 'Разведай почти весь остров (95%).', ok: () => exploredPct() >= .95, reward: { honey: 4 } },
  { id: 'skill3', ic: '🌟', name: 'Набираюсь опыта', t: 'Навык 3 уровня', desc: 'Подними любой навык до 3 уровня (кнопка 🌟).', ok: () => SKILL_IDS.some((id) => levelOf(id) >= 3), reward: { wax: 2 } },
  { id: 'skill5', ic: '🏅', name: 'Знаток своего дела', t: 'Навык 5 уровня', desc: 'Подними любой навык до 5 уровня.', ok: () => SKILL_IDS.some((id) => levelOf(id) >= 5), reward: { glass: 3 } },
  { id: 'skillall', ic: '🎓', name: 'На все руки', t: 'Все навыки 2 уровня', desc: 'Подними все навыки хотя бы до 2 уровня.', ok: () => SKILL_IDS.every((id) => levelOf(id) >= 2), reward: { honey: 4 } },
  { id: 'cozy200', ic: '🌈', name: 'Райский уголок', t: 'Уют 200', desc: 'Доведи «уют» до 200. Дальше можно просто жить.', ok: () => G.cozy.total >= 200, reward: { honey: 5 } },
];
export function checkGoals() {
  for (const g of GOALS) {
    if (G.goals[g.id]) continue;
    let ok = false; try { ok = g.ok(); } catch (e) { }
    if (!ok) continue;
    G.goals[g.id] = 1;
    for (const k in g.reward) eco.add(k, g.reward[k]);
    toast(`${g.ic} Цель выполнена: ${g.name}  ·  ${Object.entries(g.reward).map(([k, v]) => `+${v}${itemIcon(k)}`).join(' ')}`, 'goal');
    sfx('chime');
    S.hooks.onGoal && S.hooks.onGoal(g);
  }
}
// Прогресс — у целей со счётчиком. Короткая формулировка — поле t, desc открывается сноской.
const PROG = {
  gather: () => [st('gathered'), 10], furnish: () => [st('furn'), 3], fish: () => [st('fish'), 3], letters: () => [st('letters'), 3], garden: () => [st('harvested'), 10],
  lights: () => [[...G.bMap.values()].filter((b) => BDEF[b.t].light).length, 3],
  cozy40: () => [G.cozy.total, 40], cozy100: () => [G.cozy.total, 100], cozy200: () => [G.cozy.total, 200],
  explore30: () => [exploredPct() * 100, 30], explore60: () => [exploredPct() * 100, 60], explore95: () => [exploredPct() * 100, 95],
};
export function goalProg(g) { try { const p = PROG[g.id]; if (!p) return null; const [c, m] = p(); return `${Math.min(m, Math.floor(c))}/${m}`; } catch (e) { return null; } }
export const goalReward = (g) => Object.entries(g.reward).map(([k, v]) => `+${v}${itemIcon(k)}`).join(' ');
export const nextGoals = (n = 3) => GOALS.filter((g) => !G.goals[g.id]).slice(0, n);
