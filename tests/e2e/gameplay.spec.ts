import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';

const SAVE_KEY = 'one-day-together:save:v1';
const chapterSaved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}'), SAVE_KEY);
const title = (page: Page, text: string) => page.getByRole('heading', { name: text, level: 1 });
const stage = (page: Page) => page.locator('#game-container');

async function openTitle(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('one-day-together:anniversary-seen:v3', '1'));
  await page.goto('./');
}

async function waitForCue(page: Page, expected: string) {
  await page.waitForFunction((text) => document.getElementById('interaction-cue')?.textContent === text,
    expected, { polling: 'raf', timeout: 9000 });
}

function browserBytes(page: Page) {
  return page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
      .filter((entry): entry is PerformanceResourceTiming => entry instanceof PerformanceResourceTiming && entry.name.startsWith(location.origin));
    return {
      encodedBytes: entries.reduce((bytes, entry) => bytes + entry.encodedBodySize, 0),
      decodedBytes: entries.reduce((bytes, entry) => bytes + entry.decodedBodySize, 0),
      transferredBytes: entries.reduce((bytes, entry) => bytes + entry.transferSize, 0),
    };
  });
}

function guardRequests(page: Page) {
  const issues: string[] = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') issues.push(message.text()); });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if ((url.protocol === 'http:' || url.protocol === 'https:') &&
        !url.href.startsWith('http://127.0.0.1:4173/one-day-together/')) issues.push(`Unexpected request: ${request.url()}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) issues.push(`${response.status()}: ${response.url()}`);
  });
  return issues;
}

async function keyboardWalk(page: Page, key: string, until?: string, duration = 440) {
  await page.keyboard.down(key);
  try {
    if (until) await waitForCue(page, until);
    else await page.waitForTimeout(duration);
  } finally {
    await page.keyboard.up(key);
  }
}

async function talk(page: Page, length: number, options: { touch?: boolean; next?: string; done?: string; choice?: string } = {}) {
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  const activate = (control: Locator) => options.touch ? control.tap() : control.click();
  if (options.choice) await activate(modal.getByRole('button', { name: options.choice, exact: true }));
  for (let step = options.choice ? 1 : 0; step < length - 1; step++) {
    await activate(modal.getByRole('button', { name: options.next ?? 'Next', exact: true }));
  }
  await activate(modal.getByRole('button', { name: options.done ?? 'Done', exact: true }));
}

async function resume(page: Page, chapter: string) {
  await page.reload();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(title(page, chapter)).toBeVisible();
}

async function actorPixel(page: Page, actor: 'player' | 'partner') {
  const image = await stage(page).screenshot({ animations: 'disabled' });
  return page.evaluate(async ({ data, color }) => {
    const sprite = new Image();
    sprite.src = `data:image/png;base64,${data}`;
    await sprite.decode();
    const canvas = document.createElement('canvas');
    canvas.width = sprite.width;
    canvas.height = sprite.height;
    const canvasContext = canvas.getContext('2d')!;
    canvasContext.drawImage(sprite, 0, 0);
    const rgba = canvasContext.getImageData(0, 0, canvas.width, canvas.height).data;
    let totalX = 0;
    let totalY = 0;
    let count = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i] !== color[0] || rgba[i + 1] !== color[1] || rgba[i + 2] !== color[2]) continue;
      totalX += (i / 4) % canvas.width;
      totalY += Math.floor(i / 4 / canvas.width);
      count++;
    }
    if (!count) throw new Error('The character was missing from the rendered frame');
    return { x: totalX / count * 480 / canvas.width, y: totalY / count * 270 / canvas.height };
  }, { data: image.toString('base64'), color: actor === 'player' ? [175, 87, 116] : [99, 141, 129] });
}

async function expectSeats(page: Page, playerX: number, partnerX: number) {
  const player = await actorPixel(page, 'player');
  const partner = await actorPixel(page, 'partner');
  expect(Math.abs(player.x - playerX)).toBeLessThan(5);
  expect(Math.abs(partner.x - partnerX)).toBeLessThan(5);
  expect(Math.abs(player.y - partner.y)).toBeLessThan(4);
}

async function walkToBand(page: Page, axis: 'x' | 'y', min: number, max: number) {
  const [negative, positive] = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  for (let attempt = 0; attempt < 12; attempt++) {
    const at = (await actorPixel(page, 'player'))[axis];
    if (at >= min && at <= max) return;
    const distance = Math.abs(at - (min + max) / 2);
    await keyboardWalk(page, at < min ? positive : negative, undefined, Math.min(380, Math.max(80, distance * 12)));
  }
  throw new Error(`Player did not reach ${axis}=${min}–${max} using the keyboard`);
}

class RealTouch {
  private readonly points = new Map<number, { x: number; y: number; id: number }>();

  constructor(private readonly page: Page, private readonly session: CDPSession) {}

  async start(button: Locator, id = 1) {
    const box = await button.boundingBox();
    if (!box) throw new Error('Missing touch control');
    this.points.set(id, { x: box.x + box.width / 2, y: box.y + box.height / 2, id });
    await this.session.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [...this.points.values()],
    });
  }

  async end(cancel = false) {
    await this.session.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] });
    this.points.clear();
  }

  async walk(control: string, until?: string, duration = 440) {
    await this.start(this.page.getByRole('button', { name: control, exact: true }));
    try {
      if (until) await waitForCue(this.page, until);
      else await this.page.waitForTimeout(duration);
    } finally {
      await this.end();
    }
  }
}

test('keyboard: locked exit, all chapters, checkpoints, ending and replay', async ({ page }, info) => {
  const issues = guardRequests(page);
  await openTitle(page);
  await page.getByRole('button', { name: 'Start the day' }).waitFor();
  await page.screenshot({ path: info.outputPath('00-title.png'), animations: 'disabled' });
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some((entry) => entry.name.includes('/maps/cafe.json')))).toBe(false);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some((entry) => entry.name.includes('/audio/')))).toBe(false);
  const daytimeMusic = page.waitForResponse((response) => response.url().endsWith('/audio/together.mp3') && response.ok());
  await page.getByRole('button', { name: 'Start the day' }).click();
  await daytimeMusic;
  await expect(title(page, 'No More Distance')).toBeVisible();
  await keyboardWalk(page, 'KeyD', 'Go to the café');
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog')).toContainText("There's still a little something to do here.");
  await page.getByRole('button', { name: 'Done' }).click();
  await keyboardWalk(page, 'ArrowLeft', 'Say hello');
  await page.screenshot({ path: info.outputPath('01-airport.png'), animations: 'disabled' });
  await page.keyboard.press('KeyE');
  await expect(page.getByRole('dialog')).toContainText('There you are.');
  const smiling = page.getByRole('img', { name: 'Your partner — smiling' });
  await expect(smiling).toBeVisible();
  await expect(smiling).toHaveCSS('background-position', '25% 50%');
  await page.screenshot({ path: info.outputPath('01-portrait-smile.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('img', { name: 'You — tender' })).toHaveCSS('background-position', '75% 0%');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('img', { name: 'Your partner — shy' })).toHaveCSS('background-position', '50% 50%');
  await resume(page, 'No More Distance');
  expect((await chapterSaved(page)).flags).toEqual({});

  await keyboardWalk(page, 'ArrowRight', 'Say hello');
  await page.keyboard.press('KeyE');
  await talk(page, 5);
  await expect(page.getByRole('status')).toHaveText('Head for the café through the doors on the right.');
  await keyboardWalk(page, 'ArrowRight', 'Go to the café');
  await page.keyboard.press('Space');
  await expect(title(page, 'Our Little Date')).toBeVisible();
  await resume(page, 'Our Little Date');

  await keyboardWalk(page, 'ArrowRight', 'Order a drink');
  await page.keyboard.press('KeyE');
  const barista = page.getByRole('img', { name: 'Barista — smiling' });
  await expect(barista).toBeVisible();
  await expect(barista).toHaveCSS('background-position', '25% 100%');
  await talk(page, 3, { choice: 'Coffee' });
  expect((await chapterSaved(page)).choices.drink).toBe('coffee');
  await keyboardWalk(page, 'ArrowRight', 'Sit together');
  await page.screenshot({ path: info.outputPath('02-cafe-approach.png'), animations: 'disabled' });
  await page.keyboard.press('KeyE');
  await page.screenshot({ path: info.outputPath('02-cafe-action.png'), animations: 'disabled' });
  await expect(page.getByRole('dialog')).toContainText('two cups on one table');
  await page.screenshot({ path: info.outputPath('02-cafe.png'), animations: 'disabled' });
  await talk(page, 5);
  await expectSeats(page, 322, 286);
  await page.screenshot({ path: info.outputPath('02-cafe-seated.png'), animations: 'disabled' });
  await walkToBand(page, 'y', 164, 177);
  await walkToBand(page, 'x', 384, 401);
  await waitForCue(page, 'Use the photo booth');
  await page.keyboard.press('KeyE');
  const booth = page.getByRole('dialog', { name: 'The corner photo booth' });
  await expect(booth).toBeVisible();
  const originalPreview = await booth.locator('img').getAttribute('src');
  await booth.getByLabel('Pose 1').selectOption('silly');
  await booth.getByLabel('Your accessory').selectOption('ears');
  await booth.getByLabel('Partner’s accessory').selectOption('glasses');
  await booth.getByLabel('Backdrop').selectOption('mint');
  await expect(booth.locator('img')).not.toHaveAttribute('src', originalPreview!);
  await page.screenshot({ path: info.outputPath('02-booth-styling.png'), animations: 'disabled' });
  const captureStatus = await booth.getByRole('status').evaluateHandle((status) => {
    const messages = new Set<string>();
    const observer = new MutationObserver(() => messages.add(status.textContent ?? ''));
    observer.observe(status, { childList: true });
    return { messages, observer };
  });
  await page.getByRole('button', { name: 'Take photo' }).click();
  const print = page.getByRole('img', { name: /three-frame illustrated portrait strip/ });
  await expect(print).toHaveAttribute('src', /^data:image\/png;base64,/);
  const messages = await captureStatus.evaluate(({ messages, observer }) => {
    observer.disconnect();
    return [...messages];
  });
  await captureStatus.dispose();
  expect(messages).toEqual(['Photo in 3…', 'Photo in 2…', 'Photo in 1…', 'Frame 1 of 3', 'Frame 2 of 3', 'Frame 3 of 3']);
  const savedStrip = await print.getAttribute('src');
  expect(await print.evaluate((image: HTMLImageElement) => image.decode().then(() => [image.naturalWidth, image.naturalHeight]))).toEqual([356, 695]);
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Save PNG' }).click();
  expect((await download).suggestedFilename()).toBe('one-day-together-photo-strip.png');
  await page.screenshot({ path: info.outputPath('02-booth-print.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Retake' }).click();
  await expect(booth.getByLabel('Your accessory')).toHaveValue('ears');
  await booth.getByLabel('Your accessory').selectOption('bow');
  await booth.getByRole('button', { name: 'Take photo' }).click();
  await booth.getByRole('button', { name: 'Cancel' }).click();
  await expect(booth).not.toBeVisible();
  expect((await chapterSaved(page)).photoStyle).toEqual({ poses: ['silly', 'smile', 'silly'], player: 'ears', partner: 'glasses', backdrop: 'mint' });
  await keyboardWalk(page, 'ArrowRight', 'Go home');
  await page.keyboard.press('KeyE');
  await expect(title(page, 'Home Is You')).toBeVisible();
  await resume(page, 'Home Is You');
  await keyboardWalk(page, 'ArrowRight', 'Look at your photo');
  await page.keyboard.press('KeyE');
  await expect(print).toHaveAttribute('src', savedStrip!);
  await expect(page.getByRole('button', { name: 'Retake' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();

  await keyboardWalk(page, 'ArrowRight', 'Make dinner');
  await page.screenshot({ path: info.outputPath('03-home.png'), animations: 'disabled' });
  await page.keyboard.press('KeyE');
  await talk(page, 5);
  await expectSeats(page, 241, 208);
  await page.screenshot({ path: info.outputPath('03-home-seated.png'), animations: 'disabled' });
  await keyboardWalk(page, 'ArrowRight', 'Go up to the rooftop');
  const nighttimeMusic = page.waitForResponse((response) => response.url().endsWith('/audio/where-i-belong.mp3') && response.ok());
  await page.keyboard.press('KeyE');
  await nighttimeMusic;
  await expect(title(page, 'Someday, For Real')).toBeVisible();
  await resume(page, 'Someday, For Real');

  await keyboardWalk(page, 'ArrowRight', 'Watch the stars together');
  await page.screenshot({ path: info.outputPath('04-rooftop.png'), animations: 'disabled' });
  await page.keyboard.press('KeyE');
  await talk(page, 5);
  await expect(title(page, "One day, this won't be a game.")).toBeVisible();
  await page.screenshot({ path: info.outputPath('05-ending.png'), animations: 'disabled' });
  await resume(page, "One day, this won't be a game.");
  expect((await chapterSaved(page)).flags).toEqual({
    reunion: true, ordered: true, dateComplete: true, mealComplete: true, endingUnlocked: true, photoTaken: true,
  });
  await page.getByRole('button', { name: 'Play the day again' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(title(page, "One day, this won't be a game.")).toBeVisible();
  await page.getByRole('button', { name: 'Play the day again' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start over' }).click();
  await expect(title(page, 'No More Distance')).toBeVisible();
  expect((await chapterSaved(page)).flags).toEqual({});
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toContainText('Take a breath');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await keyboardWalk(page, 'ArrowRight', 'Say hello');
  await page.keyboard.press('KeyE');
  await expect(page.getByRole('dialog')).toContainText('There you are.');
  expect(issues).toEqual([]);
});

test.describe('360 × 800 touch-only in Thai', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 });

  test('plays all chapters, handles cancellation, rotates and keeps mute', async ({ context, page }, info) => {
    const issues = guardRequests(page);
    const touch = new RealTouch(page, await context.newCDPSession(page));
    const speak = (count: number, choice?: string) => talk(page, count, { touch: true, next: 'ถัดไป', done: 'เรียบร้อย', choice });
    const use = (name: string) => page.getByRole('button', { name: `คุย / ใช้งาน: ${name}` }).tap();
    await openTitle(page);
    await page.getByRole('button', { name: 'Start the day' }).waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const initialBytes = await browserBytes(page);
    await page.getByRole('button', { name: 'Settings' }).tap();
    await page.getByRole('combobox', { name: 'Language' }).selectOption('th');
    await page.getByRole('checkbox', { name: 'ปิดเสียง' }).tap();
    await page.getByRole('button', { name: 'เรียบร้อย' }).tap();
    await page.getByRole('button', { name: 'เริ่มวันของเรา' }).tap();
    await expect(title(page, 'ไม่ต้องห่างกันแล้ว')).toBeVisible();
    expect(await page.evaluate(async () => {
      await document.fonts.load('16px "Noto Sans Thai"', 'ทักทาย');
      return document.fonts.check('16px "Noto Sans Thai"', 'ทักทาย');
    })).toBe(true);

    const spawn = await actorPixel(page, 'player');
    const right = page.getByRole('button', { name: 'เดินขวา' });
    await touch.start(right);
    await expect.poll(async () => (await actorPixel(page, 'player')).x).toBeGreaterThan(spawn.x + 13);
    await touch.end(true);
    await expect(right).not.toHaveClass(/held/);
    const stopped = await actorPixel(page, 'player');
    await page.waitForTimeout(300);
    expect((await actorPixel(page, 'player')).x).toBeCloseTo(stopped.x, -1);
    await touch.start(right);
    await waitForCue(page, 'ทักทาย');
    await touch.start(page.getByRole('button', { name: /คุย \/ ใช้งาน: ทักทาย/ }), 2);
    await touch.end();
    await expect(page.getByRole('img', { name: 'แฟนของคุณ — ยิ้ม' })).toBeVisible();
    await page.screenshot({ path: info.outputPath('portrait-airport.png'), animations: 'disabled' });
    await speak(5);
    await touch.walk('เดินขวา', 'ไปคาเฟ่');
    await use('ไปคาเฟ่');
    await expect(title(page, 'เดตเล็ก ๆ ของเรา')).toBeVisible();

    await touch.walk('เดินขวา', 'สั่งเครื่องดื่ม');
    await use('สั่งเครื่องดื่ม');
    await speak(3, 'ชา');
    await touch.walk('เดินขวา', 'นั่งด้วยกัน');
    await use('นั่งด้วยกัน');
    await speak(5);
    await touch.walk('เดินลง', undefined, 350);
    await touch.walk('เดินขวา', 'กลับบ้าน');
    await use('กลับบ้าน');
    await expect(title(page, 'บ้านคือที่ที่มีเธอ')).toBeVisible();

    await page.setViewportSize({ width: 800, height: 360 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(360);
    await expect.poll(() => stage(page).evaluate((container) => {
      const canvas = container.querySelector('canvas')!;
      const frame = container.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      return canvas.width === 480 && canvas.height === 270 &&
        Math.abs(canvasRect.width - frame.width) < 1 && Math.abs(canvasRect.height - frame.height) < 1;
    })).toBe(true);
    for (const name of ['เดินขึ้น', 'เดินลง', 'เดินซ้าย', 'เดินขวา', 'คุย / ใช้งาน']) {
      const box = await page.getByRole('button', { name, exact: true }).boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({ path: info.outputPath('landscape-home.png'), animations: 'disabled' });
    await touch.walk('เดินขวา', 'ทำมื้อเย็น');
    await use('ทำมื้อเย็น');
    await speak(5);
    await touch.walk('เดินขวา', 'ขึ้นดาดฟ้า');
    await use('ขึ้นดาดฟ้า');
    await expect(title(page, 'สักวันหนึ่ง ในชีวิตจริง')).toBeVisible();

    await touch.walk('เดินขวา', 'ดูดาวด้วยกัน');
    await use('ดูดาวด้วยกัน');
    await speak(5);
    await expect(title(page, 'สักวันหนึ่ง เราจะได้ใช้ชีวิตแบบนี้ด้วยกันจริง ๆ')).toBeVisible();
    await page.screenshot({ path: info.outputPath('landscape-ending.png'), animations: 'disabled' });
    expect((await chapterSaved(page)).settings).toMatchObject({ locale: 'th', muted: true });
    const storyBytes = await browserBytes(page);
    expect(await page.evaluate(() => performance.getEntriesByType('resource').some((entry) => entry.name.includes('/audio/')))).toBe(false);
    expect(initialBytes.encodedBytes).toBeLessThan(3_000_000);
    expect(storyBytes.encodedBytes).toBeLessThan(10_000_000);
    await info.attach('browser-transfer.json', {
      contentType: 'application/json', body: JSON.stringify({ initialBytes, storyBytes }, null, 2),
    });
    expect(issues).toEqual([]);
  });
});

test('Arcade collision contains the player, and the partner follows around a corner', async ({ page }) => {
  test.setTimeout(110_000);
  await openTitle(page);
  await page.getByRole('button', { name: 'Start the day' }).click();
  await expect(title(page, 'No More Distance')).toBeVisible();
  await keyboardWalk(page, 'ArrowLeft', undefined, 850);
  const wall = await actorPixel(page, 'player');
  expect(wall.x).toBeGreaterThan(15);
  expect(wall.x).toBeLessThan(27);

  await keyboardWalk(page, 'ArrowRight', 'Say hello');
  await page.keyboard.press('KeyE');
  await talk(page, 5);
  await walkToBand(page, 'x', 205, 230);
  await walkToBand(page, 'y', 118, 132);
  await keyboardWalk(page, 'ArrowRight', undefined, 1200);
  const bench = await actorPixel(page, 'player');
  expect(bench.x).toBeGreaterThan(235);
  expect(bench.x).toBeLessThan(256);
  await walkToBand(page, 'y', 162, 181);
  await walkToBand(page, 'x', 301, 330);
  const pastBench = await actorPixel(page, 'player');
  expect(pastBench.x).toBeGreaterThan(270);
  await expect.poll(async () => {
    const partner = await actorPixel(page, 'partner');
    return Math.hypot(pastBench.x - partner.x, pastBench.y - partner.y);
  }).toBeLessThan(29);
});

test('retry recovers from a failed required map and starts with a corrupt save', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, '{invalid'), SAVE_KEY);
  await page.route('**/maps/airport.json', (route) => route.abort());
  await page.route('**/audio/**', (route) => route.abort());
  await openTitle(page);
  await expect(page.getByText("This place couldn't load.")).toBeVisible();
  await page.unroute('**/maps/airport.json');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: 'Continue' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('checkbox', { name: 'Reduce motion' }).check();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Start the day' }).click();
  await expect(title(page, 'No More Distance')).toBeVisible();
  expect((await chapterSaved(page)).settings.reducedMotion).toBe(true);
  await keyboardWalk(page, 'ArrowRight', 'Say hello');
  await page.keyboard.press('KeyE');
  await talk(page, 5);
  expect((await chapterSaved(page)).flags.reunion).toBe(true);
});

test('reduced motion keeps physical seating, and walking gets both characters up', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({
    version: 1, chapter: 'cafe', flags: { reunion: true, ordered: true },
    choices: { drink: 'tea' }, settings: { locale: 'en', muted: true, reducedMotion: true },
  })), SAVE_KEY);
  await openTitle(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(title(page, 'Our Little Date')).toBeVisible();
  await keyboardWalk(page, 'ArrowRight', 'Sit together');
  await page.keyboard.press('KeyE');
  await talk(page, 5);
  await expectSeats(page, 322, 286);
  await keyboardWalk(page, 'ArrowRight', 'Go home');
  await page.keyboard.press('KeyE');
  await expect(title(page, 'Home Is You')).toBeVisible();
});

test('legacy photo saves open with default styles and allow a touch retake in reduced motion', async ({ browser }, info) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  try {
    await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({
      version: 1, chapter: 'cafe', flags: { reunion: true, ordered: true, dateComplete: true, photoTaken: true },
      choices: { drink: 'tea' }, settings: { locale: 'en', muted: true, reducedMotion: false },
    })), SAVE_KEY);
    await openTitle(page);
    await page.getByRole('button', { name: 'Continue', exact: true }).tap();
    await expect(title(page, 'Our Little Date')).toBeVisible();
    const touch = new RealTouch(page, await page.context().newCDPSession(page));
    await touch.walk('Move right', 'Use the photo booth');
    await page.getByRole('button', { name: 'Interact: Use the photo booth' }).tap();
    const print = page.getByRole('img', { name: /three-frame illustrated portrait strip/ });
    await expect(print).toBeVisible();
    const defaultPrint = await print.getAttribute('src');
    await page.getByRole('button', { name: 'Retake' }).tap();
    const booth = page.getByRole('dialog', { name: 'The corner photo booth' });
    await expect(booth.getByLabel('Pose 1')).toHaveValue('soft');
    await booth.getByLabel('Backdrop').selectOption('lavender');
    await booth.getByLabel('Your accessory').selectOption('bow');
    await page.screenshot({ path: info.outputPath('booth-portrait.png'), animations: 'disabled' });
    await page.setViewportSize({ width: 800, height: 360 });
    await expect(booth.getByRole('button', { name: 'Take photo' })).toBeInViewport();
    await booth.getByRole('button', { name: 'Take photo' }).tap();
    await expect(booth).not.toBeVisible();
    await expect(print).not.toHaveAttribute('src', defaultPrint!);
    await expect(print).toHaveCSS('animation-name', 'none');
    await expect(page.getByRole('link', { name: 'Save PNG' })).toBeInViewport();
    expect((await chapterSaved(page)).photoStyle).toMatchObject({ player: 'bow', backdrop: 'lavender' });
  } finally {
    await page.close();
  }
});
