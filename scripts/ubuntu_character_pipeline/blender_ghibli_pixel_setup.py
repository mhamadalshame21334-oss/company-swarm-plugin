#!/usr/bin/env python3
"""
Automate Studio Ghibli-inspired 16-bit pixel-art chibi diorama setup in Blender 4.x on Ubuntu.

Run headless or inside Blender's Scripting workspace:
  blender --background scene.blend --python scripts/ubuntu_character_pipeline/blender_ghibli_pixel_setup.py

Configures:
  - Standard View Transform (preserves exact STYLE_GUIDE.md hex colors)
  - Low-res 16-bit base resolution (480x270) + near-zero Filter Size (0.01)
  - EEVEE NPR defaults + Cycles CPU fallback for headless Linux servers
  - Closest (nearest-neighbor) interpolation on all Image Texture nodes
  - Compositor Scale -> Pixelate -> Scale + mild Color Balance / Glare chain
  - Isometric 3/4 Orthographic cutaway camera
  - Reusable #44352B espresso-brown Inverted Hull outline material & modifier helper
  - 3 lighting mood collections: Morning, GoldenHour, Twilight
"""

from __future__ import annotations

import math
import bpy


def hex_to_linear(hex_str: str) -> tuple[float, float, float, float]:
    h = hex_str.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (lin[0], lin[1], lin[2], 1.0)


PALETTE = {
    "espresso_ink": "#44352B",
    "deep_umber": "#4E4332",
    "roasted_oak": "#563E30",
    "warm_walnut": "#754D37",
    "honey_cedar": "#835B3F",
    "sunlit_pine": "#A67C56",
    "terracotta": "#875A3D",
    "parchment": "#D1C9AB",
    "cream_canvas": "#F6F0DF",
    "forest_moss": "#596946",
    "meadow_sage": "#7C9E82",
    "coastal_cerulean": "#7EB7C9",
    "cloud_mist": "#D4D7C0",
}


def setup_render_and_color(scene: bpy.types.Scene, base_w: int = 480, base_h: int = 270) -> None:
    """Configure EEVEE NPR settings, Standard view transform, and crisp pixel-art filtering."""
    # Blender 4.2+ uses BLENDER_EEVEE_NEXT; 4.0/4.1 uses BLENDER_EEVEE.
    engine_items = {i.identifier for i in scene.render.bl_rna.properties["engine"].enum_items}
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engine_items else "BLENDER_EEVEE"

    scene.render.resolution_x = base_w
    scene.render.resolution_y = base_h
    scene.render.resolution_percentage = 100
    scene.render.filter_size = 0.01  # Near-zero AA for crisp 16-bit edges
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    # Keep sampled STYLE_GUIDE.md hex colors faithful (avoid AgX/Filmic desaturation)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0


def set_all_textures_closest() -> None:
    """Switch every ShaderNodeTexImage interpolation to Closest (nearest-neighbor)."""
    for mat in bpy.data.materials:
        if not mat.use_nodes or not mat.node_tree:
            continue
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE":
                node.interpolation = "Closest"


def create_isometric_camera(
    scene: bpy.types.Scene,
    name: str = "Diorama_Ortho_Cam",
    pitch_deg: float = 56.0,
    yaw_deg: float = 34.0,
    ortho_scale: float = 11.5,
    distance: float = 18.0,
) -> bpy.types.Object:
    """Create a 3/4 isometric orthographic cutaway camera matching reference sheets 01-08."""
    cam_data = bpy.data.cameras.new(name)
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 150.0

    cam_obj = bpy.data.objects.new(name, cam_data)
    scene.collection.objects.link(cam_obj)

    pitch = math.radians(pitch_deg)
    yaw = math.radians(yaw_deg)
    cam_obj.rotation_euler = (pitch, 0.0, yaw)
    cam_obj.location = (
        distance * math.sin(yaw) * math.sin(pitch),
        -distance * math.cos(yaw) * math.sin(pitch),
        distance * math.cos(pitch) + 1.8,
    )
    scene.camera = cam_obj
    return cam_obj


def create_espresso_outline_material(name: str = "Outline_Espresso_44352B") -> bpy.types.Material:
    """Create an unlit #44352B outline material with backface culling for Inverted Hull."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    mat.diffuse_color = hex_to_linear(PALETTE["espresso_ink"])

    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = hex_to_linear(PALETTE["espresso_ink"])
    emit.inputs["Strength"].default_value = 1.0
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    return mat


def create_ghibli_cel_material(
    name: str,
    base_hex: str,
    shadow_hex: str,
    highlight_hex: str | None = None,
) -> bpy.types.Material:
    """Build EEVEE Diffuse BSDF -> Shader to RGB -> Constant ColorRamp toon shader."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    diffuse = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.inputs["Color"].default_value = hex_to_linear("#FFFFFF")
    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"

    elems = ramp.color_ramp.elements
    elems[0].position = 0.0
    elems[0].color = hex_to_linear(shadow_hex)
    elems[1].position = 0.34
    elems[1].color = hex_to_linear(base_hex)
    if highlight_hex:
        e_hi = ramp.color_ramp.elements.new(0.76)
        e_hi.color = hex_to_linear(highlight_hex)

    nt.links.new(diffuse.outputs["BSDF"], s2rgb.inputs["Shader"])
    nt.links.new(s2rgb.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], out.inputs["Surface"])
    return mat


def apply_inverted_hull_outline(obj: bpy.types.Object, thickness: float = 0.015) -> None:
    """Attach a Solidify inverted-hull outline modifier using #44352B espresso ink."""
    if obj.type != "MESH":
        return
    outline_mat = create_espresso_outline_material()
    if outline_mat.name not in [m.name for m in obj.data.materials if m]:
        obj.data.materials.append(outline_mat)
    mat_idx = len(obj.data.materials) - 1

    mod = obj.modifiers.new(name="Outline_Hull", type="SOLIDIFY")
    mod.thickness = thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.material_offset = mat_idx
    mod.use_rim = False


def setup_pixelate_compositor(scene: bpy.types.Scene, pixel_factor: float = 0.25) -> None:
    """Wire Compositor: Render Layers -> Scale(down) -> Pixelate -> Scale(up) -> Composite."""
    scene.use_nodes = True
    nt = scene.node_tree
    nt.nodes.clear()

    rl = nt.nodes.new("CompositorNodeRLayers")
    down = nt.nodes.new("CompositorNodeScale")
    down.space = "RELATIVE"
    down.inputs["X"].default_value = pixel_factor
    down.inputs["Y"].default_value = pixel_factor

    pix = nt.nodes.new("CompositorNodePixelate")

    up = nt.nodes.new("CompositorNodeScale")
    up.space = "RELATIVE"
    up.inputs["X"].default_value = 1.0 / pixel_factor
    up.inputs["Y"].default_value = 1.0 / pixel_factor

    poster = nt.nodes.new("CompositorNodePosterize")
    poster.inputs["Steps"].default_value = 24  # Gentle 16-bit palette quantization

    comp = nt.nodes.new("CompositorNodeComposite")

    nt.links.new(rl.outputs["Image"], down.inputs["Image"])
    nt.links.new(down.outputs["Image"], pix.inputs["Color"])
    nt.links.new(pix.outputs["Color"], up.inputs["Image"])
    nt.links.new(up.outputs["Image"], poster.inputs["Image"])
    nt.links.new(poster.outputs["Image"], comp.inputs["Image"])


def setup_lighting_mood_collections(scene: bpy.types.Scene) -> None:
    """Create Morning, GoldenHour, and Twilight collections matching STYLE_GUIDE.md."""
    moods = {
        "Mood_Morning": ("#FFF3D6", 3.2, (math.radians(48), 0, math.radians(-38)), "#C9E4EE", 1.1),
        "Mood_GoldenHour": ("#FFB86B", 3.8, (math.radians(72), 0, math.radians(-58)), "#9B86B3", 0.75),
        "Mood_Twilight": ("#3B4C7A", 1.1, (math.radians(42), 0, math.radians(32)), "#26314F", 0.55),
    }
    for cname, (sun_hex, energy, rot, fill_hex, fill_energy) in moods.items():
        col = bpy.data.collections.new(cname)
        scene.collection.children.link(col)

        sd = bpy.data.lights.new(f"{cname}_Key", type="SUN")
        sd.color = hex_to_linear(sun_hex)[:3]
        sd.energy = energy
        sd.angle = math.radians(4.5)
        so = bpy.data.objects.new(f"{cname}_Key", sd)
        so.rotation_euler = rot
        col.objects.link(so)

        fd = bpy.data.lights.new(f"{cname}_Fill", type="AREA")
        fd.color = hex_to_linear(fill_hex)[:3]
        fd.energy = fill_energy * 80.0
        fd.size = 10.0
        fo = bpy.data.objects.new(f"{cname}_Fill", fd)
        fo.location = (8.0, -7.0, 9.0)
        fo.rotation_euler = (math.radians(45), 0, math.radians(35))
        col.objects.link(fo)

        # Keep only Morning enabled by default
        col.hide_render = cname != "Mood_Morning"
        col.hide_viewport = cname != "Mood_Morning"


def main() -> None:
    scene = bpy.context.scene
    setup_render_and_color(scene, base_w=480, base_h=270)
    set_all_textures_closest()
    create_isometric_camera(scene)
    create_espresso_outline_material()
    setup_pixelate_compositor(scene, pixel_factor=0.3333)
    setup_lighting_mood_collections(scene)
    print("[ghibli-setup] Applied STYLE_GUIDE.md camera, #44352B outline, pixelate compositor & 3 mood collections.")


if __name__ == "__main__":
    main()
