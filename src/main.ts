import { assetUrl, couple, dialogue, translate, type Speaker } from './content/content';
import { InputController } from './game/InputController';
import { mountGame } from './game/config';
import type { View, WorldScene } from './game/scenes/WorldScene';
import { AudioController } from './game/systems/AudioController';
import { createPhotoStrip } from './game/systems/PhotoStrip';
import type { MapPoint } from './game/world/MapValidator';
import { enterChapter, finishQuest, newGame, objective, type Drink, type GameState, type Settings } from './state/GameState';
import { SaveManager } from './state/SaveManager';
import { defaultPhotoStyle } from './state/PhotoStyle';
import { showAnniversaryIntro } from './ui/AnniversaryIntro';
import { element, Overlay } from './ui/Overlay';
import { openPhotoBooth, showPhotoPrint } from './ui/PhotoBooth';
import './styles/game.css';

const save = new SaveManager();
let state = save.read();
let settings: Settings = save.settings() ?? state?.settings ?? {
  locale: 'en', muted: false, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
let view: View = { mode: 'title', chapter: 'airport' };
let pending: { view: View; state?: GameState } | undefined;
let releaseIntro: (() => void) | undefined;
let cue: MapPoint | undefined;
let busy = true;
const audio = new AudioController({
  day: assetUrl('assets/audio/together.mp3'),
  night: assetUrl('assets/audio/where-i-belong.mp3'),
}, {
  confirm: assetUrl('assets/audio/confirm.mp3'),
  shutter: assetUrl('assets/audio/shutter.mp3'),
}, settings.muted);
const text = (key: string, values?: Record<string, string>) => translate(settings.locale, key, values);
const introSessionKey = 'one-day-together:anniversary-seen:v3';

const input: InputController = new InputController(
  () => view.mode === 'play' && !busy && !overlay.app.inert && !overlay.dialog.open,
  () => { if (!busy && !overlay.dialog.open) world().interact(); },
  pause,
);
const overlay: Overlay = new Overlay(input, () => settings.locale, {
  start, continue: continueGame, settings: () => showSettings(), pause, menu, restart: confirmRestart,
  intro: opening,
  voice: () => audio.quiet(),
});
overlay.showLoading();
document.documentElement.lang = settings.locale;
let seenIntro = false;
try { seenIntro = sessionStorage.getItem(introSessionKey) === '1'; } catch { /* The intro still works without storage. */ }

const game = mountGame({
  state: () => state,
  input,
  ready(next) {
    view = next;
    cue = undefined;
    if (pending?.state) {
      state = pending.state;
      save.write(state);
    }
    pending = undefined;
    busy = false;
    overlay.finishLoading();
    render();
    if (overlay.app.inert && !releaseIntro) game.pause();
    releaseIntro?.();
    releaseIntro = undefined;
    if (!overlay.app.inert) focusView();
  },
  error(next, reason) {
    console.warn('Scene could not load:', reason);
    overlay.showError(() => go(next, pending?.state));
    if (overlay.app.inert && !releaseIntro) game.pause();
    releaseIntro?.();
    releaseIntro = undefined;
  },
  cue: (point) => { cue = point; overlay.setCue(cue?.name); },
  action: interact,
});
const world = () => game.scene.getScene('world') as WorldScene;
if (!seenIntro) opening();
delete overlay.app.dataset.boot;

function opening() {
  const hasCheckpoint = Boolean(state);
  if (!busy) game.pause();
  showAnniversaryIntro(overlay.app, text, couple.anniversary, settings, (fade) => new Promise<void>((ready) => {
    game.resume();
    audio.waitForIntro(fade);
    if (hasCheckpoint && !busy) {
      ready();
      return;
    }
    releaseIntro = ready;
    if (hasCheckpoint) menu();
    else start();
  }), () => {
    try { sessionStorage.setItem(introSessionKey, '1'); } catch { /* No saved game data depends on this. */ }
    focusView();
    if (hasCheckpoint && !busy) confirmRestart();
  });
}

function focusView() {
  if (busy) {
    overlay.screen.querySelector('button')?.focus();
  } else if (view.mode === 'play') {
    overlay.screen.focus({ preventScroll: true });
  } else {
    const heading = overlay.app.querySelector('h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }
}

function render() {
  overlay.render(view, Boolean(state), state ? objective(state) : '');
  overlay.app.dataset.reducedMotion = String(settings.reducedMotion);
  overlay.setCue(cue?.name);
}

function go(next: View, checkpoint?: GameState) {
  busy = true;
  pending = { view: next, state: checkpoint };
  overlay.closeDialog(false);
  input.clear();
  overlay.showLoading();
  game.scene.stop('world');
  game.scene.start('world', next);
}

function start() {
  audio.quiet();
  audio.unlock('day');
  go({ mode: 'play', chapter: 'airport' }, newGame(settings));
}

function continueGame() {
  if (!state) return;
  audio.unlock(state.chapter === 'rooftop' || state.chapter === 'ending' ? 'night' : 'day');
  go(state.chapter === 'ending' ? { mode: 'ending', chapter: 'rooftop' } : { mode: 'play', chapter: state.chapter });
}

function menu() {
  audio.quiet();
  go({ mode: 'title', chapter: 'airport' });
}

function confirmRestart() {
  overlay.modal(text('restart'), [
    element('p', 'dialog-copy', text('confirmRestart')),
    overlay.choices([{ text: text('cancel'), select: () => overlay.closeDialog() }, { text: text('restart'), select: start }]),
  ], true);
}

function updateSettings(update: Partial<Settings>) {
  settings = { ...settings, ...update };
  audio.setMuted(settings.muted);
  save.writeSettings(settings);
  if (state) {
    state.settings = { ...settings };
    save.write(state);
  }
  document.documentElement.lang = settings.locale;
  overlay.app.dataset.reducedMotion = String(settings.reducedMotion);
  if (update.locale) render();
}

function showSettings(fromPause = false) {
  overlay.modal(text('settings'), [
    overlay.settings(settings, (update) => {
      updateSettings(update);
      if (update.locale) showSettings(fromPause);
    }),
    overlay.choices([{ text: text('finish'), select: fromPause ? pause : () => overlay.closeDialog() }]),
  ], true);
}

function pause() {
  if (busy || view.mode !== 'play') return;
  overlay.modal(text('paused'), [overlay.choices([
    { text: text('resume'), select: () => overlay.closeDialog() },
    { text: text('settings'), select: () => showSettings(true) },
    { text: text('menu'), select: menu },
  ])], true);
}

function interact(point: MapPoint) {
  if (!state || busy || overlay.dialog.open) return;
  audio.confirm();
  if (point.prerequisite && !state.flags[point.prerequisite]) {
    overlay.modal(text(point.name), [
      element('p', 'dialog-copy', text('locked')), element('p', 'dialog-copy', text(objective(state))),
      overlay.choices([{ text: text('finish'), select: () => overlay.closeDialog() }]),
    ], true);
    return;
  }
  if (point.destination) {
    const destination = point.destination;
    perform(point, () => nextChapter(destination));
    return;
  }
  if (point.action === 'photo' || point.action === 'keepsake') {
    const current = state;
    const reduced = settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shoot = () => openPhotoBooth(overlay, current.photoStyle ?? defaultPhotoStyle, reduced,
      () => audio.shutter(), (style, strip) => {
        current.flags.photoTaken = true;
        current.photoStyle = style;
        save.write(current);
        perform(point, () => showPhotoPrint(overlay, strip, true, shoot));
      });
    if (current.flags.photoTaken) {
      const strip = createPhotoStrip(current.photoStyle ?? defaultPhotoStyle);
      perform(point, () => showPhotoPrint(overlay, strip, false, point.action === 'photo' ? shoot : undefined));
    } else shoot();
    return;
  }
  if (point.action === 'memories') {
    const links = element('ul', 'memories');
    for (const { label, url } of couple.memories) {
      const item = element('li');
      const link = element('a', '', label);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(link);
      links.append(item);
    }
    perform(point, () => overlay.modal(text('memories.title'), [
      links, overlay.choices([{ text: text('finish'), select: () => overlay.closeDialog() }]),
    ], true));
    return;
  }
  if (!point.dialogue) return;
  const story = dialogue(point.dialogue);
  if (state.flags[story.flag]) return;
  let step = 0;
  let drink: Drink | undefined;
  const drinkLabel = (id: Drink) => couple.favorites[id] || text(`drink.${id}`);
  const name = (speaker: Speaker) => (speaker === 'player' || speaker === 'partner' ? couple[speaker] : '') || text(`name.${speaker}`);
  const line = () => {
    const [speaker, key, expression] = story.lines[step];
    const copy = element('p', 'dialog-copy', text(key, {
      drink: drink ? drinkLabel(drink) : '',
      meal: couple.favorites.meal || text('meal.default'),
    }));
    const last = step === story.lines.length - 1;
    const choices = point.dialogue === 'order' && step === 0
      ? (['tea', 'coffee'] as const).map((id) => ({
        text: drinkLabel(id),
        select: () => {
          if (drink) return;
          drink = id;
          for (const choice of overlay.dialog.querySelectorAll('button')) choice.disabled = true;
          audio.confirm();
          world().serveDrink(id, () => { step++; line(); });
        },
      }))
      : [{ text: text(last ? 'finish' : 'next'), select: () => {
        audio.confirm();
        if (!last) { step++; line(); return; }
        const current = state!;
        if (finishQuest(current, story.flag, drink)) {
          if (story.flag === 'endingUnlocked') {
            nextChapter('ending');
            return;
          }
          save.write(current);
        }
        overlay.closeDialog();
        overlay.setObjective(objective(current));
      } }];
    overlay.modal(name(speaker), [copy, overlay.choices(choices)], false, {
      speaker, expression, step: `${step + 1} / ${story.lines.length}`,
    });
  };
  perform(point, line);
}

function perform(point: MapPoint, next: () => void) {
  busy = true;
  world().stage(point, () => {
    busy = false;
    next();
  });
}

function nextChapter(next: GameState['chapter']) {
  if (!state) return;
  const checkpoint = structuredClone(state);
  if (!enterChapter(checkpoint, next)) return;
  if (next === 'rooftop') audio.setMood('night');
  go(next === 'ending' ? { mode: 'ending', chapter: 'rooftop' } : { mode: 'play', chapter: next }, checkpoint);
}
