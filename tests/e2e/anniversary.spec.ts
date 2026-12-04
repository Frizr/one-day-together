import { expect, test } from '@playwright/test';
import { SAVE_KEY, SETTINGS_KEY } from '../../src/state/SaveManager';

test('all moving phases share the same 30 fps canvas cadence', async ({ page }) => {
  await page.addInitScript(() => {
    const context = CanvasRenderingContext2D.prototype;
    const clearRect = context.clearRect;
    context.clearRect = function (x, y, width, height) {
      if (this.canvas.parentElement?.id === 'anniversary') {
        this.canvas.dataset.paints = String(Number(this.canvas.dataset.paints ?? 0) + 1);
      }
      clearRect.call(this, x, y, width, height);
    };
  });
  const now = new Date('2026-12-03T12:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1_000));
  await page.goto('./');
  const intro = page.getByRole('region', { name: 'A little surprise' });
  const canvas = intro.locator('canvas');
  const paints = async () => Number(await canvas.getAttribute('data-paints'));
  let elapsed = 0;
  for (const [at, phase] of [
    [1500, 'flight'], [11000, 'butterfly'], [19000, 'bouquet'],
    [25500, 'morph'], [30300, 'heart'], [34600, 'letter'],
  ] as const) {
    await page.clock.fastForward(at - elapsed);
    await expect(intro).toHaveAttribute('data-phase', phase);
    const before = await paints();
    await page.clock.runFor(1000);
    const frames = (await paints()) - before;
    expect(frames, phase).toBeGreaterThanOrEqual(29);
    expect(frames, phase).toBeLessThanOrEqual(31);
    elapsed = at + 1000;
  }
});

test('the fullscreen ASCII film opens on the coast and fades the music into the game', async ({ page }, info) => {
  const now = new Date('2026-12-03T12:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1_000));
  await page.goto('./');
  const opening = page.getByRole('region', { name: 'A little surprise' });
  await expect(opening).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start the day' })).not.toBeVisible();
  await expect(opening).toHaveAttribute('data-phase', 'flight');
  await expect(opening).not.toContainText('anniversary.py');
  expect(await opening.locator('canvas').boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
  await expect(opening.getByRole('button')).toHaveCount(0);
  await expect(opening.getByRole('progressbar')).toHaveCount(0);
  await expect(opening.getByRole('link')).toHaveCount(0);
  await expect(opening).not.toContainText(/00:\d\d|Scott Buckley|Mute music/i);
  await page.keyboard.press('Space');
  await expect(opening.getByRole('status')).toContainText('Playback paused');
  await page.clock.fastForward(15_000);
  await expect(opening).toHaveAttribute('data-phase', 'flight');

  await page.keyboard.press('Space');
  await page.mouse.click(75, 75);
  await page.mouse.move(-10, -10);
  await page.clock.fastForward(1800);
  const canvas = opening.locator('canvas');
  const frame = () => canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  const { width, height } = page.viewportSize()!;
  const coastBefore = await frame();
  await page.clock.runFor(2500);
  expect(await frame()).not.toBe(coastBefore);
  await expect(opening).toHaveAttribute('data-phase', 'flight');
  await page.screenshot({ path: info.outputPath('02-flight.png') });
  await page.clock.fastForward(7000);
  await expect(opening).toHaveAttribute('data-phase', 'butterfly');
  const formingButterfly = await frame();
  await page.clock.runFor(2500);
  expect((await frame()) !== formingButterfly, 'the butterfly opens its wings before the bouquet').toBe(true);
  await page.screenshot({ path: info.outputPath('03a-butterfly.png') });
  await page.clock.fastForward(3030);
  const visibleBouquet = await canvas.evaluate((source: HTMLCanvasElement) => {
    const { width, height } = source;
    const pixels = source.getContext('2d')!.getImageData(
      Math.floor(width * .27), Math.floor(height * .09), Math.floor(width * .46), Math.floor(height * .7),
    ).data;
    let warmPixels = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] > pixels[i + 2] * 1.25 && pixels[i] * pixels[i + 3] > 255 * 100) warmPixels++;
    }
    return warmPixels;
  });
  expect(visibleBouquet, 'the incoming bouquet is already visible as the butterfly leaves').toBeGreaterThan(100);
  await page.clock.fastForward(3470);
  await expect(opening).toHaveAttribute('data-phase', 'bouquet');
  const brightBackground = () => canvas.evaluate((source: HTMLCanvasElement) => {
    const pixels = source.getContext('2d')!.getImageData(0, 0, Math.floor(source.width * .20), Math.floor(source.height * .84)).data;
    const bright = [];
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] * Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 255 * 115) bright.push(i);
    }
    return bright;
  });
  const frontOfBouquet = await frame();
  const driftingBefore = await brightBackground();
  expect(driftingBefore.length).toBeGreaterThan(4);
  await page.clock.fastForward(1400);
  expect(await frame()).not.toBe(frontOfBouquet);
  expect(await brightBackground()).not.toEqual(driftingBefore);
  await page.screenshot({ path: info.outputPath('03-bouquet.png') });
  await page.clock.fastForward(4100);
  await expect(opening).toHaveAttribute('data-phase', 'morph');
  await page.screenshot({ path: info.outputPath('04-bouquet-to-heart.png') });
  await page.clock.fastForward(4500);
  await expect(opening).toHaveAttribute('data-phase', 'heart');
  await page.screenshot({ path: info.outputPath('05-text-heart.png') });
  const heartFrame = () => canvas.evaluate((source: HTMLCanvasElement) => {
    const crop = document.createElement('canvas');
    crop.width = Math.floor(source.width * .4);
    crop.height = Math.floor(source.height * .5);
    crop.getContext('2d')!.drawImage(
      source, Math.floor(source.width * .3), Math.floor(source.height * .25),
      crop.width, crop.height, 0, 0, crop.width, crop.height,
    );
    return crop.toDataURL();
  });
  const heartBefore = await heartFrame();
  await page.clock.runFor(800);
  expect(await heartFrame(), 'the visible heart moves after the morph completes').not.toBe(heartBefore);
  await page.keyboard.press('Space');
  const pausedHeart = await heartFrame();
  await page.clock.runFor(400);
  expect(await heartFrame(), 'pausing holds the heart in its current pose').toBe(pausedHeart);
  await page.keyboard.press('Space');
  await page.clock.fastForward(3050);
  const heading = opening.getByRole('heading', { name: 'Happy first anniversary' });
  await expect(heading).toBeVisible();
  await expect.poll(async () => Number(await heading.evaluate(node => getComputedStyle(node).opacity))).toBeLessThan(0.8);
  await page.clock.fastForward(1300);
  const midTitle = Number(await heading.evaluate(node => getComputedStyle(node).opacity));
  expect(midTitle).toBeGreaterThan(0.25);
  expect(midTitle).toBeLessThan(0.99);
  await page.screenshot({ path: info.outputPath('05b-title-reveal.png') });
  await expect(opening.getByText('One day, this won’t be a game.')).not.toBeVisible();
  await expect(opening.getByRole('button', { name: 'Surprise!' })).toHaveCount(0);
  await page.clock.fastForward(14_000);
  await expect(opening.getByText('One day, this won’t be a game.')).toBeVisible();
  const idle = await frame();
  await page.mouse.move(width * .63, height * .43);
  await page.clock.runFor(400);
  expect((await frame()) !== idle, 'nearby cursor lights the artwork').toBe(true);
  await page.mouse.move(2, height - 2);
  await page.clock.runFor(1500);
  expect((await frame()) === idle, 'the highlight fades when the cursor moves away').toBe(true);
  await page.mouse.move(width * .63, height * .43);
  await page.clock.runFor(400);
  expect((await frame()) !== idle, 'nearby cursor lights the artwork again').toBe(true);
  await page.mouse.move(-10, -10);
  await page.clock.runFor(1500);
  expect((await frame()) === idle, 'the highlight fades when the cursor leaves the viewport').toBe(true);
  await page.clock.resume();
  await expect(opening.locator('audio')).toHaveJSProperty('paused', false);
  await expect(opening.getByRole('button')).toHaveCount(1);
  await expect(heading).toHaveCSS('opacity', '1');
  await expect(opening.getByRole('button', { name: 'Surprise!' })).toHaveCSS('opacity', '1');
  await page.screenshot({ path: info.outputPath('06-anniversary-letter.png') });
  const introTrack = await opening.locator('audio').elementHandle();
  await introTrack!.evaluate((track) => {
    const proceed = document.querySelector('.intro-enter')!;
    proceed.addEventListener('click', () => {
      const start = performance.now();
      const observer = new MutationObserver(() => {
        if (track.hasAttribute('src')) return;
        track.dataset.fadeTime = String(performance.now() - start);
        observer.disconnect();
      });
      observer.observe(track, { attributes: true, attributeFilter: ['src'] });
    }, { capture: true, once: true });
  });
  const gameMusic = page.waitForResponse((response) => response.url().endsWith('/audio/together.mp3') && response.ok());
  await opening.getByRole('button', { name: 'Surprise!' }).click();
  await expect(page.locator('#anniversary')).toHaveAttribute('data-leaving', 'true');
  await expect(opening).toHaveCount(0);
  await gameMusic;
  expect(await introTrack!.evaluate((track) => (track as HTMLAudioElement).paused)).toBe(true);
  await expect.poll(() => introTrack!.evaluate(track => Number(track.dataset.fadeTime))).toBeGreaterThan(700);
  await expect(page.getByRole('heading', { name: 'No More Distance' })).toBeVisible();
  await expect(page.locator('#screen')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Interact' })).toBeEnabled();
});

test('touch opens the full static greeting with reduced motion', async ({ baseURL, browser }, info) => {
  const mobile = await browser.newContext({
    baseURL, viewport: { width: 360, height: 800 },
    hasTouch: true, isMobile: true, reducedMotion: 'reduce',
  });
  try {
    const phone = await mobile.newPage();
    await phone.goto('./');
    const opening = phone.getByRole('region', { name: 'A little surprise' });
    await expect(opening.getByText('One day, this won’t be a game.')).toBeVisible();
    await expect(opening.getByRole('button', { name: 'Pause' })).toHaveCount(0);
    const canvas = opening.locator('canvas');
    const staticFrame = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
    await phone.touchscreen.tap(220, 300);
    expect(await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())).toBe(staticFrame);
    await phone.screenshot({ path: info.outputPath('mobile-letter.png') });
    await phone.setViewportSize({ width: 800, height: 360 });
    await expect(opening.getByRole('button', { name: 'Surprise!' })).toBeInViewport();
    await opening.getByRole('button', { name: 'Surprise!' }).tap();
    await expect(phone.locator('.intro-splash')).toHaveCount(0);
    await expect(phone.getByRole('heading', { name: 'No More Distance' })).toBeVisible();
  } finally {
    await mobile.close();
  }
});

test('Surprise asks before replacing a café save and starts at the airport on confirmation', async ({ page, context }) => {
  await page.addInitScript(({ save, settings }) => {
    const preferences = { locale: 'th', muted: true, reducedMotion: true };
    localStorage.setItem(settings, JSON.stringify(preferences));
    localStorage.setItem(save, JSON.stringify({
      version: 1, chapter: 'cafe', flags: { reunion: true }, choices: {}, settings: preferences,
    }));
  }, { save: SAVE_KEY, settings: SETTINGS_KEY });
  await page.goto('./');
  const greeting = page.getByRole('heading', { name: 'สุขสันต์วันครบรอบ 1 ปี' });
  await expect(greeting).toBeVisible();
  await expect(page.getByRole('button', { name: 'เล่นต่อ' })).toHaveCount(0);
  await page.getByRole('button', { name: 'เซอร์ไพรส์!' }).click();
  const restart = page.getByRole('dialog', { name: 'เริ่มใหม่' });
  await expect(restart).toBeVisible();
  await restart.getByRole('button', { name: 'ยกเลิก' }).click();
  await page.getByRole('button', { name: 'เล่นต่อ' }).click();
  await expect(page.getByRole('heading', { name: 'เดตเล็ก ๆ ของเรา' })).toBeVisible();
  await page.reload();
  await expect(greeting).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'เล่นต่อ' })).toBeVisible();
  const fresh = await context.newPage();
  await fresh.goto('./');
  await expect(fresh.getByRole('heading', { name: 'สุขสันต์วันครบรอบ 1 ปี' })).toBeVisible();
  await fresh.close();
  await page.getByRole('button', { name: 'ดูบทนำวันครบรอบ' }).click();
  await expect(greeting).toBeVisible();
  await page.getByRole('button', { name: 'เซอร์ไพรส์!' }).click();
  await restart.getByRole('button', { name: 'เริ่มใหม่' }).click();
  await expect(page.getByRole('heading', { name: 'ไม่ต้องห่างกันแล้ว' })).toBeVisible();
  const checkpoint = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(checkpoint).toMatchObject({ chapter: 'airport', flags: {}, choices: {} });
  expect(checkpoint.flags).not.toHaveProperty('reunion');
});
