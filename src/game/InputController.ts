const movement = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
} as const;

export type Direction = typeof movement[keyof typeof movement];

export class InputController {
  private keys = new Set<string>();
  private pointers = new Map<number, Direction>();
  private actionHeld = new Set<number>();
  private moveButtons = new Map<Direction, HTMLButtonElement>();
  private actionButton?: HTMLButtonElement;
  facing: Direction = 'down';

  constructor(
    private readonly active: () => boolean,
    private readonly interact: () => void,
    private readonly pause: () => void,
  ) {
    window.addEventListener('keydown', this.keydown);
    window.addEventListener('keyup', this.keyup);
    window.addEventListener('blur', this.clear);
    document.addEventListener('visibilitychange', this.clear);
    window.addEventListener('pointerup', this.release);
    window.addEventListener('pointercancel', this.release);
  }

  bindMove(button: HTMLButtonElement, direction: Direction) {
    this.moveButtons.set(direction, button);
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !this.active()) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      this.pointers.set(event.pointerId, direction);
      this.facing = direction;
      this.pressed();
    });
    button.addEventListener('lostpointercapture', this.release);
  }

  unbindControls() {
    this.moveButtons.clear();
    this.actionButton = undefined;
  }

  bindInteract(button: HTMLButtonElement) {
    this.actionButton = button;
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !this.active() || this.actionHeld.has(event.pointerId)) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      this.actionHeld.add(event.pointerId);
      this.pressed();
      this.interact();
    });
    button.addEventListener('lostpointercapture', this.release);
    button.addEventListener('click', (event) => {
      if (event.detail === 0 && this.active()) this.interact();
    });
  }

  vector() {
    if (!this.active()) return { x: 0, y: 0 };
    const active = this.directions();
    const x = Number(active.has('right')) - Number(active.has('left'));
    const y = Number(active.has('down')) - Number(active.has('up'));
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }

  clear = () => {
    this.keys.clear();
    this.pointers.clear();
    this.actionHeld.clear();
    this.pressed();
  };

  private directions() {
    const result = new Set(this.pointers.values());
    for (const key of this.keys) {
      const direction = movement[key as keyof typeof movement];
      if (direction) result.add(direction);
    }
    return result;
  }

  private pressed() {
    const active = this.directions();
    for (const [direction, button] of this.moveButtons) button.classList.toggle('held', active.has(direction));
    this.actionButton?.classList.toggle('held', this.actionHeld.size > 0);
  }

  private release = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
    this.actionHeld.delete(event.pointerId);
    this.pressed();
  };

  private keyup = (event: KeyboardEvent) => {
    this.keys.delete(event.code);
    this.pressed();
  };

  private keydown = (event: KeyboardEvent) => {
    if (!this.active() || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Escape' && !event.repeat) {
      event.preventDefault();
      this.pause();
      return;
    }
    const direction = movement[event.code as keyof typeof movement];
    if (direction) {
      event.preventDefault();
      this.keys.add(event.code);
      if (!event.repeat) this.facing = direction;
      this.pressed();
    }
    if (event.code === 'KeyE' || (event.code === 'Space' && !(event.target instanceof HTMLButtonElement))) {
      event.preventDefault();
      if (!event.repeat) this.interact();
    }
  };
}
