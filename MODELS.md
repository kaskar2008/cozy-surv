# Открытые low-poly модели: варианты замены

Подборка от 14.12.2026.

**Сравнение вживую:** `npm run dev`, затем открыть `/models.html` (наши модели рядом с вариантами, тот же свет и угол камеры). Модели лежат в `models-demo/` (в git не попадают). Скачаны: Kenney Nature, Survival, Fantasy Town, Holiday, Mini Characters, Cube Pets и бесплатный KayKit Adventurers 2.0. Их треугольники посчитаны по файлам. Остальные модели из таблиц ниже (Hex, KK-…, Furniture, отдельные модели с Poly Pizza) не скачивались; их числа взяты с Poly Pizza.

## Что уже в игре

По отметкам из `models.html` (`models-choice.json`) в игру перенесены 22 модели из паков; «оставить нашу» — без изменений.
Клумбе, ягодному кусту, подсолнухам и лаванде паки не подошли — нарисованы свои (`js/data/plants.js`), выбранные варианты тоже в игре.

- `node tools/convert-models.mjs` — пересобирает `js/data/meshes.js` из `models-demo/*.glb` (сами паки в репозиторий не входят, все CC0).
- `js/core/mesh.js` — рисует эти треугольники той же «кистью», что и остальное, поэтому стройка, призрак и контур работают как раньше.
- Nature Kit перекрашен в палитру игры (цвета — в начале конвертера).
- Дерево из пака — только дубы (сосны и берёзы свои), зимой остаётся наше голое дерево.
- Коты и пёс сохранили окрасы; шаг, сон и хвост анимируются в `js/render/entities.js`.
- Путник (KayKit Rogue) — 7185 △ при прежнем потолке 1700; виден только когда приходит в гости, сборка кадра ≈0,7 мс.

## Что выяснилось после скачивания

- **Kenney Mini Characters:** 690–950 △, 32 клипа — укладываются в бюджет. Есть `idle`, `walk`, `sprint`, `sit`, `pick-up`, `crouch`, `attack-melee-right`, `interact-right` и другие.
- **KayKit Adventurers: не подходит по нагрузке** — 5800–8900 △ на персонажа, в 10 раз тяжелее нашего. В бесплатной версии 26 клипов (стоит, ходьба, бег, прыжки, подбор, использование), сидения и рубки нет.
- **Cube Pets:** кот 684 △, пёс и цыплёнок по 490 △; клипы `idle`, `walk`, `run`, `eat`, `dance`, два жеста.
- **Nature Kit** использует свою палитру (бирюзовая зелень, персиковое дерево) и в игре выбивается. Цвета заданы материалами, их можно перекрасить под нашу палитру при импорте.
- **Town `windmill`** — только лопасти, **`watermill`** — только колесо.
- **Дом и хижина** из `cabin-*` / `wall-*` — это отдельные детали, сборку нужно делать.

## Коротко

- **База:** наборы Kenney (CC0) — Nature, Survival, Fantasy Town, Holiday, Furniture. Один автор, один стиль.
- **Пробелы:** Quaternius и KayKit (CC0).
- **Не заменять то, чего в открытых наборах нет:** провода, гирлянды, качели, ульи, граммофон и т. п.
- **Персонаж:** Kenney Mini Characters; запасной вариант — Quaternius на 1.2–1.6 тыс. △.

## Бюджет полигонов

| Что | Сейчас, △ | Потолок для замены |
|---|---|---|
| Обычная постройка | 30–300 | ~600–700 |
| Единичная крупная (дом, мельница, колодец) | 40–200 | ~2000 |
| Игрок | 530–1170 (с венком) | ~1600 |
| NPC-путник | 630 | ~1700 |
| Кот / пёс | 338 / 352 | ~1800 |
| Подсолнухи / лаванда | 4854 / 3182 | замена **снизит** нагрузку |

Оценка: 100 построек по +300 △ — это около +60 тыс. △ с тенями, то есть +10–15% к кадру (460 тыс. △ по прежнему замеру). Draw call'ы не вырастут, если при импорте перевести цвета моделей в цвета вершин и оставить общий материал игры.

## Паки

| Сокращение | Пак |
|---|---|
| Nature | [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) |
| Survival | [Kenney Survival Kit](https://kenney.nl/assets/survival-kit) |
| Town | [Kenney Fantasy Town Kit](https://kenney.nl/assets/fantasy-town-kit) |
| Holiday | [Kenney Holiday Kit](https://kenney.nl/assets/holiday-kit) |
| Furniture | [Kenney Furniture Kit](https://kenney.nl/assets/furniture-kit) |
| Hex | [KayKit Medieval Hexagon](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) |
| KK-… | прочие наборы [KayKit](https://kaylousberg.itch.io/) (Halloween, Holiday, Resource, RPG Tools, Furniture) |
| Q, K, KK со ссылкой | отдельная модель Quaternius / Kenney / KayKit на Poly Pizza, число — треугольники |

Где в таблице нет числа, смотреть на странице сравнения; для нескачанных наборов число не измерено. У части наборов KayKit есть платные расширения: перед скачиванием проверить, что нужный файл есть в бесплатной версии.

## Постройки

«Своя» — подходящей открытой модели не нашёл, оставить процедурную.

### Жильё

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Палатка (40) | Survival `tent-canvas` ([K 352](https://poly.pizza/m/LrTs3hVGXv)) | Nature `tent_detailedOpen` |
| Хижина (110) | сборка из Holiday `cabin-*` | [Q Hut 632](https://poly.pizza/m/4MJWbyd6vw) |
| Дом (126) | сборка из Town `wall-wood-*` + `roof-*` | [Q House 3.5k](https://poly.pizza/m/RSwoYSLblu) |
| Дымоход (154) | Town `chimney` | Town `chimney-base` + `chimney-top` |
| Крыльцо (64) | Town `planks` + `pillar-wood` + `overhang` | Survival `structure` |

### Лагерь

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Костёр (750) | Survival `campfire-pit` ([K 641](https://poly.pizza/m/i6UFAevfcu)) | [Q Bonfire 602](https://poly.pizza/m/Azj9hJwwwG) |
| Факел (74) | [Q Wooden Torch 286](https://poly.pizza/m/pNsfJzhXiD) | KK-RPG `torch` |
| Пенёк-сиденье (56) | Nature `stump_round` | [Q Stump 232](https://poly.pizza/m/nFvEbUX6LE) |
| Скамейка (70) | [KK Bench 44](https://poly.pizza/m/6d92UYCIC1) | Holiday `bench` |
| Гамак (254) | Своя | Survival `bedroll-frame` (раскладушка вместо гамака) |
| Дровница (698) | Nature `log_stackLarge` | [Q Logs 940](https://poly.pizza/m/fei4I7FfrJ) |
| Сушилка (494) | Survival `campfire-fishing-stand` | Hex `boatrack` |
| Котелок (110) | [Q Cooking Pot 260](https://poly.pizza/m/jAUb3FoCN7) | [Q Cauldron 1.2k](https://poly.pizza/m/QaWJOPa6Gt) |
| Чайник (166) | [Q Pot 326](https://poly.pizza/m/fyweVKYu0K) | Своя |

### Склад

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Корзина (176) | KK-Resource `Food_Basket_A_Empty` | Своя |
| Ящик (78) | [KK Crate 132](https://poly.pizza/m/yCBoU0iyOk) | Survival `box` |
| Бочка (112) | Survival `barrel` | [Q Barrel 640](https://poly.pizza/m/Eko3cjAMW9) |
| Сарай (102) | [Q Shack 804](https://poly.pizza/m/dlMcSexDWI) | Survival `structure` + `structure-roof` |
| Погреб (140) | Своя | Survival `floor-hole` + крышка |

### Вода

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Колодец (158) | Hex `building_well` | [Q Well 1.9k](https://poly.pizza/m/QlqncKYxXb) |
| Дождесборник (202) | Survival `structure-canvas` + `barrel-open` | [KK Crate 132](https://poly.pizza/m/yCBoU0iyOk) + Town `overhang` |
| Бак для воды (140) | [Q Water Tank 864](https://poly.pizza/m/XVB8vUbnZb) | KK-Resource `Fuel_A_Barrel` |
| Цистерна (84) | KK-Resource `Fuel_A_Barrels` | Своя |
| Труба (0) | Своя | [Q Pipe 224](https://poly.pizza/m/zpHDL1CzGU) |
| Дождеватель (74) | Своя | Своя |
| Насос у воды (74) | Своя | Своя |
| Поилка (32) | Hex `trough` | Hex `trough_long` |
| Уличный душ (268) | Furniture `shower` | [K Shower Round 1.2k](https://poly.pizza/m/eleYtAGZuA) |
| Купель (158) | [Q Bathtub 248](https://poly.pizza/m/wrOzCX3k48) | Furniture `bathtub` |
| Фонтан (186) | Town `fountain-round` | Town `fountain-square` |
| Выкопать пруд | Своя | Своя + Nature `lily_large` |
| Причал (130) | [Q Dock 388](https://poly.pizza/m/XViKoBh2UN) | Nature `bridge_wood` |
| Рыбная ловушка (126) | Своя | Своя |

### Огород и живность

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Грядка | Nature `crops_dirtRow` | Nature `crops_dirtDoubleRow` |
| Высокая грядка | Nature `crops_dirtDoubleRow` + `fence_simpleLow` | Своя |
| Теплица | [Q Gazebo 698](https://poly.pizza/m/xYZB1TmGMv) + наше стекло | Своя |
| Компостная куча (198) | Своя | KK-Halloween `floor_dirt_small` |
| Пугало (378) | KK-Halloween `scarecrow` | Своя |
| Клумба | Nature `flower_redA` / `flower_yellowB` | [Q Flower Bushes 580](https://poly.pizza/m/1X06RgvSr6) |
| Улей (178) | Своя | Своя |
| Курятник (106) | [Q ChickenCoop 948](https://poly.pizza/m/DM0F8siLam) | [Q Hut 632](https://poly.pizza/m/4MJWbyd6vw) |
| Козий загон (318) | Nature `fence_*` + Survival `structure-roof` | [Q Open Barn 1.6k](https://poly.pizza/m/ZIdWHxYsUv) |
| Кормушка (32) | Hex `trough` | Hex `haybale` |
| Ветряная мельница (150) | Town `windmill` (только лопасти, башня наша) | Hex `building_windmill` |
| Саженец дерева | Nature `tree_small` | Nature `tree_oak` (уменьшенный) |
| Ягодный куст | Nature `plant_bushDetailed` | [Q Bush with Berries 795](https://poly.pizza/m/TSbIxkDtxF) |
| Яблоня | Nature `tree_fat` + наши яблоки | Survival `tree` + наши яблоки |

### Мастерские

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Верстак (102) | Survival `workbench` ([K 226](https://poly.pizza/m/pX3YnfKa6Q)) | Survival `workbench-anvil` ([K 258](https://poly.pizza/m/bY1pp3kAAb)) |
| Ткацкий станок (186) | Своя | Своя |
| Жернова (106) | Survival `workbench-grind` ([K 460](https://poly.pizza/m/hnxYRW4Nx3)) | KK-RPG `grindstone` |
| Обжиговая печь (198) | [Q Oven 512](https://poly.pizza/m/VNjPRwui7t) | [KK Oven 542](https://poly.pizza/m/FGnRmwfjsT) |
| Хлебная печь (206) | [KK Oven 542](https://poly.pizza/m/FGnRmwfjsT) + Town `chimney` | Своя |
| Коптильня (136) | Своя | Town `chimney` + навес |
| Бродильная бочка (182) | Survival `barrel-open` | KK-Resource `Fuel_A_Barrel` |
| Мольберт (140) | [Easel 340, reyshape](https://poly.pizza/m/DzrGZz1LRo) | Своя |
| Уличная кухня (198) | Furniture `kitchenStove` + `table` | Town `stall` + Furniture `kitchenStove` |

### Энергия

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Солнечная панель (118) | [Q 372](https://poly.pizza/m/LbGiYP5iJu) | [Q 812](https://poly.pizza/m/ah89Y79JdT) |
| Аккумулятор (76) | [Q Battery 132](https://poly.pizza/m/MYa3uWdwPU) | [Q Battery 100](https://poly.pizza/m/OOvs45iGQg) |
| Провод (0) | Своя | Своя |
| Фонарь (64) | [KK Streetlight 176](https://poly.pizza/m/vPFSLYh6sg) | [Q Street Light 292](https://poly.pizza/m/nFwrlcLvM5) |
| Гирлянда (124) | Своя | Holiday `lights-colored` |
| Уличное радио (140) | Furniture `radio` | Furniture `speaker` |

### Свет

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Фонарик со свечой (64) | [KK Lantern 264](https://poly.pizza/m/CtHBJ1ufeW) | Holiday `lantern` |
| Бумажный фонарик (272) | Holiday `lantern-hanging` | KK-Halloween `lantern_hanging` |
| Каменный фонарь (206) | Своя | [KK Post Lantern 96](https://poly.pizza/m/ZSQ65S4lEu) |

### Уют снаружи

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Тропинка | Своя | Nature `ground_pathTile` |
| Песчаная дорожка | Своя | Своя |
| Каменная дорожка | Nature `path_stone` | [KK Path 370](https://poly.pizza/m/h6lw6yUbu7) |
| Деревянный настил | Nature `path_wood` | Survival `floor` |
| Забор (10) | Nature `fence_simple` | Town `fence` |
| Калитка (44) | Nature `fence_gate` | Town `fence-gate` |
| Живая изгородь | Town `hedge` | [Q Hedge 956](https://poly.pizza/m/df8uCl1YpK) |
| Почтовый ящик (122) | Своя | Своя |
| Скворечник (86) | [Bird House 70, Creative Trio](https://poly.pizza/m/xFKC7GxgdL) | Своя |
| Ветряные колокольчики (52) | Своя | Своя |
| Вертушка (44) | Своя | Своя |
| Каменный кот (356) | Cube Pets `animal-cat`, перекрашенный в камень | Своя |
| Садовый гном (372) | Своя | Своя |
| Арка с цветами (1202) | KK-Halloween `arch` + цветы | Своя |
| Указатель (60) | Survival `signpost-single` ([K 48](https://poly.pizza/m/D2vibGZw28)) | Nature `sign` |
| Снеговик (658) | Holiday `snowman` | KK-Holiday `snowman_A` |
| Кошкин дом (146) | Своя | Survival `tent-canvas-half` |
| Собачья будка (74) | [Q House 964](https://poly.pizza/m/YlADpCJU8U), уменьшенный | Своя |
| Подсолнухи (4854) | [Q Flower Single 162](https://poly.pizza/m/GvfHo0roi3) ×3–5 | [Q Plant Big 112](https://poly.pizza/m/uwJ1rwrZlB) + наши головки |
| Лаванда (3182) | [Q Flowers 408](https://poly.pizza/m/dOO6kMDd8L) | Nature `flower_purpleA` ×3–5 |
| Книжный ящик (90) | Furniture `bookcaseOpenLow` | KK-Furniture `shelf_B_small_decorated` |
| Кормушка для птиц (84) | Своя | Своя |
| Лодка (78) | Nature `canoe` | [Q Boat 224](https://poly.pizza/m/5UEl54KsuC) |

### Досуг

| Постройка (△) | Вариант A | Вариант B |
|---|---|---|
| Телескоп (54) | Своя | Своя |
| Граммофон (98) | Своя | Своя |
| Баня (96) | сборка из Holiday `cabin-*` + Town `chimney` | [Q Shack 804](https://poly.pizza/m/dlMcSexDWI) |
| Столик с зонтом (200) | Furniture `tableRound` + `chair` + наш зонт | Town `stall-red` + `stall-stool` |
| Качели (54) | Своя | Своя |
| Пикник (230) | Furniture `rugRectangle` + KK-Resource `Food_Basket_A_Berries` | Своя |

## Персонажи и животные

| Кто (△ сейчас) | Вариант A | Вариант B |
|---|---|---|
| Игрок (530–1170) | [Kenney Mini Characters](https://kenney.nl/assets/mini-characters): `character-male-a…g`, `character-female-a…f` (690–950) | Quaternius: [Animated 1.2k](https://poly.pizza/m/DgOCW9ZCRJ), [Man 1.2k](https://poly.pizza/m/HMnuH5geEG), [Human 1.6k](https://poly.pizza/m/c3Ibh9I3udk) |
| Путник (630) | Kenney Mini `character-male-d` + наш рюкзак (759) | [Q Wizard 1.7k](https://poly.pizza/m/o87Upt5uHX) |
| Кот (338) | [Kenney Cube Pets](https://kenney.nl/assets/cube-pets) `animal-cat` (684) | [Q Cat 1.7k](https://poly.pizza/m/2f54vbV0In) |
| Пёс (352) | Cube Pets `animal-dog` (490) | [Q Shiba Inu 1.8k](https://poly.pizza/m/y4wdQpg767) |
| Куры | Cube Pets `animal-chick` (490) | [Q Chicken 2.1k](https://poly.pizza/m/Z3RCoCYss4) (на 3 курицы тяжеловато) |
| Козы | Своя | [Q Sheep 610](https://poly.pizza/m/C39AUXUUes), без анимаций (станет овцой) |

## Свои анимации

Добавить можно, если у модели есть скелет.

| Набор | Анимации | Как добавлять свои |
|---|---|---|
| KayKit | [161 клип](https://kaylousberg.itch.io/kaykit-character-animations) в отдельном паке (не скачан) | персонажи слишком тяжёлые для игры (5800–8900 △) |
| Kenney Mini | 32 клипа внутри каждой модели | в Blender на скелете пака |
| Quaternius | свои клипы в модели; плюс [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), 120+ | библиотека сделана под свой универсальный скелет — старым моделям, вероятно, нужен ретаргетинг |

Три способа:
1. **Blender:** новый action на скелете модели → экспорт в GLB → `AnimationMixer` в Three.js. CC0 разрешает менять модели.
2. **Ретаргетинг** клипов из другой библиотеки (в Blender или `SkeletonUtils.retargetClip`).
3. **Код:** поворачивать кости на лету, как сейчас машет топором процедурный персонаж.

Статичные модели (мельница, качели) анимируются, только если подвижная часть — отдельный узел. Наш слой `anim()` (дым, огонь, куры, свечение) можно оставить поверх новых моделей.

## Что придётся сделать в коде

- Загрузчик: GLB → геометрия с цветами вершин в кэш `getModel`/`Instancer`; масштаб и поворот под клетку задать на каждую модель.
- Персонаж: `GLTFLoader`, `SkinnedMesh`, `AnimationMixer` вместо `person()` в `js/render/entities.js`.
- Сохранить выбор цвета рубашки и 4 шапки: шапки — отдельными мешами на кости головы.
- Добавить файлы моделей в офлайн-кэш; бандл вырастет.
