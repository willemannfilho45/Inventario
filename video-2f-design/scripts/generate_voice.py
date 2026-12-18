"""Gera a narração (edge-tts) de cada cena e ajusta a velocidade para caber no tempo.

Lê os textos e janelas de tempo de src/config.ts e grava:
  public/audio/voice-<id>.mp3   (fala recortada, sem silêncio nas pontas)
  public/audio/voice.json       (duração, velocidade usada, instante da palavra do clique)

Uso:  python3 scripts/generate_voice.py
"""

import asyncio
import json
import math
import os
import subprocess
import sys
import tempfile

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "public", "audio")
PROXY = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy") or None
TAIL_PAD = 0.12  # respiro após a última palavra (s)
HEAD_PAD = 0.03


def load_config():
    js = "import('./src/config.ts').then(m => console.log(JSON.stringify(m.CONFIG)))"
    out = subprocess.check_output(["node", "--experimental-strip-types", "--no-warnings", "-e", js], cwd=ROOT)
    return json.loads(out)


async def synth(text, voice, rate, pitch, path):
    comm = edge_tts.Communicate(text, voice, rate=f"{rate:+d}%", pitch=pitch, boundary="WordBoundary", proxy=PROXY)
    words = []
    with open(path, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append(
                    {"text": chunk["text"], "start": chunk["offset"] / 1e7, "end": (chunk["offset"] + chunk["duration"]) / 1e7}
                )
    return words


def trim(src, dst, start, end):
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", src, "-ss", f"{start:.3f}", "-to", f"{end:.3f}",
         "-af", "loudnorm=I=-15:TP=-1.5:LRA=7,afade=t=in:d=0.02,areverse,afade=t=in:d=0.05,areverse", "-ar", "48000", "-b:a", "192k", dst],
        check=True,
    )


async def make_line(line, voice, click_word):
    window = line["end"] - line["start"]
    rate = int(line.get("minRate", 0))
    tmp = tempfile.mktemp(suffix=".mp3")
    for _ in range(8):
        words = await synth(line["text"], voice, rate, line.get("pitch", "+0Hz"), tmp)
        s = max(0.0, words[0]["start"] - HEAD_PAD)
        e = words[-1]["end"] + TAIL_PAD
        dur = e - s
        if dur <= window:
            break
        # Estima a nova velocidade (edge-tts: rate em % sobre a velocidade normal).
        speed_now = 1 + rate / 100
        rate = math.ceil((speed_now * dur / window - 1) * 100) + 1
    else:
        sys.exit(f"Fala '{line['id']}' não coube nem com rate {rate}%")

    out = os.path.join(OUT_DIR, f"voice-{line['id']}.mp3")
    trim(tmp, out, s, e)
    os.remove(tmp)

    info = {"id": line["id"], "file": f"audio/voice-{line['id']}.mp3", "start": line["start"],
            "duration": round(dur, 3), "rate": rate, "words": [
                {"text": w["text"], "t": round(w["start"] - s, 3)} for w in words]}
    hits = [w for w in words if w["text"].lower().strip(".,!?") == click_word]
    if hits:
        info["clickAt"] = round(hits[-1]["start"] - s, 3)
    print(f"  {line['id']:<9} janela {window:.2f}s  fala {dur:.2f}s  rate {rate:+d}%")
    return info


async def main():
    cfg = load_config()
    os.makedirs(OUT_DIR, exist_ok=True)
    nar = cfg["narration"]
    result = []
    for line in nar["lines"]:
        result.append(await make_line(line, nar["edgeVoice"], cfg["audio"]["clickWord"].lower()))
    with open(os.path.join(OUT_DIR, "voice.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print("OK -> public/audio/voice.json")


if __name__ == "__main__":
    asyncio.run(main())
