"""Pack the inspected CC0 art and paint original room scenery at native 1×."""
import hashlib
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
PULSE = ROOT / ".asset-staging" / "pulse"
PULSE_URL = "https://edfaygo.itch.io/pulse-everyday-streets-1616"
INK = "#292332"
entries = []
props = {}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def register(key, runtime, *, sources=(), original=False, frames=None, url="", creator="", license_id=""):
    path = PUBLIC / runtime
    item = {
        "key": key, "runtimePath": runtime, "sha256": digest(path),
        "sourceUrl": url or (PULSE_URL if sources else None),
        "creator": creator or ("Pulse Games; original additions by the project" if sources and original
                               else "Pulse Games" if sources else "One Day, Together"),
        "license": license_id or ("CC0-1.0" if sources else "Original project artwork"),
        "sourceFile": [{"path": f, "sha256": digest(PULSE / f)} for f in sources],
        "original": original,
    }
    if path.suffix == ".png":
        with Image.open(path) as image:
            item["width"], item["height"] = image.size
    if frames:
        item["frames"] = frames
    entries.append(item)


def save(key, folder, image, **metadata):
    runtime = f"assets/{folder}/{key}.png"
    path = PUBLIC / runtime
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, optimize=True)
    register(key, runtime, **metadata)


def recolor(image, palette):
    image = image.convert("RGBA")
    from PIL.ImageColor import getrgb
    colors = {(*getrgb(before), 255): (*getrgb(after), 255) for before, after in palette.items()}
    image.putdata([colors.get(pixel, pixel) for pixel in image.get_flattened_data()])
    return image


def pulse(path, palette=None):
    image = Image.open(PULSE / path).convert("RGBA")
    return recolor(image, palette) if palette else image


outfits = {
    "player": ("npc1", {"#226670": "#af5774", "#184a54": "#703d62", "#328690": "#dc8692", "#344866": "#494163", "#9e6844": "#dba37d"}),
    "partner": ("npc2", {"#b2bed0": "#638d81", "#8c98ac": "#3e655e", "#d8e2ee": "#95ae91", "#ba3a3a": "#e2bf85", "#9e6844": "#b67e57"}),
}
directions = ["down", "up", "left", "right"]
for key, (npc, palette) in outfits.items():
    source = f"npc/{npc}_sheet.png"
    image = pulse(source, palette)
    assert image.size == (64, 64)
    for row, direction in enumerate(directions):
        for column in range(4):
            area = (column * 16, row * 16, (column + 1) * 16, (row + 1) * 16)
            direction_file = f"npc/{npc}_{direction}_{column + 1}.png"
            assert pulse(source).crop(area).tobytes() == pulse(direction_file).tobytes()
    if key == "player":
        # Longer side locks and a small hair clip replace the base hoodie silhouette.
        for r in range(4):
            for c in range(4):
                x, y = c * 16, r * 16
                draw = ImageDraw.Draw(image)
                for dx in ([4, 11] if r < 2 else [4 if r == 2 else 11]):
                    draw.line((x + dx, y + 6, x + dx, y + 9), fill="#34253a")
                if r != 1:
                    draw.point((x + (10 if r != 3 else 5), y + 5), fill="#f3c488")
    save(key, "sprites", image, sources=[source], original=True, frames={
        "width": 16, "height": 16, "rows": directions, "columns": 4, "idleColumn": 0, "walkFps": 8,
    })

barista_source = "npc/npc2_sheet.png"
save("barista", "props", pulse(barista_source, {
    "#1e1814": "#473040", "#b2bed0": "#ac7865", "#8c98ac": "#704d5c",
    "#d8e2ee": "#d2a47d", "#9e6844": "#e0ab7b",
}).crop((0, 0, 16, 16)), sources=[barista_source])

terrain = [
    ("terrain_day/classroom_tile.png", {"#d6dae0": "#c5bab4", "#bcc1c8": "#baaeb0", "#9ea4ac": "#ada1aa"}),
    ("terrain_day/classroom_tile.png", {"#d6dae0": "#c7bfb9", "#bcc1c8": "#bfb4b2", "#9ea4ac": "#ada1aa"}),
    ("terrain_day/wood_floor_1.png", {"#5e3e22": "#855452", "#7e5830": "#9b6658", "#be945c": "#b78465", "#9e7442": "#aa725d"}),
    ("terrain_day/wood_floor_2.png", {"#5e3e22": "#855452", "#7e5830": "#9b6556", "#be945c": "#ba8765", "#9e7442": "#ab735c"}),
    ("terrain_day/wood_floor_1.png", {"#5e3e22": "#8b5952", "#7e5830": "#a16d58", "#be945c": "#c4916e", "#9e7442": "#b28264"}),
    ("terrain_day/wood_floor_2.png", {"#5e3e22": "#8b5952", "#7e5830": "#a3715a", "#be945c": "#c99773", "#9e7442": "#b68865"}),
    ("terrain_night/sidewalk.png", {"#4c4d53": "#4d526e", "#3f4044": "#434862", "#606372": "#575c7b", "#565861": "#505571"}),
    ("terrain_night/sidewalk.png", {"#4c4d53": "#4b506d", "#3f4044": "#414760", "#606372": "#555977", "#565861": "#4e536f"}),
]
atlas = Image.new("RGBA", (272, 16))
for col, (path, palette) in enumerate(terrain):
    atlas.paste(pulse(path, palette), (col * 16, 0))
tile_draw = ImageDraw.Draw(atlas)
for col, (base, shade) in enumerate([
    ("#a3929d", "#aa9ba5"), ("#957365", "#a07c69"), ("#a66e73", "#b17b7d"), ("#626385", "#737393"),
    ("#8c8190", "#aea0aa"), ("#714957", "#a16865"), ("#714a55", "#9b6861"), ("#30344f", "#606283"),
    ("#000000", "#000000"),
], 8):
    x = col * 16
    tile_draw.rectangle((x, 0, x + 15, 15), fill=base)
    if col < 12:
        for dx, dy in [(1, 2), (8, 10), (4, 14), (13, 5), (10, 1)]:
            tile_draw.line((x + dx, dy, x + dx + 1, dy), fill=shade)
    else:
        tile_draw.line((x, 0, x + 15, 0), fill=shade)
        tile_draw.line((x, 14, x + 15, 14), fill=INK)
save("world", "tilesets", atlas, sources=list(dict.fromkeys(path for path, _ in terrain)), original=True)


def canvas(w, h):
    image = Image.new("RGBA", (w, h))
    return image, ImageDraw.Draw(image)


def box(draw, x, y, w, h, fill, edge=None):
    draw.rectangle((x, y, x + w - 1, y + h - 1), fill=fill, outline=edge)


portrait_layout = json.loads((ROOT / "src/content/portraits.json").read_text())
portrait_palettes = {
    "player": ("#352635", "#503241", "#744657", "#e2a985", "#bd795d", "#f4c29b", "#af5774", "#784360", "#db8895"),
    "partner": ("#2a252f", "#3c303b", "#5c4550", "#bf8863", "#9b604f", "#e0a17b", "#638d81", "#3b655f", "#9ab495"),
    "npc": ("#3c2b36", "#5d3d45", "#855661", "#dfaa83", "#b27961", "#f1be92", "#ac7865", "#704d5c", "#e0ab7b"),
}


def portrait(speaker, expression):
    im, d = canvas(48, 48)
    hair_dark, hair, hair_light, skin, shade, light, outfit, outfit_dark, outfit_light = portrait_palettes[speaker]
    d.polygon([(5, 47), (7, 42), (11, 39), (19, 36), (30, 36), (39, 40), (43, 45), (44, 47)], fill=outfit_dark, outline=INK)
    d.polygon([(10, 43), (16, 40), (21, 38), (29, 38), (36, 40), (40, 45), (40, 47), (8, 47)], fill=outfit)
    d.line((11, 42, 17, 40), fill=outfit_light, width=2)
    d.line((33, 40, 38, 43), fill=outfit_dark, width=2)
    box(d, 20, 30, 9, 10, shade)
    box(d, 21, 34, 6, 6, skin)
    d.polygon([(18, 37), (24, 41), (29, 37), (28, 42), (22, 44), (19, 42)], fill=outfit_light)

    if speaker == "player":
        d.polygon([(9, 36), (8, 21), (9, 13), (14, 7), (21, 4), (30, 4), (36, 8),
                   (40, 14), (41, 26), (38, 37), (34, 40), (31, 38), (33, 28), (15, 30), (15, 39), (11, 40)], fill=hair_dark)
        d.polygon([(10, 18), (13, 11), (20, 6), (29, 5), (35, 9), (38, 17), (35, 21),
                   (11, 25), (12, 35), (10, 35)], fill=hair)
        d.line((13, 13, 19, 8), fill=hair_light, width=2)
        d.line((21, 7, 30, 7), fill=hair_light)
    else:
        d.polygon([(10, 23), (10, 15), (13, 9), (19, 6), (27, 4), (33, 7), (37, 8), (40, 15),
                   (39, 25), (34, 30), (11, 28)], fill=hair_dark)
        d.polygon([(12, 17), (15, 10), (23, 7), (28, 6), (33, 9), (37, 10), (38, 14), (34, 19), (14, 23)], fill=hair)
        d.line((16, 11, 24, 8), fill=hair_light, width=2)
        d.line((26, 8, 31, 9), fill=hair_light)

    if speaker == "player":
        d.polygon([(14, 19), (19, 14), (30, 13), (37, 18), (36, 28), (32, 33), (27, 37),
                   (23, 36), (18, 32), (15, 28)], fill=shade, outline=hair_dark)
        d.polygon([(16, 20), (20, 16), (29, 15), (35, 19), (34, 28), (30, 32), (26, 35),
                   (23, 34), (19, 30), (17, 27)], fill=skin)
        d.polygon([(17, 22), (21, 16), (29, 16), (33, 20), (32, 26), (27, 30), (22, 29), (18, 26)], fill=light)
        d.point((25, 26), fill=shade)
        d.point((26, 25), fill="#f8c9a5")
    elif speaker == "partner":
        d.polygon([(13, 18), (19, 13), (31, 13), (38, 18), (39, 27), (36, 33), (33, 36),
                   (21, 36), (16, 32), (13, 28)], fill=shade, outline=hair_dark)
        d.polygon([(15, 19), (20, 15), (31, 15), (37, 19), (37, 28), (33, 33), (30, 34),
                   (21, 34), (17, 30), (15, 26)], fill=skin)
        d.polygon([(17, 21), (22, 16), (31, 16), (35, 21), (33, 27), (29, 30), (20, 28)], fill=light)
        d.line((27, 24, 27, 27, 29, 27), fill=shade)
        d.line((23, 34, 30, 34), fill="#a66a54")
    else:
        d.polygon([(14, 17), (18, 13), (24, 11), (32, 13), (37, 17), (39, 22), (38, 29),
                   (35, 33), (30, 35), (22, 35), (17, 32), (13, 28), (12, 22)], fill=shade, outline=hair_dark)
        d.polygon([(15, 18), (20, 14), (27, 13), (33, 15), (37, 20), (37, 27), (34, 31), (29, 33),
                   (21, 33), (16, 29), (14, 24)], fill=skin)
        d.polygon([(16, 21), (21, 15), (28, 14), (34, 18), (34, 25), (31, 28), (21, 28), (16, 26)], fill=light)
        box(d, 25, 25, 2, 2, shade)
    box(d, 13, 24, 3, 4, shade)
    box(d, 14, 24, 2, 2, skin)

    if speaker == "player":
        d.polygon([(12, 16), (16, 11), (28, 10), (35, 13), (37, 18), (32, 18), (28, 15),
                   (25, 19), (22, 19), (17, 22), (14, 26), (12, 24)], fill=hair_dark)
        d.line((16, 15, 24, 12), fill=hair)
        d.line((28, 11, 32, 13), fill=hair_light)
        d.line((32, 16, 35, 19), fill="#f3c488", width=2)
        box(d, 15, 30, 2, 2, "#efc99b")
    else:
        d.polygon([(12, 17), (18, 13), (22, 11), (30, 11), (37, 16), (36, 21), (33, 17),
                   (31, 17), (30, 15), (25, 15), (21, 17), (16, 19), (14, 24)], fill=hair_dark)
        if speaker == "npc":
            d.line((15, 14, 21, 12), fill="#d2a47d", width=2)
            d.line((28, 41, 30, 47), fill="#f1c899", width=2)
        else:
            d.line((17, 16, 25, 12), fill=hair)
            box(d, 34, 44, 3, 2, "#e2bf85")

    eye = "#372630"
    mouth = "#834757"
    eyes = (19, 29) if speaker == "player" else (18, 31) if speaker == "partner" else (18, 30)
    if speaker == "partner":
        d.line((18, 21, 22, 20), fill=hair_dark)
        d.line((30, 20, 34, 21), fill=hair_dark)
    if expression == "smile":
        for x in eyes:
            d.line((x, 24, x+1, 22, x+2, 22, x+3, 24), fill=eye)
        d.polygon([(21 if speaker == "partner" else 22, 29), (30 if speaker == "partner" else 29, 29),
                   (27, 32), (24, 32)], fill=mouth)
        d.line((24, 29, 27, 29), fill="#f9dcbc")
    elif expression == "shy":
        for x in eyes:
            d.line((x, 24, x+3, 25), fill=eye)
            d.point((x+3, 26), fill=eye)
        d.line((24, 30, 26, 31, 28, 30), fill=mouth)
    elif expression == "surprised":
        for x in eyes:
            d.line((x, 20, x+3, 19), fill=hair)
            box(d, x, 22, 4, 4, "#f8d7b6")
            box(d, x+1, 22, 2, 4, eye)
        d.ellipse((23, 27, 28, 32), fill=mouth)
        d.point((25, 31), fill="#c17877")
    else:
        for x in eyes:
            d.line((x, 23, x+3, 23), fill=eye)
            box(d, x+1, 23, 2, 3 if speaker == "player" else 2, eye)
            if speaker == "player":
                d.point((x, 25), fill="#ffe3bb")
            if expression == "soft":
                d.line((x, 21, x+2, 20), fill=shade)
                d.point((x+2, 24), fill="#f1c3a2")
        if expression == "soft":
            d.line((23, 30, 26, 31, 29, 29), fill=mouth)
        else:
            d.line((23, 30, 27, 30), fill=mouth)
    if expression in ("smile", "shy", "soft"):
        blush = "#cf8180" if speaker != "partner" else "#b8736c"
        box(d, 17, 27, 4 if expression == "shy" else 3, 2, blush)
        box(d, 31, 27, 4 if expression == "shy" else 3, 2, blush)
    if speaker == "npc":
        for x in (16, 28):
            d.rounded_rectangle((x, 20, x+8, 27), radius=2, outline="#704a5a")
            d.line((x+2, 21, x+3, 21), fill="#f5d4ad")
        d.line((24, 23, 28, 23), fill="#704a5a")
        d.point((18, 29), fill="#a66f67")
        d.point((33, 29), fill="#a66f67")
    return im


portraits = Image.new("RGBA", (48 * len(portrait_layout["expressions"]), 48 * len(portrait_layout["speakers"])))
for row, speaker in enumerate(portrait_layout["speakers"]):
    for col, expression in enumerate(portrait_layout["expressions"]):
        portraits.alpha_composite(portrait(speaker, expression), (col * 48, row * 48))
save("dialogue", "portraits", portraits, original=True)
entries[-1]["portraitLayout"] = portrait_layout


def dot_text(draw, xy, label, color):
    font = ImageFont.load_default(size=8)
    mask = Image.new("L", (120, 13))
    ImageDraw.Draw(mask).text((0, 0), label, fill=255, font=font, stroke_width=0)
    for y in range(13):
        for x in range(120):
            if mask.getpixel((x, y)) > 112:
                draw.point((xy[0] + x, xy[1] + y), fill=color)


def cloud(draw, x, y, color):
    draw.polygon([(x, y+7), (x+11, y+7), (x+11, y+3), (x+24, y+3), (x+24, y),
                  (x+42, y), (x+42, y+3), (x+55, y+3), (x+55, y+8), (x+70, y+8), (x+70, y+11), (x, y+11)], fill=color)


def skyline(draw, seed, horizon, color, lights, max_height):
    rng = random.Random(seed)
    x = -4
    while x < 480:
        width, height = rng.randrange(8, 27), rng.randrange(8, max_height)
        y = horizon - height
        box(draw, x, y, width, height, color)
        if height > 22:
            box(draw, x + width // 2, y - 3, 1, 4, color)
        for win_y in range(y + 4, horizon - 2, 5):
            for win_x in range(x + 3, x + width - 2, 4):
                if rng.random() < .32:
                    box(draw, win_x, win_y, 2, 1, rng.choice(lights))
        x += width + rng.randrange(1, 6)


def strip(colors):
    image, draw = canvas(480, 96)
    for top, bottom, color in colors:
        box(draw, 0, top, 480, bottom - top, color)
    return image, draw


def window(draw, x, y, w, h, color, frame, horizon="#b48f9e"):
    box(draw, x, y, w, h, color, INK)
    box(draw, x + 2, y + h - 5, w - 4, 3, horizon)
    draw.line((x + w//2, y + 1, x + w//2, y + h - 2), fill=frame)
    draw.line((x + 2, y + h//2, x + w - 3, y + h//2), fill=frame)
    box(draw, x - 2, y + h - 2, w + 4, 3, frame, INK)


def signage(draw, x, y, text, width):
    box(draw, x + 2, y + 2, width, 14, "#5f4d5e")
    box(draw, x, y, width, 14, "#393548", INK)
    dot_text(draw, (x + 5, y + 2), text, "#f7d692")


image, draw = strip([(0, 27, "#777f9e"), (27, 47, "#a09ab0"), (47, 59, "#d8a9ac"),
                     (59, 70, "#f1bdab"), (70, 85, "#d7b5af"), (85, 96, "#8a798c")])
draw.ellipse((315, 24, 348, 57), fill="#ffddb1")
for x, y, color in [(12, 36, "#cdb1b6"), (85, 48, "#e0b9be"), (199, 28, "#b5a0b5"),
                    (270, 50, "#f2c3ba"), (374, 42, "#dfb3be"), (429, 51, "#f0c7bc")]:
    cloud(draw, x, y, color)
skyline(draw, 7, 69, "#9c829b", ["#deb3b8", "#e4baad"], 18)
box(draw, 0, 73, 480, 7, "#87818e")
for x in range(14, 480, 25):
    box(draw, x, 76, 11, 1, "#cdb9ac")
# An aircraft on the apron, with the tail and wings in silhouette.
draw.polygon([(271, 68), (285, 68), (280, 57), (285, 57), (298, 66), (343, 66), (354, 69),
              (351, 72), (325, 73), (314, 80), (308, 80), (315, 72), (272, 72)], fill="#534f69")
draw.line((292, 68, 344, 68), fill="#fbdbc4")
for x in [293, 300, 307, 314, 321, 328]:
    box(draw, x, 69, 2, 1, "#a29aad")
box(draw, 0, 0, 480, 11, "#41394f")
box(draw, 0, 83, 480, 5, "#4b4055")
box(draw, 0, 88, 480, 8, "#a696a2")
for x in [0, 78, 156, 236, 315, 394, 475]:
    box(draw, x, 9, 5, 76, "#54495f")
    box(draw, x + 1, 10, 1, 72, "#7f7187")
draw.line((0, 58, 479, 58), fill="#79677b")
for x in [20, 103, 168, 247, 333, 410]:
    draw.line((x, 24, x + 21, 14), fill="#b1aac0")
    draw.line((x + 6, 26, x + 16, 21), fill="#b1aac0")
signage(draw, 24, 14, "ARRIVALS   >", 79)
signage(draw, 369, 14, "EXIT  01", 52)
save("airport", "scenery", image, original=True)

image, draw = strip([(0, 10, "#403644"), (10, 53, "#916561"), (53, 81, "#b98c70"), (81, 87, "#6d4b53"), (87, 96, "#b07965")])
for x in range(4, 480, 27):
    box(draw, x, 26, 15, 1, "#a67467")
    box(draw, x + 8, 44, 17, 1, "#82535c")
    box(draw, x + 1, 76, 19, 1, "#c49778")
for x in (53, 254, 338):
    window(draw, x, 28, 57, 46, "#e7ad92", "#654d5b", "#9a8a8c")
    if x == 338:
        draw.polygon([(x+3, 44), (x+9, 44), (x+12, 40), (x+22, 40), (x+23, 43),
                      (x+27, 43), (x+27, 46), (x+3, 46)], fill="#f5c7a0")
    box(draw, x, 25, 57, 7, "#654d5b")
    for dx in range(0, 56, 8):
        box(draw, x + dx, 26, 4, 7, "#b77475")
signage(draw, 145, 26, "CORNER CAFE", 66)
box(draw, 157, 46, 43, 24, "#473847", INK)
for i, width in enumerate((24, 29, 19)):
    box(draw, 164, 51 + i * 5, width, 1, "#ba9290")
for x in (30, 229, 430):
    box(draw, x, 11, 1, 22, "#403644")
    draw.polygon([(x-5, 36), (x-3, 31), (x+3, 31), (x+5, 36)], fill="#e6ab79")
    box(draw, x - 2, 37, 5, 2, "#f6cd95")
save("cafe", "scenery", image, original=True)

image, draw = strip([(0, 9, "#40313e"), (9, 71, "#b28275"), (71, 84, "#986763"), (84, 89, "#62434e"), (89, 96, "#a16f62")])
for x in range(14, 480, 18):
    draw.line((x, 10, x, 70), fill="#ad7a70")
for x in (45, 210):
    window(draw, x, 24, 56, 48, "#cb8b87", "#695064", "#9d6d7c")
    box(draw, x - 8, 19, 3, 49, "#604354")
    box(draw, x + 61, 19, 3, 49, "#604354")
    box(draw, x - 6, 19, 65, 5, "#e3a79a", "#80566a")
    draw.polygon([(x-5, 23), (x+8, 23), (x+7, 48), (x+3, 57), (x-6, 60)], fill="#d6958a")
    draw.polygon([(x+48, 23), (x+61, 23), (x+62, 60), (x+53, 57), (x+49, 48)], fill="#d6958a")
for x, y, color in [(143, 34, "#6a707c"), (166, 38, "#b77d86"), (307, 26, "#6b6f83")]:
    box(draw, x, y, 17, 22, "#795564", INK)
    box(draw, x+2, y+2, 13, 18, "#f1c4a3")
    box(draw, x+4, y+5, 9, 12, color)
    draw.polygon([(x+4, y+16), (x+8, y+10), (x+13, y+16)], fill="#f2be95")
box(draw, 346, 47, 85, 4, "#654752")
for x, color in [(357, "#6d7973"), (366, "#c18878"), (391, "#8e6680"), (405, "#d3a076")]:
    box(draw, x, 33, 6, 14, color, "#624453")
    box(draw, x + 2, 37, 2, 1, "#e9c19d")
save("home", "scenery", image, original=True)

image, draw = strip([(0, 31, "#222640"), (31, 55, "#303452"), (55, 71, "#413d60"),
                     (71, 84, "#4f4466"), (84, 96, "#383854")])
rng = random.Random(1203)
for _ in range(124):
    x, y = rng.randrange(480), rng.randrange(3, 65)
    draw.point((x, y), fill=rng.choice(["#777393", "#8981a2", "#aaa1b0", "#e1c3b1"]))
draw.ellipse((342, 13, 365, 36), fill="#f8d8ac")
draw.ellipse((350, 10, 370, 31), fill="#222640")
for x, y in [(68, 18), (177, 28), (280, 14), (420, 26), (320, 41)]:
    draw.line((x - 2, y, x + 2, y), fill="#dcc0ab")
    draw.line((x, y - 2, x, y + 2), fill="#dcc0ab")
    draw.point((x, y), fill="#ffe4b5")
skyline(draw, 14, 88, "#36334f", ["#8d7286", "#b58782"], 30)
skyline(draw, 34, 93, "#2c2e4a", ["#8d7a98", "#c69c87", "#a57c8e"], 25)
box(draw, 0, 86, 480, 3, "#24243f")
box(draw, 0, 86, 480, 1, "#8180a0")
for x in range(8, 480, 20):
    box(draw, x, 78, 2, 18, "#262644")
    box(draw, x, 79, 1, 11, "#646282")
box(draw, 0, 78, 480, 2, "#777394")
for x in range(12, 470, 14):
    arc = round(7 * (1 - ((x % 144 - 72) / 72) ** 2))
    draw.point((x, 77 + arc), fill="#edbb8a")
    draw.point((x + 1, 77 + arc), fill="#bd8b84")
save("rooftop", "scenery", image, original=True)


def asset(name, w, h, depth=0, sources=()):
    image, draw = canvas(w, h)
    props[name] = (image, depth, sources)
    return image, draw


def shadow(draw, w, h):
    draw.ellipse((2, h - 9, w - 3, h - 1), fill="#362a396f")


plant_source = "props/potted_plant.png"
im, d = asset("plant", 24, 29, sources=[plant_source])
shadow(d, 24, 29)
box(d, 7, 17, 10, 9, "#aa736b", INK)
box(d, 6, 16, 12, 4, "#c28976", INK)
im.alpha_composite(pulse(plant_source, {"#ba3a3a": "#9b625d", "#4c9e4a": "#8d9c76", "#347a36": "#5b7867"}), (4, 6))
d.polygon([(4, 12), (6, 7), (11, 9), (12, 13), (9, 15)], fill="#6b846e")
d.polygon([(11, 13), (15, 4), (19, 5), (18, 11), (14, 16)], fill="#a4ad7f")
d.line((12, 18, 15, 8), fill="#617261")

im, d = asset("bench", 76, 24)
shadow(d, 76, 24)
box(d, 5, 15, 4, 8, "#52465d", INK)
box(d, 67, 15, 4, 8, "#52465d", INK)
box(d, 1, 12, 74, 6, "#50485f", INK)
for x in (3, 21, 39, 57):
    box(d, x, 2, 16, 13, "#676d8b", INK)
    box(d, x + 2, 3, 13, 1, "#a4a5b3")
    box(d, x + 1, 11, 14, 4, "#9497ac", "#524f69")
    box(d, x + 1, 16, 14, 2, "#7b8099")

im, d = asset("luggage", 18, 23)
shadow(d, 18, 23)
box(d, 6, 3, 6, 7, "#a88c92", INK)
box(d, 3, 8, 13, 12, "#985b78", INK)
box(d, 5, 9, 1, 10, "#c5838f")
box(d, 13, 9, 1, 9, "#6c4b6c")
box(d, 11, 12, 3, 2, "#ebc38d")
box(d, 4, 20, 2, 2, INK)
box(d, 13, 20, 2, 2, INK)

im, d = asset("island", 63, 33)
shadow(d, 63, 33)
box(d, 3, 17, 57, 12, "#85788d", INK)
box(d, 2, 15, 59, 5, "#ada1a9", "#5d526b")
box(d, 5, 11, 53, 6, "#514c62")
for x, y in [(5, 9), (16, 5), (27, 9), (38, 4), (48, 8)]:
    d.ellipse((x, y, x + 12, y + 11), fill="#627966", outline="#48535c")
    d.line((x+4, y+3, x+8, y+3), fill="#8d9a76")

im, d = asset("door", 20, 44)
shadow(d, 20, 44)
box(d, 1, 2, 18, 39, "#5e4f69", INK)
box(d, 3, 5, 14, 33, "#a57f82", "#c39a94")
box(d, 5, 7, 10, 15, "#4c536e", "#735f7d")
box(d, 6, 8, 1, 11, "#89829a")
box(d, 13, 27, 2, 2, "#efd198")
box(d, 0, 39, 20, 2, "#be9b91")

im, d = asset("door_open", 20, 44)
shadow(d, 20, 44)
box(d, 1, 2, 18, 39, "#5e4f69", INK)
box(d, 3, 5, 14, 34, "#3c334d", "#bc9696")
box(d, 5, 7, 8, 29, "#50445e")
d.polygon([(4, 6), (10, 10), (10, 35), (4, 39)], fill="#8f6276", outline="#543d57")
box(d, 8, 25, 2, 2, "#dbb480")
box(d, 5, 38, 11, 2, "#c89789")

im, d = asset("counter", 132, 44)
shadow(d, 132, 44)
box(d, 5, 21, 122, 20, "#694753", INK)
for x in range(7, 124, 13):
    box(d, x, 26, 11, 13, "#935f60", "#754c55")
box(d, 2, 17, 128, 10, "#c29773", INK)
box(d, 5, 19, 122, 1, "#e4b999")
box(d, 15, 5, 21, 14, "#6b687c", INK)
box(d, 16, 6, 19, 3, "#a29baa")
box(d, 19, 11, 13, 4, "#3e364b")
box(d, 23, 13, 4, 5, "#e0bab0", "#725765")
for x in (44, 51, 58):
    box(d, x, 12, 5, 7, "#e4c8ae", "#9a7776")
box(d, 92, 9, 25, 13, "#8e8396", INK)
box(d, 93, 10, 23, 9, "#b0a4a7")
for x in (96, 103, 110):
    d.ellipse((x, 13, x + 4, 17), fill="#c89a73", outline="#a47463")

chair_source = "props/chair.png"
im, d = asset("chair_back", 16, 16, sources=[chair_source])
im.alpha_composite(pulse(chair_source, {"#b2bed0": "#a4717a", "#d8e2ee": "#ca9590", "#c48c60": "#9b6b63"}))

im, d = asset("table_chair", 21, 21)
shadow(d, 21, 21)
box(d, 4, 12, 3, 8, "#624059", INK)
box(d, 14, 12, 3, 8, "#624059", INK)
d.polygon([(5, 5), (15, 5), (18, 11), (16, 16), (4, 16), (2, 11)], fill="#956779", outline=INK)
box(d, 5, 8, 11, 5, "#d4a689", "#9a6d72")
box(d, 3, 13, 15, 4, "#a77a78", "#714e64")
box(d, 5, 13, 11, 1, "#e1ac8d")
box(d, 6, 15, 9, 1, "#be9284")

for name, fill in [("cup_tea", "#687d65"), ("cup_coffee", "#784d49")]:
    im, d = asset(name, 9, 9)
    box(d, 1, 4, 6, 4, "#6b4552")
    box(d, 1, 2, 6, 5, "#efcda6", "#8c6370")
    box(d, 2, 3, 4, 1, fill)
    box(d, 7, 3, 2, 3, "#deb88e")

im, d = asset("served_plate", 15, 9)
d.ellipse((0, 1, 14, 8), fill="#d7c9aa", outline="#765a61")
d.ellipse((2, 2, 12, 6), fill="#f0d5ad")
box(d, 4, 2, 6, 3, "#c78b57")
box(d, 8, 4, 3, 2, "#72876b")
box(d, 4, 3, 4, 1, "#edac6a")


def table(name, w, cloth, dinner=False):
    im, d = asset(name, w, 30)
    shadow(d, w, 30)
    box(d, 5, 12, 3, 15, "#6e4b57", INK)
    box(d, w - 8, 12, 3, 15, "#6e4b57", INK)
    box(d, 1, 7, w - 2, 15, "#77515b", INK)
    box(d, 2, 4, w - 4, 14, "#bc896b", "#6b4b58")
    box(d, 4, 5, w - 8, 1, "#dda982")
    center = w // 2
    box(d, center - 7, 5, 15, 11, cloth)
    for x in (8, w - 15):
        box(d, x, 9, 8, 4, "#ac7b75" if dinner else "#b68c76")
        box(d, x + 1, 10, 6, 2, "#c99a83")
    box(d, center - 2, 6, 5, 7, "#6f8582", "#52676b")
    d.line((center, 7, center, 1), fill="#74906e")
    for dx, dy in [(-3, 1), (2, 2), (0, 0)]:
        box(d, center + dx, dy, 3, 2, "#db9292")


table("cafe_table", 48, "#a86d76")
table("dinner_table", 66, "#8e9a82", True)

shelf_source = "props/bookshelf.png"
im, d = asset("shelf", 45, 39, sources=[shelf_source])
shadow(d, 45, 39)
box(d, 2, 3, 41, 32, "#6a4b55", INK)
for x in (5, 15, 25):
    im.alpha_composite(pulse(shelf_source), (x, 12))
box(d, 3, 30, 39, 2, "#c49476")
box(d, 3, 7, 39, 2, "#a87565")

im, d = asset("desk", 65, 25)
shadow(d, 65, 25)
box(d, 3, 13, 58, 9, "#77555a", INK)
box(d, 1, 8, 62, 8, "#bd8969", INK)
box(d, 21, 0, 19, 12, "#5c546b", INK)
box(d, 23, 2, 15, 7, "#9092a2")
box(d, 25, 4, 9, 2, "#cabbab")
box(d, 19, 11, 23, 3, "#a49ba3", "#53495d")
box(d, 47, 6, 8, 6, "#d7ac87", "#986b67")

im, d = asset("kitchen", 96, 37)
shadow(d, 96, 37)
box(d, 2, 11, 92, 24, "#8d676c", INK)
box(d, 2, 8, 92, 12, "#d5aaa0", INK)
for x in (5, 28, 51, 74):
    box(d, x, 21, 17, 12, "#90746f", "#654d5d")
    box(d, x + 5, 23, 7, 1, "#d7b19b")
box(d, 8, 10, 20, 7, "#898495", "#a29cac")
box(d, 17, 6, 3, 7, "#5e566d", "#776e80")
box(d, 62, 9, 22, 9, "#5b4c61", INK)
d.ellipse((64, 10, 71, 16), outline="#b27d83")
d.ellipse((74, 10, 81, 16), outline="#b27d83")
box(d, 42, 10, 11, 6, "#9a775f", "#705562")
box(d, 44, 11, 6, 3, "#b99c73")

im, d = asset("sofa", 76, 31)
shadow(d, 76, 31)
box(d, 3, 4, 70, 23, "#76756b", INK)
box(d, 1, 13, 74, 14, "#575960", INK)
box(d, 7, 6, 62, 12, "#919683", "#68716b")
box(d, 7, 17, 62, 7, "#abb095", "#646d6b")
box(d, 13, 9, 11, 10, "#d1948d", "#9d737c")
box(d, 51, 9, 12, 10, "#c7a67e", "#8e7c72")
box(d, 7, 26, 4, 3, "#52424f")
box(d, 65, 26, 4, 3, "#52424f")

im, d = asset("bed", 67, 38)
shadow(d, 67, 38)
box(d, 2, 1, 63, 34, "#674855", INK)
box(d, 5, 5, 57, 27, "#ba858c", "#966d81")
for x in (11, 37):
    box(d, x, 8, 19, 7, "#e6c2ac", "#b69094")
box(d, 6, 18, 55, 11, "#9b6b85", "#775972")
for x in range(9, 57, 5):
    box(d, x, 19, 1, 9, "#b98596")

im, d = asset("blanket", 65, 24, depth=-1)
box(d, 1, 4, 63, 16, "#a97986", "#5d4b68")
for x in range(3, 62, 4):
    box(d, x, 4, 1, 17, "#c3959a")
for y in (7, 12, 17):
    d.line((2, y, 62, y), fill="#80627d")
for x in (8, 48):
    box(d, x, 3, 9, 5, "#d9af9f", "#977b8a")

im, d = asset("rooftop_planter", 60, 28)
shadow(d, 60, 28)
box(d, 3, 13, 53, 12, "#57556f", "#2e314d")
box(d, 2, 12, 55, 4, "#777692", "#434461")
for x, y in [(4, 7), (12, 3), (23, 8), (33, 2), (43, 5)]:
    d.ellipse((x, y, x + 12, y + 11), fill="#5d757c", outline="#3d4d65")
    d.point((x+5, y+3), fill="#a89aa8")
    d.point((x+6, y+3), fill="#c7939f")

im, d = asset("lantern", 18, 18)
d.ellipse((0, 7, 17, 17), fill="#e6aa7f44")
box(d, 5, 5, 8, 10, "#595071", "#333650")
box(d, 7, 7, 4, 6, "#edb481")
box(d, 8, 8, 2, 3, "#ffe0a0")
box(d, 7, 3, 4, 3, "#887187", "#49455f")

im, d = asset("photo_booth", 42, 44)
shadow(d, 42, 44)
box(d, 2, 3, 36, 38, "#5c495e", INK)
box(d, 6, 8, 28, 28, "#ab7882", "#725467")
for x in (8, 13, 18, 23, 28):
    box(d, x, 15, 2, 19, "#bb8990")
box(d, 5, 5, 29, 7, "#ddac94", "#7b586a")
dot_text(d, (9, 4), "PHOTO", "#493a51")
box(d, 32, 22, 5, 9, "#726b85", INK)
box(d, 33, 24, 3, 1, "#f0bc83")
box(d, 32, 30, 6, 2, "#392e43")
box(d, 33, 31, 4, 3, "#fff0df")
box(d, 34, 32, 2, 1, "#bd819e")

im, d = asset("shelf_photo", 9, 15)
box(d, 1, 1, 7, 13, "#edd2b0", "#77556e")
for y, color in [(3, "#e0a9bd"), (6, "#c0a8d1"), (9, "#b6c5ad")]:
    box(d, 2, y, 5, 2, color)
    d.point((5, y), fill="#7d5a73")
box(d, 2, 1, 4, 1, "#ffe9cc")

prop_metadata = {}
for name, (image, depth, sources) in props.items():
    save(name, "props", image, sources=sources, original=not name == "chair_back")
    prop_metadata[name] = { "depth": depth }
(ROOT / "src/content/props.json").write_text(json.dumps(prop_metadata, indent=2) + "\n")

for key, filename, url, creator, original_name in [
    ("font-title", "pixelify-latin.woff2", "https://fonts.google.com/specimen/Pixelify+Sans", "Pixelify Sans Project Authors", "CHylV-3HFUT7aC4iv1TxGDR9Jn0Eiw.woff2"),
    ("font-thai", "noto-thai.woff2", "https://fonts.google.com/noto/specimen/Noto+Sans+Thai", "Noto Project Authors", "iJWQBXeUZi_OHPqn4wq6hQ2_hbJ1xyN9wd43SofNWcdfKI2hX2g.woff2"),
]:
    register(key, f"assets/fonts/{filename}", url=url, creator=creator, license_id="OFL-1.1")
    entries[-1]["sourceFile"] = [{"path": original_name, "sha256": entries[-1]["sha256"]}]

notice = PUBLIC / "assets/licenses/pulse-CC0.txt"
notice.parent.mkdir(parents=True, exist_ok=True)
notice.write_bytes((PULSE / "LICENSE-CC0.txt").read_bytes())
for key, runtime, local_file, source_file, creator, license_id, url in [
    ("music-intro", "a-kind-of-hope.mp3", "AKindOfHope.mp3", "AKindOfHope.mp3", "Scott Buckley",
     "CC-BY-4.0", "https://www.scottbuckley.com.au/library/a-kind-of-hope/"),
    ("music-day", "together.mp3", "A-Warm-Fireplace.ogg", "A Warm Fireplace_0.ogg", "MouthlessGames",
     "CC-BY-3.0", "https://opengameart.org/content/snowy-cozyness-calm-pianoguitar"),
    ("music-night", "where-i-belong.mp3", "where_i_belong_2.mp3", "where_i_belong_2.mp3", "migfus20",
     "CC-BY-4.0", "https://opengameart.org/content/where-i-belong-relaxing-guitarpiano"),
]:
    register(key, f"assets/audio/{runtime}", url=url, creator=creator, license_id=license_id)
    entries[-1]["sourceFile"] = [{"path": source_file, "sha256": digest(ROOT / ".asset-staging" / local_file)}]
register("confirm", "assets/audio/confirm.mp3", original=True, license_id="Original project audio")
register("shutter", "assets/audio/shutter.mp3", original=True, license_id="Original project audio")
(ROOT / "src/content/assets.manifest.json").write_text(json.dumps({"assets": entries}, indent=2) + "\n")
