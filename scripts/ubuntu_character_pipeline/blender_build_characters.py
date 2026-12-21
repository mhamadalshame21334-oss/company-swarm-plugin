#!/usr/bin/env python3
"""
Ubuntu Headless Blender 4.0 Rigged 3D Voxel-Pixel Character & Logo Builder.

Builds 9 articulated voxel-pixel character rigs (pm, po, architect, designer,
frontend-dev, backend-dev, worker, qa-verifier, overflow-dev) mapped onto crisp
Nearest-Neighbor pixel UV atlases, bakes 7 named animation clips on NLA tracks:
  Idle, Walk, SitTyping, Thinking, WhiteboardPoint, SipCoffee, WaveTalk
Exports binary glTF 2.0 (.glb) into public/assets/models/<role>.glb and renders
80x80 Cycles CPU 3/4 bust portraits + 96x96 isometric diorama plugin logo.

Usage:
  blender -b -P scripts/ubuntu_character_pipeline/blender_build_characters.py
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
PALETTE_JSON = SCRIPT_DIR / "character_palettes.json"
MODELS_DIR = REPO_ROOT / "public" / "assets" / "models"
TEX_DIR = REPO_ROOT / "public" / "assets" / "textures"
RAW_DIR = REPO_ROOT / "assets" / "nanobanana"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
RAW_DIR.mkdir(parents=True, exist_ok=True)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_bsdf_input(bsdf, names, value) -> None:
    for n in names:
        if n in bsdf.inputs:
            bsdf.inputs[n].default_value = value
            return


def make_atlas_material(name: str, tex_path: Path, roughness: float = 0.72):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(str(tex_path), check_existing=True)
    tex.image = img
    tex.interpolation = "Closest"  # Razor-sharp pixel art in Cycles & glTF
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    set_bsdf_input(bsdf, ["Roughness"], roughness)
    set_bsdf_input(bsdf, ["Metallic"], 0.0)
    set_bsdf_input(bsdf, ["Specular IOR Level", "Specular"], 0.25)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_solid_material(name: str, rgb255, roughness=0.55, metallic=0.0, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    rgba = (rgb255[0] / 255.0, rgb255[1] / 255.0, rgb255[2] / 255.0, 1.0)
    set_bsdf_input(bsdf, ["Base Color"], rgba)
    set_bsdf_input(bsdf, ["Roughness"], roughness)
    set_bsdf_input(bsdf, ["Metallic"], metallic)
    if emission_strength > 0.0:
        set_bsdf_input(bsdf, ["Emission Color", "Emission"], rgba)
        set_bsdf_input(bsdf, ["Emission Strength"], emission_strength)
    return mat


def tile_rect(col: int, row: int, pad: float = 0.004):
    """Return (u0, v0, u1, v1) in Blender UV coords (v=0 bottom, row=0 top of PNG)."""
    u0 = col * 0.25 + pad
    u1 = (col + 1) * 0.25 - pad
    v1 = 1.0 - row * 0.25 - pad
    v0 = 1.0 - (row + 1) * 0.25 + pad
    return u0, v0, u1, v1


def classify_box_face(normal: Vector) -> str:
    """Character faces -Y in Blender (which exports to +Z in Three.js glTF)."""
    ax, ay, az = abs(normal.x), abs(normal.y), abs(normal.z)
    if ay >= ax and ay >= az:
        return "front" if normal.y < 0 else "back"
    if az >= ax and az >= ay:
        return "top" if normal.z > 0 else "bottom"
    return "side"


def orient_face_uv(face, face_kind: str, u0: float, v0: float, u1: float, v1: float, uv_layer):
    """Map quad loops consistently right-side-up according to character world axes."""
    verts = [loop.vert.co for loop in face.loops]
    if face_kind in ("front", "back"):
        xs = [v.x for v in verts]
        zs = [v.z for v in verts]
        xmin, xmax = min(xs), max(xs)
        zmin, zmax = min(zs), max(zs)
        dx = max(xmax - xmin, 1e-6)
        dz = max(zmax - zmin, 1e-6)
        for loop in face.loops:
            tx = (loop.vert.co.x - xmin) / dx
            if face_kind == "back":
                tx = 1.0 - tx
            tz = (loop.vert.co.z - zmin) / dz
            loop[uv_layer].uv = (u0 + tx * (u1 - u0), v0 + tz * (v1 - v0))
    elif face_kind == "side":
        ys = [v.y for v in verts]
        zs = [v.z for v in verts]
        ymin, ymax = min(ys), max(ys)
        zmin, zmax = min(zs), max(zs)
        dy = max(ymax - ymin, 1e-6)
        dz = max(zmax - zmin, 1e-6)
        for loop in face.loops:
            ty = (loop.vert.co.y - ymin) / dy
            tz = (loop.vert.co.z - zmin) / dz
            loop[uv_layer].uv = (u0 + ty * (u1 - u0), v0 + tz * (v1 - v0))
    else:  # top / bottom
        xs = [v.x for v in verts]
        ys = [v.y for v in verts]
        xmin, xmax = min(xs), max(xs)
        ymin, ymax = min(ys), max(ys)
        dx = max(xmax - xmin, 1e-6)
        dy = max(ymax - ymin, 1e-6)
        for loop in face.loops:
            tx = (loop.vert.co.x - xmin) / dx
            ty = (loop.vert.co.y - ymin) / dy
            loop[uv_layer].uv = (u0 + tx * (u1 - u0), v0 + ty * (v1 - v0))


def append_box(bm: bmesh.types.BMesh, uv_layer, dlayer, bone_idx: int,
               center, size, tile_map, default_tile=(0, 2), mat_idx=0):
    """Append an axis-aligned UV-mapped box into bm assigned strictly to one bone."""
    sx, sy, sz = size
    cx, cy, cz = center
    mat = Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((sx, sy, sz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    verts = set(res["verts"])
    for f in bm.faces:
        if all(v in verts for v in f.verts):
            f.material_index = mat_idx
            kind = classify_box_face(f.normal)
            col, row = tile_map.get(kind, default_tile)
            u0, v0, u1, v1 = tile_rect(col, row)
            orient_face_uv(f, kind, u0, v0, u1, v1, uv_layer)
            for v in f.verts:
                v[dlayer][bone_idx] = 1.0


def build_character(role: str, cfg: dict) -> Path:
    clear_scene()
    scene = bpy.context.scene
    scene.render.fps = 24

    tex_path = TEX_DIR / f"{role}_uv.png"
    atlas_mat = make_atlas_material(f"mat_{role}", tex_path, roughness=0.72)
    accent_glow_mat = make_solid_material(f"mat_{role}_glow", cfg["accent"], roughness=0.35, emission_strength=1.4)

    # Create Armature
    arm_data = bpy.data.armatures.new(f"{role}_Armature")
    arm_obj = bpy.data.objects.new(f"{role}_Rig", arm_data)
    scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    bones_spec = [
        ("Root", None, (0.0, 0.0, 0.0), (0.0, 0.0, 0.16)),
        ("Hips", "Root", (0.0, 0.0, 0.60), (0.0, 0.0, 0.72)),
        ("Spine", "Hips", (0.0, 0.0, 0.72), (0.0, 0.0, 1.12)),
        ("Head", "Spine", (0.0, 0.0, 1.12), (0.0, 0.0, 1.54)),
        ("ArmL", "Spine", (-0.26, 0.0, 1.06), (-0.26, 0.0, 0.64)),
        ("ArmR", "Spine", (0.26, 0.0, 1.06), (0.26, 0.0, 0.64)),
        ("LegL", "Hips", (-0.105, 0.0, 0.60), (-0.105, 0.0, 0.02)),
        ("LegR", "Hips", (0.105, 0.0, 0.60), (0.105, 0.0, 0.02)),
    ]
    eb = arm_data.edit_bones
    bone_names = []
    for name, parent, head, tail in bones_spec:
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        b.roll = 0.0
        if parent:
            b.parent = eb[parent]
        bone_names.append(name)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Build combined rigid voxel mesh bound 100% cleanly via vertex groups
    mesh = bpy.data.meshes.new(f"{role}_Mesh")
    mesh.materials.append(atlas_mat)       # slot 0
    mesh.materials.append(accent_glow_mat) # slot 1

    mesh_obj = bpy.data.objects.new(f"{role}_Body", mesh)
    scene.collection.objects.link(mesh_obj)

    for bname in bone_names:
        mesh_obj.vertex_groups.new(name=bname)

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    dlayer = bm.verts.layers.deform.new()

    idx = {n: i for i, n in enumerate(bone_names)}

    # Tile shortcuts matching process_nanobanana_sheets.py
    HEAD_TILES = {"front": (0, 0), "back": (3, 0), "side": (1, 0), "top": (2, 0), "bottom": (0, 2)}
    HAIR_TILES = {"front": (2, 0), "back": (3, 0), "side": (2, 0), "top": (2, 0), "bottom": (3, 0)}
    TORSO_TILES = {"front": (0, 1), "back": (1, 1), "side": (2, 1), "top": (2, 1), "bottom": (1, 2)}
    SLEEVE_TILES = {"front": (3, 1), "back": (3, 1), "side": (3, 1), "top": (2, 1), "bottom": (0, 2)}
    SKIN_TILES = {k: (0, 2) for k in ("front", "back", "side", "top", "bottom")}
    PANTS_TILES = {k: (1, 2) for k in ("front", "back", "side", "top", "bottom")}
    SHOE_TILES = {k: (2, 2) for k in ("front", "back", "side", "top", "bottom")}
    TRIM_TILES = {k: (1, 3) for k in ("front", "back", "side", "top", "bottom")}
    ACCENT_TILES = {k: (3, 2) for k in ("front", "back", "side", "top", "bottom")}
    SCREEN_TILES = {"front": (0, 3), "back": (1, 3), "side": (1, 3), "top": (0, 3), "bottom": (1, 3)}
    PROP_TILES = {k: (2, 3) for k in ("front", "back", "side", "top", "bottom")}

    # --- HIPS ---
    append_box(bm, uv_layer, dlayer, idx["Hips"], (0, 0, 0.65), (0.37, 0.21, 0.14), PANTS_TILES)
    # --- SPINE / TORSO ---
    append_box(bm, uv_layer, dlayer, idx["Spine"], (0, 0, 0.90), (0.38, 0.22, 0.42), TORSO_TILES)
    # Neck
    append_box(bm, uv_layer, dlayer, idx["Spine"], (0, 0, 1.135), (0.14, 0.12, 0.08), SKIN_TILES)

    # --- HEAD ---
    append_box(bm, uv_layer, dlayer, idx["Head"], (0, 0, 1.35), (0.39, 0.36, 0.39), HEAD_TILES)
    # Layered voxel hair cap
    append_box(bm, uv_layer, dlayer, idx["Head"], (0, 0.015, 1.545), (0.42, 0.39, 0.09), HAIR_TILES)
    append_box(bm, uv_layer, dlayer, idx["Head"], (0, 0.165, 1.39), (0.41, 0.09, 0.28), HAIR_TILES)

    # --- ARMS (left = -X, right = +X) ---
    append_box(bm, uv_layer, dlayer, idx["ArmL"], (-0.26, 0, 0.91), (0.14, 0.14, 0.34), SLEEVE_TILES)
    append_box(bm, uv_layer, dlayer, idx["ArmL"], (-0.26, 0, 0.69), (0.12, 0.12, 0.12), SKIN_TILES)
    append_box(bm, uv_layer, dlayer, idx["ArmR"], (0.26, 0, 0.91), (0.14, 0.14, 0.34), SLEEVE_TILES)
    append_box(bm, uv_layer, dlayer, idx["ArmR"], (0.26, 0, 0.69), (0.12, 0.12, 0.12), SKIN_TILES)

    # --- LEGS & SHOES ---
    append_box(bm, uv_layer, dlayer, idx["LegL"], (-0.105, 0, 0.35), (0.15, 0.15, 0.48), PANTS_TILES)
    append_box(bm, uv_layer, dlayer, idx["LegL"], (-0.105, -0.035, 0.065), (0.16, 0.23, 0.13), SHOE_TILES)
    append_box(bm, uv_layer, dlayer, idx["LegR"], (0.105, 0, 0.35), (0.15, 0.15, 0.48), PANTS_TILES)
    append_box(bm, uv_layer, dlayer, idx["LegR"], (0.105, -0.035, 0.065), (0.16, 0.23, 0.13), SHOE_TILES)

    # --- DISTINCT ROLE ACCESSORIES (Silhouettes!) ---
    if role == "pm":
        # Side-swept styled hair + glowing roadmap tablet held in ArmL
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.11, -0.14, 1.56), (0.20, 0.12, 0.08), HAIR_TILES)
        append_box(bm, uv_layer, dlayer, idx["ArmL"], (-0.28, -0.10, 0.68), (0.16, 0.03, 0.21), SCREEN_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (0.12, -0.12, 0.99), (0.05, 0.03, 0.05), ACCENT_TILES, mat_idx=1)
    elif role == "po":
        # Wavy shoulder hair + wooden backlog clipboard
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.21, 0.08, 1.30), (0.08, 0.18, 0.28), HAIR_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.21, 0.08, 1.30), (0.08, 0.18, 0.28), HAIR_TILES)
        append_box(bm, uv_layer, dlayer, idx["ArmL"], (-0.26, -0.11, 0.70), (0.18, 0.03, 0.22), PROP_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (0.10, -0.12, 0.94), (0.06, 0.025, 0.08), ACCENT_TILES)
    elif role == "architect":
        # Hollow 3D brass glasses frame so UV pixel eyes shine through clearly
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.0, -0.196, 1.37), (0.37, 0.022, 0.02), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.11, -0.196, 1.29), (0.12, 0.022, 0.018), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.11, -0.196, 1.29), (0.12, 0.022, 0.018), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.17, -0.196, 1.33), (0.018, 0.022, 0.085), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.05, -0.196, 1.33), (0.018, 0.022, 0.085), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.05, -0.196, 1.33), (0.018, 0.022, 0.085), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.17, -0.196, 1.33), (0.018, 0.022, 0.085), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.20, -0.05, 1.36), (0.022, 0.24, 0.02), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.20, -0.05, 1.36), (0.022, 0.24, 0.02), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (0.12, -0.12, 0.99), (0.045, 0.03, 0.045), ACCENT_TILES, mat_idx=1)
    elif role == "designer":
        # Stylish tilted wool beret + longer hair + digital stylus pen
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.04, 0.01, 1.59), (0.44, 0.40, 0.09), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.06, 0.01, 1.65), (0.26, 0.24, 0.05), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.20, 0.06, 1.24), (0.08, 0.22, 0.28), HAIR_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.20, 0.06, 1.24), (0.08, 0.22, 0.28), HAIR_TILES)
        append_box(bm, uv_layer, dlayer, idx["ArmR"], (0.27, -0.11, 0.67), (0.03, 0.22, 0.03), PROP_TILES)
    elif role in ("frontend-dev", "overflow-dev"):
        # Studio over-ear headphones + glowing earcup LEDs + curly puff hair
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.0, 0.0, 1.60), (0.45, 0.08, 0.06), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.23, 0.0, 1.36), (0.08, 0.17, 0.19), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.23, 0.0, 1.36), (0.08, 0.17, 0.19), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.275, 0.0, 1.36), (0.02, 0.08, 0.08), ACCENT_TILES, mat_idx=1)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.275, 0.0, 1.36), (0.02, 0.08, 0.08), ACCENT_TILES, mat_idx=1)
        if role == "frontend-dev":
            append_box(bm, uv_layer, dlayer, idx["Head"], (-0.08, -0.12, 1.56), (0.24, 0.14, 0.07), HAIR_TILES)
    elif role == "backend-dev":
        # Ceramic coffee mug in ArmR + chest pocket badge
        append_box(bm, uv_layer, dlayer, idx["ArmR"], (0.26, -0.11, 0.66), (0.10, 0.10, 0.12), PROP_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (-0.11, -0.12, 0.96), (0.07, 0.03, 0.05), ACCENT_TILES, mat_idx=1)
    elif role == "worker":
        # Utility vest pockets + belt pack + messy tuft
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.05, -0.11, 1.58), (0.16, 0.14, 0.08), HAIR_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (-0.13, -0.125, 0.80), (0.11, 0.05, 0.12), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (0.13, -0.125, 0.80), (0.11, 0.05, 0.12), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (-0.11, -0.12, 1.00), (0.06, 0.03, 0.06), ACCENT_TILES)
    elif role == "qa-verifier":
        # Glowing amber brow visor + dark ponytail + emerald shield badge
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.0, -0.205, 1.445), (0.40, 0.045, 0.045), TRIM_TILES, mat_idx=1)
        append_box(bm, uv_layer, dlayer, idx["Head"], (-0.20, -0.04, 1.445), (0.025, 0.30, 0.035), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.20, -0.04, 1.445), (0.025, 0.30, 0.035), TRIM_TILES)
        append_box(bm, uv_layer, dlayer, idx["Head"], (0.0, 0.25, 1.39), (0.14, 0.14, 0.18), HAIR_TILES)
        append_box(bm, uv_layer, dlayer, idx["Spine"], (0.11, -0.125, 0.99), (0.08, 0.035, 0.09), ACCENT_TILES, mat_idx=1)

    bm.to_mesh(mesh)
    bm.free()

    # Keep sharp flat voxel normals
    mesh.update()

    # Bind mesh to armature
    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    # Bake 7 distinct animation clips onto NLA tracks
    bake_animations(arm_obj)

    # Export GLB
    out_glb = MODELS_DIR / f"{role}.glb"
    export_props = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    kwargs = {
        "filepath": str(out_glb),
        "export_format": "GLB",
        "use_selection": False,
        "export_animations": True,
        "export_skins": True,
        "export_materials": "EXPORT",
        "export_yup": True,
    }
    if "export_animation_mode" in export_props:
        kwargs["export_animation_mode"] = "NLA_TRACKS"
    if "export_nla_strips" in export_props:
        kwargs["export_nla_strips"] = True
    if "export_image_format" in export_props:
        kwargs["export_image_format"] = "AUTO"
    if "export_reset_pose_bones" in export_props:
        kwargs["export_reset_pose_bones"] = True
    bpy.ops.export_scene.gltf(**kwargs)

    # Reset pose to cheerful WaveTalk / slight 3/4 bust pose for portrait render
    render_role_portrait(scene, arm_obj, role)
    print(f"[blender] Exported {out_glb.name} + portrait")
    return out_glb


def set_pose(arm_obj, rots: dict, locs: dict | None = None, frame: int = 1):
    """Apply XYZ euler rotations (degrees) & optional Hips/Root locations and keyframe."""
    locs = locs or {}
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        deg = rots.get(pb.name, (0.0, 0.0, 0.0))
        pb.rotation_euler = Euler((math.radians(deg[0]), math.radians(deg[1]), math.radians(deg[2])), "XYZ")
        loc = locs.get(pb.name, (0.0, 0.0, 0.0))
        pb.location = Vector(loc)
        pb.keyframe_insert(data_path="rotation_euler", frame=frame)
        pb.keyframe_insert(data_path="location", frame=frame)


def build_action(arm_obj, name: str, keyframes: list):
    """Create a looping Action and push onto its own named NLA track."""
    action = bpy.data.actions.new(name=name)
    action.use_fake_user = True
    if not arm_obj.animation_data:
        arm_obj.animation_data_create()
    arm_obj.animation_data.action = action

    # Reset first
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)

    for frame, rots, locs in keyframes:
        set_pose(arm_obj, rots, locs, frame=frame)

    # Set linear/bezier smooth loops
    for fc in action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"

    track = arm_obj.animation_data.nla_tracks.new()
    track.name = name
    end_frame = max(f for f, _, _ in keyframes)
    strip = track.strips.new(name, 1, action)
    strip.name = name
    strip.action_frame_start = 1
    strip.action_frame_end = end_frame
    arm_obj.animation_data.action = None


def bake_animations(arm_obj) -> None:
    # Bone axes note:
    #   Bones pointing +Z (Spine, Head): +X pitches forward (-Y), -X tilts back (+Y)
    #   Bones pointing -Z (ArmL/R, LegL/R): local X points +X, local Y points -Z ->
    #     rotating +X swings limb toward -Y (FORWARD)! Wait: let's verify quickly with Blender right-hand rule:
    #     Thumb along +X: fingers curl from +Y toward +Z -> so -Z curls toward +Y (backward) for +X,
    #     and -Z curls toward -Y (FORWARD!) for NEGATIVE X!
    #     Let's confirm: ArmR/ArmL hanging down (tail at -Z) with rotX = -70 -> swings FORWARD to -Y!
    #     And rotZ/rotX on Head tilts/nods naturally.

    # 1. Idle (48 frames = 2s loop)
    build_action(arm_obj, "Idle", [
        (1,  {"Spine": (0, 0, 0),   "Head": (0, 0, -4),  "ArmL": (-4, 0, 4),   "ArmR": (-4, 0, -4)}, {"Hips": (0, 0, 0)}),
        (24, {"Spine": (3, 0, 0),   "Head": (-3, 0, 5),  "ArmL": (-8, 0, 6),   "ArmR": (-6, 0, -6)}, {"Hips": (0, 0, -0.02)}),
        (48, {"Spine": (0, 0, 0),   "Head": (0, 0, -4),  "ArmL": (-4, 0, 4),   "ArmR": (-4, 0, -4)}, {"Hips": (0, 0, 0)}),
    ])

    # 2. Walk (24 frames = 1s brisk stride)
    build_action(arm_obj, "Walk", [
        (1,  {"Spine": (6, 0, 0), "Head": (-3, 0, 0), "LegL": (-36, 0, 0), "LegR": (36, 0, 0),  "ArmL": (34, 0, 4),  "ArmR": (-34, 0, -4)}, {"Hips": (0, 0, 0.03)}),
        (7,  {"Spine": (8, 0, 0), "Head": (-2, 0, 0), "LegL": (0, 0, 0),   "LegR": (0, 0, 0),   "ArmL": (0, 0, 4),   "ArmR": (0, 0, -4)},   {"Hips": (0, 0, -0.015)}),
        (13, {"Spine": (6, 0, 0), "Head": (-3, 0, 0), "LegL": (36, 0, 0),  "LegR": (-36, 0, 0), "ArmL": (-34, 0, 4), "ArmR": (34, 0, -4)},  {"Hips": (0, 0, 0.03)}),
        (19, {"Spine": (8, 0, 0), "Head": (-2, 0, 0), "LegL": (0, 0, 0),   "LegR": (0, 0, 0),   "ArmL": (0, 0, 4),   "ArmR": (0, 0, -4)},   {"Hips": (0, 0, -0.015)}),
        (24, {"Spine": (6, 0, 0), "Head": (-3, 0, 0), "LegL": (-36, 0, 0), "LegR": (36, 0, 0),  "ArmL": (34, 0, 4),  "ArmR": (-34, 0, -4)}, {"Hips": (0, 0, 0.03)}),
    ])

    # 3. SitTyping (24 frames fast typing loop at desk)
    build_action(arm_obj, "SitTyping", [
        (1,  {"Spine": (10, 0, 0), "Head": (-10, 0, -6), "LegL": (-86, 0, 3), "LegR": (-86, 0, -3), "ArmL": (-76, 0, -10), "ArmR": (-64, 0, 10)}, {"Hips": (0, 0.05, -0.18)}),
        (6,  {"Spine": (11, 0, 0), "Head": (-11, 0, -4), "LegL": (-86, 0, 3), "LegR": (-86, 0, -3), "ArmL": (-64, 0, -10), "ArmR": (-78, 0, 10)}, {"Hips": (0, 0.05, -0.18)}),
        (12, {"Spine": (10, 0, 0), "Head": (-9, 0, 6),   "LegL": (-86, 0, 3), "LegR": (-86, 0, -3), "ArmL": (-78, 0, -10), "ArmR": (-66, 0, 10)}, {"Hips": (0, 0.05, -0.18)}),
        (18, {"Spine": (11, 0, 0), "Head": (-11, 0, 3),  "LegL": (-86, 0, 3), "LegR": (-86, 0, -3), "ArmL": (-66, 0, -10), "ArmR": (-76, 0, 10)}, {"Hips": (0, 0.05, -0.18)}),
        (24, {"Spine": (10, 0, 0), "Head": (-10, 0, -6), "LegL": (-86, 0, 3), "LegR": (-86, 0, -3), "ArmL": (-76, 0, -10), "ArmR": (-64, 0, 10)}, {"Hips": (0, 0.05, -0.18)}),
    ])

    # 4. Thinking (48 frames chin-tap & slow head tilt)
    build_action(arm_obj, "Thinking", [
        (1,  {"Spine": (-2, 0, 0), "Head": (6, 8, -10),  "ArmL": (-14, 0, 12), "ArmR": (-112, 0, 18)}, {"Hips": (0, 0, 0)}),
        (24, {"Spine": (2, 0, 0),  "Head": (-2, -8, 6),  "ArmL": (-18, 0, 14), "ArmR": (-118, 0, 22)}, {"Hips": (0, 0, -0.015)}),
        (48, {"Spine": (-2, 0, 0), "Head": (6, 8, -10),  "ArmL": (-14, 0, 12), "ArmR": (-112, 0, 18)}, {"Hips": (0, 0, 0)}),
    ])

    # 5. WhiteboardPoint (40 frames gesturing at War Room Kanban board)
    build_action(arm_obj, "WhiteboardPoint", [
        (1,  {"Spine": (4, 0, -10), "Head": (-6, 0, -18), "ArmL": (-12, 0, 8),  "ArmR": (-120, 0, -18)}, {"Hips": (0, 0, 0)}),
        (20, {"Spine": (2, 0, 6),   "Head": (-4, 0, 10),  "ArmL": (-18, 0, 12), "ArmR": (-100, 0, -28)}, {"Hips": (0, 0, -0.01)}),
        (40, {"Spine": (4, 0, -10), "Head": (-6, 0, -18), "ArmL": (-12, 0, 8),  "ArmR": (-120, 0, -18)}, {"Hips": (0, 0, 0)}),
    ])

    # 6. SipCoffee (48 frames espresso lounge break)
    build_action(arm_obj, "SipCoffee", [
        (1,  {"Spine": (-2, 0, 0), "Head": (2, 0, 4),   "ArmL": (-8, 0, 6), "ArmR": (-38, 0, 8)},  {"Hips": (0, 0, 0)}),
        (16, {"Spine": (-4, 0, 0), "Head": (-10, 0, 2), "ArmL": (-8, 0, 6), "ArmR": (-112, 0, 20)}, {"Hips": (0, 0, -0.015)}),
        (28, {"Spine": (-5, 0, 0), "Head": (-14, 0, 2), "ArmL": (-8, 0, 6), "ArmR": (-118, 0, 22)}, {"Hips": (0, 0, -0.015)}),
        (48, {"Spine": (-2, 0, 0), "Head": (2, 0, 4),   "ArmL": (-8, 0, 6), "ArmR": (-38, 0, 8)},  {"Hips": (0, 0, 0)}),
    ])

    # 7. WaveTalk (32 frames friendly greeting when clicked!)
    build_action(arm_obj, "WaveTalk", [
        (1,  {"Spine": (0, 0, 4),  "Head": (-4, 4, 6),  "ArmL": (-10, 0, 8), "ArmR": (-148, 0, -18)}, {"Hips": (0, 0, 0)}),
        (8,  {"Spine": (2, 0, 2),  "Head": (4, -4, 4),  "ArmL": (-10, 0, 8), "ArmR": (-148, 0, -42)}, {"Hips": (0, 0, 0.015)}),
        (16, {"Spine": (0, 0, 4),  "Head": (-4, 4, 6),  "ArmL": (-10, 0, 8), "ArmR": (-148, 0, -18)}, {"Hips": (0, 0, 0)}),
        (24, {"Spine": (2, 0, 2),  "Head": (4, -4, 4),  "ArmL": (-10, 0, 8), "ArmR": (-148, 0, -42)}, {"Hips": (0, 0, 0.015)}),
        (32, {"Spine": (0, 0, 4),  "Head": (-4, 4, 6),  "ArmL": (-10, 0, 8), "ArmR": (-148, 0, -18)}, {"Hips": (0, 0, 0)}),
    ])

    # Verify sign of ArmR forward/up in WaveTalk & SitTyping once
    if arm_obj.name.startswith("pm"):
        for pb in arm_obj.pose.bones:
            pb.rotation_euler = Euler((math.radians(-148), 0, math.radians(-24)), "XYZ") if pb.name == "ArmR" else (0, 0, 0)
        bpy.context.view_layer.update()
        tip = arm_obj.matrix_world @ arm_obj.pose.bones["ArmR"].tail
        print(f"[rig-check] pm WaveTalk ArmR tip world = ({tip.x:.2f}, {tip.y:.2f}, {tip.z:.2f})")
        for pb in arm_obj.pose.bones:
            pb.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()


def configure_cycles_cpu(scene, res_x: int, res_y: int, samples: int, bg_rgb=(30, 41, 59)):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Standard"

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (bg_rgb[0] / 255.0, bg_rgb[1] / 255.0, bg_rgb[2] / 255.0, 1.0)
    bg.inputs["Strength"].default_value = 0.85


def add_area_light(scene, name, loc, target, energy, color, size=2.0):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy
    ld.color = color
    ld.size = size
    obj = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(obj)
    obj.location = Vector(loc)
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return obj


def add_camera(scene, loc, target, lens=52.0):
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cam = bpy.data.objects.new("Cam", cd)
    scene.collection.objects.link(cam)
    cam.location = Vector(loc)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    return cam


def render_role_portrait(scene, arm_obj, role: str) -> None:
    configure_cycles_cpu(scene, 72, 72, samples=14, bg_rgb=(30, 41, 59))
    # Subtle friendly 3/4 pose
    set_pose(arm_obj, {"Head": (-2, 0, 10), "ArmR": (-16, 0, -10), "ArmL": (-14, 0, 8)}, frame=1)
    bpy.context.view_layer.update()

    add_area_light(scene, "Key", (-1.5, -2.2, 2.2), (0, 0, 1.25), 90.0, (1.0, 0.94, 0.84), size=1.8)
    add_area_light(scene, "Fill", (1.8, -1.6, 1.6), (0, 0, 1.20), 32.0, (0.72, 0.86, 1.0), size=2.2)
    add_area_light(scene, "Rim", (0.5, 2.0, 2.3), (0, 0, 1.32), 55.0, (0.98, 0.84, 0.62), size=1.6)
    add_camera(scene, (-0.52, -1.85, 1.36), (0.0, 0.0, 1.24), lens=58.0)

    out_png = RAW_DIR / f"rendered_{role}.png"
    scene.render.filepath = str(out_png)
    bpy.ops.render.render(write_still=True)


def add_voxel(scene, name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    o.data.materials.append(mat)
    return o


def render_plugin_logo() -> None:
    clear_scene()
    scene = bpy.context.scene
    configure_cycles_cpu(scene, 96, 96, samples=22, bg_rgb=(20, 28, 42))

    wood = make_solid_material("wood", (156, 108, 68), roughness=0.65)
    wall = make_solid_material("wall", (58, 72, 92), roughness=0.8)
    glass = make_solid_material("glass", (125, 211, 252), roughness=0.15, emission_strength=0.45)
    desk = make_solid_material("desk", (206, 166, 118), roughness=0.55)
    cyan = make_solid_material("cyan", (56, 189, 248), roughness=0.25, emission_strength=3.2)
    amber = make_solid_material("amber", (245, 178, 56), roughness=0.3, emission_strength=2.8)
    emerald = make_solid_material("emerald", (34, 197, 94), roughness=0.3, emission_strength=3.0)
    dark = make_solid_material("dark", (32, 38, 48), roughness=0.5)
    skin = make_solid_material("skin", (232, 188, 152), roughness=0.7)
    teal = make_solid_material("teal", (20, 148, 158), roughness=0.65)
    coral = make_solid_material("coral", (214, 92, 74), roughness=0.65)
    plant = make_solid_material("plant", (46, 142, 74), roughness=0.7)

    # Isometric diorama floor & back walls
    add_voxel(scene, "Floor", (0, 0, -0.15), (3.4, 3.4, 0.3), wood)
    add_voxel(scene, "BackWall", (0, 1.55, 0.95), (3.4, 0.25, 2.2), wall)
    add_voxel(scene, "SideWall", (1.55, 0, 0.95), (0.25, 3.4, 2.2), wall)
    # Glowing whiteboard on back wall
    add_voxel(scene, "Board", (-0.35, 1.38, 1.15), (1.7, 0.08, 0.95), glass)
    # Server rack
    add_voxel(scene, "Rack", (1.05, 0.95, 0.85), (0.65, 0.65, 1.7), dark)
    for i, m in enumerate((emerald, cyan, amber, emerald)):
        add_voxel(scene, f"LED_{i}", (0.71, 0.95, 0.45 + i * 0.28), (0.04, 0.38, 0.08), m)

    # Desk + dual glowing monitors
    add_voxel(scene, "Desk", (-0.35, -0.25, 0.42), (1.65, 0.85, 0.14), desk)
    add_voxel(scene, "DeskLeg1", (-1.05, -0.25, 0.18), (0.12, 0.72, 0.36), dark)
    add_voxel(scene, "DeskLeg2", (0.35, -0.25, 0.18), (0.12, 0.72, 0.36), dark)
    add_voxel(scene, "Mon1", (-0.68, -0.05, 0.78), (0.58, 0.06, 0.38), cyan)
    add_voxel(scene, "Mon2", (0.02, -0.05, 0.78), (0.58, 0.06, 0.38), amber)

    # Two miniature pixel engineers
    add_voxel(scene, "Eng1Body", (-0.68, -0.95, 0.48), (0.42, 0.26, 0.56), teal)
    add_voxel(scene, "Eng1Head", (-0.68, -0.95, 0.96), (0.38, 0.36, 0.38), skin)
    add_voxel(scene, "Eng2Body", (0.15, -0.92, 0.48), (0.42, 0.26, 0.56), coral)
    add_voxel(scene, "Eng2Head", (0.15, -0.92, 0.96), (0.38, 0.36, 0.38), skin)

    # Potted plant
    add_voxel(scene, "Pot", (-1.22, 0.95, 0.22), (0.40, 0.40, 0.44), coral)
    add_voxel(scene, "Leaf", (-1.22, 0.95, 0.65), (0.52, 0.52, 0.48), plant)

    add_area_light(scene, "Key", (-3.8, -4.2, 5.2), (0, 0, 0.5), 260.0, (1.0, 0.92, 0.80), size=3.5)
    add_area_light(scene, "Fill", (4.0, -3.5, 3.8), (0, 0, 0.5), 90.0, (0.62, 0.82, 1.0), size=3.5)
    add_camera(scene, (-4.2, -4.3, 3.9), (0.05, 0.05, 0.55), lens=44.0)

    out_logo = RAW_DIR / "rendered_logo.png"
    scene.render.filepath = str(out_logo)
    bpy.ops.render.render(write_still=True)
    print(f"[blender] Rendered plugin logo -> {out_logo.name}")


def main() -> None:
    if not PALETTE_JSON.exists():
        print(f"ERROR: missing {PALETTE_JSON}; run process_nanobanana_sheets.py --uv first", file=sys.stderr)
        sys.exit(1)

    palettes = json.loads(PALETTE_JSON.read_text(encoding="utf-8"))
    for role, cfg in palettes.items():
        build_character(role, cfg)

    render_plugin_logo()
    print(f"[blender] DONE: built {len(palettes)} rigged GLB characters + portraits + logo")


if __name__ == "__main__":
    main()
