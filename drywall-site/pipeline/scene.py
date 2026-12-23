"""Puts the room, the tools and the light together the way the home page shows them."""
import json
from kit import *
import room as R, tools as T

LAYOUT = json.load(open(os.path.join(ROOT, "src/components/three/kit/layout.json")))


def put(ob, key, extra=(0, 0, 0)):
    p = LAYOUT["rest"][key]
    return place(ob, [a + b for a, b in zip(p["at"], extra)], p["rot"])


def assemble(seg="web"):
    r = R.build_room(seg)
    c = coll("tools")
    st, (hd, led) = T.work_light(c)
    put(st, "work-light"); put(hd, "work-light-head"); put(led, "work-light-head")
    kit = {"work-light": st, "work-light-head": hd, "work-light-led": led}
    for k, f in (("bucket", T.bucket), ("knife-12", T.knife12), ("mud-pan", T.mudpan), ("knife-6", T.knife6), ("tape-roll", T.taperoll), ("screw-gun", T.screwgun), ("utility-knife", T.utilityknife), ("t-square", T.tsquare)):
        kit[k] = put(f(c), k)
    return r, kit
