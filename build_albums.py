"""Rebuild the twelve mobile albums from resources with Python and Pillow."""
import base64
import io
import json
from pathlib import Path
from PIL import Image, ImageOps

MONTHS = "一月 二月 三月 四月 五月 六月 七月 八月 九月 十月 十一月 十二月".split()

def photo(path):
    # Embed the photos so albums work offline from file://.
    with Image.open(path) as source:
        img = ImageOps.exif_transpose(source)
        img.thumbnail((1536, 1536), Image.Resampling.LANCZOS)
        out = io.BytesIO()
        img.convert("RGB").save(out, "JPEG", quality=90, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode()

def description(folder):
    path = folder / (folder.name + "说明.md")
    if not path.exists():
        path = folder / (folder.name + ".md")
    return path.read_text(encoding="utf-8-sig").strip()

def build(root, output):
    output.mkdir(exist_ok=True)
    for month, name in enumerate(MONTHS, 1):
        folder = root / name
        frames = []
        for group in sorted(folder.glob("图组*"), key=lambda p: int(p.name[2:])):
            images = sorted(group.glob("*.jpg"))
            assert 1 <= len(images) <= 2, group
            frames.append(dict(text=description(group), photos=list(map(photo, images))))
        album = dict(name=name, summary=description(folder), frames=frames)
        payload = json.dumps(album, ensure_ascii=False, indent=2)
        (output / f"{month}.js").write_text(f"window.albums[{month}] = {payload};\n", encoding="utf-8")

if __name__ == "__main__":
    base = Path(__file__).resolve().parent
    build(base / "resources", base / "albums")
