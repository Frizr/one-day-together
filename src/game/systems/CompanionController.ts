import { directionTo, pose, walkTo, type FrameLayout, type Walker } from '../entities/Walker';
import type { Direction } from '../InputController';
import type { Point, WalkGrid } from '../world/MapValidator';

const dist = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

export class CompanionController {
  private trail: Point[] = [];
  private recovery: Point[] = [];
  private sample?: Point;
  private stuck = 0;
  private last: Point;
  facing: Direction = 'down';

  constructor(readonly sprite: Walker, private readonly grid: WalkGrid, private readonly frames: FrameLayout) {
    this.last = { x: sprite.x, y: sprite.y };
  }

  reset() {
    this.trail = [];
    this.recovery = [];
    this.sample = undefined;
    this.stuck = 0;
  }

  face(player: Point) {
    this.facing = directionTo(player.x - this.sprite.x, player.y - this.sprite.y);
    this.stop();
  }

  stop() {
    this.sprite.setVelocity(0, 0);
    pose(this.sprite, this.frames, this.facing);
  }

  update(player: Point, delta: number) {
    const sprite = this.sprite;
    if (!this.sample || dist(this.sample, player) >= 5) {
      this.sample = { x: player.x, y: player.y };
      if (this.grid.contains(this.sample)) this.trail.push(this.sample);
      if (this.trail.length > 96) this.trail.shift();
    }
    if (this.recovery.length) {
      if (this.advanceTo(this.recovery[0])) this.recovery.shift();
      return;
    }
    while (this.trail.length > 1 && dist(this.trail[0], sprite) < 5) this.trail.shift();
    const next = this.trail[0];
    if (!next || (this.trail.length < 5 && dist(sprite, player) < 20)) {
      this.stop();
      this.stuck = 0;
      return;
    }
    this.stuck = dist(this.last, sprite) < .2 ? this.stuck + delta : 0;
    this.last = { x: sprite.x, y: sprite.y };
    if (this.stuck > 650) {
      this.recovery = this.grid.route(sprite, next);
      this.stuck = 0;
      if (!this.recovery.length) this.trail.shift();
    }
    this.advanceTo(next);
  }

  private advanceTo(point: Point) {
    const sprite = this.sprite;
    const arrived = walkTo(sprite, point, 93);
    if (!arrived) this.facing = directionTo(point.x - sprite.x, point.y - sprite.y);
    pose(sprite, this.frames, this.facing, !arrived);
    return arrived;
  }
}
