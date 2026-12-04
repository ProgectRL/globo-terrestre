# Rigenera la carta fisica (img/fisica-8k.jpg, img/fisica.jpg) e le mappe del rilievo (img/rilievo-4k.png, img/rilievo.png)
# da ETOPO1 (NOAA) e dai poligoni Natural Earth a scala 1:10 milioni.
#
# Uso:   python strumenti/prepara-fisica.py <etopo.nc> <cartella con i file ne_10m_*.geojson>
# Serve: numpy, scipy, Pillow.
#
# ETOPO1 a passo di 2 primi (circa 117 MB), dal servizio ERDDAP della NOAA:
#   https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.nc?altitude%5B(-90.0):2:(90.0)%5D%5B(-180.0):2:(180.0)%5D
# File Natural Earth (https://github.com/nvkelso/natural-earth-vector/tree/master/geojson):
#   ne_10m_admin_0_countries, ne_10m_glaciated_areas, ne_10m_antarctic_ice_shelves_polys, ne_10m_lakes, ne_10m_lakes_europe
import json, os, sys
import numpy as np
from scipy.io import netcdf_file
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
W, H = 8192, 4096
SFUMA = 0.9  # sigma in pixel dell'ammorbidimento prima delle ombre
R = 6371000.0
IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')

# ---------- colori ----------
# terre emerse: quota in metri e colore. Sono le fasce della carta precedente, ricavate confrontandola con ETOPO1,
# e le stesse della legenda in index.html (che le mostra ai quarti della barra: 0, 700, 1800, 3200, 6500 m)
TERRA_TAPPE = [(0, '#78a66a'), (700, '#96ba76'), (1300, '#c4d08c'), (1800, '#e2d898'), (2200, '#debe7e'),
               (2700, '#c89860'), (3200, '#aa764e'), (4200, '#926854'), (6500, '#f0eeec')]
# fondali: profondità in metri e colore, dalla costa agli abissi (anche questi tarati sulla carta precedente)
MARE_TAPPE = [(0, '#4e7aaa'), (-100, '#426c9c'), (-300, '#3c6392'), (-1000, '#375a88'), (-2000, '#32507a'),
              (-3000, '#2e466b'), (-4000, '#2a3d5b'), (-5000, '#27364d'), (-6500, '#253144'), (-11000, '#1e283a')]
GHIACCIO = '#f2f4f7'
LAGO = '#9cc3e6'


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def scala(v, xs, cols):
    # colore per interpolazione lineare tra tappe (xs crescenti)
    out = np.empty(v.shape + (3,), np.float32)
    c = np.stack([rgb(x) for x in cols])
    for k in range(3):
        out[..., k] = np.interp(v, xs, c[:, k])
    return out


def colore_terra(h):
    return scala(h, [t[0] for t in TERRA_TAPPE], [t[1] for t in TERRA_TAPPE])


def colore_mare(d):
    t = MARE_TAPPE[::-1]  # profondità crescenti per np.interp
    return scala(d, [x[0] for x in t], [x[1] for x in t])


# ---------- altitudini ----------
def leggi_etopo(path):
    nc = netcdf_file(path, 'r', mmap=False)
    z = np.array(nc.variables['altitude'][:], np.float32)
    lat = np.array(nc.variables['latitude'][:])
    nc.close()
    if lat[0] < lat[-1]:
        z = z[::-1]
    return z  # righe da nord a sud, colonne da -180 a +180 (nodi della griglia, estremi compresi)


def ricampiona(z, w, h):
    # i nodi stanno al centro delle celle di PIL: -180..180 e 90..-90 vanno da 0,5 a n-0,5
    ny, nx = z.shape
    im = Image.fromarray(z, 'F').resize((w, h), Image.LANCZOS, box=(0.5, 0.5, nx - 0.5, ny - 0.5))
    return np.asarray(im, np.float32)


# ---------- poligoni ----------
def maschera(files, w, h, filtro=None, ss=2):
    # rasterizza con sovracampionamento ss×ss, poi media: bordi morbidi (0..1)
    im = Image.new('L', (w * ss, h * ss), 0)
    dr = ImageDraw.Draw(im)
    sx, sy = w * ss / 360.0, h * ss / 180.0
    xy = lambda r: [((x + 180) * sx, (90 - y) * sy) for x, y in r]
    for f in files:
        for feat in json.load(open(f, encoding='utf8'))['features']:
            g = feat['geometry']
            if not g or (filtro and not filtro(feat['properties'])):
                continue
            polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
            for poly in polys:
                if len(poly[0]) > 2:
                    dr.polygon(xy(poly[0]), fill=255)
                for buco in poly[1:]:
                    if len(buco) > 2:
                        dr.polygon(xy(buco), fill=0)
    im = im.resize((w, h), Image.BOX)
    return np.asarray(im, np.float32) / 255.0


# ---------- ombreggiatura ----------
def ombra(z, esagera, az=315.0, alt=45.0):
    # luce da nord-ovest; 1 = terreno piano, <1 in ombra, >1 al sole
    h, w = z.shape
    lat = np.radians(90 - (np.arange(h) + 0.5) * 180.0 / h).astype(np.float32)
    dy = np.float32(np.pi * R / h)
    dx = (2 * np.pi * R / w * np.maximum(np.cos(lat), 0.02)).astype(np.float32)[:, None]
    gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * dx) * esagera
    zp = np.pad(z, ((1, 1), (0, 0)), mode='edge')
    gy = (zp[:-2] - zp[2:]) / (2 * dy) * esagera  # verso nord
    a, e = np.radians(az), np.radians(alt)
    lx, ly, lz = np.cos(e) * np.sin(a), np.cos(e) * np.cos(a), np.sin(e)
    s = (-gx * lx - gy * ly + lz) / np.sqrt(1 + gx * gx + gy * gy)
    return (s / lz).astype(np.float32)


def illumina(col, s, forza):
    s = 1 + (np.clip(s, 0, 2) - 1) * forza
    s = s[..., None]
    return np.where(s < 1, col * s, col + (255 - col) * (s - 1) * 0.85)


def main(nc, ne):
    p = lambda n: os.path.join(ne, n + '.geojson')
    print('altitudini…')
    z0 = leggi_etopo(nc)
    z = ricampiona(z0, W, H)

    print('maschere…')
    terra = maschera([p('ne_10m_admin_0_countries')], W, H)
    ghiaccio = np.maximum(maschera([p('ne_10m_glaciated_areas'), p('ne_10m_antarctic_ice_shelves_polys')], W, H),
                          maschera([p('ne_10m_admin_0_countries')], W, H, lambda q: q.get('ADM0_A3') == 'ATA'))
    lago = maschera([p('ne_10m_lakes'), p('ne_10m_lakes_europe')], W, H)

    print('colori…')
    # ombre da un rilievo appena ammorbidito: da vicino, sul globo, ogni pixel occupa molti punti dello schermo
    # e il contrasto tra pixel vicini farebbe apparire la carta a quadretti
    zs = gaussian_filter(z, SFUMA, mode=('nearest', 'wrap'))
    s_terra = ombra(zs, 9.0)
    s_mare = ombra(zs, 3.0)
    del zs
    c_terra = illumina(colore_terra(np.maximum(z, 0)), s_terra, 1.0)
    c_ghiaccio = illumina(np.broadcast_to(rgb(GHIACCIO), z.shape + (3,)), s_terra, 0.8)
    c_mare = illumina(colore_mare(np.minimum(z, 0)), s_mare, 0.7)
    del s_mare
    del s_terra
    t = terra[..., None]
    g = ghiaccio[..., None]  # le piattaforme glaciali stanno anche fuori dalle terre
    l = (lago * terra)[..., None]
    out = c_mare * (1 - t) + c_terra * t
    out = out * (1 - l) + rgb(LAGO) * l
    out = out * (1 - g) + c_ghiaccio * g
    out = np.clip(out + 0.5, 0, 255).astype(np.uint8)
    del c_terra, c_ghiaccio, c_mare

    print('scrivo le immagini…')
    im = Image.fromarray(out, 'RGB')
    im.save(os.path.join(IMG, 'fisica-8k.jpg'), quality=84, optimize=True, progressive=True)
    im.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(IMG, 'fisica.jpg'), quality=86, optimize=True, progressive=True)

    # rilievo per il bump map: solo terre e ghiacci, 0 sul mare; radice che dà spazio alle quote basse
    emerso = np.maximum(terra, ghiaccio)
    for w, nome in ((W // 2, 'rilievo-4k.png'), (W // 4, 'rilievo.png')):
        zz = ricampiona(z0, w, w // 2)
        m = np.asarray(Image.fromarray(emerso, 'F').resize((w, w // 2), Image.BOX), np.float32)
        v = 255 * (np.clip(zz, 0, 8800) / 8800) ** 0.55 * m
        Image.fromarray(np.clip(v + 0.5, 0, 255).astype(np.uint8), 'L').save(os.path.join(IMG, nome), optimize=True)
    print('fatto')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
