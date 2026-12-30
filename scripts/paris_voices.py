"""Record the Paris audio stories from catalogParis.json with a synthetic voice.

Usage, from the root: python3 scripts/paris_voices.py <supertonic-3 model folder> [fr|en] [scene numbers]
Needs `pip install sherpa-onnx numpy` and ffmpeg. The model folder and its licence: docs/runbook.md.
"""

import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
import sherpa_onnx

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "app/src/features/audioWalk/catalogParis.json"
AUDIO = ROOT / "app/assets/audio"
# Voice number and speed for each language.
VOICES = {"fr": (9, 0.97), "en": (5, 0.95)}
SILENT_Z = {"chez", "assez", "nez"}


def spoken(text: str, lang: str) -> str:
    """The model pronounces the end of "entrez" or "résonnent": spell them as they sound."""
    if lang != "fr":
        return text
    text = re.sub(
        r"\b(\w+)ez\b", lambda m: m[0] if m[0].lower() in SILENT_Z else m[1] + "é", text
    )
    return text.replace("résonnent", "résonne").replace("Dodat", "Doda")


def load(folder: Path) -> sherpa_onnx.OfflineTts:
    names = ["duration_predictor.onnx", "text_encoder.onnx", "vector_estimator.onnx"]
    names += ["vocoder.onnx", "tts.json", "unicode_indexer.bin", "voice.bin"]
    model = sherpa_onnx.OfflineTtsSupertonicModelConfig(*(str(folder / n) for n in names))
    return sherpa_onnx.OfflineTts(
        sherpa_onnx.OfflineTtsConfig(
            model=sherpa_onnx.OfflineTtsModelConfig(supertonic=model, num_threads=4)
        )
    )


def record(tts: sherpa_onnx.OfflineTts, text: str, lang: str, target: Path) -> None:
    options = sherpa_onnx.GenerationConfig()
    options.sid, options.speed = VOICES[lang]
    options.num_steps = 12
    options.extra = {"lang": lang}
    sound = tts.generate(spoken(text, lang), options)
    samples = (np.clip(np.array(sound.samples), -1, 1) * 32767).astype("<i2")
    with tempfile.NamedTemporaryFile(suffix=".wav") as raw:
        with wave.open(raw.name, "wb") as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(sound.sample_rate)
            out.writeframes(samples.tobytes())
        level = "loudnorm=I=-16:TP=-1.5:LRA=11,apad=pad_dur=0.4"
        encode = ["-af", level, "-ar", "44100", "-ac", "1", "-b:a", "56k", "-map_metadata", "-1"]
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", raw.name, *encode, str(target)], check=True
        )


def main() -> None:
    tts = load(Path(sys.argv[1]))
    languages = [sys.argv[2]] if len(sys.argv) > 2 else ["fr", "en"]
    scenes = [scene for route in json.loads(CATALOG.read_text()) for scene in route["scenes"]]
    chosen = [int(n) for n in sys.argv[3:]] or range(len(scenes))
    for lang in languages:
        for i in chosen:
            record(tts, scenes[i][lang].split(" · ", 1)[1], lang, AUDIO / f"par{lang}{i}.mp3")
            print(lang, i)


if __name__ == "__main__":
    main()
