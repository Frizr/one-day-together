const mountain = [
  [0, .65], [.08, .61], [.18, .62], [.29, .67], [.39, .64], [.53, .69],
  [.66, .66], [.76, .69], [.85, .65], [.94, .66], [1, .62],
];

function random(seed: number) {
  return (Math.imul((seed + 1) ^ 0x85ebca6b, 0xc2b2ae35) >>> 0) / 4294967296;
}

interface Light {
  x: number;
  y: number;
  size: number;
  phase: number;
}

const driftMarks = ['.', ':', '+', '*', '♥'];

export function anniversaryScenery(context: CanvasRenderingContext2D) {
  const coast = document.createElement('canvas');
  const clouds = document.createElement('canvas');
  const upperBranches = document.createElement('canvas');
  const treeTrunks = document.createElement('canvas');
  const meadow = document.createElement('canvas');
  let width = 0;
  let height = 0;
  let unit = 0;
  let lamps: Light[] = [];
  let motes: { x: number; y: number; depth: number; phase: number; heart: boolean }[] = [];

  function resize(w: number, h: number, font: number) {
    width = w;
    height = h;
    unit = font;
    for (const layer of [coast, clouds, treeTrunks, upperBranches, meadow]) {
      layer.width = width;
      layer.height = height;
    }

    const shore = coast.getContext('2d');
    const sky = clouds.getContext('2d');
    const canopy = upperBranches.getContext('2d');
    const trees = treeTrunks.getContext('2d');
    const ground = meadow.getContext('2d');
    if (!shore || !sky || !canopy || !trees || !ground) return;
    shore.font = sky.font = canopy.font = trees.font = ground.font = `600 ${unit}px monospace`;
    lamps = [];
    const moteCount = Math.round(Math.max(74, Math.min(145, width * height / 4400)));
    motes = Array.from({ length: moteCount }, (_, i) => ({
      x: random(i * 127 + 41), y: random(i * 71 + 801),
      depth: random(i * 43 + 170), phase: i * 2.39996, heart: i % 13 === 0,
    }));

    for (let x = 0, column = 0; x < width; x += unit * .7, column++) {
      const u = x / width;
      const right = mountain.findIndex(([edge]) => edge >= u);
      const [leftX, leftY] = mountain[Math.max(0, right - 1)];
      const [rightX, rightY] = mountain[right];
      const t = right ? (u - leftX) / (rightX - leftX) : 0;
      const ridge = leftY + (rightY - leftY) * t;
      const edge = height * ridge + Math.sin(u * 103) * unit * .6;
      for (let row = 0, y = edge; y < height * .718; y += unit * .81, row++) {
        shore.fillStyle = ['#50688a', '#33496b', '#293b5b', '#1b2b47'][Math.min(row, 3)];
        shore.globalAlpha = .38 + random(column * 93 + row * 23) * .46;
        shore.fillText(row === 0 ? '^' : ':=+*'[row % 4], x, y);
      }
      if (random(column * 229) > .85 && ridge < .67) {
        lamps.push({ x, y: height * .717 - unit * random(column * 293) * 1.3, size: .2 + random(column * 67) * .7, phase: column * .6 });
      }
      for (let row = 0; row < 9; row++) {
        const drift = Math.sin(u * 15 + row * .33) + .33 * Math.sin(u * 39 - row * .81);
        const grain = random(column * 91 + row * 17);
        if (grain < .47 + Math.abs(row - 4) * .073) continue;
        sky.globalAlpha = .13 + grain * .61;
        sky.fillStyle = row < 5 ? '#b0adc8' : '#b4799b';
        sky.fillText('.:+-='[Math.floor(grain * 5)], x, height * .393 + unit * (row + drift * 2.3));
      }
      const bank = height * (.808 + .021 * Math.sin(u * 8.3) - .018 * Math.cos(u * 17.2));
      for (let row = 0, y = bank; y < height; y += unit * .78, row++) {
        const grain = random(column * 584 + row * 79);
        const fade = Math.max(0, 1 - (y - bank) / (height - bank));
        if (grain < .39 + fade * .17) continue;
        ground.globalAlpha = (.24 + grain * .69) * (.57 + fade * .43);
        ground.fillStyle = row < 2 ? '#83a789' : grain > .88 ? '#d5b38f' : '#577b72';
        ground.fillText(row < 2 ? (grain > .82 ? '*' : 'v') : grain > .84 ? '+' : ':', x, y);
      }
    }

    // Branches and leaves are painted onto two overhanging silhouettes, with an open center.
    const canopyWidth = Math.min(width * .28, height * .55);
    for (const side of [-1, 1]) {
      const treeWidth = Math.min(width * .08, height * .14);
      for (let y = 0, row = 0; y < height * .88; y += unit * .77, row++) {
        const lean = 1 - y / height;
        const trunkX = side > 0 ? width - treeWidth * (.55 + lean * .52) : treeWidth * (.12 + lean * .37);
        const trunkWidth = treeWidth * (.44 + .85 * (1 - lean) ** 3);
        for (let x = 0, col = 0; x < trunkWidth; x += unit * .68, col++) {
          const grain = random(row * 83 + col * 105 + side * 18);
          trees.globalAlpha = .40 + .39 * grain;
          trees.fillStyle = col < 2 ? '#897084' : grain > .76 ? '#595369' : '#282737';
          trees.fillText(grain > .78 ? '|' : grain > .50 ? '#' : '+', trunkX + x, y);
        }
      }
      for (let col = 0, x = 0; x < canopyWidth; x += unit * .66, col++) {
        const branch = height * (.06 + .14 * (1 - x / canopyWidth) ** 2) + side * unit * 1.5;
        const drawX = side < 0 ? x : width - x;
        for (let row = -4; row < 11; row++) {
          const grain = random(col * 199 + row * 27 + side * 31);
          const gap = Math.abs(row) / 11 + x / canopyWidth * .39;
          if (grain < gap) continue;
          canopy.globalAlpha = .34 + grain * .55;
          canopy.fillStyle = row === 0 ? '#655068' : grain > .87 ? '#92a585' : '#47566b';
          canopy.fillText(row === 0 ? '=' : grain > .75 ? '+' : ':', drawX, branch + row * unit * .8);
        }
        const vine = random(col * 27 + side * 237);
        if (vine > .88 && x > unit * 2) {
          const leaves = Math.floor(2 + 14 * (1 - x / canopyWidth));
          for (let row = 1; row < leaves; row++) {
            const offset = (vine - .88) * row * unit * side;
            canopy.globalAlpha = .39 + .27 * random(row * 19 + col);
            canopy.fillStyle = row % 3 === 0 ? '#b3b286' : '#658e7e';
            canopy.fillText(row % 3 === 0 ? '+' : '.', drawX + offset, branch + row * unit * .84);
          }
        }
        const stem = random(col * 81 + side * 6);
        if (stem > .46) {
          const foliage = height * (.94 - .16 * (1 - x / canopyWidth) ** 2) - unit * stem * 2.7;
          const stalks = Math.ceil(stem * 9);
          for (let row = 0; row < stalks; row++) {
            canopy.globalAlpha = .32 + .44 * (1 - row / stalks);
            canopy.fillStyle = row === 0 ? '#aab68d' : '#58776b';
            canopy.fillText(row === 0 ? '*' : row % 3 === 0 ? '/' : ':', drawX - side * row * unit * .15, foliage + row * unit * .81);
          }
        }
      }
    }
  }

  function water(time: number, opacity: number, showCoast: boolean) {
    const shift = unit * (time - 17) * .58;
    context.globalAlpha = opacity * .55;
    context.drawImage(clouds, shift, 0);
    context.globalAlpha = opacity;
    if (showCoast) context.drawImage(coast, 0, 0);
    context.font = `600 ${unit}px monospace`;
    for (const lamp of lamps) {
      const light = .83 + .17 * Math.sin(time * .8 + lamp.phase);
      context.fillStyle = '#ffd29c';
      context.globalAlpha = opacity * lamp.size * light;
      context.fillText('+', lamp.x, lamp.y);
      context.fillStyle = '#eab0a2';
      context.globalAlpha *= .45;
      context.fillText('-', lamp.x + Math.sin(time * 1.2 + lamp.phase) * unit * .5, height * .74);
    }
  }

  function garden(time: number, opacity: number, showLandscape: boolean) {
    context.globalAlpha = opacity * .82;
    if (showLandscape) context.drawImage(meadow, Math.sin(time * .58 + .8) * unit * .9, 0);
    context.globalAlpha = opacity * .91;
    if (showLandscape) context.drawImage(treeTrunks, 0, 0);
    if (showLandscape) context.drawImage(upperBranches, Math.sin(time * .56) * unit * .6, Math.sin(time * .43) * unit * .69);
  }

  function driftingCharacters(age: number, opacity: number, warmth: number) {
    const unit = Math.max(7, Math.min(11, width / 90));
    const color = `rgb(${Math.round(211 + 41 * warmth)} ${Math.round(237 - 8 * warmth)} ${Math.round(255 - 48 * warmth)})`;
    for (const mote of motes) {
      const glint = .5 + .5 * Math.sin(age * (.85 + mote.depth) + mote.phase);
      const travel = (mote.y + age * (mote.heart ? .012 : .018 + .051 * mote.depth)) % 1;
      const y = height * (.025 + travel * .87);
      const x = width * (.035 + mote.x * .93) + Math.sin(age * .62 + mote.phase) * unit * (1 + 1.8 * mote.depth);
      const headroom = Math.min(1, travel * 10, (1 - travel) * 12);
      const aroundSubject = Math.min(1, .16 + Math.hypot((x / width - .5) * 2.45, (y / height - .47) * 1.8));
      context.font = `600 ${Math.round(unit * (.65 + .55 * mote.depth))}px monospace`;
      context.fillStyle = mote.heart ? '#f77b96' : color;
      context.globalAlpha = opacity * headroom * aroundSubject * (.26 + mote.depth * .48) * (.50 + .50 * glint);
      const shape = mote.heart ? 4 : mote.depth > .78 && glint > .76 ? 3 : mote.depth > .55 ? 2 : mote.depth > .28 ? 1 : 0;
      context.fillText(driftMarks[shape], x, y);
    }
  }

  return { resize, water, garden, driftingCharacters };
}
