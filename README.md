# Seat 02

**Seat 02** is a desktop-first, browser-based psychological mystery set aboard Night Express 407. The player walks through a rain-soaked station and an almost empty sleeper train, then investigates the disappearance of Clara Vale through physical evidence, altered passenger records, and a local laptop account.

All in-game text is in English. The tension clock changes its message when it reaches zero; it never ends or locks the run.

## Run locally

You can open `index.html` directly in a desktop browser, or serve the folder over HTTP:

```bash
python3 -m http.server 8765
```

Open `http://127.0.0.1:8765/` in a desktop browser (or deploy directly with GitHub Pages). An internet connection is required for the two external libraries (Three.js, GSAP), the Caveat handwriting font, and the two CC0 photographs loaded from Wikimedia Commons.

## Controls

- **W / A / S / D** — walk. The rainy platform uses a wide over-the-shoulder silhouette view; the train interior switches to first person.
- **Mouse** — look around; click the 3D view to capture the pointer.
- **E** — inspect nearby objects, read notes, open doors, or access the laptop.
- **Esc** — release the pointer or close an inspection view.

## Story and play sequence

Nora Vale boards Night Express 407 at Platform 4 with a last-minute ticket for Seat 02. One year earlier, on 24 December 2025, Clara Vale vanished from the same service. The official passenger record claims Clara alighted at Halewick at midnight, even though the train passed Halewick without stopping.

The player checks Nora's ticket, boards Car 04 as the exterior door closes behind them, and explores the corridor, Compartment 11 (Seat 02), and the Car 05 dining car. Clara's torn ticket in the coat pocket supplies the laptop password (`241225`, DDMMYY). Elias Vale—Clara's brother—left the laptop and physical clues before Chief Conductor Viktor Hall removed him at Northgate.

The investigation connects:

1. The Car 04 passenger list identifying Chief Conductor Viktor Hall (`V. Hall`) and Elias's corridor note warning not to trust the clean copy.
2. Seat 02 physical clues: a warm cup of tea, Clara's torn ticket, Elias's folded note in the Seat 02 pocket, and the printed `00:17` photograph placing Clara aboard seventeen minutes after Halewick.
3. Side-by-side comparison of the `00:21` original carbon sheet against Viktor Hall's `00:31` official passenger record (clean copy).
4. A six-event timeline reconstructing the night and the original handwritten carbon sheet hidden beneath the dining-car sideboard.
5. Nora's own 2025 police statement folded inside the Seat 02 desk drawer: *"I heard nothing."*
6. A final station photograph showing Nora from behind on Platform 4 tonight.

The player finishes by choosing one of three morally distinct endings: send the evidence to the police, send it to a journalist, or delete it.

## External libraries (maximum three)

- **Three.js 0.147.0** (with its bundled `GLTFLoader` module) — renders the station platform, train interiors, rigged character silhouette, collision world, lighting, rain, and movement.
- **GSAP 3.12.5** — handles restrained door, fade, and camera transitions.

Atmospheric audio (rain, moving train wheels, floor-synced footsteps, door creaks, and mechanical lock rattles) is synthesized procedurally using the browser's built-in **Web Audio API** and is strictly atmospheric, never required to solve a puzzle.

## Visual assets and credits

The 3D carriage materials and rain-window shader are generated procedurally in `js/textures3d.js`. The rigged character silhouette (`models/nora.glb`, also bundled in `js/nora_model_data.js` for `file://` compatibility) and the evidence photographs are CC0 1.0 Universal assets. Full credits and licence links are recorded in [`SOURCES.md`](SOURCES.md).

## Project structure

- `index.html` — page structure and approved library loading.
- `css/style.css` — flat, desktop-first visual system and film-grain overlay.
- `models/nora.glb` & `js/nora_model_data.js` — CC0 rigged character model.
- `js/intro.js` — 3D platform, train interiors, collision solver, physical clues, and interactions.
- `js/textures3d.js` — procedural wood, wallpaper, wet-stone, Pullman steel, and rain-glass materials.
- `js/data.js` — Seat 02 narrative, passenger records, photographs, timeline, and three endings.
- `js/audio.js` — Web Audio atmospheric train ambience, footsteps, and mechanical door effects.
- `js/apps.js` — Messages, Photos, Records comparison, Timeline, and Original Log applications.
- `js/os.js` — persistence, clue counter, tabbed workspace navigation, and endings.
- `js/main.js` — train/laptop handoff, tension timer, and global controls.
- `SOURCES.md` — CC0 image and 3D model credits.

## Reflection

Building **Seat 02** taught me how much pacing and restraint matter in an interactive mystery. Early versions leaned too heavily on complex technical puzzles—such as a multi-slider audio filter and layered quiz gates—which broke the mood and made the experience feel more like a technical demo than a story. Removing the audio puzzle, simplifying the laptop comparison into a clear side-by-side record check, and focusing on physical objects in the carriage made the narrative much stronger and easier to follow.

On the technical side, the biggest challenges were 3D collision tuning, camera framing in narrow spaces, and cross-protocol compatibility. Replacing single-pass collision with multi-pass wall sliding, widening the dining-car aisle, switching the train interior to first-person while keeping Nora's CC0 silhouette on the wet platform, and bundling the GLB model so it loads cleanly even over `file://` resolved the most frustrating playtest issues.

Most importantly, iterating through real browser playthroughs showed me that small environmental cues—a door closing mechanically behind the player, a distant silhouette behind frosted glass, a warm cup of tea, and Nora's own signed statement hidden in a drawer—create far more tension than explanatory text or popups ever could.
