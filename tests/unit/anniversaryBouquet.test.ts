import { expect, test } from 'vitest';
import { anniversaryBouquet } from '../../src/ui/AnniversaryBouquet';

test('turning the bouquet changes the visible glyphs without moving the character grid', () => {
  const project = anniversaryBouquet(510, 6.5);
  const at = ({ x, y }: { x: number; y: number }) => `${x},${y}`;
  const front = project(0);
  const side = project(Math.PI / 2);
  const frontCells = new Map(front.map(glyph => [at(glyph), glyph]));
  const shared = side.filter(glyph => frontCells.has(at(glyph)));
  const changed = shared.filter(glyph => {
    const before = frontCells.get(at(glyph))!;
    return before.token !== glyph.token && before.color !== glyph.color;
  });
  expect(frontCells.size).toBe(front.length);
  expect(front.length).toBeGreaterThan(1500);
  expect(changed.length).toBeGreaterThan(shared.length / 4);
  expect(project(0)).toEqual(front);
});
