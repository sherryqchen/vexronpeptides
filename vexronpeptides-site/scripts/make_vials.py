"""Product vial images: composite each product's Vexron Peptides label onto the AI-generated
blank vial photo (source-materials/vial-base.png). Output: dist/assets/vials/<slug>.webp

Run: python3 scripts/make_vials.py   (needs Pillow)
The label box below matches vial-base.png; adjust LABEL if the base photo changes.
"""
import json, re, colorsys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / 'source-materials' / 'vial-base.png'
LOGO = ROOT / 'dist' / 'assets' / 'vexronpeptides-logo.jpg'
OUT = ROOT / 'dist' / 'assets' / 'vials'
CONF = json.loads((ROOT / 'source-materials' / 'vial-base.json').read_text())
LABEL = tuple(CONF['label'])          # x0, y0, x1, y1 of the blank label in vial-base.png
CAP = tuple(CONF['cap'])              # x0, y0, x1, y1 of the coloured flip-off cap
OUT_H = 640

NAVY, BLUE, MUTED = (20, 50, 77), (22, 115, 194), (93, 110, 125)
FONT_FILES = ['/System/Library/Fonts/HelveticaNeue.ttc', '/System/Library/Fonts/Helvetica.ttc', '/Library/Fonts/Arial.ttf']

def font(size, bold=True):
    for f in FONT_FILES:
        if Path(f).exists():
            try:
                return ImageFont.truetype(f, size, index=1 if bold and f.endswith('.ttc') else 0)
            except Exception:
                continue
    return ImageFont.load_default()

LABELS = {
    'mt-2-melanotan-2-acetate': ['MT-2'],
    'dsip-delta-sleep-inducing-peptide': ['DSIP'],
    'bpc5mg-tb5mg': ['BPC-157 + TB-500', '5 mg + 5 mg'],
    'bpc10mg-tb10mg': ['BPC-157 + TB-500', '10 mg + 10 mg'],
    'cagrilintide-5mg-semaglutide-5mg': ['Cagrilintide + Semaglutide', '5 mg + 5 mg'],
    'glow-bpc-157-10mg-ghk-cu-50mg-tb500-10mg': ['GLOW', 'BPC-157 · GHK-Cu · TB-500'],
    'triptorelin-acetate-gnrh-triptorelin': ['Triptorelin Acetate'],
    'phosphate-buffered-saline-sterile-water': ['PBS', 'Phosphate-buffered saline'],
    'bacteriostatic-water-0-9-benzyl-alcohol': ['Bacteriostatic Water', '0.9% benzyl alcohol'],
    'acetic-acid-water-0-6': ['Acetic Acid Water', '0.6%'],
    'lipo-c-with-vitamin-b12': ['Lipo-C + B12'],
    'hgh-fragment-176-191': ['HGH Fragment 176-191'],
}
# Cap hue per category (degrees); None keeps the photo's blue.
CATEGORY_HUE = {'Blends': 270, 'Research compounds': 28, 'Reconstitution supplies': 'grey'}
PEPTIDE_HUES = [None, 190, 205, 165, 225]

def dose_line(p):
    amounts, unit = [], 'mg'
    for v in p['variants']:
        m = re.match(r'\s*([\d.]+)\s*(mg|ml)', v['spec'], re.I)
        if m:
            unit = m.group(2).lower()
            if m.group(1) not in amounts:
                amounts.append(m.group(1))
    if not amounts:
        return ''
    if len(amounts) > 3:
        n = [float(a) for a in amounts]
        fmt = lambda x: ('%g' % x)
        return f'{fmt(min(n))}–{fmt(max(n))} {unit}'
    return ' / '.join(amounts) + f' {unit}'

def wrap(draw, text, fnt, width):
    words, lines = text.split(), []
    for w in words:
        if lines and draw.textlength(lines[-1] + ' ' + w, font=fnt) <= width:
            lines[-1] += ' ' + w
        else:
            lines.append(w)
    return lines

def fit(draw, text, width, max_size, min_size, max_lines):
    for size in range(max_size, min_size - 1, -1):
        f = font(size)
        lines = wrap(draw, text, f, width)
        if len(lines) <= max_lines and all(draw.textlength(l, font=f) <= width for l in lines):
            return f, lines
    f = font(min_size)
    return f, wrap(draw, text, f, width)[:max_lines]

def logo_mark():
    im = Image.open(LOGO).convert('RGB')
    g = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).convert('L').point(lambda v: 255 if v > 30 else 0)
    full = im.crop(g.getbbox())
    rgba = full.convert('RGBA')
    px = rgba.load()
    for y in range(rgba.size[1]):
        for x in range(rgba.size[0]):
            r, gg, b, a = px[x, y]
            m = min(r, gg, b)
            if m > 235:
                px[x, y] = (r, gg, b, 0)
            elif m > 190:
                px[x, y] = (r, gg, b, int(255 * (235 - m) / 45))
    return rgba

def recolor_cap(img, hue, grey=False):
    x0, y0, x1, y1 = CAP
    region = img.crop(CAP).convert('RGB')
    px = region.load()
    for y in range(region.size[1]):
        for x in range(region.size[0]):
            r, g, b = [c / 255 for c in px[x, y]]
            h, l, s = colorsys.rgb_to_hls(r, g, b)
            if s < 0.25 or not (0.5 < h < 0.75):   # only the blue plastic
                continue
            if grey:
                s = 0.04; l = min(1, l * 1.35)
            else:
                h = hue / 360
            px[x, y] = tuple(int(c * 255) for c in colorsys.hls_to_rgb(h, l, s))
    img.paste(region, (x0, y0))

def build(p, base, mark):
    img = base.copy()
    cat = p['category']
    hue = CATEGORY_HUE.get(cat, PEPTIDE_HUES[sum(map(ord, p['slug'])) % len(PEPTIDE_HUES)])
    if hue == 'grey':
        recolor_cap(img, 0, grey=True)
    elif hue is not None:
        recolor_cap(img, hue)

    x0, y0, x1, y1 = LABEL
    W, H = x1 - x0, y1 - y0
    label = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(label)
    pad = int(W * 0.1)
    inner = W - 2 * pad

    # brand logo
    lw = int(W * 0.66)
    lg = mark.resize((lw, int(mark.size[1] * lw / mark.size[0])), Image.LANCZOS)
    label.alpha_composite(lg, ((W - lw) // 2, int(H * 0.06)))
    y = int(H * 0.06) + lg.size[1] + int(H * 0.05)
    d.line([(pad, y), (W - pad, y)], fill=(200, 212, 222, 255), width=max(1, H // 260))
    y += int(H * 0.05)

    name, *rest = LABELS.get(p['slug'], [re.sub(r'\s*\(.*\)\s*', ' ', p['name']).strip()])
    second = rest[0] if rest else dose_line(p)
    fnt, lines = fit(d, name, inner, int(H * 0.11), int(H * 0.05), 2)
    for l in lines:
        tw = d.textlength(l, font=fnt)
        d.text(((W - tw) / 2, y), l, font=fnt, fill=NAVY + (255,))
        y += int(fnt.size * 1.15)
    y += int(H * 0.025)
    d.rectangle([pad, y, W - pad, y + max(3, H // 90)], fill=BLUE + (255,))
    y += max(3, H // 90) + int(H * 0.04)
    if second:
        sf, sl = fit(d, second, inner, int(H * 0.065), int(H * 0.035), 1)
        tw = d.textlength(sl[0], font=sf)
        d.text(((W - tw) / 2, y), sl[0], font=sf, fill=BLUE + (255,))
    foot = 'FOR RESEARCH USE ONLY'
    ff = font(int(H * 0.042))
    tw = d.textlength(foot, font=ff)
    fy = H - int(H * 0.13)
    d.line([(pad, fy - int(H * 0.04)), (W - pad, fy - int(H * 0.04))], fill=(200, 212, 222, 255), width=max(1, H // 260))
    d.text(((W - tw) / 2, fy), foot, font=ff, fill=MUTED + (255,))

    # cylindrical shading so the print sits on a curved label
    shade = Image.new('L', (W, H))
    sp = shade.load()
    for x in range(W):
        t = abs((x + 0.5) / W - 0.5) * 2
        v = int(255 * (1 - 0.35 * t ** 2.2))
        for yy in range(H):
            sp[x, yy] = v
    r, g, b, a = label.split()
    a = ImageChops.multiply(a, shade.point(lambda v: min(255, v + 40)))
    label = Image.merge('RGBA', (r, g, b, a)).filter(ImageFilter.GaussianBlur(0.4))
    canvas = img.convert('RGBA')
    canvas.alpha_composite(label, (x0, y0))
    return canvas

def finish(img):
    """Crop to the vial and feather the edges so the photo blends into the page."""
    im = img.convert('RGBA').crop(tuple(CONF['crop']))
    w, h = im.size
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([int(w * .06), int(h * .03), int(w * .94), int(h * .97)], radius=int(w * .2), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(int(w * .06)))
    im.putalpha(ImageChops.multiply(im.split()[3], mask))
    return im

def main():
    data = json.loads((ROOT / 'source-materials' / 'site-data.json').read_text())
    base = Image.open(BASE).convert('RGB')
    mark = logo_mark()
    OUT.mkdir(parents=True, exist_ok=True)
    for p in data['products']:
        im = finish(build(p, base, mark))
        im = im.resize((int(im.size[0] * OUT_H / im.size[1]), OUT_H), Image.LANCZOS)
        im.save(OUT / f"{p['slug']}.webp", 'WEBP', quality=86, method=6)
    print(f"{len(data['products'])} vial images written to {OUT}")

if __name__ == '__main__':
    main()
