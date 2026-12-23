"""Paints the edges of every coat: how joint compound feathers out, how it starts and stops, how a roller laps.
White = covered, black = bare. Each coat model carries a third set of texture coordinates that points here.
   python pipeline/masks.py"""
import os
import numpy as np
from PIL import Image
from textures import spec, smooth, OUT

DST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "3d", "tex")
END, PAST = 30, 6              # a coat mask covers 30 in before the end of the coat and 6 in after it
F_END, F_PAST = 10, 2          # same for the whole-wall coats
SPOT_R = 1.28                  # the spot mask reaches this much past the mud


def write(name, a, q=82):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).convert("RGB")
    im.save(os.path.join(OUT, name + ".png"))
    for sub, k in (("", 1), ("s", 0.6)):
        os.makedirs(os.path.join(DST, sub), exist_ok=True)
        im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS).save(os.path.join(DST, sub, name + ".webp"), quality=q, method=6)


def coat(name, W, seed, lift=False, ppi=16):
    """One pass of a taping knife, pulled left to right. lift: the knife came off the wall and left streaks."""
    w, h = (END + PAST) * ppi, int((W + 2) * ppi)
    dz, x = np.meshgrid((np.arange(h) + 0.5) / ppi - (W + 2) / 2, (np.arange(w) + 0.5) / ppi, indexing="ij")
    s = END - x
    streak = spec(h, w, seed, 0.75, 5, ax=0.035, ay=1); fine = spec(h, w, seed + 1, 0.35, 30, ax=0.06, ay=1); blot = spec(h, w, seed + 2, 1.2, 3)
    d = W / 2 - np.abs(dz)
    edge = smooth(d + 0.24 * streak + 0.07 * fine + 0.12 * blot, -0.3, 1.5)
    if lift:
        rag = 2.6 + 1.5 * np.clip(streak, -1.5, 2.2) + 0.35 * fine
        end = smooth(s - rag, -0.4, 2.0) * smooth(0.3 + 0.9 * smooth(s, 1.0, 8.0) + 0.15 * streak + 0.06 * fine, 0.1, 0.9)
    else:
        end = smooth(s + 0.03 * fine, -0.03, 0.12)
    write(name, edge * end)


def film(name, seed, roll):
    """The leading edge of a coat that covers the whole wall. roll: laid on with a roller, otherwise with a trowel."""
    w, h = 144, 1152; pz = 96 / h; px = (F_END + F_PAST) / w
    x = np.tile((np.arange(w) + 0.5) * px, (h, 1)); s = F_END - x
    low = np.clip(spec(h, w * 8, seed, 1.5, 3)[:, :w], -1.4, 1.4)
    if roll:
        st = spec(h, w * 4, seed + 1, 0.15, 150, 420)[:, :w]
        a = smooth(s + 0.28 * low + 0.5 * st * smooth(s, 3.2, 0) + 0.1, 0.0, 0.5) * smooth(s + 0.6 * st + 0.9, 0, 0.5)
    else:
        st = spec(h, w * 8, seed + 1, 0.7, 12, ax=0.05, ay=1)[:, :w]
        a = smooth(s + 1.0 * low + 0.3 * np.clip(st, -2, 2), -0.2, 1.9)
    write(name, a)


def spots(name="mask_spot", seed=70, n=160):
    a = np.zeros((2 * n, 2 * n))
    for i in range(4):
        b, c = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing="ij")
        r = np.sqrt((np.abs(b) ** 2.4 + np.abs(c) ** 2.4)) ** (2 / 2.4) * SPOT_R
        st = spec(n, n, seed + i, 0.8, 4, ax=0.1, ay=1); lo = spec(n, n, seed + 9 + i, 1.4, 2)
        a[(i // 2) * n:(i // 2 + 1) * n, (i % 2) * n:(i % 2 + 1) * n] = smooth(1.0 - r + 0.045 * st + 0.05 * lo, -0.04, 0.4)
    write(name, a)


if __name__ == "__main__":
    coat("mask_coat1", 6, 210); coat("mask_coat2", 10, 220, lift=True); coat("mask_coat3", 12, 230)
    film("mask_skim", 240, False); film("mask_roll", 250, True); spots()
    for f in sorted(os.listdir(DST)):
        if f.startswith("mask_"): print(f, os.path.getsize(os.path.join(DST, f)) // 1024, "KB")
