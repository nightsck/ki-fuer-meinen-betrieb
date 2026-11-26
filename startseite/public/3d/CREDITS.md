# Quellen und Lizenzen der 3D-Demo

| Datei | Quelle | Lizenz |
|---|---|---|
| `mac-draco.glb` (Notebook-Modell) | pmndrs/examples, `examples/floating-laptop/src/mac-draco.glb` – https://github.com/pmndrs/examples | MIT |
| `studio_small_03_1k.hdr` (Studio-Licht/HDRI) | Poly Haven, „Studio Small 03“ von Greg Zaal – https://polyhaven.com/a/studio_small_03 (bezogen über pmndrs/drei-assets) | CC0 |
| `../draco/draco_decoder.wasm`, `draco_wasm_wrapper.js` | Google Draco, mitgeliefert in three.js (`three/examples/jsm/libs/draco/`) | Apache-2.0 |
| `fallback.webp`, `fallback-1200.webp` | Eigenes Standbild der Szene (Screenshot) | eigen |

Tisch-, Stoff- und Rauheitstexturen werden im Browser per Code erzeugt (kein Fremdmaterial).
Das Notebook-Modell enthält kein Markenlogo; das ursprüngliche Bildschirm-Bild des Modells wird nicht verwendet.

Hinweis: Gewünscht war die HDRI „studio_small_09“. Poly Haven war aus der Arbeitsumgebung nicht erreichbar,
deshalb wird „studio_small_03“ aus derselben CC0-Studio-Serie verwendet. Austausch: Datei hier ablegen und
`HDRI_URL` in `src/components/demo/Scene3D.tsx` anpassen.
