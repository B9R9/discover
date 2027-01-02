"""Generate Détour POI and walk narrations with Chatterbox Multilingual TTS.

Voice direction (decided by Baptiste on 2027-01-02):
- French (`fr`): Metropolitan France ONLY (ZERO Quebecois accent), alternating female and male voices.
- English (`en`) and Finnish (`fi`): native female and male voice prompts, alternating item by item.

Usage:
  python3 scripts/generate_chatterbox_audios.py --prompts-dir ./voice_prompts --city helsinki --dry-run
  python3 scripts/generate_chatterbox_audios.py --prompts-dir ./voice_prompts --city helsinki --pilot

Expected prompt WAV files inside --prompts-dir (clean 12-20 s mono 24 kHz recordings):
  fr_metro_female.wav, fr_metro_male.wav
  en_female.wav, en_male.wav
  fi_female.wav, fi_male.wav
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GUIDES = {
    "helsinki": ROOT / "app/src/features/places/guide.json",
    "paris": ROOT / "app/src/features/places/guideParis.json",
}
OUT_DIR = ROOT / "server/generated-audio"

VOICE_PROMPTS = {
    "fr": {"f": "fr_metro_female.wav", "m": "fr_metro_male.wav"},
    "en": {"f": "en_female.wav", "m": "en_male.wav"},
    "fi": {"f": "fi_female.wav", "m": "fi_male.wav"},
}

AMBIANCE_BY_KIND = {
    0: "cafe",
    1: "cafe",
    2: "hall",
    3: "sauna",
    4: "market",
    5: "park",
    6: "harbor",
    7: "street",
}


def pick_voice(index: int, explicit: str | None = None) -> str:
    if explicit in ("f", "m"):
        return explicit
    return "f" if index % 2 == 0 else "m"


def build_text(place: dict, lang: str) -> str:
    long_desc = (place.get("longDescription") or {}).get(lang) or place.get(lang) or place.get("en", "")
    parts = [place["name"], long_desc]
    history = place.get("history") or {}
    unusual = (history.get("unusual") or {}).get(lang)
    if unusual:
        parts.append(unusual)
    tip = (place.get("tips") or {}).get(lang)
    if tip:
        parts.append(tip)
    return ". ".join(p.strip().rstrip(".") for p in parts if p and p.strip()) + "."


def text_hash(text: str, lang: str, voice: str) -> str:
    return hashlib.sha256(f"{lang}:{voice}:{text}".encode("utf-8")).hexdigest()[:16]


def encode_m4a(wav_path: Path, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(wav_path),
        "-af",
        "loudnorm=I=-16:TP=-1.5:LRA=11,apad=pad_dur=0.3",
        "-ar",
        "44100",
        "-ac",
        "1",
        "-c:a",
        "aac",
        "-b:a",
        "40k",
        "-movflags",
        "+faststart",
        str(target),
    ]
    subprocess.run(cmd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--city", choices=list(GUIDES.keys()), required=True)
    parser.add_argument("--langs", nargs="+", default=["fr", "en", "fi"])
    parser.add_argument("--prompts-dir", type=Path, required=True)
    parser.add_argument("--pilot", action="store_true", help="Only render first 4 POIs (2 F / 2 M)")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    places = json.loads(GUIDES[args.city].read_text("utf-8"))
    if args.pilot:
        places = places[:4]

    manifest_path = OUT_DIR / args.city / "audio-manifest.json"
    manifest = json.loads(manifest_path.read_text("utf-8")) if manifest_path.exists() else {}

    jobs = []
    for idx, place in enumerate(places):
        voice = pick_voice(idx, place.get("voice"))
        ambient_key = AMBIANCE_BY_KIND.get(place.get("kind", 5), "street")
        for lang in args.langs:
            if lang not in VOICE_PROMPTS:
                continue
            text = build_text(place, lang)
            digest = text_hash(text, lang, voice)
            rel_file = f"{lang}/{place['id']}.m4a"
            jobs.append((place["id"], lang, voice, ambient_key, text, digest, rel_file))

    if args.dry_run:
        for pid, lang, voice, ambient, _text, digest, rel in jobs:
            print(f"[DRY-RUN] {pid:10s} lang={lang} voice={voice} ambient={ambient:7s} hash={digest} -> {rel}")
        print(f"Total jobs: {len(jobs)}")
        return

    import torch
    import torchaudio
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    device = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")
    model = ChatterboxMultilingualTTS.from_pretrained(device=device)

    for pid, lang, voice, ambient, text, digest, rel in jobs:
        key = f"{lang}:{pid}"
        target = OUT_DIR / args.city / rel
        if manifest.get(key, {}).get("hash") == digest and target.exists():
            print(f"[SKIP] {key}")
            continue
        prompt = args.prompts_dir / VOICE_PROMPTS[lang][voice]
        if not prompt.exists():
            raise FileNotFoundError(f"Missing voice prompt: {prompt} (metropolitan FR required for fr)")
        wav = model.generate(text, language_id=lang, audio_prompt_path=str(prompt), cfg_weight=0.5, exaggeration=0.45)
        tmp_wav = target.with_suffix(".tmp.wav")
        tmp_wav.parent.mkdir(parents=True, exist_ok=True)
        torchaudio.save(str(tmp_wav), wav, model.sr)
        encode_m4a(tmp_wav, target)
        tmp_wav.unlink(missing_ok=True)
        manifest[key] = {
            "id": pid,
            "lang": lang,
            "voice": voice,
            "ambientKey": ambient,
            "file": rel,
            "hash": digest,
            "bytes": target.stat().st_size,
        }
        print(f"[OK] {key} ({voice}, {ambient}) -> {target.stat().st_size} bytes")

    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", "utf-8")


if __name__ == "__main__":
    main()
