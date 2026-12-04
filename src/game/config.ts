import Phaser from 'phaser';
import { WorldScene, type WorldCallbacks } from './scenes/WorldScene';

export function mountGame(callbacks: WorldCallbacks) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 480, height: 270,
    pixelArt: true, antialias: false, roundPixels: true,
    backgroundColor: '#171922',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    audio: { noAudio: true },
    fps: { target: 60 },
    banner: false,
    scene: [new WorldScene(callbacks)],
  });
}
