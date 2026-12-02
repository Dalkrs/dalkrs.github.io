import sys
from PIL import Image, ImageEnhance, ImageFilter
def pixelar(src, dst, cols, rows, por=8, ncores=48):
    im = Image.open(src).convert('RGB')
    W, H = cols * por, rows * por
    sm = im.resize((W, H), Image.BOX)
    sm = ImageEnhance.Color(sm).enhance(1.18)
    sm = ImageEnhance.Contrast(sm).enhance(1.08)
    q = sm.quantize(colors=ncores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    q.save(dst, 'WEBP', lossless=True, quality=100, method=6)
    return q
if __name__ == '__main__':
    pixelar(sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
