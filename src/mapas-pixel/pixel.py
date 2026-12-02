"""Hemvria em pixel (teste, lote 251). O mesmo traçado de layout.py (256 x 170 quadrados de 5 m), desenhado como
pixel art de 16 bits: 8 pixels de arte por quadrado, sem desfoque, paleta fixa, contorno de 1 pixel e sombra "dura".
No fim, cada pixel de arte vira um bloco de A x A (sem suavizar). Uso: python3 pixel.py <ampliação> <saída>"""
import sys, math, time
import numpy as np, cv2
from scipy.spatial import Voronoi
import layout as L

S = 8                                   # pixels de arte por quadrado
AMP = int(sys.argv[1]) if len(sys.argv) > 1 else 4
OUTF = sys.argv[2] if len(sys.argv) > 2 else 'prev.png'
WP, HP = L.W * S, L.H * S
rng = np.random.default_rng(20261202)
T0 = time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}s]', *a, flush=True)

def hx(s): s = s.lstrip('#'); return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
PAL = {k: hx(v) for k, v in dict(
    G0='#2f4d33', G1='#3e6640', G2='#4f7d4a', G3='#6c9a57', G4='#8bb86a',
    F0='#263d2c', F1='#30503a', F2='#3d6444',                     # o campo de fora (mais escuro)
    D0='#5c4a35', D1='#735d40', D2='#8a704d', D3='#a3885d',
    C0='#33323a', C1='#5b5a64', C2='#6f6e79', C3='#84838d', C4='#9b9aa3',
    P0='#46454e', P1='#8a8790', P2='#a19fa6', P3='#b9b6ba',
    Q0='#4a433d', Q1='#7d7268', Q2='#93877b', Q3='#a89b8d',
    M0='#4d3f33', M1='#65523f', M2='#7a644b',                     # a lama do Escoadouro
    W0='#173450', W1='#21496b', W2='#2c5e86', W3='#4f8db3', W4='#9fd3e6',
    K0='#1c1b22', K1='#45444f', K2='#62616d', K3='#7f7e8a', K4='#a2a1ab',
    T0='#1b2e20', T1='#28472c', T2='#36613a', T3='#4c7f47', T4='#6fa35c',
    O0='#17161b',
    Y0='#ffd98a', Y1='#ffb84a',
    B0='#3e2b1d', B1='#5a3f29', B2='#7a5838', B3='#98734b',      # a madeira
).items()}
# os telhados: (escuro, meio, claro, cumeeira)
ROOF = {
    'ardosia': ['#353b4a', '#475064', '#5b667d', '#76829a'],
    'ardosia2': ['#3a3f4a', '#4e5462', '#646b7b', '#808797'],
    'barro': ['#6e2f24', '#8f4130', '#ad573d', '#c9775a'],
    'barro2': ['#7a3a26', '#9c4f33', '#b9683f', '#d18a5e'],
    'tabua': ['#4f3626', '#684732', '#80593e', '#9c7150'],
    'sape': ['#6a5a32', '#85723f', '#9f894c', '#b9a262'],
    'cobre': ['#2e5a56', '#3d7470', '#4f8f87', '#73afa4'],
    'chumbo': ['#2f3340', '#3e4353', '#525869', '#6c7386'],
    'pedra': ['#4a4954', '#62616d', '#7b7a86', '#9897a2'],
}
ROOF = {k: [hx(c) for c in v] for k, v in ROOF.items()}
WB = {'velha': ['ardosia', 'ardosia', 'ardosia2', 'barro', 'cobre'], 'escoadouro': ['sape', 'sape', 'tabua', 'tabua', 'barro'],
      'artesaos': ['barro', 'barro2', 'tabua', 'ardosia2'], 'cais': ['tabua', 'tabua', 'ardosia2', 'barro'],
      'mercado': ['barro', 'barro2', 'ardosia', 'tabua'], 'nobre': ['ardosia', 'cobre', 'ardosia2', 'barro2'], 'comum': ['barro', 'barro2', 'tabua', 'ardosia2', 'sape']}

# ---------------- as máscaras (sem suavizar: borda de pixel) ----------------
def mask(): return np.zeros((HP, WP), np.uint8)
def P(pts): return (np.array(pts, float).reshape(-1, 2) * S).round().astype(np.int32).reshape(-1, 1, 2)
def poly(m, pts, v=255): cv2.fillPoly(m, [P(pts)], v, cv2.LINE_8); return m
def pline(m, pts, w, v=255, closed=False): cv2.polylines(m, [P(pts)], closed, v, max(1, int(round(w * S))), cv2.LINE_8); return m
def disc(m, x, y, r, v=255): cv2.circle(m, (int(round(x * S)), int(round(y * S))), max(1, int(round(r * S))), v, -1, cv2.LINE_8); return m
def rect(m, x0, y0, x1, y1, v=255): m[int(round(y0 * S)):int(round(y1 * S)), int(round(x0 * S)):int(round(x1 * S))] = v; return m
def borda(m, n=1): return cv2.subtract(m, cv2.erode(m, np.ones((3, 3), np.uint8), iterations=n))
def desloca(m, dx, dy): return np.roll(np.roll(m, dy, 0), dx, 1)

cv = np.zeros((HP, WP, 3), np.float32)
OBJ = []                                  # (lote 251) as peças do plano em pixel
r1 = lambda v: round(float(v), 1)
def pinta(m, cor):
    cv[m > 0] = cor if isinstance(cor, np.ndarray) else PAL[cor]
def pinta_arr(m, arr): cv[m > 0] = arr[m > 0]
def escurece(m, f): cv[m > 0] *= f

yy, xx = np.mgrid[0:HP, 0:WP]
def ruido(cel, seed):
    g = np.random.default_rng(seed).random((HP // cel + 2, WP // cel + 2)).astype(np.float32)
    return cv2.resize(g, ((WP // cel + 2) * cel, (HP // cel + 2) * cel), interpolation=cv2.INTER_LINEAR)[:HP, :WP]
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) / 16
BY = BAYER[yy % 4, xx % 4]
def dither(n, cores):
    """n (0..1) em faixas de cor, com o pontilhado 4x4 nas transições (o jeito de 16 bits)"""
    k = len(cores)
    v = np.clip(n * k + (BY - .5) * 0.9, 0, k - 1e-3).astype(np.int32)
    return np.stack([PAL[c] for c in cores])[v]

# ---------------- as texturas de chão ----------------
log('texturas')
N1, N2 = ruido(14, 1), ruido(5, 2)
TX = {}
TX['grama'] = dither(0.65 * N1 + 0.35 * N2, ['G0', 'G1', 'G2', 'G3'])
tufo = (np.random.default_rng(3).random((HP, WP)) < 0.012)
TX['grama'][tufo] = PAL['G4']
TX['fora'] = dither(0.65 * N1 + 0.35 * N2, ['F0', 'F1', 'F2'])
TX['terra'] = dither(0.5 * N1 + 0.5 * N2, ['D0', 'D1', 'D2'])
TX['lama'] = dither(0.4 * N1 + 0.6 * N2, ['M0', 'M1', 'M2'])
TX['jardim'] = dither(0.6 * N2 + 0.4 * N1, ['G1', 'G2', 'G3', 'G4'])
def pedras(bw, bh, cores, junta, seed, deslocar=True):
    """as pedras em fileiras (como tijolo): bw x bh pixels, a junta de 1 pixel"""
    r = np.random.default_rng(seed)
    fil = yy // bh
    off = (fil % 2) * (bw // 2) if deslocar else 0
    col = (xx + off) // bw
    idp = (fil * 7919 + col * 104729) % 9973
    tab = r.integers(0, len(cores), 9973)
    out = np.stack([PAL[c] for c in cores])[tab[idp]]
    j = ((yy % bh) == 0) | (((xx + off) % bw) == 0)
    out[j] = PAL[junta]
    # a luz do noroeste: o pixel de cima e da esquerda de cada pedra mais claro
    luz = ((yy % bh) == 1) | (((xx + off) % bw) == 1)
    out[luz & ~j] = np.minimum(out[luz & ~j] * 1.12, 255)
    return out
TX['rua'] = pedras(3, 2, ['C1', 'C2', 'C2', 'C3'], 'C0', 4)
TX['rua_grande'] = pedras(4, 3, ['C2', 'C3', 'C3', 'C4'], 'C0', 5)
TX['praca'] = pedras(5, 5, ['P1', 'P2', 'P2', 'P3'], 'P0', 6, deslocar=False)
TX['cais'] = pedras(6, 3, ['Q1', 'Q2', 'Q2', 'Q3'], 'Q0', 7)
TX['muro'] = pedras(4, 2, ['K2', 'K2', 'K3'], 'K1', 8)
TX['patio'] = pedras(4, 4, ['P1', 'P1', 'P2'], 'P0', 9, deslocar=False)
TX['madeira_h'] = np.stack([PAL['B2'], PAL['B3'], PAL['B2'], PAL['B1']])[(yy // 1) % 4]
TX['madeira_v'] = np.stack([PAL['B2'], PAL['B3'], PAL['B2'], PAL['B1']])[(xx // 1) % 4]

# ---------------- o traçado (igual ao Hemvria de antes) ----------------
log('traçado')
city = poly(mask(), L.OUT)
old = poly(mask(), L.OLD)
river = pline(mask(), L.RIV, 2 * L.RHW)
embank = pline(mask(), L.RIV, 2 * L.RHW + 1.0)
cx0, cy0, cx1, cy1 = L.CAS
castle = rect(mask(), cx0, cy0, cx1, cy1)
cathedral = mask()
for (a, b, c, d) in L.CATEDRAL: rect(cathedral, a, b, c, d)
disc(cathedral, *L.APSE)
adro = mask(); poly(adro, L.PRACA_LUZ); rect(adro, 75.5, 33.5, 82, 50.5); rect(adro, 79, 36.5, 110, 47.5); rect(adro, 93, 29, 105, 55); disc(adro, 108, 42, 5)
plazas = mask()
for pl in (L.PRACA_LUZ, L.MERCADO, L.LARGO_PONTE, L.LARGO_SUL): poly(plazas, pl)
plazas |= (adro & ~cathedral)
streets_main = mask()
for pts, hw in L.MAIN: pline(streets_main, pts, 2 * hw)
def inset(pl, d):
    c = np.mean(pl, 0)
    return [tuple(c + (np.array(p) - c) * (1 - d / max(1e-6, np.linalg.norm(np.array(p) - c)))) for p in pl]
ring = pline(mask(), inset(L.OUT, 3.2), 1.4, closed=True)
ring_old = pline(mask(), inset(L.OLD, 2.4), 1.2, closed=True)
cas_ring = rect(mask(), cx0 - 2.2, cy0 - 2.2, cx1 + 2.2, cy1 + 2.2) & ~castle & old
keep_out = cv2.dilate(castle | adro | plazas | embank, np.ones((3, 3), np.uint8), iterations=4)

log('ruas de bairro')
ESP = {'velha': 10, 'escoadouro': 7, 'artesaos': 11, 'cais': 10, 'mercado': 11, 'nobre': 17, 'comum': 12}
def sementes(dentro_old):
    cand = rng.random((60000, 2)) * (L.W, L.H)
    acc, grid = [], {}
    for x, y in cand:
        if not L.dentro(L.OUT, x, y) or L.dentro(L.OLD, x, y) != dentro_old: continue
        r = ESP[L.bairro(x, y)]
        gx, gy = int(x // 4), int(y // 4); ok = True
        for i in range(gx - 5, gx + 6):
            for j in range(gy - 5, gy + 6):
                for (px, py, pr) in grid.get((i, j), ()):
                    if (px - x) ** 2 + (py - y) ** 2 < (0.5 * (r + pr)) ** 2: ok = False; break
                if not ok: break
            if not ok: break
        if ok: acc.append((x, y)); grid.setdefault((gx, gy), []).append((x, y, r))
    return np.array(acc)
streets_sec = mask()
for inside in (True, False):
    sp = sementes(inside)
    vor = Voronoi(np.r_[sp, [(-500, -500), (800, -500), (-500, 800), (800, 800)]])
    m = mask()
    for (a, b) in vor.ridge_vertices:
        if a < 0 or b < 0: continue
        p, q = vor.vertices[a], vor.vertices[b]
        bb = L.bairro(*((p + q) / 2))
        pline(m, [p, q], 1.0 if bb == 'escoadouro' else 1.25 if bb in ('velha', 'cais') else 1.4)
    lim = old if inside else (city & ~old)
    streets_sec |= (m & lim)
streets_sec &= ~keep_out
streets_sec |= ring | ring_old | cas_ring
streets_sec &= ~(castle | cathedral | river)
streets_main &= ~river

quay = pline(mask(), [(L.riox(y), y) for y in np.arange(104, 163, 1.0)], 2 * L.RHW + 5.0) & ~embank
quay |= (pline(mask(), L.RIV, 2 * L.RHW + 3.4) & ~embank)
quay &= city

WALL_OUT, WALL_OLD, WALL_CAS = 1.25, 1.0, 1.0
wall_out = pline(mask(), L.OUT, WALL_OUT, closed=True)
wall_old = pline(mask(), L.OLD, WALL_OLD, closed=True)
wall_cas = rect(mask(), cx0, cy0, cx1, cy1) & ~rect(mask(), cx0 + WALL_CAS, cy0 + WALL_CAS, cx1 - WALL_CAS, cy1 - WALL_CAS)
walls_all = wall_out | wall_old | wall_cas

# ---------------- as casas ----------------
log('quadras')
pav = streets_main | streets_sec | plazas | quay
land = city & ~(pav | embank | walls_all | castle | adro)
land[cv2.dilate(walls_all, np.ones((3, 3), np.uint8), iterations=5) > 0] = 0
BN = ['velha', 'escoadouro', 'artesaos', 'cais', 'mercado', 'nobre', 'comum']
bgrid = np.zeros((L.H, L.W), np.uint8)
for j in range(L.H):
    for i in range(L.W): bgrid[j, i] = BN.index(L.bairro(i + .5, j + .5))
bmap = cv2.resize(bgrid, (WP, HP), interpolation=cv2.INTER_NEAREST)
DEPTH = np.array([3.0, 2.2, 2.8, 3.6, 2.8, 3.4, 2.8], np.float32)
LOT = {'velha': 2.3, 'escoadouro': 1.7, 'artesaos': 2.4, 'cais': 3.6, 'mercado': 2.3, 'nobre': 4.2, 'comum': 2.5}
d = cv2.distanceTransform(land, cv2.DIST_L2, 5)
dep = DEPTH[bmap] * S
foot = ((d > 0) & (d < dep)).astype(np.uint8) * 255
nz = ruido(48, 31)
foot[(d > dep + 1.2 * S) & (d < 2 * dep + 1.2 * S) & (nz > 0.45) & (bmap != 5)] = 255
esc = (bmap == 1) & (d > 0) & (nz > 0.3) & (d < 3 * dep)
foot[esc] = 255
foot = mask()                                   # (as casas entram depois do chão)
# ---------------- o chão ----------------
log('chão')
pinta_arr(np.full((HP, WP), 255, np.uint8), TX['fora'])
yard = city & ~pav
pinta_arr(yard, TX['terra'])
pinta_arr(yard & (ruido(20, 41) > 0.5).astype(np.uint8) * 255, TX['grama'])
pinta_arr(yard & ((bmap == 5) * 255).astype(np.uint8), TX['jardim'])
pinta_arr(rect(mask(), cx0 + 1, cy0 + 1, cx1 - 1, cy1 - 1), TX['patio'])
pinta_arr(rect(mask(), 162.5, 53, 180, 58.5), TX['terra'])
pinta_arr(rect(mask(), 155, 24.5, 171, 29), TX['jardim'])
pinta_arr(streets_sec, TX['rua'])
pinta_arr(streets_sec & ((bmap == 1) * 255).astype(np.uint8), TX['lama'])
pinta_arr(streets_main, TX['rua_grande'])
pinta_arr(quay, TX['cais'])
pinta_arr(plazas, TX['praca'])
# a beira da rua: 1 pixel mais escuro onde a rua encontra a terra (o meio-fio)
mf = borda(pav) & yard
escurece(mf, 0.78)

# ---------------- o rio ----------------
log('rio')
pinta_arr(embank, TX['muro'])
dagua = cv2.distanceTransform(river, cv2.DIST_L2, 3)
nag = 0.55 * ruido(10, 51) + 0.45 * np.clip(dagua / (2.5 * S), 0, 1)
agua = dither(nag, ['W0', 'W1', 'W2'])
pinta_arr(river, agua)
pinta(river & ((dagua <= 1.5) * 255).astype(np.uint8), 'W0')
# as ondinhas: tracinhos claros de 3 a 5 pixels
on = mask()
for k in range(int(L.H * 9)):
    y = rng.random() * L.H; x = L.riox(y) + (rng.random() - .5) * 2 * (L.RHW - 1.2)
    px, py = int(x * S), int(y * S); ln = rng.integers(2, 5)
    on[py, px - ln // 2:px + ln // 2 + 1] = 255
on &= river
pinta(on, 'W3')
pinta(desloca(on, 1, 1) & river & ~on, 'W0')
brilho = (np.random.default_rng(52).random((HP, WP)) < 0.004) & (river > 0)
cv[brilho] = PAL['W4']
pinta(borda(embank) & ~river, 'K1')

# ---------------- as sombras duras ----------------
def sombra(m, dx, dy, f=0.62):
    sh = desloca(m, dx, dy) & ~m
    escurece(sh, f)
sombra(walls_all, 2, 3)

# ---------------- as casas: retângulos de frente para a rua, com o telhado de duas águas ----------------
log('casas')
LUZ = np.array([-0.7071, -0.7071], np.float32)     # a luz do noroeste
gy_, gx_ = np.gradient(cv2.GaussianBlur(d, (0, 0), 3))
ocup = np.zeros((HP, WP), np.uint8)
livre = (land > 0).astype(np.uint8)
FRENTE = {'velha': (1.8, 2.8), 'escoadouro': (1.3, 2.0), 'artesaos': (1.8, 2.9), 'cais': (2.6, 4.2), 'mercado': (1.8, 2.8), 'nobre': (2.8, 4.4), 'comum': (1.9, 3.0)}
casas = []
def casa(cx, cy, n, larg, fundo, tipo):
    t = np.array([-n[1], n[0]], np.float32)
    hw, hd = larg * S / 2, fundo * S / 2
    c = np.array([cx, cy], np.float32)
    cant = np.array([c + t * hw + n * hd, c - t * hw + n * hd, c - t * hw - n * hd, c + t * hw - n * hd])
    x0, y0 = np.floor(cant.min(0)).astype(int); x1, y1 = np.ceil(cant.max(0)).astype(int) + 1
    if x0 < 0 or y0 < 0 or x1 >= WP or y1 >= HP: return False
    m = np.zeros((y1 - y0, x1 - x0), np.uint8)
    cv2.fillConvexPoly(m, (cant - (x0, y0)).round().astype(np.int32), 1, cv2.LINE_8)
    reg_l, reg_o = livre[y0:y1, x0:x1], ocup[y0:y1, x0:x1]
    if (m & (1 - reg_l)).sum() > 0.10 * m.sum() or (m & reg_o).any(): return False
    # um pixel de folga em volta (a casa vizinha encosta, mas não se sobrepõe)
    reg_o |= m
    casas.append((x0, y0, m, c, n, t, hd, tipo))
    OBJ.append(['h', r1(cx / S), r1(cy / S), round(math.degrees(math.atan2(n[1], n[0]))), r1(larg), r1(fundo), str(tipo)])
    return True
fr = (d > 0.5 * S) & (d < 1.6 * S)
ys, xs = np.nonzero(fr[::2, ::2]); ys, xs = ys * 2, xs * 2
ordem = rng.permutation(len(xs))
for j in ordem:
    x, y = xs[j], ys[j]
    g = np.array([gx_[y, x], gy_[y, x]], np.float32); gn = np.linalg.norm(g)
    if gn < 1e-3: continue
    n = g / gn                                                  # para dentro da quadra (longe da rua)
    b = BN[bmap[y, x]]; lf = FRENTE[b]
    larg = rng.uniform(*lf); fundo = DEPTH[BN.index(b)] * rng.uniform(0.8, 1.05)
    cxy = np.array([x, y], np.float32) + n * (fundo * S / 2 - d[y, x] + 0.4 * S)
    casa(cxy[0], cxy[1], n, larg, fundo, rng.choice(WB[b]))
# a segunda fileira e o miolo das quadras (no bairro pobre, quase tudo)
ys, xs = np.nonzero((d[::2, ::2] > 2.2 * S)); ys, xs = ys * 2, xs * 2
for j in rng.permutation(len(xs)):
    x, y = xs[j], ys[j]
    b = BN[bmap[y, x]]
    if b == 'nobre' and nz[y, x] < 0.75: continue
    if b not in ('escoadouro', 'velha') and nz[y, x] < 0.25: continue
    g = np.array([gx_[y, x], gy_[y, x]], np.float32); gn = np.linalg.norm(g)
    n = g / gn if gn > 1e-3 else np.array([0, 1], np.float32)
    lf = FRENTE[b]
    casa(x, y, n, rng.uniform(*lf), DEPTH[BN.index(b)] * rng.uniform(0.75, 1.0), rng.choice(WB[b]))
for passo in (0.75, 0.6):
    ys, xs = np.nonzero(fr[::2, ::2]); ys, xs = ys * 2, xs * 2
    for j in rng.permutation(len(xs)):
        x, y = xs[j], ys[j]
        if ocup[y, x]: continue
        g = np.array([gx_[y, x], gy_[y, x]], np.float32); gn = np.linalg.norm(g)
        if gn < 1e-3: continue
        n = g / gn; b = BN[bmap[y, x]]
        if b == 'nobre': continue
        lf = FRENTE[b]; fundo = DEPTH[BN.index(b)] * rng.uniform(0.75, 1.0)
        cxy = np.array([x, y], np.float32) + n * (fundo * S / 2 - d[y, x] + 0.4 * S)
        casa(cxy[0], cxy[1], n, rng.uniform(*lf) * passo, fundo, rng.choice(WB[b]))
log('casas:', len(casas))
for (x0, y0, m, c, n, t, hd, tipo) in casas: foot[y0:y0 + m.shape[0], x0:x0 + m.shape[1]][m > 0] = 255
sombra(foot, 2, 3)
for (x0, y0, m, c, n, t, hd, tipo) in casas:
    h_, w_ = m.shape
    py, px = np.mgrid[y0:y0 + h_, x0:x0 + w_]
    s_ = (px - c[0]) * n[0] + (py - c[1]) * n[1]                # a distância até a cumeeira (paralela à rua)
    pal = np.stack(ROOF[tipo])
    lado = np.sign(s_)                                          # -1: a água da rua; 1: a de trás
    face = np.where(np.abs(s_) < 0.75, 3, np.where((n[0] * LUZ[0] + n[1] * LUZ[1]) * -lado > 0, 2, 1))
    cor = pal[face]
    fil = (np.floor(np.abs(s_)).astype(int) % 2 == 0) & (np.abs(s_) >= 0.75)
    cor[fil] *= 0.88                                            # as fileiras de telha
    reg = cv[y0:y0 + h_, x0:x0 + w_]; reg[m > 0] = cor[m > 0]
pinta(borda(foot), 'O0')
# as chaminés (3x3, com a boca escura), numa casa ou outra
for (x0, y0, m, c, n, t, hd, tipo) in casas:
    if rng.random() > 0.18: continue
    p = (c + t * rng.uniform(-1, 1) * S * 0.5 + n * hd * 0.45).astype(int)
    px, py = p
    cv[py:py + 3, px:px + 3] = PAL['K2']; cv[py + 1, px + 1] = PAL['O0']; cv[py + 3, px:px + 3] = PAL['K0']

# ---------------- os prédios especiais ----------------
log('especiais')
def telhado_ret(x0, y0, x1, y1, tipo, horiz=None):
    OBJ.append(['b', r1(x0), r1(y0), r1(x1), r1(y1), tipo, -1 if horiz is None else (1 if horiz else 0)])
    m = rect(mask(), x0, y0, x1, y1)
    sombra(m, 3, 4)
    a, b, c, e = (int(round(v * S)) for v in (x0, y0, x1, y1))
    w, h = c - a, e - b
    hz = (w >= h) if horiz is None else horiz
    pal = ROOF[tipo]
    if hz:
        t = np.arange(h)[:, None] - (h - 1) / 2
    else:
        t = np.arange(w)[None, :] - (w - 1) / 2
    face = np.where(t < -0.5, 2, np.where(t > 0.5, 1, 3))
    fil = (np.abs(t).astype(int) % 2 == 1)
    cor = np.empty((h, w, 3), np.float32); cor[:] = np.stack(pal)[np.broadcast_to(face, (h, w))]
    cor[np.broadcast_to(fil & (t < -0.5), (h, w))] = pal[1]; cor[np.broadcast_to(fil & (t > 0.5), (h, w))] = pal[0]
    cv[b:e, a:c] = cor
    pinta(borda(m), 'O0')
    return m
# a catedral: a nave e o transepto em chumbo, a abside redonda, as três torres
for i, (a, b, c, e) in enumerate(L.CATEDRAL): telhado_ret(a, b, c, e, 'chumbo', horiz=(c - a) >= (e - b))
OBJ.append(['c', L.APSE[0], L.APSE[1], L.APSE[2], 'chumbo'])
ap = disc(mask(), *L.APSE) & ~rect(mask(), 80, 38.5, 108, 45.5)
pinta(ap, ROOF['chumbo'][2]); pinta(ap & (xx > L.APSE[0] * S) & ((yy > L.APSE[1] * S) * 255).astype(np.uint8), ROOF['chumbo'][0])
pinta(borda(ap), 'O0')
def torre_q(x0, y0, x1, y1, telhado=None):
    OBJ.append(['q', r1(x0), r1(y0), r1(x1), r1(y1), telhado or ''])
    m = rect(mask(), x0, y0, x1, y1)
    sombra(m, 4, 5, 0.55)
    if telhado:   # o telhado de pirâmide: quatro triângulos
        a, b, c, e = (int(round(v * S)) for v in (x0, y0, x1, y1)); w, h = c - a, e - b
        ty, tx = np.mgrid[0:h, 0:w]; u = tx - (w - 1) / 2; v = ty - (h - 1) / 2
        lado = np.where(np.abs(u) * h > np.abs(v) * w, np.where(u < 0, 2, 0), np.where(v < 0, 3, 1))
        cor = np.stack(ROOF[telhado])[lado]
        cv[b:e, a:c] = cor
    else:
        pinta_arr(m, TX['muro'])
        inn = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=2)
        pinta_arr(inn, TX['patio'] if (x1 - x0) > 6 else TX['muro'])
        bd = borda(m, 1)
        pinta(bd & (((xx + yy) // 2 % 2 == 0) * 255).astype(np.uint8), 'K4')
    pinta(borda(m), 'O0')
torre_q(96, 39, 102, 45, 'chumbo'); torre_q(77.4, 35.4, 82.4, 40.4, 'chumbo'); torre_q(77.4, 43.6, 82.4, 48.6, 'chumbo')
# o castelo
telhado_ret(172.5, 24, 180, 39, 'ardosia'); telhado_ret(147, 48.5, 161, 54, 'barro'); telhado_ret(147, 24.5, 153.5, 31, 'tabua')
telhado_ret(166, 47, 171, 52, 'ardosia2')
torre_q(*L.KEEP)
telhado_ret(*L.TEMPLO, 'cobre'); telhado_ret(149.5, 63, 157, 68, 'tabua'); telhado_ret(148, 96.5, 158, 100.5, 'barro')

# ---------------- as muralhas, as torres redondas e os portões ----------------
log('muralhas')
def portoes(gates, r):
    g = mask()
    for (x, y), _ in gates: disc(g, x, y, r)
    return g
def muralha(pl, w, gaps, closed=True, gl=()):
    OBJ.append(['W', w, 1 if closed else 0, [r1(v) for p_ in pl for v in p_], [[r1(x), r1(y), rr] for (x, y), rr in gl]])
    band = pline(mask(), pl, w, closed=closed) & ~gaps
    pinta_arr(band, TX['muro'])
    walk = pline(mask(), pl, max(0.3, w * 0.4), closed=closed) & ~gaps
    pinta(walk, 'K1')
    # as ameias: o pixel da borda alternando claro e escuro, de 2 em 2
    bd = borda(band)
    pinta(bd & (((xx + yy) // 2 % 2 == 0) * 255).astype(np.uint8), 'K4')
    pinta(bd & (((xx + yy) // 2 % 2 == 1) * 255).astype(np.uint8), 'K0')
    return band
def torre_r(x, y, r):
    OBJ.append(['o', r1(x), r1(y), r1(r)])
    m = disc(mask(), x, y, r)
    sombra(m, 3, 4, 0.55)
    pinta_arr(m, TX['muro'])
    pinta(disc(mask(), x, y, r * 0.62), 'K1')
    bd = borda(m)
    pinta(bd & (((xx + yy) // 2 % 2 == 0) * 255).astype(np.uint8), 'K4')
    pinta(bd & (((xx + yy) // 2 % 2 == 1) * 255).astype(np.uint8), 'O0')
    pinta(disc(mask(), x - r * .2, y - r * .2, max(0.13, r * 0.16)), 'B1')
def ao_longo(pl, cada, gates):
    pts = list(pl) + [pl[0]]; out = list(pl)
    for a, b in zip(pts, pts[1:]):
        a, b = np.array(a, float), np.array(b, float); ln = np.linalg.norm(b - a); k = int(ln // cada)
        out += [tuple(a + (b - a) * i / (k + 1)) for i in range(1, k + 1)]
    return [p for p in out if not any(math.dist(p, g) < 5 for g, _ in gates) and not abs(p[0] - L.riox(p[1])) < L.RHW + 1.5]
def guarita(x, y, pl, r):
    best = None; pts = list(pl) + [pl[0]]
    for a, b in zip(pts, pts[1:]):
        a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a)
        t = np.clip(np.dot(np.array((x, y)) - a, u), 0, np.linalg.norm(b - a)); dd = np.linalg.norm(a + u * t - (x, y))
        if best is None or dd < best[0]: best = (dd, u)
    u = best[1]
    for s in (-1, 1): torre_r(x + u[0] * s * (r + 1.5), y + u[1] * s * (r + 1.5), r)
gap_out, gap_old = portoes(L.GATES_OUT, 1.6), portoes(L.GATES_OLD, 1.4)
gap_cas = mask()
for (x, y), _ in L.GATE_CAS: disc(gap_cas, x, y, 1.3)
sombra(wall_out | wall_old | wall_cas, 3, 4, 0.6)
muralha(L.OUT, WALL_OUT, gap_out, gl=[(g, 1.6) for g, _ in L.GATES_OUT]); muralha(L.OLD, WALL_OLD, gap_old, gl=[(g, 1.4) for g, _ in L.GATES_OLD])
muralha([(cx0, cy0), (cx1, cy0), (cx1, cy1), (cx0, cy1)], WALL_CAS, gap_cas, gl=[(g, 1.3) for g, _ in L.GATE_CAS])
# as grades onde o rio passa pela muralha
for pl, w in ((L.OUT, WALL_OUT), (L.OLD, WALL_OLD)):
    bm = pline(mask(), pl, w + .2, closed=True) & river
    pinta(bm, 'K0'); pinta(bm & ((xx % 3 == 0) * 255).astype(np.uint8), 'K3')
for p in ao_longo(L.OUT, 20, L.GATES_OUT): torre_r(p[0], p[1], 1.55)
for p in ao_longo(L.OLD, 16, L.GATES_OLD): torre_r(p[0], p[1], 1.25)
for (x, y), _ in L.GATES_OUT: guarita(x, y, L.OUT, 1.45)
for (x, y), _ in L.GATES_OLD: guarita(x, y, L.OLD, 1.15)
for (x, y) in [(cx0, cy0), (cx1, cy0), (cx0, cy1), (cx1, cy1)]: torre_q(x - 2, y - 2, x + 2, y + 2)
for (x, y), lado in L.GATE_CAS:
    if lado == 'w': torre_q(x - 1.2, y - 3.6, x + 1.2, y - 1.4); torre_q(x - 1.2, y + 1.4, x + 1.2, y + 3.6)
    else: torre_q(x - 3.6, y - 1.2, x - 1.4, y + 1.2); torre_q(x + 1.4, y - 1.2, x + 3.6, y + 1.2)

# ---------------- as pontes ----------------
log('pontes')
for (y, hw, nome, mat) in L.BRIDGES:
    x = L.riox(y); x0, x1 = x - L.RHW - 1.6, x + L.RHW + 1.6
    OBJ.append(['B', r1(x0), r1(y - hw), r1(x1), r1(y + hw), mat])
    m = rect(mask(), x0, y - hw, x1, y + hw)
    sombra(m, 0, 3, 0.55)
    if mat == 'pedra':
        pinta_arr(m, TX['rua_grande'])
        par = rect(mask(), x0, y - hw, x1, y - hw + .3) | rect(mask(), x0, y + hw - .3, x1, y + hw)
        pinta_arr(par, TX['muro']); pinta(borda(par), 'O0')
    else:
        pinta_arr(m, TX['madeira_v'])
        par = rect(mask(), x0, y - hw, x1, y - hw + .2) | rect(mask(), x0, y + hw - .2, x1, y + hw)
        pinta(par, 'B0')
    pinta(borda(m), 'O0')

# ---------------- os detalhes: píeres, barcos, barracas, fontes, a estátua ----------------
log('detalhes')
def barco(bx, by, bl):
    OBJ.append(['v', r1(bx), r1(by), r1(bl)])
    m = mask(); cv2.ellipse(m, (int(bx * S), int(by * S)), (int(bl / 2 * S), int(.55 * S)), 0, 0, 360, 255, -1, cv2.LINE_8)
    sombra(m, 1, 2, 0.6)
    pinta(m, 'B1')
    inn = mask(); cv2.ellipse(inn, (int(bx * S), int(by * S)), (int((bl / 2 - .3) * S), int(.33 * S)), 0, 0, 360, 255, -1, cv2.LINE_8)
    pinta(inn, 'B3')
    for t in (-bl * .2, bl * .15): pinta(rect(mask(), bx + t, by - .3, bx + t + .15, by + .3) & inn, 'B1')
    pinta(borda(m), 'O0')
for y in np.arange(110, 160, 6.5):
    for side in (-1, 1):
        if rng.random() < 0.3: continue
        x = L.riox(y) + side * (L.RHW + 0.2); x2 = x - side * 2.2
        OBJ.append(['B', r1(min(x, x2)), r1(y), r1(max(x, x2)), r1(y + .8), 'madeira'])
        m = rect(mask(), min(x, x2), y, max(x, x2), y + .8)
        sombra(m, 1, 2, 0.6); pinta_arr(m, TX['madeira_v']); pinta(borda(m), 'O0')
        if rng.random() < 0.75: barco(x2 + side * 0.3 - side * 1.0, y + 1.7 + rng.random() * .4, 2.2 + rng.random() * 1.6)
TOLDOS = [('#a8402f', '#e8dcc0'), ('#2f5f86', '#e8dcc0'), ('#c69432', '#7a2c26'), ('#4f7a38', '#e8dcc0'), ('#7a2f45', '#e0c27a')]
def barraca(x, y, w, h):
    ci = int(rng.integers(len(TOLDOS))); c1, c2 = (hx(c) for c in TOLDOS[ci]); OBJ.append(['s', r1(x), r1(y), r1(w), r1(h), ci])
    a, b = int(round(x * S)), int(round(y * S)); ww, hh = max(4, int(round(w * S))), max(3, int(round(h * S)))
    m = mask(); m[b:b + hh, a:a + ww] = 255
    sombra(m, 1, 2, 0.6)
    lis = ((np.arange(ww) // 2) % 2 == 0)
    cv[b:b + hh, a:a + ww] = np.where(lis[None, :, None], c1, c2)
    cv[b + hh // 2:b + hh, a:a + ww] *= 0.82
    pinta(borda(m), 'O0')
for x in np.arange(138, 170, 2.2):
    for y in np.arange(94.5, 111, 2.0):
        if 146 < x < 160 and 95 < y < 102.5: continue
        if rng.random() < 0.72: barraca(x + rng.random() * .3, y + rng.random() * .3, 1.4, 1.05)
for x in np.arange(147.5, 159, 2.2):
    for y in (142, 145.5):
        if rng.random() < 0.6: barraca(x, y, 1.4, 1.0)
def fonte(x, y, r, estatua=False):
    OBJ.append(['f', r1(x), r1(y), r1(r), 1 if estatua else 0])
    m = disc(mask(), x, y, r); sombra(m, 1, 2, 0.6)
    pinta_arr(m, TX['muro']); pinta(borda(m), 'O0')
    if estatua:
        pinta(disc(mask(), x, y, r * .7), 'P2'); pinta(rect(mask(), x - r * .3, y - r * .3, x + r * .3, y + r * .3), 'K3')
        pinta(disc(mask(), x, y, r * .2), hx('#b3954f'))
    else:
        inn = disc(mask(), x, y, r * .72); pinta(inn, 'W2'); pinta(borda(inn) & ((yy < y * S) * 255).astype(np.uint8), 'W0')
        pinta(disc(mask(), x, y, max(.12, r * .18)), 'W4')
fonte(96, 62.5, 2.0, True); fonte(104, 100, 1.1); fonte(153, 146, 0.9)
for i in range(5):
    bx, by = 165 + i * 3, 55.5
    pinta(rect(mask(), bx - .5, by - .06, bx + .5, by + .08), 'B1'); pinta(disc(mask(), bx, by, .25), 'D3')

# ---------------- as árvores ----------------
log('árvores')
def arvore(x, y, r, fora=False):
    OBJ.append(['T', r1(x), r1(y), r1(r), 1 if fora else 0])
    m = disc(mask(), x, y, r)
    if not m.any(): return
    sombra(m, 2, 3, 0.55)
    cx_, cy_ = x * S, y * S
    dx, dy = xx - cx_, yy - cy_
    a, b, c, e = (int(v) for v in (cx_ - r * S - 1, cy_ - r * S - 1, cx_ + r * S + 2, cy_ + r * S + 2))
    sl = (slice(max(0, b), e), slice(max(0, a), c))
    mm = m[sl] > 0
    luz = (-(dx[sl] + dy[sl]) / (r * S * 1.4))          # -1 (sudeste) .. 1 (noroeste)
    lump = ruido(3, int(x * 100 + y))[sl] * 0.5 if False else np.sin(dx[sl] * 1.3 + y) * np.cos(dy[sl] * 1.1 + x) * 0.25
    v = np.clip(0.5 + 0.45 * luz + lump + (BY[sl] - .5) * 0.35, 0, 0.999)
    cores = ['T0', 'T1', 'T2', 'T3'] if fora else ['T1', 'T2', 'T3', 'T4']
    cor = np.stack([PAL[k] for k in cores])[(v * 4).astype(int)]
    reg = cv[sl]; reg[mm] = cor[mm]
    pinta(borda(m), 'O0' if not fora else 'T0')
free = yard & ~(embank | castle | adro | quay)
free &= ~cv2.dilate(foot, np.ones((3, 3), np.uint8), iterations=4)
free &= ~cv2.dilate(walls_all, np.ones((3, 3), np.uint8), iterations=8)
small = cv2.resize(free, (L.W * 2, L.H * 2), interpolation=cv2.INTER_AREA)
ys, xs = np.nonzero(small > 250)
taken = np.zeros_like(small)
for j in rng.permutation(len(xs)):
    x, y = xs[j] / 2 + .25, ys[j] / 2 + .25
    b = BN[bgrid[min(L.H - 1, int(y)), min(L.W - 1, int(x))]]
    pr = {'nobre': .55, 'velha': .25, 'artesaos': .2, 'comum': .2, 'escoadouro': .08, 'cais': .1, 'mercado': .1}[b]
    if rng.random() > pr or taken[ys[j], xs[j]]: continue
    r = .7 + rng.random() * .7
    cv2.circle(taken, (xs[j], ys[j]), int(r * 2 + 1), 1, -1)
    arvore(x, y, r)
for x in np.arange(156.5, 171, 2.6): arvore(x, 26.7, .9)
for y in (56.5, 69):
    for x in np.arange(83, 111, 4.5): arvore(x, y, .8)
out = ~cv2.dilate(city, np.ones((3, 3), np.uint8), iterations=12)
small = cv2.resize(out, (L.W, L.H), interpolation=cv2.INTER_AREA)
ys, xs = np.nonzero(small > 250)
for j in rng.permutation(len(xs))[:int(len(xs) * .09)]:
    arvore(xs[j] + rng.random(), ys[j] + rng.random(), .8 + rng.random() * .6, fora=True)

# ---------------- os lampiões ----------------
log('lampiões')
lamps = []
for pts, hw in L.MAIN:
    for a, b in zip(pts, pts[1:]):
        a, b = np.array(a, float), np.array(b, float); ln = np.linalg.norm(b - a)
        u = (b - a) / max(ln, 1e-6); nrm = np.array([-u[1], u[0]])
        for t in np.arange(3, ln, 9):
            p = a + u * t + nrm * (hw + .1) * (1 if int(t) % 2 else -1)
            if L.dentro(L.OUT, *p) and not abs(p[0] - L.riox(p[1])) < L.RHW + .5: lamps.append(p)
for pl in (L.PRACA_LUZ, L.MERCADO):
    for p in pl: lamps.append(np.array(p) + (np.mean(pl, 0) - p) * .06)
for p in lamps:
    OBJ.append(['y', r1(p[0]), r1(p[1])])
    px, py = int(p[0] * S), int(p[1] * S)
    # o halo em losango (pixel), dois tons quentes, e o lampião
    for rr, f in ((5, 1.10), (3, 1.18)):
        hm = (np.abs(xx[py - rr:py + rr + 1, px - rr:px + rr + 1] - px) + np.abs(yy[py - rr:py + rr + 1, px - rr:px + rr + 1] - py)) <= rr
        reg = cv[py - rr:py + rr + 1, px - rr:px + rr + 1]
        reg[hm] = np.minimum(reg[hm] * f + np.array([10, 6, 0], np.float32), 255)
    cv[py - 1:py + 2, px] = PAL['O0']; cv[py, px - 1:px + 2] = PAL['O0']; cv[py, px] = PAL['Y0']

# ---------------- fim: ampliar sem suavizar ----------------
log('salvando')
img = np.clip(cv, 0, 255).astype(np.uint8)[..., ::-1]
cv2.imwrite('arte.png', img)
big = cv2.resize(img, (WP * AMP, HP * AMP), interpolation=cv2.INTER_NEAREST)
if OUTF.endswith('.webp'): cv2.imwrite(OUTF, big, [cv2.IMWRITE_WEBP_QUALITY, 101])
else: cv2.imwrite(OUTF, big)
log('pronto', OUTF, big.shape)

# ---------------- (lote 251) o plano em pixel para as Cenas ----------------
import json
Q = 2; B_ = S // Q
lab = np.full((L.H * Q, L.W * Q), ord('.'), np.uint8)
def amostra(m): return m[B_ // 2::B_, B_ // 2::B_][:L.H * Q, :L.W * Q] > 0
cityA = amostra(city)
lab[cityA] = ord('t')
lab[amostra(yard) & amostra(((bmap == 5) * 255).astype(np.uint8))] = ord('j')
lab[amostra(rect(mask(), cx0 + 1, cy0 + 1, cx1 - 1, cy1 - 1))] = ord('P')
lab[amostra(rect(mask(), 162.5, 53, 180, 58.5))] = ord('t')
lab[amostra(rect(mask(), 155, 24.5, 171, 29))] = ord('j')
ss = amostra(streets_sec); lab[ss] = ord('r'); lab[ss & amostra(((bmap == 1) * 255).astype(np.uint8))] = ord('l')
lab[amostra(streets_main)] = ord('R'); lab[amostra(quay)] = ord('c'); lab[amostra(plazas)] = ord('p')
lab[amostra(embank)] = ord('m'); lab[amostra(river)] = ord('a')
fl = lab.ravel(); out = []; i = 0
while i < len(fl):
    j = i + 1
    while j < len(fl) and fl[j] == fl[i]: j += 1
    out.append(chr(fl[i]) + (str(j - i) if j - i > 1 else '')); i = j
px = {'v': 1, 'q': Q, 'W': L.W, 'H': L.H, 'c': ''.join(out), 'o': OBJ, 'n': 1}
json.dump(px, open('px_hemvria.json', 'w'), separators=(',', ':'), ensure_ascii=False)
log('plano:', len(px['c']), 'letras de chão,', len(OBJ), 'peças,', len(json.dumps(px, separators=(',', ':'))) // 1024, 'KB')
