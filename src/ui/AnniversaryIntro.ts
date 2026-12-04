import { assetUrl } from '../content/content';
import type { Settings } from '../state/GameState';
import { anniversaryFilm, butterflyAt, bouquetAt, bouquetMorph, letterReveal, type FilmPointer } from './AnniversaryFilm';
import { fadeIntroMusic } from './AnniversaryMusic';
import { element } from './Overlay';
import '../styles/anniversary.css';

const filmStart = 12.2;
const length = 60;
const letterBeats = [49, 52, 55];
const artSettles = 49;
const frameDuration = 1000 / 30;
const cues = [
  ['flight', butterflyAt], ['butterfly', bouquetAt], ['bouquet', bouquetMorph.start],
  ['morph', bouquetMorph.end], ['heart', letterReveal], ['letter', Infinity],
] as const;

export function showAnniversaryIntro(
  app: HTMLElement, text: (key: string) => string, anniversary: string, settings: Settings,
  enter: (fade: Promise<void> | undefined) => Promise<void>, done: () => void,
) {
  const screen = element('section', 'anniversary-intro');
  screen.id = 'anniversary';
  screen.setAttribute('aria-label', text('intro.label'));
  screen.setAttribute('aria-keyshortcuts', 'Space');
  const canvas = element('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const track = element('audio');
  track.loop = true;
  track.preload = 'none';
  track.volume = .6;
  const letter = element('article', 'intro-letter');
  const heading = element('h1', '', text('intro.title'));
  const paragraphs = ['intro.letter1', 'intro.letter2', 'intro.letter3'].map((key) =>
    element('p', 'intro-unrevealed', text(key)));
  const date = element('p', 'intro-date', anniversary);
  date.hidden = !anniversary;
  const status = element('p', 'intro-status');
  status.setAttribute('role', 'status');
  const proceed = element('button', 'primary intro-enter intro-unrevealed', text('intro.enter'));
  letter.append(heading, ...paragraphs, date, proceed);
  screen.append(track, canvas, letter, status);

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const context = canvas.getContext('2d');
  const playMotion = !settings.reducedMotion && !preference.matches;
  const art = context ? anniversaryFilm(context, playMotion) : undefined;
  let elapsed = art && playMotion ? filmStart : length;
  if (elapsed === length) screen.dataset.still = 'true';
  let startedAt = performance.now();
  let paused = false;
  let frame = 0;
  let frameOrigin: number | undefined;
  let lastFrameIndex = -1;
  let lastPaint = -Infinity;
  let shownSecond = -1;
  let titleOpening = -1;
  const pointer: FilmPointer = { x: .5, y: .47, presence: 0 };
  const target = { ...pointer };
  const listeners = new AbortController();
  const options = { signal: listeners.signal };

  function render() {
    const cue = cues.findIndex(([, end]) => elapsed < end);
    const [phase, end] = cues[cue];
    if (phase !== screen.dataset.phase) {
      screen.dataset.phase = phase;
      status.textContent = phase === 'letter' ? '' : text(`intro.phase.${phase}`);
      letter.hidden = phase !== 'letter';
    }
    if (phase !== 'letter') {
      const start = cues[cue - 1]?.[1] ?? filmStart - 1;
      const fade = Math.max(0, Math.min(1, (elapsed - start) / .38, (end - elapsed) / .38));
      status.style.opacity = String(fade * fade * (3 - 2 * fade));
    }
    if (phase === 'letter') {
      const opening = Math.max(0, Math.min(1, (elapsed - letterReveal - .15) / 2.85));
      if (opening !== titleOpening) {
        titleOpening = opening;
        const eased = opening * opening * (3 - 2 * opening);
        heading.style.setProperty('--title-light', String(eased));
        heading.style.setProperty('--title-edge', `${116 * eased}%`);
      }
    }
    const second = Math.floor(elapsed);
    if (second === shownSecond) return;
    shownSecond = second;
    paragraphs.forEach((line, index) => line.classList.toggle('intro-unrevealed', elapsed < letterBeats[index]));
    proceed.classList.toggle('intro-unrevealed', elapsed < length);
  }

  function paint() {
    art?.draw(Math.min(elapsed, artSettles), pointer);
  }

  void art?.ready?.then(() => {
    if (!listeners.signal.aborted) paint();
  });

  function resize() {
    art?.resize(screen.clientWidth, screen.clientHeight);
    paint();
  }

  function tick(now: number) {
    frame = 0;
    frameOrigin ??= now;
    // A small allowance keeps a slightly early refresh in its intended 30 fps slot.
    const frameIndex = Math.floor((now - frameOrigin + 4) / frameDuration);
    const distance = Math.abs(pointer.x - target.x) + Math.abs(pointer.y - target.y)
      + Math.abs(pointer.presence - target.presence);
    if (frameIndex > lastFrameIndex) {
      lastFrameIndex = frameIndex;
      const blend = distance > .003 ? 1 - Math.exp(-Math.min(now - lastPaint, 40) / 175) : 1;
      lastPaint = now;
      const wasDrawing = !paused && elapsed < artSettles;
      if (!paused && elapsed < length) {
        const frameTime = frameOrigin + frameIndex * frameDuration;
        elapsed = Math.min(length, (frameTime - startedAt) / 1000);
        render();
      }
      pointer.x += (target.x - pointer.x) * blend;
      pointer.y += (target.y - pointer.y) * blend;
      pointer.presence += (target.presence - pointer.presence) * blend;
      if (wasDrawing || distance) paint();
    }
    if ((!paused && elapsed < length) || distance) requestFrame();
  }

  function requestFrame() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function cancelFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function resume() {
    startedAt = performance.now() - elapsed * 1000;
    frameOrigin = undefined;
    lastFrameIndex = -1;
    requestFrame();
  }

  function syncMusic() {
    if (settings.muted || paused || document.hidden) {
      track.pause();
      return;
    }
    if (!track.src) track.src = assetUrl('assets/audio/a-kind-of-hope.mp3');
    if (track.paused && !track.error) void track.play().catch(() => undefined);
  }
  screen.addEventListener('click', (event) => {
    if (event.target !== proceed) syncMusic();
  }, options);
  function trackPointer(event: PointerEvent) {
    if (paused || screen.dataset.still || !event.isPrimary) return;
    if (event.target === proceed) {
      clearPointer();
      return;
    }
    target.x = event.clientX / screen.clientWidth;
    target.y = event.clientY / screen.clientHeight;
    target.presence = 1;
    requestFrame();
  }

  function clearPointer() {
    target.x = .5;
    target.y = .47;
    target.presence = 0;
    requestFrame();
  }

  screen.addEventListener('pointermove', trackPointer, options);
  screen.addEventListener('pointerdown', trackPointer, options);
  screen.addEventListener('pointerleave', clearPointer, options);
  screen.addEventListener('pointercancel', clearPointer, options);
  screen.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch') clearPointer();
  }, options);

  screen.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || event.target !== screen || elapsed >= length || event.repeat) return;
    event.preventDefault();
    paused = !paused;
    status.textContent = paused ? text('intro.paused') : screen.dataset.phase === 'letter'
      ? '' : text(`intro.phase.${screen.dataset.phase}`);
    if (paused) {
      status.style.opacity = '1';
      cancelFrame();
      clearPointer();
    } else resume();
    syncMusic();
  }, options);

  proceed.addEventListener('click', async () => {
    listeners.abort();
    cancelFrame();
    screen.inert = true;
    if (!track.paused) {
      track.hidden = true;
      document.body.append(track);
    }
    const fade = fadeIntroMusic(track);
    if (fade) void fade.then(() => track.remove());
    else if (track.src) {
      track.removeAttribute('src');
      track.load();
    }
    await enter(fade);
    if (!screen.dataset.still && !preference.matches && !document.hidden) {
      screen.dataset.leaving = 'true';
      letter.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }],
        { duration: 160, easing: 'ease-in', fill: 'forwards' },
      );
      await screen.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: 160,
        duration: 380,
        easing: 'cubic-bezier(.4, 0, .2, 1)',
        fill: 'forwards',
      }).finished.catch(() => undefined);
    }
    screen.remove();
    app.inert = false;
    done();
  }, { once: true });

  preference.addEventListener('change', () => {
    if (!preference.matches) return;
    cancelFrame();
    elapsed = length;
    screen.dataset.still = 'true';
    Object.assign(pointer, { x: .5, y: .47, presence: 0 });
    Object.assign(target, pointer);
    render();
    paint();
  }, options);
  window.addEventListener('resize', resize, options);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelFrame();
      target.x = .5;
      target.y = .47;
      target.presence = 0;
    } else if (!paused && elapsed < length) resume();
    else if (pointer.presence) requestFrame();
    syncMusic();
  }, options);

  app.inert = true;
  document.body.prepend(screen);
  render();
  resize();
  if (elapsed < length && !document.hidden) resume();
  syncMusic();
  screen.tabIndex = -1;
  screen.focus({ preventScroll: true });
}
