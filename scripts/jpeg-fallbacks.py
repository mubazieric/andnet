"""Generate local JPEG fallbacks for browsers without WebP decoding (Pillow)."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / "public" / "images"
for source in root.rglob("*.webp"):
    image = Image.open(source).convert("RGBA")
    background = Image.new("RGB", image.size, "white")
    background.paste(image, mask=image.getchannel("A"))
    background.save(source.with_suffix(".jpg"), "JPEG", quality=90, optimize=True)
