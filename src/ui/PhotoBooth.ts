import { createPhotoStrip, renderExposure, type PhotoStrip } from '../game/systems/PhotoStrip';
import { photoAccessories, photoBackdrops, photoPoses, type PhotoStyle } from '../state/PhotoStyle';
import { element, type Overlay } from './Overlay';

export function showPhotoPrint(overlay: Overlay, strip: PhotoStrip, fresh = false, retake?: () => void) {
  const picture = element('img');
  picture.alt = overlay.t('photo.alt');
  picture.src = strip.print;
  const frame = element('figure', fresh ? 'keepsake keepsake-fresh' : 'keepsake');
  const print = element('div', 'keepsake-paper');
  print.append(picture);
  frame.append(print, element('figcaption', '', overlay.t('photo.caption')));
  const actions = overlay.choices([
    { text: overlay.t('finish'), select: () => overlay.closeDialog() },
    ...(retake ? [{ text: overlay.t('photo.retake'), select: retake }] : []),
  ]);
  const save = element('a', 'keepsake-save', overlay.t('photo.save'));
  save.href = strip.print;
  save.download = 'one-day-together-photo-strip.png';
  actions.firstElementChild!.after(save);
  const content = element('div', 'booth-print');
  content.append(frame, actions);
  overlay.modal(overlay.t('photo.title'), [content], true);
}

export function openPhotoBooth(
  overlay: Overlay, initial: PhotoStyle, reducedMotion: boolean, shutter: () => void,
  complete: (style: PhotoStyle, strip: PhotoStrip) => void,
) {
  const style: PhotoStyle = { ...initial, poses: [...initial.poses] };
  let strip: PhotoStrip;
  const viewfinder = element('div', 'booth-viewfinder');
  const picture = element('img');
  picture.src = renderExposure(style, 0).toDataURL('image/png');
  picture.alt = '';
  const countdown = element('span', 'booth-countdown');
  countdown.setAttribute('aria-hidden', 'true');
  const reticle = element('div', 'booth-reticle');
  reticle.setAttribute('aria-hidden', 'true');
  viewfinder.append(picture, reticle, countdown);

  const status = element('p', 'booth-status', overlay.t('photo.prompt'));
  status.setAttribute('role', 'status');
  const remaining = element('div', 'booth-roll');
  remaining.setAttribute('aria-hidden', 'true');
  const frames = style.poses.map(() => element('span'));
  remaining.append(...frames);
  const footer = element('div', 'booth-footer');
  footer.append(status, remaining);
  const aperture = element('div', 'booth-aperture');
  const label = element('div', 'booth-label', overlay.t('photo.film'));
  aperture.append(label, viewfinder, footer);
  const controls = element('fieldset', 'booth-controls');
  controls.append(element('legend', '', overlay.t('photo.style')));
  function addOption<T extends string>(label: string, values: readonly T[], value: T, prefix: string, select: (next: T) => number) {
    const field = element('label', '', label);
    const input = element('select');
    for (const id of values) {
      const option = element('option', '', overlay.t(`${prefix}.${id}`));
      option.value = id;
      input.append(option);
    }
    input.value = value;
    input.addEventListener('change', () => {
      const frame = select(input.value as T);
      picture.src = renderExposure(style, frame).toDataURL('image/png');
      status.textContent = overlay.t('photo.preview').replace('{count}', String(frame + 1));
    });
    field.append(input);
    controls.append(field);
  }
  style.poses.forEach((pose, index) => addOption(overlay.t('photo.pose').replace('{count}', String(index + 1)),
    photoPoses, pose, 'photo.pose', (value) => { style.poses[index] = value; return index; }));
  addOption(overlay.t('photo.playerAccessory'), photoAccessories, style.player, 'photo.accessory',
    (value) => { style.player = value; return 0; });
  addOption(overlay.t('photo.partnerAccessory'), photoAccessories, style.partner, 'photo.accessory',
    (value) => { style.partner = value; return 0; });
  addOption(overlay.t('photo.backdrop'), photoBackdrops, style.backdrop, 'photo.backdrop',
    (value) => { style.backdrop = value; return 0; });

  const actions = overlay.choices([
    { text: overlay.t('photo.take'), select: start },
    { text: overlay.t('cancel'), select: () => overlay.closeDialog() },
  ]);
  const take = actions.querySelector('button')!;
  const booth = element('div', 'booth-layout');
  booth.append(aperture, controls);
  overlay.modal(overlay.t('photo.booth'), [booth, actions], true);

  function start() {
    if (take.disabled) return;
    take.disabled = true;
    controls.disabled = true;
    strip = createPhotoStrip(style);
    picture.src = strip.previews[0];
    if (reducedMotion) {
      shutter();
      complete(style, strip);
      return;
    }
    actions.querySelectorAll('button')[1]?.focus({ preventScroll: true });
    count(3);
  }

  function later(action: () => void, delay: number) {
    window.setTimeout(() => {
      if (overlay.dialog.open && viewfinder.isConnected) action();
    }, delay);
  }

  function count(value: number) {
    countdown.textContent = String(value);
    status.textContent = overlay.t('photo.countdown').replace('{count}', String(value));
    later(() => value === 1 ? expose(0) : count(value - 1), 440);
  }

  function expose(index: number) {
    countdown.textContent = '';
    picture.src = strip.previews[index];
    frames[index].classList.add('exposed');
    status.textContent = overlay.t('photo.exposure').replace('{count}', String(index + 1));
    const flash = element('span', 'booth-exposure');
    flash.setAttribute('aria-hidden', 'true');
    flash.addEventListener('animationend', () => flash.remove(), { once: true });
    viewfinder.append(flash);
    shutter();
    later(() => index + 1 === frames.length ? complete(style, strip) : expose(index + 1), 420);
  }
}
