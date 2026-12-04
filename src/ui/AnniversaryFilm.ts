import { anniversaryArtwork } from './AnniversaryArtwork';
import { anniversaryBouquet, type GlyphTone, type SceneGlyph } from './AnniversaryBouquet';
import { asciiGlyph, loadAnniversaryPlate, plateBackdrop, samplePlate } from './AnniversaryPlates';
import { anniversaryScenery } from './AnniversaryScenery';

const shades = '.:;-=+*#%@';
const rgb = ([r, g, b]: GlyphTone) => `rgb(${r} ${g} ${b})`;
export const butterflyAt = 22;
export const bouquetAt = 29;
export const bouquetMorph = { start: 36.4, end: 42 };
export const letterReveal = 46;
const butterflyStart = 21.2;
const butterflyEnd = 29;
const bouquetStart = bouquetAt - 1.25;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const wave = (value: number) => (1 + Math.sin(value)) / 2;
const ease = (value: number) => {
  const time = clamp(value);
  return time * time * (3 - 2 * time);
};
function bouquetTurn(time: number) {
  const settlingDuration = .9;
  const settling = clamp((time - bouquetMorph.start + settlingDuration) / settlingDuration);
  // Ease to a stop at the exact angle sampled by the glyph morph.
  const rotationTime = time + settlingDuration * settling ** 2 * (1 - settling);
  return -.32 + (rotationTime - bouquetAt) * 2 * Math.PI / 6.2;
}
const noise = (seed: number) => {
  const bits = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  return (Math.imul(bits ^ (bits >>> 13), 0xc2b2ae35) >>> 0) / 4294967296;
};

export interface FilmPointer {
  x: number;
  y: number;
  presence: number;
}

interface HeartGlyph extends SceneGlyph {
  depth: number;
  diagonal: number;
  center: number;
  lit: { color: string; token: string }[];
}

// Split both silhouettes the same way so neighbors travel together.
function alignGlyphs(from: SceneGlyph[], to: SceneGlyph[], pair: (from: SceneGlyph, to: SceneGlyph) => void, splitX = true) {
  const axis = splitX ? 'x' : 'y';
  from.sort((a, b) => a[axis] - b[axis]);
  to.sort((a, b) => a[axis] - b[axis]);
  if (from.length <= 8) {
    from.forEach((point, index) => pair(point, to[index]));
    return;
  }
  const middle = Math.floor(from.length / 2);
  alignGlyphs(from.slice(0, middle), to.slice(0, middle), pair, !splitX);
  alignGlyphs(from.slice(middle), to.slice(middle), pair, !splitX);
}

export function anniversaryFilm(context: CanvasRenderingContext2D, playMotion = true) {
  let width = 0;
  let height = 0;
  let font = 0;
  let shapeWidth = 0;
  let hearts: HeartGlyph[] = [];
  let heartSize = 0;
  let plane: SceneGlyph[] = [];
  let planeSize = 0;
  let wings: [left: SceneGlyph[], right: SceneGlyph[]] = [[], []];
  let butterflyBody: SceneGlyph[] = [];
  let butterflySize = 0;
  let wingFont = 0;
  let morph: {
    from: SceneGlyph; to: SceneGlyph; lag: number;
    startOpacity: number; endOpacity: number; colors: string[];
  }[] = [];
  let bouquetSize = 0;
  let bouquetFont = 0;
  let projectBouquet: ReturnType<typeof anniversaryBouquet> | undefined;
  let haze: CanvasGradient;
  let blueHaze: CanvasGradient;
  let nightSky: CanvasGradient;
  let dawnSky: CanvasGradient;
  let nearX = 0;
  let nearY = 0;
  let presence = 0;
  const heartArt = anniversaryArtwork('heart');
  const planeArt = anniversaryArtwork('plane');
  let butterflyArt = anniversaryArtwork('butterfly');
  const scenery = anniversaryScenery(context);
  let coastPhoto: HTMLImageElement | undefined;
  let gardenPhoto: HTMLImageElement | undefined;
  let coast: HTMLCanvasElement | undefined;
  let garden: HTMLCanvasElement | undefined;
  const ready = playMotion ? Promise.all(['morpho', 'coast', 'garden'].map(loadAnniversaryPlate))
    .then(([morpho, bay, forest]) => {
      const size = 336;
      const wings = morpho && samplePlate(morpho, size, size);
      if (wings) butterflyArt = { size, colors: wings };
      coastPhoto = bay;
      gardenPhoto = forest;
      if (width && height) resize(width, height, true);
    }) : undefined;

  function resize(nextWidth: number, nextHeight: number, redraw = false) {
    if (!redraw && nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.75);
    context.canvas.width = Math.round(width * scale);
    context.canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.textBaseline = 'middle';
    shapeWidth = Math.min(width * .89, height * 1.11, 965);
    bouquetSize = Math.min(width * .99, height * .90, 670);
    bouquetFont = Math.max(4.5, Math.min(7.2, bouquetSize / 78));
    font = Math.max(7, Math.min(12, shapeWidth / 68));
    heartSize = Math.min(width * .96, height * .95, 760);
    hearts = sample(heartArt, heartSize, font).map(point => {
      const x = point.x / heartSize;
      const y = point.y / heartSize;
      const depth = heartSize * .20 * Math.sqrt(clamp(1 - (x / .53) ** 2 - ((y + .05) / .54) ** 2));
      const whiteGold = [255, 232, 183];
      const row = Math.round((point.y + heartSize / 2) / (font * .83) - .5);
      const col = Math.round((point.x + heartSize / 2) / (font * .64) - .5);
      const lit = Array.from({ length: 5 }, (_, index) => {
        const light = (index + 1) / 5;
        const [r, g, b] = point.tone.map((value, channel) => Math.round(value + (whiteGold[channel] - value) * light * .83));
        return { color: rgb([r, g, b]), token: asciiGlyph(.54 + light * .46, row, col) };
      });
      return {
        ...point, depth, diagonal: x * 1.9 + y * .66, lit,
        center: 1 - ease(Math.hypot(point.x / (shapeWidth * .43), point.y / (shapeWidth * .30))),
      };
    });
    planeSize = Math.min(width * .57, height * .43, 410);
    plane = sample(planeArt, planeSize, Math.max(6, font * .8));
    butterflySize = Math.min(width * .85, height * .70, 740);
    wingFont = Math.max(6, font * .84);
    wings = [[], []];
    butterflyBody = [];
    for (const point of sample(butterflyArt, butterflySize, wingFont)) {
      const spine = Math.abs(point.x) < butterflySize * .036;
      const antenna = point.y < -butterflySize * .055 && Math.abs(point.x) < butterflySize * .076;
      if (spine || antenna) {
        butterflyBody.push({ ...point, color: '#bf9d72' });
      } else {
        wings[point.x < 0 ? 0 : 1].push(point);
      }
    }
    scenery.resize(width, height, font);
    coast = coastPhoto && plateBackdrop(coastPhoto, Math.ceil(width * 1.06), Math.ceil(height * .65), font * .76, true);
    garden = gardenPhoto && plateBackdrop(gardenPhoto, Math.ceil(width * 1.04), Math.ceil(height * 1.04), font * .78, false);
    if (!redraw && playMotion) {
      projectBouquet = anniversaryBouquet(bouquetSize, bouquetFont);
      const bouquet = projectBouquet(bouquetTurn(bouquetMorph.start));
      const count = Math.max(bouquet.length, hearts.length);
      const resample = (points: SceneGlyph[]) => {
        const copies = Array.from({ length: count }, (_, index) => points[Math.floor(index * points.length / count)]);
        const uses = new Map<SceneGlyph, number>();
        for (const point of copies) uses.set(point, (uses.get(point) ?? 0) + 1);
        return { copies, opacity: (point: SceneGlyph) => 1 - (1 - point.opacity) ** (1 / uses.get(point)!) };
      };
      morph = [];
      if (bouquet.length && hearts.length) {
        const source = resample(bouquet);
        const target = resample(hearts);
        alignGlyphs(source.copies, target.copies, (from, to) => {
          const colors = Array.from({ length: 9 }, (_, step) => {
            const [r, g, b] = from.tone.map((value, channel) => Math.round(value + (to.tone[channel] - value) * step / 8));
            return rgb([r, g, b]);
          });
          morph.push({
            from, to, colors, lag: clamp(.48 + from.y / bouquetSize) * .12,
            startOpacity: source.opacity(from), endOpacity: target.opacity(to),
          });
        });
      }
    }
    haze = context.createRadialGradient(width / 2, height * .47, 0, width / 2, height * .47, shapeWidth * .61);
    haze.addColorStop(0, '#3c192166');
    haze.addColorStop(.7, '#3b162236');
    haze.addColorStop(1, '#08060700');
    blueHaze = context.createRadialGradient(width / 2, height * .46, 5, width / 2, height * .46, butterflySize * .74 + 5);
    blueHaze.addColorStop(0, '#101e496b');
    blueHaze.addColorStop(.65, '#10243232');
    blueHaze.addColorStop(1, '#08060700');
    nightSky = flightSky('#121a35', '#443454', '#1b344b');
    dawnSky = flightSky('#24273b', '#a65365', '#3d4163');
  }

  function flightSky(zenith: string, horizon: string, water: string) {
    const gradient = context.createLinearGradient(0, height * .10, 0, height * .90);
    gradient.addColorStop(0, '#09070800');
    gradient.addColorStop(.36, zenith);
    gradient.addColorStop(.56, horizon);
    gradient.addColorStop(.61, water);
    gradient.addColorStop(.83, water);
    gradient.addColorStop(1, '#09070800');
    return gradient;
  }

  function backdrop(time: number, opacity: number) {
    const warm = ease((time - 28.15) / 2.1);
    const focus = ease((time - 44.3) / 4.7);
    const bouquetFocus = ease((time - 28.4) / 1.2) * (1 - ease((time - bouquetMorph.start) / 2.2));
    if (garden) {
      const drift = Math.sin(Math.min(time, bouquetMorph.end) * .27) * width * .008;
      context.globalAlpha = opacity * (1 - focus * .86) * (1 - bouquetFocus * .86);
      context.drawImage(garden, drift - width * .02, -height * .015);
    }
    context.globalAlpha = opacity * (1 - warm);
    context.fillStyle = blueHaze;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = opacity;
    context.fillStyle = haze;
    context.globalAlpha *= warm * (1 - bouquetFocus * .75);
    context.fillRect(0, 0, width, height);

    scenery.garden(time, opacity * (1 - .62 * focus) * (1 - bouquetFocus * .82), !garden);
    if (time >= butterflyStart) scenery.driftingCharacters(time - butterflyStart, opacity * (1 - .87 * focus), warm);
  }

  function join(time: number) {
    const progress = clamp((time - bouquetMorph.start) / (bouquetMorph.end - bouquetMorph.start));
    context.font = `600 ${bouquetFont + (font - bouquetFont) * ease(progress)}px monospace`;
    for (const { from, to, lag, startOpacity, endOpacity, colors } of morph) {
      const move = ease((progress - lag) / (1 - lag));
      const arc = Math.sin(move * Math.PI);
      const x = from.x + (to.x - from.x) * move + to.x * arc * .13;
      const y = from.y + (to.y - from.y) * move - arc * .08 * bouquetSize;
      context.fillStyle = colors[Math.round(move * 8)];
      const opacity = startOpacity + (endOpacity - startOpacity) * move;
      context.globalAlpha = clamp(opacity * (1 + .24 * pointerInfluence(x, y)) * (1 - .20 * arc));
      context.fillText(move < .35 ? from.token : to.token, width / 2 + x, height * .47 + y);
    }
  }

  function pointerInfluence(x: number, y: number) {
    if (!presence) return 0;
    const distance = Math.hypot(x - nearX, y - nearY);
    return presence * ease(1 - distance / (bouquetSize * .48));
  }

  function glyph(point: SceneGlyph, x: number, y: number, opacity: number, ink: Pick<SceneGlyph, 'color' | 'token'> = point) {
    context.fillStyle = ink.color;
    context.globalAlpha = clamp(opacity * (1 + .24 * pointerInfluence(x, y)));
    context.fillText(ink.token, width / 2 + x, height * .47 + y);
  }

  function heart(time: number) {
    const age = time - bouquetMorph.end;
    const focus = ease((time - 44.3) / 4.7);
    const yaw = .48 * ease(age / 1.40) - .88 * ease((age - 1.45) / 2.03) + .40 * ease((age - 3.55) / 1.65);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const roll = yaw * .15;
    const rollCos = Math.cos(roll);
    const rollSin = Math.sin(roll);
    const beat = Math.exp(-((age - .91) ** 2) / .092) + .80 * Math.exp(-((age - 2.77) ** 2) / .11);
    const pulse = 1 + .072 * beat * (1 - focus) * ease(age / .42);
    const lamp = age < 2.30 ? -1.34 + (age - .20) * 1.32 : 1.34 - (age - 2.30) * 1.34;
    const glow = ease(age / .45) * (1 - focus);
    const camera = heartSize * 2.40;
    context.font = `600 ${font}px monospace`;
    for (const point of hearts) {
      const across = point.x * cos + point.depth * sin;
      const turnedDepth = point.depth * cos - point.x * sin;
      const perspective = pulse * (camera - point.depth) / (camera - turnedDepth);
      const x = (across * rollCos - point.y * rollSin) * perspective;
      const y = (across * rollSin + point.y * rollCos) * perspective;
      const band = Math.exp(-((point.diagonal - lamp) ** 2) / .079);
      const light = Math.round(5 * glow * band);
      glyph(point, x, y, point.opacity * (1 - focus * (.71 + point.center * .26)), point.lit[light - 1] ?? point);
    }
  }

  function flight(time: number) {
    const alpha = (.6 + .4 * ease((time - 12.2) / 1.2)) * (1 - ease((time - butterflyStart) / 1.55));
    const travel = ease((time - 13.3) / 8.4);
    const horizon = height * .58;
    const dawn = ease((time - 15.8) / 4.4);
    context.globalAlpha = alpha;
    context.fillStyle = nightSky;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = alpha * dawn * .82;
    context.fillStyle = dawnSky;
    context.fillRect(0, 0, width, height);
    if (coast) {
      const drift = -width * (.014 + .032 * travel);
      context.globalAlpha = alpha * (.77 + .20 * dawn);
      context.drawImage(coast, drift, height * .35);
    }
    context.font = `${font}px monospace`;
    for (let star = 0; star < 92; star++) {
      const x = width * noise(star + 9002);
      const y = horizon * noise(star + 2881);
      context.globalAlpha = alpha * (.18 + noise(star + 670) * .55) * (1 - dawn * .6);
      context.fillStyle = star % 4 ? '#b7d5f8' : '#ffe0ad';
      context.fillText(star % 13 ? '.' : '+', x, y);
    }
    const moonRadius = Math.min(width * .13, height * .104);
    const moonX = width * .72;
    const moonY = height * .22;
    for (let my = -moonRadius; my < moonRadius; my += font * 1.02) {
      for (let mx = -moonRadius; mx < moonRadius; mx += font * .65) {
        const outer = Math.hypot(mx, my) / moonRadius;
        const shadow = Math.hypot(mx + moonRadius * .52, my + moonRadius * .31) / moonRadius;
        if (outer > 1 || shadow < .96) continue;
        const light = clamp((shadow - .96) * 2 + .26);
        context.globalAlpha = alpha * (.65 + light * .35);
        context.fillStyle = light > .65 ? '#ffe8bc' : '#cf9abd';
        context.fillText(shades[Math.round(light * 8)], moonX + mx, moonY + my);
      }
    }
    const cloudColors = coast ? [] : ['#f0aabb', '#9497b3', '#587b9b'];
    for (const [layer, color] of cloudColors.entries()) {
      context.fillStyle = color;
      for (let x = 0, col = 0; x < width; x += font * .67, col++) {
        const u = x / width;
        const ridge = horizon + height * (.047 * layer + .043 * Math.sin(u * 7 + layer * 1.6)
          + .019 * Math.sin(u * 19 - layer) + .008 * Math.cos(u * 38 + layer * 2));
        for (let row = 0; row < 8; row++) {
          const grain = noise(col * 237 + row * 11 + layer * 427);
          const density = clamp(1 - row / 8 + grain * .3);
          if (grain > density) continue;
          context.globalAlpha = alpha * density * (.28 + grain * .51);
          context.fillText(shades[Math.floor(density * 6)], x, ridge + row * font * .85);
        }
      }
    }
    scenery.water(time, alpha * (coast ? .46 : 1), !coast);
    for (let ripple = 0; ripple < 160; ripple++) {
      const depth = noise(ripple + 872);
      const x = moonX + (noise(ripple + 482) - .5) * width * (.12 + .53 * depth);
      const y = height * (.67 + depth * .19);
      const reflection = .75 + .25 * Math.cos(time * 1.3 - depth * 9 + ripple * .51);
      context.globalAlpha = alpha * (1 - depth) * reflection * (.25 + .57 * noise(ripple + 942));
      context.fillStyle = ripple % 3 ? '#96d2e8' : '#ffd0ad';
      context.fillText(ripple % 7 ? '-' : '=', x + Math.sin(time * .8 + depth * 8) * depth * font * 1.4, y);
    }
    const flightX = width * (-.27 + .54 * travel);
    const flightY = height * (.030 - .012 * travel);
    const slipstream = ease((time - 13.8) / 1.8);
    const tail = flightX - planeSize * .40;
    context.fillStyle = '#b7cbe1';
    for (let i = 0; i < 13; i++) {
      const drift = (i + 1) / 13;
      const gap = drift * Math.min(width * .19, 138);
      const x = width / 2 + tail - gap;
      const y = height * .47 + flightY - planeSize * .12 + drift * font * 1.1;
      context.globalAlpha = alpha * slipstream * (1 - drift) ** 2 * .25;
      context.fillText(i % 3 ? '-' : '.', x, y);
    }
    context.font = `600 ${Math.max(6, font * .8)}px monospace`;
    for (const point of plane) glyph(point, flightX + point.x, flightY + point.y, alpha * point.opacity);
  }

  function sample(art: ReturnType<typeof anniversaryArtwork>, extent: number, glyphSize: number) {
    const points: SceneGlyph[] = [];
    if (!art) return points;
    const stepX = glyphSize * .64;
    const stepY = glyphSize * .83;
    for (let y = stepY / 2, row = 0; y < extent; y += stepY, row++) {
      const sampleY = Math.floor(y / extent * art.size);
      for (let x = stepX / 2, col = 0; x < extent; x += stepX, col++) {
        const sampleX = Math.floor(x / extent * art.size);
        const at = 4 * (sampleY * art.size + sampleX);
        const coverage = art.colors[at + 3] / 255;
        if (coverage < .07) continue;
        const [r, g, b] = [art.colors[at], art.colors[at + 1], art.colors[at + 2]];
        const luminance = (.35 * r + .43 * g + .22 * b) / 255;
        const density = clamp(.25 + .87 * luminance);
        const token = asciiGlyph(density, row, col);
        points.push({
          x: x - extent / 2, y: y - extent / 2,
          token, tone: [r, g, b], color: rgb([r, g, b]),
          opacity: coverage * (.73 + density * .27),
        });
      }
    }
    return points;
  }

  function bouquet(time: number) {
    if (!projectBouquet) return;
    const opening = ease((time - bouquetStart) / 1.55);
    const lift = (1 - opening) * bouquetSize * .065;
    context.font = `600 ${bouquetFont}px monospace`;
    for (const point of projectBouquet(bouquetTurn(time))) {
      glyph(point, point.x, point.y + lift, opening);
    }
  }

  function butterflyFlight(time: number) {
    const age = time - butterflyStart;
    const entry = ease(age / 1.65);
    const exitLight = 1 - ease((time - (butterflyEnd - 1.04)) / 1.04);
    const bank = ease((time - 26.4) / 1.05);
    const exit = clamp((time - 26.8) / (butterflyEnd - 26.8)) ** 1.52;
    const glide = Math.exp(-((age - 4.65) ** 2) / .29);
    const strokePhase = (age * 1.8) % 1;
    const downstroke = strokePhase < .38
      ? ease(strokePhase / .38)
      : 1 - ease((strokePhase - .38) / .62);
    const beat = (1.10 - 1.33 * downstroke) * (1 - .83 * glide);
    const yaw = -.28 + .22 * entry + .74 * bank;
    const roll = -.11 + .10 * entry + .48 * bank;
    const pitch = .16 + .28 * bank;
    const yawCos = Math.cos(yaw);
    const yawSin = Math.sin(yaw);
    const rollCos = Math.cos(roll);
    const rollSin = Math.sin(roll);
    const pitchCos = Math.cos(pitch);
    const pitchSin = Math.sin(pitch);
    const centerX = butterflySize * (-.30 + .34 * entry) + width * .94 * exit;
    const centerY = butterflySize * (.20 - .27 * entry - .014 * downstroke * (1 - glide)) - height * .25 * exit;
    const scale = .69 + .31 * entry - .14 * exit;
    const wingLight = .10 + .76 * (age - .42);
    const glint = { color: '#a1efff', token: '*' };
    context.font = `600 ${wingFont}px monospace`;

    function part(points: SceneGlyph[], angle: number, side: number) {
      const wingCos = Math.cos(angle);
      const wingSin = Math.sin(angle);
      const exposure = .60 + .40 * Math.abs(Math.cos(angle - side * yaw));
      for (const point of points) {
        const span = point.x * wingCos;
        const depth = Math.abs(point.x) * wingSin;
        const x = span * yawCos + depth * yawSin;
        const z = depth * yawCos - span * yawSin;
        const y = point.y * pitchCos - z * pitchSin;
        const perspective = scale / (1 - (point.y * pitchSin + z * pitchCos) / (butterflySize * 1.95));
        const wingPosition = Math.abs(point.x) / (butterflySize * .46);
        const shine = side !== 0 && Math.abs(wingPosition - wingLight) < .07 && wingPosition > .14 && point.opacity > .65;
        glyph(point, centerX + (x * rollCos - y * rollSin) * perspective,
          centerY + (x * rollSin + y * rollCos) * perspective, point.opacity * entry * exitLight * exposure,
          shine ? glint : point);
      }
    }

    // Keep the wing roots at the body; bank into the climb before accelerating out of shot.
    const left = beat - .07 * bank;
    const right = beat + .11 * bank;
    const leftNear = yaw > 0;
    part(wings[leftNear ? 1 : 0], leftNear ? right : left, leftNear ? 1 : -1);
    part(butterflyBody, 0, 0);
    part(wings[leftNear ? 0 : 1], leftNear ? left : right, leftNear ? -1 : 1);
  }

  function draw(elapsed: number, pointer: FilmPointer) {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    nearX = (pointer.x - .5) * width;
    nearY = (pointer.y - .47) * height;
    presence = pointer.presence;
    context.save();
    if (elapsed >= 12.2 && elapsed < butterflyStart + 1.55) flight(elapsed);
    if (elapsed >= 21) backdrop(elapsed, ease((elapsed - 21) / 2.6) * (1 - .67 * ease((elapsed - 44.3) / 4.7)));
    if (elapsed >= butterflyStart && elapsed < butterflyEnd) butterflyFlight(elapsed);
    if (elapsed >= bouquetStart && elapsed < bouquetMorph.start) bouquet(elapsed);
    if (elapsed >= bouquetMorph.start && elapsed < bouquetMorph.end) join(elapsed);
    if (elapsed >= bouquetMorph.end) heart(elapsed);
    context.restore();
  }

  return { resize, draw, ready };
}
