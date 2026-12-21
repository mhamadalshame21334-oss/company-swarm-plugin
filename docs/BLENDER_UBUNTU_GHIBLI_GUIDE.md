# Studio Ghibli-Inspired 16-Bit Pixel-Art Chibi Dioramas — Complete Ubuntu & Blender 4.x Technical Guide

A production-ready technical guide for building cozy, pastoral, 16-bit pixel-art chibi characters (1:2 ratio), companions (calico cat, owl), and isometric cutaway dioramas in **Blender 4.x on Ubuntu Linux**, grounded directly in your reference pack (`01` through `08` + `STYLE_GUIDE.md`).

> **Companion Automation Script**: Saved in the plugin repo at [blender_ghibli_pixel_setup.py](file:///home/antigravity/company-swarm-plugin/scripts/ubuntu_character_pipeline/blender_ghibli_pixel_setup.py) (also embedded in Section 5 below).

---

## Reference Pack Index (`assets/reference_pack/`)

| Sheet | Subject | Primary Use in Pipeline |
| :--- | :--- | :--- |
| `01_company_office_cutaway.jpg` | Two-story timber loft office, mezzanine, spiral stair, CRT desks, sofa, string lights, sleeping cat | Main HQ cutaway layout & morning sunbeam benchmark |
| `02_seaside_bakery_cafe.jpg` | Brick wood-fired oven, bread racks, pastry case, espresso bar, ocean terrace | Third-party creative/bakery cutaway & interior warm bounce |
| `03_treetop_greenhouse.jpg` | Arched glass-and-timber greenhouse, rope bridges, hanging ferns, potted herbs | Research/botany cutaway & lush foliage density target |
| `04_mountain_train_station_sunset.jpg` | Steaming emerald locomotive, timber awning, brass lanterns, travelers, cat | Golden-hour lighting & outdoor depth framing |
| `05_hilltop_library_observatory_twilight.jpg` | Cutaway stone observatory, curved library, brass telescope, iron stove, owl | Twilight contrast (cool indigo sky vs. warm glowing interior) |
| `06_chibi_character_turnaround_sheet.jpg` | Front/Side/Back turnarounds (`Office Worker`, `Baker`, `Botanist`), 4 expressions, cat & owl | Primary 1:2 character modeling guide + image-to-3D reference |
| `07_isometric_props_architecture_sheet.jpg` | Arched window, spiral stair, brick oven, bookshelf, CRT desk, bench, plants, lantern, tea set, modular beams/stones/crates/barrel | Modular snap-to-grid kit & AI mesh extraction sheet |
| `08_studio_cottage_exterior.jpg` | Half-timbered hillside cottage, terracotta roof, vines, mailbox, bicycle, Ghibli cumulus clouds | Exterior architecture, village sky & plugin logo source |

---

## 1. Ubuntu Setup & Performance

### 1.1 Installing Blender 4.x & Companion Tools

Choose **one** Blender install method on Ubuntu 22.04 / 24.04:

```bash
# Option A: Official Tarball (RECOMMENDED — fastest startup, full CUDA/HIP/Python control)
wget https://download.blender.org/release/Blender4.2/blender-4.2.5-linux-x64.tar.xz
tar -xf blender-4.2.5-linux-x64.tar.xz
sudo mv blender-4.2.5-linux-x64 /opt/blender
sudo ln -sf /opt/blender/blender /usr/local/bin/blender

# Option B: Snap (auto-updates, classic confinement needed for local files/GPU)
sudo snap install blender --classic

# Option C: Flatpak (sandboxed, reliable Mesa/Vulkan updates)
sudo apt-get update && sudo apt-get install -y flatpak
flatpak remote-add --if-not-exists flathub https://flathub.org/repo/flathub.org
flatpak install -y flathub org.blender.Blender
```

Install the **free/open-source companion tool stack**:

```bash
# Krita (painted palettes, sky backdrops, expression polish) + ImageMagick (crisp nearest-neighbor upscaling)
sudo apt-get install -y krita imagemagick python3-numpy python3-pil

# Pixel art sprites & face expression atlases: LibreSprite OR Pixelorama (Flatpak)
flatpak install -y flathub com.github.libresprite.LibreSprite
flatpak install -y flathub com.orama_interactive.Pixelorama

# Material Maker (procedural wood/brick/plaster/foliage stylized textures) & Dust3D & Godot 4
flatpak install -y flathub com.rodz.MaterialMaker
flatpak install -y flathub org.dust3d.Dust3D
flatpak install -y flathub org.godotengine.Godot
```

> **Optional: Build Aseprite from Source on Ubuntu** (free for personal compilation):
> ```bash
> sudo apt-get install -y g++ clang libc++-dev libc++abi-dev cmake ninja-build libx11-dev libxcursor-dev libxi-dev libgl1-mesa-dev libfontconfig1-dev
> git clone --recursive https://github.com/aseprite/aseprite.git ~/src/aseprite
> # Follow ~/src/aseprite/INSTALL.md with prebuilt Skia release, then ninja aseprite
> ```

### 1.2 GPU Acceleration & EEVEE Optimization on Linux

- **Cycles GPU Compute** (`Edit → Preferences → System → Cycles Render Devices`):
  - **NVIDIA**: install `nvidia-driver-550` (or newer) → enable **OptiX** (RTX) or **CUDA** (GTX).
  - **AMD**: enable **HIP** (install ROCm runtime if missing).
  - **Intel Arc**: enable **oneAPI**.
  - **Headless Ubuntu VM / CPU-only**: use `CYCLES` with `device='CPU'` and `use_denoising=True` (`OPENIMAGEDENOISE`) — never `BLENDER_EEVEE` without an X11/EGL display unless running via `xvfb-run`.
- **EEVEE Viewport & Render Performance**:
  - Enable `Shader Precision / High Quality Normals` only if needed; set **Render Samples = 16–32** (cel shading converges cleanly in far fewer samples than photorealism).
  - Keep **Shadow Cube Size = 1024 px** and **Cascade Size = 2048 px**; enable **Soft Shadows** only for Morning sunbeams.
  - Under `Render Properties → Color Management`: set **View Transform = `Standard`** and **Look = `None`**. (`AgX`/`Filmic` desaturate pastel Ghibli hex colors and shift `#44352B` outlines gray.)
  - Under `Render Properties → Film`: set **Filter Size = `0.01`–`0.25`** to disable blurry anti-aliasing for sharp pixel edges.

### 1.3 Essential Built-In Add-Ons & Workspace Layout

Enable in `Edit → Preferences → Add-ons`:
- **Node Wrangler** (`Ctrl+Shift+Click` to preview any cel-ramp stage; `Ctrl+T` for UV mapping nodes).
- **LoopTools** (turns selected vertices into clean circles for arched windows, round glasses, telescope lenses, and chibi eyes).
- **Rigify** (optional if you later expand beyond the lightweight 8-bone pose armature).

Recommended **3-pane Workspace**:
- Left (`30%`): **3D Viewport** locked to your Orthographic Camera (`Numpad 0`) in `Material Preview` / `Rendered` mode.
- Center (`45%`): **3D Viewport** in `Solid` / `Edit` mode (`Tab`) for modeling & posing.
- Right (`25%`, split top/bottom): **Outliner + Properties** on top, **Shader Editor / Compositor** on bottom.

### 1.4 Project Folder Structure

```text
ghibli_company_project/
├── references/            # 01..08 jpgs + STYLE_GUIDE.md
├── ai_blockouts/          # Raw Tripo 3D / Meshy / InstantMesh / Dust3D .glb imports
├── textures/
│   ├── pixel_faces/       # LibreSprite/Pixelorama expression atlases (64x64 Closest)
│   ├── palettes/          # Krita swatches (.gpl) matching STYLE_GUIDE.md hexes
│   └── materials/         # Material Maker seamless wood, terracotta, brick, meadow PNGs
├── blend/
│   ├── chars_chibi.blend  # Office Worker, Baker, Botanist + Calico Cat & Owl
│   ├── kit_props.blend    # Modular snaps from sheet 07 (origin at bottom-center)
│   └── scene_campus.blend # Master cutaway scenes (Mood_Morning, Mood_GoldenHour, Mood_Twilight)
├── exports/
│   ├── renders/           # Base 480x270 / 640x360 PNGs + nearest-neighbor 3x upscales
│   ├── sprites/           # Transparent turnaround & animation sprite sheets
│   └── glb/               # Clean glTF 2.0 assets for Three.js or Godot 4
└── scripts/
    └── blender_ghibli_pixel_setup.py
```

---

## 2. Fast Blockout with Tripo 3D, Meshy & Free Alternatives

### 2.1 Which Reference Sheets to Feed (Crop First!)

Never feed a crowded multi-prop sheet into an image-to-3D model at once — crop **one isolated asset** on a clean `#F6F0DF` cream background using Krita or ImageMagick:

```bash
# Example: crop the brick oven or spiral staircase cleanly from 07_isometric_props_architecture_sheet.jpg
convert 07_isometric_props_architecture_sheet.jpg -crop 320x340+650+20 +repage ai_blockouts/ref_brick_oven.png
convert 06_chibi_character_turnaround_sheet.jpg -crop 240x250+320+70 +repage ai_blockouts/ref_worker_front.png
```

| Tool | Cost / Ubuntu Support | Best Inputs from Your Pack |
| :--- | :--- | :--- |
| **Tripo 3D** | Freemium web | Cropped hero props from `07`: brick oven, spiral staircase, vintage CRT desk, ornate lantern |
| **Meshy** | Freemium web | Complex curved props from `04`/`05`: emerald steam locomotive, brass telescope & gears |
| **InstantMesh** | Free / open-source (local GPU) | Single-image front-view prop blockouts (`07` potted monstera, flower box, tea set) |
| **Hunyuan3D 2.x** | Free / open-source (local GPU) | Multi-view turnarounds (crop Front/Side/Back from `06` for quick volume proportions) |
| **Dust3D** | Free / native Flatpak on Ubuntu | **Best free organic base meshes**: calico cat, owl, tree roots, teapot, hats, chibi torsos |

### 2.2 AI Mesh vs. Hand-Modeled from Scratch

- **USE AI Image-to-3D for**: High-silhouette hero props with tedious geometry — the **brick wood-fired oven** (`02`/`07`), **spiral staircase** (`01`/`07`), **emerald steam locomotive** (`04`), **brass telescope gears** (`05`), and **wooden garden bicycle** (`08`).
- **MODEL CLEANLY FROM SCRATCH for**:
  - **Modular architectural shells** (`01`–`05`, `08`) — crisp right angles, exact grid snaps, clean cutaway faces.
  - **1:2 Chibi characters** (`06`) — AI meshes create fused armpits, lumpy bangs, and broken face topology that cannot animate or swap pixel expressions cleanly.

### 2.3 Importing & Cleaning Generated `.glb` / `.fbx` Meshes

1. Import via `File → Import → glTF 2.0 (.glb/.gltf)`. Reset scale & origin: `Alt+G`, `Alt+R`, `Ctrl+A → All Transforms`.
2. **Strip muddy baked PBR textures** before NPR shading:
   - Open `Shader Editor`, select and delete noisy baked `Normal`, `Roughness`, `Metallic`, and photo-shaded `Base Color` nodes so our clean cel shader drives the surface instead.
3. **Remesh & Simplify Topology**:
   - **Fastest (hard props)**: Add modifier `Decimate` (`Collapse`, Ratio `0.25–0.45`) → `Ctrl+A` to apply.
   - **Watertight stylized organic (oven/pots/critters)**: `Modifier → Remesh → Voxel` (`Voxel Size = 0.03–0.05 m`) → apply → `Object Data Properties → Remesh → QuadriFlow Remesh` (`Target Faces = 1500–3500`, `Preserve Sharp` unchecked).
   - **Smooth normals**: Right-click → `Shade Smooth` (Blender 4.1+: add modifier `Smooth by Angle` at `35°`; Blender 4.0: `Object Data → Normals → Auto Smooth 35°`).

---

## 3. Modeling the Cutaway Environment & Chibi Characters

### 3.1 Cutaway Architectural Shell (`01`–`05`, `08`)

Match the diorama readability of `01_company_office_cutaway.jpg`, `02_seaside_bakery_cafe.jpg`, and `07_isometric_props_architecture_sheet.jpg`:

1. **Thick Cutaway Slab & Open Front**:
   - Start with `Shift+A → Mesh → Cube` (`S` to scale to building footprint, e.g., `10 × 7 × 0.4 m` floor slab).
   - Extrude (`E`) the **back wall** and **two side walls** upward (`3.2–4.2 m`), leaving the viewer-facing wall completely removed. Give exposed cutaway wall ends real thickness (`0.35–0.45 m`) textured in **Terracotta Brick** (`#875A3D`) or stone so it reads like a physical miniature.
2. **Imperfect Hand-Crafted Beams & Planks**:
   - Add vertical timber posts (`#563E30`) and diagonal corner brackets (`07` kit).
   - Select edges in `Edit Mode` (`Tab`, `2`) → `Ctrl+B` (**Bevel**, `Width = 0.02–0.04 m`, `Segments = 2`).
   - Add subtle hand-crafted warp: `Subdivide` long beams with `Ctrl+R` (2–3 cuts), select random mid-verts, and nudge `0.015 m` with Proportional Editing (`O`).
3. **Arched Windows & Curved Roofs**:
   - Start with a `Cube`, cut vertical edge loops (`Ctrl+R`), select the top arch edges, use **LoopTools → Circle** (or `Mesh → Transform → To Sphere` + `Shift+Alt+S`) to carve graceful arches (`01`, `03`, `07`). Inset (`I`) mullions with `#754D37` walnut framing.
   - Roofs: `Array` staggered terracotta tile slabs (`#875A3D`) along a curve or pitch, slicing the front edge cleanly at the cutaway plane.
4. **Modular Props (`07`) & Lush Foliage Clusters**:
   - Snap every modular prop's **Origin to Bottom-Center** (`Shift+S → Cursor to Selected` on bottom face, then `Object → Set Origin → Origin to 3D Cursor`) so placing desks, crates, barrels, CRT monitors, bookshelves, and flower pots sits flush with zero floating.
   - **Lush Foliage (Monstera, Hanging Ferns, Ivy)**:
     - Model a 3-card curved leaf cluster (`Plane`, `Ctrl+R`, bend softly with `G` + `O`), paint crisp scalloped leaf shapes on a `64×64` transparent PNG in LibreSprite/Pixelorama with `#596946` Forest Moss & `#7C9E82` Meadow Sage, set interpolation to **Closest**, and scatter onto pots/beams using `Shift+D` or Geometry Nodes.

### 3.2 Modeling 1:2 Chibi Characters (`06_chibi_character_turnaround_sheet.jpg`)

Load `06_chibi_character_turnaround_sheet.jpg` as a Reference Image (`Shift+A → Image → Reference`) aligned cleanly to Front (`Numpad 1`), Side (`Numpad 3`), and Back:

- **Target Height & Proportions (`~1.24 m` total)**:
  - **Head (`50%` of height, `0.62 m → 1.20 m`)**: Start from a UV Sphere (`24 × 16`), gently flatten the front face, widen cheeks slightly around mid-lower height, and taper softly to a rounded chin.
  - **Torso (`25%`, `0.33 m → 0.62 m`)**: Soft pear/bell-shaped cylinder loft with sloped cozy shoulders.
  - **Stubby Limbs (`25%`)**: Rounded tapered sleeves ending in soft mitten hands + thumb nub (ideal for holding rolling pins, coffee cups, or watering cans); short sturdy trousers ending in chunky rounded boots with `#44352B` soles.
- **Hair Clumps**: Build 5–7 chunky tapered curved locks (`Shift+A → Curve → Bezier` with Bevel Depth + Taper object, or lofted tubes) — convert to mesh (`Alt+C` / `Object → Convert → Mesh`) once silhouette reads clearly at `480×270`.
- **Layered Clothing Shells**:
  - Duplicate torso faces (`Shift+D`), separate (`P → Selection`), push outward with `Alt+S` (`0.015–0.025 m`), and solidify slightly for **aprons** (`Baker`), **denim overalls** (`Botanist`), **knit vests** (`Office Worker`), **scarves**, and **wide-brimmed straw hats**.
- **Swappable 2D Pixel-Art Face Expressions**:
  - Create a `256×64` (4 tiles of `64×64`) horizontal sprite sheet in **LibreSprite / Pixelorama** containing: `Happy`, `Focused`, `Surprised`, `Sleepy` (matching `06`).
  - Place a curved **face card** flush against the head (`Shrinkwrap` modifier, `Offset = 0.004 m`, `Wrap Method = Project`), set `Image Texture` to **`Closest`**, and animate the `Mapping` node `Location X` (`0.00`, `0.25`, `0.50`, `0.75`) with **Constant** keyframes to snap expressions cleanly!
  - *(For 3D glTF/Three.js rigs where crisp zoom clarity is needed, sculptural flush espresso eyes with bright catchlight dots + arched brows + blush patches also work seamlessly at all camera distances.)*
- **Animal Companions (`30–40%` character height)**:
  - Model a curled **calico cat** (`#F6F0DF`, ginger, `#563E30` patches) and round **owl** (`#754D37` + `#F6F0DF` belly) using simple subdivided spheres + pinched ear cones + curved tail tube.

### 3.3 Lightweight 8-Bone Pose Armature

Press `Shift+A → Armature → Single Bone` and extrude (`E`) in Edit Mode (`Tab`):

1. `Root` (floor center `0,0,0`)
2. `Hips` (`Root`) — center of mass / sitting drop
3. `Spine` (`Hips`) — breathing, lean, carrying stack of books
4. `Head` (`Spine`) — tilt, look at monitor / teammate / sky
5. `ArmL` / `ArmR` (`Spine`) — typing, misting plants, waving, holding coffee cup
6. `LegL` / `LegR` (`Hips`) — walk stride, seated `-86°` bend

Bind mesh via `Select Mesh → Shift+Select Armature → Ctrl+P → With Automatic Weights` (or assign rigid vertex groups per body segment so clothes keep zero clipping), then author clean looping NLA poses (`Idle`, `Walk`, `SitTyping`, `Thinking`, `WhiteboardPoint`, `SipCoffee`, `WaveTalk`).

### 3.4 Isometric / Low-FOV Cutaway Camera

- Press `Shift+A → Camera`, open `Data Properties → Lens`:
  - **True Isometric Diorama (`07` style)**: `Type = Orthographic`, `Rotation = (54.736°, 0°, 45°)`, `Orthographic Scale = 10–14`.
  - **3/4 Cutaway Room (`01`, `02`, `03`, `05` style)**: `Type = Orthographic` (or `Perspective` with `Focal Length = 85–120 mm` for subtle cozy depth), `Rotation = (62°–66°, 0°, 22°–35°)`.

---

## 4. Ghibli Toon + Pixel-Art Shading & Rendering

### 4.1 Warm NPR / Cel Shader in EEVEE

Wire this node tree inside `Shader Editor` (with **View Transform = `Standard`**):

```text
[Diffuse BSDF] (Color: #FFFFFF)
      │
      ▼
[Shader to RGB]
      │
      ▼
[ColorRamp] (Interpolation: CONSTANT)
   ├── Stop 0.00 → Cool/Warm Shadow Tone (e.g., #4B3A3E or #563E30)
   ├── Stop 0.34 → Base Midtone (from STYLE_GUIDE.md / Krita / Material Maker texture)
   └── Stop 0.76 → Sunlit Rim Highlight (e.g., Base * 1.18 warmed toward #FFF3D6)
      │
      ▼
[Mix Color (Multiply)] ◄── [Optional Seamless Pixel Texture (Closest)]
      │
      ▼
[Material Output → Surface]
```

**Canonical Sampled Palette (`STYLE_GUIDE.md`)**:

| Role | Name | Hex | Role | Name | Hex |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Primary Ink | Espresso Outline | `#44352B` | Masonry | Terracotta Brick | `#875A3D` |
| Exterior Ink | Deep Umber | `#4E4332` | Plaster | Warm Parchment | `#D1C9AB` |
| Dark Timber | Roasted Oak | `#563E30` | Backdrop | Cream Canvas | `#F6F0DF` |
| Mid Timber | Warm Walnut | `#754D37` | Foliage Dark | Forest Moss | `#596946` |
| Warm Wood | Honey Cedar | `#835B3F` | Foliage Light | Meadow Sage | `#7C9E82` |
| Light Wood | Sunlit Pine | `#A67C56` | Sky / Sea / Cloud | Cerulean / Mist | `#7EB7C9` / `#D4D7C0` |

> **Warm-vs-Cool Shadow Rule**: Never darken shadows purely toward black! Shift wood/plaster shadows subtly toward **warm plum-umber** (`#4E3A36`) in Morning/Golden Hour, and toward **slate-indigo** (`#26314F`) in Twilight (`05`).

### 4.2 Dark-Brown Outlines (`#44352B`, Never Pure Black!)

- **Method A — Inverted Hull (`Solidify` Modifier, BEST for real-time viewport + glTF `.glb` export)**:
  1. Add a material slot named `Outline_Espresso_44352B`: **Emission** (`#44352B`, Strength `1.0`) → Material Output. Enable **`Backface Culling`** in Material Settings (and in Cycles, mix `Geometry → Backfacing` with `Transparent BSDF`).
  2. Add `Solidify` modifier on the mesh: `Thickness = 0.014–0.020`, `Offset = 1.0`, check **`Flip Normals`**, uncheck `Fill Rim`, set **`Material Offset`** to the outline slot index.
- **Method B — Grease Pencil Line Art (BEST for crisp 2D-style cutaway stills & interior plank seams)**:
  1. `Shift+A → Grease Pencil → Scene Line Art` (select your scene collection).
  2. Color: `#44352B` for outer **Contour / Silhouette**, `#754D37` (thinner `0.6 px`) for **Crease / Intersection** lines so floor planks stay readable without muddying!

### 4.3 Crisp 16-Bit Pixel-Art Look, Dithering & Nearest-Neighbor Upscaling

1. **Base Integer Resolution**: Render at `480×270` (`1/4` of 1080p) or `640×360` (`1/3` of 1080p) with `Film → Filter Size = 0.01`.
2. **Texture Filtering**: Switch **every** `Image Texture` node from `Linear` to **`Closest`**.
3. **Compositor Pixelate + Subtle Quantization**:
   - `Render Layers → Scale (Relative 0.333) → Pixelate → Scale (Relative 3.0) → Posterize (Steps: 24) → Composite`.
4. **Subtle Bayer Ordered Dithering & Clean Upscaling (Ubuntu CLI)**:
   ```bash
   # Apply crisp 4x4 Bayer ordered dithering (palette-safe 32 levels) + exact 3x nearest-neighbor upscale
   convert render_480x270.png -ordered-dither o4x4,24 -filter point -resize 300% render_1440x810_16bit.png
   ```

---

## 5. Lighting, Atmosphere & Export

### 5.1 Three Canonical Lighting Moods

| Mood | Sun / Key Light | Sky Fill / Ambient | Practical Lights | Reference Match |
| :--- | :--- | :--- | :--- | :--- |
| **Morning** | `Sun`, `#FFF3D6`, Energy `3.2`, Pitch `48°`, Angle `4.5°` (soft sunbeams) | `Area` / World `#C9E4EE`, airy shadows | Subtle lanterns, soft tea/coffee steam wisps | `01`, `02`, `03`, `08` |
| **Golden Hour** | `Sun`, `#FFB86B`, Energy `3.8`, Pitch `72°` (long diagonal floor shadows) | Violet-rose bounce `#9B86B3` | Glowing train/oven lanterns `#FFB04E` | `04` |
| **Twilight** | `Sun` (Moon), `#3B4C7A`, Energy `1.1` | Deep slate ambient `#26314F` | Strong warm emission `#FFCE6E` on iron lanterns, string lights, hearth stove | `05` |

### 5.2 Atmosphere Flourishes
- **God-Rays / Sunbeams**: Thin tapered planes at `45°` across arched windows using `Additive / Transparent` `#FFF3D6` (`Alpha 0.08–0.12`).
- **Steam & Smoke**: Soft rounded puff spheres rising slowly from teacups (`01`), wood-fired brick ovens (`02`), locomotives (`04`), and stone chimneys (`08`).

### 5.3 Exporting Stills, Turnarounds, Sprite Sheets & Godot 4 Import

- **Batch-Render All 3 Moods (Headless CLI)**:
  ```bash
  blender --background blend/scene_campus.blend --python scripts/blender_ghibli_pixel_setup.py --render-frame 1
  ```
- **Transparent Sprite Sheets (`06` turnarounds)**: Enable `Render → Film → Transparent`, render 8 angles (`45°` Z steps) at `128×128` (`Filter Size = 0.01`), then stitch with ImageMagick:
  ```bash
  montage sprite_*.png -tile 8x1 -geometry 128x128+0+0 -background none chibi_turnaround_sheet.png
  ```
- **glTF 2.0 (`.glb`) for Godot 4 or Three.js**: `File → Export → glTF 2.0`, check **`Apply Modifiers`**, **`Export Skins`**, **`Export Animations (NLA Tracks)`**, and **`+Y Up`**.
- **Godot 4 Pixel-Art Viewport Setup**:
  1. `Project Settings → Display → Window → Size`: `Viewport Width = 480`, `Viewport Height = 270`, `Window Width Override = 1440`, `Window Height Override = 810`.
  2. `Stretch → Mode = canvas_items` (or `viewport`), `Aspect = keep`, `Scale Mode = integer`.
  3. `Rendering → Textures → Canvas Textures → Default Texture Filter = Nearest`.
  4. On imported `.glb` materials, disable Mipmaps and set `Sampling = Nearest` so textures stay razor crisp!

### 5.4 Runnable Blender Automation Script (`bpy`)

Save and run via `blender --background scene.blend --python blender_ghibli_pixel_setup.py` (already bundled at [blender_ghibli_pixel_setup.py](file:///home/antigravity/company-swarm-plugin/scripts/ubuntu_character_pipeline/blender_ghibli_pixel_setup.py)):

```python
import math, bpy

def hex_to_linear(hex_str):
    h = hex_str.lstrip("#")
    srgb = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4 for c in srgb) + (1.0,)

scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y = 480, 270
scene.render.filter_size = 0.01
scene.view_settings.view_transform = "Standard"

# Set all image textures to Nearest-Neighbor ("Closest")
for mat in bpy.data.materials:
    if mat.use_nodes:
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE":
                node.interpolation = "Closest"

# Orthographic 3/4 isometric cutaway camera
cam_data = bpy.data.cameras.new("Diorama_Ortho_Cam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 11.5
cam = bpy.data.objects.new("Diorama_Ortho_Cam", cam_data)
scene.collection.objects.link(cam)
cam.rotation_euler = (math.radians(56), 0.0, math.radians(34))
cam.location = (9.5, -13.5, 11.2)
scene.camera = cam

# Compositor: Scale down -> Pixelate -> Scale up -> gentle Posterize
scene.use_nodes = True
nt = scene.node_tree
nt.nodes.clear()
rl = nt.nodes.new("CompositorNodeRLayers")
dn = nt.nodes.new("CompositorNodeScale"); dn.space = "RELATIVE"; dn.inputs["X"].default_value = dn.inputs["Y"].default_value = 0.3333
px = nt.nodes.new("CompositorNodePixelate")
up = nt.nodes.new("CompositorNodeScale"); up.space = "RELATIVE"; up.inputs["X"].default_value = up.inputs["Y"].default_value = 3.0
pz = nt.nodes.new("CompositorNodePosterize"); pz.inputs["Steps"].default_value = 24
cp = nt.nodes.new("CompositorNodeComposite")
nt.links.new(rl.outputs["Image"], dn.inputs["Image"])
nt.links.new(dn.outputs["Image"], px.inputs["Color"])
nt.links.new(px.outputs["Color"], up.inputs["Image"])
nt.links.new(up.outputs["Image"], pz.inputs["Image"])
nt.links.new(pz.outputs["Image"], cp.inputs["Image"])
```
