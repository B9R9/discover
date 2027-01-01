"""Pose une ambiance réelle de Paris sous les récits français (runbook 10 sexies).

Usage : python3 scripts/paris_ambiances.py <dossier des voix seules> [numéros d'étape]
Les enregistrements viennent de la collection radio aporee d'archive.org.
"""

import json
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "app/assets/audio"
CACHE = Path(tempfile.gettempdir()) / "paris-ambiances"

# étape: (identifiant archive.org, début de l'extrait en secondes)
SCENES = {
    0: ("aporee_44694_50797", 200),  # square du Vert-Galant, île de la Cité
    1: ("aporee_52829_60350", 30),  # la Seine, quai Voltaire
    2: ("aporee_44694_50797", 20),  # square du Vert-Galant
    3: ("aporee_70874_82634", 8),  # entrée des Tuileries, place de la Concorde
    4: ("aporee_24490_28423", 237),  # place des Abbesses, cloches après la voix
    5: ("aporee_64288_74175", 100),  # square d'Anvers, au pied de la butte
    6: ("aporee_44371_50460", 98),  # terrasse de café, rue de La Jonquière
    7: ("aporee_74139_86743", 125),  # Montmartre
    8: ("aporee_52829_60350", 170),  # la Seine, quai Voltaire
    9: ("aporee_55704_63669", 48),  # rue Roger-Verlomme, près de Carnavalet
    10: ("aporee_55708_63673", 45),  # arcades de la place des Vosges
    11: ("aporee_51997_59371", 60),  # merle dans une cour, rue Sedaine
    12: ("aporee_32628_37507", 98),  # passage Choiseul
    13: ("aporee_63981_73775", 130),  # coupole de la Bourse de Commerce
    14: ("aporee_62693_72129", 60),  # restaurant, place de la Nation
    15: ("aporee_32628_37507", 215),  # passage Choiseul
}

VOICE_AT = 4.5
TAIL = 5.0
BELLS_TAIL = 12.5
OPEN_LUFS = -22
UNDER_VOICE_LUFS = -32
MAX_GAIN = 24


def run(*args: str) -> str:
    done = subprocess.run(
        ["ffmpeg", "-hide_banner", "-y", *args], capture_output=True, text=True, errors="replace"
    )
    if done.returncode:
        raise RuntimeError(done.stderr[-800:])
    return done.stderr


def seconds(path: Path) -> float:
    probe = ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0"]
    return float(subprocess.check_output([*probe, str(path)]))


def loudness(path: Path, start: float, length: float) -> float:
    log = run("-ss", str(start), "-t", str(length), "-i", str(path), "-af", "ebur128", "-f", "null", "-")
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def download(item: str) -> Path:
    target = CACHE / f"{item}.mp3"
    if not target.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(f"https://archive.org/metadata/{item}") as reply:
            meta = json.load(reply)
        if "publicdomain" not in meta["metadata"].get("licenseurl", ""):
            raise RuntimeError(f"{item} n'est plus indiqué « domaine public »")
        name = next(f["name"] for f in meta["files"] if f["name"].endswith(".mp3"))
        url = f"https://archive.org/download/{item}/{urllib.parse.quote(name)}"
        partial = target.with_suffix(".part")
        urllib.request.urlretrieve(url, partial)
        partial.rename(target)
    return target


def mix(step: int, voices: Path) -> None:
    item, start = SCENES[step]
    voice = voices / f"parfr{step}.mp3"
    end = VOICE_AT + seconds(voice)
    total = end + (BELLS_TAIL if step == 4 else TAIL)
    with tempfile.TemporaryDirectory() as tmp:
        raw, bed = Path(tmp) / "raw.wav", Path(tmp) / "bed.wav"
        # le compresseur adoucit une moto ou un cri isolé
        clean = "aresample=44100,aformat=channel_layouts=stereo,highpass=f=110"
        soften = ",acompressor=threshold=-28dB:ratio=3:attack=15:release=400"
        run("-ss", str(start), "-t", str(total), "-i", str(download(item)), "-af", clean + soften, str(raw))

        def gain(a: float, b: float, target: float) -> float:
            return 10 ** (min(MAX_GAIN, target - loudness(raw, a, b - a)) / 20)

        intro = gain(0, VOICE_AT - 0.5, OPEN_LUFS)
        under = gain(VOICE_AT, end, UNDER_VOICE_LUFS)
        outro = gain(end, total, OPEN_LUFS)
        curve = (
            f"if(lt(t,3.5),{intro},if(lt(t,5),{intro}+({under}-{intro})*(t-3.5)/1.5,"
            f"if(lt(t,{end - 0.4}),{under},if(lt(t,{end + 1.1}),"
            f"{under}+({outro}-{under})*(t-{end - 0.4})/1.5,{outro}))))"
        )
        fades = f"afade=t=in:d=1.5,afade=t=out:st={total - 3}:d=3"
        run("-i", str(raw), "-af", f"volume='{curve}':eval=frame,alimiter=limit=0.4:level=0,{fades}", str(bed))
        voice_chain = f"[0]aformat=channel_layouts=stereo,adelay={int(VOICE_AT * 1000)}:all=1,apad[v]"
        run(
            "-i", str(voice), "-i", str(bed), "-filter_complex",
            f"{voice_chain};[v][1]amix=inputs=2:normalize=0:duration=shortest,alimiter=limit=0.84:level=0",
            "-ar", "44100", "-b:a", "96k", "-map_metadata", "-1", str(OUT / f"parfr{step}.mp3"),
        )
        levels = [loudness(bed, 0.5, 3), loudness(bed, 5, end - 5.5), loudness(bed, end + 1, total - end - 2)]
        gap = loudness(voice, 0, end) - levels[1]
    print(f"{step:2} {total:.0f} s  début/voix/fin {levels}  voix au-dessus de {gap:.1f} dB", flush=True)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    if folder.resolve() == OUT:
        sys.exit("Donner le dossier des voix seules, pas celui de l'app (déjà mélangé).")
    for number in map(int, sys.argv[2:] or SCENES):
        mix(number, folder)
