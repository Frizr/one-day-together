import { chapterQuests, chapters, flags, type Chapter, type Flag, type WorldChapter } from '../../state/GameState';
import type { DialogueId } from '../../content/content';
import props from '../../content/props.json';
import story from '../../content/story.json';

export interface Point { x: number; y: number }
type MapProperties = {
  dialogue?: DialogueId;
  prerequisite?: Flag;
  destination?: Chapter;
  spawn?: string;
  action?: 'memories' | 'photo' | 'keepsake';
  slot?: 'seat_player' | 'seat_partner' | 'exit';
};
type TileLayer = { name: string; type: 'tilelayer'; width: number; height: number; data: number[] };
type MapObject = Point & { name: string; point: boolean; properties: { name: string; value: string }[] };
type ObjectLayer = { name: string; type: 'objectgroup'; objects: MapObject[] };
export type MapPoint = Point & MapProperties & { name: string };
export type PropKey = keyof typeof props;

export interface WorldMap {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  orientation: string;
  infinite: boolean;
  tilesets: {
    name: string;
    firstgid: number;
    tilecount: number;
    image: string;
    columns: number;
    imagewidth: number;
    imageheight: number;
    tilewidth: number;
    tileheight: number;
    tiles: { id: number; properties: { name: string; value: boolean }[] }[];
  }[];
  layers: (TileLayer | ObjectLayer)[];
}

export const TILE = 16;
const cellCenter = (x: number, y: number): Point => ({ x: (x + .5) * TILE, y: (y + .5) * TILE });

export class WalkGrid {
  constructor(readonly width: number, readonly height: number, private readonly collision: readonly number[]) {}

  open(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height && this.collision[x + y * this.width] === 0;
  }

  contains(point: Point) {
    return this.open(Math.floor(point.x / TILE), Math.floor(point.y / TILE));
  }

  route(from: Point, to: Point): Point[] {
    const sx = Math.floor(from.x / TILE);
    const sy = Math.floor(from.y / TILE);
    const tx = Math.floor(to.x / TILE);
    const ty = Math.floor(to.y / TILE);
    if (!this.open(sx, sy) || !this.open(tx, ty)) return [];
    const start = sx + sy * this.width;
    const end = tx + ty * this.width;
    if (start === end) return [to];
    const parents = new Int16Array(this.width * this.height).fill(-1);
    parents[start] = start;
    const queue = [start];
    for (let cursor = 0; cursor < queue.length && parents[end] === -1; cursor++) {
      const id = queue[cursor];
      const x = id % this.width;
      const y = Math.floor(id / this.width);
      for (const [nx, ny] of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]]) {
        if (!this.open(nx, ny)) continue;
        const next = nx + ny * this.width;
        if (parents[next] !== -1) continue;
        parents[next] = id;
        queue.push(next);
      }
    }
    if (parents[end] === -1) return [];
    const path = [to];
    for (let id = end; id !== start; id = parents[id]) {
      path.push(cellCenter(id % this.width, Math.floor(id / this.width)));
    }
    path.push(cellCenter(sx, sy));
    return path.reverse();
  }
}

const tileLayers = ['Ground', 'Walls', 'Furniture', 'AbovePlayer', 'Collision'];

export function validateMap(map: WorldMap, chapter: WorldChapter) {
  const fail = (reason: string): never => { throw new Error(`${chapter}: ${reason}`); };
  if (map.orientation !== 'orthogonal' || map.infinite || map.tilewidth !== TILE || map.tileheight !== TILE ||
      map.width !== 30 || map.height !== 16) fail('invalid map format');
  const set = map.tilesets?.[0];
  if (map.tilesets.length !== 1 || set?.name !== 'world' || set.firstgid !== 1 || set.tilecount !== 17 ||
      set.image !== '../tilesets/world.png' || set.columns !== 17 || set.imagewidth !== 272 ||
      set.imageheight !== TILE || set.tilewidth !== TILE || set.tileheight !== TILE ||
      !set.tiles?.some((tile) => tile.id === 16 && tile.properties.some(({ name, value }) => name === 'collides' && value === true))) {
    fail('invalid tileset');
  }
  if (new Set(map.layers.map((layer) => layer.name)).size !== map.layers.length) fail('duplicate layer');
  const layers: Record<string, TileLayer> = {};
  for (const name of tileLayers) {
    const layer = map.layers.find((entry): entry is TileLayer => entry.name === name && entry.type === 'tilelayer');
    if (!layer) return fail(`missing tile layer ${name}`);
    if (layer.width !== map.width || layer.height !== map.height || layer.data.length !== map.width * map.height ||
        layer.data.some((gid) => !Number.isInteger(gid) || gid < 0 || gid > set.tilecount ||
          (name === 'Collision' ? gid !== 0 && gid !== 17 : gid === 17))) {
      fail(`invalid tiles in ${name}`);
    }
    layers[name] = layer;
  }
  const grid = new WalkGrid(map.width, map.height, layers.Collision.data);
  function points(name: string): MapPoint[] {
    const layer = map.layers.find((entry): entry is ObjectLayer => entry.name === name && entry.type === 'objectgroup');
    if (!layer) return fail(`missing object layer ${name}`);
    const result = layer.objects.map((entry) => {
      if (!entry.point || !entry.name || !Number.isFinite(entry.x) || !Number.isFinite(entry.y) ||
          entry.x < 0 || entry.x >= map.width * TILE || entry.y < 0 || entry.y >= map.height * TILE) fail(`invalid point in ${name}`);
      const data = Object.fromEntries(entry.properties.map(({ name, value }) => [name, value])) as MapProperties;
      if (data.prerequisite && !flags.includes(data.prerequisite)) fail(`unknown quest flag ${data.prerequisite}`);
      return { name: entry.name, x: entry.x, y: entry.y, ...data };
    });
    if (name !== 'Props' && new Set(result.map((point) => point.name)).size !== result.length) fail(`duplicate point in ${name}`);
    return result;
  }
  const spawns = Object.fromEntries(points('SpawnPoints').map((point) => [point.name, point]));
  const interactions = points('Interactables');
  const triggers = points('SceneTriggers');
  const sceneryProps = points('Props');
  const chairSlots = sceneryProps.filter((point) => point.slot === 'seat_player' || point.slot === 'seat_partner');
  if (chapter === 'cafe' || chapter === 'home') {
    for (const slot of ['seat_player', 'seat_partner'] as const) {
      const positions = chairSlots.filter((point) => point.slot === slot);
      if (positions.length !== 1 || positions[0].name !== 'table_chair') fail(`missing or invalid ${slot} chair`);
      const chair = positions[0];
      spawns[slot] = { name: slot, x: chair.x, y: chair.y - 5 };
    }
  }
  if (!spawns.entry || !spawns.companion) fail('missing spawn');
  if (chapter !== 'airport' && (!spawns.seat_player || !spawns.seat_partner ||
      Math.hypot(spawns.seat_player.x - spawns.seat_partner.x, spawns.seat_player.y - spawns.seat_partner.y) < TILE)) {
    fail('missing or overlapping couple seats');
  }
  for (const point of [...Object.values(spawns), ...interactions, ...triggers]) {
    if (!grid.route(spawns.entry, point).length) fail(`unreachable ${point.name}`);
  }
  for (const point of interactions) {
    const validOptional = (chapter === 'cafe' && point.action === 'photo' && point.prerequisite === 'dateComplete') ||
      (chapter === 'home' && (point.action === 'memories' || (point.action === 'keepsake' && point.prerequisite === 'photoTaken')));
    if (!point.dialogue ? !validOptional : !Object.hasOwn(story, point.dialogue)) fail(`invalid action ${point.name}`);
  }
  const storyActions = interactions.flatMap((point) => point.dialogue ? [point] : []);
  const expectedQuests = chapterQuests[chapter];
  if (storyActions.length !== expectedQuests.length || !expectedQuests.every((flag, index) => {
    const action = storyActions.find((point) => point.dialogue && story[point.dialogue].flag === flag);
    return action && action.prerequisite === expectedQuests[index - 1];
  })) fail('missing or out-of-order chapter quests');
  const next = chapters[chapters.indexOf(chapter) + 1];
  if (triggers.length !== (next === 'ending' ? 0 : 1)) fail('incorrect exit count');
  for (const point of triggers) {
    if (point.destination !== next || point.spawn !== 'entry' || !point.prerequisite ||
        !interactions.some((action) => action.dialogue && story[action.dialogue].flag === point.prerequisite)) {
      fail(`invalid exit ${point.name}`);
    }
  }
  for (const point of sceneryProps) {
    if (!Object.hasOwn(props, point.name)) fail(`unknown prop ${point.name}`);
  }
  const doors = sceneryProps.filter((point) => point.slot === 'exit');
  if (triggers.length !== doors.length || doors.some((door) => door.name !== 'door' ||
      Math.hypot(door.x - triggers[0].x, door.y - triggers[0].y) > 34)) fail('missing exit door');
  return { grid, spawns, interactions: [...interactions, ...triggers], sceneryProps };
}
