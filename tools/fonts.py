"""간판에 쓰는 글자만 골라 작은 글꼴 파일로 만든다. python -I tools/fonts.py <fontsource 묶음을 푼 폴더>  (fonttools, brotli 필요)"""
import sys, pathlib
from fontTools import subset
src = pathlib.Path(sys.argv[1]); root = pathlib.Path(__file__).resolve().parent.parent; out = root / 'public/font'; out.mkdir(parents=True, exist_ok=True)
text = (root / 'src/render/signArt.ts').read_text() + (root / 'src/render/goodsArt.ts').read_text() + (root / 'src/world/signs.ts').read_text() + (root / 'index.html').read_text()
kr = ''.join(sorted({c for c in text if ord(c) > 126})); lat = ''.join(chr(i) for i in range(32, 127))
for name, chars, to in [('noto-sans-kr-korean-700-normal', kr, 'noto-kr-700'), ('noto-sans-kr-latin-700-normal', lat + kr, 'noto-latin-700'), ('black-han-sans-korean-400-normal', kr, 'blackhan-kr'), ('black-han-sans-latin-400-normal', lat + kr, 'blackhan-latin')]:
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern']; o.name_IDs = ['*']
    f = subset.load_font(str(next(src.rglob(name + '.woff2'))), o); s = subset.Subsetter(o); s.populate(text=chars); s.subset(f)
    subset.save_font(f, str(out / (to + '.woff2')), o); cm = f.getBestCmap(); print(to, len(cm), (out / (to + '.woff2')).stat().st_size)
