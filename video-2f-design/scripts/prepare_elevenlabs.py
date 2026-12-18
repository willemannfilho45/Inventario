"""Prepara a narração do ElevenLabs para o vídeo.

Lê as tomadas (assets/voice-elevenlabs/<id>.mp3 + scripts/elevenlabs_takes.json),
recorta o silêncio, aplica o `tempo` de src/config.ts (sem mudar o tom),
normaliza o volume e grava public/audio/voice-<id>.mp3 e public/audio/voice.json.

Uso:  python3 scripts/prepare_elevenlabs.py
"""

import json
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
RAW = os.path.join(ROOT, "assets", "voice-elevenlabs")


def load_config():
    js = "import('./src/config.ts').then(m => console.log(JSON.stringify(m.CONFIG)))"
    return json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--no-warnings", "-e", js], cwd=ROOT))


def main():
    cfg = load_config()
    nar = cfg["narration"]
    tempo = float(nar.get("tempo", 1))
    click_word = cfg["audio"]["clickWord"].lower()
    takes = {t["id"]: t for t in json.load(open(os.path.join(ROOT, "scripts", "elevenlabs_takes.json")))["takes"]}
    os.makedirs(OUT, exist_ok=True)
    result = []
    for line in nar["lines"]:
        t = takes[line["id"]]
        s = max(0.0, t["speechStart"] - 0.03)
        e = t["speechEnd"] + 0.06
        out = os.path.join(OUT, f"voice-{line['id']}.mp3")
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", os.path.join(RAW, f"{line['id']}.mp3"), "-ss", f"{s:.3f}", "-to", f"{e:.3f}",
             "-af", f"atempo={tempo},loudnorm=I=-15:TP=-1.5:LRA=7,afade=t=in:d=0.02,areverse,afade=t=in:d=0.06,areverse",
             "-ar", "48000", "-b:a", "192k", out],
            check=True,
        )
        dur = (e - s) / tempo
        words = [{"text": w, "t": round((ts - s) / tempo, 3)} for w, ts in t["words"]]
        info = {"id": line["id"], "file": f"audio/voice-{line['id']}.mp3", "start": line["start"], "duration": round(dur, 3), "tempo": tempo, "words": words}
        hits = [w for w in words if w["text"].lower().strip(".,!?") == click_word]
        if hits:
            info["clickAt"] = hits[-1]["t"]
        end = line["start"] + dur
        warn = "  <-- passa do fim da janela!" if end > line["end"] + 0.05 else ""
        print(f"  {line['id']:<9} {line['start']:5.2f}s -> {end:5.2f}s  ({dur:.2f}s){warn}")
        result.append(info)
    with open(os.path.join(OUT, "voice.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print("OK -> public/audio/voice.json")


if __name__ == "__main__":
    main()
