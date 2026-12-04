import { asciiGlyph } from './AnniversaryPlates';

export type GlyphTone = readonly [number, number, number];
export interface SceneGlyph {
  x: number;
  y: number;
  token: string;
  tone: GlyphTone;
  color: string;
  opacity: number;
}

type Shade = Pick<SceneGlyph, 'tone' | 'color'> & { density: number };
interface SurfacePoint {
  x: number;
  y: number;
  z: number;
  facing: number;
  light: number;
  shades: Shade[];
}

const fullTurn = 2 * Math.PI;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const palette = (shadow: GlyphTone, highlight: GlyphTone): Shade[] =>
  Array.from({ length: 16 }, (_, index) => {
    const tone = shadow.map((channel, i) => Math.round(channel + (highlight[i] - channel) * index / 15)) as [number, number, number];
    return { tone, color: `rgb(${tone.join(' ')})`, density: .20 + index * .052 };
  });

const wine = palette([56, 10, 32], [255, 112, 138]);
const coral = palette([80, 24, 30], [255, 166, 128]);
const gold = palette([73, 42, 10], [255, 224, 132]);
const orchid = palette([36, 23, 66], [201, 171, 255]);
const ivory = palette([77, 66, 58], [255, 245, 209]);
const leaves = palette([13, 35, 27], [137, 206, 138]);
const paper = palette([55, 22, 39], [232, 168, 159]);
const binding = palette([65, 33, 32], [247, 202, 158]);

function bouquetSurfaces() {
  const points: SurfacePoint[] = [];

  function flower(x: number, y: number, z: number, facing: number, size: number, petals: number, layers: number, shades: Shade[]) {
    const nx = Math.sin(facing);
    const nz = Math.cos(facing);
    for (let layer = 0; layer < layers; layer++) {
      const reach = size * (1 - layer * .25);
      for (let petal = 0; petal < petals; petal++) {
        const angle = (petal + layer * .46) / petals * fullTurn;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        for (let step = 0; step <= 13; step++) {
          const t = step / 13;
          const radius = reach * (.09 + .91 * t);
          const width = reach * (.30 - petals * .009) * Math.sin(Math.PI * t) ** .55;
          for (let edge = -6; edge <= 6; edge++) {
            const span = edge / 6;
            const u = dx * radius - dy * width * span;
            const v = dy * radius + dx * width * span;
            const depth = size * (.15 + layer * .13 - .36 * t + .52 * t * t
              - .12 * span * span + .035 * Math.cos(span * 11));
            points.push({
              x: x + nz * u + nx * (depth + v * .55),
              y: y + v * .84 - depth * .46,
              z: z - nx * u + nz * (depth + v * .55),
              facing: facing + dx * .55 + span * .37,
              light: .35 + t * .44 + .13 * (1 - Math.abs(span)) - .09 * layer
                + .06 * Math.cos(petal * 3.2 + step * .7 + edge * .9),
              shades,
            });
          }
        }
      }
    }
    for (let i = 0; i < 78; i++) {
      const angle = i * 2.399963;
      const radius = size * .20 * Math.sqrt(i / 78);
      const u = Math.cos(angle) * radius;
      const v = Math.sin(angle) * radius;
      points.push({
        x: x + nz * u + nx * (size * .44 + v * .55),
        y: y + v * .84 - size * .20,
        z: z - nx * u + nz * (size * .44 + v * .55),
        facing, light: .5 + .42 * Math.sin(i * 11.1) ** 2, shades: shades === wine ? coral : gold,
      });
    }
    for (let i = 0; i <= 55; i++) {
      const t = i / 55;
      points.push({ x: x * t, y: .94 + (y - .94) * t, z: z * t, facing, light: .49 + .26 * t, shades: leaves });
    }
  }

  flower(-.11, -.70, .13, -.28, .34, 7, 3, wine);
  flower(.55, -.44, .31, .73, .31, 10, 1, gold);
  flower(-.49, -.29, .32, -.82, .34, 6, 2, coral);
  flower(.04, -.23, .54, .05, .29, 6, 2, ivory);
  flower(.34, -.66, -.29, 2.47, .27, 7, 2, orchid);
  flower(-.42, -.44, -.36, -2.46, .28, 9, 1, ivory);
  flower(.05, -.30, -.59, 3.10, .32, 7, 2, coral);
  flower(-.60, -.63, -.07, -1.53, .20, 7, 1, orchid);
  flower(.63, -.18, -.10, 1.66, .21, 8, 1, ivory);

  for (let leaf = 0; leaf < 12; leaf++) {
    const angle = leaf * 2.399963;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let step = 0; step <= 24; step++) {
      const t = step / 24;
      const radius = .16 + t * (.63 + .10 * Math.cos(leaf * 2.4));
      for (let edge = -5; edge <= 5; edge++) {
        const side = edge / 5;
        const spread = Math.sin(t * Math.PI) * .11 * side;
        points.push({
          x: radius * cos - spread * sin,
          y: .31 - t * (.95 + .17 * Math.sin(leaf * 3.2)) + Math.abs(spread) * .7,
          z: radius * sin + spread * cos,
          facing: Math.PI / 2 - angle + side * .5,
          light: .63 - .30 * Math.abs(side) + .08 * Math.cos(step * 1.6 + Math.abs(edge)), shades: leaves,
        });
      }
    }
  }

  // Folded paper flares behind the blooms and gathers above the exposed stems.
  for (let i = 0; i < 208; i++) {
    const angle = i / 208 * fullTurn;
    const fold = .5 + .5 * Math.cos(angle * 7 + .3);
    const rim = -.24 - .17 * fold + .18 * Math.cos(angle);
    for (let row = 0; row <= 44; row++) {
      const t = row / 44;
      const radius = .077 + (.49 + .22 * fold) * t ** .81;
      const seam = t > .94 || (t > .74 && fold > .94);
      points.push({
        x: radius * Math.sin(angle), y: .73 + (rim - .73) * t, z: radius * Math.cos(angle),
        facing: angle + Math.sin(angle * 7) * .46,
        light: seam ? .91 : .29 + .39 * fold + .08 * Math.cos(row * .55 + i * .21),
        shades: t < .10 && t > .03 ? binding : paper,
      });
    }
  }
  return points;
}

export function anniversaryBouquet(extent: number, font: number) {
  const points = bouquetSurfaces();
  const cellWidth = font * .63;
  const cellHeight = font * .86;
  const halfCols = Math.ceil(extent * .63 / cellWidth);
  const halfRows = Math.ceil(extent * .63 / cellHeight);
  const cols = 2 * halfCols + 1;
  const rows = 2 * halfRows + 1;
  const depth = new Float32Array(cols * rows);
  const surface = new Int32Array(depth.length);

  return (turn: number): SceneGlyph[] => {
    const sin = Math.sin(turn);
    const cos = Math.cos(turn);
    depth.fill(-Infinity);
    surface.fill(-1);
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const across = point.x * cos + point.z * sin;
      const toward = point.z * cos - point.x * sin;
      const perspective = extent * .46 / (1 - toward * .21);
      const col = Math.round(across * perspective / cellWidth) + halfCols;
      const row = Math.round((point.y + toward * .21) * perspective / cellHeight) + halfRows;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      const cell = row * cols + col;
      if (toward <= depth[cell]) continue;
      depth[cell] = toward;
      surface[cell] = i;
    }
    const glyphs: SceneGlyph[] = [];
    for (let cell = 0; cell < surface.length; cell++) {
      if (surface[cell] < 0) continue;
      const row = Math.floor(cell / cols);
      const col = cell % cols;
      const point = points[surface[cell]];
      const exposure = clamp(point.light + .17 * Math.cos(point.facing + turn + .62) + depth[cell] * .17);
      const shade = point.shades[Math.round(exposure * 15)];
      glyphs.push({
        x: (col - halfCols) * cellWidth, y: (row - halfRows) * cellHeight,
        token: asciiGlyph(shade.density, row, col), tone: shade.tone, color: shade.color, opacity: 1,
      });
    }
    return glyphs;
  };
}
