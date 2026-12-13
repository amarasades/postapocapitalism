# Compare two dev/shots.js runs: python3 dev/shotdiff.py <labelA> <labelB> [threshold]
# Prints, per screenshot, how many pixels differ (any channel > threshold, default 2) and the max difference,
# and writes an amplified diff image for each one that differs to dev/out/shots/diff-<A>-<B>/.
import sys, os
from PIL import Image, ImageChops
import numpy as np
A, B = sys.argv[1], sys.argv[2]; T = int(sys.argv[3]) if len(sys.argv) > 3 else 2
root = os.path.join(os.path.dirname(__file__), "out", "shots"); out = os.path.join(root, f"diff-{A}-{B}"); os.makedirs(out, exist_ok=True)
bad = 0
for f in sorted(os.listdir(os.path.join(root, A))):
    pb = os.path.join(root, B, f)
    if not os.path.exists(pb): print(f"{f}: missing in {B}"); continue
    a = np.asarray(Image.open(os.path.join(root, A, f)).convert("RGB")).astype(int); b = np.asarray(Image.open(pb).convert("RGB")).astype(int)
    if a.shape != b.shape: print(f"{f}: size {a.shape} vs {b.shape}"); bad += 1; continue
    d = np.abs(a - b).max(axis=2); n = int((d > T).sum())
    if n: bad += 1; ys, xs = np.nonzero(d > T); Image.fromarray(np.clip(d * 20, 0, 255).astype(np.uint8)).save(os.path.join(out, f))
    print(f"{f}: {n} px > {T} (max {int(d.max())})" + (f"  bbox x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}" if n else ""))
print("differ:", bad)
