#!/usr/bin/env python3
"""
Ubuntu Headless Blender 4.0 Studio Ghibli 16-Bit Chibi Character & Companion Builder.

Matches reference sheet 06_chibi_character_turnaround_sheet.jpg & STYLE_GUIDE.md:
  - True 1:2 chibi head-to-body ratio (~1.24m tall, plump cheeks, stubby limbs)
  - Warm #44352B espresso-brown Inverted Hull outlines baked directly into rigged bmesh
    (zero pure black; deforms cleanly across all 7 NLA animation clips!)
  - Role-accurate layered outfits: Office Worker (Marcus), Baker (Kiki), Botanist (Sam), etc.
  - 2 animated chibi companion rigs: companion-cat.glb (Calico Cat) & companion-owl.glb (Owl)
  - Renders 256x256 Cycles CPU portraits & a 960x540 showcase on Cream Canvas #F6F0DF.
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
RAW_DIR = REPO_ROOT / "assets" / "nanobanana"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
RAW_DIR.mkdir(parents=True, exist_ok=True)

# STYLE_GUIDE.md sampled hexes as RGB255
ESPRESSO = [68, 53, 43]         # #44352B
DEEP_UMBER = [78, 67, 50]       # #4E4332
ROASTED_OAK = [86, 62, 48]      # #563E30
WARM_WALNUT = [117, 77, 55]     # #754D37
HONEY_CEDAR = [131, 91, 63]     # #835B3F
SUNLIT_PINE = [166, 124, 86]    # #A67C56
TERRACOTTA = [135, 90, 61]      # #875A3D
CREAM_CANVAS = [246, 240, 223]  # #F6F0DF
FOREST_MOSS = [89, 105, 70]     # #596946
MEADOW_SAGE = [124, 158, 130]   # #7C9E82
DENIM_BLUE = [88, 126, 158]     # Botanist overalls
STRAW_GOLD = [214, 186, 124]    # Botanist sunhat
GINGER_CAT = [212, 132, 74]     # Calico cat patch
OWL_BEAK = [218, 166, 72]       # Owl beak


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(c255: float) -> float:
    c = max(0.0, min(1.0, c255 / 255.0))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgb_lin(rgb255, alpha: float = 1.0):
    return (
        srgb_to_linear(rgb255[0]),
        srgb_to_linear(rgb255[1]),
        srgb_to_linear(rgb255[2]),
        alpha,
    )


def shade_rgb(rgb255, factor: float):
    return [max(0, min(255, int(round(v * factor)))) for v in rgb255]


def blend_rgb(a, b, t: float):
    return [max(0, min(255, int(round(a[i] * (1.0 - t) + b[i] * t)))) for i in range(3)]


def set_bsdf_input(bsdf, names, value) -> None:
    for n in names:
        if n in bsdf.inputs:
            bsdf.inputs[n].default_value = value
            return


def make_solid_material(name: str, rgb255, roughness=0.78, metallic=0.0, specular=0.14, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    rgba = rgb_lin(rgb255, 1.0)
    set_bsdf_input(bsdf, ["Base Color"], rgba)
    set_bsdf_input(bsdf, ["Roughness"], roughness)
    set_bsdf_input(bsdf, ["Metallic"], metallic)
    set_bsdf_input(bsdf, ["Specular IOR Level", "Specular"], specular)
    if emission_strength > 0.0:
        set_bsdf_input(bsdf, ["Emission Color", "Emission"], rgba)
        set_bsdf_input(bsdf, ["Emission Strength"], emission_strength)
    return mat


def make_outline_material(name: str = "mat_outline_espresso", rgb255=ESPRESSO):
    """Unlit #44352B inverted-hull outline material: Backface-culled in Three.js & shadowless in Cycles."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    mat.diffuse_color = rgb_lin(rgb255, 1.0)
    if hasattr(mat, "shadow_method"):
        mat.shadow_method = "NONE"

    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    lp = nt.nodes.new("ShaderNodeLightPath")
    not_cam = nt.nodes.new("ShaderNodeMath")
    not_cam.operation = "SUBTRACT"
    not_cam.inputs[0].default_value = 1.0
    hide = nt.nodes.new("ShaderNodeMath")
    hide.operation = "MAXIMUM"

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = rgb_lin(rgb255, 1.0)
    emit.inputs["Strength"].default_value = 1.0
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")

    # Fac == 0 (Camera Ray AND front of reversed hull) -> emit #44352B espresso ink
    # Fac == 1 (Backfacing OR Shadow/Diffuse/Glossy ray) -> completely transparent!
    nt.links.new(lp.outputs["Is Camera Ray"], not_cam.inputs[1])
    nt.links.new(geom.outputs["Backfacing"], hide.inputs[0])
    nt.links.new(not_cam.outputs["Value"], hide.inputs[1])
    nt.links.new(hide.outputs["Value"], mix.inputs["Fac"])
    nt.links.new(emit.outputs["Emission"], mix.inputs[1])
    nt.links.new(transp.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


# ---------------------------------------------------------------------------
# Organic Smooth BMesh Geometry Helpers (Zero cubes/voxels)
# ---------------------------------------------------------------------------

def _assign_verts_faces(verts, faces, dlayer, bone_idx: int, mat_idx: int, smooth: bool = True):
    for v in verts:
        v[dlayer][bone_idx] = 1.0
    for f in faces:
        f.material_index = mat_idx
        f.smooth = smooth


def append_ellipsoid(bm, dlayer, bone_idx, center, radii, mat_idx,
                     rot=(0.0, 0.0, 0.0), u_seg=18, v_seg=12, smooth=True):
    rx, ry, rz = radii
    mat = (
        Matrix.Translation(Vector(center))
        @ Euler(rot, "XYZ").to_matrix().to_4x4()
        @ Matrix.Diagonal((rx, ry, rz, 1.0))
    )
    res = bmesh.ops.create_uvsphere(bm, u_segments=u_seg, v_segments=v_seg, radius=1.0, matrix=mat)
    verts = set(res["verts"])
    faces = [f for f in bm.faces if f.is_valid and all(v in verts for v in f.verts)]
    _assign_verts_faces(verts, faces, dlayer, bone_idx, mat_idx, smooth=smooth)
    return list(verts)


def append_loft(bm, dlayer, bone_idx, rings, mat_idx, segs=16, cap_bottom=True, cap_top=True, smooth=True):
    ring_verts = []
    all_verts = []
    all_faces = []
    for cx, cy, cz, rx, ry in rings:
        rv = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            v = bm.verts.new((cx + math.cos(a) * rx, cy + math.sin(a) * ry, cz))
            rv.append(v)
            all_verts.append(v)
        ring_verts.append(rv)

    for r in range(len(ring_verts) - 1):
        r0 = ring_verts[r]
        r1 = ring_verts[r + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            try:
                all_faces.append(bm.faces.new((r0[i], r0[ni], r1[ni], r1[i])))
            except ValueError:
                pass

    if cap_bottom and ring_verts:
        cx, cy, cz, _, _ = rings[0]
        bot_v = bm.verts.new((cx, cy, cz))
        all_verts.append(bot_v)
        r0 = ring_verts[0]
        for i in range(segs):
            ni = (i + 1) % segs
            try:
                all_faces.append(bm.faces.new((bot_v, r0[ni], r0[i])))
            except ValueError:
                pass

    if cap_top and ring_verts:
        cx, cy, cz, _, _ = rings[-1]
        top_v = bm.verts.new((cx, cy, cz))
        all_verts.append(top_v)
        rt = ring_verts[-1]
        for i in range(segs):
            ni = (i + 1) % segs
            try:
                all_faces.append(bm.faces.new((top_v, rt[i], rt[ni])))
            except ValueError:
                pass

    _assign_verts_faces(all_verts, all_faces, dlayer, bone_idx, mat_idx, smooth=smooth)
    return all_verts


def eval_bezier(ctrl_pts, steps: int):
    pts = [Vector(p) for p in ctrl_pts]
    n = len(pts) - 1
    out = []
    for s in range(steps + 1):
        t = s / float(steps)
        work = list(pts)
        for k in range(n):
            work = [work[i].lerp(work[i + 1], t) for i in range(len(work) - 1)]
        out.append(work[0])
    return out


def append_tube(bm, dlayer, bone_idx, points, radii, mat_idx, segs=8, cap_ends=True, flatten_y=1.0, smooth=True):
    pts = [Vector(p) for p in points]
    if len(pts) < 2:
        return []
    if isinstance(radii, (int, float)):
        rads = [float(radii)] * len(pts)
    elif len(radii) == 2 and len(pts) > 2:
        rads = [radii[0] + (radii[1] - radii[0]) * (i / (len(pts) - 1)) for i in range(len(pts))]
    else:
        rads = [float(r) for r in radii]

    ring_verts = []
    all_verts = []
    all_faces = []
    prev_n = None

    for idx, p in enumerate(pts):
        if idx == 0:
            t = (pts[1] - pts[0]).normalized()
        elif idx == len(pts) - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[idx + 1] - pts[idx - 1]).normalized()
        if t.length < 1e-6:
            t = Vector((0, 0, 1))
        if prev_n is None:
            ref = Vector((0, 1, 0)) if abs(t.y) < 0.85 else Vector((1, 0, 0))
            n = t.cross(ref).normalized()
        else:
            n = (prev_n - t * prev_n.dot(t))
            if n.length < 1e-6:
                ref = Vector((0, 1, 0)) if abs(t.y) < 0.85 else Vector((1, 0, 0))
                n = t.cross(ref).normalized()
            else:
                n.normalize()
        b = t.cross(n).normalized()
        prev_n = n
        rad = rads[idx]
        rv = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            offset = n * (math.cos(ang) * rad) + b * (math.sin(ang) * rad * flatten_y)
            v = bm.verts.new(p + offset)
            rv.append(v)
            all_verts.append(v)
        ring_verts.append(rv)

    for r in range(len(ring_verts) - 1):
        r0, r1 = ring_verts[r], ring_verts[r + 1]
        for s in range(segs):
            ns = (s + 1) % segs
            try:
                all_faces.append(bm.faces.new((r0[s], r0[ns], r1[ns], r1[s])))
            except ValueError:
                pass

    if cap_ends:
        v0 = bm.verts.new(pts[0])
        v1 = bm.verts.new(pts[-1])
        all_verts.extend([v0, v1])
        r0, rt = ring_verts[0], ring_verts[-1]
        for s in range(segs):
            ns = (s + 1) % segs
            try:
                all_faces.append(bm.faces.new((v0, r0[ns], r0[s])))
                all_faces.append(bm.faces.new((v1, rt[s], rt[ns])))
            except ValueError:
                pass

    _assign_verts_faces(all_verts, all_faces, dlayer, bone_idx, mat_idx, smooth=smooth)
    return all_verts


def append_torus(bm, dlayer, bone_idx, center, major_r, minor_r, mat_idx,
                 rot=(0.0, 0.0, 0.0), major_seg=22, minor_seg=8, smooth=True):
    xform = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    rings = []
    all_verts = []
    all_faces = []
    for i in range(major_seg):
        u = 2.0 * math.pi * i / major_seg
        cu, su = math.cos(u), math.sin(u)
        rv = []
        for j in range(minor_seg):
            v = 2.0 * math.pi * j / minor_seg
            cv, sv = math.cos(v), math.sin(v)
            r = major_r + minor_r * cv
            pt = xform @ Vector((r * cu, r * su, minor_r * sv))
            vert = bm.verts.new(pt)
            rv.append(vert)
            all_verts.append(vert)
        rings.append(rv)

    for i in range(major_seg):
        ni = (i + 1) % major_seg
        for j in range(minor_seg):
            nj = (j + 1) % minor_seg
            try:
                all_faces.append(bm.faces.new((rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj])))
            except ValueError:
                pass

    _assign_verts_faces(all_verts, all_faces, dlayer, bone_idx, mat_idx, smooth=smooth)
    return all_verts


def append_rounded_tablet(bm, dlayer, bone_idx, center, size, mat_idx, rot=(0.0, 0.0, 0.0)):
    sx, sy, sz = size
    xform = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    segs = 20
    layers = [(-0.5, 0.88), (-0.35, 1.0), (0.35, 1.0), (0.5, 0.88)]
    rings = []
    all_verts = []
    all_faces = []
    for ty, sc in layers:
        rv = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            ca, sa = math.cos(a), math.sin(a)
            px = math.copysign(abs(ca) ** 0.55, ca) * (sx * 0.5 * sc)
            pz = math.copysign(abs(sa) ** 0.55, sa) * (sz * 0.5 * sc)
            v = bm.verts.new(xform @ Vector((px, ty * sy, pz)))
            rv.append(v)
            all_verts.append(v)
        rings.append(rv)

    for r in range(len(rings) - 1):
        r0, r1 = rings[r], rings[r + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            try:
                all_faces.append(bm.faces.new((r0[i], r0[ni], r1[ni], r1[i])))
            except ValueError:
                pass

    v_front = bm.verts.new(xform @ Vector((0, -sy * 0.5, 0)))
    v_back = bm.verts.new(xform @ Vector((0, sy * 0.5, 0)))
    all_verts.extend([v_front, v_back])
    for i in range(segs):
        ni = (i + 1) % segs
        try:
            all_faces.append(bm.faces.new((v_front, rings[0][ni], rings[0][i])))
            all_faces.append(bm.faces.new((v_back, rings[-1][i], rings[-1][ni])))
        except ValueError:
            pass

    _assign_verts_faces(all_verts, all_faces, dlayer, bone_idx, mat_idx, smooth=True)


def append_inverted_hull_outline(bm, dlayer, outline_mat_idx: int, skip_mats: set[int], thickness: float = 0.015):
    """Bake a rigged #44352B inverted-hull outline shell around silhouette faces."""
    base_faces = [f for f in bm.faces if f.is_valid and f.material_index not in skip_mats]
    if not base_faces:
        return
    # Ensure base geometry normals point strictly outward before offsetting hull
    bmesh.ops.recalc_face_normals(bm, faces=base_faces)
    bm.normal_update()

    vert_map = {}
    new_faces = []
    for f in base_faces:
        new_verts = []
        for v in f.verts:
            nv = vert_map.get(v)
            if nv is None:
                n = v.normal if v.normal.length > 1e-6 else Vector((0, 0, 1))
                nv = bm.verts.new(v.co + n.normalized() * thickness)
                for b_idx, weight in v[dlayer].items():
                    nv[dlayer][b_idx] = weight
                vert_map[v] = nv
            new_verts.append(nv)
        try:
            # Reverse winding so FrontSide culling in Three.js & Backfacing in Cycles expose only the outer rim!
            nf = bm.faces.new(list(reversed(new_verts)))
            nf.material_index = outline_mat_idx
            nf.smooth = True
            new_faces.append(nf)
        except ValueError:
            pass


# ---------------------------------------------------------------------------
# True 1:2 Chibi Head & Facial Geometry (matching 06_chibi_character_turnaround_sheet.jpg)
# ---------------------------------------------------------------------------

HEAD_CZ = 0.90
HEAD_RX = 0.295
HEAD_RY = 0.275
HEAD_RZ = 0.280


def deform_chibi_head_unit(ux: float, uy: float, uz: float) -> Vector:
    """Big plump rounded Studio Ghibli 1:2 chibi head with soft full cheeks."""
    x_scale = 1.0
    y_scale = 1.0
    if uz < -0.15:
        t = min(1.0, (-0.15 - uz) / 0.85)
        x_scale = 1.0 - 0.19 * (t ** 1.6)
        y_scale = 1.0 - 0.12 * (t ** 1.6)
    cheek = 1.0 + 0.065 * math.exp(-((uz + 0.26) / 0.28) ** 2) * (1.0 - abs(uy) * 0.32)
    front_flat = 0.935 if uy < 0.0 else 1.0
    return Vector((
        ux * HEAD_RX * x_scale * cheek,
        uy * HEAD_RY * y_scale * front_flat,
        HEAD_CZ + uz * HEAD_RZ,
    ))


def head_front_point_and_normal(x_target: float, z_target: float):
    uz = max(-0.95, min(0.95, (z_target - HEAD_CZ) / HEAD_RZ))
    x_scale = 1.0 - 0.19 * (min(1.0, (-0.15 - uz) / 0.85) ** 1.6) if uz < -0.15 else 1.0
    cheek = 1.0 + 0.065 * math.exp(-((uz + 0.26) / 0.28) ** 2) * 0.72
    ux = max(-0.92, min(0.92, x_target / (HEAD_RX * x_scale * cheek)))
    uy = -math.sqrt(max(0.02, 1.0 - ux * ux - uz * uz))

    p = deform_chibi_head_unit(ux, uy, uz)
    eps = 0.015
    ux2 = max(-0.96, min(0.96, ux + eps))
    dp_dx = deform_chibi_head_unit(ux2, -math.sqrt(max(0.01, 1.0 - ux2 * ux2 - uz * uz)), uz) - p
    uz2 = max(-0.96, min(0.96, uz + eps))
    dp_dz = deform_chibi_head_unit(ux, -math.sqrt(max(0.01, 1.0 - ux * ux - uz2 * uz2)), uz2) - p

    n = dp_dx.cross(dp_dz)
    if n.y > 0:
        n = -n
    n = n.normalized() if n.length > 1e-6 else Vector((0, -1, 0))
    return p, n


def append_chibi_head(bm, dlayer, bone_idx: int, M: dict):
    # Plump head sphere
    res = bmesh.ops.create_uvsphere(bm, u_segments=26, v_segments=16, radius=1.0)
    verts = set(res["verts"])
    for v in verts:
        u = v.co.normalized() if v.co.length > 1e-6 else Vector((0, 0, 1))
        v.co = deform_chibi_head_unit(u.x, u.y, u.z)
    faces = [f for f in bm.faces if f.is_valid and all(v in verts for v in f.verts)]
    _assign_verts_faces(verts, faces, dlayer, bone_idx, M["skin"], smooth=True)

    # Round cozy ears
    for s in (-1.0, 1.0):
        append_ellipsoid(
            bm, dlayer, bone_idx,
            (s * 0.292, 0.020, 0.855), (0.044, 0.042, 0.056), M["skin"],
            u_seg=10, v_seg=8,
        )

    # Low-set wide-spaced expressive minimalist chibi eyes (06 sheet!)
    for s in (-1.0, 1.0):
        ex = s * 0.098
        ez = 0.855
        p, n = head_front_point_and_normal(ex, ez)
        rot_eye = (0.05, 0.0, -s * 0.30)

        # Warm espresso-dark oval eyes + tiny glossy pearl catchlights
        append_ellipsoid(bm, dlayer, bone_idx, p + n * 0.002, (0.036, 0.016, 0.042), M["eye_dark"], rot=rot_eye, u_seg=12, v_seg=8)
        c1 = p + n * 0.016 + Vector((-0.009, 0.0, 0.013))
        append_ellipsoid(bm, dlayer, bone_idx, c1, (0.010, 0.006, 0.010), M["eye_spec"], u_seg=8, v_seg=6)
        c2 = p + n * 0.015 + Vector((0.010, 0.0, -0.011))
        append_ellipsoid(bm, dlayer, bone_idx, c2, (0.005, 0.004, 0.005), M["eye_spec"], u_seg=6, v_seg=6)

        # Minimal soft arched eyebrow
        brow_pts = []
        for k in range(5):
            t = k / 4.0
            bx = ex + s * (-0.034 + t * 0.068)
            bz = 0.928 + math.sin(t * math.pi) * 0.011
            bp, bn = head_front_point_and_normal(bx, bz)
            brow_pts.append(bp + bn * 0.007)
        append_tube(bm, dlayer, bone_idx, brow_pts, 0.0062, M["hair_dark"], segs=6)

        # Soft rosy blush patch flush on cheek
        blp, bln = head_front_point_and_normal(s * 0.155, 0.802)
        append_ellipsoid(bm, dlayer, bone_idx, blp + bln * 0.001, (0.038, 0.005, 0.020), M["blush"], rot=(0.06, 0.0, -s * 0.45), u_seg=10, v_seg=6)

    # Tiny dot/dash nose
    np, nn = head_front_point_and_normal(0.0, 0.818)
    append_ellipsoid(bm, dlayer, bone_idx, np + nn * 0.005, (0.011, 0.011, 0.009), M["skin_shade"], u_seg=8, v_seg=6)

    # Cozy minimalist curved smile
    smile_pts = []
    for k in range(7):
        t = (k / 6.0) * 2.0 - 1.0
        sx = t * 0.044
        sz = 0.772 + 0.014 * (t * t)
        sp, sn = head_front_point_and_normal(sx, sz)
        smile_pts.append(sp + sn * 0.0055)
    append_tube(bm, dlayer, bone_idx, smile_pts, 0.0052, M["ink"], segs=6)


def append_chibi_hair_and_hat(bm, dlayer, bone_idx: int, role: str, M: dict):
    """Lush chunky hair clumps & hats matching 06_chibi_character_turnaround_sheet.jpg."""
    hair_m = M["hair"]
    hi_m = M["hair_hi"]

    # Chunky smooth hair dome hugging skull cleanly above face
    res = bmesh.ops.create_uvsphere(bm, u_segments=26, v_segments=16, radius=1.0)
    verts = set(res["verts"])
    for v in verts:
        u = v.co.normalized() if v.co.length > 1e-6 else Vector((0, 0, 1))
        front = max(0.0, -u.y)
        ux, uy, uz = u.x, u.y, u.z
        hairline = 0.25 - 0.14 * (ux * ux)
        if front > 0.16 and uz < hairline:
            blend = min(1.0, (front - 0.16) / 0.42)
            uz = uz * (1.0 - blend) + (hairline + 0.04) * blend
            uy += 0.20 * blend
        b = deform_chibi_head_unit(ux, uy, uz)
        sc = 1.085
        v.co = Vector((b.x * sc, (b.y - 0.005) * sc + 0.022, HEAD_CZ + (b.z - HEAD_CZ) * sc + 0.016))
    faces = [f for f in bm.faces if f.is_valid and all(v in verts for v in f.verts)]
    _assign_verts_faces(verts, faces, dlayer, bone_idx, hair_m, smooth=True)

    # Chunky sweeping bangs framing forehead (ending gracefully above eyebrows!)
    if role == "architect":
        bangs = [
            ((-0.09, -0.04, 1.15), (-0.21, -0.20, 1.08), (-0.26, -0.16, 0.94), (0.072, 0.036)),
            ((0.0, -0.06, 1.16), (-0.08, -0.25, 1.10), (-0.11, -0.23, 0.975), (0.072, 0.034)),
            ((0.0, -0.06, 1.16), (0.08, -0.25, 1.10), (0.11, -0.23, 0.975), (0.072, 0.034)),
            ((0.09, -0.04, 1.15), (0.21, -0.20, 1.08), (0.26, -0.16, 0.94), (0.072, 0.036)),
        ]
    else:
        bangs = [
            ((-0.09, -0.06, 1.14), (-0.21, -0.22, 1.07), (-0.26, -0.18, 0.92), (0.076, 0.038)),
            ((-0.05, -0.08, 1.15), (-0.12, -0.27, 1.08), (-0.15, -0.25, 0.96), (0.072, 0.034)),
            ((0.0, -0.09, 1.16), (0.0, -0.28, 1.08), (0.0, -0.27, 0.965), (0.072, 0.034)),
            ((0.05, -0.08, 1.15), (0.12, -0.27, 1.08), (0.15, -0.25, 0.96), (0.072, 0.034)),
            ((0.09, -0.06, 1.14), (0.21, -0.22, 1.07), (0.26, -0.18, 0.92), (0.076, 0.038)),
        ]
    for i, (p0, p1, p2, rad) in enumerate(bangs):
        append_tube(bm, dlayer, bone_idx, eval_bezier([p0, p1, p2], 7), rad, hi_m if i == 2 else hair_m, segs=8, flatten_y=0.68)

    # Role-authentic silhouettes from sheet 06!
    if role == "architect":
        # 06 Office Worker: curly puffy afro crown + round brass glasses!
        for cx, cy, cz, r in [
            (-0.20, -0.02, 1.09, 0.11), (0.0, -0.04, 1.18, 0.125), (0.20, -0.02, 1.09, 0.11),
            (-0.24, 0.10, 0.98, 0.115), (0.24, 0.10, 0.98, 0.115),
            (-0.14, 0.21, 1.05, 0.12), (0.14, 0.21, 1.05, 0.12), (0.0, 0.22, 0.88, 0.11),
        ]:
            append_ellipsoid(bm, dlayer, bone_idx, (cx, cy, cz), (r, r, r * 0.94), hair_m, u_seg=12, v_seg=8)
        # Round brass eyeglasses
        for s in (-1.0, 1.0):
            pc, nc = head_front_point_and_normal(s * 0.098, 0.855)
            gc = pc + nc * 0.028
            append_torus(bm, dlayer, bone_idx, gc, 0.068, 0.0085, M["trim"], rot=(math.radians(90), 0, -s * 0.26), major_seg=20, minor_seg=6)
            temple = eval_bezier([(s * 0.165, gc.y, 0.862), (s * 0.292, -0.08, 0.868), (s * 0.305, 0.04, 0.870)], 6)
            append_tube(bm, dlayer, bone_idx, temple, 0.0068, M["trim"], segs=6)
        pb, nb = head_front_point_and_normal(0.0, 0.862)
        append_tube(bm, dlayer, bone_idx, eval_bezier([(-0.032, pb.y - 0.032, 0.862), (0.0, pb.y - 0.036, 0.870), (0.032, pb.y - 0.032, 0.862)], 5), 0.0068, M["trim"], segs=6)

    elif role == "agency-creative":
        # 06 Baker / Cafe Creative: soft cream baker kerchief headscarf tied in back!
        for s in (-1.0, 1.0):
            pts = eval_bezier([(s * 0.22, 0.02, 0.98), (s * 0.32, -0.01, 0.82), (s * 0.27, -0.03, 0.68)], 7)
            append_tube(bm, dlayer, bone_idx, pts, (0.062, 0.030), hair_m, segs=8)
        # Cream kerchief wrap dome + front rolled brim cleanly over bangs!
        append_ellipsoid(bm, dlayer, bone_idx, (0.0, 0.03, 1.11), (0.345, 0.325, 0.185), M["secondary"], rot=(0.14, 0, 0), u_seg=22, v_seg=12)
        append_torus(bm, dlayer, bone_idx, (0.0, -0.01, 1.04), 0.318, 0.038, M["secondary"], rot=(0.14, 0, 0), major_seg=22, minor_seg=8)
        for s in (-1.0, 1.0):
            knot = eval_bezier([(0.0, 0.32, 0.98), (s * 0.08, 0.37, 0.91), (s * 0.11, 0.34, 0.79)], 5)
            append_tube(bm, dlayer, bone_idx, knot, (0.036, 0.018), M["secondary"], segs=7, flatten_y=0.55)

    elif role == "worker":
        # 06 Botanist: wide-brimmed woven straw sunhat with Forest Moss ribbon!
        for s in (-1.0, 1.0):
            pts = eval_bezier([(s * 0.22, 0.03, 0.96), (s * 0.31, 0.0, 0.80), (s * 0.28, -0.02, 0.67)], 7)
            append_tube(bm, dlayer, bone_idx, pts, (0.062, 0.028), hair_m, segs=8)
        hat_rot = (-0.08, 0.03, 0.0)
        append_ellipsoid(bm, dlayer, bone_idx, (0.0, 0.02, 1.08), (0.49, 0.46, 0.045), M["hat"], rot=hat_rot, u_seg=26, v_seg=10)
        append_ellipsoid(bm, dlayer, bone_idx, (0.0, 0.02, 1.15), (0.275, 0.265, 0.145), M["hat"], rot=hat_rot, u_seg=22, v_seg=12)
        append_torus(bm, dlayer, bone_idx, (0.0, 0.02, 1.115), 0.265, 0.028, M["accent"], rot=hat_rot, major_seg=22, minor_seg=8)

    elif role == "designer":
        # Cozy tilted wool artist beret
        for s in (-1.0, 1.0):
            append_tube(bm, dlayer, bone_idx, eval_bezier([(s * 0.22, 0.02, 1.00), (s * 0.32, -0.01, 0.82), (s * 0.28, -0.03, 0.66)], 7), (0.064, 0.030), hair_m, segs=8)
        brot = (0.08, 0.22, -0.08)
        append_ellipsoid(bm, dlayer, bone_idx, (0.05, 0.015, 1.14), (0.34, 0.32, 0.105), M["trim"], rot=brot, u_seg=22, v_seg=12)
        append_tube(bm, dlayer, bone_idx, eval_bezier([(0.06, 0.02, 1.22), (0.09, 0.03, 1.265)], 4), (0.024, 0.012), M["trim"], segs=6)

    elif role == "frontend-dev":
        # Fluffy hair + leather over-ear headphones
        hb = [(math.cos(math.radians(176 - k * (172 / 12.0))) * 0.335, 0.015, 0.88 + math.sin(math.radians(176 - k * (172 / 12.0))) * 0.355) for k in range(13)]
        append_tube(bm, dlayer, bone_idx, hb, 0.026, M["trim"], segs=8, flatten_y=1.2)
        for s in (-1.0, 1.0):
            append_torus(bm, dlayer, bone_idx, (s * 0.325, 0.015, 0.865), 0.072, 0.030, M["trim"], rot=(0, math.radians(90), 0), major_seg=18, minor_seg=8)
            append_ellipsoid(bm, dlayer, bone_idx, (s * 0.355, 0.015, 0.865), (0.024, 0.068, 0.068), M["accent"], u_seg=12, v_seg=8)

    elif role == "qa-verifier":
        # Flowing curved ponytail + amber brow visor
        append_torus(bm, dlayer, bone_idx, (0.0, 0.31, 0.94), 0.052, 0.020, M["accent"], rot=(math.radians(78), 0, 0), major_seg=16, minor_seg=6)
        append_tube(bm, dlayer, bone_idx, eval_bezier([(0.0, 0.32, 0.94), (0.0, 0.44, 0.90), (0.01, 0.46, 0.72), (0.02, 0.38, 0.58)], 9), [0.048, 0.074, 0.082, 0.076, 0.068, 0.058, 0.048, 0.036, 0.024, 0.012], hair_m, segs=9)
        vp = [head_front_point_and_normal(t * 0.25, 0.975 - 0.015 * t * t)[0] + head_front_point_and_normal(t * 0.25, 0.975 - 0.015 * t * t)[1] * 0.028 for t in [-1 + 2 * k / 8.0 for k in range(9)]]
        append_tube(bm, dlayer, bone_idx, vp, 0.020, M["trim"], segs=8, flatten_y=0.55)

    elif role in ("pm", "po"):
        # Soft cozy shoulder-length bob framing cheeks
        for s in (-1.0, 1.0):
            append_tube(bm, dlayer, bone_idx, eval_bezier([(s * 0.22, 0.02, 1.02), (s * 0.33, -0.02, 0.82), (s * 0.29, -0.04, 0.66)], 8), (0.068, 0.034), hair_m, segs=8, flatten_y=0.75)

    elif role == "specialist":
        # Observatory scholar tilted brim hat (05 sheet!)
        hrot = (-0.06, -0.10, 0.0)
        append_ellipsoid(bm, dlayer, bone_idx, (0.0, 0.02, 1.11), (0.42, 0.40, 0.040), M["primary"], rot=hrot, u_seg=22, v_seg=10)
        append_loft(bm, dlayer, bone_idx, [
            (0.0, 0.02, 1.12, 0.25, 0.24),
            (0.02, 0.04, 1.24, 0.17, 0.17),
            (0.06, 0.07, 1.38, 0.08, 0.08),
            (0.11, 0.11, 1.46, 0.02, 0.02),
        ], M["primary"], segs=16)
        append_torus(bm, dlayer, bone_idx, (0.0, 0.02, 1.14), 0.25, 0.024, M["accent"], rot=hrot, major_seg=20, minor_seg=6)


def append_chibi_body(bm, dlayer, idx: dict, role: str, cfg: dict, M: dict):
    """Compact rounded 1:2 chibi torso, layered apron/overalls/vest, stubby limbs & rounded boots."""
    # Short cozy neck
    append_loft(bm, dlayer, idx["Spine"], [(0, 0, 0.57, 0.088, 0.082), (0, 0, 0.66, 0.074, 0.070)], M["skin"], segs=12)

    # Plump hips/pelvis (Hips bone)
    append_ellipsoid(bm, dlayer, idx["Hips"], (0.0, 0.0, 0.34), (0.195, 0.150, 0.110), M["pants"], u_seg=18, v_seg=10)

    # Compact rounded torso (Spine bone)
    torso_m = M["secondary"] if role in ("architect", "worker") else M["primary"]
    append_loft(bm, dlayer, idx["Spine"], [
        (0.0, 0.0, 0.33, 0.205, 0.158),
        (0.0, 0.0, 0.42, 0.198, 0.152),
        (0.0, 0.0, 0.54, 0.188, 0.140),
        (0.0, 0.0, 0.615, 0.132, 0.105),
    ], torso_m, segs=18)

    # Layered clothing shells matching sheet 06!
    if role == "architect":
        # Forest Moss knit vest shell + leather satchel strap
        append_loft(bm, dlayer, idx["Spine"], [
            (0.0, 0.0, 0.36, 0.214, 0.166),
            (0.0, 0.0, 0.48, 0.204, 0.158),
            (0.0, 0.0, 0.585, 0.155, 0.125),
        ], M["primary"], segs=18)
        append_tube(bm, dlayer, idx["Spine"], eval_bezier([(-0.14, -0.06, 0.58), (0.02, -0.175, 0.45), (0.19, -0.05, 0.35)], 7), 0.022, M["trim"], segs=6, flatten_y=0.5)
        append_ellipsoid(bm, dlayer, idx["Hips"], (0.215, 0.02, 0.34), (0.056, 0.105, 0.095), M["trim"], u_seg=12, v_seg=8)
    elif role == "agency-creative":
        # Cream linen baker apron over warm tunic
        append_ellipsoid(bm, dlayer, idx["Spine"], (0.0, -0.128, 0.43), (0.152, 0.060, 0.148), M["secondary"], u_seg=16, v_seg=10)
        append_torus(bm, dlayer, idx["Spine"], (0.0, -0.005, 0.405), 0.185, 0.026, M["secondary"], major_seg=20, minor_seg=6)
        append_ellipsoid(bm, dlayer, idx["Spine"], (0.0, -0.175, 0.39), (0.075, 0.018, 0.048), M["prop"], u_seg=10, v_seg=6)
    elif role == "worker":
        # Denim overalls shell with sprout emblem
        append_loft(bm, dlayer, idx["Spine"], [
            (0.0, 0.0, 0.32, 0.218, 0.172),
            (0.0, 0.0, 0.42, 0.212, 0.165),
            (0.0, 0.0, 0.53, 0.142, 0.158),
        ], M["overalls"], segs=18)
        for s in (-1.0, 1.0):
            append_tube(bm, dlayer, idx["Spine"], eval_bezier([(s * 0.11, -0.11, 0.52), (s * 0.11, -0.02, 0.61), (s * 0.11, 0.12, 0.50)], 6), 0.026, M["overalls"], segs=6, flatten_y=0.5)
        append_ellipsoid(bm, dlayer, idx["Spine"], (0.0, -0.162, 0.48), (0.032, 0.012, 0.028), M["accent"], u_seg=8, v_seg=6)
    else:
        # Cozy rounded collar / scarf + buttons
        append_torus(bm, dlayer, idx["Spine"], (0.0, -0.005, 0.595), 0.132, 0.038, M["secondary"], rot=(0.10, 0, 0), major_seg=20, minor_seg=8)
        if role in ("overflow-dev", "specialist", "designer"):
            append_tube(bm, dlayer, idx["Spine"], eval_bezier([(-0.04, -0.14, 0.58), (-0.06, -0.175, 0.46), (-0.04, -0.17, 0.36)], 6), (0.036, 0.028), M["secondary"], segs=7, flatten_y=0.55)
        else:
            for bz in (0.50, 0.42):
                append_ellipsoid(bm, dlayer, idx["Spine"], (0.0, -0.150, bz), (0.016, 0.010, 0.016), M["accent"], u_seg=8, v_seg=6)

    # Stubby rounded chibi arms + cozy mitten hands (ArmL / ArmR)
    for bname, s in (("ArmL", -1.0), ("ArmR", 1.0)):
        bidx = idx[bname]
        sleeve_m = M["secondary"] if role in ("architect", "worker") else M["primary"]
        append_ellipsoid(bm, dlayer, bidx, (s * 0.205, 0.0, 0.555), (0.072, 0.070, 0.072), sleeve_m, u_seg=14, v_seg=10)
        append_loft(bm, dlayer, bidx, [
            (s * 0.242, 0.0, 0.375, 0.056, 0.056),
            (s * 0.228, 0.0, 0.470, 0.064, 0.064),
            (s * 0.212, 0.0, 0.555, 0.068, 0.066),
        ], sleeve_m, segs=12)
        append_ellipsoid(bm, dlayer, bidx, (s * 0.246, -0.008, 0.328), (0.052, 0.056, 0.058), M["skin"], u_seg=12, v_seg=8)
        append_ellipsoid(bm, dlayer, bidx, (s * 0.206, -0.036, 0.336), (0.024, 0.026, 0.026), M["skin"], u_seg=8, v_seg=6)

    # Cute held props matching sheet 06!
    if role == "architect":
        # Coffee cup
        append_loft(bm, dlayer, idx["ArmL"], [(-0.265, -0.095, 0.29, 0.044, 0.044), (-0.265, -0.095, 0.39, 0.054, 0.054)], M["prop"], segs=12)
        append_torus(bm, dlayer, idx["ArmL"], (-0.265, -0.095, 0.345), 0.050, 0.012, M["trim"], major_seg=12, minor_seg=6)
    elif role == "agency-creative":
        # Baker wooden rolling pin / watercolor board
        append_rounded_tablet(bm, dlayer, idx["ArmL"], (-0.27, -0.105, 0.34), (0.17, 0.024, 0.17), M["prop"], rot=(0.08, 0.16, 0.32))
        append_ellipsoid(bm, dlayer, idx["ArmL"], (-0.285, -0.125, 0.365), (0.024, 0.012, 0.024), M["accent"], u_seg=8, v_seg=6)
    elif role == "worker":
        # Metal watering can (06 Botanist!)
        append_loft(bm, dlayer, idx["ArmL"], [(-0.285, -0.11, 0.27, 0.070, 0.070), (-0.285, -0.11, 0.38, 0.062, 0.062)], M["metal"], segs=14)
        append_tube(bm, dlayer, idx["ArmL"], [(-0.33, -0.11, 0.31), (-0.42, -0.16, 0.39)], (0.022, 0.012), M["metal"], segs=8)
    elif role == "pm":
        append_rounded_tablet(bm, dlayer, idx["ArmL"], (-0.27, -0.105, 0.33), (0.16, 0.024, 0.19), M["trim"], rot=(0.08, 0.15, 0.34))
        append_rounded_tablet(bm, dlayer, idx["ArmL"], (-0.275, -0.116, 0.33), (0.13, 0.012, 0.16), M["accent"], rot=(0.08, 0.15, 0.34))
    elif role == "backend-dev":
        append_loft(bm, dlayer, idx["ArmR"], [(0.265, -0.095, 0.29, 0.044, 0.044), (0.265, -0.095, 0.37, 0.052, 0.052)], M["prop"], segs=12)

    # Short sturdy chibi legs & chunky rounded boots (LegL / LegR)
    for bname, s in (("LegL", -1.0), ("LegR", 1.0)):
        bidx = idx[bname]
        lx = s * 0.095
        leg_m = M["overalls"] if role == "worker" else M["pants"]
        append_loft(bm, dlayer, bidx, [
            (lx, 0.0, 0.11, 0.068, 0.070),
            (lx, 0.0, 0.23, 0.078, 0.078),
            (lx, 0.0, 0.33, 0.086, 0.084),
        ], leg_m, segs=14)
        append_ellipsoid(bm, dlayer, bidx, (lx, -0.042, 0.066), (0.076, 0.122, 0.060), M["shoes"], u_seg=14, v_seg=10)
        append_loft(bm, dlayer, bidx, [
            (lx, -0.040, 0.002, 0.078, 0.122),
            (lx, -0.040, 0.030, 0.082, 0.126),
        ], M["sole"], segs=14)


def create_chibi_object(scene, role: str, cfg: dict):
    arm_data = bpy.data.armatures.new(f"{role}_Armature")
    arm_obj = bpy.data.objects.new(f"{role}_Rig", arm_data)
    scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    bones_spec = [
        ("Root", None, (0.0, 0.0, 0.0), (0.0, 0.0, 0.12)),
        ("Hips", "Root", (0.0, 0.0, 0.31), (0.0, 0.0, 0.40)),
        ("Spine", "Hips", (0.0, 0.0, 0.40), (0.0, 0.0, 0.62)),
        ("Head", "Spine", (0.0, 0.0, 0.62), (0.0, 0.0, 1.20)),
        ("ArmL", "Spine", (-0.205, 0.0, 0.56), (-0.235, 0.0, 0.32)),
        ("ArmR", "Spine", (0.205, 0.0, 0.56), (0.235, 0.0, 0.32)),
        ("LegL", "Hips", (-0.095, 0.0, 0.31), (-0.095, 0.0, 0.02)),
        ("LegR", "Hips", (0.095, 0.0, 0.31), (0.095, 0.0, 0.02)),
    ]
    eb = arm_data.edit_bones
    bone_names = []
    for name, parent, head, tail in bones_spec:
        b = eb.new(name)
        b.head, b.tail, b.roll = Vector(head), Vector(tail), 0.0
        if parent:
            b.parent = eb[parent]
        bone_names.append(name)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Override colors for the 3 signature sheet-06 roles so they match 06 accurately!
    skin = [174, 126, 94] if role == "architect" else [224, 180, 148] if role == "agency-creative" else cfg["skin"]
    hair = [72, 46, 36] if role == "architect" else [128, 86, 58] if role == "agency-creative" else [74, 52, 40] if role == "worker" else cfg["hair"]
    pri = FOREST_MOSS if role == "architect" else [204, 120, 82] if role == "agency-creative" else [222, 182, 92] if role == "worker" else cfg["primary"]
    sec = CREAM_CANVAS if role in ("architect", "agency-creative") else cfg["secondary"]
    accent = FOREST_MOSS if role == "worker" else cfg["accent"]
    trim = [122, 86, 56] if role == "architect" else cfg["dark_trim"]

    mat_specs = [
        ("skin",         skin,                                  0.78, 0.0, 0.12, 0.0),
        ("skin_shade",   shade_rgb(skin, 0.84),                 0.82, 0.0, 0.10, 0.0),
        ("blush",        blend_rgb(skin, [236, 122, 110], 0.42), 0.84, 0.0, 0.06, 0.0),
        ("hair",         hair,                                  0.68, 0.0, 0.20, 0.0),
        ("hair_dark",    shade_rgb(hair, 0.72),                 0.74, 0.0, 0.14, 0.0),
        ("hair_hi",      shade_rgb(hair, 1.24),                 0.62, 0.0, 0.24, 0.0),
        ("primary",      pri,                                   0.80, 0.0, 0.12, 0.0),
        ("secondary",    sec,                                   0.80, 0.0, 0.12, 0.0),
        ("overalls",     DENIM_BLUE,                            0.82, 0.0, 0.10, 0.0),
        ("hat",          STRAW_GOLD,                            0.84, 0.0, 0.10, 0.0),
        ("pants",        [98, 76, 58] if role == "architect" else cfg["pants"], 0.84, 0.0, 0.10, 0.0),
        ("shoes",        WARM_WALNUT if role in ("architect", "agency-creative", "worker") else cfg["shoes"], 0.66, 0.0, 0.18, 0.0),
        ("sole",         ESPRESSO,                              0.82, 0.0, 0.08, 0.0),
        ("accent",       accent,                                0.56, 0.08, 0.22, 0.16),
        ("trim",         trim,                                  0.52, 0.18, 0.26, 0.0),
        ("prop",         CREAM_CANVAS if role == "agency-creative" else cfg["prop_light"], 0.68, 0.0, 0.18, 0.0),
        ("metal",        [152, 166, 174],                       0.40, 0.45, 0.35, 0.0),
        ("eye_dark",     ESPRESSO,                              0.22, 0.0, 0.42, 0.0),
        ("eye_spec",     [255, 253, 248],                       0.10, 0.0, 0.50, 1.90),
        ("ink",          ESPRESSO,                              0.82, 0.0, 0.08, 0.0),
    ]

    mesh = bpy.data.meshes.new(f"{role}_Mesh")
    M = {}
    for m_i, (mkey, col, rough, met, spec, emit) in enumerate(mat_specs):
        mesh.materials.append(make_solid_material(f"mat_{role}_{mkey}", col, roughness=rough, metallic=met, specular=spec, emission_strength=emit))
        M[mkey] = m_i
    outline_mat_idx = len(mat_specs)
    mesh.materials.append(make_outline_material(f"mat_outline_espresso_{role}", ESPRESSO))

    mesh_obj = bpy.data.objects.new(f"{role}_Body", mesh)
    scene.collection.objects.link(mesh_obj)
    for bname in bone_names:
        mesh_obj.vertex_groups.new(name=bname)

    bm = bmesh.new()
    dlayer = bm.verts.layers.deform.new()
    idx = {n: i for i, n in enumerate(bone_names)}

    append_chibi_head(bm, dlayer, idx["Head"], M)
    append_chibi_hair_and_hat(bm, dlayer, idx["Head"], role, M)
    append_chibi_body(bm, dlayer, idx, role, cfg, M)

    # Bake #44352B Espresso Inverted Hull Outline (skip tiny face decals so eyes/blush/smile stay clean!)
    skip_outline = {M["eye_dark"], M["eye_spec"], M["blush"], M["ink"], M["skin_shade"]}
    append_inverted_hull_outline(bm, dlayer, outline_mat_idx, skip_outline, thickness=0.010)

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    return arm_obj, mesh_obj


# ---------------------------------------------------------------------------
# Companion Critters: Calico Cat & Owl (06_chibi_character_turnaround_sheet.jpg)
# ---------------------------------------------------------------------------

def create_companion_cat(scene):
    arm_data = bpy.data.armatures.new("cat_Armature")
    arm_obj = bpy.data.objects.new("cat_Rig", arm_data)
    scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones
    for name, parent, head, tail in [
        ("Root", None, (0, 0, 0), (0, 0, 0.10)),
        ("Head", "Root", (-0.12, -0.06, 0.12), (-0.16, -0.10, 0.24)),
        ("Tail", "Root", (0.14, 0.06, 0.08), (0.04, -0.14, 0.10)),
    ]:
        b = eb.new(name)
        b.head, b.tail = Vector(head), Vector(tail)
        if parent:
            b.parent = eb[parent]
    bpy.ops.object.mode_set(mode="OBJECT")

    mesh = bpy.data.meshes.new("cat_Mesh")
    mats = [
        make_solid_material("mat_cat_cream", CREAM_CANVAS, roughness=0.82),
        make_solid_material("mat_cat_ginger", GINGER_CAT, roughness=0.82),
        make_solid_material("mat_cat_oak", ROASTED_OAK, roughness=0.84),
        make_solid_material("mat_cat_ink", ESPRESSO, roughness=0.82),
    ]
    for m in mats:
        mesh.materials.append(m)
    outline_idx = len(mats)
    mesh.materials.append(make_outline_material("mat_outline_espresso_cat", ESPRESSO))

    obj = bpy.data.objects.new("cat_Body", mesh)
    scene.collection.objects.link(obj)
    for bname in ("Root", "Head", "Tail"):
        obj.vertex_groups.new(name=bname)

    bm = bmesh.new()
    dlayer = bm.verts.layers.deform.new()
    # Curled sleepy calico body + patches
    append_ellipsoid(bm, dlayer, 0, (0.0, 0.02, 0.11), (0.20, 0.14, 0.11), 0, u_seg=18, v_seg=12)
    append_ellipsoid(bm, dlayer, 0, (0.04, 0.06, 0.16), (0.11, 0.09, 0.075), 1, u_seg=12, v_seg=8)
    append_ellipsoid(bm, dlayer, 0, (0.13, -0.02, 0.12), (0.075, 0.08, 0.065), 2, u_seg=12, v_seg=8)
    # Head + pointed calico ears + sleeping happy curved eyes
    append_ellipsoid(bm, dlayer, 1, (-0.13, -0.07, 0.15), (0.115, 0.105, 0.098), 0, u_seg=16, v_seg=10)
    append_ellipsoid(bm, dlayer, 1, (-0.19, -0.06, 0.23), (0.036, 0.026, 0.048), 1, rot=(0, 0.35, 0), u_seg=8, v_seg=6)
    append_ellipsoid(bm, dlayer, 1, (-0.07, -0.06, 0.23), (0.036, 0.026, 0.048), 2, rot=(0, -0.35, 0), u_seg=8, v_seg=6)
    for ex in (-0.168, -0.095):
        append_tube(bm, dlayer, 1, [(ex - 0.018, -0.165, 0.155), (ex, -0.172, 0.146), (ex + 0.018, -0.165, 0.155)], 0.006, 3, segs=6)
    # Curled fluffy tail
    append_tube(bm, dlayer, 2, eval_bezier([(0.16, 0.06, 0.08), (0.24, -0.06, 0.08), (0.09, -0.17, 0.07), (-0.03, -0.14, 0.06)], 10), (0.040, 0.024), 1, segs=8)

    append_inverted_hull_outline(bm, dlayer, outline_idx, {3}, thickness=0.012)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj.parent = arm_obj
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    build_action(arm_obj, "Idle", [
        (1,  {"Head": (0, 0, 0), "Tail": (0, 0, 0)}, {}),
        (24, {"Head": (3, 0, 4), "Tail": (0, 0, 10)}, {"Root": (0, 0, 0.008)}),
        (48, {"Head": (0, 0, 0), "Tail": (0, 0, 0)}, {}),
    ])
    return arm_obj


def create_companion_owl(scene):
    arm_data = bpy.data.armatures.new("owl_Armature")
    arm_obj = bpy.data.objects.new("owl_Rig", arm_data)
    scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones
    for name, parent, head, tail in [
        ("Root", None, (0, 0, 0), (0, 0, 0.10)),
        ("Head", "Root", (0, 0, 0.24), (0, 0, 0.40)),
    ]:
        b = eb.new(name)
        b.head, b.tail = Vector(head), Vector(tail)
        if parent:
            b.parent = eb[parent]
    bpy.ops.object.mode_set(mode="OBJECT")

    mesh = bpy.data.meshes.new("owl_Mesh")
    mats = [
        make_solid_material("mat_owl_walnut", WARM_WALNUT, roughness=0.82),
        make_solid_material("mat_owl_cream", CREAM_CANVAS, roughness=0.84),
        make_solid_material("mat_owl_beak", OWL_BEAK, roughness=0.60),
        make_solid_material("mat_owl_ink", ESPRESSO, roughness=0.45),
    ]
    for m in mats:
        mesh.materials.append(m)
    outline_idx = len(mats)
    mesh.materials.append(make_outline_material("mat_outline_espresso_owl", ESPRESSO))

    obj = bpy.data.objects.new("owl_Body", mesh)
    scene.collection.objects.link(obj)
    for bname in ("Root", "Head"):
        obj.vertex_groups.new(name=bname)

    bm = bmesh.new()
    dlayer = bm.verts.layers.deform.new()
    append_ellipsoid(bm, dlayer, 0, (0.0, 0.0, 0.19), (0.145, 0.130, 0.165), 0, u_seg=18, v_seg=12)
    append_ellipsoid(bm, dlayer, 0, (0.0, -0.075, 0.16), (0.102, 0.072, 0.115), 1, u_seg=14, v_seg=10)
    for s in (-1.0, 1.0):
        append_ellipsoid(bm, dlayer, 0, (s * 0.138, 0.01, 0.19), (0.036, 0.088, 0.125), 0, rot=(0, -s * 0.15, 0), u_seg=10, v_seg=8)
        append_ellipsoid(bm, dlayer, 0, (s * 0.055, -0.04, 0.025), (0.032, 0.042, 0.018), 2, u_seg=8, v_seg=6)
    append_ellipsoid(bm, dlayer, 1, (0.0, 0.0, 0.34), (0.125, 0.115, 0.105), 0, u_seg=16, v_seg=10)
    for s in (-1.0, 1.0):
        append_ellipsoid(bm, dlayer, 1, (s * 0.095, -0.01, 0.425), (0.032, 0.024, 0.045), 0, rot=(0, s * 0.35, 0), u_seg=8, v_seg=6)
        append_ellipsoid(bm, dlayer, 1, (s * 0.052, -0.095, 0.345), (0.036, 0.016, 0.036), 1, u_seg=10, v_seg=8)
        append_ellipsoid(bm, dlayer, 1, (s * 0.052, -0.109, 0.345), (0.018, 0.010, 0.018), 3, u_seg=8, v_seg=6)
    append_ellipsoid(bm, dlayer, 1, (0.0, -0.118, 0.312), (0.022, 0.028, 0.022), 2, u_seg=8, v_seg=6)

    append_inverted_hull_outline(bm, dlayer, outline_idx, {3}, thickness=0.012)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj.parent = arm_obj
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    build_action(arm_obj, "Idle", [
        (1,  {"Head": (0, 0, -6)}, {}),
        (24, {"Head": (-4, 0, 8)}, {}),
        (48, {"Head": (0, 0, -6)}, {}),
    ])
    return arm_obj


def set_pose(arm_obj, rots: dict, locs: dict | None = None, frame: int = 1):
    locs = locs or {}
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        deg = rots.get(pb.name, (0.0, 0.0, 0.0))
        pb.rotation_euler = Euler((math.radians(deg[0]), math.radians(deg[1]), math.radians(deg[2])), "XYZ")
        pb.location = Vector(locs.get(pb.name, (0.0, 0.0, 0.0)))
        pb.keyframe_insert(data_path="rotation_euler", frame=frame)
        pb.keyframe_insert(data_path="location", frame=frame)


def build_action(arm_obj, name: str, keyframes: list):
    action = bpy.data.actions.new(name=name)
    action.use_fake_user = True
    if not arm_obj.animation_data:
        arm_obj.animation_data_create()
    arm_obj.animation_data.action = action
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)
    for frame, rots, locs in keyframes:
        set_pose(arm_obj, rots, locs, frame=frame)
    for fc in action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, 1, action)
    strip.name = name
    strip.action_frame_start = 1
    strip.action_frame_end = max(f for f, _, _ in keyframes)
    arm_obj.animation_data.action = None


def bake_animations(arm_obj) -> None:
    build_action(arm_obj, "Idle", [
        (1,  {"Spine": (0, 0, 0),  "Head": (0, 0, -4), "ArmL": (-4, 0, 4),  "ArmR": (-4, 0, -4)}, {"Hips": (0, 0, 0)}),
        (24, {"Spine": (3, 0, 0),  "Head": (-3, 0, 5), "ArmL": (-8, 0, 6),  "ArmR": (-6, 0, -6)}, {"Hips": (0, 0, -0.015)}),
        (48, {"Spine": (0, 0, 0),  "Head": (0, 0, -4), "ArmL": (-4, 0, 4),  "ArmR": (-4, 0, -4)}, {"Hips": (0, 0, 0)}),
    ])
    build_action(arm_obj, "Walk", [
        (1,  {"Spine": (6, 0, 0), "Head": (-3, 0, 0), "LegL": (-34, 0, 0), "LegR": (34, 0, 0),  "ArmL": (30, 0, 4),  "ArmR": (-30, 0, -4)}, {"Hips": (0, 0, 0.02)}),
        (7,  {"Spine": (8, 0, 0), "Head": (-2, 0, 0), "LegL": (0, 0, 0),   "LegR": (0, 0, 0),   "ArmL": (0, 0, 4),   "ArmR": (0, 0, -4)},   {"Hips": (0, 0, -0.01)}),
        (13, {"Spine": (6, 0, 0), "Head": (-3, 0, 0), "LegL": (34, 0, 0),  "LegR": (-34, 0, 0), "ArmL": (-30, 0, 4), "ArmR": (30, 0, -4)},  {"Hips": (0, 0, 0.02)}),
        (19, {"Spine": (8, 0, 0), "Head": (-2, 0, 0), "LegL": (0, 0, 0),   "LegR": (0, 0, 0),   "ArmL": (0, 0, 4),   "ArmR": (0, 0, -4)},   {"Hips": (0, 0, -0.01)}),
        (24, {"Spine": (6, 0, 0), "Head": (-3, 0, 0), "LegL": (-34, 0, 0), "LegR": (34, 0, 0),  "ArmL": (30, 0, 4),  "ArmR": (-30, 0, -4)}, {"Hips": (0, 0, 0.02)}),
    ])
    build_action(arm_obj, "SitTyping", [
        (1,  {"Spine": (8, 0, 0), "Head": (-8, 0, -5), "LegL": (-84, 0, 3), "LegR": (-84, 0, -3), "ArmL": (-70, 0, -10), "ArmR": (-58, 0, 10)}, {"Hips": (0, 0.04, -0.06)}),
        (6,  {"Spine": (9, 0, 0), "Head": (-9, 0, -3), "LegL": (-84, 0, 3), "LegR": (-84, 0, -3), "ArmL": (-58, 0, -10), "ArmR": (-72, 0, 10)}, {"Hips": (0, 0.04, -0.06)}),
        (12, {"Spine": (8, 0, 0), "Head": (-7, 0, 5),  "LegL": (-84, 0, 3), "LegR": (-84, 0, -3), "ArmL": (-72, 0, -10), "ArmR": (-60, 0, 10)}, {"Hips": (0, 0.04, -0.06)}),
        (18, {"Spine": (9, 0, 0), "Head": (-9, 0, 2),  "LegL": (-84, 0, 3), "LegR": (-84, 0, -3), "ArmL": (-60, 0, -10), "ArmR": (-70, 0, 10)}, {"Hips": (0, 0.04, -0.06)}),
        (24, {"Spine": (8, 0, 0), "Head": (-8, 0, -5), "LegL": (-84, 0, 3), "LegR": (-84, 0, -3), "ArmL": (-70, 0, -10), "ArmR": (-58, 0, 10)}, {"Hips": (0, 0.04, -0.06)}),
    ])
    build_action(arm_obj, "Thinking", [
        (1,  {"Spine": (-2, 0, 0), "Head": (6, 8, -10), "ArmL": (-14, 0, 10), "ArmR": (-108, 0, 16)}, {"Hips": (0, 0, 0)}),
        (24, {"Spine": (2, 0, 0),  "Head": (-2, -8, 6), "ArmL": (-18, 0, 12), "ArmR": (-114, 0, 20)}, {"Hips": (0, 0, -0.012)}),
        (48, {"Spine": (-2, 0, 0), "Head": (6, 8, -10), "ArmL": (-14, 0, 10), "ArmR": (-108, 0, 16)}, {"Hips": (0, 0, 0)}),
    ])
    build_action(arm_obj, "WhiteboardPoint", [
        (1,  {"Spine": (4, 0, -10), "Head": (-6, 0, -16), "ArmL": (-12, 0, 8),  "ArmR": (-118, 0, -16)}, {"Hips": (0, 0, 0)}),
        (20, {"Spine": (2, 0, 6),   "Head": (-4, 0, 10),  "ArmL": (-18, 0, 12), "ArmR": (-98, 0, -26)},  {"Hips": (0, 0, -0.01)}),
        (40, {"Spine": (4, 0, -10), "Head": (-6, 0, -16), "ArmL": (-12, 0, 8),  "ArmR": (-118, 0, -16)}, {"Hips": (0, 0, 0)}),
    ])
    build_action(arm_obj, "SipCoffee", [
        (1,  {"Spine": (-2, 0, 0), "Head": (2, 0, 4),   "ArmL": (-8, 0, 6), "ArmR": (-38, 0, 8)},  {"Hips": (0, 0, 0)}),
        (16, {"Spine": (-4, 0, 0), "Head": (-10, 0, 2), "ArmL": (-8, 0, 6), "ArmR": (-108, 0, 18)}, {"Hips": (0, 0, -0.012)}),
        (28, {"Spine": (-5, 0, 0), "Head": (-14, 0, 2), "ArmL": (-8, 0, 6), "ArmR": (-114, 0, 20)}, {"Hips": (0, 0, -0.012)}),
        (48, {"Spine": (-2, 0, 0), "Head": (2, 0, 4),   "ArmL": (-8, 0, 6), "ArmR": (-38, 0, 8)},  {"Hips": (0, 0, 0)}),
    ])
    build_action(arm_obj, "WaveTalk", [
        (1,  {"Spine": (0, 0, 4), "Head": (-4, 4, 6),  "ArmL": (-10, 0, 8), "ArmR": (-140, 0, -16)}, {"Hips": (0, 0, 0)}),
        (8,  {"Spine": (2, 0, 2), "Head": (4, -4, 4),  "ArmL": (-10, 0, 8), "ArmR": (-140, 0, -36)}, {"Hips": (0, 0, 0.012)}),
        (16, {"Spine": (0, 0, 4), "Head": (-4, 4, 6),  "ArmL": (-10, 0, 8), "ArmR": (-140, 0, -16)}, {"Hips": (0, 0, 0)}),
        (24, {"Spine": (2, 0, 2), "Head": (4, -4, 4),  "ArmL": (-10, 0, 8), "ArmR": (-140, 0, -36)}, {"Hips": (0, 0, 0.012)}),
        (32, {"Spine": (0, 0, 4), "Head": (-4, 4, 6),  "ArmL": (-10, 0, 8), "ArmR": (-140, 0, -16)}, {"Hips": (0, 0, 0)}),
    ])


def configure_cycles_cpu(scene, res_x: int, res_y: int, samples: int, bg_rgb=CREAM_CANVAS):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.transparent_max_bounces = 8
    try:
        scene.cycles.use_denoising = True
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Standard"

    world = bpy.data.worlds.new("GhibliWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = rgb_lin(bg_rgb, 1.0)
    bg.inputs["Strength"].default_value = 0.88


def add_area_light(scene, name, loc, target, energy, color, size=2.4):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy, ld.color, ld.size = energy, color, size
    obj = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(obj)
    obj.location = Vector(loc)
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


def add_camera(scene, loc, target, lens=54.0):
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cam = bpy.data.objects.new("Cam", cd)
    scene.collection.objects.link(cam)
    cam.location = Vector(loc)
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    return cam


def export_glb(out_glb: Path) -> None:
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


def build_character(role: str, cfg: dict) -> Path:
    clear_scene()
    scene = bpy.context.scene
    scene.render.fps = 24
    arm_obj, _ = create_chibi_object(scene, role, cfg)
    bake_animations(arm_obj)
    out_glb = MODELS_DIR / f"{role}.glb"
    export_glb(out_glb)

    configure_cycles_cpu(scene, 256, 256, samples=22, bg_rgb=CREAM_CANVAS)
    set_pose(arm_obj, {"Head": (-2, 2, 10), "ArmR": (-16, 0, -8), "ArmL": (-14, 0, 8)}, frame=1)
    bpy.context.view_layer.update()
    add_area_light(scene, "SunKey", (-1.8, -2.5, 2.2), (0, 0, 0.85), 95.0, (1.0, 0.96, 0.86), size=3.0)
    add_area_light(scene, "SkyFill", (2.1, -1.9, 1.5), (0, 0, 0.82), 48.0, (0.88, 0.95, 1.0), size=3.2)
    add_area_light(scene, "WarmRim", (0.5, 2.0, 2.1), (0, 0, 0.92), 54.0, (1.0, 0.90, 0.74), size=2.4)
    add_camera(scene, (-0.36, -1.85, 0.94), (0.0, 0.0, 0.82), lens=54.0)
    scene.render.filepath = str(RAW_DIR / f"rendered_{role}.png")
    bpy.ops.render.render(write_still=True)
    print(f"[blender] Exported 1:2 Chibi {out_glb.name} + #44352B outline + 256px portrait")
    return out_glb


def build_companions() -> None:
    for name, builder in (("companion-cat", create_companion_cat), ("companion-owl", create_companion_owl)):
        clear_scene()
        scene = bpy.context.scene
        scene.render.fps = 24
        builder(scene)
        out_glb = MODELS_DIR / f"{name}.glb"
        export_glb(out_glb)
        print(f"[blender] Exported companion {out_glb.name}")


def render_character_showcase(palettes: dict) -> Path:
    clear_scene()
    scene = bpy.context.scene
    configure_cycles_cpu(scene, 960, 540, samples=28, bg_rgb=CREAM_CANVAS)

    floor_mat = make_solid_material("studio_floor", [232, 224, 200], roughness=0.90)
    moss_mat = make_solid_material("studio_moss", MEADOW_SAGE, roughness=0.88)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=3.8, depth=0.10, location=(0, 0, -0.05))
    bpy.context.active_object.data.materials.append(floor_mat)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=2.3, depth=0.04, location=(0, 0.06, 0.01))
    bpy.context.active_object.data.materials.append(moss_mat)

    lineup = [
        ("architect", (-0.98, 0.06, 0.02), math.radians(16), {"Head": (-2, 0, -10), "ArmL": (-26, 0, 10), "ArmR": (-8, 0, -8)}),
        ("agency-creative", (0.0, -0.06, 0.02), math.radians(-6), {"Head": (-2, 4, 6), "ArmL": (-22, 0, 10), "ArmR": (-130, 0, -22)}),
        ("worker", (0.98, 0.06, 0.02), math.radians(-16), {"Head": (0, -2, 10), "ArmL": (-24, 0, 10), "ArmR": (-14, 0, -8)}),
    ]
    for role, loc, rot_z, pose in lineup:
        arm, _ = create_chibi_object(scene, role, palettes[role])
        arm.location, arm.rotation_euler = Vector(loc), Euler((0.0, 0.0, rot_z), "XYZ")
        set_pose(arm, pose, frame=1)

    cat = create_companion_cat(scene)
    cat.location, cat.rotation_euler = Vector((-0.52, -0.46, 0.02)), Euler((0, 0, math.radians(-18)), "XYZ")
    owl = create_companion_owl(scene)
    owl.location, owl.rotation_euler = Vector((0.52, -0.44, 0.02)), Euler((0, 0, math.radians(18)), "XYZ")

    bpy.context.view_layer.update()
    add_area_light(scene, "SunKey", (-3.0, -3.8, 4.0), (0, 0, 0.68), 250.0, (1.0, 0.95, 0.84), size=4.0)
    add_area_light(scene, "SkyFill", (3.6, -2.8, 2.5), (0, 0, 0.65), 110.0, (0.86, 0.94, 1.0), size=4.2)
    add_area_light(scene, "WarmRim", (0.2, 3.4, 3.2), (0, 0, 0.78), 140.0, (1.0, 0.90, 0.74), size=3.4)
    add_camera(scene, (0.0, -3.45, 0.98), (0.0, 0.0, 0.60), lens=48.0)

    out_path = RAW_DIR / "ghibli_3d_characters_showcase.png"
    scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)
    print(f"[blender] Rendered 960x540 1:2 Chibi + Companion showcase -> {out_path.name}")
    return out_path


def main() -> None:
    if not PALETTE_JSON.exists():
        print(f"ERROR: missing {PALETTE_JSON}", file=sys.stderr)
        sys.exit(1)
    palettes = json.loads(PALETTE_JSON.read_text(encoding="utf-8"))
    if "--showcase" in sys.argv:
        render_character_showcase(palettes)
        return
    for role, cfg in palettes.items():
        build_character(role, cfg)
    build_companions()
    render_character_showcase(palettes)
    print(f"[blender] DONE: built {len(palettes)} 1:2 chibi GLB rigs + 2 companions + portraits + showcase")


if __name__ == "__main__":
    main()
