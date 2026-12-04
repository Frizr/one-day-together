import { assetUrl } from '../content/content';

const densityRamp = ' .:-=+*#%@';
const bayer = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function asciiGlyph(light: number, row: number, col: number) {
  // Use the same threshold for each cell over time so shadows don't shimmer.
  const offset = (bayer[row % 4][col % 4] / 16 - .5) * .9;
  const level = Math.round(light * (densityRamp.length - 1) + offset);
  return densityRamp[Math.max(0, Math.min(densityRamp.length - 1, level))];
}

export async function loadAnniversaryPlate(name: string) {
  const image = new Image();
  image.src = assetUrl(`assets/anniversary/${name}.png`);
  try {
    await image.decode();
    return image;
  } catch {
    return undefined;
  }
}

export function samplePlate(plate: HTMLImageElement, width: number, height: number, cover = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const brush = canvas.getContext('2d');
  if (!brush) return;
  if (cover) {
    const scale = Math.max(width / plate.width, height / plate.height);
    const w = plate.width * scale;
    const h = plate.height * scale;
    brush.drawImage(plate, (width - w) / 2, (height - h) / 2, w, h);
  } else {
    brush.drawImage(plate, 0, 0, width, height);
  }
  return brush.getImageData(0, 0, width, height).data;
}

export function plateBackdrop(plate: HTMLImageElement, width: number, height: number, font: number, fadeTop: boolean) {
  const cellWidth = font * .63;
  const cellHeight = font * .87;
  const cols = Math.ceil(width / cellWidth);
  const rows = Math.ceil(height / cellHeight);
  const pixels = samplePlate(plate, cols, rows, fadeTop);
  if (!pixels) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const brush = canvas.getContext('2d');
  if (!brush) return;
  brush.font = `600 ${font}px monospace`;
  brush.textBaseline = 'middle';
  for (let row = 0; row < rows; row++) {
    const top = fadeTop ? Math.min(1, row / (rows * .17)) : 1;
    const bottom = Math.min(1, (rows - row) / (rows * .18));
    for (let col = 0; col < cols; col++) {
      const index = (row * cols + col) * 4;
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const value = (red + green * 2 + blue) / 4;
      if (value < 10) continue;
      const symbol = asciiGlyph(value / 168, row, col);
      if (symbol === ' ') continue;
      const edge = fadeTop ? 1 : .37 + .63 * Math.min(1, Math.abs(col / cols - .5) * 3.25);
      brush.fillStyle = `rgb(${red} ${green} ${blue})`;
      brush.globalAlpha = top * bottom * edge * Math.min(1, .30 + value / 116);
      brush.fillText(symbol, col * cellWidth, (row + .5) * cellHeight);
    }
  }
  return canvas;
}
