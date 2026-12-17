"""Sample color evidence from the complete design area of the published boards."""
import hashlib
import json
from collections import defaultdict
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
registry = json.loads((ROOT / "lib/reference-boards-v477.json").read_text(encoding="utf-8"))


def swatches(pixels):
    buckets = defaultdict(lambda: [0, 0, 0, 0])
    for red, green, blue in pixels:
        bucket = buckets[(red // 24, green // 24, blue // 24)]
        bucket[0] += 1
        bucket[1] += red
        bucket[2] += green
        bucket[3] += blue
    return sorted(buckets.values(), key=lambda bucket: -bucket[0])


def separate(samples, colors, threshold):
    for count, *totals in samples:
        if count < threshold:
            break
        rgb = tuple(round(total / count) for total in totals)
        if all(sum((a - b) ** 2 for a, b in zip(rgb, other)) >= 48 ** 2 for other in colors):
            yield rgb


def sample(board):
    path = ROOT / "public" / board["url"].lstrip("/")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == board["boardSha256"], path
    # Complete frame coordinates from the board builder, excluding headings and details.
    with Image.open(path) as image:
        complete = image.crop((30, 65, 2370, 1315)).resize((350, 187), Image.Resampling.BOX).convert("RGB")
    pixels = [rgb for rgb in complete.get_flattened_data() if min(rgb) < 235 or max(rgb) - min(rgb) > 18]
    if not pixels:
        raise ValueError(f"Empty complete-design frame: {path}")
    colors = []
    for rgb in separate(swatches(pixels), colors, len(pixels) * .005):
        colors.append(rgb)
        if len(colors) == 3:
            break
    chromatic = [rgb for rgb in pixels if max(rgb) - min(rgb) >= 24]
    accent = next(separate(swatches(chromatic), colors, max(12, len(pixels) * .0015)), None)
    if accent:
        colors.append(accent)
    else:
        dark = next(separate(swatches(rgb for rgb in pixels if max(rgb) < 76), colors, len(pixels) * .005), None)
        if dark:
            colors.append(dark)
    return [f"#{r:02X}{g:02X}{b:02X}" for r, g, b in colors]


palette = {board["boardSha256"]: sample(board) for board in registry}
(ROOT / "lib/reference-board-colors-v4148.json").write_text(
    "{\n" + ",\n".join(f"  {json.dumps(key)}: {json.dumps(value)}" for key, value in palette.items()) + "\n}\n",
    encoding="utf-8",
)
