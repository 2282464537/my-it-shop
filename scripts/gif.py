import sys, glob
from PIL import Image

pattern = sys.argv[1]
out = sys.argv[2]
duration = int(sys.argv[3]) if len(sys.argv) > 3 else 85
max_width = int(sys.argv[4]) if len(sys.argv) > 4 else 1200

paths = sorted(glob.glob(pattern))
if not paths:
    raise SystemExit('no frames: ' + pattern)

frames = []
for p in paths:
    im = Image.open(p).convert('RGB')
    if im.width > max_width:
        h = round(im.height * max_width / im.width)
        im = im.resize((max_width, h), Image.LANCZOS)
    frames.append(im.convert('P', palette=Image.ADAPTIVE, colors=160))

frames[0].save(out, save_all=True, append_images=frames[1:], duration=duration, loop=0, optimize=True)
print('gif:', out, 'frames:', len(frames))
