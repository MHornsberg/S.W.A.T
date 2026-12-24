"""Konverter Kenneys OBJ-modeller til canvas-venlige meshdata.
Kør: python tools/import-kenney.py <city.zip> <smoke.zip>
Pillow bruges til at læse den originale teksturpalet; ingen webafhængigheder.
"""
import io, json, shutil, struct, sys, tempfile, zipfile, zlib
from pathlib import Path
from PIL import Image

output = Path(__file__).resolve().parents[1] / 'dist/assets/kenney'
output.mkdir(parents=True, exist_ok=True)

def mesh(path, texture):
    vertices, uv, faces = [], [], []
    palette = []
    for line in path.read_text().splitlines():
        p = line.split()
        if not p: continue
        if p[0] == 'v':
            x, y, z = map(float, p[1:4])
            vertices.append((x, z, y))  # OBJ: Y op. Spillet: Z op.
        elif p[0] == 'vt':
            uv.append(tuple(map(float, p[1:3])))
        elif p[0] == 'f':
            f = [tuple(int(i) - 1 for i in v.split('/')) for v in p[1:]]
            for j in range(1, len(f)-1):
                triangle = [f[0], f[j], f[j+1]]
                u = sum(uv[t[1]][0] for t in triangle)/3
                v = sum(uv[t[1]][1] for t in triangle)/3
                color = texture.getpixel((min(texture.width-1, max(0, int(u*texture.width))), min(texture.height-1, max(0, int((1-v)*texture.height)))))
                if color not in palette: palette.append(color)
                faces.extend([*(t[0] for t in triangle), palette.index(color)])
    lo = [min(v[i] for v in vertices) for i in range(3)]
    hi = [max(v[i] for v in vertices) for i in range(3)]
    span = [hi[i]-lo[i] for i in range(3)]
    return dict(dimensions=[round(v,5) for v in span], vertices=[round((v[i]-lo[i])/span[i],5) for v in vertices for i in range(3)], faces=faces, colors=palette)

# Smoke-arkivet kan være afbrudt. Udlæs kun hele poster med gyldig CRC.
def verified_entries(path):
    try:
        with zipfile.ZipFile(path) as archive:
            for n in archive.namelist():
                if not n.endswith('/'): yield n, archive.read(n)
        return
    except zipfile.BadZipFile:
        pass
    with open(path, 'rb') as f:
        while True:
            header = f.read(30)
            if len(header)!=30 or header[:4]!=b'PK\x03\x04': break
            _, _, flags, method, _, _, crc, packed, size, name_len, extra_len = struct.unpack('<IHHHHHIIIHH', header)
            if flags & 8: break
            name = f.read(name_len).decode('utf-8')
            f.read(extra_len)
            data = f.read(packed)
            if len(data)!=packed: break
            try: raw = zlib.decompress(data,-15) if method==8 else data if method==0 else None
            except zlib.error: continue
            if raw is not None and len(raw)==size and zlib.crc32(raw)==crc: yield name, raw

with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    with zipfile.ZipFile(sys.argv[1]) as archive:
        archive.extractall(folder)
    source=next(folder.rglob('OBJ format'))
    texture=Image.open(source/'Textures/colormap.png').convert('RGB')
    data={p.stem:mesh(p,texture) for p in sorted(source.glob('building-*.obj'))}
    (output/'city-meshes.json').write_text(json.dumps(data,separators=(',',':')))
    shutil.copy(next(folder.rglob('License.txt')),output/'LICENSE-city.txt')
for name,data in verified_entries(sys.argv[2]):
    base=Path(name).name
    if base in {'flash00.png','flash03.png','whitePuff00.png','whitePuff03.png'}:
        with Image.open(io.BytesIO(data)) as img: img.verify()
        (output/base).write_bytes(data)
    if base.lower()=='license.txt': (output/'LICENSE-smoke.txt').write_bytes(data)
print('Imported',len(json.loads((output/'city-meshes.json').read_text())), 'building models')
