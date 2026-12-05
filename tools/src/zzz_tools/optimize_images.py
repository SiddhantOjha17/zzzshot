"""Turn the full-size originals into web-ready masters.

    uv run zzz-images            # reads _originals/media, writes public/images

- Resizes to at most 2000 px on the long edge (never upscales).
- Crops the bottom 11% off AI renders to remove the Gemini sparkle watermark
  (docs/brief.md section 9 says 9%; see WATERMARK_CROP). The one real photograph is never cropped.
- Writes optimised JPEG masters plus manifest.json. next/image serves AVIF/WebP
  to browsers from these masters, so we do not store those formats here.
"""

from __future__ import annotations

import argparse
import json
from dataclasses import asdict, dataclass
from pathlib import Path

from PIL import Image, ImageOps

from . import REPO_ROOT

MAX_EDGE = 2000
# The brief says 9%, but on these originals the sparkle's tip still shows at 9%. 11% clears it.
WATERMARK_CROP = 0.11
JPEG_QUALITY = 82


@dataclass(frozen=True)
class Asset:
    slug: str  # output file name (without extension)
    source: str  # file name inside the originals folder
    alt: str  # real alt text; reviewed by the owners before launch
    real: bool = False  # True = genuine photograph, no watermark to crop


# Source names are what the owners supplied; slugs follow docs/brief.md section 9.
ASSETS: tuple[Asset, ...] = (
    Asset(
        "track-real",
        "bottle.png",
        "A ZZZ Shot Cold Brew bottle standing on the rail of an indoor running track",
        real=True,
    ),
    Asset("bottle-single", "single_bottle.png", "One ZZZ Shot Cold Brew bottle, 60 ml"),
    Asset("pack-3", "3pack.png", "Three ZZZ Shot Cold Brew bottles"),
    Asset("pack-6", "6pack.png", "Six ZZZ Shot Cold Brew bottles"),
    Asset(
        "straight-cold",
        "closeup_droplets.png",
        "A chilled ZZZ Shot bottle covered in condensation",
    ),
    Asset("iced-latte", "iced_latte_pour.png", "Cold brew poured into a glass of iced milk"),
    Asset("iced-americano", "iced_americano_pour.png", "Cold brew poured over a glass of ice"),
    Asset(
        "coffee-tonic",
        "coffee_tonic.png",
        "Cold brew poured over tonic water with an orange peel",
    ),
    Asset("affogato", "affogato.png", "Cold brew poured over a scoop of vanilla ice cream"),
    Asset(
        "dawn-shoes",
        "kitchen_counter.png",
        "Running shoes, keys and a chilled ZZZ Shot bottle on a kitchen counter at dawn",
    ),
    # Extra mood shots. Mapping to the brief's names is a best guess; confirm with the owners.
    Asset(
        "track-wide", "track_hero_horizontal.png", "A ZZZ Shot bottle on an indoor running track"
    ),
    Asset("track-night", "track_hero.png", "A ZZZ Shot bottle on an indoor running track at night"),
    Asset("ice-texture", "bg.png", "Ice cubes in dark cold brew coffee, seen from above"),
)


def process_image(img: Image.Image, *, real: bool, max_edge: int = MAX_EDGE) -> Image.Image:
    """Apply EXIF rotation, crop the watermark band from AI renders, then downscale."""
    img = ImageOps.exif_transpose(img).convert("RGB")
    if not real:
        width, height = img.size
        img = img.crop((0, 0, width, round(height * (1 - WATERMARK_CROP))))
    longest = max(img.size)
    if longest > max_edge:
        scale = max_edge / longest
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    return img


def black_to_transparent(img: Image.Image) -> Image.Image:
    """Turn a logo on a pure-black background into a transparent cutout.

    Alpha is the brightest channel of each pixel and colour is un-premultiplied, so soft
    anti-aliased edges and the gold gradient survive without a black halo.
    """
    rgb = img.convert("RGB")
    out: list[tuple[int, int, int, int]] = []
    for r, g, b in rgb.get_flattened_data():
        alpha = max(r, g, b)
        if alpha == 0:
            out.append((0, 0, 0, 0))
        else:
            k = 255 / alpha
            out.append(
                (min(255, round(r * k)), min(255, round(g * k)), min(255, round(b * k)), alpha)
            )
    result = Image.new("RGBA", rgb.size)
    result.putdata(out)
    return result


def run(src: Path, out: Path) -> list[dict[str, object]]:
    out.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, object]] = []
    for asset in ASSETS:
        path = src / asset.source
        if not path.exists():
            print(f"skip   {asset.slug}: {path.name} not found")
            continue
        with Image.open(path) as original:
            result = process_image(original, real=asset.real)
        target = out / f"{asset.slug}.jpg"
        result.save(target, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
        kb = target.stat().st_size // 1024
        print(f"wrote  {target.name}  {result.width}x{result.height}  {kb} KB")
        manifest.append(
            {
                **{k: v for k, v in asdict(asset).items() if k != "source"},
                "file": target.name,
                "width": result.width,
                "height": result.height,
                "cropped": not asset.real,
            }
        )
    logo = src / "The ZZZ Shot.png"
    if logo.exists():
        with Image.open(logo) as original:
            cutout = black_to_transparent(original)
        cutout = cutout.crop(cutout.getbbox())  # trim the empty margin
        cutout.save(out / "logo-on-dark.png", optimize=True)
        print(f"wrote  logo-on-dark.png  {cutout.width}x{cutout.height}")
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--src", type=Path, default=REPO_ROOT / "_originals" / "media")
    parser.add_argument("--out", type=Path, default=REPO_ROOT / "public" / "images")
    args = parser.parse_args()
    run(args.src, args.out)


if __name__ == "__main__":
    main()
