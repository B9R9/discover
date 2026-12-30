"""Makes the 16 ambience tracks of the Paris audio walks (app/assets/audio/par0..15.mp3).

Everything is synthesised here: no recording, no licence to track. Needs numpy and ffmpeg.
Run from the repository root: python3 scripts/paris_ambiences.py
Tracks loop under the story, so every sound wraps around the end of the file.
"""

import subprocess
from pathlib import Path

import numpy as np

RATE = 32000
SECONDS = 22
SIZE = RATE * SECONDS
OUT = Path("app/assets/audio")
rng = np.random.default_rng(75)


def clock(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def place(track, sound, at, gain=1.0):
    np.add.at(track, (int(at * RATE) + np.arange(len(sound))) % SIZE, sound * gain)


def noise(low, high, seconds=SECONDS):
    """Band of noise, shaped in frequency, so it is periodic and loops without a click."""
    size = int(seconds * RATE)
    spectrum = np.fft.rfft(rng.standard_normal(size))
    freq = np.fft.rfftfreq(size, 1 / RATE)
    spectrum *= np.exp(-((np.log(np.maximum(freq, 1) / np.sqrt(low * high)) / np.log(high / low)) ** 2) * 4)
    sound = np.fft.irfft(spectrum, size)
    return sound / np.std(sound) * 0.2


def swell(cycles, depth, phase=0.0):
    return 1 - depth / 2 + depth / 2 * np.sin(2 * np.pi * cycles * np.arange(SIZE) / SIZE + phase)


def tone(freq, seconds, partials, decay, attack=0.005):
    t = clock(seconds)
    sound = sum(g * np.sin(2 * np.pi * freq * m * t) * np.exp(-t * decay * m**0.6) for m, g in partials)
    return sound * np.minimum(1, t / attack) * np.minimum(1, (seconds - t) / 0.02)


BELL = [(0.5, 0.5), (1, 1), (1.19, 0.6), (1.5, 0.35), (2, 0.5), (2.74, 0.25), (3.76, 0.12)]
GLASS = [(1, 1), (2.76, 0.3), (5.4, 0.1)]
BOX = [(1, 1), (3, 0.25), (6.2, 0.08)]


def burst(low, high, seconds, decay):
    return noise(low, high, max(seconds, 0.05)) * np.exp(-clock(max(seconds, 0.05)) * decay)


def steps(track, start, count, gap, low, high, gain, echo=0.0):
    for i in range(count):
        at = start + i * gap + rng.uniform(-0.03, 0.03)
        hit = burst(low, high, 0.18, 32)
        for k in range(4 if echo else 1):
            place(track, hit, at + k * 0.11, gain * echo**k if k else gain)


def birds(track, times, gain):
    for at in times:
        base = rng.uniform(2700, 3900)
        for k in range(rng.integers(2, 5)):
            t = clock(0.09)
            chirp = np.sin(2 * np.pi * (base * t + 5000 * t**2)) * np.sin(np.pi * t / 0.09) ** 2
            place(track, chirp, at + k * 0.14, gain)


def accordion(freq, seconds):
    t = clock(seconds)
    sound = sum(np.sin(2 * np.pi * freq * d * m * t) / m for d in (0.997, 1.004) for m in (1, 2, 3, 4, 5))
    return sound * np.minimum(1, t / 0.05) * np.minimum(1, (seconds - t) / 0.08) * 0.2


def note(semitones):  # from A4
    return 440 * 2 ** (semitones / 12)


def waltz(track, gain, bars):
    """Bass on one, chord on two and three, in A minor. The bars fill the loop exactly."""
    beat = SECONDS / (bars * 3)
    chords = [(-24, (-12, -9, -5)), (-24, (-12, -9, -5)), (-19, (-12, -7, -4)), (-24, (-12, -9, -5)),
              (-17, (-13, -10, -5)), (-17, (-13, -10, -5)), (-24, (-12, -9, -5)), (-24, (-12, -9, -5))]
    tune = [(0, 3), (3, 7), (8, 5), (7, 3), (2, -1), (5, 2), (3, 0), (0, None)]
    for bar in range(bars):
        at = bar * 3 * beat
        bass, chord = chords[bar % 8]
        place(track, accordion(note(bass), beat * 0.8), at, gain)
        for k in (1, 2):
            for n in chord:
                place(track, accordion(note(n), beat * 0.45), at + k * beat, gain * 0.35)
        first, second = tune[bar % 8]
        place(track, accordion(note(first), beat * (1.9 if second is not None else 2.6)), at, gain * 0.9)
        if second is not None:
            place(track, accordion(note(second), beat * 0.9), at + 2 * beat, gain * 0.8)


def crowd(gain):
    voices = sum(noise(f, f * 1.5) * swell(int(c), 0.9, p)
                 for f, c, p in zip((220, 380, 620, 900), (31, 43, 57, 71), (0, 1, 2, 3)))
    return voices * gain


def water(gain, low=300, high=1600):
    return noise(low, high) * swell(5, 0.7) * swell(9, 0.4, 1) * gain


def drops(track, times, gain):
    for at in times:
        t = clock(0.16)
        f = rng.uniform(700, 1300)
        place(track, np.sin(2 * np.pi * (f * t + 2200 * t**2)) * np.exp(-t * 28), at, gain)


def notre_dame(x):
    x += crowd(0.35)
    for at in (0.5, 6, 11.5, 17):
        place(x, tone(185, 6, BELL, 0.55), at, 0.5)
        place(x, tone(247, 4, BELL, 0.8), at + 2.7, 0.18)


def pont_des_arts(x):
    x += water(0.8)
    steps(x, 1, 34, 0.6, 140, 420, 2.0)


def louvre(x):
    x += noise(900, 5000) * swell(7, 0.3) * 0.35
    for i, n in enumerate((3, 7, 10, 15, 12, 19, 15, 10, 7, 12, 3)):
        place(x, tone(note(n), 3.5, GLASS, 1.4), i * 2, 0.35)


def orangerie(x):
    for i, chord in enumerate(((-12, -5, 2), (-14, -7, 0), (-17, -5, -2), (-12, -8, -1))):
        for n in chord:
            t = clock(8)
            pad = np.sin(2 * np.pi * note(n) * t) + 0.4 * np.sin(2 * np.pi * note(n) * 2.003 * t)
            place(x, pad * np.sin(np.pi * t / 8) ** 2, i * 5.5, 0.2)
    x += water(0.18)
    drops(x, (1.2, 4.9, 8.3, 9.1, 13.7, 16.4, 20.2), 0.35)


def abbesses(x):
    x += noise(45, 130) * swell(2, 1.0) * 1.6 + crowd(0.15)
    waltz(x, 0.28, 12)


def moulin(x):
    waltz(x, 0.42, 16)
    x += noise(150, 500) * swell(6, 0.8) * 0.3
    for i in range(8):
        place(x, burst(500, 900, 0.5, 6), i * 2.75 + 1, 0.35)


def lapin_agile(x):
    beat = SECONDS / 64
    tune = (0, 4, 7, None, 9, 7, 4, None, 2, 5, 9, None, 7, None, -5, None)
    for i in range(64):
        n = tune[i % 16]
        if n is not None:
            place(x, tone(note(n), 0.5, [(1, 1), (2, 0.5), (3, 0.2)], 9), i * beat, 0.45)
        if i % 4 == 0:
            place(x, tone(note(-24 if i % 8 else -17), 0.5, [(1, 1), (2, 0.4)], 7), i * beat, 0.5)
    x += crowd(0.35)


def sacre_coeur(x):
    x += noise(200, 900) * swell(3, 0.8) * swell(7, 0.4, 2) * 0.55
    for at in (1, 8.3, 15.6):
        place(x, tone(131, 7, BELL, 0.4), at, 0.75)


def hotel_de_ville(x):
    x += water(0.7) + crowd(0.3)
    for at in (1.5, 2.1, 2.7, 8.2, 8.8, 9.4, 15.1, 15.7, 16.3, 16.9):
        place(x, tone(620, 0.25, [(1, 1), (2.3, 0.6)], 26) + burst(400, 1500, 0.25, 30), at, 0.6)


def carnavalet(x):
    for i in range(SECONDS):
        place(x, burst(1800 if i % 2 else 1300, 3600, 0.08, 70), i, 1.6)
    for start in (0.4, 5.6, 10.9, 16.2):
        at = start
        while at < start + 3.8:
            length = rng.uniform(0.07, 0.2)
            stroke = noise(2500, 7000, length)
            place(x, stroke * np.sin(np.pi * clock(length)[: len(stroke)] / length), at, 0.8)
            at += length + rng.uniform(0.03, 0.12)
    x += noise(100, 300) * 0.12


def vosges(x):
    x += noise(700, 4200) * swell(11, 0.25) * 0.45
    birds(x, (1, 3.2, 5.1, 8.4, 10.2, 12.9, 15.5, 17.1, 20), 0.4)


def hotel_de_sens(x):
    x += noise(400, 1800) * swell(4, 0.8) * 0.2
    birds(x, (0.6, 4.8, 6.3, 9.7, 13.6, 14.8, 20.4), 0.35)
    for at in (2.5, 11.2, 17.5):
        place(x, burst(35, 110, 3, 1.8), at, 3.0)


def vero_dodat(x):
    x += noise(120, 500) * 0.2
    steps(x, 0.5, 30, 0.72, 700, 2200, 1.4, echo=0.55)


def vivienne(x):
    x += noise(150, 600) * 0.12
    beat = SECONDS / 48
    tune = (12, 16, 19, 24, 19, 16, 14, 17, 21, 26, 21, 17, 11, 14, 19, 23, 19, 14, 12, 16, 19, 16, 12, 7)
    for i in range(48):
        place(x, tone(note(tune[i % 24]), 1.4, BOX, 3.2), i * beat, 0.35)


def panoramas(x):
    x += crowd(0.7) + noise(4000, 9000) * 0.12
    for at in (1.1, 1.3, 4.8, 7.6, 7.9, 11.4, 14.2, 14.35, 18.7, 20.6):
        place(x, tone(rng.uniform(2100, 3300), 0.7, GLASS, 7), at, 0.35)


def verdeau(x):
    for at in rng.uniform(0, SECONDS, 420):
        place(x, burst(2000, 6500, 0.05, 110), at, rng.uniform(0.15, 0.6))
    for at in (2, 6.4, 10.9, 15.2, 19.6):
        t = clock(0.7)
        place(x, noise(1200, 5500, 0.7) * np.sin(np.pi * t / 0.7) ** 2, at, 1.1)
    for at in (4.2, 4.45, 13.1, 13.35):
        place(x, tone(2093, 1.8, GLASS, 3), at, 0.4)


TRACKS = (
    notre_dame, pont_des_arts, louvre, orangerie,
    abbesses, moulin, lapin_agile, sacre_coeur,
    hotel_de_ville, carnavalet, vosges, hotel_de_sens,
    vero_dodat, vivienne, panoramas, verdeau,
)  # fmt: skip


def save(index, make):
    track = np.zeros(SIZE)
    make(track)
    # Same loudness as the Helsinki tracks (about -18 dB mean, peaks under -3 dB).
    track *= 0.122 / np.sqrt(np.mean(track**2))
    track = np.tanh(track / 0.65) * 0.65
    pcm = (track * 32767).astype("<i2").tobytes()
    command = ["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
               "-b:a", "80k", str(OUT / f"par{index}.mp3")]  # fmt: skip
    subprocess.run(command, input=pcm, check=True)


for number, maker in enumerate(TRACKS):
    save(number, maker)
