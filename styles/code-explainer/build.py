#!/usr/bin/env python3
"""code-explainer: spec.json (+ SCRIPT.md + voice/words.json) -> a 1080x1920 software explainer: code windows that type,
Setup-style UI with a clicking cursor, before/after bars, tables. Scenes are timed to the voice beats.

    python build.py <spec.json> [--snap 3,12,25]

Spec: {"accent": "#1B96FF", "script": "SCRIPT.md", "words": "voice/words.json", "out": "silent.mp4",
       "scenes": [{"type": "title|bars|code|ui|table|outro", "beat": 2, ...}]}   # beat = numbered line of SCRIPT.md
Needs (once): bash claude-animation-skills/kit/setup.sh   and ffmpeg + ffprobe on PATH.
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'claude-animation-skills' / 'kit'))
import anim  # noqa: E402


def beat_times(spec_path, spec):
    base = spec_path.parent
    lines = [m.group(1) for l in (base / spec.get('script', 'SCRIPT.md')).read_text(encoding='utf-8').splitlines()
             if (m := re.match(r'^\d+\. (.*)', l))]
    words = json.loads((base / spec.get('words', 'voice/words.json')).read_text(encoding='utf-8'))
    norm = lambda x: re.sub(r"[^a-z0-9']", "", x.lower())
    starts, pos = [], 0
    for l in lines:  # anchor each line on its first two words (robust when the voice splits or merges tokens)
        toks = [norm(t) for t in l.split()][:2]
        for i in range(pos, len(words) - 1):
            if [norm(words[i]['w']), norm(words[i + 1]['w'])] == toks:
                starts.append(i); pos = i + 1; break
        else:
            sys.exit(f'could not find the start of beat "{l[:40]}" in the voice words')
    spans = []
    for k, i in enumerate(starts):
        j = (starts[k + 1] - 1) if k + 1 < len(starts) else len(words) - 1
        spans.append((words[i]['s'], words[j]['e']))
    return spans, words[-1]['e']


def resolve(spec_path):
    spec = json.loads(spec_path.read_text(encoding='utf-8'))
    spans, vend = beat_times(spec_path, spec)
    total = vend + 1.0 + float(spec.get('hold', 0))
    sc = spec['scenes']
    for i, s in enumerate(sc):
        b = s.get('beats') or [s['beat']]
        s['start'] = 0.0 if i == 0 else max(0.0, spans[b[0] - 1][0] - 0.15)
    for i, s in enumerate(sc):
        s['end'] = sc[i + 1]['start'] + .3 if i + 1 < len(sc) else total
    spec['total'] = total
    res = spec_path.with_name(spec_path.stem + '.resolved.json')
    res.write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding='utf-8')
    return res


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sp = Path(sys.argv[1]).resolve()
    sys.argv[1] = str(resolve(sp))
    anim.build(HERE / 'template.html', {'accent': '#1B96FF', 'scenes': [], 'total': 10, 'script': '', 'words': ''},
               duration=lambda s: s['total'])
