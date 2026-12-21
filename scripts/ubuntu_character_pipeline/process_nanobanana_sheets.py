#!/usr/bin/env python3
"""
Ubuntu Python 3.12 + Pillow HD-2D Pixel-Art Processor for Company 3D Swarm Office.

Stages:
  --uv         Extracts color palettes (from assets/nanobanana/<role>.png if present,
               otherwise curated HD-2D palettes) and paints crisp 256x256 pixel-art
               UV texture atlases into public/assets/textures/<role>_uv.png.
  --portraits  Builds crisp 256x256 quantized pixel-art HUD portraits into
               public/assets/portraits/<role>.png and assets/logo.png using
               assets/nanobanana/<role>.png first, falling back to Blender Cycles
               studio renders (assets/nanobanana/rendered_<role>.png).
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image, ImageDraw, ImageEnhance, ImageOps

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
        "skin": [232, 188, 152],
        "hair": [72, 46, 32],
        "primary": [217, 138, 43],     # Warm amber blazer
        "secondary": [244, 236, 218],  # Cream shirt
        "pants": [49, 55, 68],
        "shoes": [42, 34, 30],
        "accent": [56, 189, 248],      # Glowing roadmap tablet
        "dark_trim": [32, 38, 48],
        "prop_light": [224, 242, 254],
        "eyes": [38, 44, 58],
        "glasses": False,
        "visor": False,
        "style": "blazer",
    },
    "po": {
        "display_name": "Maya",
        "title": "Product Owner",
        "skin": [198, 146, 108],
        "hair": [128, 56, 36],         # Warm auburn
        "primary": [28, 138, 96],      # Emerald cardigan
        "secondary": [241, 245, 240],  # White collar shirt
        "pants": [56, 62, 72],
        "shoes": [78, 52, 38],
        "accent": [245, 190, 72],      # Sprint badge gold
        "dark_trim": [22, 82, 58],
        "prop_light": [182, 140, 92],  # Wooden clipboard
        "eyes": [32, 38, 46],
        "glasses": False,
        "visor": False,
        "style": "cardigan",
    },
    "architect": {
        "display_name": "Marcus",
        "title": "Tech Lead / Architect",
        "skin": [222, 178, 146],
        "hair": [66, 70, 78],          # Silver-streaked charcoal
        "primary": [52, 58, 68],       # Charcoal turtleneck
        "secondary": [84, 92, 106],    # Collar shading
        "pants": [38, 42, 52],
        "shoes": [30, 32, 38],
        "accent": [34, 211, 238],      # Cyan blueprint glint
        "dark_trim": [198, 158, 82],   # Brass glasses
        "prop_light": [186, 230, 253],
        "eyes": [26, 40, 56],
        "glasses": True,
        "visor": False,
        "style": "turtleneck",
    },
    "designer": {
        "display_name": "Sora",
        "title": "UI/UX Designer",
        "skin": [238, 198, 170],
        "hair": [34, 32, 42],          # Ink black
        "primary": [214, 92, 74],      # Terracotta coral jacket
        "secondary": [46, 44, 54],     # Dark inner tee
        "pants": [62, 68, 82],
        "shoes": [232, 224, 212],      # Off-white sneakers
        "accent": [250, 204, 108],     # Gold clasp / swatch
        "dark_trim": [48, 44, 52],     # Charcoal beret
        "prop_light": [216, 222, 232], # Silver stylus
        "eyes": [42, 36, 48],
        "glasses": False,
        "visor": False,
        "style": "jacket",
    },
    "frontend-dev": {
        "display_name": "Leo",
        "title": "Frontend Developer",
        "skin": [216, 168, 130],
        "hair": [58, 38, 28],          # Curly espresso
        "primary": [20, 148, 158],     # Teal zip hoodie
        "secondary": [34, 42, 54],     # Graphic tee
        "pants": [48, 58, 78],         # Denim indigo
        "shoes": [228, 232, 236],
        "accent": [94, 234, 212],      # Mint LED accent
        "dark_trim": [36, 42, 48],     # Headphones frame
        "prop_light": [56, 189, 248],
        "eyes": [30, 36, 44],
        "glasses": False,
        "visor": False,
        "style": "hoodie",
    },
    "backend-dev": {
        "display_name": "Devon",
        "title": "Backend Developer",
        "skin": [168, 118, 86],
        "hair": [34, 26, 22],
        "primary": [58, 92, 136],      # Steel-blue button shirt
        "secondary": [212, 222, 236],  # Undershirt / collar
        "pants": [46, 48, 58],
        "shoes": [54, 40, 32],
        "accent": [245, 158, 66],      # Amber server LED
        "dark_trim": [32, 46, 68],
        "prop_light": [238, 228, 214], # Ceramic coffee mug
        "eyes": [26, 28, 34],
        "glasses": False,
        "visor": False,
        "style": "shirt",
    },
    "worker": {
        "display_name": "Sam",
        "title": "General Worker",
        "skin": [226, 180, 142],
        "hair": [96, 64, 38],          # Chestnut messy hair
        "primary": [138, 140, 64],     # Olive-ochre utility vest
        "secondary": [52, 56, 62],     # Charcoal tee
        "pants": [78, 70, 58],         # Utility cargo
        "shoes": [62, 48, 34],
        "accent": [218, 168, 68],      # Brass gear pin
        "dark_trim": [66, 62, 40],
        "prop_light": [196, 198, 202],
        "eyes": [34, 40, 44],
        "glasses": False,
        "visor": False,
        "style": "vest",
    },
    "qa-verifier": {
        "display_name": "Nora",
        "title": "QA Verifier",
        "skin": [210, 164, 132],
        "hair": [40, 36, 44],
        "primary": [112, 128, 146],    # Crisp slate lab jacket
        "secondary": [236, 242, 246],  # Clean inner shirt
        "pants": [42, 48, 58],
        "shoes": [36, 42, 52],
        "accent": [34, 197, 94],       # Emerald pass shield
        "dark_trim": [245, 168, 48],   # Amber diagnostic visor
        "prop_light": [134, 239, 172],
        "eyes": [28, 38, 44],
        "glasses": False,
        "visor": True,
        "style": "labcoat",
    },
    "overflow-dev": {
        "display_name": "Bot-Dev",
        "title": "Elastic Swarm Developer",
        "skin": [224, 186, 156],
        "hair": [48, 56, 72],
        "primary": [42, 132, 198],     # Electric sky-cyan hoodie
        "secondary": [232, 244, 252],
        "pants": [44, 52, 68],
        "shoes": [216, 228, 238],
        "accent": [125, 211, 252],     # Sky glow
        "dark_trim": [28, 44, 62],
        "prop_light": [186, 230, 253],
        "eyes": [24, 38, 56],
        "glasses": False,
        "visor": False,
        "style": "hoodie",
    },
}


def clamp(v: float) -> int:
    return max(0, min(255, int(round(v))))


def shade(color: List[int], factor: float) -> RGB:
    return (clamp(color[0] * factor), clamp(color[1] * factor), clamp(color[2] * factor))


def blend(c1: RGB, c2: RGB, t: float) -> RGB:
    return (
        clamp(c1[0] * (1 - t) + c2[0] * t),
        clamp(c1[1] * (1 - t) + c2[1] * t),
        clamp(c1[2] * (1 - t) + c2[2] * t),
    )


def sample_nanobanana_accent(img_path: Path, fallback_primary: List[int]) -> List[int]:
    """If a user drops a Nano Banana PNG into assets/nanobanana/<role>.png, sample torso color."""
    try:
        im = Image.open(img_path).convert("RGB")
        w, h = im.size
        # Sample mid-lower center chest region (avoiding outer studio background)
        crop = im.crop((int(w * 0.30), int(h * 0.62), int(w * 0.70), int(h * 0.90)))
        small = crop.resize((12, 12), Image.Resampling.BILINEAR)
        pixels = list(small.getdata())
        # Filter out flat dark slate background (#1e293b +/- tolerance)
        filtered = [
            p for p in pixels
            if abs(p[0] - 30) + abs(p[1] - 41) + abs(p[2] - 59) > 48
        ]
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


def fill_tile(draw: ImageDraw.ImageDraw, col: int, row: int, color: RGB) -> None:
    x0, y0 = col * 64, row * 64
    draw.rectangle([x0, y0, x0 + 63, y0 + 63], fill=color)


def put_px16(draw: ImageDraw.ImageDraw, col: int, row: int, x: int, y: int, color: RGB) -> None:
    """Paint one logical 16x16 pixel (4x4 real pixels) inside atlas tile (col, row)."""
    if 0 <= x < 16 and 0 <= y < 16:
        px = col * 64 + x * 4
        py = row * 64 + y * 4
        draw.rectangle([px, py, px + 3, py + 3], fill=color)


def paint_grid16(draw: ImageDraw.ImageDraw, col: int, row: int, base: RGB, fn) -> None:
    fill_tile(draw, col, row, base)
    for y in range(16):
        for x in range(16):
            c = fn(x, y)
            if c is not None:
                put_px16(draw, col, row, x, y, c)


def generate_uv_atlas(role: str, cfg: Dict) -> Path:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (256, 256), (30, 41, 59))
    d = ImageDraw.Draw(img)

    skin = tuple(cfg["skin"])
    skin_d = shade(cfg["skin"], 0.84)
    skin_l = shade(cfg["skin"], 1.07)
    blush = blend(skin, (226, 118, 112), 0.34)
    hair = tuple(cfg["hair"])
    hair_d = shade(cfg["hair"], 0.72)
    hair_l = shade(cfg["hair"], 1.24)
    pri = tuple(cfg["primary"])
    pri_d = shade(cfg["primary"], 0.76)
    pri_l = shade(cfg["primary"], 1.18)
    sec = tuple(cfg["secondary"])
    sec_d = shade(cfg["secondary"], 0.86)
    pants = tuple(cfg["pants"])
    pants_d = shade(cfg["pants"], 0.78)
    shoes = tuple(cfg["shoes"])
    accent = tuple(cfg["accent"])
    accent_l = shade(cfg["accent"], 1.25)
    trim = tuple(cfg["dark_trim"])
    prop_l = tuple(cfg["prop_light"])
    eyes = tuple(cfg["eyes"])
    white = (246, 248, 252)

    # (0, 0) face_front
    def face_fn(x: int, y: int):
        # Hairline / bangs
        if y <= 2:
            return hair_l if (x + y) % 5 == 0 else (hair_d if y == 2 and x % 3 == 0 else hair)
        if y == 3 and (x <= 2 or x >= 13 or (role in ("pm", "designer", "po") and x in (5, 6, 10))):
            return hair
        if (x == 0 or x == 15) and y <= 6:
            return hair_d
        # Outer rim shade
        if x == 0 or x == 15 or y == 15:
            return skin_d
        # Eyebrows
        if y == 6 and (x in (3, 4, 5) or x in (10, 11, 12)):
            return hair_d
        # Eyes (crisp 3x3 expressive HD-2D eyes)
        if y in (7, 8, 9) and x in (3, 4, 5, 10, 11, 12):
            if x in (4, 11) and y == 7:
                return white
            if y == 7 and x in (3, 12):
                return eyes
            return shade(list(eyes), 0.75) if y == 8 else eyes
        # Optional round brass glasses (Architect)
        if cfg.get("glasses"):
            if (y == 6 or y == 10) and (2 <= x <= 6 or 9 <= x <= 13):
                return trim
            if 6 <= y <= 10 and x in (2, 6, 9, 13):
                return trim
            if y == 8 and x in (7, 8):
                return trim
            if y == 7 and x in (5, 12):
                return accent_l
        # Optional amber diagnostic visor (QA)
        if cfg.get("visor"):
            if 6 <= y <= 9 and 1 <= x <= 14:
                if y == 6 or y == 9 or x in (1, 14):
                    return trim
                if x in (4, 11) and y == 7:
                    return white
                if x in (3, 4, 5, 10, 11, 12) and y in (7, 8):
                    return blend(eyes, trim, 0.32)
                return blend(skin, trim, 0.42)
        # Cheeks
        if y == 10 and x in (2, 3, 12, 13):
            return blush
        # Subtle nose
        if y == 10 and x in (7, 8):
            return skin_d
        # Warm smile
        if y == 12 and x in (6, 7, 8, 9):
            return shade(list(skin), 0.56)
        if y == 11 and x in (5, 10):
            return shade(list(skin), 0.68)
        # Top forehead highlight
        if y == 4 and 4 <= x <= 11:
            return skin_l
        return skin

    paint_grid16(d, 0, 0, skin, face_fn)

    # (1, 0) head_side
    def side_fn(x: int, y: int):
        if y <= 3 or (y <= 7 and x >= 10) or (y <= 11 and x >= 12):
            return hair_l if (x + y) % 6 == 0 else (hair_d if x % 4 == 0 else hair)
        if 8 <= y <= 10 and 8 <= x <= 10:
            return skin_d if x == 9 else skin_l
        if y == 15:
            return skin_d
        return skin

    paint_grid16(d, 1, 0, skin, side_fn)

    # (2, 0) hair_top
    def htop_fn(x: int, y: int):
        if (x + y * 2) % 7 == 0:
            return hair_l
        if (x * 3 + y) % 9 == 0:
            return hair_d
        return hair

    paint_grid16(d, 2, 0, hair, htop_fn)

    # (3, 0) hair_back
    def hback_fn(x: int, y: int):
        if y >= 13:
            return skin_d if y == 15 else skin
        if y == 12 and x in (0, 1, 14, 15):
            return skin_d
        if (x + y) % 6 == 0:
            return hair_l
        if y % 4 == 0 or x in (0, 15):
            return hair_d
        return hair

    paint_grid16(d, 3, 0, hair, hback_fn)

    # (0, 1) torso_front — role-tailored outfits!
    style = cfg.get("style", "hoodie")

    def torso_front_fn(x: int, y: int):
        if x == 0 or x == 15 or y == 15:
            return pri_d
        if style == "blazer":
            if y <= 6 and 5 <= x <= 10 and abs(x - 7.5) < (6.5 - y * 0.6):
                return sec if y > 1 else sec_d
            if y == 1 and x in (7, 8):
                return accent
            if x in (4, 11) and y <= 7:
                return pri_l
            if y >= 7 and x in (7, 8):
                return pri_d
            if y == 5 and x in (11, 12):
                return accent
            if y in (10, 11) and (2 <= x <= 4 or 11 <= x <= 13):
                return pri_d
        elif style == "cardigan":
            if y <= 7 and 5 <= x <= 10 and abs(x - 7.5) < (6.5 - y * 0.65):
                return sec
            if x in (7, 8) and y >= 7:
                return trim
            if y in (8, 11, 14) and x == 7:
                return accent
            if 5 <= y <= 8 and x in (10, 11):
                return accent if y >= 7 else sec_d  # lanyard badge
        elif style == "turtleneck":
            if y <= 2:
                return pri_l if x % 2 == 0 else pri_d
            if y in (4, 8, 12) and x % 4 == 0:
                return pri_d
            if y == 5 and x in (11, 12):
                return accent  # blueprint pin
        elif style == "jacket":
            if 6 <= x <= 9:
                return sec_d if y == 0 else sec
            if x in (5, 10):
                return pri_l
            if y == 13:
                return trim
            if y in (9, 10) and x in (2, 3, 12, 13):
                return pri_d
            if y == 4 and x in (3, 4):
                return accent
        elif style == "hoodie":
            if y <= 2 and 4 <= x <= 11:
                return sec
            if 3 <= y <= 7 and x in (6, 9):
                return sec  # hoodie strings
            if x == 7:
                return trim if y > 2 else sec  # zipper
            if y >= 10 and 3 <= x <= 12 and (y == 10 or x in (3, 12)):
                return pri_d
            if y == 5 and x in (11, 12):
                return accent  # badge
        elif style == "shirt":
            if y <= 1 and 5 <= x <= 10:
                return sec
            if x in (7, 8):
                return pri_d if y % 3 == 0 else pri_l
            if y in (5, 6, 7) and 10 <= x <= 13:
                return pri_d if y == 5 else pri
            if y == 4 and x in (11, 12):
                return accent
        elif style == "vest":
            if y <= 2 and 5 <= x <= 10:
                return sec
            if x in (7, 8):
                return sec if y < 6 else trim
            if y in (8, 9, 10, 11) and (2 <= x <= 5 or 10 <= x <= 13):
                return trim if y == 8 else pri_d
            if y == 5 and x in (3, 4):
                return accent  # brass gear pin
        elif style == "labcoat":
            if y <= 6 and 6 <= x <= 9:
                return sec
            if x in (5, 10) and y <= 7:
                return pri_l
            if y >= 7 and x == 7:
                return pri_d
            if y in (4, 5, 6) and x in (11, 12):
                return accent  # QA emerald shield badge
            if y in (10, 11, 12) and (2 <= x <= 4 or 11 <= x <= 13):
                return pri_d
        # Subtle pixel weave
        if (x + y * 2) % 11 == 0:
            return pri_l
        if (x * 2 + y) % 13 == 0:
            return pri_d
        return pri

    paint_grid16(d, 0, 1, pri, torso_front_fn)

    # (1, 1) torso_back
    def tback_fn(x: int, y: int):
        if x in (0, 15) or y == 15:
            return pri_d
        if y == 1 and 4 <= x <= 11:
            return pri_l if style == "hoodie" else pri_d
        if (x + y) % 9 == 0:
            return pri_d
        if (x * 2 + y) % 12 == 0:
            return pri_l
        return pri

    paint_grid16(d, 1, 1, pri, tback_fn)

    # (2, 1) torso_side
    paint_grid16(d, 2, 1, pri, lambda x, y: pri_d if x in (0, 15) or y in (7, 15) else (pri_l if x == 4 and y % 2 == 0 else pri))

    # (3, 1) sleeve (with cuff and subtle skin wrist at bottom)
    def sleeve_fn(x: int, y: int):
        if y >= 13:
            return skin_d if y == 15 else skin
        if y == 12:
            return pri_d if style != "shirt" else sec_d
        if x in (0, 15):
            return pri_d
        if (x + y) % 7 == 0:
            return pri_l
        return pri

    paint_grid16(d, 3, 1, pri, sleeve_fn)

    # (0, 2) skin_plain
    paint_grid16(d, 0, 2, skin, lambda x, y: skin_d if x in (0, 15) or y in (0, 15) else (skin_l if (x + y) % 9 == 0 else skin))

    # (1, 2) pants
    paint_grid16(d, 1, 2, pants, lambda x, y: pants_d if x in (0, 7, 8, 15) or y == 15 else (shade(list(pants), 1.12) if (x + y * 3) % 13 == 0 else pants))

    # (2, 2) shoes
    paint_grid16(d, 2, 2, shoes, lambda x, y: (226, 228, 232) if y >= 13 else (shade(list(shoes), 0.72) if x in (0, 15) else (shade(list(shoes), 1.18) if y == 4 and 4 <= x <= 11 else shoes)))

    # (3, 2) accent
    paint_grid16(d, 3, 2, accent, lambda x, y: accent_l if (x + y) % 5 == 0 else (shade(list(accent), 0.80) if x in (0, 15) or y in (0, 15) else accent))

    # (0, 3) screen_glow (tablet/clipboard/blueprint lines)
    def screen_fn(x: int, y: int):
        if x in (0, 15) or y in (0, 15):
            return trim
        if y in (3, 6, 9, 12) and 2 <= x <= 12:
            return accent_l if y in (3, 9) else white
        return shade(list(accent), 0.35)

    paint_grid16(d, 0, 3, trim, screen_fn)

    # (1, 3) dark_trim
    paint_grid16(d, 1, 3, trim, lambda x, y: shade(list(trim), 0.78) if x in (0, 15) or y in (0, 15) else (shade(list(trim), 1.18) if (x + y) % 6 == 0 else trim))

    # (2, 3) prop_light
    paint_grid16(d, 2, 3, prop_l, lambda x, y: shade(list(prop_l), 0.82) if x in (0, 15) or y in (0, 15) else prop_l)

    # (3, 3) hair_extra
    paint_grid16(d, 3, 3, hair_l, lambda x, y: hair if (x + y) % 3 == 0 else hair_l)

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
            print(f"[uv] {role}: sampled Nano Banana primary={cfg['primary']}")
        else:
            cfg["source"] = "ubuntu_curated"
        atlas_path = generate_uv_atlas(role, cfg)
        cfg["uv_atlas"] = str(atlas_path.relative_to(REPO_ROOT)).replace("\\", "/")
        palettes[role] = cfg

    PALETTE_JSON.write_text(json.dumps(palettes, indent=2), encoding="utf-8")
    print(f"[uv] Wrote {len(palettes)} atlases and {PALETTE_JSON.name}")


def quantize_pixel_portrait(src_path: Path, dst_path: Path, grid: int = 56, out_size: int = 256, colors: int = 44) -> None:
    img = Image.open(src_path).convert("RGB")
    # Center square crop if non-square
    w, h = img.size
    if w != h:
        side = min(w, h)
        img = img.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))
    img = ImageEnhance.Contrast(img).enhance(1.08)
    img = ImageEnhance.Color(img).enhance(1.12)
    small = img.resize((grid, grid), Image.Resampling.LANCZOS)
    q = small.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    up = q.resize((out_size, out_size), Image.Resampling.NEAREST)
    # Crisp 4px dark inner bezel + subtle warm top-left highlight pixel edge
    d = ImageDraw.Draw(up)
    d.rectangle([0, 0, out_size - 1, out_size - 1], outline=(24, 32, 44), width=4)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    up.save(dst_path, "PNG")


def stage_portraits() -> None:
    PORTRAIT_DIR.mkdir(parents=True, exist_ok=True)
    # Logo first
    nb_logo = RAW_DIR / "logo.png"
    rendered_logo = RAW_DIR / "rendered_logo.png"
    if nb_logo.exists():
        quantize_pixel_portrait(nb_logo, LOGO_OUT, grid=64, out_size=256, colors=64)
        print(f"[logo] Built {LOGO_OUT.name} from Nano Banana source")
    elif rendered_logo.exists():
        quantize_pixel_portrait(rendered_logo, LOGO_OUT, grid=64, out_size=256, colors=64)
        print(f"[logo] Built {LOGO_OUT.name} from Blender Cycles render")
    else:
        print("[logo] WARNING: no source logo found", file=sys.stderr)

    count = 0
    for role in DEFAULT_ROLES:
        nb_src = RAW_DIR / f"{role}.png"
        rnd_src = RAW_DIR / f"rendered_{role}.png"
        dst = PORTRAIT_DIR / f"{role}.png"
        if nb_src.exists():
            quantize_pixel_portrait(nb_src, dst, grid=64, out_size=256, colors=48)
            src_label = "nanobanana"
        elif rnd_src.exists():
            quantize_pixel_portrait(rnd_src, dst, grid=56, out_size=256, colors=44)
            src_label = "blender_cycles"
        else:
            print(f"[portrait] MISSING source for {role}", file=sys.stderr)
            continue
        count += 1
        print(f"[portrait] {role}.png ({src_label})")
    print(f"[portrait] Built {count}/{len(DEFAULT_ROLES)} crisp HD-2D portraits")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--uv", action="store_true", help="Generate palettes & UV texture atlases")
    parser.add_argument("--portraits", action="store_true", help="Generate quantized HUD portraits & logo")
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
