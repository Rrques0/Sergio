"""Writes the website's copies of the textures: public/3d/tex (desktop) and public/3d/tex/s (phones)."""
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, "out", "tex")
DST = os.path.join(os.path.dirname(HERE), "public", "3d", "tex")
# name: (desktop size, phone size, quality)
T = {
    "lumber_col": (2048, 1024, 70), "lumber_nrm": (1024, 512, 70), "ply_col": (1024, 512, 68), "ply_nrm": (1024, 512, 62), "plyedge_col": (512, 256, 60),
    "paper_col": (1024, 512, 82), "paper_nrm": (512, 256, 80), "backpaper_col": (512, 256, 78), "core_col": (256, 256, 62), "core_nrm": (256, 256, 70),
    "mud_col": (1024, 512, 82), "mud_nrm": (1024, 1024, 82), "roller_nrm": (512, 512, 84), "kraft_col": (512, 512, 66), "kraft_nrm": (512, 256, 70),
    "batt_col": (512, 256, 60), "batt_nrm": (512, 256, 66), "plastic_nrm": (256, 128, 70), "brushed_nrm": (512, 256, 70), "brushed_rgh": (512, 256, 60),
    "galv_col": (256, 256, 60), "galv_rgh": (256, 256, 60), "label_col": (1024, 1024, 78), "ruler_col": (2048, 2048, 74), "tapeside_col": (256, 256, 66),
    "leather_col": (1024, 512, 70), "leather_nrm": (1024, 512, 70), "leather_rgh": (512, 256, 60), "knit_col": (512, 256, 66), "knit_nrm": (512, 256, 70),
    "peel_nrm": (1024, 512, 74), "knock_nrm": (1024, 512, 74), "trowel_nrm": (1024, 512, 74),
}
os.makedirs(os.path.join(DST, "s"), exist_ok=True)
tot = [0, 0]
for n, (d, s, q) in T.items():
    if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
    im = Image.open(os.path.join(SRC, n + ".png")).convert("RGB")
    for i, (w, sub) in enumerate(((d, ""), (s, "s"))):
        h = max(1, round(im.height * w / im.width))
        o = os.path.join(DST, sub, n + ".webp")
        im.resize((w, h), Image.LANCZOS).save(o, quality=q, method=6)
        tot[i] += os.path.getsize(o)
print(f"textures: desktop {tot[0]//1024} KB, phone {tot[1]//1024} KB")
