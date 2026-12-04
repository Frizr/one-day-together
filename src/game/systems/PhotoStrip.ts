const WIDTH = 320;
const HEIGHT = 202;
const ink = '#665575';

const playerHair = 'M26 101Q14 87 17 62Q17 32 36 20Q55 6 78 16Q102 20 109 44Q118 78 105 108L89 103Q83 112 76 107L41 109Z';
const partnerHair = 'M23 68Q13 50 27 31Q40 13 60 16L82 11 79 18Q103 21 109 42L119 46 109 51Q111 62 101 73L92 65 36 66 30 77Z';
const playerFringe = 'M21 63Q22 32 42 24Q61 13 79 24Q98 29 104 55L94 50Q86 46 80 38Q74 57 53 62L57 52Q44 67 32 70L34 61Q28 70 25 77Z';
const partnerFringe = 'M24 64Q16 51 32 33Q45 18 66 21L88 16 85 24Q100 28 103 44L111 48 102 51Q93 49 86 40Q77 53 61 55L64 47Q48 59 34 58L29 68Z';

function surface(width: number, height: number) {
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  return { image, ctx: image.getContext('2d')! };
}

function shape(ctx: CanvasRenderingContext2D, data: string, fill?: string, outline = ink, weight = 2) {
  const path = new Path2D(data);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = weight;
    ctx.stroke(path);
  }
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paper(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function spark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  shape(ctx, 'M0 -1Q.2 -.2 1 0Q.2 .2 0 1Q-.2 .2 -1 0Q-.2 -.2 0 -1Z', color, '');
  ctx.restore();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  shape(ctx, 'M0 8C-3 5-12 0-8-5Q-4-10 0-4Q5-10 8-5C12 0 3 5 0 8Z', color, '#a17c9a', 1);
  ctx.restore();
}

function paintPerson(ctx: CanvasRenderingContext2D, x: number, y: number, player: boolean, pose: number, accessory: PhotoStyle['player']) {
  const hair = player ? '#674463' : '#50435c';
  const skin = player ? '#f8d8b9' : '#e9ba96';
  const blush = player ? '#eea1ad' : '#d9929c';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((player ? [-.06, -.02, .09] : [.04, -.06, -.11])[pose]);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  shape(ctx, player ? playerHair : partnerHair, hair);
  shape(ctx, 'M15 184Q19 151 28 127Q35 116 53 110L77 110Q94 113 104 124Q115 146 118 184Z',
    player ? '#bd769d' : '#79aa9c');
  shape(ctx, 'M48 108L49 99H79L79 109Q69 128 63 126Q53 123 48 108Z', skin);
  shape(ctx, player ? 'M42 113L61 135 54 144 35 118M83 113L65 135 72 144 92 119' : 'M41 116L54 139 65 126 77 140 90 116',
    player ? '#e1a4b7' : '#b9d2bc', ink, 1.5);
  shape(ctx, player ? 'M64 136L63 178M25 154L34 158M88 155L98 151' : 'M65 127L66 176M30 151L41 155M87 155L100 149',
    undefined, player ? '#8d547e' : '#527f7c', 1.5);
  if (player) {
    oval(ctx, 67, 151, 2, 2, '#ffe0bd');
    oval(ctx, 67, 164, 2, 2, '#ffe0bd');
  } else shape(ctx, 'M83 147L96 146 95 156Q90 161 83 156Z', '#a4c3ae', '#527f7c', 1.2);
  oval(ctx, 29, 79, 8, 10, skin);
  oval(ctx, 99, 79, 8, 10, skin);
  shape(ctx, player ? 'M32 49Q42 30 65 33Q95 33 98 58L97 83Q93 106 68 114Q44 112 34 93Q31 84 32 67Z'
    : 'M32 49Q45 33 66 34Q98 36 99 63L96 89Q90 111 68 112Q44 109 34 94Q28 78 32 49Z', skin);
  shape(ctx, 'M34 81Q38 102 65 109Q83 110 96 91Q92 107 69 112Q43 110 35 94Z', player ? '#e9ad9b' : '#dba286', '');
  shape(ctx, player ? playerFringe : partnerFringe, hair);
  shape(ctx, player ? 'M27 51Q42 27 67 24M38 43Q50 31 65 30M83 31Q94 36 99 45'
    : 'M28 46Q40 33 59 29M69 27Q85 26 96 38', undefined, player ? '#aa7292' : '#8d778f', 3);
  if (player) {
    shape(ctx, 'M35 52L45 43 48 47 38 56Z', '#ffd789', '#84627f', 1);
    oval(ctx, 35, 91, 3, 3, '#f5cb8b');
  }
  for (const eye of player ? [47, 81] : [46, 83]) {
    if (pose === 1 || (pose === 2 && player)) {
      shape(ctx, `M${eye - 6} 78Q${eye} 69 ${eye + 6} 78`, undefined, ink, 2.8);
    } else {
      oval(ctx, eye, 77, 6, pose === 2 ? 9 : 6.5, '#fff6e9');
      oval(ctx, eye + (player ? 1 : -1), 77, 3.8, pose === 2 ? 6 : 4.8, player ? '#a76897' : '#537c70');
      oval(ctx, eye - 1, 75, 1.4, 1.6, '#fff6e9');
      shape(ctx, `M${eye - 6} 74Q${eye} 69 ${eye + 6} 74`, undefined, ink, 1.6);
    }
    oval(ctx, eye + (eye < 60 ? -5 : 5), 88, 6, 2.7, blush);
  }
  shape(ctx, 'M63 85Q66 87 69 85', undefined, '#ae746e', 1.3);
  if (pose === 2 && !player) oval(ctx, 66, 96, 4.5, 5, '#985c77');
  else if (pose === 1) shape(ctx, 'M58 93Q66 96 74 92Q71 104 64 100Q59 98 58 93Z', '#ac607b', ink, 1.1);
  else shape(ctx, 'M60 94Q66 99 72 93', undefined, '#8d526b', 1.9);
  if (pose === 2 && player) {
    shape(ctx, 'M21 158Q27 143 38 130L43 118Q45 117 46 122L46 129 50 122Q54 122 53 127L50 138 41 146 36 162Z', skin);
    shape(ctx, 'M19 150L39 157 32 178H16Z', '#d794ad');
  }
  if (accessory === 'ears') {
    shape(ctx, 'M26 39Q18 25 23 9Q24 6 28 8L48 24M84 23L101 8Q106 6 106 12Q111 27 103 40', '#c184a5', ink, 1.8);
    shape(ctx, 'M27 28L27 14 40 26M91 25L102 14 103 29', '#efb4c7', '');
  } else if (accessory === 'glasses') {
    shape(ctx, 'M34 75Q41 62 55 72Q60 83 48 89Q36 88 34 75ZM73 73Q87 63 97 76Q95 89 83 89Q72 87 73 73ZM57 76Q65 72 73 76',
      '#fad1e344', '#8d587e', 2.6);
  } else if (accessory === 'bow') {
    shape(ctx, 'M91 35Q76 18 78 42Q85 49 92 40Q103 54 108 39Q111 29 102 31L94 35Z', '#ecaec7', '#87577f', 2);
    oval(ctx, 94, 38, 4, 4, '#f5d0d9');
  }
  ctx.restore();
}

const colors = { peach: ['#f9c6d4', '#f9e4cd'], lavender: ['#e2cbf2', '#f7d6e6'], mint: ['#c6e7db', '#f1ebcc'] };

export function renderExposure(style: PhotoStyle, frame: number) {
    const [top, bottom] = colors[style.backdrop];
    const pose = photoPoses.indexOf(style.poses[frame]);
    const { image, ctx } = surface(WIDTH, HEIGHT);
    const color = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    color.addColorStop(0, top);
    color.addColorStop(1, bottom);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.strokeStyle = '#fff8f2a0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 10; i < WIDTH; i += 22) { ctx.moveTo(i, 0); ctx.lineTo(i, HEIGHT); }
    for (let i = 12; i < HEIGHT; i += 22) { ctx.moveTo(0, i); ctx.lineTo(WIDTH, i); }
    ctx.stroke();
    oval(ctx, 161, 135, 103, 94, '#fff5eb88');
    paintPerson(ctx, 154 - pose * 4, 16 + pose * 2, false, pose, style.partner);
    paintPerson(ctx, 43 + pose * 7, 31, true, pose, style.player);
    for (const [x, y, size] of [[25, 107, 8], [37, 42, 11], [286, 59, 8], [273, 105, 5], [152, 26, 5]]) {
      spark(ctx, x, y, size, '#fffbeb');
    }
    heart(ctx, 287, 145, '#ed9fbc');
    heart(ctx, 26, 159, '#d0bcec');
    paper(ctx, 18, 10, 39, 21, 10, '#fff7ec');
    ctx.font = 'bold 11px system-ui';
    ctx.fillStyle = '#815875';
    ctx.textAlign = 'center';
    ctx.fillText(`0${frame + 1}`, 37.5, 24);
    return image;
}

export function createPhotoStrip(style: PhotoStyle) {
  const photos = style.poses.map((_, index) => renderExposure(style, index));
  const { image, ctx } = surface(356, 695);
  paper(ctx, 0, 0, image.width, image.height, 22, '#fff0df');
  paper(ctx, 12, 12, 332, 22, 11, '#eed4e1');
  ctx.font = 'bold 11px system-ui';
  ctx.fillStyle = '#815875';
  ctx.textAlign = 'center';
  ctx.fillText('C O R N E R   C A F É   •   F I L M   0 3', 178, 27);
  for (const [index, shot] of photos.entries()) {
    const y = 44 + index * 213;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(18, y, WIDTH, HEIGHT, 15);
    ctx.clip();
    ctx.drawImage(shot, 18, y);
    ctx.restore();
  }
  spark(ctx, 37, 680, 5, '#be86a6');
  spark(ctx, 319, 680, 5, '#be86a6');
  ctx.font = 'bold 13px system-ui';
  ctx.fillStyle = '#815875';
  ctx.fillText('One Day, Together', 178, 684);
  return { previews: photos.map((shot) => shot.toDataURL('image/png')), print: image.toDataURL('image/png') };
}

export type PhotoStrip = ReturnType<typeof createPhotoStrip>;
import { photoPoses, type PhotoStyle } from '../../state/PhotoStyle';
