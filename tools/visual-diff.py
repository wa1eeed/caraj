#!/usr/bin/env python3
"""Compare your build's screenshots with the design screenshots.

Usage:
  python3 tools/visual-diff.py --base screens --build build-shots [--threshold 0.02] [--out diff-report]

Name your screenshots exactly like the files in screens/ (same folder and file name).
Requires: pip install pillow numpy
"""
import argparse, os, sys, json
from PIL import Image, ImageChops
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('--base', default='screens'); ap.add_argument('--build', required=True)
ap.add_argument('--threshold', type=float, default=0.02); ap.add_argument('--out', default='diff-report')
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
rows, fails = [], 0
for root, _, files in os.walk(a.base):
    for f in sorted(files):
        if not f.endswith('.png'): continue
        rel = os.path.relpath(os.path.join(root, f), a.base)
        bp = os.path.join(a.build, rel)
        if not os.path.exists(bp):
            rows.append((rel, None, 'missing')); continue
        A = Image.open(os.path.join(root, f)).convert('RGB'); B = Image.open(bp).convert('RGB')
        if A.size != B.size:
            B = B.resize(A.size)
        d = np.asarray(ImageChops.difference(A, B)).max(axis=2)
        mask = d > 24  # tolerance for anti-aliasing
        ratio = float(mask.mean())
        ok = ratio <= a.threshold
        if not ok:
            fails += 1
            vis = np.asarray(A).copy(); vis[mask] = [212, 80, 47]
            os.makedirs(os.path.dirname(os.path.join(a.out, rel)), exist_ok=True)
            Image.fromarray(vis).save(os.path.join(a.out, rel))
        rows.append((rel, ratio, 'ok' if ok else 'FAIL'))
for rel, r, s in rows:
    print(f"{s:7} {'' if r is None else f'{r*100:5.2f}%'}  {rel}")
json.dump(rows, open(os.path.join(a.out, 'report.json'), 'w'), indent=1)
print(f"\n{len(rows)} screens, {fails} over threshold, {sum(1 for r in rows if r[2]=='missing')} missing")
sys.exit(1 if fails else 0)
