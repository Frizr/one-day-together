import Phaser from 'phaser';
import { assetUrl, couple, dialogue } from '../../content/content';
import manifest from '../../content/assets.manifest.json';
import props from '../../content/props.json';
import type { Drink, GameState, WorldChapter } from '../../state/GameState';
import type { Direction, InputController } from '../InputController';
import { createWalker, directionTo, gestureTexture, pose, walkTo, type ActorGesture, type FrameLayout, type Walker } from '../entities/Walker';
import { CompanionController } from '../systems/CompanionController';
import { validateMap, type MapPoint, type Point, type PropKey, type WorldMap } from '../world/MapValidator';

const frames = Object.fromEntries(manifest.assets.filter((asset) => asset.frames)
  .map((asset) => [asset.key, asset.frames])) as Record<string, FrameLayout>;
const walkerFrames = (walker: Walker) => frames[walker.texture.key.startsWith('player') ? 'player' : 'partner'];

export interface View {
  mode: 'title' | 'play' | 'ending';
  chapter: WorldChapter;
}

export interface WorldCallbacks {
  state: () => GameState | undefined;
  input: InputController;
  ready: (view: View) => void;
  error: (view: View, reason: unknown) => void;
  cue: (point?: MapPoint) => void;
  action: (point: MapPoint) => void;
}

type Approach = { walker: Walker; path: Point[]; target: Point };
const separation = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const phoneView = matchMedia('(max-width: 560px) and (orientation: portrait)');

export class WorldScene extends Phaser.Scene {
  private view: View = { mode: 'title', chapter: 'airport' };
  private active = false;
  private failed: string[] = [];
  private player!: Walker;
  private companion!: CompanionController;
  private map!: ReturnType<typeof validateMap>;
  private pointer!: Phaser.GameObjects.Graphics;
  private cue?: MapPoint;
  private seating?: { walkers: Approach[]; done: () => void; remaining: number };
  private staging = false;
  private poses = new Map<Walker, Phaser.GameObjects.Image>();
  private chairs = new Map<string, Phaser.GameObjects.Image>();
  private seated = false;
  private exitDoor?: Phaser.GameObjects.Image;
  private flourishes!: Phaser.GameObjects.Graphics;
  private counterCup?: Phaser.GameObjects.Image;
  private tablePiece?: Phaser.GameObjects.Image;

  constructor(private readonly callbacks: WorldCallbacks) { super('world'); }

  init(view: View) {
    if (view.mode) this.view = view;
    this.active = false;
    this.failed = [];
    this.cue = undefined;
    this.seating = undefined;
    this.staging = false;
    this.seated = false;
    this.poses.clear();
    this.chairs.clear();
    this.exitDoor = undefined;
    this.counterCup = undefined;
    this.tablePiece = undefined;
  }

  preload() {
    const chapter = this.view.chapter;
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, this.loadFailed);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, this.loadFailed));
    for (const asset of manifest.assets) {
      const { key, runtimePath } = asset;
      if (this.textures.exists(key)) continue;
      if (key === 'shelf_photo' && chapter !== 'home') continue;
      if (asset.frames) this.load.spritesheet(key, assetUrl(runtimePath), {
        frameWidth: asset.frames.width, frameHeight: asset.frames.height,
      });
      else if (key === 'world' || runtimePath.includes('/props/') || key === chapter) this.load.image(key, assetUrl(runtimePath));
    }
    for (const role of ['player', 'partner'] as const) {
      const key = `${role}-custom`;
      if (couple.sprites[role] && !this.textures.exists(key)) {
        this.load.spritesheet(key, couple.sprites[role], { frameWidth: frames[role].width, frameHeight: frames[role].height });
      }
    }
    if (!this.cache.tilemap.exists(chapter)) this.load.tilemapTiledJSON(chapter, assetUrl(`assets/maps/${chapter}.json`));
  }

  create() {
    try {
      if (this.failed.length) throw new Error(`Missing files: ${this.failed.join(', ')}`);
      this.buildMap();
      this.callbacks.ready(this.view);
    } catch (reason) {
      this.callbacks.error(this.view, reason);
    }
  }

  interact() {
    if (this.active && this.cue) this.callbacks.action(this.cue);
  }

  stage(point: MapPoint, next: () => void) {
    const reduced = this.callbacks.state()?.settings.reducedMotion;
    this.staging = true;
    const done = () => { this.staging = false; next(); };
    this.callbacks.input.clear();
    this.cue = undefined;
    this.callbacks.cue();
    this.pointer.clear();
    this.stopCouple();
    if (point.dialogue === 'date' || point.dialogue === 'meal' || point.dialogue === 'stars') {
      const { grid, spawns } = this.map;
      const walkers = [
        { walker: this.player, target: spawns.seat_player },
        { walker: this.companion.sprite, target: spawns.seat_partner },
      ].map(({ walker, target }) => ({ walker, target, path: grid.route(walker, target) }));
      if (reduced) {
        for (const { walker, target, path } of walkers) {
          if (path.length) walker.body!.reset(target.x, target.y);
        }
        this.settle(walkers, done, true);
      } else this.seating = { walkers, done, remaining: 3300 };
      return;
    }
    if (point.destination) {
      this.exitDoor?.setTexture('door_open');
      this.after(reduced ? 0 : 180, done);
      return;
    }
    if (point.dialogue === 'reunion') {
      const partner = this.companion.sprite;
      const facing = directionTo(partner.x - this.player.x, partner.y - this.player.y);
      this.callbacks.input.facing = facing;
      this.stopCouple();
      if (!reduced) this.showPose(partner, this.companion.facing, 'wave');
      this.after(reduced ? 0 : 380, () => { this.releasePoses(); done(); });
      return;
    }
    if (point.dialogue === 'order') {
      this.callbacks.input.facing = 'up';
      pose(this.player, frames.player, 'up');
    }
    const prop = point.action && this.map.sceneryProps.find(({ name }) =>
      name === (point.action === 'photo' ? 'photo_booth' : point.action === 'memories' ? 'desk' : 'shelf'));
    if (!reduced && prop) {
      const color = point.action === 'photo' ? 0xf1c999 : point.action === 'memories' ? 0xc7c5b1 : 0xf4c5b0;
      const glint = this.add.rectangle(prop.x, prop.y - 20, 7, 4, color, .75).setDepth(prop.y + 1);
      this.tweens.add({ targets: glint, alpha: 0, scaleX: 1.8, duration: 180, ease: 'Sine.Out', onComplete: () => glint.destroy() });
    }
    done();
  }

  serveDrink(drink: Drink, done: () => void) {
    this.counterCup?.destroy();
    const reduced = this.callbacks.state()?.settings.reducedMotion;
    const cup = this.add.image(reduced ? 138 : 126, reduced ? 136 : 128, `cup_${drink}`).setDepth(145);
    this.counterCup = cup;
    if (reduced) { done(); return; }
    this.tweens.add({ targets: cup, x: 138, y: 136, duration: 275, ease: 'Sine.Out', onComplete: done });
  }

  private after(duration: number, done: () => void) {
    if (duration) this.time.delayedCall(duration, done);
    else done();
  }

  update(time: number, delta: number) {
    if (!this.active || this.view.mode !== 'play') return;
    this.updateCamera();
    this.animateDetails(time);
    if (this.seating) {
      this.updateSeating(delta);
      return;
    }
    if (this.staging) return;
    const state = this.callbacks.state();
    if (!state) return;
    if (document.querySelector<HTMLDialogElement>('#modal')?.open) {
      if (!this.seated) this.stopCouple();
      this.pointer.clear();
      return;
    }
    const input = this.callbacks.input;
    const { x, y } = input.vector();
    if (this.seated && !x && !y) {
      this.updateCue(state, time);
      return;
    }
    if (this.seated && (x || y)) {
      this.releasePoses();
      this.companion.reset();
      this.seated = false;
    }
    this.player.setVelocity(x * 78, y * 78);
    const facing = x && y && (input.facing === (x < 0 ? 'left' : 'right') || input.facing === (y < 0 ? 'up' : 'down'))
      ? input.facing : x || y ? directionTo(x, y) : input.facing;
    pose(this.player, frames.player, facing, Boolean(x || y));
    if (state.flags.reunion) this.companion.update(this.player, delta);
    this.updateCue(state, time);
  }

  private updateCamera() {
    const camera = this.cameras.main;
    if (phoneView.matches) {
      const zoom = 1.45;
      const halfWidth = camera.width / (2 * zoom);
      camera.setZoom(zoom).centerOn(
        Math.round(Phaser.Math.Clamp(this.player.x, halfWidth, camera.width - halfWidth)), 139,
      );
    } else if (camera.zoom !== 1) camera.setZoom(1).setScroll(0, -7);
  }

  private loadFailed = (file: Phaser.Loader.File) => {
    if (!file.key.endsWith('-custom')) this.failed.push(file.key);
  };

  private buildMap() {
    const { chapter, mode } = this.view;
    const tilemap = this.make.tilemap({ key: chapter });
    const raw = this.cache.tilemap.get(chapter).data as WorldMap;
    this.map = validateMap(raw, chapter);
    const set = tilemap.addTilesetImage('world', 'world');
    if (!set) throw new Error('Missing world tileset');
    const ground = tilemap.createLayer('Ground', set);
    tilemap.createLayer('Walls', set);
    tilemap.createLayer('Furniture', set);
    tilemap.createLayer('AbovePlayer', set)?.setDepth(1000);
    const collision = tilemap.createLayer('Collision', set);
    if (!ground || !collision) throw new Error('Missing ground or physics layer');
    collision.setCollisionByProperty({ collides: true });
    collision.setVisible(false);
    this.cameras.main.setScroll(0, -7);
    this.cameras.main.setBackgroundColor({ airport: '#41394f', cafe: '#403644', home: '#40313e', rooftop: '#222640' }[chapter]);
    this.add.image(0, 0, chapter).setOrigin(0);

    this.paintLight(chapter);
    for (const point of this.map.sceneryProps) {
      const prop = props[point.name as PropKey];
      const image = this.add.image(point.x, point.y, point.name).setOrigin(.5, 1)
        .setDepth(prop.depth < 0 ? .05 : point.slot?.startsWith('seat_') ? point.y - 7 : point.y);
      if (point.slot === 'exit') this.exitDoor = image;
      if (point.slot?.startsWith('seat_')) this.chairs.set(point.slot, image);
      if (chapter === 'home' && point.name === 'shelf' && this.callbacks.state()?.flags.photoTaken) {
        this.add.image(point.x + 9, point.y - 15, 'shelf_photo').setDepth(point.y + 1);
      }
    }
    if (chapter === 'cafe') this.add.image(136, 124, 'barista').setOrigin(.5, 1).setDepth(114);
    const { spawns } = this.map;
    const playerAt = mode === 'title' ? { x: 213, y: 165 } : mode === 'ending' ? spawns.seat_player : spawns.entry;
    const partnerAt = mode === 'title' ? { x: 251, y: 165 } : mode === 'ending' ? spawns.seat_partner : spawns.companion;
    const texture = (role: 'player' | 'partner') => this.textures.exists(`${role}-custom`) ? `${role}-custom` : role;
    this.player = createWalker(this, texture('player'), playerAt, frames.player);
    const partner = createWalker(this, texture('partner'), partnerAt, frames.partner);
    this.companion = new CompanionController(partner, this.map.grid, frames.partner);
    this.callbacks.input.facing = 'right';
    pose(this.player, frames.player, mode === 'ending' ? 'up' : 'right');
    pose(partner, frames.partner, mode === 'ending' ? 'up' : 'left');
    this.physics.add.collider(this.player, collision);
    this.physics.add.collider(partner, collision);
    this.pointer = this.add.graphics().setDepth(1001);
    this.flourishes = this.add.graphics().setDepth(950);
    if (mode === 'ending') {
      this.showPose(this.player, 'up', 'sit');
      this.showPose(partner, 'up', 'sit');
    }
    if (mode === 'play' && (chapter === 'cafe' ? this.callbacks.state()?.flags.dateComplete : chapter === 'home' && this.callbacks.state()?.flags.mealComplete)) {
      this.setTable(true);
    }
    if (mode === 'play') this.updateCamera();
    this.active = true;
  }

  private paintLight(chapter: WorldChapter) {
    const light = this.add.graphics().setDepth(.01);
    if (chapter === 'rooftop') {
      light.fillStyle(0xe6a988, .12);
      for (const { name, x, y } of this.map.sceneryProps) {
        if (name === 'lantern') light.fillEllipse(x, y - 3, 37, 24);
      }
      return;
    }
    light.fillStyle(0xffd4a0, chapter === 'airport' ? .24 : .14);
    for (const x of chapter === 'airport' ? [28, 108, 185, 265, 344, 416] : chapter === 'cafe' ? [53, 254, 338] : [45, 210]) {
      light.fillPoints([
        new Phaser.Geom.Point(x, 95), new Phaser.Geom.Point(x + 47, 95),
        new Phaser.Geom.Point(x + 74, 158), new Phaser.Geom.Point(x + 30, 158),
      ], true);
    }
  }

  private updateCue(state: GameState, time: number) {
    const targets = this.map.interactions.filter((point) => {
      if (point.action) return (point.action !== 'memories' || couple.memories.length > 0) &&
        (!point.prerequisite || state.flags[point.prerequisite]);
      if (point.dialogue) {
        if (state.flags[dialogue(point.dialogue).flag]) return false;
        return !point.prerequisite || state.flags[point.prerequisite];
      }
      return true;
    });
    const nearby = targets
      .filter((point) => separation(this.player, point) <= (point === this.cue ? 36 : 28))
      .sort((first, second) => separation(this.player, first) - separation(this.player, second))[0];
    if (nearby !== this.cue) {
      this.cue = nearby;
      this.callbacks.cue(nearby);
    }
    const objective = nearby ?? targets.find((point) => !point.action && (!point.prerequisite || state.flags[point.prerequisite]));
    this.pointer.clear();
    if (!objective) return;
    const offset = state.settings.reducedMotion ? 0 : Math.round(Math.sin(time / 280) * 2);
    const x = objective.x;
    const y = objective.y - (objective.dialogue === 'reunion' ? 25 : objective.destination ? 16 : 14) + offset;
    const locked = objective.prerequisite && !state.flags[objective.prerequisite];
    this.pointer.fillStyle(0x443445, 1).fillRect(x - 5, y - 3, 11, 7).fillRect(x - 3, y - 5, 7, 11);
    this.pointer.fillStyle(locked ? 0xb8a4ac : 0xf5d093, 1)
      .fillRect(x - 3, y - 2, 7, 5).fillRect(x - 1, y - 4, 3, 9);
    if (nearby) this.pointer.fillStyle(0x8d6172, 1).fillRect(x - 1, y - 1, 3, 3);
  }

  private updateSeating(delta: number) {
    const seating = this.seating!;
    seating.remaining -= delta;
    for (const { walker, path } of seating.walkers) {
      const point = path[0];
      const frame = walkerFrames(walker);
      if (point && seating.remaining > 0) {
        const facing = directionTo(point.x - walker.x, point.y - walker.y);
        if (walkTo(walker, point, 105)) {
          path.shift();
          if (!path.length) walker.setVelocity(0, 0);
        }
        pose(walker, frame, path.length ? facing : 'up', path.length > 0);
      } else walker.setVelocity(0, 0);
    }
    if (seating.remaining <= 0 || seating.walkers.every(({ path }) => path.length === 0)) {
      this.seating = undefined;
      this.settle(seating.walkers, seating.done, false);
    }
  }

  private settle(walkers: Approach[], done: () => void, reduced: boolean) {
    this.stopCouple();
    let seatedCount = 0;
    for (const [index, { walker, target }] of walkers.entries()) {
      if (separation(walker, target) > 5) continue;
      walker.body!.reset(target.x, target.y);
      seatedCount++;
      this.after(reduced ? 0 : 65 + index * 75, () => {
        this.showPose(walker, 'up', 'sit');
        const chair = this.chairs.get(walker === this.player ? 'seat_player' : 'seat_partner');
        if (!reduced && chair) {
          this.tweens.add({ targets: chair, y: chair.y + 2, duration: 50, yoyo: true, ease: 'Sine.InOut' });
        }
      });
    }
    this.seated = seatedCount > 0;
    this.setTable(reduced);
    this.after(reduced ? 0 : 215, done);
  }

  private setTable(reduced: boolean) {
    const chapter = this.view.chapter;
    if (chapter !== 'home' && chapter !== 'cafe') return;
    const table = this.map.sceneryProps.find(({ name }) => name === (chapter === 'home' ? 'dinner_table' : 'cafe_table'));
    if (!table || this.tablePiece) return;
    this.counterCup?.destroy();
    this.counterCup = undefined;
    const drink = this.callbacks.state()?.choices.drink ?? 'tea';
    for (const [index, side] of [-1, 1].entries()) {
      const x = table.x + side * (chapter === 'home' ? 17 : 13);
      const y = table.y - 18;
      const piece = this.add.image(x, reduced ? y : y + 9, chapter === 'home' ? 'served_plate' : `cup_${drink}`)
        .setDepth(table.y + 1).setAlpha(reduced ? 1 : 0);
      this.tablePiece ??= piece;
      if (!reduced) this.tweens.add({ targets: piece, y, alpha: 1, delay: index * 70, duration: 140, ease: 'Sine.Out' });
    }
  }

  private stopCouple() {
    this.player.setVelocity(0, 0);
    pose(this.player, frames.player, this.callbacks.input.facing);
    this.companion.face(this.player);
  }

  private showPose(walker: Walker, facing: Direction, gesture: ActorGesture) {
    pose(walker, walkerFrames(walker), facing);
    walker.setVisible(false);
    this.poses.get(walker)?.destroy();
    const visual = this.add.image(walker.x, walker.y, gestureTexture(this, walker, walkerFrames(walker), facing, gesture))
      .setDepth(walker.y).setOrigin(.5, 1);
    this.poses.set(walker, visual);
  }

  private releasePoses() {
    for (const [walker, visual] of this.poses) {
      visual.destroy();
      walker.setVisible(true);
    }
    this.poses.clear();
  }

  private animateDetails(time: number) {
    const detail = this.flourishes;
    detail.clear();
    if (this.callbacks.state()?.settings.reducedMotion || this.view.chapter === 'airport') return;
    const item = this.counterCup ?? this.tablePiece;
    if (item?.alpha === 1 && (this.view.chapter === 'cafe' || this.view.chapter === 'home')) {
      for (let i = 0; i < 2; i++) {
        const rise = (time / 620 + i / 2) % 1;
        detail.fillStyle(0xffe6c8, (1 - rise) * .44)
          .fillRect(Math.round(item.x + Math.sin(rise * Math.PI) * 2 - i * 2), Math.round(item.y - 5 - rise * 9), 2, 1);
      }
    } else if (this.view.chapter === 'rooftop') {
      const glow = (1 + Math.sin(time / 610)) / 2;
      detail.fillStyle(0xffd6ab, glow * .33).fillRect(280, 14, 1, 1).fillRect(177, 28, 1, 1);
    }
  }
}
