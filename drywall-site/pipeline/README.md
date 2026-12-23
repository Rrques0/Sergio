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
        └── pipeline/posters.cjs     photographs the live scene for first paint and reduced motion → public/img/story
```

## Set-up

```
python -m venv .venv && . .venv/bin/activate
pip install bpy numpy pillow scipy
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
```

Add `preview` to an interior or cards command for a quick, rough picture.
These pictures stand in for real job photos. Set `beforePhoto` and `afterPhoto` in `src/config/company.ts` to replace them.

To change a spec on the website, edit `src/config/parts.json`. To change a size, edit it there too, then run the QA:
it compares the list with the model and tells you what does not match.

## Credits

- Blender (GPL) and its Cycles renderer, used as a tool. Renders and models made with it are ours.
- Sky images used to light the still renders: `@pmndrs/assets`, CC0.
