# Disegna le icone del sito: per la schermata Home dei telefoni (iPhone e Android) e per la scheda del browser.
# Il globo è in proiezione ortografica dalla carta fisica del sito, con il lato in ombra, l'atmosfera e l'asse
# inclinato di 23,4° come nei globi da scrivania, su fondo blu notte come la pagina.
#
# Uso:   python strumenti/prepara-icone.py
# Serve: numpy, Pillow. Legge img/fisica.jpg, scrive img/icona-*.png
import math, os
import numpy as np
from PIL import Image

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
SS = 4                        # sovracampionamento: si disegna 4 volte più grande e si riduce, per avere bordi lisci
LAT0, LNG0 = 22.0, 14.0       # centro della vista: Europa e Africa
INCL = 23.44 * math.pi / 180  # inclinazione dell'asse terrestre
SOLE = np.array([-0.78, 0.28, 0.55])  # direzione della luce: x a destra, y in alto, z verso chi guarda
SOLE /= np.linalg.norm(SOLE)
FONDO = [(0.0, '#1a2a4d'), (0.55, '#0b1326'), (1.0, '#060a15')]  # le tappe del fondo della pagina
ATMO, ORO_CHIARO, ORO_SCURO = '#9cc8ff', '#ffe08a', '#c08a26'
NOTTE = np.array([0.05, 0.07, 0.16])  # moltiplicatore del lato in ombra (in luce lineare); più scuro che nella pagina, perché si veda anche in piccolo
STELLE = [(0.11, 0.13, 1.0), (0.87, 0.24, 0.7), (0.91, 0.80, 0.9), (0.14, 0.88, 0.6), (0.30, 0.06, 0.6),
          (0.95, 0.52, 0.5)]


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float64) / 255


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def liscio(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def campiona(tex, lat, lng):
    # campionamento bilineare della carta equirettangolare
    h, w = tex.shape[:2]
    u = (lng + 180) / 360 % 1 * w - 0.5
    v = (90 - lat) / 180 * h - 0.5
    u0, v0 = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = (u - u0)[..., None], (v - v0)[..., None]
    u1, v1 = (u0 + 1) % w, np.clip(v0 + 1, 0, h - 1)
    u0, v0 = u0 % w, np.clip(v0, 0, h - 1)
    return (tex[v0, u0] * (1 - fu) * (1 - fv) + tex[v0, u1] * fu * (1 - fv)
            + tex[v1, u0] * (1 - fu) * fv + tex[v1, u1] * fu * fv)


def segmento(px, py, a, b, w):
    # copertura (0/1) di un segmento spesso w con estremi arrotondati, e posizione relativa attraverso lo spessore
    d = b - a
    t = np.clip(((px - a[0]) * d[0] + (py - a[1]) * d[1]) / (d @ d), 0, 1)
    dist = np.hypot(px - a[0] - t * d[0], py - a[1] - t * d[1])
    return dist <= w / 2, np.clip(dist / (w / 2), 0, 1)


def icona(tex, n, raggio, stelle=True, asse=True):
    N = n * SS
    yy, xx = np.mgrid[0:N, 0:N]
    X, Y = (xx + 0.5) / N, (yy + 0.5) / N  # 0..1, Y verso il basso

    # fondo: gradiente radiale ellittico come nel CSS della pagina (120% × 90%, centrato al 35% e 40%)
    t = np.hypot((X - 0.35) / 1.2, (Y - 0.40) / 0.9)
    col = np.zeros((N, N, 3))
    for (t0, c0), (t1, c1) in zip(FONDO, FONDO[1:]):
        k = np.clip((t - t0) / (t1 - t0), 0, 1)[..., None]
        m = ((t >= t0) & (t <= t1))[..., None] if t1 < 1 else (t >= t0)[..., None]
        col = np.where(m, rgb(c0) * (1 - k) + rgb(c1) * k, col)
    col = lin(col)
    if stelle:
        for sx, sy, a in STELLE:
            col += 0.9 * a * np.exp(-((X - sx) ** 2 + (Y - sy) ** 2) / (2 * max(0.0032, 0.7 / n) ** 2))[..., None]

    # coordinate nel piano del globo (raggio 1, y in alto)
    px, py = (X - 0.5) / raggio, -(Y - 0.5) / raggio
    rr = px * px + py * py
    dentro = rr <= 1
    pz = np.sqrt(np.clip(1 - rr, 0, 1))

    # asse: il polo nord, inclinato verso destra; la parte sud esce da dietro il globo
    ct, st, cl, sl = math.cos(INCL), math.sin(INCL), math.cos(LAT0 * math.pi / 180), math.sin(LAT0 * math.pi / 180)
    dir2 = np.array([st, ct])  # direzione dell'asse nell'immagine (proiezione del polo nord, lunga cl)
    w = 0.06
    oro = lambda s: lin(rgb(ORO_CHIARO)) * (1 - s * s)[..., None] + lin(rgb(ORO_SCURO)) * (s * s)[..., None]
    if asse:
        m, s = segmento(px, py, -dir2 * 1.0, -dir2 * 1.2, w)
        col = np.where(m[..., None], oro(s), col)

    # atmosfera: alone azzurro fuori dal disco, più forte dalla parte del Sole
    r = np.sqrt(rr)
    lato = 0.3 + 0.7 * liscio(-0.5, 0.6, (px * SOLE[0] + py * SOLE[1]) / np.maximum(r, 1e-6))
    alone = np.where(dentro, 0, np.clip(1 - (r - 1) / 0.1, 0, 1) ** 2 * 0.55 * lato)
    col += lin(rgb(ATMO)) * alone[..., None]

    # globo: dall'immagine alla vista non inclinata (rotazione inversa), poi alle coordinate geografiche
    ex, ey, ez = px * ct - py * st, px * st + py * ct, pz
    lat = np.degrees(np.arcsin(np.clip(ey * cl + ez * sl, -1, 1)))
    lng = LNG0 + np.degrees(np.arctan2(ex, ez * cl - ey * sl))
    carta = campiona(tex, lat, lng)
    d = px * SOLE[0] + py * SOLE[1] + pz * SOLE[2]
    giorno = liscio(-0.2, 0.08, d)[..., None]
    luce = (NOTTE + (1 - NOTTE) * giorno) * (0.78 + 0.42 * np.clip(d, 0, 1))[..., None]
    crep = (np.exp(-((d + 0.03) / 0.08) ** 2) * 0.45)[..., None]
    luce = luce * (1 - crep + crep * np.array([1.0, 0.74, 0.55]))
    bordo = ((1 - pz) ** 3 * 0.55)[..., None] * (0.25 + 0.75 * giorno)
    globo = carta * luce * (1 - bordo) + lin(rgb(ATMO)) * bordo
    col = np.where(dentro[..., None], globo, col)

    # parte nord dell'asse, davanti al globo, con un'ombra scura sotto per staccarla dalla calotta polare
    if asse:
        a, b = dir2 * cl, dir2 * 1.24
        m, _ = segmento(px, py, a, b, w * 1.5)
        col = np.where(m[..., None], col * 0.6, col)
        m, s = segmento(px, py, a, b, w)
        col = np.where(m[..., None], oro(s), col)

    # riduzione in luce lineare (media dei blocchi SS×SS), poi sRGB
    col = col.reshape(n, SS, n, SS, 3).mean(axis=(1, 3))
    return Image.fromarray((srgb(col) * 255 + 0.5).astype(np.uint8), 'RGB')


def main():
    tex = lin(np.asarray(Image.open(os.path.join(IMG, 'fisica.jpg')).convert('RGB'), np.float32) / 255).astype(np.float32)
    # «any»: il globo occupa quasi tutta l'icona (iPhone e Android la ritagliano a angoli arrotondati);
    # «maskable»: Android può ritagliarla a cerchio, quindi globo e asse restano entro il 40% dal centro;
    # favicon: a 32 pixel l'asse diventerebbe due macchioline, quindi solo il globo, più grande
    for nome, n, raggio, stelle, asse in [('icona-180', 180, .335, True, True), ('icona-192', 192, .335, True, True),
                                          ('icona-512', 512, .335, True, True), ('icona-maskable-192', 192, .27, True, True),
                                          ('icona-maskable-512', 512, .27, True, True), ('icona-32', 32, .44, False, False)]:
        icona(tex, n, raggio, stelle, asse).save(os.path.join(IMG, nome + '.png'), optimize=True)
        print('scritta img/' + nome + '.png')


if __name__ == '__main__':
    main()
