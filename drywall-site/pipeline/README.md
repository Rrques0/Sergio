# 3D pipeline

Everything 3D on this site is built from code, from one parts list. No stock models, no paid services.

```
src/config/parts.json                       the master parts list: names, real sizes, counts, specs
src/components/three/kit/materials.json     how every material looks (used by the renders and the live site)
src/components/three/kit/layout.json        where the tools sit and where the main camera stands
        │
        ├── pipeline/textures.py     every surface texture, made from math
        ├── pipeline/kit.py          modeling helpers (all in inches)
        ├── pipeline/room.py         the corner: floor, framing, insulation, wiring, board, tape, mud, paint
        ├── pipeline/tools.py        the tools
        ├── pipeline/scene.py        room + tools together
        ├── pipeline/qa.py           fails if counts, sizes or fits disagree with the parts list
        ├── pipeline/bake.py         bounced light and soft shade, baked to two small images
        ├── pipeline/export_web.py   → pipeline/out/glb
        ├── pipeline/optimize.mjs    → public/3d/*.glb (small enough for phones)
        ├── pipeline/web_textures.py → public/3d/tex
        ├── pipeline/masks.py        the feathered edges of the mud, primer and paint → public/3d/tex
        ├── pipeline/walls.py        painted wall faces: texture, stains, cracks, dirt
        ├── pipeline/studio.py       camera, lights and settings for the still renders
        ├── pipeline/interior.py     one room in ten states for the before/after gallery → public/img/rooms
        ├── pipeline/cards.py        six small models for the service cards → public/img/cards
        ├── pipeline/hand.py         a gloved hand gripping a knife handle
        ├── pipeline/mudding.py      the hand pulling mud over a seam: the still, and the pieces the live wall moves → public/img/mud
        ├── pipeline/closeups.py     close-ups for the repair page → public/img/repair
        ├── pipeline/levels.py       the six GA-214 finish levels: exploded layers, relief for the light simulator → public/img/levels
        ├── pipeline/crew.py         cut-out tools for the careers page → public/img/crew
        ├── pipeline/props.py        the broken wall (quote page) and the house (service area) → public/img/props
        ├── pipeline/metro.py        Tulsa's streets, water, city limits and downtown from open map data → public/map
        ├── pipeline/posters.cjs     photographs the home-page scene for first paint and reduced motion → public/img/story
        └── scripts/stills.cjs       the same for the other live scenes → public/img/map, levels, frame
```

Four live scenes draw themselves in the browser without Three.js. Each has its own folder in `src/components`:

| Folder | Page | What it does |
|---|---|---|
| `mud/` | Drywall repair | Drag the knife and mud a real-looking seam |
| `levels/` | Finish levels | Moves a work light across all six finish levels |
| `frame/` | Builders | Frames a sample building stud by stud, then hangs and counts the board |
| `map/` | Service area | Night map of the metro with traffic; flies to each city |

They share `src/lib/gl.ts`, `src/lib/glow.ts` and `src/components/hooks/useScene.ts` (loads late, stops off screen, lowers its resolution on
slow devices, falls back to the still picture).

## Set-up

```
python -m venv .venv && . .venv/bin/activate
pip install bpy numpy pillow scipy pyarrow shapely mapbox_earcut   # the last three are only for the map
npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
```

## Rebuild everything

```
python pipeline/textures.py && python pipeline/textures.py prints
python pipeline/qa.py --write          # updates the counts in parts.json, stops if anything clashes
python pipeline/bake.py R L F pack
python pipeline/export_web.py
node pipeline/optimize.mjs node_modules
python pipeline/web_textures.py
python pipeline/masks.py
```

## Rebuild the pictures

```
python pipeline/interior.py hole water-stain crack rough-texture studs taped basement-framed smooth knockdown orange-peel
python pipeline/interior.py web
python pipeline/cards.py && python pipeline/cards.py web
npm run dev -- -p 3200                                  # in another terminal
node pipeline/posters.cjs http://127.0.0.1:3200

for s in mudding closeups levels crew props; do python pipeline/$s.py; done
python pipeline/mudding.py phone && python pipeline/mudding.py rig && python pipeline/levels.py maps
for s in mudding closeups levels crew props; do python pipeline/$s.py web; done
python pipeline/metro.py fetch && python pipeline/metro.py build   # new map data
node scripts/stills.cjs                                            # stills of the live map, wall and building
```

Add `preview` to an interior or cards command for a quick, rough picture.
These pictures stand in for real job photos. Set `beforePhoto` and `afterPhoto` in `src/config/company.ts` to replace them.

To change a spec on the website, edit `src/config/parts.json`. To change a size, edit it there too, then run the QA:
it compares the list with the model and tells you what does not match.

## Credits

- Blender (GPL) and its Cycles renderer, used as a tool. Renders and models made with it are ours.
- Hand shape: the generic hand from `@webxr-input-profiles/assets`, MIT, Copyright (c) 2019 Amazon (`pipeline/assets/hand-LICENSE.md`).
- Map: © OpenStreetMap contributors, Overture Maps Foundation (ODbL). Keep that credit next to the map.
- Sky images used to light the still renders: `@pmndrs/assets`, CC0.
