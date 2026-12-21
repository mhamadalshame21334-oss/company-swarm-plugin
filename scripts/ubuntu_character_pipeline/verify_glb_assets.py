#!/usr/bin/env python3
"""Validate all 11 Studio Ghibli rigged GLB character models, 7 clips each, UV textures, portraits, and logo."""

from __future__ import annotations

import json
import struct
import sys
from pathlib import Path

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
MODELS_DIR = REPO_ROOT / "public" / "assets" / "models"
TEX_DIR = REPO_ROOT / "public" / "assets" / "textures"
PORTRAIT_DIR = REPO_ROOT / "public" / "assets" / "portraits"
LOGO_PATH = REPO_ROOT / "assets" / "logo.png"

ROLES = [
    "pm", "po", "architect", "designer",
    "frontend-dev", "backend-dev", "worker", "qa-verifier",
    "overflow-dev", "agency-creative", "specialist",
]
REQUIRED_CLIPS = {
    "Idle", "Walk", "SitTyping", "Thinking", "WhiteboardPoint", "SipCoffee", "WaveTalk",
}


def read_glb_json(path: Path) -> dict:
    data = path.read_bytes()
    if len(data) < 20:
        raise ValueError(f"{path.name}: file too small ({len(data)} bytes)")
    magic, version, _ = struct.unpack_from("<III", data, 0)
    if magic != 0x46546C67 or version != 2:
        raise ValueError(f"{path.name}: invalid glTF v2 header")
    chunk_len, chunk_type = struct.unpack_from("<II", data, 12)
    if chunk_type != 0x4E4F534A:
        raise ValueError(f"{path.name}: first chunk is not JSON")
    return json.loads(data[20 : 20 + chunk_len].decode("utf-8"))


def check_png(path: Path, min_size: int = 128) -> None:
    if not path.exists() or path.stat().st_size == 0:
        raise ValueError(f"Missing PNG: {path}")
    with Image.open(path) as im:
        w, h = im.size
        if w < min_size or h < min_size:
            raise ValueError(f"{path.name}: too small ({w}x{h})")


def main() -> None:
    errors = []
    try:
        check_png(LOGO_PATH, 128)
        print(f"OK logo: {LOGO_PATH.name} ({LOGO_PATH.stat().st_size} bytes)")
    except Exception as exc:
        errors.append(str(exc))

    for role in ROLES:
        glb_path = MODELS_DIR / f"{role}.glb"
        tex_path = TEX_DIR / f"{role}_uv.png"
        por_path = PORTRAIT_DIR / f"{role}.png"
        try:
            check_png(tex_path, 256)
            check_png(por_path, 128)
            g = read_glb_json(glb_path)
            meshes = g.get("meshes", [])
            skins = g.get("skins", [])
            anims = {a.get("name", "") for a in g.get("animations", [])}
            if not meshes or not skins:
                raise ValueError(f"{glb_path.name}: missing meshes or skin")
            missing = sorted(REQUIRED_CLIPS - anims)
            if missing:
                raise ValueError(f"{glb_path.name}: missing clips {missing}")
            print(
                f"OK {role:16s} | {glb_path.stat().st_size:7d} B | "
                f"meshes={len(meshes)} skins={len(skins)} clips={len(anims)}"
            )
        except Exception as exc:
            errors.append(str(exc))

    for comp in ("companion-cat", "companion-owl"):
        glb_path = MODELS_DIR / f"{comp}.glb"
        try:
            g = read_glb_json(glb_path)
            meshes = g.get("meshes", [])
            skins = g.get("skins", [])
            anims = {a.get("name", "") for a in g.get("animations", [])}
            if not meshes or not skins or "Idle" not in anims:
                raise ValueError(f"{glb_path.name}: missing meshes/skin/Idle clip")
            print(f"OK {comp:16s} | {glb_path.stat().st_size:7d} B | meshes={len(meshes)} skins={len(skins)} clips={len(anims)}")
        except Exception as exc:
            errors.append(str(exc))

    if errors:
        print("\nFAILED validation:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        sys.exit(1)

    print(f"\nALL {len(ROLES)} GLB rigs, 2 companion rigs, 7 animation clips each, UV textures, portraits, and logo PASSED!")


if __name__ == "__main__":
    main()
