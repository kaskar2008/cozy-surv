// Данные страницы сравнения models.html. Модель — 'пак/файл'; '+' — несколько деталей, показываются рядом.
const N = 'nature/', S = 'survival/', T = 'town/', H = 'holiday/', C = 'pets/';
const many = (pack, ...names) => names.map((n) => pack + n).join('+');

// [раздел, id постройки, вариант A, вариант B, параметры]
export const ROWS = [
  ['Жильё', 'home', S + 'tent-canvas', N + 'tent_detailedOpen', { lvl: 1, max: 2000 }],
  ['Жильё', 'home', many(H, 'cabin-wall', 'cabin-doorway', 'cabin-window-a', 'cabin-corner', 'cabin-roof'), many(T, 'wall-wood', 'wall-wood-door', 'wall-wood-window-glass', 'roof-gable'), { lvl: 2, max: 2000, parts: true }],
  ['Жильё', 'chimney', T + 'chimney', T + 'chimney-top'],
  ['Жильё', 'porch', many(T, 'planks', 'pillar-wood', 'overhang'), S + 'structure', { parts: true }],

  ['Лагерь', 'campfire', S + 'campfire-pit', N + 'campfire_stones'],
  ['Лагерь', 'log_seat', N + 'stump_round', S + 'tree-log-small'],
  ['Лагерь', 'bench', H + 'bench', H + 'bench-short'],
  ['Лагерь', 'hammock', S + 'bedroll-frame', S + 'bedroll'],
  ['Лагерь', 'woodshed', N + 'log_stackLarge', S + 'resource-wood'],
  ['Лагерь', 'drying_rack', S + 'campfire-fishing-stand', null],

  ['Склад', 'crate', S + 'box', S + 'box-large'],
  ['Склад', 'barrel', S + 'barrel', S + 'barrel-open'],
  ['Склад', 'shed', many(S, 'structure', 'structure-roof'), null, { parts: true }],
  ['Склад', 'cellar', S + 'floor-hole', null],

  ['Вода', 'rain_collector', many(S, 'structure-canvas', 'barrel-open'), null, { parts: true }],
  ['Вода', 'fountain', T + 'fountain-round', T + 'fountain-square', { max: 2000 }],
  ['Вода', 'dock', N + 'bridge_wood', S + 'floor', { fit: 'tile' }],

  ['Огород', 'plot', N + 'crops_dirtRow', N + 'crops_dirtDoubleRow', { fit: 'tile' }],
  ['Огород', 'raised_bed', many(N, 'crops_dirtDoubleRow', 'fence_simpleLow'), null, { parts: true }],
  ['Огород', 'flower_bed', 'own/0', 'own/1'],
  ['Огород', 'windmill', T + 'windmill', null, { max: 2000, note: 'в паке только лопасти, башня остаётся наша' }],
  ['Огород', 'oak_sapling', N + 'tree_small', N + 'tree_oak'],
  ['Огород', 'bush_sapling', 'own/0', 'own/1'],
  ['Огород', 'apple_sapling', N + 'tree_fat', S + 'tree'],

  ['Мастерские', 'workbench', S + 'workbench', S + 'workbench-anvil'],
  ['Мастерские', 'quern', S + 'workbench-grind', null],
  ['Мастерские', 'ferment', S + 'barrel-open', null],

  ['Свет', 'lantern', H + 'lantern', T + 'lantern'],
  ['Свет', 'paper_lantern', H + 'lantern-hanging', null],

  ['Энергия', 'string_lights', H + 'lights-colored', null],

  ['Уют снаружи', 'path_dirt', N + 'ground_pathTile', null, { fit: 'tile' }],
  ['Уют снаружи', 'path_cobble', N + 'path_stone', null, { fit: 'tile' }],
  ['Уют снаружи', 'path_wood', N + 'path_wood', S + 'floor', { fit: 'tile' }],
  ['Уют снаружи', 'fence', N + 'fence_simple', T + 'fence', { fit: 'tile', mask: 5 }],
  ['Уют снаружи', 'gate', N + 'fence_gate', T + 'fence-gate', { fit: 'tile', mask: 5 }],
  ['Уют снаружи', 'hedge', T + 'hedge', T + 'hedge-large', { fit: 'tile', mask: 5 }],
  ['Уют снаружи', 'statue', C + 'animal-cat', N + 'statue_obelisk', { stone: true }],
  ['Уют снаружи', 'signpost', S + 'signpost-single', N + 'sign'],
  ['Уют снаружи', 'snowman', H + 'snowman', null],
  ['Уют снаружи', 'cat_house', S + 'tent-canvas-half', null],
  ['Уют снаружи', 'sunflowers', 'own/0', 'own/1'],
  ['Уют снаружи', 'lavender', 'own/0', 'own/1'],
  ['Уют снаружи', 'rowboat', N + 'canoe', null],

  ['Досуг', 'garden_set', many(T, 'stall-red', 'stall-stool'), null, { parts: true }],
  ['Досуг', 'sauna', many(H, 'cabin-wall', 'cabin-doorway', 'cabin-roof'), null, { parts: true, max: 2000 }],
];

const chars = (...ids) => ids.map((i) => 'mini/character-' + i);
// Персонажи и животные: ours — что рисует игра, models — варианты на выбор
export const ACTORS = [
  { name: 'Игрок', ours: 'player', max: 1600, cols: [{ title: 'A · Kenney Mini', models: chars('male-a', 'male-b', 'male-c', 'male-d', 'male-e', 'male-f', 'female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f') },
    { title: 'B · KayKit', models: ['kaykit/Knight', 'kaykit/Mage', 'kaykit/Ranger', 'kaykit/Rogue', 'kaykit/Barbarian'] }] },
  { name: 'Путник', ours: 'traveler', max: 1700, cols: [{ title: 'A · Kenney Mini', models: chars('male-d', 'male-b', 'male-f', 'female-e', 'worker') },
    { title: 'B · KayKit в плаще', models: ['kaykit/Rogue_Hooded', 'kaykit/Mage'] }] },
  { name: 'Кот', ours: 'cat', max: 1800, cols: [{ title: 'A · Cube Pets', models: ['pets/animal-cat', 'pets/animal-fox'] }, null] },
  { name: 'Пёс', ours: 'dog', max: 1800, cols: [{ title: 'A · Cube Pets', models: ['pets/animal-dog', 'pets/animal-beaver'] }, null] },
  { name: 'Курица', ours: null, max: 700, cols: [{ title: 'A · Cube Pets', models: ['pets/animal-chick', 'pets/animal-parrot'] }, null] },
];

export const KAYKIT_ANIMS = ['kaykit/Rig_Medium_General', 'kaykit/Rig_Medium_MovementBasic'];
// общее «действие» → название клипа в каждом наборе (первое, что найдётся у модели); null — такого клипа нет
export const ACTIONS = {
  idle: { title: 'Стоит', fx: null, clips: ['idle', 'Idle_A'] },
  walk: { title: 'Идёт', fx: null, moving: true, clips: ['walk', 'Walking_A'] },
  sit: { title: 'Сидит', fx: 'sit', clips: ['sit'] },
  pick: { title: 'Подбирает', fx: 'pick', clips: ['pick-up', 'PickUp', 'eat'] },
  chop: { title: 'Рубит', fx: 'chop', clips: ['attack-melee-right', 'Use_Item'] },
};
