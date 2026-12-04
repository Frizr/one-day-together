"""Encode the licensed tracks and render the original cues."""
import math
import random
import struct
import subprocess
import wave
import sys
from pathlib import Path

RATE = 22050
OUT = Path("public/assets/audio")
STAGING = Path(".asset-staging")


def note(samples, midi, start, duration, volume):
    frequency = 440 * 2 ** ((midi - 69) / 12)
    at = round(start * RATE)
    length = min(round(duration * RATE), len(samples) - at)
    for index in range(length):
        progress = index / RATE
        angle = math.tau * frequency * progress
        envelope = min(1, progress / .012, (length - index) / (.19 * RATE)) * math.exp(-2.3 * progress)
        value = math.sin(angle) + .24 * math.sin(angle * 2.002) + .09 * math.sin(angle * 3.003)
        samples[at + index] += volume * envelope * value


def render(name, samples):
    source = STAGING / f"{name}.wav"
    with wave.open(str(source), 'wb') as file:
        file.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        file.writeframes(b''.join(struct.pack('<h', round(max(-1, min(1, sample)) * 32767)) for sample in samples))
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(source),
        "-c:a", "libmp3lame", "-b:a", "64k", str(OUT / f"{name}.mp3"),
    ], check=True)


OUT.mkdir(parents=True, exist_ok=True)
STAGING.mkdir(exist_ok=True)
def encode_track(source, output, title, artist, outro, length=None):
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(STAGING / source), "-map_metadata", "-1",
        "-af", f"{f'atrim=duration={length},' if length else ''}loudnorm=I=-22:LRA=9:TP=-3,afade=t=in:st=0:d=0.35,afade=t=out:st={outro}:d=1.35",
        "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "96k",
        "-metadata", f"title={title}", "-metadata", f"artist={artist}", str(OUT / output),
    ], check=True)


if '--shutter-only' not in sys.argv:
    encode_track("AKindOfHope.mp3", "a-kind-of-hope.mp3", "A Kind Of Hope", "Scott Buckley", 93, 95)
    if '--intro-only' in sys.argv:
        sys.exit(0)
    encode_track("A-Warm-Fireplace.ogg", "together.mp3", "A Warm Fireplace", "MouthlessGames", 79)
    encode_track("where_i_belong_2.mp3", "where-i-belong.mp3", "Where I Belong", "migfus20", 43)

if '--shutter-only' not in sys.argv:
    chime = [0.] * round(RATE * .35)
    note(chime, 76, 0, .3, .35)
    note(chime, 81, .075, .27, .24)
    render("confirm", chime)

click = [0.] * round(RATE * .13)
rng = random.Random(42)
for start, rate, volume in [(0.0, 110, .5), (.052, 150, .27)]:
    start_sample = round(start * RATE)
    for index in range(start_sample, len(click)):
        elapsed = (index - start_sample) / RATE
        attack = min(elapsed / .002, 1)
        click[index] += (rng.uniform(-1, 1) * .62 + math.sin(2 * math.pi * 620 * elapsed) * .38) * attack * math.exp(-elapsed * rate) * volume
render("shutter", click)
