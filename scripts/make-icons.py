from PIL import Image, ImageDraw, ImageFont
import os
os.makedirs('public', exist_ok=True)
for size in (192, 512):
    img = Image.new('RGBA', (size, size), '#171a1c')
    d = ImageDraw.Draw(img)
    pad = size * 0.06
    d.rounded_rectangle([pad, pad, size-pad, size-pad], radius=size*0.18, outline='#b18f63', width=max(2, size//48), fill='#1d2226')
    # simple gold wrench mark: handle + open jaw
    cx, cy = size*0.5, size*0.52
    w = size*0.34
    d.line([cx-w*0.45, cy+w*0.45, cx+w*0.25, cy-w*0.25], fill='#e7b46a', width=int(size*0.065))
    d.ellipse([cx+w*0.1, cy-w*0.52, cx+w*0.55, cy-w*0.07], outline='#e7b46a', width=int(size*0.07))
    d.ellipse([cx-w*0.68, cy+w*0.2, cx-w*0.34, cy+w*0.54], fill='#e7b46a')
    try:
        font = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', int(size*0.17))
    except Exception:
        font = ImageFont.load_default()
    d.text((size*0.5, size*0.78), 'IT SHOP', anchor='mm', fill='#f1e9dd', font=font)
    img.save(f'public/icon-{size}.png')
print('icons ok')
