import json, sys
from biomas import *
from pathlib import Path
SAL = Path(sys.argv[1] if len(sys.argv) > 1 else "out"); SAL.mkdir(exist_ok=True)
CUEVA = ("cisterna", "osario", "fragua")
AW, AH = 256, 160

def atlas(id_):
    a = Lienzo(AW, AH)
    for t in (0, 1):
        for v in range(4): a.pegar(suelo(id_, t, v), (t * 4 + v) * T, 0)
    for v in range(2):
        for m in range(16): a.pegar(muro(id_, m, v), m * T, (1 + v) * T)
    for k in range(4): a.pegar(rincon(id_, k), (8 + k) * T, 0)
    for v in range(4): a.pegar(labio(id_, v), (12 + v) * T, 0)
    for n in range(3):
        for f in range(DECO): a.pegar(adorno(id_, n, f), f * T, (3 + n) * T)
    a.pegar(emblema(id_), 4 * T, 3 * T)
    if id_ != "refugio":
        for t in (0, 1):
            for v in range(4): a.pegar(parche(id_, t, v), (8 + v) * T, (3 + t) * T)
    for n in range(3):
        for v in range(4): a.pegar(grieta(n, v), (12 + v) * T, (3 + n) * T)
    return a

if __name__ == "__main__":
    for i in BIOMAS:
        atlas(i).im.crop((0, 0, AW, 6 * T)).save(SAL / f"bioma-{i}.png", optimize=True)
        luz(i).im.quantize(8).save(SAL / f"luz-{i}.png", optimize=True)
        if i in CUEVA:
            m = Lienzo(256, 64)
            for f in range(4): m.pegar(lava(i, f), f * 64, 0)
        elif i != "refugio": m = escombro(i)
        else: continue
        m.im.save(SAL / f"manto-{i}.png", optimize=True)
