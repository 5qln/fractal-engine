#!/usr/bin/env python3
import json, subprocess, pathlib

base = pathlib.Path.home() / ".dsh/sessions/--home-deploy-deepseek-harness--"
files = sorted(base.glob("*/session.jsonl.zstd"), key=lambda p: p.stat().st_mtime, reverse=True)[:4]

WATCH = {"turn/start","turn/end","fractal/gate-x","fractal/gate-b","fractal/card","fractal/axis-moved",
         "user/message","assistant/message","session/end-seed"}
SUB = ("subagent",)

for f in files:
    print(f"=== {f.name} (mtime {f.stat().st_mtime}) ===")
    raw = subprocess.run(["zstd","-dc",str(f)], capture_output=True, text=True).stdout
    for line in raw.splitlines():
        e = json.loads(line)
        t = e.get("type","?")
        if t in WATCH or "subagent" in t:
            d = e.get("data") or {}
            extra = ""
            if t == "turn/end": extra = f" reason={json.dumps(d.get('reason'))}"
            if t == "fractal/gate-x": extra = f" field.anchor={d.get('field',{}).get('anchor')} claimRef={d.get('claimRef')}"
            if t == "fractal/gate-b": extra = f" nextAxis.field.anchor={d.get('nextAxis',{}).get('field',{}).get('anchor')} nextClaimRef={d.get('nextClaimRef')!r}"
            if t == "fractal/card": extra = f" verdict={d.get('verdict')}"
            if t == "fractal/axis-moved": extra = f" turnRef={d.get('turnRef')} verdict={d.get('verdict')}"
            if "subagent" in t: extra = f" data={json.dumps(d)[:120]}"
            print(f"  seq={e.get('seq')} {t}{extra}")
