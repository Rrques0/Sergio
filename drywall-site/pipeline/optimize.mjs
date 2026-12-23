// Shrinks the exported models and textures for phones.  node pipeline/optimize.mjs <node_modules with gltf-transform>
import { createRequire } from "node:module";
import { readdirSync, statSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(process.argv[2] ?? "node_modules");
const req = createRequire(path.join(root, "x.js"));
const load = (m) => import(pathToFileURL(req.resolve(m)).href);
const { NodeIO, Logger } = await load("@gltf-transform/core");
const { ALL_EXTENSIONS } = await load("@gltf-transform/extensions");
const { dedup, weld, prune, meshopt } = await load("@gltf-transform/functions");
const { MeshoptEncoder, MeshoptDecoder } = await load("meshoptimizer");
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const src = "pipeline/out/glb", dst = "public/3d";
mkdirSync(dst, { recursive: true });
const only = process.argv.slice(3);
for (const f of readdirSync(src).filter((f) => f.endsWith(".glb") && (!only.length || only.includes(f.replace(".glb", ""))))) {
  const doc = await io.read(path.join(src, f));
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  await doc.transform(dedup(), weld(), prune({ keepAttributes: true, keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
  await io.write(path.join(dst, f), doc);
  console.log(f.padEnd(18), (statSync(path.join(src, f)).size / 1024).toFixed(0).padStart(6), "KB ->", (statSync(path.join(dst, f)).size / 1024).toFixed(0), "KB");
}
