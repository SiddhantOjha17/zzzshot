from PIL import Image

from zzz_tools.optimize_images import ASSETS, MAX_EDGE, WATERMARK_CROP, process_image


def test_ai_render_loses_the_watermark_band():
    img = Image.new("RGB", (1000, 500))
    out = process_image(img, real=False)
    assert out.size == (1000, round(500 * (1 - WATERMARK_CROP)))


def test_real_photo_is_never_cropped():
    out = process_image(Image.new("RGB", (1000, 500)), real=True)
    assert out.size == (1000, 500)


def test_large_images_are_downscaled_to_the_max_edge():
    out = process_image(Image.new("RGB", (4000, 2000)), real=True)
    assert max(out.size) == MAX_EDGE
    assert out.size == (2000, 1000)


def test_small_images_are_not_upscaled():
    out = process_image(Image.new("RGB", (600, 300)), real=True)
    assert out.size == (600, 300)


def test_exactly_one_asset_is_marked_real_and_slugs_are_unique():
    assert [a.slug for a in ASSETS if a.real] == ["track-real"]
    assert len({a.slug for a in ASSETS}) == len(ASSETS)
