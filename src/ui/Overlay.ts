import { assetUrl, couple, portraitPosition, translate, type Expression, type Speaker } from '../content/content';
import { chapters, type Locale, type Settings } from '../state/GameState';
import type { Direction, InputController } from '../game/InputController';
import type { View } from '../game/scenes/WorldScene';

type ElementTag = keyof HTMLElementTagNameMap;
export function element<K extends ElementTag>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(label: string, action?: () => void, style = '') {
  const control = element('button', style, label);
  control.type = 'button';
  if (action) control.addEventListener('click', action);
  return control;
}

interface MenuActions {
  start: () => void;
  continue: () => void;
  settings: () => void;
  pause: () => void;
  menu: () => void;
  restart: () => void;
  intro: () => void;
  voice: () => void;
}

interface StoryPresentation { speaker: Speaker; expression: Expression; step: string }

export class Overlay {
  readonly app = document.querySelector<HTMLElement>('#app')!;
  readonly screen = document.querySelector<HTMLElement>('#screen')!;
  readonly dialog = document.querySelector<HTMLDialogElement>('#modal')!;
  private readonly ui = document.querySelector<HTMLElement>('#interface')!;
  private readonly status = document.querySelector<HTMLElement>('#screen-status')!;
  private cueLabel?: HTMLElement;
  private actionButton?: HTMLButtonElement;
  private objective?: HTMLElement;
  private previousFocus?: HTMLElement;

  constructor(
    private readonly input: InputController,
    private readonly language: () => Locale,
    private readonly actions: MenuActions,
  ) {
    this.screen.tabIndex = -1;
    window.addEventListener('resize', this.positionStory);
    this.dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      if (this.dialog.dataset.dismissible === 'true') this.closeDialog();
    });
  }

  t(key: string) { return translate(this.language(), key); }

  showLoading() {
    this.app.dataset.loading = 'true';
    this.status.replaceChildren(element('span', 'status-text', this.t('loading')));
    this.status.hidden = false;
    this.ui.inert = true;
  }

  showError(retry: () => void) {
    this.status.replaceChildren(element('span', 'status-text', this.t('loadError')), button(this.t('retry'), retry, 'primary'));
    this.status.querySelector('button')?.focus();
  }

  finishLoading() {
    delete this.app.dataset.loading;
    this.status.hidden = true;
    this.ui.inert = false;
  }

  render(view: View, saved: boolean, objective: string) {
    this.ui.querySelector('audio')?.pause();
    this.app.dataset.mode = view.mode;
    this.app.dataset.chapter = view.chapter;
    document.documentElement.lang = this.language();
    this.input.unbindControls();
    this.cueLabel = undefined;
    this.actionButton = undefined;
    this.objective = undefined;
    if (view.mode === 'title') this.title(saved);
    else if (view.mode === 'ending') this.ending();
    else this.gameplay(view, objective);
  }

  setCue(key?: string) {
    if (!this.cueLabel || !this.actionButton) return;
    this.cueLabel.textContent = key ? this.t(key) : '—';
    this.actionButton.classList.toggle('ready', Boolean(key));
    this.actionButton.setAttribute('aria-label', key ? `${this.t('interact')}: ${this.t(key)}` : this.t('interact'));
  }

  setObjective(key: string) {
    if (this.objective) this.objective.textContent = this.t(key);
  }

  modal(title: string, children: Node[], dismissible = false, story?: StoryPresentation) {
    const panel = element('div', 'dialog-panel');
    const heading = element('h2', 'dialog-title', title);
    heading.id = 'modal-title';
    if (story) {
      const speech = element('div', 'story-copy');
      const header = element('div', 'story-head');
      header.append(heading, element('span', 'dialog-meta', story.step));
      speech.append(header, ...children);
      panel.append(speech);
      const position = portraitPosition(story.speaker, story.expression);
      if (position) {
        const portrait = element('div', 'speaker-portrait');
        portrait.dataset.expression = story.expression;
        portrait.dataset.speaker = story.speaker;
        portrait.style.backgroundPosition = position;
        portrait.setAttribute('role', 'img');
        portrait.setAttribute('aria-label', `${title} — ${this.t(`emotion.${story.expression}`)}`);
        panel.append(portrait);
      }
      const line = panel.querySelector('p');
      if (line) {
        line.id = 'story-line';
        this.dialog.setAttribute('aria-describedby', line.id);
        for (const control of panel.querySelectorAll('button')) control.setAttribute('aria-describedby', line.id);
      }
    } else {
      this.dialog.removeAttribute('aria-describedby');
      panel.append(heading, ...children);
    }
    this.dialog.setAttribute('aria-labelledby', heading.id);
    this.dialog.dataset.dismissible = String(dismissible);
    this.dialog.dataset.story = String(Boolean(story));
    this.positionStory();
    this.dialog.replaceChildren(panel);
    this.input.clear();
    if (!this.dialog.open) {
      this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
      this.dialog.showModal();
    }
    this.dialog.querySelector<HTMLElement>('button, input, select, a')?.focus({ preventScroll: true });
  }

  closeDialog(restoreFocus = true) {
    if (!this.dialog.open) return;
    this.dialog.close();
    this.input.clear();
    if (restoreFocus) (this.previousFocus?.isConnected ? this.previousFocus : this.screen).focus({ preventScroll: true });
    this.previousFocus = undefined;
  }

  private positionStory = () => {
    if (this.dialog.dataset.story !== 'true') return;
    const { left, width, bottom, right } = this.screen.getBoundingClientRect();
    const side = window.innerWidth - right - 28;
    const dock = matchMedia('(max-height: 500px) and (min-aspect-ratio: 3/2)').matches && side >= 190;
    this.dialog.dataset.dock = String(dock);
    this.dialog.style.setProperty('--story-center', `${dock ? right + 12 + side / 2 : left + width / 2}px`);
    this.dialog.style.setProperty('--story-width', `${dock ? side : width - 14}px`);
    this.dialog.style.setProperty('--story-bottom', `${window.innerHeight - bottom + 8}px`);
  };

  choices(items: { text: string; select: () => void }[]) {
    const row = element('div', 'button-row');
    row.append(...items.map(({ text, select }, index) => button(text, select, index === 0 ? 'primary' : '')));
    return row;
  }

  settings(value: Settings, update: (settings: Partial<Settings>) => void) {
    const options = element('div', 'options');
    const language = element('label', 'option', this.t('language'));
    const select = element('select');
    for (const [id, text] of [['en', 'English'], ['th', 'ไทย']] as const) {
      const option = element('option', '', text);
      option.value = id;
      option.lang = id;
      select.append(option);
    }
    select.value = value.locale;
    select.addEventListener('change', () => {
      update({ locale: select.value as Locale });
      this.dialog.querySelector('select')?.focus();
    });
    language.append(select);
    options.append(language);
    for (const [key, label] of [['muted', 'mute'], ['reducedMotion', 'motion']] as const) {
      const row = element('label', 'option', this.t(label));
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.checked = value[key];
      checkbox.addEventListener('change', () => update({ [key]: checkbox.checked }));
      row.append(checkbox);
      options.append(row);
    }
    const credits = element('a', 'music-credits', this.t('musicCredits'));
    credits.href = assetUrl('assets/licenses/MUSIC-CREDITS.txt');
    credits.target = '_blank';
    credits.rel = 'noopener';
    options.append(credits);
    const artCredits = element('a', 'music-credits', this.t('artCredits'));
    artCredits.href = assetUrl('assets/licenses/ANNIVERSARY-ART.txt');
    artCredits.target = '_blank';
    artCredits.rel = 'noopener';
    options.append(artCredits);
    return options;
  }

  private title(saved: boolean) {
    const top = element('header', 'title-top');
    top.append(element('span', 'eyebrow', this.t('edition')), element('span', 'edition-number', '01—04'));
    const intro = element('div', 'title-content');
    const headline = element('h1', '', this.t('title'));
    const actions = element('div', 'button-row title-actions');
    if (saved) actions.append(button(this.t('continue'), this.actions.continue, 'primary'), button(this.t('restart'), this.actions.restart));
    else actions.append(button(this.t('start'), this.actions.start, 'primary'));
    const footer = element('div', 'title-footer');
    footer.append(element('span', 'visual-flourish', '✦'), button(this.t('settings'), this.actions.settings, 'quiet'),
      button(this.t('intro.replay'), this.actions.intro, 'quiet'));
    intro.append(element('span', 'title-mark', '✦ · ✦'), headline, element('p', 'tagline', this.t('subtitle')), actions, footer);
    this.ui.replaceChildren(top, intro);
  }

  private gameplay(view: View, objective: string) {
    const chapter = view.chapter;
    const meta = element('div', 'chapter-meta');
    meta.append(element('span', 'eyebrow', this.t(`${chapter}.time`)));
    const steps = element('div', 'chapter-steps');
    steps.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 4; index++) {
      const step = element('span');
      if (index <= chapters.indexOf(chapter)) step.className = 'on';
      steps.append(step);
    }
    meta.append(steps);
    const heading = element('header', 'chapter-head');
    const identity = element('div', 'chapter-identity');
    identity.append(meta, element('h1', 'chapter-title', this.t(`${chapter}.title`)));
    heading.append(identity, button(this.t('pause'), this.actions.pause, 'pause'));
    const controls = element('div', 'play-controls');
    this.objective = element('p', 'objective', this.t(objective));
    this.objective.setAttribute('role', 'status');
    const instruction = element('div', 'objective-wrap');
    instruction.append(element('span', 'objective-icon', '✦'), this.objective);
    const controlRow = element('div', 'control-row');
    const pad = element('div', 'dpad');
    const directions: [Direction, string][] = [['up', '↑'], ['left', '←'], ['down', '↓'], ['right', '→']];
    for (const [id, glyph] of directions) {
      const control = button(glyph, undefined, `move move-${id}`);
      control.setAttribute('aria-label', this.t(`control.${id}`));
      this.input.bindMove(control, id);
      pad.append(control);
    }
    const action = element('div', 'action-wrap');
    this.cueLabel = element('span', 'cue', '—');
    this.cueLabel.id = 'interaction-cue';
    this.actionButton = button(this.t('interact'), undefined, 'interact');
    this.input.bindInteract(this.actionButton);
    action.append(this.cueLabel, this.actionButton);
    controlRow.append(pad, action);
    const help = element('p', 'help');
    help.append(element('span', 'keyboard-help', this.t('moveHelp')), element('span', 'touch-help', this.t('touchHelp')));
    controls.append(instruction, controlRow, help);
    this.ui.replaceChildren(heading, controls);
  }

  private ending() {
    const top = element('header', 'title-top');
    top.append(element('span', 'eyebrow', this.t('ending.kicker')), element('span', 'edition-number', '04—04'));
    const ending = element('section', 'ending-content');
    ending.append(
      element('span', 'title-mark', '✦ · ✦'),
      element('h1', '', this.t('ending.title')),
      element('p', 'letter', couple.ending.message || this.t('ending.message')),
    );
    if (couple.anniversary) ending.append(element('p', 'anniversary', couple.anniversary));
    if (couple.ending.voiceUrl) {
      const voice = element('audio');
      voice.preload = 'none';
      const status = element('span', 'voice-status');
      status.setAttribute('role', 'status');
      voice.addEventListener('error', () => { status.textContent = this.t('ending.voiceError'); });
      const play = button(this.t('ending.voice'), () => {
        this.actions.voice();
        if (!voice.src) {
          voice.src = couple.ending.voiceUrl;
          voice.controls = true;
        }
        void voice.play().catch(() => { status.textContent = this.t('ending.voiceError'); });
      });
      ending.append(play, voice, status);
    }
    if (couple.ending.transcript) {
      const transcript = element('details');
      transcript.append(element('summary', '', this.t('ending.transcript')), element('p', 'letter', couple.ending.transcript));
      ending.append(transcript);
    }
    ending.append(this.choices([
      { text: this.t('ending.replay'), select: this.actions.restart },
      { text: this.t('menu'), select: this.actions.menu },
    ]));
    this.ui.replaceChildren(top, ending);
  }
}
