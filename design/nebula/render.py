"""Рисует чёрную дыру и туманность для главного экрана.

Запуск:  python render.py            (нужны numpy, scipy, Pillow)
Выход:   far.webp     туманность главного экрана, самый дальний слой.
         hole.webp    чёрная дыра, кольцо и луч на прозрачном фоне, слой поближе.
         cosmos.webp  то же одной картинкой: для значка и прототипа.
         inside-0…3   такие же туманности без дыры, тихие: через них пролетают, решая примеры.
Звёзды и огоньки сюда не входят: приложение один раз рисует их поверх на canvas,
поэтому они резкие на любом экране, а огоньков может становиться больше.

Дыра не нарисована, а посчитана: для каждой точки картинки берётся луч света
и решается уравнение его пути рядом с невращающейся чёрной дырой,
    u'' = 3Mu^2 - u,   u = 1/r.
Там, где луч пересекает раскалённый диск, точка светится. Поэтому кольцо вокруг
тени получается само: это диск за дырой, свет которого дыра огибает.

Телефон ничего из этого не считает, он показывает готовую картинку.
"""
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

rng = np.random.default_rng(20261229)

# ---------- размеры в точках экрана ----------
SHADOW = 62.0                # радиус тени, pt
SCALE = 2.5                  # пикселей на точку
HOLE_W, HOLE_H = 480, 400    # область дыры, pt; центр дыры в центре области
NEB_W, NEB_H = 480, 720      # вся картинка, pt; ниже идёт ровный цвет фона
NEB_CX, NEB_CY = 240, 420    # где на картинке центр дыры
BG = (10, 4, 6)               # тот же цвет, что --bg в tokens.css

# ---------- физика, M = 1 ----------
B_CRIT = 3 * np.sqrt(3)      # радиус тени в единицах массы
PT = B_CRIT / SHADOW         # единиц массы в одной точке экрана
INCL = np.radians(86.2)      # почти с ребра: ближний край диска виден как луч
R_IN, R_OUT = 5.4, 26.0


def lerp_palette(t, stops):
    t = np.clip(t, 0, 1)
    xs = np.array([s[0] for s in stops])
    out = np.empty(t.shape + (3,), np.float32)
    for c in range(3):
        out[..., c] = np.interp(t, xs, [s[1][c] for s in stops])
    return out


def ray_table():
    """u(b, phi) для набора прицельных расстояний b."""
    d = np.geomspace(1e-4, 45, 1500)
    b = np.unique(np.concatenate([B_CRIT - d[d < B_CRIT - 0.05], [B_CRIT], B_CRIT + d]))
    n, end = 5200, 2 * np.pi + 0.05
    h = end / n
    u = np.zeros_like(b)
    v = 1 / b
    tab = np.zeros((len(b), n + 1), np.float32)
    f = lambda q: 3 * q * q - q
    dead = np.zeros(len(b), bool)
    for i in range(1, n + 1):
        k1u, k1v = v, f(u)
        k2u, k2v = v + h / 2 * k1v, f(u + h / 2 * k1u)
        k3u, k3v = v + h / 2 * k2v, f(u + h / 2 * k2u)
        k4u, k4v = v + h * k3v, f(u + h * k3u)
        u = u + h / 6 * (k1u + 2 * k2u + 2 * k3u + k4u)
        v = v + h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
        dead |= (u > 0.5) | (u < 0)          # упал в дыру или улетел
        u = np.where(dead, 0, u)
        v = np.where(dead, 0, v)
        tab[:, i] = np.where(dead, 0, u)
    return b, tab, h


def fbm(shape, beta, seed, aniso=(1.0, 1.0)):
    """Облачный шум со спектром 1/f^beta, значения около 0, разброс 1."""
    r = np.random.default_rng(seed)
    h, w = shape
    fy = np.fft.fftfreq(h)[:, None] * h * aniso[0]
    fx = np.fft.rfftfreq(w)[None, :] * w * aniso[1]
    k = np.hypot(fy, fx)
    k[0, 0] = 1
    amp = k ** (-beta / 2)
    amp[0, 0] = 0
    ph = np.exp(2j * np.pi * r.random(k.shape))
    a = np.fft.irfft2(amp * ph, s=shape)
    return (a / a.std()).astype(np.float32)


def disk_brightness(r, psi, lam, streak):
    e = np.clip((r - R_IN) / 0.9, 0, 1) ** 0.8 * (R_IN / r) ** 3.7
    e *= np.clip((R_OUT - r) / 9, 0, 1) ** 1.2
    # полосы вдоль движения газа
    ty = np.log(r / R_IN) / np.log(R_OUT / R_IN) * (streak.shape[0] - 1)
    tx = (psi / (2 * np.pi) % 1) * streak.shape[1]
    s = map_coordinates(streak, [ty, tx], order=1, mode="wrap")
    e *= np.clip(0.78 + 0.34 * s, 0.12, 1.9)
    # сторона, летящая к нам, ярче; эффект смягчён, чтобы картинка не завалилась набок
    omega = r ** -1.5
    g = np.sqrt(np.clip(1 - 3 / r, 0, 1)) / (1 - omega * lam)
    return e * np.clip(g, 0, 3) ** 1.25


def render_hole():
    ss = 2
    s = SCALE * ss
    W, H = int(HOLE_W * s), int(HOLE_H * s)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    x = (x + 0.5 - W / 2) / s * PT
    y = -(y + 0.5 - H / 2) / s * PT
    b = np.hypot(x, y)
    sa, ca = y / b, x / b
    btab, tab, h = ray_table()
    bi = np.interp(b, btab, np.arange(len(btab)))
    streak = fbm((256, 1024), 2.2, 5, aniso=(1.0, 9.0))
    o = np.array([np.sin(INCL), 0, np.cos(INCL)])
    phi1 = np.arctan2(np.cos(INCL), -sa * np.sin(INCL))   # угол встречи с плоскостью диска
    phi1 = np.where(phi1 <= 0, phi1 + np.pi, phi1)
    light = np.zeros((H, W), np.float32)
    lam = x * np.sin(INCL)
    for order in range(2):
        phi = phi1 + order * np.pi
        u = map_coordinates(tab, [bi, phi / h], order=1, mode="nearest")
        r = np.where(u > 1e-4, 1 / np.maximum(u, 1e-4), 1e4)
        ok = (r > R_IN) & (r < R_OUT)
        cx = np.cos(phi) * o[0] - np.sin(phi) * sa * np.cos(INCL)
        cy = np.sin(phi) * ca
        psi = np.arctan2(cy, cx)
        e = np.where(ok, disk_brightness(np.where(ok, r, R_IN + 1), psi, lam, streak), 0)
        light += e * (b >= B_CRIT if order else 1.0)
    shadow = (b < B_CRIT).astype(np.float32)

    def shrink(a):
        return a.reshape(H // ss, ss, W // ss, ss).mean((1, 3))

    return shrink(light), shrink(shadow)


def compose_hole():
    L, shadow = render_hole()
    H, W = L.shape
    px = SCALE
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    x = (x + 0.5 - W / 2) / px
    y = (y + 0.5 - H / 2) / px
    L = L / np.percentile(L[L > 0], 99.5)
    rad = np.hypot(x, y)
    # свечение объектива: близкое, среднее, широкое и вытянутый по горизонтали луч
    glow1 = gaussian_filter(L, 2.2 * px)
    glow2 = gaussian_filter(L, 9 * px)
    glow3 = gaussian_filter(L, 34 * px)
    streak = gaussian_filter1d(gaussian_filter1d(np.clip(L, 0, 1.2), 0.7 * px, axis=0), 74 * px, axis=1)
    streak = streak * np.exp(-((y - 3.2) / 1.5) ** 2)
    streak /= streak.max()
    dim = 1 - 0.90 * gaussian_filter(shadow, 1.2 * px)      # тень остаётся чёрной
    core = 1 - np.exp(-1.9 * L ** 1.12)
    col = np.zeros((H, W, 3), np.float32)
    col += lerp_palette(core, [
        (0.00, (0, 0, 0)), (0.16, (0.17, 0.016, 0.034)), (0.40, (0.47, 0.060, 0.090)),
        (0.62, (0.84, 0.270, 0.205)), (0.80, (1.00, 0.640, 0.460)), (1.00, (1.00, 0.945, 0.870))])
    col += (glow1 * 0.18 * dim)[..., None] * np.array([1.0, 0.42, 0.30])
    col += (glow2 * 0.21 * dim)[..., None] * np.array([0.92, 0.15, 0.15])
    col += (glow3 * 0.32 * dim)[..., None] * np.array([0.78, 0.07, 0.11])
    col += (streak * 0.72)[..., None] * np.array([1.0, 0.56, 0.42])
    # к краям слоя всё уходит в ноль, чтобы не было видно границы картинки
    edge = np.clip((HOLE_H / 2 - np.abs(y)) / 70, 0, 1) ** 1.5
    edge *= np.clip((HOLE_W / 2 - np.abs(x)) / 60, 0, 1) ** 1.2
    col *= edge[..., None]
    return np.clip(col, 0, 1), gaussian_filter(shadow, 0.35 * px)


def picture(col):
    return Image.fromarray(np.clip(col * 255, 0, 255).round().astype(np.uint8), "RGB")


def compose():
    hole, shadow = compose_hole()
    W, H = int(NEB_W * SCALE), int(NEB_H * SCALE)
    pad = 1.6
    N = (int(H * pad), int(W * pad))
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = (x / SCALE - NEB_CX) / SHADOW
    dy = (y / SCALE - NEB_CY) / SHADOW
    r = np.hypot(dx, dy) + 1e-3
    # тяготение дыры слегка раздвигает фон вокруг неё
    k = 1 - 1.05 / np.maximum(r, 1.05) ** 2
    lx = (NEB_CX + dx * k * SHADOW) * SCALE + (N[1] - W) / 2
    ly = (NEB_CY + dy * k * SHADOW) * SCALE + (N[0] - H) / 2
    wx, wy = fbm(N, 4.2, 11), fbm(N, 4.2, 12)
    amp = 60 * SCALE

    def sample(field, extra=1.0):
        px = lx + amp * extra * map_coordinates(wx, [ly, lx], order=1, mode="wrap")
        py = ly + amp * extra * map_coordinates(wy, [ly, lx], order=1, mode="wrap")
        return map_coordinates(field, [py, px], order=1, mode="wrap")

    c = sample(fbm(N, 3.6, 27)) + 0.34 * sample(fbm(N, 2.9, 22), 0.8)
    cloud = 1 / (1 + np.exp(-(c - 0.25) * 2.4))
    lanes = np.exp(-(np.abs(sample(fbm(N, 3.7, 31), 1.2)) / 0.34) ** 1.3)     # тёмные провалы
    d = cloud * (1 - 0.84 * lanes)
    # свет идёт от дыры: рядом ярче, внизу, под текстом, темно
    near = np.exp(-(np.hypot(dx * 0.75, dy) / 3.6) ** 2)
    down = np.clip(1.0 - np.maximum(dy - 1.2, 0) / 2.9, 0, 1) ** 1.3
    d = d * (0.22 + 0.86 * near) * down
    col = np.zeros((H, W, 3), np.float32) + np.array(BG, np.float32) / 255
    col += lerp_palette(d, [(0, (0, 0, 0)), (0.25, (0.085, 0.006, 0.018)), (0.55, (0.235, 0.020, 0.048)),
                            (1.0, (0.46, 0.055, 0.088))])
    # дыра поверх туманности: свет складывается, тень закрывает
    t, l = int((NEB_CY - HOLE_H / 2) * SCALE), int((NEB_CX - HOLE_W / 2) * SCALE)
    part = np.s_[t:t + hole.shape[0], l:l + hole.shape[1]]
    # те же два слоя порознь: в приложении они движутся с разной скоростью
    m = np.clip((NEB_H - y / SCALE) / 60, 0, 1)[..., None]
    far = picture(np.array(BG, np.float32) / 255 * (1 - m) + col * m)
    cover = np.clip(np.maximum(hole.max(-1), shadow), 1e-4, 1)[..., None]
    layer = Image.fromarray(np.clip(np.concatenate([hole / cover, cover], -1) * 255, 0, 255).round().astype(np.uint8), "RGBA")
    back = col[part] * (1 - shadow[..., None])
    col[part] = back + hole * (1 - back)
    # нижний край без следа переходит в цвет фона
    col = np.clip(np.array(BG, np.float32) / 255 * (1 - m) + col * m, 0, 1) * 255
    col += rng.normal(0, 0.6, (H, W, 1)) * np.clip(d * 12, 0, 1)[..., None]   # зерно против полос
    return Image.fromarray(np.clip(col, 0, 255).round().astype(np.uint8), "RGB"), far, layer


IN_W, IN_H, IN_SCALE = 460, 1000, 1.6     # во весь экран самого большого iPhone


WINE = [(0, (0, 0, 0)), (0.25, (0.085, 0.006, 0.018)), (0.55, (0.235, 0.020, 0.048)), (1.0, (0.46, 0.055, 0.088))]
PLUM = [(0, (0, 0, 0)), (0.25, (0.076, 0.006, 0.024)), (0.55, (0.212, 0.018, 0.060)), (1.0, (0.42, 0.050, 0.112))]
EMBER = [(0, (0, 0, 0)), (0.25, (0.088, 0.007, 0.014)), (0.55, (0.244, 0.024, 0.038)), (1.0, (0.48, 0.070, 0.072))]
DUSK = [(0, (0, 0, 0)), (0.25, (0.080, 0.006, 0.020)), (0.55, (0.222, 0.018, 0.050)), (1.0, (0.44, 0.050, 0.094))]


def compose_inside(seed, tint, side):
    """Внутри дыры. Там, где пример и текст, почти темно; под клавишами светлее, иначе стекла не видно."""
    W, H = int(IN_W * IN_SCALE), int(IN_H * IN_SCALE)
    N = (int(H * 1.4), int(W * 1.8))
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    ly, lx = y + (N[0] - H) / 2, x + (N[1] - W) / 2
    wx, wy = fbm(N, 4.2, seed), fbm(N, 4.2, seed + 1)
    amp = 70 * IN_SCALE

    def sample(field, extra=1.0):
        px = lx + amp * extra * map_coordinates(wx, [ly, lx], order=1, mode="wrap")
        py = ly + amp * extra * map_coordinates(wy, [ly, lx], order=1, mode="wrap")
        return map_coordinates(field, [py, px], order=1, mode="wrap")

    c = sample(fbm(N, 3.7, seed + 2)) + 0.30 * sample(fbm(N, 3.0, seed + 3), 0.8)
    cloud = 1 / (1 + np.exp(-(c - 0.05) * 2.2))
    lanes = np.exp(-(np.abs(sample(fbm(N, 3.8, seed + 4), 1.2)) / 0.30) ** 1.3)
    d = cloud * (1 - 0.80 * lanes)
    u, v = x / W, y / H
    low = np.exp(-(((u - side) / 0.75) ** 2 + ((v - 0.80) / 0.24) ** 2))      # свет под клавишами
    top = 0.62 * np.exp(-(((u - 1 + side) / 0.55) ** 2 + ((v - 0.10) / 0.16) ** 2))    # отсвет сверху слева
    d = d * (0.13 + 0.92 * low + top)
    col = np.zeros((H, W, 3), np.float32) + np.array((7, 3, 4), np.float32) / 255
    col += lerp_palette(d, tint)
    col = np.clip(col, 0, 1) * 255 + rng.normal(0, 0.6, (H, W, 1)) * np.clip(d * 12, 0, 1)[..., None]
    return Image.fromarray(np.clip(col, 0, 255).round().astype(np.uint8), "RGB")


INSIDE = [(51, WINE, 0.62), (151, PLUM, 0.30), (251, EMBER, 0.70), (351, DUSK, 0.42)]


def save_main():
    whole, far, layer = compose()
    whole.save("cosmos.webp", quality=90, method=6)
    far.save("far.webp", quality=86, method=6)
    layer.save("hole.webp", quality=88, method=6, alpha_quality=90)


def save_inside(i):
    global rng
    rng = np.random.default_rng(INSIDE[i][0])
    compose_inside(*INSIDE[i]).save(f"inside-{i}.webp", quality=88, method=6)


if __name__ == "__main__":
    # python render.py         все картинки, каждая в своём процессе
    # python render.py inside  только туманности для полёта
    with ProcessPoolExecutor(4) as pool:
        jobs = [pool.submit(save_inside, i) for i in range(len(INSIDE))]
        if "inside" not in sys.argv:
            jobs.append(pool.submit(save_main))
        for job in jobs:
            job.result()
