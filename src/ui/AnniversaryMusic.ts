const fadeDuration = 850;

export function fadeIntroMusic(track: HTMLAudioElement): Promise<void> | undefined {
  if (track.paused) return;
  const started = performance.now();
  const volume = track.volume;
  let context: AudioContext | undefined;
  let usingGain = false;
  let finished = false;

  // Safari can ignore HTMLMediaElement.volume; route through a gain when available.
  try {
    context = new AudioContext();
    const audioContext = context;
    void audioContext.resume().then(() => {
      if (finished) return;
      const gain = audioContext.createGain();
      const start = audioContext.currentTime;
      const remaining = Math.max(.01, (fadeDuration - (performance.now() - started)) / 1000);
      gain.gain.setValueAtTime(track.volume / volume, start);
      gain.gain.linearRampToValueAtTime(0, start + remaining);
      gain.connect(audioContext.destination);
      audioContext.createMediaElementSource(track).connect(gain);
      usingGain = true;
    }).catch(() => undefined);
  } catch { /* Use the media element volume if Web Audio is unavailable. */ }

  return new Promise((resolve) => {
    const interval = window.setInterval(() => {
      if (!usingGain) track.volume = volume * Math.max(0, 1 - (performance.now() - started) / fadeDuration);
    }, 30);
    window.setTimeout(() => {
      finished = true;
      clearInterval(interval);
      track.pause();
      track.removeAttribute('src');
      track.load();
      if (context) void context.close().catch(() => undefined);
      resolve();
    }, fadeDuration);
  });
}
