export type MusicMood = 'day' | 'night';
type Sound = 'confirm' | 'shutter';

export class AudioController {
  private enabled = false;
  private mood: MusicMood = 'day';
  private music?: HTMLAudioElement;
  private waitingForIntro = false;
  private sounds: Partial<Record<Sound, HTMLAudioElement>> = {};

  constructor(private readonly musicPaths: Record<MusicMood, string>, private readonly soundPaths: Record<Sound, string>, private muted: boolean) {
    document.addEventListener('visibilitychange', () => this.sync());
  }

  unlock(mood: MusicMood) {
    this.enabled = true;
    this.setMood(mood);
  }

  setMood(mood: MusicMood) {
    if (mood !== this.mood) {
      this.music?.pause();
      this.music = undefined;
      this.mood = mood;
    }
    this.sync();
  }

  quiet() {
    this.enabled = false;
    this.music?.pause();
    this.music = undefined;
  }

  waitForIntro(fade: Promise<void> | undefined) {
    if (!fade) return;
    this.waitingForIntro = true;
    void fade.then(() => {
      this.waitingForIntro = false;
      this.sync();
    });
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) for (const sound of Object.values(this.sounds)) sound.pause();
    this.sync();
  }

  confirm() {
    if (this.music?.paused) this.sync();
    this.playSound('confirm', .24);
  }

  shutter() {
    this.playSound('shutter', .37);
  }

  private playSound(name: Sound, volume: number) {
    if (!this.enabled || this.muted || document.hidden) return;
    const sound = this.sounds[name] ??= new Audio(this.soundPaths[name]);
    sound.volume = volume;
    if (sound.readyState) sound.currentTime = 0;
    void sound.play().catch(() => undefined);
  }

  private sync() {
    if (!this.enabled || this.waitingForIntro || this.muted || document.hidden) {
      this.music?.pause();
      return;
    }
    if (!this.music) {
      this.music = new Audio(this.musicPaths[this.mood]);
      this.music.loop = this.mood === 'day';
      this.music.volume = .34;
    }
    if (!this.music.ended) void this.music.play().catch(() => undefined);
  }
}
