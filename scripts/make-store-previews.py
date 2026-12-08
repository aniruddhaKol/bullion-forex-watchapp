# Store previews from real Zepp OS Simulator screenshots (432x514 RGBA, transparent outside the
# rounded screen). Output: previews/Store-Preview-N-v<version>.png, 360x360 PNG, full height,
# centred, equal transparent side margins, transparent outside the device contour.
# usage: python scripts/make-store-previews.py <version> <dashboard.png> <about.png> <datepeek.png>
import json, os, sys
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
version, shots = sys.argv[1], sys.argv[2:5]
contour = json.load(open(os.path.join(root, 'references', 'display-contour.json')))
width = 302  # 432*360/514 = 302.6, kept even so both side margins are exactly 29 px
for n, src in enumerate(shots, 1):
    img = Image.open(src).convert('RGBA')
    assert img.size == (432, 514), img.size
    alpha = img.getchannel('A').load()
    for y, (left, right) in enumerate(contour):  # also clear anything outside the device contour
        for x in list(range(0, left)) + list(range(right + 1, 432)):
            alpha[x, y] = 0
    img.putalpha(Image.frombytes('L', img.size, bytes(alpha[x, y] for y in range(514) for x in range(432))))
    small = img.resize((width, 360), Image.LANCZOS)
    out = Image.new('RGBA', (360, 360), (0, 0, 0, 0))
    out.alpha_composite(small, ((360 - width) // 2, 0))
    path = os.path.join(root, 'previews', f'Store-Preview-{n}-v{version}.png')
    out.save(path)
    a = out.getchannel('A')
    corners = [a.getpixel(p) for p in [(0, 0), (359, 0), (0, 359), (359, 359), (40, 0), (319, 0), (40, 359), (319, 359)]]
    print(path, out.size, 'bbox', out.getbbox(), 'corner alpha', corners)
    assert all(v == 0 for v in corners)
    box = out.getbbox()
    assert box[0] == 360 - box[2] and box[1] == 0 and box[3] == 360, box
