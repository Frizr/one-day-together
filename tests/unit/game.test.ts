import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dialogue, portraitPosition, translate, type DialogueId } from '../../src/content/content';
import en from '../../src/content/locales/en.json';
import th from '../../src/content/locales/th.json';
import story from '../../src/content/story.json';
import portraits from '../../src/content/portraits.json';
import { validateMap, type WorldMap } from '../../src/game/world/MapValidator';
import { enterChapter, finishQuest, newGame, objective, type Settings, type WorldChapter } from '../../src/state/GameState';
import { SAVE_KEY, SaveManager, validateSave } from '../../src/state/SaveManager';
import { defaultPhotoStyle } from '../../src/state/PhotoStyle';

const settings: Settings = { locale: 'en', muted: true, reducedMotion: false };

it('retains a valid photo style and opens older or invalid styles as a default keepsake', () => {
  const state = {
    ...newGame(settings), chapter: 'cafe', flags: { reunion: true, ordered: true, dateComplete: true, photoTaken: true },
    choices: { drink: 'tea' },
  };
  expect(validateSave({ ...state, photoStyle: defaultPhotoStyle })?.photoStyle).toEqual(defaultPhotoStyle);
  expect(validateSave(state)?.flags.photoTaken).toBe(true);
  const fallback = validateSave({ ...state, photoStyle: { ...defaultPhotoStyle, player: 'custom-url' } });
  expect(fallback?.flags.photoTaken).toBe(true);
  expect(fallback?.photoStyle).toBeUndefined();
});

describe('story checkpoints', () => {
  it('requires each quest in sequence and persists only the first chosen drink', () => {
    const state = newGame(settings);
    expect(enterChapter(state, 'cafe')).toBe(false);
    expect(enterChapter(state, 'home')).toBe(false);
    expect(finishQuest(state, 'mealComplete')).toBe(false);
    expect(finishQuest(state, 'reunion')).toBe(true);
    expect(finishQuest(state, 'reunion')).toBe(false);
    expect(objective(state)).toBe('airport.after');
    expect(enterChapter(state, 'cafe')).toBe(true);
    expect(finishQuest(state, 'dateComplete')).toBe(false);
    expect(finishQuest(state, 'ordered')).toBe(false);
    expect(finishQuest(state, 'ordered', 'tea')).toBe(true);
    expect(finishQuest(state, 'ordered', 'coffee')).toBe(false);
    expect(objective(state)).toBe('cafe.sit');
    expect(state.choices.drink).toBe('tea');
    expect(finishQuest(state, 'dateComplete')).toBe(true);
    expect(enterChapter(state, 'home')).toBe(true);
    expect(enterChapter(state, 'rooftop')).toBe(false);
    expect(finishQuest(state, 'mealComplete')).toBe(true);
    expect(enterChapter(state, 'rooftop')).toBe(true);
    expect(enterChapter(state, 'ending')).toBe(false);
    expect(finishQuest(state, 'endingUnlocked')).toBe(true);
    expect(enterChapter(state, 'ending')).toBe(true);
    expect(validateSave(state)).toEqual(state);
  });
});

describe('save', () => {
  it.each([
    null, [], 'broken', {}, { version: 2 }, { ...newGame(settings), chapter: 'wrong' },
    { ...newGame(settings), chapter: 'cafe' }, { ...newGame(settings), flags: [] },
    { ...newGame(settings), flags: { reunion: 'true' } }, { ...newGame(settings), choices: { drink: 'pizza' } },
    { ...newGame(settings), flags: { ordered: true } }, { ...newGame(settings), choices: { drink: 'coffee' } },
    { ...newGame(settings), flags: { mealComplete: true } },
    { ...newGame(settings), settings: { ...settings, locale: 'xx' } },
  ])('rejects unsupported or impossible data: %j', (value) => {
    expect(validateSave(value)).toBeUndefined();
  });

  it('recovers from malformed JSON and persists validated settings and state', () => {
    const entries = new Map([[SAVE_KEY, '{bad']]);
    const storage = new SaveManager(() => ({
      getItem: (key) => entries.get(key) ?? null,
      setItem: (key, value) => { entries.set(key, value); },
    }));
    expect(storage.read()).toBeUndefined();
    expect(storage.settings()).toBeUndefined();
    storage.write(newGame(settings));
    storage.writeSettings({ ...settings, locale: 'th' });
    expect(storage.read()).toEqual(newGame(settings));
    expect(storage.settings()).toEqual({ ...settings, locale: 'th' });
  });

  it('keeps playing when the storage getter throws', () => {
    const blocked = new SaveManager(() => { throw new DOMException('blocked', 'SecurityError'); });
    expect(blocked.read()).toBeUndefined();
    expect(blocked.settings()).toBeUndefined();
    expect(() => blocked.write(newGame(settings))).not.toThrow();
    expect(() => blocked.writeSettings(settings)).not.toThrow();
  });
});

describe('localization', () => {
  it('falls back to English, preserves Thai text and substitutes choices literally', () => {
    expect(translate('th', 'only', { drink: '<ชา>' }, { en: { only: 'Try {drink}' }, th: {} })).toBe('Try <ชา>');
    expect(translate('th', 'missing')).toBe('missing');
    expect(translate('th', 'drink.tea')).toBe('ชา');
  });
  it('covers every release dialogue key in both dictionaries', () => {
    expect(Object.keys(th).sort()).toEqual(Object.keys(en).sort());
    for (const id of Object.keys(story) as DialogueId[]) {
      expect(dialogue(id).lines.length).toBeGreaterThan(0);
      for (const [speaker, key, expression] of dialogue(id).lines) {
        expect(translate('en', key)).not.toBe(key);
        expect(translate('th', key)).not.toBe(key);
        expect(portraits.speakers).toContain(speaker);
        expect(portraits.expressions).toContain(expression);
      }
    }
  });
  it('selects distinct atlas cells for both speaker and emotion', () => {
    expect(portraitPosition('partner', 'smile')).toBe('25% 50%');
    expect(portraitPosition('partner', 'shy')).toBe('50% 50%');
    expect(portraitPosition('player', 'soft')).toBe('75% 0%');
    expect(portraitPosition('narrator', 'neutral')).toBeUndefined();
  });
});

const loadMap = (chapter: WorldChapter): WorldMap => JSON.parse(readFileSync(`public/assets/maps/${chapter}.json`, 'utf8'));
describe('Tiled maps', () => {
  it.each(['airport', 'cafe', 'home', 'rooftop'] as const)('%s has valid assets and reachable actions', (chapter) => {
    const { grid, spawns, interactions } = validateMap(loadMap(chapter), chapter);
    expect(interactions.length).toBeGreaterThan(0);
    for (const target of interactions) {
      expect(grid.route(spawns.entry, target).every((point) => grid.contains(point))).toBe(true);
    }
  });

  it('rejects wrong tile IDs, a missing layer and an unreachable waypoint', () => {
    const map = loadMap('airport');
    const collision = map.layers.find((layer) => layer.name === 'Collision');
    if (collision?.type !== 'tilelayer') throw new Error('Missing Collision tile layer');
    collision.data[0] = 999;
    expect(() => validateMap(map, 'airport')).toThrow('invalid tiles in Collision');
    collision.data[0] = 17;
    collision.data[12 + 10 * map.width] = 17;
    expect(() => validateMap(map, 'airport')).toThrow('unreachable companion');
    expect(() => validateMap({ ...map, layers: map.layers.filter((layer) => layer.name !== 'Walls') }, 'airport')).toThrow('missing tile layer Walls');
  });

  it.each(['cafe', 'home'] as const)('%s gives both visible chairs reachable character anchors', (chapter) => {
    const map = loadMap(chapter);
    const world = validateMap(map, chapter);
    for (const slot of ['seat_player', 'seat_partner']) {
      const chair = world.sceneryProps.find((prop) => prop.slot === slot);
      expect(chair).toMatchObject({ name: 'table_chair', x: world.spawns[slot].x, y: world.spawns[slot].y + 5 });
      expect(world.grid.route(world.spawns.entry, world.spawns[slot]).length).toBeGreaterThan(0);
    }
    const layer = map.layers.find((entry) => entry.name === 'Props');
    if (layer?.type !== 'objectgroup') throw new Error('Missing Props');
    layer.objects = layer.objects.filter((object) => !object.properties.some(({ value }) => value === 'seat_partner'));
    expect(() => validateMap(map, chapter)).toThrow('missing or invalid seat_partner chair');
  });
});
