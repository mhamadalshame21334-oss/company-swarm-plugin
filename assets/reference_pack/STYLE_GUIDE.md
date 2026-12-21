# Studio Ghibli-Inspired 16-Bit Pixel-Art Chibi — Style Guide

Concise visual and technical reference for building cozy, pastoral, 16-bit pixel-art chibi scenes and assets in **Blender on Ubuntu** for the **Anti-Gravity** pipeline.

---

## 1. Pack Manifest

| File | Subject | Resolution | Status |
| :--- | :--- | :--- | :--- |
| `01_company_office_cutaway.jpg` | Two-story timber loft office cutaway with mezzanine, spiral stairs, CRT desks, sofa lounge, plants, string lights, and sleeping cat | 1344×756 | Included |
| `02_seaside_bakery_cafe.jpg` | Open-front seaside bakery & cafe cutaway with brick wood-fired oven, bread racks, pastry case, espresso bar, and ocean terrace | 1344×756 | Included |
| `03_treetop_greenhouse.jpg` | Glass-arched treetop greenhouse cutaway linked by rope bridges, botanists tending potted plants, herbs, and sleeping calico cat | 1344×756 | Included |
| `04_mountain_train_station_sunset.jpg` | Golden-hour mountain railway platform with steaming green locomotive, timber awning, glowing lanterns, travelers, and cat | 1344×756 | Included |
| `05_hilltop_library_observatory_twilight.jpg` | Twilight cutaway stone observatory and curved two-tier library with brass telescope, owl, crescent moon, shooting stars, and warm stove | 1344×756 | Included |
| `06_chibi_character_turnaround_sheet.jpg` | Front/Side/Back turnarounds (Office Worker, Baker, Botanist), 4 expressions (Happy, Focused, Surprised, Sleepy), and companions (calico cat, owl) | 1344×756 | Included |
| `07_isometric_props_architecture_sheet.jpg` | Arched window, spiral stair, brick oven, bookshelf, CRT desk, bench, monstera, hanging fern, lantern, tea set, flower pots, modular timber/stone/crates/barrel | 1344×756 | Included |
| `08_studio_cottage_exterior.jpg` | Half-timbered hillside studio cottage with terracotta roof, vines, flower boxes, cobblestone path, fence, mailbox, bicycle, and Ghibli clouds | 1344×756 | Included |

---

## 2. Core Visual Style & Linework

- **Aesthetic**: Warm, hand-crafted 16-bit pixel art blended with Studio Ghibli pastoral storytelling—lived-in clutter, climbing vines, wood grain, flour dust, steaming coffee cups, and soft cumulus clouds.
- **Dark-Brown Pixel Outlines (No Pure Black)**: Use warm espresso/umber outlines (`#44352B`, `#4E4332`, `#563E30`) instead of `#000000` so edges feel inked and cozy rather than harsh or clinical.
- **Interior Line Weight**: Step inner material seams (planks, brick mortar, cloth folds) slightly lighter than the silhouette outline (`#754D37`–`#896F4F`) to preserve readability at low resolution.
- **Shading**: Soft 2–3 tone stepped cel shading per material (base, cool/warm shadow, sunlit rim highlight) with subtle pixel dithering on plaster walls, foliage canopies, and skies.
- **Surface Clutter**: Always break up flat planes with organic details—potted plants, framed notes, rugs, draped blankets, crates, barrels, creeping ivy, and sleeping animals.

---

## 3. Chibi Character Proportions (1:2 Ratio)

Grounded in `06_chibi_character_turnaround_sheet.jpg`:

- **Head-to-Body Ratio**: **1:2 overall** (large rounded head equals roughly half the total character height; compact torso + short legs fill the lower half).
- **Silhouette & Limbs**: Soft rounded shoulders, stubby tapered arms/hands (simple mitten-like silhouette when holding props), and short sturdy legs with rounded boots/shoes.
- **Facial Features**:
  - Low-set, wide-spaced expressive eyes (with small specular catchlights or curved happy/sleepy arcs).
  - Minimal dot/dash nose (or omitted in front view) and tiny curved mouth.
  - Soft rosy cheek blush patches for warmth.
- **Turnarounds**: Model/draw **Front, Side, and Back** views aligned to horizontal height guidelines (crown, chin/shoulder, waist, hem/knee, sole) so silhouettes stay consistent during animation.
- **Expressions**: Maintain reusable expression states—`Happy` (closed curved eyes, open smile), `Focused` (angled brows, small determined mouth), `Surprised` (wide ringed eyes, small O mouth), and `Sleepy` (closed drooping lids, floating `Z` icon).
- **Companions**: Scale small critters (calico cat, owl) to ~30–40% of a character's height for charming storytelling accents.

---

## 4. Sampled Color Palette

Colors sampled directly from the included reference sheets:

| Role | Name | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Outline / Ink | Espresso Outline | `#44352B` | Primary silhouettes, deepest shadows |
| Outline / Foliage | Deep Umber | `#4E4332` | Exterior outlines, dark bark, roof undercuts |
| Dark Timber | Roasted Oak | `#563E30` | Beams, dark furniture, shadowed planks |
| Mid Timber | Warm Walnut | `#754D37` | Floors, window frames, spiral stairs, bookcases |
| Warm Wood | Honey Cedar | `#835B3F` | Lit wood panels, desks, benches |
| Light Wood | Sunlit Pine | `#A67C56` | Floor highlights, wood trims, crates |
| Masonry / Accent | Terracotta Brick | `#875A3D` | Roof tiles, ovens, chimneys, plant pots |
| Neutral Plaster | Warm Parchment | `#D1C9AB` | Interior plaster walls, stone highlights |
| Sheet Backdrop | Cream Canvas | `#F6F0DF` | Reference sheet backgrounds, linen/aprons |
| Foliage (Dark) | Forest Moss | `#596946` | Deep canopy leaves, shrubs, shaded vines |
| Foliage (Light) | Meadow Sage | `#7C9E82` | Sunlit grass, distant hills, climbing ivy |
| Sky & Sea | Coastal Cerulean | `#7EB7C9` | Clear daytime sky, harbor water |
| Cloud / Foam | Cloud Mist | `#D4D7C0` | Ghibli cumulus highlights, sea spray |

> **Tip**: Keep saturation slightly muted on large surfaces (walls, floors, stone) so warm light pools (lamps, ovens, CRT glow) and character outfits pop cleanly.

---

## 5. Isometric Cutaway Framing & Modular Architecture

- **Camera Angle**: Consistent 3/4 isometric / low-distortion orthographic cutaway (match the perspective of `01_company_office_cutaway.jpg`, `02_seaside_bakery_cafe.jpg`, and `07_isometric_props_architecture_sheet.jpg`).
- **Open Front Wall**: Cut away the viewer-facing wall and slice the roof plane cleanly so the cross-section thickness of brick/timber walls reads like a miniature diorama.
- **Layered Depth**: Frame scenes in 3 clear depth zones:
  1. **Foreground**: Low-contrast exterior path, fence, bushes, or porch steps leading the eye in.
  2. **Midground (Hero)**: Cutaway interior packed with interactive zones (workstations, oven, counter, mezzanine) and chibi characters.
  3. **Background**: Arched windows opening to sky/hills/ocean to establish atmosphere and prevent claustrophobia.
- **Modular Building Blocks** (from `07_isometric_props_architecture_sheet.jpg`): Build reusable snap-to-grid kits—timber posts and corner brackets, L-beams, stone floor tiles (2×2 and 1×1), arched windows, spiral staircases, crates, barrels, shelves, and hanging/potted greenery.

---

## 6. Three Lighting Moods

| Mood | Key Light | Fill / Ambient | Practical Lights | Atmosphere & Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Morning** | Soft warm-white sun shafts (`#FFF3D6`) angled through arched windows | Crisp cool sky fill (`#C9E4EE`) keeping shadows airy | Subtle or unlit lanterns; gentle steam wisps | Bright, productive interior cutaways (`01_company_office_cutaway.jpg`, `02_seaside_bakery_cafe.jpg`, `08_studio_cottage_exterior.jpg`) |
| **Golden Hour** | Low, saturated amber-gold directional sun (`#FFB86B`) casting long diagonal floor shadows | Soft violet-rose or dusty blue bounce fill | Ovens, windows, and hanging lanterns glow noticeably warmer | Nostalgic, cinematic transitions (ideal for `04_mountain_train_station_sunset.jpg`) |
| **Twilight** | Dim cool indigo-blue directional moonlight/sky (`#3B4C7A`) | Deep slate-blue ambient (`#26314F`) preserving silhouette clarity | Strong warm emission from iron lanterns, desk lamps, string lights, and hearth fires (`#FFCE6E`) | Cozy, magical contrast between cool exteriors and inviting warm interiors (ideal for `05_hilltop_library_observatory_twilight.jpg`) |

---

## 7. Blender / Ubuntu Workflow for Anti-Gravity

Recommended setup for reproducing this look in **Blender 4.x on Ubuntu**:

1. **Camera Setup**:
   - Use an **Orthographic** camera rotated to an isometric-style pitch (`X ≈ 54.7°–60°`, `Z ≈ 45°` or front-3/4 cutaway `X ≈ 65°`, `Z ≈ 25°–35°`).
   - Adjust **Orthographic Scale** to frame the entire diorama cutaway with breathing room around the silhouette.
2. **Dark-Brown Pixel Outlines**:
   - Use **Line Art (Grease Pencil)** or **Freestyle** with stroke color set to `#44352B` (never `#000000`), thickness `1.0–1.5 px` at target render resolution.
   - Alternatively, apply a **Solidify** modifier with flipped normals and an unlit `#44352B` emission material for real-time viewport previews and glTF export compatibility.
3. **Pixel-Art Shading & Crisp Filtering**:
   - Set all **Image Texture** nodes to **Closest** (nearest-neighbor) interpolation so textures never blur.
   - Build a simple toon shader: `Diffuse BSDF -> Shader to RGB -> ColorRamp (Constant, 2–3 stops)` driven by your sampled palette.
   - In **Render Properties -> Color Management**, set **View Transform** to **Standard** (instead of AgX/Filmic) so sampled HEX colors stay faithful.
4. **Crisp Low-Res / 16-Bit Compositing**:
   - Render at a clean integer divisor of 1080p (e.g., `480×270` or `640×360`) with **Film -> Filter Size = 0.01–0.5 px** (near-zero anti-aliasing), then upscale with nearest-neighbor for crisp 16-bit edges:
     ```bash
     # Upscale 3x with crisp nearest-neighbor pixels (ImageMagick on Ubuntu)
     convert render_480x270.png -filter point -resize 300% render_1440x810_pixel.png
     ```
   - Or add a **Scale -> Pixelate -> Scale** chain in Blender's Compositor.
5. **Ubuntu Automation & Export**:
   - Batch-render lighting mood collections (`Morning`, `GoldenHour`, `Twilight`) via CLI:
     ```bash
     blender --background scene.blend --python render_moods.py
     ```
   - Export modular props (`07_isometric_props_architecture_sheet.jpg` kit) with origin snapped to the bottom-center of each tile/asset in **glTF 2.0 (`.glb`)** format for engine integration.
