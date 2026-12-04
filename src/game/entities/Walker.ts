import Phaser from 'phaser';
import type { Direction } from '../InputController';
import type { Point } from '../world/MapValidator';

export type Walker = Phaser.Physics.Arcade.Sprite;
export type ActorGesture = 'sit' | 'wave';

export interface FrameLayout {
  width: number;
  height: number;
  rows: Direction[];
  columns: number;
  idleColumn: number;
  walkFps: number;
}

export function createWalker(scene: Phaser.Scene, key: string, position: Point, frames: FrameLayout) {
  const walker = scene.physics.add.sprite(position.x, position.y, key)
    .setOrigin(.5, 1)
    .setDepth(position.y);
  walker.body!.setSize(9, 7, false).setOffset(3.5, 8);
  for (const [row, direction] of frames.rows.entries()) {
    const start = row * frames.columns;
    const animation = `${key}:${direction}`;
    if (!scene.anims.exists(animation)) {
      scene.anims.create({
        key: animation, frames: scene.anims.generateFrameNumbers(key, { start, end: start + frames.columns - 1 }),
        frameRate: frames.walkFps, repeat: -1,
      });
    }
  }
  return walker;
}

export function directionTo(x: number, y: number): Direction {
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
}

export function pose(walker: Walker, frames: FrameLayout, facing: Direction, walking = false) {
  walker.setDepth(walker.y);
  if (walking) walker.anims.play(`${walker.texture.key}:${facing}`, true);
  else {
    walker.anims.stop();
    walker.setFrame(frames.rows.indexOf(facing) * frames.columns + frames.idleColumn);
  }
}

// Keep the body and walking sheet intact. Compose the action pose from that
// actor's own pixels so a private sprite still wears its own hair and clothes.
export function gestureTexture(scene: Phaser.Scene, walker: Walker, frames: FrameLayout, facing: Direction, gesture: ActorGesture) {
  const key = `${walker.texture.key}-${gesture}-${facing}`;
  if (scene.textures.exists(key)) return key;
  const tile = walker.texture.get(frames.rows.indexOf(facing) * frames.columns + frames.idleColumn);
  const texture = scene.textures.createCanvas(key, frames.width, frames.height);
  const source = tile.source.image;
  if (!texture) return walker.texture.key;
  const ctx = texture.context;
  const copy = (sx: number, sy: number, width: number, height: number, x: number, y: number) => {
    ctx.drawImage(source as CanvasImageSource, tile.cutX + sx, tile.cutY + sy, width, height, x, y, width, height);
  };
  ctx.imageSmoothingEnabled = false;
  if (gesture === 'sit') {
    copy(0, 0, 16, 9, 0, 3);
    copy(1, 9, 14, 3, 1, 12);
    copy(5, 14, 6, 2, 5, 14);
    copy(4, 13, 2, 2, 3, 14);
    copy(10, 13, 2, 2, 11, 14);
  } else {
    copy(0, 0, 16, 16, 0, 0);
    const sleeve = facing === 'left' ? 4 : 9;
    const arm = facing === 'left' ? 3 : 12;
    ctx.fillStyle = '#292332';
    ctx.fillRect(arm, 5, 3, 6);
    copy(sleeve, 9, 2, 2, arm, 8);
    copy(facing === 'left' ? 7 : 8, 6, 2, 2, arm, 5);
  }
  texture.refresh();
  return key;
}

export function walkTo(walker: Walker, target: Point, speed: number) {
  const x = target.x - walker.x;
  const y = target.y - walker.y;
  const distance = Math.hypot(x, y);
  const rate = Math.min(speed, distance * 35);
  walker.setVelocity(distance > 1 ? x * rate / distance : 0, distance > 1 ? y * rate / distance : 0);
  return distance <= 1.8;
}
