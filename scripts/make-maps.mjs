import { mkdirSync, writeFileSync } from 'node:fs';

const W = 30;
const H = 16;
const TILE = 16;
const blank = () => Array(W * H).fill(0);
const point = (name, x, y, properties = {}) => ({
  name, x, y, point: true, width: 0, height: 0,
  properties: Object.entries(properties).map(([name, value]) => ({ name, type: 'string', value })),
});
const spot = (name, x, y, dialogue, prerequisite) =>
  point(name, x, y, { dialogue, ...(prerequisite ? { prerequisite } : {}) });
const exit = (name, y, chapter, flag) => point(name, 431, y, { destination: chapter, spawn: 'entry', prerequisite: flag });
const prop = (name, x, y, slot) => point(name, x, y, slot ? { slot } : {});
const chair = (x, y, role) => prop('table_chair', x, y + 5, `seat_${role}`);

const worlds = {
  airport: {
    ground: [1, 2], wall: 13,
    spawn: [point('entry', 56, 172), point('companion', 200, 172)],
    interactions: [spot('airport.reunion', 200, 172, 'reunion')],
    exits: [exit('airport.exit', 172, 'cafe', 'reunion')],
    blocks: [[3, 7, 7, 8], [16, 7, 20, 8], [5, 12, 8, 13], [18, 12, 22, 13], [24, 7, 25, 7]],
    rug: [3, 9, 25, 11, 9],
    decor: [
      prop('bench', 89, 136), prop('bench', 296, 136), prop('plant', 41, 139), prop('plant', 382, 137),
      prop('luggage', 397, 128), prop('luggage', 143, 135), prop('luggage', 159, 137),
      prop('island', 109, 221), prop('island', 327, 221), prop('door', 455, 182, 'exit'),
    ],
  },
  cafe: {
    ground: [3, 4], wall: 14,
    spawn: [point('entry', 56, 172), point('companion', 38, 172)],
    interactions: [
      spot('cafe.order', 136, 172, 'order'), spot('cafe.table', 304, 153, 'date', 'ordered'),
      point('cafe.photo', 394, 161, { action: 'photo', prerequisite: 'dateComplete' }),
    ],
    exits: [exit('cafe.exit', 172, 'home', 'dateComplete')],
    blocks: [[4, 7, 12, 8], [17, 6, 20, 8], [7, 12, 10, 13], [18, 12, 21, 13], [24, 6, 26, 8]],
    rug: [16, 6, 21, 10, 10],
    decor: [
      prop('counter', 136, 144), prop('cafe_table', 304, 140), chair(322, 153, 'player'), chair(286, 153, 'partner'),
      prop('cafe_table', 143, 221), prop('cafe_table', 319, 221), prop('photo_booth', 410, 138),
      prop('chair_back', 126, 235), prop('chair_back', 160, 235), prop('chair_back', 302, 235), prop('chair_back', 336, 235),
      prop('plant', 46, 131), prop('plant', 390, 203), prop('door', 455, 182, 'exit'),
    ],
  },
  home: {
    ground: [5, 6], wall: 15,
    spawn: [point('entry', 56, 172), point('companion', 38, 172)],
    interactions: [
      spot('home.meal', 224, 172, 'meal'), point('home.memories', 88, 126, { action: 'memories' }),
      point('home.photo', 146, 154, { action: 'keepsake', prerequisite: 'photoTaken' }),
    ],
    exits: [exit('home.exit', 172, 'rooftop', 'mealComplete')],
    blocks: [[3, 6, 7, 6], [8, 6, 10, 7], [12, 7, 15, 8], [21, 6, 26, 7], [3, 12, 8, 13], [20, 12, 25, 13]],
    rug: [9, 6, 17, 10, 11],
    decor: [
      prop('desk', 83, 111), prop('shelf', 145, 129), prop('dinner_table', 225, 141),
      chair(241, 153, 'player'), chair(208, 153, 'partner'),
      prop('kitchen', 375, 130), prop('sofa', 102, 216), prop('bed', 375, 220),
      prop('plant', 42, 147), prop('plant', 288, 123), prop('door', 455, 182, 'exit'),
    ],
  },
  rooftop: {
    ground: [7, 8], wall: 16,
    spawn: [point('entry', 56, 172), point('companion', 38, 172), point('seat_player', 308, 147), point('seat_partner', 288, 147)],
    interactions: [spot('rooftop.seat', 302, 160, 'stars')],
    exits: [],
    blocks: [[3, 7, 6, 8], [10, 12, 14, 13], [22, 7, 25, 8], [24, 12, 27, 13]],
    rug: [16, 8, 20, 10, 12],
    decor: [
      prop('blanket', 301, 160), prop('rooftop_planter', 81, 142), prop('rooftop_planter', 388, 141),
      prop('rooftop_planter', 202, 220), prop('rooftop_planter', 418, 220), prop('lantern', 259, 156),
      prop('lantern', 344, 156), prop('lantern', 114, 213), prop('lantern', 343, 211),
    ],
  },
};

mkdirSync('public/assets/maps', { recursive: true });
for (const [chapter, world] of Object.entries(worlds)) {
  const ground = blank();
  const walls = blank();
  const furniture = blank();
  const above = blank();
  const collision = blank();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const index = x + y * W;
      ground[index] = world.ground[(x * 5 + y * 3) % 7 < 2 ? 1 : 0];
      if (y === 5 || y === H - 1 || x === 0 || x === W - 1) walls[index] = world.wall;
      if (y < 6 || y === H - 1 || x === 0 || x === W - 1) collision[index] = 17;
    }
  }
  const [left, top, right, bottom, tile] = world.rug;
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) furniture[x + y * W] = tile;
  }
  for (const [left, top, right, bottom] of world.blocks) {
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) collision[x + y * W] = 17;
    }
  }
  const tileLayer = (id, name, data, visible = true) => ({
    id, name, type: 'tilelayer', data, width: W, height: H, visible, opacity: 1, x: 0, y: 0,
  });
  let id = 0;
  const objects = (layerId, name, list) => ({
    id: layerId, name, type: 'objectgroup', draworder: 'topdown', objects: list.map((entry) => ({ ...entry, id: ++id, visible: true })),
    visible: true, opacity: 1, x: 0, y: 0,
  });
  const map = {
    type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down', infinite: false,
    width: W, height: H, tilewidth: TILE, tileheight: TILE, nextlayerid: 10,
    layers: [
      tileLayer(1, 'Ground', ground), tileLayer(2, 'Walls', walls), tileLayer(3, 'Furniture', furniture),
      tileLayer(4, 'AbovePlayer', above), tileLayer(5, 'Collision', collision, false),
      objects(6, 'Interactables', world.interactions), objects(7, 'SpawnPoints', world.spawn), objects(8, 'SceneTriggers', world.exits),
      objects(9, 'Props', world.decor),
    ],
    nextobjectid: id + 1,
    tilesets: [{
      firstgid: 1, name: 'world', image: '../tilesets/world.png', imagewidth: 272, imageheight: 16,
      tilecount: 17, columns: 17, tilewidth: TILE, tileheight: TILE, margin: 0, spacing: 0,
      tiles: [{ id: 16, properties: [{ name: 'collides', type: 'bool', value: true }] }],
    }],
  };
  writeFileSync(`public/assets/maps/${chapter}.json`, JSON.stringify(map) + '\n');
}
