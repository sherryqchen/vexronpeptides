"""Render the Vexron "V" tab icon as PNG/ICO (same shape as the SVG written by build.mjs).
Run once after changing the design:  python3 scripts/make_favicon.py"""
from PIL import Image, ImageDraw
BG, FG = (15, 79, 133, 255), (255, 255, 255, 255)
V = [(7, 9), (15, 9), (20, 23), (25, 9), (33, 9), (24, 32), (16, 32)]  # 40x40 grid

def render(size):
    s = 8  # supersample for smooth edges
    im = Image.new('RGBA', (40 * s, 40 * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, 40 * s - 1, 40 * s - 1], radius=8 * s, fill=BG)
    d.polygon([(x * s, y * s) for x, y in V], fill=FG)
    return im.resize((size, size), Image.LANCZOS)

render(180).save('dist/assets/apple-touch-icon.png')
render(64).save('dist/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print('Wrote dist/favicon.ico, dist/assets/apple-touch-icon.png')
