import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';

const root = fileURLToPath(new URL('..', import.meta.url));
const { assets } = JSON.parse(readFileSync(join(root, 'src/content/assets.manifest.json'), 'utf8'));
const portraitLayout = JSON.parse(readFileSync(join(root, 'src/content/portraits.json'), 'utf8'));
const keys = new Set();
const paths = new Set();
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

for (const asset of assets) {
  const { key, runtimePath, creator, license, original, sourceUrl, sourceFile, frames } = asset;
  assert.match(key, /^[a-z0-9_-]+$/);
  assert.match(runtimePath, /^assets\/[a-z0-9_/-]+\.[a-z0-9]+$/);
  assert.ok(!keys.has(key) && !paths.has(runtimePath), `${key}: duplicate`);
  assert.ok(creator && license && !/pending|placeholder|unknown/i.test(license), `${key}: unverified`);
  assert.ok(original || sourceFile.length, `${key}: missing source`);
  if (sourceFile.length) {
    assert.equal(new URL(sourceUrl).protocol, 'https:');
    for (const source of sourceFile) {
      assert.ok(source.path);
      assert.match(source.sha256, /^[a-f0-9]{64}$/);
    }
  }
  const data = readFileSync(join(root, 'public', runtimePath));
  assert.ok(data.length > 0, `${key}: empty`);
  assert.equal(sha256(data), asset.sha256, `${key}: runtime SHA-256`);
  if (extname(runtimePath) === '.png') {
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(data.readUInt32BE(16), asset.width, `${key}: width`);
    assert.equal(data.readUInt32BE(20), asset.height, `${key}: height`);
    assert.ok(asset.width > 0 && asset.height > 0 && asset.width <= 2048 && asset.height <= 2048);
  }
  if (frames) {
    assert.equal(frames.width * frames.columns, asset.width, `${key}: frame columns`);
    assert.equal(frames.height * frames.rows.length, asset.height, `${key}: frame rows`);
    assert.deepEqual([...frames.rows].sort(), ['down', 'left', 'right', 'up']);
    assert.ok(Number.isInteger(frames.idleColumn) && frames.idleColumn >= 0 && frames.idleColumn < frames.columns);
    assert.ok(frames.walkFps >= 7 && frames.walkFps <= 9);
  }
  if (asset.portraitLayout) {
    assert.deepEqual(asset.portraitLayout, portraitLayout);
    assert.equal(asset.width, portraitLayout.width * portraitLayout.expressions.length);
    assert.equal(asset.height, portraitLayout.height * portraitLayout.speakers.length);
  }
  keys.add(key);
  paths.add(runtimePath);
}

const required = ['player', 'partner', 'world', 'airport', 'cafe', 'home', 'rooftop', 'dialogue', 'font-title', 'font-thai', 'music-intro', 'music-day', 'music-night', 'confirm'];
for (const key of required) assert.ok(keys.has(key), `Required asset missing: ${key}`);
for (const directory of ['anniversary', 'audio', 'fonts', 'portraits', 'props', 'scenery', 'sprites', 'tilesets']) {
  for (const file of readdirSync(join(root, 'public/assets', directory))) {
    if (!file.endsWith('.txt')) assert.ok(paths.has(`assets/${directory}/${file}`), `Not registered: ${directory}/${file}`);
  }
}

for (const [file, marker] of [
  ['assets/licenses/pulse-CC0.txt', 'CC0 1.0'],
  ['assets/fonts/OFL-pixelify.txt', 'SIL OPEN FONT LICENSE'],
  ['assets/fonts/OFL-noto-thai.txt', 'SIL OPEN FONT LICENSE'],
  ['assets/licenses/MUSIC-CREDITS.txt', 'MouthlessGames'],
  ['assets/licenses/MUSIC-CREDITS.txt', 'migfus20'],
  ['assets/licenses/MUSIC-CREDITS.txt', 'Scott Buckley'],
  ['assets/licenses/ANNIVERSARY-ART.txt', 'CC BY-SA 4.0'],
]) {
  assert.ok(readFileSync(join(root, 'public', file), 'utf8').includes(marker), `Notice missing: ${file}`);
}
console.log(`Verified ${keys.size} assets, SHA-256, sprite layouts and creator notices.`);
