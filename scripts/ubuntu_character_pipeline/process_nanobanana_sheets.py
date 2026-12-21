#!/usr/bin/env python3
"""
Ubuntu Python 3.12 + Pillow Studio Ghibli Cel-Shaded Art Processor.

Stages:
  --uv         Generates 512x512 painterly hand-drawn Studio Ghibli UV texture atlases
               into public/assets/textures/<role>_uv.png for all 11 character roles.
               Samples assets/nanobanana/<role>.png when provided.
  --portraits  Composites crisp illustrated 256x256 bust portraits with warm parchment
               vignette wash & sepia ink border into public/assets/portraits/<role>.png
               and assets/logo.png.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
RAW_DIR = REPO_ROOT / "assets" / "nanobanana"
TEX_DIR = REPO_ROOT / "public" / "assets" / "textures"
PORTRAIT_DIR = REPO_ROOT / "public" / "assets" / "portraits"
PALETTE_JSON = SCRIPT_DIR / "character_palettes.json"
LOGO_OUT = REPO_ROOT / "assets" / "logo.png"

RGB = Tuple[int, int, int]

DEFAULT_ROLES: Dict[str, Dict] = {
    "pm": {
        "display_name": "Elena",
        "title": "Product Manager",
        "skin": [242, 206, 178],
        "hair": [92, 58, 40],
        "primary": [214, 142, 62],     # Warm ochre-amber linen blazer
        "secondary": [248, 240, 224],  # Soft cream blouse
        "pants": [78, 72, 68],
        "shoes": [94, 62, 42],
        "accent": [64, 152, 168],      # Brass/teal roadmap tablet
        "dark_trim": [68, 46, 36],     # Sepia ink
        "prop_light": [242, 236, 220],
        "eyes": [52, 42, 38],
        "glasses": False,
        "visor": False,
        "style": "blazer",
    },
    "po": {
        "display_name": "Maya",
        "title": "Product Owner",
        "skin": [224, 180, 148],
        "hair": [142, 72, 48],         # Warm auburn
        "primary": [68, 134, 96],      # Sage-emerald knit cardigan
        "secondary": [248, 244, 232],
        "pants": [74, 78, 72],
        "shoes": [108, 72, 50],
        "accent": [224, 168, 68],      # Warm gold sprint pin
        "dark_trim": [48, 74, 58],
        "prop_light": [196, 156, 108], # Wooden sketchbook clipboard
        "eyes": [46, 40, 36],
        "glasses": False,
        "visor": False,
        "style": "cardigan",
    },
    "architect": {
        "display_name": "Marcus",
        "title": "Tech Lead / Architect",
        "skin": [234, 198, 168],
        "hair": [84, 84, 90],          # Soft silver-slate
        "primary": [74, 84, 98],       # Warm slate-charcoal turtleneck
        "secondary": [108, 118, 132],
        "pants": [58, 62, 70],
        "shoes": [66, 52, 42],
        "accent": [72, 178, 196],      # Blueprint teal pin
        "dark_trim": [186, 146, 76],   # Thin round brass glasses
        "prop_light": [222, 238, 244],
        "eyes": [40, 52, 66],
        "glasses": True,
        "visor": False,
        "style": "turtleneck",
    },
    "designer": {
        "display_name": "Sora",
        "title": "UI/UX Designer",
        "skin": [246, 214, 190],
        "hair": [52, 44, 52],
        "primary": [206, 98, 76],      # Terracotta coral jacket
        "secondary": [246, 238, 224],
        "pants": [82, 86, 98],
        "shoes": [236, 228, 212],
        "accent": [238, 192, 92],
        "dark_trim": [66, 52, 54],     # Charcoal wool beret
        "prop_light": [216, 184, 142], # Wooden stylus
        "eyes": [52, 40, 48],
        "glasses": False,
        "visor": False,
        "style": "jacket",
    },
    "frontend-dev": {
        "display_name": "Leo",
        "title": "Frontend Developer",
        "skin": [232, 188, 156],
        "hair": [78, 52, 38],
        "primary": [58, 138, 142],     # Dusty teal linen hoodie
        "secondary": [240, 236, 224],
        "pants": [72, 84, 102],
        "shoes": [234, 228, 214],
        "accent": [128, 206, 186],
        "dark_trim": [136, 92, 58],    # Warm tan leather headphones
        "prop_light": [168, 218, 226],
        "eyes": [44, 48, 52],
        "glasses": False,
        "visor": False,
        "style": "hoodie",
    },
    "backend-dev": {
        "display_name": "Devon",
        "title": "Backend Developer",
        "skin": [188, 138, 104],
        "hair": [48, 38, 32],
        "primary": [74, 104, 142],     # Dusty indigo rolled shirt
        "secondary": [236, 234, 226],
        "pants": [64, 64, 70],
        "shoes": [86, 62, 44],
        "accent": [228, 154, 68],
        "dark_trim": [52, 64, 84],
        "prop_light": [242, 232, 214], # Ceramic teacup
        "eyes": [38, 36, 36],
        "glasses": False,
        "visor": False,
        "style": "shirt",
    },
    "worker": {
        "display_name": "Sam",
        "title": "General Worker",
        "skin": [236, 198, 166],
        "hair": [112, 74, 46],
        "primary": [136, 142, 74],     # Olive-moss canvas vest
        "secondary": [238, 230, 212],
        "pants": [96, 84, 68],
        "shoes": [84, 60, 42],
        "accent": [216, 168, 72],
        "dark_trim": [78, 72, 46],
        "prop_light": [212, 206, 192],
        "eyes": [46, 44, 38],
        "glasses": False,
        "visor": False,
        "style": "vest",
    },
    "qa-verifier": {
        "display_name": "Nora",
        "title": "QA Verifier",
        "skin": [228, 188, 160],
        "hair": [56, 48, 56],
        "primary": [146, 160, 166],    # Cream-slate studio coat
        "secondary": [248, 244, 234],
        "pants": [68, 74, 82],
        "shoes": [62, 54, 48],
        "accent": [62, 168, 108],      # Emerald leaf badge
        "dark_trim": [226, 158, 58],   # Amber diagnostic brow visor
        "prop_light": [182, 232, 194],
        "eyes": [40, 48, 52],
        "glasses": False,
        "visor": True,
        "style": "labcoat",
    },
    "overflow-dev": {
        "display_name": "Ponyo-Dev",
        "title": "Swarm Developer",
        "skin": [240, 204, 178],
        "hair": [68, 74, 92],
        "primary": [78, 146, 186],     # Soft sky-blue knit pullover
        "secondary": [246, 244, 236],
        "pants": [68, 76, 92],
        "shoes": [232, 226, 214],
        "accent": [242, 198, 108],
        "dark_trim": [58, 86, 112],
        "prop_light": [216, 236, 248],
        "eyes": [40, 52, 68],
        "glasses": False,
        "visor": False,
        "style": "hoodie",
    },
    "agency-creative": {
        "display_name": "Kiki",
        "title": "Agency Creative Director",
        "skin": [244, 212, 186],
        "hair": [96, 56, 44],
        "primary": [108, 146, 108],    # Sage linen painter smock
        "secondary": [206, 96, 74],    # Terracotta scarf
        "pants": [78, 74, 68],
        "shoes": [112, 74, 48],
        "accent": [244, 198, 106],     # Palette ochre
        "dark_trim": [228, 216, 194],  # Cream beret
        "prop_light": [236, 222, 194], # Watercolor board
        "eyes": [48, 42, 38],
        "glasses": False,
        "visor": False,
        "style": "smock",
    },
    "specialist": {
        "display_name": "Haku",
        "title": "Atelier Specialist",
        "skin": [236, 200, 172],
        "hair": [58, 66, 76],
        "primary": [66, 96, 128],      # Indigo-teal atelier coat
        "secondary": [224, 168, 74],   # Ochre scarf
        "pants": [64, 62, 66],
        "shoes": [92, 64, 44],
        "accent": [236, 182, 78],      # Brass compass pin
        "dark_trim": [128, 86, 50],    # Leather satchel strap
        "prop_light": [244, 236, 218],
        "eyes": [38, 52, 62],
        "glasses": False,
        "visor": False,
        "style": "coat",
    },
}


def clamp(v: float) -> int:
    return max(0, min(255, int(round(v))))


def shade(color: List[int] | RGB, factor: float) -> RGB:
    return (clamp(color[0] * factor), clamp(color[1] * factor), clamp(color[2] * factor))


def blend(c1: RGB, c2: RGB, t: float) -> RGB:
    return (
        clamp(c1[0] * (1 - t) + c2[0] * t),
        clamp(c1[1] * (1 - t) + c2[1] * t),
        clamp(c1[2] * (1 - t) + c2[2] * t),
    )


def sample_nanobanana_accent(img_path: Path, fallback_primary: List[int]) -> List[int]:
    try:
        im = Image.open(img_path).convert("RGB")
        w, h = im.size
        crop = im.crop((int(w * 0.30), int(h * 0.62), int(w * 0.70), int(h * 0.90)))
        small = crop.resize((16, 16), Image.Resampling.BILINEAR)
        pixels = list(small.getdata())
        filtered = [p for p in pixels if abs(p[0] - 238) + abs(p[1] - 229) + abs(p[2] - 208) > 42]
        if len(filtered) >= 12:
            q = Image.new("RGB", (len(filtered), 1))
            q.putdata(filtered)
            pal = q.quantize(colors=4, method=Image.Quantize.MEDIANCUT)
            counts = sorted(pal.getcolors() or [], reverse=True)
            if counts:
                palette = pal.getpalette()
                idx = counts[0][1]
                return [palette[idx * 3], palette[idx * 3 + 1], palette[idx * 3 + 2]]
    except Exception:
        pass
    return fallback_primary


def fill_tile(draw: ImageDraw.ImageDraw, col: int, row: int, color: RGB) -> Tuple[int, int]:
    x0, y0 = col * 128, row * 128
    draw.rectangle([x0, y0, x0 + 127, y0 + 127], fill=color)
    return x0, y0


def draw_soft_wash(img: Image.Image, x0: int, y0: int, base: RGB, dark: RGB, light: RGB) -> None:
    """Apply subtle painterly vertical gouache gradient across a 128x128 tile."""
    d = ImageDraw.Draw(img)
    for y in range(128):
        t = y / 127.0
        col = blend(light, base, t * 1.4) if t < 0.5 else blend(base, dark, (t - 0.5) * 1.3)
        d.line([(x0, y0 + y), (x0 + 127, y0 + y)], fill=col)


def generate_uv_atlas(role: str, cfg: Dict) -> Path:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (512, 512), (242, 232, 212))
    d = ImageDraw.Draw(img)

    skin = tuple(cfg["skin"])
    skin_d = shade(skin, 0.88)
    skin_l = shade(skin, 1.04)
    blush = blend(skin, (230, 118, 108), 0.36)
    ink = (72, 52, 42)
    hair = tuple(cfg["hair"])
    hair_d = shade(hair, 0.78)
    hair_l = shade(hair, 1.24)
    pri = tuple(cfg["primary"])
    pri_d = shade(pri, 0.80)
    pri_l = shade(pri, 1.14)
    sec = tuple(cfg["secondary"])
    sec_d = shade(sec, 0.88)
    pants = tuple(cfg["pants"])
    pants_d = shade(pants, 0.80)
    shoes = tuple(cfg["shoes"])
    accent = tuple(cfg["accent"])
    accent_l = shade(accent, 1.20)
    trim = tuple(cfg["dark_trim"])
    prop_l = tuple(cfg["prop_light"])
    eyes = tuple(cfg["eyes"])
    white = (252, 250, 246)

    # (0, 0) face_front — Soft Studio Ghibli hand-drawn anime face!
    x0, y0 = fill_tile(d, 0, 0, skin)
    draw_soft_wash(img, x0, y0, skin, skin_d, skin_l)
    # Soft bangs sweep across top
    d.pieslice([x0 - 16, y0 - 28, x0 + 144, y0 + 52], 0, 180, fill=hair)
    for sx in range(6, 122, 18):
        d.polygon([(x0 + sx, y0 + 16), (x0 + sx + 14, y0 + 16), (x0 + sx + 4, y0 + 36)], fill=hair)
    d.arc([x0 + 16, y0 + 6, x0 + 112, y0 + 28], 180, 355, fill=hair_l, width=3)

    # Rosy watercolor blush cheeks
    d.ellipse([x0 + 16, y0 + 76, x0 + 38, y0 + 92], fill=blush)
    d.ellipse([x0 + 90, y0 + 76, x0 + 112, y0 + 92], fill=blush)

    # Soft eyebrows
    d.arc([x0 + 24, y0 + 42, x0 + 50, y0 + 54], 195, 345, fill=hair_d, width=3)
    d.arc([x0 + 78, y0 + 42, x0 + 104, y0 + 54], 195, 345, fill=hair_d, width=3)

    # Expressive Ghibli rounded eyes with crisp sepia lash & twin catchlights
    for ex in (38, 90):
        d.ellipse([x0 + ex - 13, y0 + 52, x0 + ex + 13, y0 + 80], fill=white, outline=ink, width=2)
        d.ellipse([x0 + ex - 9, y0 + 55, x0 + ex + 9, y0 + 78], fill=eyes)
        d.ellipse([x0 + ex - 5, y0 + 61, x0 + ex + 5, y0 + 72], fill=shade(eyes, 0.55))
        d.ellipse([x0 + ex - 6, y0 + 57, x0 + ex - 1, y0 + 62], fill=white)
        d.ellipse([x0 + ex + 3, y0 + 69, x0 + ex + 6, y0 + 72], fill=(235, 240, 246))
        d.arc([x0 + ex - 14, y0 + 50, x0 + ex + 14, y0 + 68], 185, 355, fill=ink, width=4)

    # Delicate tiny nose shadow + warm smile
    d.arc([x0 + 60, y0 + 78, x0 + 68, y0 + 88], 20, 160, fill=shade(skin, 0.72), width=2)
    d.arc([x0 + 48, y0 + 84, x0 + 80, y0 + 104], 15, 165, fill=ink, width=3)

    # Thin painted glasses accent if architect
    if cfg.get("glasses"):
        d.ellipse([x0 + 18, y0 + 46, x0 + 56, y0 + 84], outline=trim, width=4)
        d.ellipse([x0 + 72, y0 + 46, x0 + 110, y0 + 84], outline=trim, width=4)
        d.line([(x0 + 56, y0 + 64), (x0 + 72, y0 + 64)], fill=trim, width=3)

    # (1, 0) head_side
    x0, y0 = fill_tile(d, 1, 0, skin)
    draw_soft_wash(img, x0, y0, skin, skin_d, skin_l)
    d.polygon([(x0, y0), (x0 + 128, y0), (x0 + 128, y0 + 128), (x0 + 88, y0 + 128), (x0 + 76, y0 + 64), (x0, y0 + 30)], fill=hair)
    d.ellipse([x0 + 56, y0 + 64, x0 + 76, y0 + 86], fill=skin_d, outline=shade(skin, 0.78), width=2)

    # (2, 0) hair_top — painted hair strand sweeps
    x0, y0 = fill_tile(d, 2, 0, hair)
    draw_soft_wash(img, x0, y0, hair, hair_d, hair_l)
    for sy in range(12, 120, 16):
        d.arc([x0 - 10, y0 + sy - 12, x0 + 138, y0 + sy + 18], 10, 170, fill=hair_l if (sy // 16) % 2 == 0 else hair_d, width=3)

    # (3, 0) hair_back
    x0, y0 = fill_tile(d, 3, 0, hair)
    draw_soft_wash(img, x0, y0, hair, hair_d, hair_l)
    d.rectangle([x0, y0 + 106, x0 + 128, y0 + 128], fill=skin_d)
    for sx in range(8, 124, 18):
        d.line([(x0 + sx, y0 + 8), (x0 + sx + 2, y0 + 106)], fill=hair_d, width=2)

    # (0, 1) torso_front — tailored painterly outfits with sepia ink lines
    style = cfg.get("style", "hoodie")
    x0, y0 = fill_tile(d, 0, 1, pri)
    draw_soft_wash(img, x0, y0, pri, pri_d, pri_l)

    if style in ("blazer", "cardigan", "labcoat", "jacket"):
        # V-neck inner shirt + crisp lapels + buttons
        d.polygon([(x0 + 38, y0), (x0 + 90, y0), (x0 + 64, y0 + 58)], fill=sec, outline=ink)
        d.line([(x0 + 38, y0), (x0 + 64, y0 + 58)], fill=ink, width=3)
        d.line([(x0 + 90, y0), (x0 + 64, y0 + 58)], fill=ink, width=3)
        d.line([(x0 + 64, y0 + 58), (x0 + 64, y0 + 127)], fill=pri_d, width=3)
        for by in (72, 92, 112):
            d.ellipse([x0 + 59, y0 + by, x0 + 69, y0 + by + 10], fill=accent if style != "labcoat" else pri_d, outline=ink, width=1)
        # Pocket + badge
        d.rounded_rectangle([x0 + 80, y0 + 34, x0 + 106, y0 + 56], radius=4, fill=accent, outline=ink, width=2)
        d.rounded_rectangle([x0 + 18, y0 + 86, x0 + 48, y0 + 112], radius=4, fill=pri_d, outline=ink, width=2)
    elif style in ("smock", "coat"):
        # Cozy draped scarf across shoulders + center coat seam + satchel strap
        d.polygon([(x0 + 12, y0), (x0 + 116, y0), (x0 + 96, y0 + 28), (x0 + 32, y0 + 28)], fill=sec, outline=ink)
        d.polygon([(x0 + 42, y0 + 24), (x0 + 62, y0 + 24), (x0 + 56, y0 + 72), (x0 + 36, y0 + 66)], fill=sec, outline=ink)
        if style == "coat":
            d.line([(x0 + 12, y0 + 4), (x0 + 118, y0 + 124)], fill=trim, width=14)
        d.ellipse([x0 + 86, y0 + 40, x0 + 104, y0 + 58], fill=accent, outline=ink, width=2)
    elif style == "hoodie":
        d.pieslice([x0 + 34, y0 - 18, x0 + 94, y0 + 26], 0, 180, fill=sec, outline=ink)
        d.line([(x0 + 64, y0 + 24), (x0 + 64, y0 + 127)], fill=trim, width=4)
        d.line([(x0 + 52, y0 + 22), (x0 + 52, y0 + 56)], fill=sec, width=3)
        d.line([(x0 + 76, y0 + 22), (x0 + 76, y0 + 56)], fill=sec, width=3)
        d.rounded_rectangle([x0 + 24, y0 + 84, x0 + 104, y0 + 118], radius=10, fill=pri_d, outline=ink, width=2)
    elif style == "vest":
        d.polygon([(x0 + 36, y0), (x0 + 92, y0), (x0 + 64, y0 + 42)], fill=sec, outline=ink)
        d.rounded_rectangle([x0 + 18, y0 + 68, x0 + 52, y0 + 108], radius=5, fill=pri_d, outline=ink, width=2)
        d.rounded_rectangle([x0 + 76, y0 + 68, x0 + 110, y0 + 108], radius=5, fill=pri_d, outline=ink, width=2)
        d.ellipse([x0 + 26, y0 + 34, x0 + 44, y0 + 52], fill=accent, outline=ink, width=2)
    else:  # turtleneck / shirt
        d.rectangle([x0 + 28, y0, x0 + 100, y0 + 22], fill=pri_l if style == "turtleneck" else sec, outline=ink, width=2)
        if style == "shirt":
            d.line([(x0 + 64, y0 + 22), (x0 + 64, y0 + 127)], fill=pri_d, width=3)
            for by in (40, 66, 92):
                d.ellipse([x0 + 60, y0 + by, x0 + 68, y0 + by + 8], fill=sec, outline=ink, width=1)
        d.ellipse([x0 + 84, y0 + 40, x0 + 100, y0 + 56], fill=accent, outline=ink, width=2)

    # (1, 1) torso_back
    x0, y0 = fill_tile(d, 1, 1, pri)
    draw_soft_wash(img, x0, y0, pri, pri_d, pri_l)
    d.arc([x0 + 18, y0 + 12, x0 + 110, y0 + 52], 10, 170, fill=pri_d, width=2)

    # (2, 1) torso_side
    x0, y0 = fill_tile(d, 2, 1, pri)
    draw_soft_wash(img, x0, y0, pri, pri_d, pri_l)

    # (3, 1) sleeve with warm cuff
    x0, y0 = fill_tile(d, 3, 1, pri)
    draw_soft_wash(img, x0, y0, pri, pri_d, pri_l)
    d.rectangle([x0, y0 + 98, x0 + 128, y0 + 110], fill=pri_d, outline=ink, width=1)
    d.rectangle([x0, y0 + 110, x0 + 128, y0 + 128], fill=skin)

    # (0, 2) skin_plain
    x0, y0 = fill_tile(d, 0, 2, skin)
    draw_soft_wash(img, x0, y0, skin, skin_d, skin_l)

    # (1, 2) pants
    x0, y0 = fill_tile(d, 1, 2, pants)
    draw_soft_wash(img, x0, y0, pants, pants_d, shade(pants, 1.12))

    # (2, 2) shoes
    x0, y0 = fill_tile(d, 2, 2, shoes)
    draw_soft_wash(img, x0, y0, shoes, shade(shoes, 0.78), shade(shoes, 1.16))
    d.rectangle([x0, y0 + 102, x0 + 128, y0 + 128], fill=(238, 232, 218))

    # (3, 2) accent
    x0, y0 = fill_tile(d, 3, 2, accent)
    draw_soft_wash(img, x0, y0, accent, shade(accent, 0.84), accent_l)

    # (0, 3) screen_glow / tablet sketchbook
    x0, y0 = fill_tile(d, 0, 3, trim)
    d.rounded_rectangle([x0 + 10, y0 + 10, x0 + 118, y0 + 118], radius=8, fill=shade(accent, 0.4), outline=trim, width=4)
    for ly in (28, 50, 72, 94):
        d.rounded_rectangle([x0 + 22, y0 + ly, x0 + 104, y0 + ly + 10], radius=4, fill=accent_l if ly < 60 else white)

    # (1, 3) dark_trim
    x0, y0 = fill_tile(d, 1, 3, trim)
    draw_soft_wash(img, x0, y0, trim, shade(trim, 0.80), shade(trim, 1.18))

    # (2, 3) prop_light
    x0, y0 = fill_tile(d, 2, 3, prop_l)
    draw_soft_wash(img, x0, y0, prop_l, shade(prop_l, 0.86), shade(prop_l, 1.08))

    # (3, 3) hair_extra
    x0, y0 = fill_tile(d, 3, 3, hair_l)
    draw_soft_wash(img, x0, y0, hair_l, hair, shade(hair, 1.32))

    out_path = TEX_DIR / f"{role}_uv.png"
    img.save(out_path, "PNG")
    return out_path


def stage_uv() -> None:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    palettes: Dict[str, Dict] = {}
    for role, base in DEFAULT_ROLES.items():
        cfg = dict(base)
        nb_path = RAW_DIR / f"{role}.png"
        if nb_path.exists():
            cfg["primary"] = sample_nanobanana_accent(nb_path, cfg["primary"])
            cfg["source"] = "nanobanana"
        else:
            cfg["source"] = "ghibli_blender"
        atlas_path = generate_uv_atlas(role, cfg)
        cfg["uv_atlas"] = str(atlas_path.relative_to(REPO_ROOT)).replace("\\", "/")
        palettes[role] = cfg

    PALETTE_JSON.write_text(json.dumps(palettes, indent=2), encoding="utf-8")
    print(f"[uv] Wrote {len(palettes)} painterly 512x512 Ghibli UV atlases and {PALETTE_JSON.name}")


def polish_ghibli_portrait(src_path: Path, dst_path: Path, out_size: int = 256) -> None:
    """Create a crisp illustrated warm-parchment Studio Ghibli portrait (no blocky pixelation)."""
    img = Image.open(src_path).convert("RGB")
    w, h = img.size
    if w != h:
        side = min(w, h)
        img = img.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))
    img = img.resize((out_size, out_size), Image.Resampling.LANCZOS)
    img = ImageEnhance.Color(img).enhance(1.16)
    img = ImageEnhance.Contrast(img).enhance(1.06)
    img = img.filter(ImageFilter.UnsharpMask(radius=1.0, percent=85, threshold=2))

    # Crisp warm sepia ink double frame matching the illustrated parchment HUD
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, out_size - 1, out_size - 1], outline=(78, 56, 44), width=6)
    d.rectangle([6, 6, out_size - 7, out_size - 7], outline=(244, 232, 206), width=2)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst_path, "PNG")


def stage_portraits() -> None:
    PORTRAIT_DIR.mkdir(parents=True, exist_ok=True)
    nb_logo = RAW_DIR / "logo.png"
    rnd_logo = RAW_DIR / "rendered_logo.png"
    if nb_logo.exists():
        polish_ghibli_portrait(nb_logo, LOGO_OUT, 256)
        print(f"[logo] Built {LOGO_OUT.name} from Nano Banana source")
    elif rnd_logo.exists():
        polish_ghibli_portrait(rnd_logo, LOGO_OUT, 256)
        print(f"[logo] Built {LOGO_OUT.name} from Ghibli Blender Cycles diorama")
    else:
        print("[logo] WARNING: missing logo source", file=sys.stderr)

    count = 0
    for role in DEFAULT_ROLES:
        nb_src = RAW_DIR / f"{role}.png"
        rnd_src = RAW_DIR / f"rendered_{role}.png"
        dst = PORTRAIT_DIR / f"{role}.png"
        if nb_src.exists():
            polish_ghibli_portrait(nb_src, dst, 256)
            src_label = "nanobanana"
        elif rnd_src.exists():
            polish_ghibli_portrait(rnd_src, dst, 256)
            src_label = "ghibli_cycles"
        else:
            print(f"[portrait] MISSING source for {role}", file=sys.stderr)
            continue
        count += 1
        print(f"[portrait] {role}.png ({src_label})")
    print(f"[portrait] Built {count}/{len(DEFAULT_ROLES)} illustrated Studio Ghibli portraits")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--uv", action="store_true")
    parser.add_argument("--portraits", action="store_true")
    args = parser.parse_args()
    if not args.uv and not args.portraits:
        stage_uv()
        if (RAW_DIR / "rendered_pm.png").exists() or (RAW_DIR / "pm.png").exists():
            stage_portraits()
        return
    if args.uv:
        stage_uv()
    if args.portraits:
        stage_portraits()


if __name__ == "__main__":
    main()
