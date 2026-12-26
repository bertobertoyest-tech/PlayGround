// NÁUFRAGO / LOST ISLAND — catálogo de objetos, recetas y construcciones.
export const ITEMS = {
  // --- materiales ---
  wood_log: { name: 'Tronco', mass: 1.2, stack: 20, cat: 'material', desc: 'Madera robusta para construir, cocinar y fabricar herramientas.' },
  plank: { name: 'Tabla', mass: 0.8, stack: 20, cat: 'material', desc: 'Madera trabajada. Base de bancos, refugios y estructuras.' },
  stone: { name: 'Piedra', mass: 0.8, stack: 30, cat: 'material', desc: 'Piedra común de ríos y altiplano.' },
  fiber: { name: 'Fibra', mass: 0.05, stack: 50, cat: 'material', desc: 'Fibras vegetales resistentes para cuerdas, vendas y tejidos.' },
  rope: { name: 'Cuerda', mass: 0.2, stack: 20, cat: 'material', desc: 'Trenzada a mano con fibra. Imprescindible para construir y navegar.' },
  clay: { name: 'Arcilla', mass: 1.0, stack: 20, cat: 'material', desc: 'Arcilla húmeda para ladrillos, hornos y depósitos.' },
  brick: { name: 'Ladrillo', mass: 1.2, stack: 20, cat: 'material', desc: 'Ladrillo cocido, duro y duradero.' },
  ore: { name: 'Mineral de cobre', mass: 1.5, stack: 10, cat: 'material', desc: 'Roca con vetas cobrizas. Se funde en la forja del horno.' },
  copper_ingot: { name: 'Lingote de cobre', mass: 1.0, stack: 10, cat: 'material', desc: 'Metal refinado para baterías, cables y herramientas.' },
  scrap: { name: 'Chatarra', mass: 0.4, stack: 20, cat: 'material', desc: 'Restos metálicos del naufragio y de las estaciones. Muy valiosa.' },
  glass: { name: 'Vidrio', mass: 0.3, stack: 20, cat: 'material', desc: 'Vidrio templado en el horno. Sirve para paneles y lámparas.' },
  coal: { name: 'Carbón', mass: 0.4, stack: 20, cat: 'material', desc: 'Combustible lento y potente para el horno.' },
  cloth: { name: 'Tela', mass: 0.15, stack: 20, cat: 'material', desc: 'Tejido suave de fibra. Útil para vendas y trueques.' },
  battery: { name: 'Batería', mass: 1.2, stack: 5, cat: 'material', desc: 'Batería recuperada de 12 V. Alimenta sensores y la red del campamento.' },
  bandage: { name: 'Venda', mass: 0.1, stack: 10, cat: 'medico', desc: 'Venda limpia. Cura cortes y recupera salud.', use: { health: 22, label: 'Vendar herida' } },
  medicine: { name: 'Antibiótico', mass: 0.1, stack: 5, cat: 'medico', desc: 'Tratamiento para la infección. Se encuentra en botiquines y ruinas.', use: { health: 14, label: 'Tomar antibiótico' } },
  salt: { name: 'Sal marina', mass: 0.3, stack: 20, cat: 'material', desc: 'Sal evaporada del agua de mar. Sazona el guiso de la isla en la fogata.' },
  // --- agua y comida ---
  fresh_water: { name: 'Agua segura', mass: 0.5, stack: 20, cat: 'bebida', desc: 'Agua hervida y potable. Beber calma la sed y sirve para cocinar.', use: { hydr: 28, label: 'Beber agua' } },
  raw_water: { name: 'Agua bruta', mass: 0.5, stack: 20, cat: 'bebida', desc: 'Agua dulce sin tratar. Hervirla en la fogata la vuelve segura.', use: { hydr: 20, sick: 0.38, label: 'Beber (riesgo)' } },
  salt_water: { name: 'Agua salada', mass: 0.5, stack: 10, cat: 'bebida', desc: 'Agua de mar. No es potable; puede hervirse para obtener sal.', use: { hydr: 2, sick: 0.9, label: 'Beber (¡peligro!)' } },
  fruit: { name: 'Fruta tropical', mass: 0.15, stack: 20, cat: 'comida', desc: 'Dulce y jugosa. Recupera saciedad e hidratación.', use: { satiety: 14, hydr: 6, label: 'Comer' } },
  coconut: { name: 'Coco', mass: 0.4, stack: 10, cat: 'comida', desc: 'Agua dulce y pulpa fresca dentro de una cáscara dura.', use: { satiety: 14, hydr: 14, label: 'Comer' } },
  raw_fish: { name: 'Pescado crudo', mass: 0.4, stack: 10, cat: 'comida', desc: 'Pescado fresco. Mejor asarlo en la fogata.', use: { satiety: 10, sick: 0.3, label: 'Comer crudo' } },
  cooked_fish: { name: 'Pescado asado', mass: 0.35, stack: 10, cat: 'comida', desc: 'Pescado a la brasa, tierno y seguro.', use: { satiety: 32, hydr: 3, health: 4, label: 'Comer' } },
  raw_meat: { name: 'Carne cruda', mass: 0.7, stack: 10, cat: 'comida', desc: 'Carne de caza. Cocínala antes de comerla.', use: { satiety: 14, sick: 0.38, label: 'Comer cruda' } },
  cooked_meat: { name: 'Carne asada', mass: 0.55, stack: 10, cat: 'comida', desc: 'Carne jugosa asada al fuego. Muy nutritiva.', use: { satiety: 42, health: 6, label: 'Comer' } },
  tuber: { name: 'Yuca', mass: 0.3, stack: 20, cat: 'comida', desc: 'Raíz feculenta. Asada o en guiso es una gran comida.', use: { satiety: 20, hydr: 3, label: 'Comer' } },
  corn: { name: 'Mazorca de maíz', mass: 0.25, stack: 20, cat: 'comida', desc: 'Maíz tierno, dulce y energético.', use: { satiety: 22, hydr: 2, label: 'Comer' } },
  pumpkin: { name: 'Calabaza', mass: 1.2, stack: 10, cat: 'comida', desc: 'Calabaza enorme y dulce. Mejor cocinada.', use: { satiety: 26, hydr: 5, label: 'Comer' } },
  herbs: { name: 'Hierbas curativas', mass: 0.1, stack: 20, cat: 'medico', desc: 'Hojas aromáticas que alivian el malestar.', use: { health: 8, label: 'Masticar' } },
  mushroom: { name: 'Hongo luminoso', mass: 0.1, stack: 20, cat: 'comida', desc: 'Hongo de cueva. Comestible con precaución.', use: { satiety: 10, hydr: 3, sick: 0.12, label: 'Comer' } },
  stew: { name: 'Guiso de la isla', mass: 0.6, stack: 10, cat: 'comida', desc: 'Pescado, yuca y verduras en caldo caliente. Reconforta cuerpo y ánimo.', use: { satiety: 48, hydr: 22, health: 12, label: 'Comer' } },
  // --- semillas ---
  seed_yuca: { name: 'Esqueje de yuca', mass: 0.05, stack: 20, cat: 'semilla', desc: 'Se planta en una parcela. Madura en 2 días.' },
  seed_maiz: { name: 'Semillas de maíz', mass: 0.05, stack: 20, cat: 'semilla', desc: 'Se plantan en una parcela. Maduran en 3 días.' },
  seed_calabaza: { name: 'Semillas de calabaza', mass: 0.05, stack: 20, cat: 'semilla', desc: 'Se plantan en una parcela. Maduran en 4 días.' },
  seed_hierba: { name: 'Semillas de hierbas', mass: 0.05, stack: 20, cat: 'semilla', desc: 'Se plantan en una parcela. Maduran en 1 día.' },
  // --- herramientas ---
  axe: { name: 'Hacha de piedra', mass: 1.5, stack: 1, cat: 'herramienta', tool: 'axe', dur: 40, desc: 'Corta árboles en la mitad de golpes. También sirve para defenderte.' },
  pick: { name: 'Pico de piedra', mass: 1.8, stack: 1, cat: 'herramienta', tool: 'pick', dur: 45, desc: 'Necesario para extraer piedra, mineral y cristales.' },
  knife: { name: 'Cuchillo de piedra', mass: 0.5, stack: 1, cat: 'herramienta', tool: 'knife', dur: 35, desc: 'Ligero y afilado. Útil para cortar fibra y como arma.' },
  shovel: { name: 'Pala', mass: 1.3, stack: 1, cat: 'herramienta', tool: 'shovel', dur: 30, desc: 'Extrae arcilla en pocos golpes.' },
  hammer: { name: 'Martillo', mass: 1.4, stack: 1, cat: 'herramienta', tool: 'hammer', dur: 50, desc: 'Herramienta de construcción y desguace.' },
  fishing_rod: { name: 'Caña de pescar', mass: 0.8, stack: 1, cat: 'herramienta', tool: 'fishing', dur: 30, desc: 'Permite pescar en la orilla. Se usa desde el botón de acción.' },
  torch: { name: 'Antorcha', mass: 0.3, stack: 1, cat: 'herramienta', tool: 'torch', dur: 150, desc: 'Ilumina las cuevas. Selecciónala y pulsa R para encenderla o apagarla.' },
  // --- objetos narrativos (no ocupan inventario) ---
  map_fragment: { name: 'Fragmento de carta náutica', mass: 0.05, stack: 10, cat: 'tesoro', desc: 'Trozo de una carta antigua. Se archiva en el diario.' },
  pearl: { name: 'Perla negra', mass: 0.05, stack: 10, cat: 'tesoro', desc: 'Una perla extraña, imposible en estas aguas.' },
};

// Recetas: tiempo en segundos reales de juego; estación: mano, fogata, banco, horno, telar.
export const RECIPES = {
  r_rope: { name: 'Cuerda', station: 'mano', out: { rope: 1 }, time: 1.5, inputs: { fiber: 3 }, note: 'Trenza tres haces de fibra.' },
  r_torch: { name: 'Antorcha', station: 'mano', out: { torch: 1 }, time: 2, inputs: { wood_log: 1, fiber: 1 }, note: 'Imprescindible para explorar cuevas.' },
  r_bandage: { name: 'Venda', station: 'mano', out: { bandage: 1 }, time: 2.5, inputs: { fiber: 2, fresh_water: 1 }, note: 'Lava la fibra con agua segura.' },
  r_plank: { name: 'Tabla', station: 'mano', out: { plank: 1 }, time: 2.5, inputs: { wood_log: 2 }, note: 'Corta y pule un tronco con paciencia.' },
  r_axe: { name: 'Hacha de piedra', station: 'banco', out: { axe: 1 }, time: 5, inputs: { stone: 2, wood_log: 2, rope: 1 }, note: 'Afilada y atada con cuerda.' },
  r_pick: { name: 'Pico de piedra', station: 'banco', out: { pick: 1 }, time: 5, inputs: { stone: 3, rope: 1, wood_log: 1 }, note: 'Para picar piedra y mineral.' },
  r_knife: { name: 'Cuchillo de piedra', station: 'banco', out: { knife: 1 }, time: 4, inputs: { plank: 1, stone: 2 }, note: 'Hoja corta y mango de madera.' },
  r_shovel: { name: 'Pala', station: 'banco', out: { shovel: 1 }, time: 5, inputs: { plank: 2, stone: 1, rope: 1 }, note: 'Para extraer arcilla.' },
  r_hammer: { name: 'Martillo', station: 'banco', out: { hammer: 1 }, time: 5, inputs: { stone: 2, wood_log: 2, rope: 1 }, note: 'Firme y equilibrado.' },
  r_fishing_rod: { name: 'Caña de pescar', station: 'banco', out: { fishing_rod: 1 }, time: 4, inputs: { wood_log: 2, fiber: 2, rope: 1 }, note: 'Caña flexible con sedal de fibra.' },
  r_battery: { name: 'Batería', station: 'banco', out: { battery: 1 }, time: 7, inputs: { scrap: 2, copper_ingot: 1 }, note: 'Repara una batería recuperada.' },
  r_coal: { name: 'Carbón', station: 'fogata', out: { coal: 1 }, time: 4, inputs: { wood_log: 3 }, note: 'Madera quemada a fuego lento.' },
  r_cooked_fish: { name: 'Pescado asado', station: 'fogata', out: { cooked_fish: 1 }, time: 3.5, inputs: { raw_fish: 1, wood_log: 1 }, note: 'Asado lento sobre las brasas.' },
  r_cooked_meat: { name: 'Carne asada', station: 'fogata', out: { cooked_meat: 1 }, time: 4, inputs: { raw_meat: 1, wood_log: 1 }, note: 'Sella la carne y elimina patógenos.' },
  r_fresh_water: { name: 'Agua segura', station: 'fogata', out: { fresh_water: 2 }, time: 4, inputs: { raw_water: 2, wood_log: 1 }, note: 'Hierve agua bruta durante varios minutos.' },
  r_stew: { name: 'Guiso de la isla', station: 'fogata', out: { stew: 1 }, time: 5.5, inputs: { raw_fish: 1, tuber: 1, fresh_water: 1, salt: 1, wood_log: 1 }, note: 'El plato favorito del campamento. La sal marina realza el caldo.' },
  r_salt: { name: 'Sal marina', station: 'fogata', out: { salt: 1 }, time: 4, inputs: { salt_water: 2, wood_log: 1 }, note: 'Evapora el agua de mar.' },
  r_brick: { name: 'Ladrillo', station: 'horno', out: { brick: 1 }, time: 5, inputs: { clay: 2, coal: 1 }, note: 'Cocción lenta a alta temperatura.' },
  r_copper_ingot: { name: 'Lingote de cobre', station: 'horno', out: { copper_ingot: 1 }, time: 7, inputs: { ore: 2, coal: 1 }, note: 'Funde el mineral y separa la escoria.' },
  r_glass: { name: 'Vidrio', station: 'horno', out: { glass: 1 }, time: 5.5, inputs: { stone: 2, coal: 1 }, note: 'Arena y piedra llevadas al rojo vivo.' },
  r_cloth: { name: 'Tela', station: 'telar', out: { cloth: 1 }, time: 4.5, inputs: { fiber: 4 }, note: 'Tejido firme de fibra trenzada.' },
  r_medicine: { name: 'Antibiótico herbal', station: 'telar', out: { medicine: 1 }, time: 6, inputs: { herbs: 2, cloth: 1, fresh_water: 1 }, note: 'Remedio de herbolario para la infección.' },
};

export const STATIONS = {
  mano: { name: 'A mano', icon: 'hand', desc: 'Siempre disponible.' },
  fogata: { name: 'Fogata', icon: 'fire', desc: 'Requiere estar cerca de una fogata.' },
  banco: { name: 'Banco de trabajo', icon: 'craft', desc: 'Requiere estar cerca de un banco de trabajo.' },
  horno: { name: 'Horno', icon: 'kiln', desc: 'Requiere estar cerca de un horno.' },
  telar: { name: 'Telar', icon: 'loom', desc: 'Requiere estar cerca de un telar.' },
};

// Construcciones. size [ancho, alto] en celdas; station = estación que habilita.
export const BUILDINGS = {
  refugio: { name: 'Refugio', icon: 'hut', size: [2, 2], cost: { wood_log: 6, fiber: 4, rope: 2 }, beds: 2, desc: 'Choza de madera y paja con dos camas. Permite dormir hasta el amanecer.' },
  fogata: { name: 'Fogata', icon: 'fire', size: [1, 1], cost: { stone: 3, wood_log: 2 }, station: 'fogata', desc: 'Cocina, hierve agua y te da luz y calor.' },
  banco_trabajo: { name: 'Banco de trabajo', icon: 'craft', size: [2, 1], cost: { plank: 3, stone: 2, rope: 2 }, station: 'banco', desc: 'Desbloquea herramientas y artesanía avanzada.' },
  colector: { name: 'Colector de lluvia', icon: 'bucket', size: [1, 1], cost: { plank: 2, fiber: 2 }, desc: 'Recoge hasta 4 unidades de agua bruta cuando llueve.' },
  deposito_agua: { name: 'Depósito de agua', icon: 'water', size: [1, 1], cost: { plank: 4, stone: 3, clay: 2 }, desc: 'Gran depósito del asentamiento. Cuenta para la meta Comunidad.' },
  parcela: { name: 'Parcela de cultivo', icon: 'grow', size: [1, 1], cost: { wood_log: 2, fiber: 1 }, desc: 'Tierra fértil: planta, riega y cosecha cultivos.' },
  baul: { name: 'Baúl de almacén', icon: 'box', size: [1, 1], cost: { plank: 2, rope: 1 }, desc: 'Amplía el almacén del campamento en 8 espacios.' },
  muelle: { name: 'Muelle', icon: 'plank', size: [2, 2], cost: { plank: 6, stone: 4, rope: 2 }, desc: 'Embarcadero del asentamiento. Cuenta para la meta Comunidad.' },
  telar: { name: 'Telar', icon: 'loom', size: [1, 1], cost: { plank: 4, fiber: 4, rope: 2 }, station: 'telar', desc: 'Teje tela y prepara remedios herbales.' },
  horno: { name: 'Horno', icon: 'kiln', size: [2, 2], cost: { stone: 6, clay: 3, wood_log: 2 }, station: 'horno', desc: 'Funde mineral, cuece ladrillos y fabrica vidrio.' },
  panel_solar: { name: 'Panel solar', icon: 'sun', size: [1, 1], cost: { scrap: 2, glass: 2, copper_ingot: 1 }, power: 'solar', desc: 'Genera hasta 80 W durante el día para la red del campamento.' },
  bateria: { name: 'Batería', icon: 'battery', size: [1, 1], cost: { battery: 1, scrap: 2, plank: 2 }, power: 'battery', desc: 'Almacena hasta 1200 Wh de energía solar.' },
  lampara: { name: 'Lámpara', icon: 'bulb', size: [1, 1], cost: { scrap: 1, copper_ingot: 1, glass: 1 }, power: 'lamp', desc: 'Lámpara eléctrica (20 W). Ilumina el campamento de noche.' },
};

export const CROPS = {
  yuca: { name: 'Yuca', days: 2, seed: 'seed_yuca', yield: { tuber: 3 }, seedBack: 1, desc: 'Raíz resistente. 3 yucas y un esqueje.' },
  maiz: { name: 'Maíz', days: 3, seed: 'seed_maiz', yield: { corn: 3 }, seedBack: 2, desc: 'Mazorcas dulces. 3 mazorcas y dos semillas.' },
  calabaza: { name: 'Calabaza', days: 4, seed: 'seed_calabaza', yield: { pumpkin: 1 }, seedBack: 2, desc: 'Una calabaza enorme y dos semillas.' },
  hierba: { name: 'Hierbas', days: 1, seed: 'seed_hierba', yield: { herbs: 4 }, seedBack: 2, desc: 'Crece rápido. Cuatro ramilletes y dos semillas.' },
};
