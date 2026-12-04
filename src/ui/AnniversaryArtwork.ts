// Vector shapes are sampled into character cells; their pixels are never displayed directly.
const size = 144;

type Paint = readonly [shape: string, shadow: string, light: string, lightX: number, lightY: number];

const heartSilhouette = 'M72 39C51 6 9 15 9 48C9 79 46 108 72 129C98 108 135 79 135 48C135 15 93 6 72 39Z';
const heart: readonly Paint[] = [
  [heartSilhouette, '#b12647', '#ff9e7e', 35, 26],
  ['M72 39C95 8 133 19 135 48C135 62 126 78 119 83C128 62 123 48 112 39C102 32 86 34 72 39Z', '#b51846', '#f99e9c', 111, 23],
  ['M10 50C14 79 47 109 72 128C89 115 108 99 120 82C106 95 92 104 72 115C51 103 26 79 10 50Z', '#831a3a', '#eca978', 60, 105],
  ['M16 53C11 29 31 17 51 24C34 22 22 33 19 49Z', '#fa9386', '#fff3c1', 31, 27],
  ['M89 29C107 16 126 25 130 43C121 27 102 23 89 29Z', '#e98191', '#ffd5ac', 110, 25],
  ['M112 75C100 94 86 107 72 117C84 112 106 96 112 75Z', '#b52a50', '#f69782', 87, 105],
];

const plane: readonly Paint[] = [
  ['M57 58L30 40L31 37L77 55L106 54L119 59L91 64Z', '#667999', '#bcd5e5', 64, 50],
  ['M8 55L23 55L12 35L19 34L37 54L106 53Q125 53 137 61Q139 65 131 68Q120 72 108 72L51 71Q23 70 8 58Z', '#8094aa', '#fff6d4', 102, 55],
  ['M18 61Q60 65 107 64Q126 64 137 61Q139 65 131 68Q120 72 108 72L51 71Q29 70 18 61Z', '#435774', '#b3b7b4', 114, 67],
  ['M115 56Q126 56 133 60L124 62L115 60Z', '#242d50', '#537694', 125, 56],
  ['M41 58L108 57L110 61L40 62Z', '#556684', '#657f99', 77, 58],
  ['M62 67L86 66L53 99L40 101L46 93Z', '#5b789a', '#eddfc3', 78, 69],
  ['M73 77L91 76Q100 76 102 81Q99 87 82 88L74 87Q68 85 73 77Z', '#657895', '#f4e9c5', 91, 79],
  ['M94 77Q102 77 103 81Q102 85 96 86Q91 83 94 77Z', '#354968', '#aabed1', 101, 78],
];

const wing: readonly Paint[] = [
  ['M71 69C44 57 13 7 6 12C0 26 8 60 21 74C29 83 53 80 71 72Z', '#183dba', '#bcfbff', 12, 29],
  ['M71 70C57 65 34 52 12 24C13 46 22 64 34 70C47 76 58 75 71 70Z', '#153ad2', '#40d9ff', 24, 49],
  ['M71 72C49 73 28 70 18 77C7 85 17 99 25 101C21 109 29 117 39 113C47 124 61 108 64 101C68 91 72 80 71 72Z', '#212cb3', '#aaf6ff', 26, 102],
  ['M71 73C58 80 39 79 26 80C20 87 27 96 34 97C31 105 39 111 45 105C54 108 63 94 67 84Z', '#193ed6', '#46dfff', 39, 94],
  ['M71 70C47 59 28 37 10 17C18 37 38 59 65 70C45 63 33 65 20 62L22 65C37 69 53 68 68 72C47 75 34 76 22 81L23 84C36 78 49 78 68 74C54 83 45 95 43 107L46 106C49 93 58 84 71 74Z', '#101954', '#2e53a6', 55, 64],
  ['M6 12C7 40 14 56 21 65L17 64C8 53 4 37 6 12Z', '#638fda', '#dcffff', 8, 31],
  ['M20 86L24 87L25 92L21 91ZM30 102L34 102L35 106L31 108ZM40 108L44 107L45 110L42 113Z', '#88acff', '#effaff', 27, 101],
];

const butterflyBody: readonly Paint[] = [
  ['M72 63Q67 49 57 45L56 42Q69 46 72 58Q75 46 88 42L87 45Q77 49 73 63Z', '#b78a52', '#fff6bf', 72, 46],
  ['M72 57C77 57 77 66 75 70C78 76 75 91 72 97C69 91 66 76 69 70C67 66 67 57 72 57Z', '#b1793b', '#ffdf93', 71, 70],
];

export function anniversaryArtwork(subject: 'heart' | 'plane' | 'butterfly') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const brush = canvas.getContext('2d', { willReadFrequently: true });
  if (!brush) return;
  const shapes = { heart, plane, butterfly: [...wing, ...wing, ...butterflyBody] }[subject];
  shapes.forEach(([shape, shadow, light, x, y], index) => {
    const outline = new Path2D(shape);
    const reflect = subject === 'butterfly' && index >= wing.length && index < wing.length * 2;
    if (reflect) {
      brush.save();
      brush.translate(size, 0);
      brush.scale(-1, 1);
    }
    const gradient = brush.createRadialGradient(x, y, 1, x, y, subject === 'heart' ? 55 : 34);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, shadow);
    brush.fillStyle = gradient;
    if (subject === 'heart') {
      brush.save();
      brush.clip(new Path2D(heartSilhouette));
    }
    brush.fill(outline);
    if (reflect || subject === 'heart') brush.restore();
  });
  return { size, colors: brush.getImageData(0, 0, size, size).data };
}
