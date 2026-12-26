// NÁUFRAGO / LOST ISLAND — archipiélago, habitantes, narrativa, clima y progresión.

export const SEASONS = ['Estación de lluvias', 'Estación seca', 'Estación de calmas', 'Estación de brisas'];

// Patrones de clima deterministas por día (hora local 0-24). El día 1 empieza a las 06:00.
export const WEATHER_DAYS = [
  { label: 'Brisa matinal', periods: [{ from: 0, to: 10.5, type: 'despejado' }, { from: 10.5, to: 13.5, type: 'lluvia' }, { from: 13.5, to: 24, type: 'nublado' }], tempDay: 28, tempNight: 22, wind: 8 },
  { label: 'Tormenta tropical', periods: [{ from: 0, to: 8, type: 'nublado' }, { from: 8, to: 15, type: 'tormenta' }, { from: 15, to: 24, type: 'lluvia' }], tempDay: 25, tempNight: 21, wind: 16 },
  { label: 'Cielos abiertos', periods: [{ from: 0, to: 24, type: 'despejado' }], tempDay: 30, tempNight: 23, wind: 6 },
  { label: 'Calor de mediodía', periods: [{ from: 0, to: 11, type: 'despejado' }, { from: 11, to: 17, type: 'calor' }, { from: 17, to: 24, type: 'despejado' }], tempDay: 34, tempNight: 25, wind: 5 },
  { label: 'Lluvia pasajera', periods: [{ from: 0, to: 9, type: 'lluvia' }, { from: 9, to: 16, type: 'nublado' }, { from: 16, to: 19, type: 'lluvia' }, { from: 19, to: 24, type: 'nublado' }], tempDay: 26, tempNight: 21, wind: 11 },
  { label: 'Nubes y claros', periods: [{ from: 0, to: 12, type: 'nublado' }, { from: 12, to: 24, type: 'despejado' }], tempDay: 29, tempNight: 22, wind: 9 },
  { label: 'Tormenta nocturna', periods: [{ from: 0, to: 5, type: 'lluvia' }, { from: 5, to: 14, type: 'nublado' }, { from: 14, to: 18, type: 'despejado' }, { from: 18, to: 24, type: 'tormenta' }], tempDay: 27, tempNight: 22, wind: 14 },
];

export const WEATHER_TYPES = {
  despejado: { label: 'Despejado', icon: 'sun', rain: 0, wind: 0, light: 1 },
  nublado: { label: 'Nublado', icon: 'cloud', rain: 0, wind: 0.2, light: 0.78 },
  lluvia: { label: 'Lluvia', icon: 'rain', rain: 0.65, wind: 0.5, light: 0.6 },
  tormenta: { label: 'Tormenta', icon: 'storm', rain: 1, wind: 1, light: 0.42 },
  calor: { label: 'Calor intenso', icon: 'heat', rain: 0, wind: 0.15, light: 1.08 },
};

// ---------------------------------------------------------------------------
// ARCHIPIÉLAGO: 6 islas mayores (major_00..05) y 12 islotes (minor_00..11)
// chart: posición normalizada en la carta náutica; sectors: coste base de travesía.
// ---------------------------------------------------------------------------
export const ISLANDS = {
  major_00: {
    id: 'major_00', name: 'Isla Coral', kind: 'major', w: 192, h: 136, seed: 110729, chart: { nx: 0.42, ny: 0.58 }, sectors: 0, shape: 'round',
    biome: { mos: 0.0, rock: 0.0, reef: 0.55, mangrove: 0.45, heat: 0.0 }, temp: 'Cálida', color: '#66b85a',
    desc: 'Tu hogar tras el naufragio. Selva, playas doradas y un arrecife que despierta con la bajamar.',
    mapFragments: true,
    pois: [
      { type: 'diary', id: 'diary_01', clueId: 'c1', near: 'camp', dx: 6, dy: -4 },
      { type: 'npc', id: 'npc_tomas', npcId: 'tomas', near: 'camp', dx: -7, dy: 1 },
      { type: 'wreck', id: 'wreck_01', near: 'camp', dx: -15, dy: 4, where: 'beach' },
      { type: 'npc', id: 'npc_marina', npcId: 'marina', near: 'camp', dx: 9, dy: -7 },
      { type: 'ruin', id: 'ruin_01', near: 'frac', fx: 0.66, fy: 0.36, where: 'dry' },
      { type: 'cave', id: 'cave_01', near: 'frac', fx: 0.73, fy: 0.29, where: 'cave' },
      { type: 'tower', id: 'tower_01', near: 'frac', fx: 0.29, fy: 0.25, where: 'high' },
      { type: 'diary', id: 'diary_02', clueId: 'c2', near: 'poi', anchor: 'tower_01', dx: 3, dy: 2 },
      { type: 'tidewreck', id: 'tidewreck_01', near: 'frac', fx: 0.70, fy: 0.57, where: 'shallow' },
      { type: 'npc', id: 'npc_iker', npcId: 'iker', near: 'frac', fx: 0.67, fy: 0.63, where: 'land' },
      { type: 'wreck', id: 'wreck_02', near: 'frac', fx: 0.80, fy: 0.74, where: 'beach' },
    ],
  },
  major_01: {
    id: 'major_01', name: 'Isla Ceniza', kind: 'major', w: 136, h: 112, seed: 220411, chart: { nx: 0.635, ny: 0.265 }, sectors: 4, shape: 'pear',
    biome: { mos: -0.2, rock: 0.24, reef: 0.1, mangrove: 0.0, heat: 0.08 }, temp: 'Seca y ventosa', color: '#a58f72',
    desc: 'Laderas de ceniza, vetas de cobre y cabras montesas. Aquí se alza la primera estación meteorológica.',
    pois: [
      { type: 'npc', id: 'npc_mateo', npcId: 'mateo', near: 'port', dx: 6, dy: -4 },
      { type: 'station', id: 'station_ceniza', near: 'frac', fx: 0.46, fy: 0.30, where: 'high' },
      { type: 'cave', id: 'cave_ceniza', near: 'frac', fx: 0.63, fy: 0.50, where: 'cave' },
      { type: 'diary', id: 'diary_03', clueId: 'c3', near: 'poi', anchor: 'station_ceniza', dx: 3, dy: 2 },
      { type: 'wreck', id: 'wreck_03', near: 'frac', fx: 0.78, fy: 0.70, where: 'beach' },
    ],
  },
  major_02: {
    id: 'major_02', name: 'Isla Liana', kind: 'major', w: 140, h: 116, seed: 330557, chart: { nx: 0.245, ny: 0.32 }, sectors: 3, shape: 'lobed',
    biome: { mos: 0.28, rock: -0.05, reef: 0.1, mangrove: 0.3, heat: 0.05 }, temp: 'Húmeda', color: '#3f9a5a',
    desc: 'Selva espesa, lianas gigantes y ruinas cubiertas de musgo. Aquí vive Elena, la botánica.',
    pois: [
      { type: 'npc', id: 'npc_elena', npcId: 'elena', near: 'port', dx: 6, dy: -4 },
      { type: 'ruin', id: 'ruin_02', near: 'frac', fx: 0.55, fy: 0.38, where: 'dry' },
      { type: 'diary', id: 'diary_04', clueId: 'c4', near: 'poi', anchor: 'ruin_02', dx: -3, dy: 2 },
      { type: 'cave', id: 'cave_liana', near: 'frac', fx: 0.34, fy: 0.34, where: 'cave' },
    ],
  },
  major_03: {
    id: 'major_03', name: 'Isla Espejo', kind: 'major', w: 144, h: 112, seed: 440713, chart: { nx: 0.725, ny: 0.625 }, sectors: 4, shape: 'lagoon',
    biome: { mos: 0.18, rock: -0.05, reef: 0.9, mangrove: 0.8, heat: 0.02 }, temp: 'Tropical', color: '#55b9b1',
    desc: 'Laguna turquesa, manglares y un arrecife enorme. El pescador Kai conoce cada corriente.',
    pois: [
      { type: 'npc', id: 'npc_kai', npcId: 'kai', near: 'port', dx: 5, dy: -3 },
      { type: 'station', id: 'station_espejo', near: 'frac', fx: 0.38, fy: 0.34, where: 'high' },
      { type: 'buoy', id: 'buoy_01', near: 'frac', fx: 0.76, fy: 0.56, where: 'shallow' },
      { type: 'diary', id: 'diary_05', clueId: 'c5', near: 'poi', anchor: 'station_espejo', dx: 3, dy: 2 },
      { type: 'wreck', id: 'wreck_04', near: 'frac', fx: 0.24, fy: 0.72, where: 'beach' },
    ],
  },
  major_04: {
    id: 'major_04', name: 'Isla Hueso', kind: 'major', w: 136, h: 112, seed: 550921, chart: { nx: 0.255, ny: 0.765 }, sectors: 4, shape: 'claw',
    biome: { mos: -0.22, rock: 0.08, reef: 0.15, mangrove: 0.0, heat: 0.14 }, temp: 'Árida', color: '#c2a35c',
    desc: 'Bosque seco, huesos de ballena y jabalíes al atardecer. Rosa, cazadora, tiene aquí su refugio.',
    pois: [
      { type: 'npc', id: 'npc_rosa', npcId: 'rosa', near: 'port', dx: 6, dy: -4 },
      { type: 'ruin', id: 'ruin_03', near: 'frac', fx: 0.52, fy: 0.40, where: 'dry' },
      { type: 'diary', id: 'diary_06', clueId: 'c6', near: 'poi', anchor: 'ruin_03', dx: 3, dy: 2 },
      { type: 'wreck', id: 'wreck_05', near: 'frac', fx: 0.28, fy: 0.72, where: 'beach' },
    ],
  },
  major_05: {
    id: 'major_05', name: 'Isla Faro', kind: 'major', w: 116, h: 108, seed: 660137, chart: { nx: 0.50, ny: 0.145 }, sectors: 4, shape: 'needle',
    biome: { mos: -0.08, rock: 0.3, reef: 0.2, mangrove: 0.0, heat: -0.08 }, temp: 'Fresca', color: '#8b9a9d',
    desc: 'Acantilados azotados por el viento. El viejo farero Bruno cuida la tercera estación y el último faro.',
    pois: [
      { type: 'npc', id: 'npc_bruno', npcId: 'bruno', near: 'port', dx: 5, dy: -4 },
      { type: 'station', id: 'station_faro', near: 'frac', fx: 0.50, fy: 0.30, where: 'high' },
      { type: 'diary', id: 'diary_07', clueId: 'c7', near: 'poi', anchor: 'station_faro', dx: 3, dy: 2 },
      { type: 'wreck', id: 'wreck_06', near: 'frac', fx: 0.70, fy: 0.68, where: 'beach' },
    ],
  },
  // ----- doce islotes -----
  minor_00: { id: 'minor_00', name: 'Cala Esmeralda', kind: 'minor', w: 60, h: 48, seed: 700011, chart: { nx: 0.36, ny: 0.44 }, sectors: 2, shape: 'round', biome: { mos: 0.1, rock: 0.0, reef: 0.5, mangrove: 0.3, heat: 0 }, temp: 'Tropical', color: '#5fbf94', desc: 'Una cala resguardada de agua transparente. Buen lugar para pescar.', feature: 'wreck' },
  minor_01: { id: 'minor_01', name: 'Rocas Gemelas', kind: 'minor', w: 52, h: 44, seed: 700021, chart: { nx: 0.48, ny: 0.36 }, sectors: 2, shape: 'round', biome: { mos: -0.18, rock: 0.3, reef: 0.1, mangrove: 0, heat: 0.05 }, temp: 'Seca', color: '#a39c8e', desc: 'Dos peñascos idénticos emergen del mar. Hay mineral entre sus grietas.', feature: 'none' },
  minor_02: { id: 'minor_02', name: 'Islote Pelícano', kind: 'minor', w: 56, h: 46, seed: 700031, chart: { nx: 0.57, ny: 0.79 }, sectors: 3, shape: 'lobed', biome: { mos: 0, rock: 0, reef: 0.3, mangrove: 0.1, heat: 0.04 }, temp: 'Cálida', color: '#d5b46a', desc: 'Arena blanca y nidos de aves marinas. Un pecio descansa en la orilla.', feature: 'wreck' },
  minor_03: { id: 'minor_03', name: 'Cayo Suspiro', kind: 'minor', w: 50, h: 44, seed: 700041, chart: { nx: 0.145, ny: 0.52 }, sectors: 3, shape: 'round', biome: { mos: 0.22, rock: 0, reef: 0.2, mangrove: 0.5, heat: 0 }, temp: 'Húmeda', color: '#64b884', desc: 'Manglares silenciosos y un manantial escondido entre las raíces.', feature: 'wreck' },
  minor_04: { id: 'minor_04', name: 'Punta Cuervo', kind: 'minor', w: 58, h: 46, seed: 700051, chart: { nx: 0.81, ny: 0.39 }, sectors: 3, shape: 'claw', biome: { mos: -0.1, rock: 0.22, reef: 0.25, mangrove: 0, heat: 0.03 }, temp: 'Ventosa', color: '#8e9a96', desc: 'Un espolón de roca negra donde anidan los cuervos marinos.', feature: 'ruin' },
  minor_05: { id: 'minor_05', name: 'Jardín de Coral', kind: 'minor', w: 54, h: 44, seed: 700061, chart: { nx: 0.85, ny: 0.77 }, sectors: 4, shape: 'round', biome: { mos: 0.15, rock: -0.1, reef: 1.0, mangrove: 0.3, heat: 0.02 }, temp: 'Tropical', color: '#4ecbc4', desc: 'El arrecife más colorido del archipiélago. Solo se alcanza con marea y pericia.', feature: 'none' },
  minor_06: { id: 'minor_06', name: 'Isla Niebla', kind: 'minor', w: 62, h: 50, seed: 700071, chart: { nx: 0.12, ny: 0.68 }, sectors: 4, shape: 'pear', biome: { mos: 0.24, rock: 0.1, reef: 0.1, mangrove: 0.3, heat: -0.05 }, temp: 'Fresca', color: '#5c9f86', desc: 'La niebla no se levanta ni al mediodía. Dicen que sus ruinas son más antiguas que el observatorio.', feature: 'ruin' },
  minor_07: { id: 'minor_07', name: 'El Yunque', kind: 'minor', w: 56, h: 48, seed: 700081, chart: { nx: 0.575, ny: 0.455 }, sectors: 2, shape: 'needle', biome: { mos: 0.05, rock: 0.34, reef: 0.1, mangrove: 0, heat: -0.02 }, temp: 'Fresca', color: '#8c978b', desc: 'Un pico solitario que sirve de baliza natural a los navegantes.', feature: 'none' },
  minor_08: { id: 'minor_08', name: 'Cayos del Sol', kind: 'minor', w: 58, h: 46, seed: 700091, chart: { nx: 0.36, ny: 0.165 }, sectors: 3, shape: 'lobed', biome: { mos: 0.05, rock: 0.05, reef: 0.4, mangrove: 0.2, heat: 0.1 }, temp: 'Cálida', color: '#e0bc69', desc: 'Dos cayos unidos por un banco de arena que solo emerge en bajamar.', feature: 'wreck' },
  minor_09: { id: 'minor_09', name: 'Roca Farallón', kind: 'minor', w: 48, h: 42, seed: 700101, chart: { nx: 0.635, ny: 0.105 }, sectors: 4, shape: 'needle', biome: { mos: -0.15, rock: 0.34, reef: 0.2, mangrove: 0, heat: -0.06 }, temp: 'Fría', color: '#829394', desc: 'Un farallón batido por las olas. Nadie vive aquí, pero las aves lo reclaman.', feature: 'ruin' },
  minor_10: { id: 'minor_10', name: 'Isla Tinta', kind: 'minor', w: 60, h: 48, seed: 700111, chart: { nx: 0.40, ny: 0.895 }, sectors: 3, shape: 'claw', biome: { mos: 0.2, rock: 0.08, reef: 0.2, mangrove: 0.5, heat: 0.02 }, temp: 'Húmeda', color: '#4b8c72', desc: 'Aguas oscuras y manglares impenetrables. Se dice que aquí se han visto tortugas gigantes.', feature: 'wreck' },
  minor_11: { id: 'minor_11', name: 'Banco de Perlas', kind: 'minor', w: 52, h: 44, seed: 700121, chart: { nx: 0.665, ny: 0.86 }, sectors: 4, shape: 'round', biome: { mos: 0.1, rock: -0.05, reef: 0.85, mangrove: 0.2, heat: 0.03 }, temp: 'Tropical', color: '#5ad1bc', desc: 'Un banco de arena rodeado de arrecife. Las perlas negras brillan bajo el agua clara.', feature: 'ruin' },
};

export const ISLAND_LIST = Object.values(ISLANDS);
export const MAJOR_IDS = ISLAND_LIST.filter(i => i.kind === 'major').map(i => i.id);
export const MINOR_IDS = ISLAND_LIST.filter(i => i.kind === 'minor').map(i => i.id);

// ---------------------------------------------------------------------------
// HABITANTES
// ---------------------------------------------------------------------------
export const JOBS = {
  recolector: { name: 'Recolector', icon: 'axe', desc: 'Cada 4 h de juego reúne 1 tronco y 1 fibra.', out: { wood_log: 1, fiber: 1 } },
  aguador: { name: 'Aguador', icon: 'bucket', desc: 'Cada 4 h de juego acarrea 1 agua bruta del manantial.', out: { raw_water: 1 } },
  pescador: { name: 'Pescador', icon: 'fish', desc: 'Cada 4 h de juego consigue 1 pescado crudo.', out: { raw_fish: 1 } },
  cocinero: { name: 'Cocinero', icon: 'pan', desc: 'Cada 4 h de juego prepara 1 pescado asado.', out: { cooked_fish: 1 } },
  explorador: { name: 'Explorador', icon: 'compass', desc: 'Cada 4 h de juego recupera 1 chatarra de los pecios.', out: { scrap: 1 } },
  artesano: { name: 'Artesano', icon: 'saw', desc: 'Cada 4 h de juego prepara 1 tabla en el banco.', out: { plank: 1 } },
};

export const NPCS = {
  tomas: {
    id: 'tomas', name: 'Tomás Vega', role: 'Leñador', island: 'major_00', jobs: ['recolector', 'explorador'], job: 'recolector',
    look: { skin: '#c98a5b', hair: '#3a2418', shirt: '#b4542e', pants: '#4c4030', hat: null },
    request: { wood_log: 3, fiber: 2 },
    story: 'Sobrevivió agarrado a un tonel durante dos días. Conoce cada palmera de Isla Coral y no piensa quedarse de brazos cruzados.',
    ask: 'Oye, ¿me ayudas a levantar un cobertizo? Necesito 3 troncos y 2 haces de fibra. Con un techo y una cama, me quedo contigo.',
    thanks: '¡Eso es madera buena! Cuenta conmigo. Yo talo, tú construyes.',
    lines: ['El mar estaba tranquilo… hasta que dejó de estarlo.', 'Si el viento cambia, la lluvia llega antes del mediodía.', 'Una fogata bien hecha vale más que un cofre de oro.'],
  },
  marina: {
    id: 'marina', name: 'Marina Solano', role: 'Aguadora', island: 'major_00', jobs: ['aguador', 'cocinero'], job: 'aguador',
    look: { skin: '#8b5a3c', hair: '#1d1a26', shirt: '#2c8c88', pants: '#3b3550', hat: null },
    request: { fresh_water: 2, cooked_fish: 1 },
    story: 'Estudiaba biología marina antes de embarcar como voluntaria. Sabe distinguir un manantial seguro de un charco envenenado.',
    ask: 'Llevo días con sed. Si me traes 2 aguas seguras y un pescado asado, te enseñaré a montar el colector de lluvia.',
    thanks: 'Agua limpia… gracias. Pondré el colector a funcionar esta misma tarde.',
    lines: ['Hervir el agua no es opcional. Créeme.', 'La lluvia de esta tarde llenará los colectores.', 'Los manantiales de la isla saben a piedra mojada.'],
  },
  iker: {
    id: 'iker', name: 'Iker Montoya', role: 'Cocinero', island: 'major_00', jobs: ['cocinero', 'pescador'], job: 'cocinero',
    look: { skin: '#d6a070', hair: '#5a3b22', shirt: '#d8c9a8', pants: '#495a67', hat: '#e8e0c8' },
    request: { raw_fish: 2, fruit: 2 },
    story: 'Cocinero de un hotel de la costa. Naufragó mientras preparaba el desayuno del buque y aún sueña con una cocina de verdad.',
    ask: '¿Pescado y fruta? Si me das 2 pescados crudos y 2 frutas, te preparo algo que te devolverá el alma al cuerpo.',
    thanks: '¡Esto huele a hogar! Tráeme leña y cocinaré para todo el campamento.',
    lines: ['Un guiso bueno cura más que una venda.', 'El pescado de arrecife es el más sabroso.', 'Si sobra comida, guárdala en el baúl.'],
  },
  mateo: {
    id: 'mateo', name: 'Mateo Rivas', role: 'Herrero', island: 'major_01', jobs: ['artesano', 'explorador'], job: 'artesano',
    look: { skin: '#b97b53', hair: '#2d2622', shirt: '#7a6a55', pants: '#3d3a38', hat: null },
    request: { stone: 4, ore: 2 },
    story: 'Minero y herrero de un pueblo de montaña. Reconoce una veta de cobre por el color del musgo que crece encima.',
    ask: 'La estación de Ceniza está muda. Tráeme 4 piedras y 2 minerales y te ayudaré a levantar el horno del campamento.',
    thanks: 'Buen material. Con un horno bien construido, el cobre cantará.',
    lines: ['Sin carbón no hay horno que valga.', 'El mineral de Ceniza es rico en cobre.', 'Un pico afilado ahorra horas de trabajo.'],
  },
  elena: {
    id: 'elena', name: 'Elena Sáez', role: 'Botánica', island: 'major_02', jobs: ['recolector', 'aguador'], job: 'recolector',
    look: { skin: '#c98b62', hair: '#6b3e27', shirt: '#8ea35a', pants: '#4e4b35', hat: '#cbb98a' },
    request: { fresh_water: 2, fruit: 2 },
    story: 'Fue la botánica del observatorio. Conoce las ruinas de Liana mejor que nadie y lleva un cuaderno lleno de dibujos de plantas.',
    ask: 'Necesito 2 aguas seguras y 2 frutas para recuperar fuerzas. A cambio te enseñaré todo lo que sé de los cultivos de la isla.',
    thanks: 'Perfecto. Las semillas de esta isla son un tesoro; empecemos un huerto.',
    lines: ['Las ruinas no son decoración: están orientadas al amanecer.', 'La yuca crece rápido si la tierra está húmeda.', 'Los helechos brillantes marcan agua dulce.'],
  },
  kai: {
    id: 'kai', name: 'Kai Nalu', role: 'Pescador', island: 'major_03', jobs: ['pescador', 'explorador'], job: 'pescador',
    look: { skin: '#a96f45', hair: '#181b22', shirt: '#3d86b8', pants: '#6d604a', hat: null },
    request: { raw_fish: 2, rope: 1 },
    story: 'Nació entre arrecifes y nunca se separó del mar. Repara redes con los ojos cerrados y lee la marea como un libro.',
    ask: 'Mi red está rota y tengo hambre. Tráeme 2 pescados crudos y 1 cuerda; a cambio seré tu mejor pescador.',
    thanks: '¡Buena cuerda! Con esto remendaré la red antes de que suba la marea.',
    lines: ['En bajamar el arrecife enseña sus secretos.', 'La corriente tira hacia el norte por la mañana.', 'Con caña y paciencia, nunca falta la cena.'],
  },
  rosa: {
    id: 'rosa', name: 'Rosa del Valle', role: 'Cazadora', island: 'major_04', jobs: ['explorador', 'artesano'], job: 'explorador',
    look: { skin: '#b67d52', hair: '#8a2d1c', shirt: '#a55b34', pants: '#4f4634', hat: '#7a5a3a' },
    request: { cooked_meat: 2, bandage: 1 },
    story: 'Rastreadora y cazadora. Sabe leer huellas de jabalí y jamás se pierde en un bosque seco.',
    ask: 'Un jabalí me dio un buen susto. Si me traes 2 carnes asadas y 1 venda, te seguiré a donde haga falta.',
    thanks: 'Ahora sí. Dime dónde están las huellas y yo te abriré camino.',
    lines: ['Los jabalíes embisten en línea recta. Esquívalos y contraataca.', 'Las huellas frescas llevan siempre al agua.', 'No hay mejor brújula que un buen árbol inclinado por el viento.'],
  },
  bruno: {
    id: 'bruno', name: 'Bruno Almeida', role: 'Farero', island: 'major_05', jobs: ['artesano', 'aguador'], job: 'artesano',
    look: { skin: '#d3a27c', hair: '#bfc4c9', shirt: '#6b7f8f', pants: '#3f4657', hat: '#b74a3a' },
    request: { copper_ingot: 1, plank: 2 },
    story: 'Cuidó el faro de Isla Faro durante treinta años. Sabe arreglar cualquier aparato con alambre, paciencia y una taza de café.',
    ask: 'El faro necesita un lingote de cobre y 2 tablas. Tráemelos y pondré mis manos al servicio del campamento.',
    thanks: 'Esto es cobre de verdad. Con un poco de maña, la luz volverá a girar.',
    lines: ['Una lámpara bien puesta espanta más miedos que una espada.', 'El faro y la torre comparten frecuencia.', 'Los cables viejos se reparan con calma, no con prisa.'],
  },
};
export const NPC_LIST = Object.values(NPCS);

// ---------------------------------------------------------------------------
// NARRATIVA: 8 diarios de campo, 5 señales de radio y fragmentos de carta.
// ---------------------------------------------------------------------------
export const CLUES = {
  c1: { id: 'c1', kind: 'diario', title: 'El naufragio', date: '12 de marzo', author: 'Tomás Vega', text: 'La tormenta nos partió el casco en dos. Me desperté en la playa con arena en la boca y el sol ya alto. El Estrella del Sur se hundió frente al arrecife. Marina dice que vio luces en la torre de la colina antes del amanecer, pero allí arriba no queda nadie… ¿verdad?' },
  c2: { id: 'c2', kind: 'diario', title: 'La torre dormida', date: '19 de marzo', author: 'Dra. Elena Sáez', text: 'La torre de radio de Isla Coral lleva tres años sin batería. Aun así, anoche capté una señal débil en 88.7. No era estática: era una secuencia de pulsos, como una marea medida desde muy lejos. Si logramos repararla, quizá podamos escuchar qué quedó del observatorio.' },
  c3: { id: 'c3', kind: 'diario', title: 'Ceniza en el viento', date: '22 de marzo', author: 'Mateo Rivas', text: 'La estación de Ceniza mide viento y presión, pero su pantalla parpadea. El panel solar está rajado y la batería se agotó. Aquí el cielo pesa: cuando el viento sopla del norte, la ceniza de la cumbre tapa el sol y todo se vuelve gris.' },
  c4: { id: 'c4', kind: 'diario', title: 'Las ruinas que cantan', date: '25 de marzo', author: 'Dra. Elena Sáez', text: 'Bajo la selva de Liana hay un observatorio de piedra mucho más antiguo que el nuestro. Sus pilares señalan la salida del sol y una inscripción habla de «la isla que respira». Los antiguos ya sabían que el arrecife y la marea son un solo reloj.' },
  c5: { id: 'c5', kind: 'diario', title: 'El agua que recuerda', date: '27 de marzo', author: 'Kai Nalu', text: 'La boya de Isla Espejo sigue flotando. Cuando la marea baja, sus sensores despiertan y envían lecturas a la estación. Mi abuelo decía que el mar guarda memoria: cada ola que rompe en el arrecife repite la anterior. La marea negra de aquel año no fue una tormenta. Fue algo más profundo.' },
  c6: { id: 'c6', kind: 'diario', title: 'Huesos de sal', date: '29 de marzo', author: 'Rosa del Valle', text: 'En la playa de Isla Hueso hay costillas de ballena tan blancas que parecen mármol. Entre ellas encontré un baúl del Estrella del Sur. Dentro había cartas náuticas quemadas por las esquinas y una nota: «Si la red vuelve a escuchar, el camino seguro es 19°N 64°O».' },
  c7: { id: 'c7', kind: 'diario', title: 'La última señal', date: '2 de abril', author: 'Bruno Almeida', text: 'Treinta años girando la lente del faro y nunca había visto una marea así. El mar subió dos metros en una hora y volvió a bajar como si nada. La estación de Faro registró la anomalía. Si las tres estaciones transmiten a la vez, la torre podrá dibujar el mapa completo de la red.' },
  c8: { id: 'c8', kind: 'diario', title: 'Bajo la isla', date: '4 de abril', author: 'Dra. Elena Sáez', text: 'La cueva de Isla Coral es una grieta abierta por la misma marea que movió el arrecife. Aquí dejé el cuaderno por si no volvía. Los cristales brillan cuando la marea sube: son como antenas. Si alguien repara las tres estaciones, la torre y la boya, al amanecer podrá sincronizar la red y escuchar por fin la voz del océano.' },
};

export const RADIO_SIGNALS = [
  { freq: '88.7 MHz', title: 'Protocolo Estrella del Sur', text: '«…observatorio Estrella del Sur, transmisión automática. Tres estaciones meteorológicas en línea. Torre central a la espera de batería. Si alguien recibe este mensaje, repare la red y sincronice al amanecer.»' },
  { freq: '93.1 MHz', title: 'Marea anómala', text: '«La marea sube fuera de patrón. Ceniza registra viento del norte de 42 nudos. Hemos apagado la estación para proteger la batería. No queda nadie en la isla.»' },
  { freq: '101.4 MHz', title: 'La clave de las estaciones', text: '«Las tres estaciones guardan una parte de la clave. Ceniza mide el viento, Espejo la marea, Faro la presión. La boya del arrecife cierra el círculo. Cinco lecturas bastan para reconstruir la señal.»' },
  { freq: '104.9 MHz', title: 'El cuaderno de la cueva', text: '«Elena bajó a la cueva de Coral con una antorcha y el cuaderno de campo. Si la marea ha abierto la grieta, el cuaderno seguirá allí. Los cristales iluminan el camino.»' },
  { freq: '107.3 MHz', title: 'Coordenada segura', text: '«…coordenada segura 19°N 64°O. El continente está a seis días de navegación con viento favorable. No es una despedida. Es una invitación a volver.»' },
];

// ---------------------------------------------------------------------------
// CONOCIMIENTO: seis ramas, evidencias únicas por nodo.
// ---------------------------------------------------------------------------
export const KNOWLEDGE = {
  filtro_basico: { id: 'filtro_basico', name: 'Filtro básico', branch: 'Supervivencia', icon: 'water', threshold: 2, events: ['water_boiled', 'injury_treated'], hint: 'Hierve agua y trata una herida.', bonus: '-10% de probabilidad de enfermar con agua bruta.' },
  rosa_mareas: { id: 'rosa_mareas', name: 'Rosa de mareas', branch: 'Navegación', icon: 'compass', threshold: 3, events: ['voyage', 'map_fragment', 'station_repaired'], hint: 'Viaja, encuentra un fragmento de carta y repara una estación.', bonus: '-15% de agua necesaria en cada travesía.' },
  semillero: { id: 'semillero', name: 'Semillero', branch: 'Agricultura', icon: 'grow', threshold: 3, events: ['crop_planted', 'crop_watered', 'crop_harvested'], hint: 'Siembra, riega y cosecha una parcela.', bonus: '+1 unidad en cada cosecha.' },
  refugio_reforzado: { id: 'refugio_reforzado', name: 'Refugio reforzado', branch: 'Construcción', icon: 'hut', threshold: 4, events: ['build_banco_trabajo', 'build_colector', 'build_refugio', 'build_deposito_agua', 'build_muelle', 'build_telar', 'build_horno', 'build_parcela', 'build_baul', 'build_fogata'], hint: 'Construye cuatro estructuras diferentes.', bonus: '+10 de energía al dormir en un refugio.' },
  horno_simple: { id: 'horno_simple', name: 'Horno simple', branch: 'Metalurgia', icon: 'fire', threshold: 4, events: ['ore_mined', 'coal_made', 'copper_smelted', 'brick_made', 'glass_made'], hint: 'Extrae mineral, fabrica carbón, lingote, ladrillo o vidrio.', bonus: 'Las herramientas fabricadas duran un 10% más.' },
  circuito_seguro: { id: 'circuito_seguro', name: 'Circuito seguro', branch: 'Energía', icon: 'bolt', threshold: 4, events: ['build_panel_solar', 'build_bateria', 'build_lampara', 'grid_checked'], hint: 'Construye panel, batería y lámpara; revisa la red en Aldea.', bonus: 'Las lámparas del campamento iluminan más.' },
};

// ---------------------------------------------------------------------------
// OBJETIVOS FINALES (módulo 47): tres metas paralelas.
// ---------------------------------------------------------------------------
export const GOALS = {
  escape: {
    id: 'escape', name: 'Escapar del archipiélago', icon: 'boat',
    desc: 'Repara el velero, reúne provisiones y traza una ruta segura hasta el continente.',
    requirements: { boat: true, scrap: 12, rope: 6, fresh_water: 20, residents: 5 },
    final: 'Zarpar al continente', reward: 'Desenlace «La estela del Estrella del Sur».',
  },
  observation: {
    id: 'observation', name: 'Restaurar la red de observación', icon: 'radio',
    desc: 'Devuelve la voz a las tres estaciones, la torre de radio y la boya del arrecife.',
    requirements: { stations: 3, tower: true, readings: 5 },
    final: 'Sincronizar la red al amanecer', reward: 'Desenlace «El océano contesta».',
  },
  community: {
    id: 'community', name: 'Consolidar la comunidad', icon: 'village',
    desc: 'Ocho supervivientes, cuatro refugios, un depósito de agua y trabajos activos.',
    requirements: { residents: 8, shelters: 4, waterDeposit: 1, jobs: 3 },
    final: 'Convocar la asamblea del campamento', reward: 'Desenlace «La isla que respira».',
  },
};

export const POI_NAMES = {
  port: 'Desembarco del Estrella del Sur', cave: 'Grieta de la marea', cave_exit: 'Salida a la superficie', tower: 'Torre de radio Estrella del Sur',
  station: 'Estación meteorológica', buoy: 'Boyá oceanográfica', ruin: 'Ruinas antiguas', wreck: 'Pecio del Estrella del Sur', tidewreck: 'Pecio intermareal',
  diary: 'Diario de campo', npc: 'Superviviente',
};

export const BAND_NAMES = { pleamar: 'Pleamar', alta: 'Marea alta', baja: 'Marea baja', bajamar: 'Bajamar' };
