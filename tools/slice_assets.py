#!/usr/bin/env python3
"""星穹防线 asset pipeline: slice atlases, chroma-key sprites, optimize backgrounds."""
import os, sys, json, math
from collections import deque
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "assets_raw")
OUT = os.path.join(ROOT, "assets")
ATLAS = os.path.join(OUT, "atlas")
BG = os.path.join(OUT, "bg")
os.makedirs(ATLAS, exist_ok=True)
os.makedirs(BG, exist_ok=True)


def clean_watermark(im: Image.Image) -> Image.Image:
    """Patch the generator watermark in the bottom-right corner before slicing."""
    im = im.convert("RGB").copy()
    w, h = im.size
    x0, y0 = int(w * 0.855), int(h * 0.915)
    rh = h - y0
    patch = im.crop((x0, max(0, y0 - rh - 3), w, max(1, y0 - 3))).transpose(Image.FLIP_TOP_BOTTOM)
    patch = patch.resize((w - x0, rh), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
    im.paste(patch, (x0, y0))
    return im


def find_raw(*names):
    for n in names:
        for ext in (".png", ".jpg", ".jpeg", ".webp"):
            p = os.path.join(RAW, n + ext)
            if os.path.exists(p):
                return p
    return None


def key_background(cell: Image.Image, tol=34) -> Image.Image:
    """Remove the uniform dark backdrop connected to the cell border."""
    rgba = np.array(cell.convert("RGBA")).astype(np.int16)
    h, w, _ = rgba.shape
    rgb = rgba[:, :, :3]
    border = np.concatenate([
        rgb[0:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3),
        rgb[:, 0:4].reshape(-1, 3), rgb[:, -4:].reshape(-1, 3),
    ])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(axis=2))
    bgish = dist < tol

    # flood fill background-like pixels connected to border (vectorized dilation)
    seed = np.zeros((h, w), bool)
    seed[0:2, :] = seed[-2:, :] = True
    seed[:, 0:2] = seed[:, -2:] = True
    seed &= bgish
    cur = seed.copy()
    for _ in range(max(h, w) + 4):
        nxt = cur.copy()
        nxt[1:, :] |= cur[:-1, :]
        nxt[:-1, :] |= cur[1:, :]
        nxt[:, 1:] |= cur[:, :-1]
        nxt[:, :-1] |= cur[:, 1:]
        nxt &= bgish
        if np.array_equal(nxt, cur):
            break
        cur = nxt
    bgmask = cur

    # decontaminate: push sprite colors into the removed margin (kills dark fringe)
    colors = rgb.astype(np.uint8).copy()
    known = ~bgmask
    for _ in range(3):
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ys = slice(max(0, dy), h + min(0, dy))
            xs = slice(max(0, dx), w + min(0, dx))
            ys2 = slice(max(0, -dy), h + min(0, -dy))
            xs2 = slice(max(0, -dx), w + min(0, -dx))
            target = ~known[ys, xs] & known[ys2, xs2]
            colors[ys, xs][target] = colors[ys2, xs2][target]
            known[ys, xs] |= target

    alpha = np.where(bgmask, 0, 255).astype(np.uint8)
    out = np.dstack([colors, alpha])
    img = Image.fromarray(out, "RGBA")
    # soften edge a touch, then re-mask the fully removed area
    a = img.getchannel("A").filter(ImageFilter.GaussianBlur(0.6))
    img.putalpha(a)
    # tiny erosion to remove residual halo
    return img


def trim(img: Image.Image, pad=6, alpha_thresh=12) -> Image.Image:
    a = np.array(img.getchannel("A"))
    ys, xs = np.where(a > alpha_thresh)
    if len(xs) == 0:
        return img
    x0, x1 = max(0, xs.min() - pad), min(img.width, xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(img.height, ys.max() + 1 + pad)
    return img.crop((x0, y0, x1, y1))


def square_contain(img: Image.Image, size: int, pad_ratio=0.04) -> Image.Image:
    inner = int(size * (1 - pad_ratio * 2))
    img = img.convert("RGBA")
    img.thumbnail((inner, inner), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(img, ((size - img.width) // 2, (size - img.height) // 2), img)
    return canvas


def build_unit_atlas():
    src = find_raw("units_raw", "生成图片的副本")
    if not src:
        # fall back to the original Chinese filename in project root
        src = os.path.join(ROOT, "生成图片的副本.png")
    im = clean_watermark(Image.open(src))
    cols, rows = 6, 4
    cw, ch = im.width / cols, im.height / rows
    cell = 256
    atlas = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    for r in range(rows):
        for c in range(cols):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            piece = im.crop(box)
            keyed = key_background(piece)
            keyed = trim(keyed, pad=4)
            # normalize so all sprites share the cell's relative scale/ground line
            norm = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
            scale = min((cell - 16) / keyed.width, (cell - 12) / keyed.height)
            nw, nh = max(1, int(keyed.width * scale)), max(1, int(keyed.height * scale))
            keyed = keyed.resize((nw, nh), Image.LANCZOS)
            norm.paste(keyed, ((cell - nw) // 2, cell - nh - 6), keyed)
            atlas.paste(norm, (c * cell, r * cell), norm)
    atlas.save(os.path.join(ATLAS, "units.webp"), quality=92, method=6)
    print("units.png", atlas.size)


def build_icon_atlas():
    src = find_raw("icons_raw", "生成图片 (1)的副本2")
    if not src:
        src = os.path.join(ROOT, "生成图片 (1)的副本2.png")
    im = clean_watermark(Image.open(src))
    cols, rows = 6, 5
    cw, ch = im.width / cols, im.height / rows
    cell = 192
    atlas = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    for r in range(rows):
        for c in range(cols):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            piece = im.crop(box)
            # trim the baked dark margin around each rounded tile
            arr = np.array(piece).astype(np.int16)
            bg = np.median(np.concatenate([
                arr[0:3].reshape(-1, 3), arr[-3:].reshape(-1, 3),
                arr[:, 0:3].reshape(-1, 3), arr[:, -3:].reshape(-1, 3)]), axis=0)
            d = np.abs(arr - bg).sum(axis=2)
            ys, xs = np.where(d > 40)
            if len(xs) > 10:
                pad = 4
                piece = piece.crop((max(0, xs.min() - pad), max(0, ys.min() - pad),
                                    min(piece.width, xs.max() + 1 + pad),
                                    min(piece.height, ys.max() + 1 + pad)))
            sq = square_contain(piece, cell, 0.02)
            # rounded-corner alpha so the tiles sit cleanly on UI panels
            mask = Image.new("L", (cell, cell), 0)
            dr = ImageDraw.Draw(mask)
            dr.rounded_rectangle((1, 1, cell - 2, cell - 2), radius=int(cell * 0.19), fill=255)
            sq.putalpha(mask)
            atlas.paste(sq, (c * cell, r * cell), sq)
    atlas.save(os.path.join(ATLAS, "icons.webp"), quality=90, method=6)
    print("icons.png", atlas.size)


def build_vfx_atlas():
    src = find_raw("vfx_raw", "生成图片的副本2")
    if not src:
        src = os.path.join(ROOT, "生成图片的副本2.png")
    im = clean_watermark(Image.open(src))
    cols, rows = 5, 4
    cw, ch = im.width / cols, im.height / rows
    cell = 224
    atlas = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    yy, xx = np.mgrid[0:cell, 0:cell]
    edge = np.minimum(np.minimum(xx, cell - 1 - xx), np.minimum(yy, cell - 1 - yy))
    fade = 13.0
    m = np.clip(edge / fade, 0, 1)
    m = m * m * (3 - 2 * m)
    for r in range(rows):
        for c in range(cols):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            piece = im.crop(box).resize((cell, cell), Image.LANCZOS).convert("RGBA")
            arr = np.array(piece)
            arr[:, :, 3] = (arr[:, :, 3] * m).astype(np.uint8)
            piece = Image.fromarray(arr, "RGBA")
            atlas.paste(piece, (c * cell, r * cell), piece)
    atlas.save(os.path.join(ATLAS, "vfx.webp"), quality=90, method=6)
    print("vfx.webp", atlas.size)


def build_bg():
    themes = [
        ("desert", "生成图片.png"),
        ("ice", "生成图片 (1)的副本.png"),
        ("lava", "生成图片 (1).png"),
        ("cyber", "生成图片 (3).png"),
        ("void", "生成图片 (2).png"),
    ]
    for name, fname in themes:
        p = os.path.join(ROOT, fname)
        if not os.path.exists(p):
            print("missing", p); continue
        im = clean_watermark(Image.open(p))
        im = im.resize((1920, 1080), Image.LANCZOS)
        im.save(os.path.join(BG, name + ".jpg"), quality=82, optimize=True, progressive=True)
        print("bg", name, "ok")


def build_enemy_atlas():
    src = find_raw("enemies_raw")
    if not src:
        print("no enemies_raw yet")
        return
    im = clean_watermark(Image.open(src))
    # detect grid from aspect ratio; prefer 6x4, fall back to 6x5
    cols, rows = (6, 4) if im.width / im.height < 1.6 else (6, 4)
    # if the image is close to 6:5 (taller), use 6x5
    if im.width / im.height < 1.45:
        cols, rows = 6, 5
    cw, ch = im.width / cols, im.height / rows
    cell = 256
    atlas = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    for r in range(rows):
        for c in range(cols):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            piece = key_background(im.crop(box))
            piece = trim(piece, 4)
            norm = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
            scale = min((cell - 16) / piece.width, (cell - 12) / piece.height)
            nw, nh = max(1, int(piece.width * scale)), max(1, int(piece.height * scale))
            piece = piece.resize((nw, nh), Image.LANCZOS)
            norm.paste(piece, ((cell - nw) // 2, cell - nh - 6), piece)
            atlas.paste(norm, (c * cell, r * cell), norm)
    atlas.save(os.path.join(ATLAS, "enemies.webp"), quality=92, method=6)
    print("enemies.png", atlas.size, (cols, rows))


def build_boss_atlas():
    src = find_raw("bosses_raw")
    if not src:
        print("no bosses_raw yet")
        return
    im = clean_watermark(Image.open(src))
    cols, rows = 3, 2
    cw, ch = im.width / cols, im.height / rows
    cell = 320
    atlas = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    for r in range(rows):
        for c in range(cols):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            piece = key_background(im.crop(box))
            piece = trim(piece, 4)
            norm = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
            scale = min((cell - 16) / piece.width, (cell - 12) / piece.height)
            nw, nh = max(1, int(piece.width * scale)), max(1, int(piece.height * scale))
            piece = piece.resize((nw, nh), Image.LANCZOS)
            norm.paste(piece, ((cell - nw) // 2, cell - nh - 4), piece)
            atlas.paste(norm, (c * cell, r * cell), norm)
    atlas.save(os.path.join(ATLAS, "bosses.webp"), quality=92, method=6)
    print("bosses.png", atlas.size)


if __name__ == "__main__":
    build_unit_atlas()
    build_icon_atlas()
    build_vfx_atlas()
    build_bg()
    build_enemy_atlas()
    build_boss_atlas()
    print("done")
