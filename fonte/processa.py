"""Gera os mapas da peça da sessão (e as texturas) da Nanquim. Só Pillow, sem numpy: pip install Pillow

  python3 fonte/processa.py sessao   mapas da sessão a partir de fonte/sessao.jpg -> public/sessao/
  python3 fonte/processa.py tinta    sprite da máscara de tinta (6x4, 24 quadros) -> public/tex/tinta.png
  python3 fonte/processa.py carimbo  falhas da tipografia gigante                  -> public/tex/carimbo.png

Sem argumento, roda só `sessao`. Rodar da raiz do projeto (a pasta que tem public/ e fonte/).
Os mapas prontos já vêm no pacote: só rode isto para trocar a foto do antebraço. A foto nova precisa ter
1536 x 1024 px, braço na diagonal (punho embaixo à esquerda, cotovelo em cima à direita) sobre fundo preto,
luz difusa e uma tatuagem fine line pronta, de traço preto e pontilhado leve (sem preenchimento chapado).
Leva uns 10 segundos. Com a fonte/sessao.jpg do pacote, refaz os mapas de public/sessao/ idênticos aos prontos.
"""
import os, sys, random
from collections import deque
from PIL import Image, ImageChops, ImageFilter

FONTE = 'fonte'
PUB = 'public'


def sessao():
    """Da foto final do antebraço tira: pele sem tinta, máscara de tinta e a ordem de desenho.

    tinta.png (amostragem NEAREST): R,G = ordem em 16 bits (0 = primeiro pixel desenhado), B = força da tinta.
    halo.png  (NEAREST): R,G = ordem do pixel de tinta mais próximo, B = força do halo (pele irritada em volta).
    risco.png (LINEAR): R = linhas do decalque (só os traços, mais grossos e borrados).
    """
    out = f'{PUB}/sessao'
    os.makedirs(out, exist_ok=True)
    F = Image.open(f'{FONTE}/sessao.jpg').convert('RGB')
    W, H = F.size

    # cor da pele sem tinta: percentil alto numa janela (a tinta é sempre o mais escuro da janela),
    # calculado em tamanho reduzido e devolvido liso. S1 (~45 px) acha a linha fina pelo contraste local;
    # S2 (~130 px) acha a dobra densa, que escurece a janela pequena inteira.
    def skin(div, size, rank):
        small = F.resize((W // div, H // div), Image.BILINEAR)
        return small.filter(ImageFilter.RankFilter(size, int(size * size * rank))).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    S1, S2 = skin(3, 15, 0.9), skin(6, 21, 0.9)
    Lf, L1, L2 = F.convert('L'), S1.convert('L'), S2.convert('L')

    # só dentro do braço e longe da moldura (na borda com o fundo preto o percentil cria falsa tinta)
    arm = Lf.filter(ImageFilter.GaussianBlur(20)).point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MinFilter(25))
    edge = Image.new('L', (W, H), 0)
    edge.paste(255, (14, 14, W - 14, H - 14))
    arm = ImageChops.multiply(arm, edge)

    diff = Image.new('L', (W, H), 0)
    dd, fl, l1, l2, am = diff.load(), Lf.load(), L1.load(), L2.load(), arm.load()
    for y in range(H):
        for x in range(W):
            if am[x, y]:
                f = fl[x, y]
                local = l1[x, y] - f
                absk = (0.62 - f / max(1, l2[x, y])) * 300
                v = max(local, absk)
                if v > 0:
                    dd[x, y] = min(255, int(v))

    M = diff.point(lambda v: max(0, min(255, int((v - 14) * 6))))
    # pele limpa = foto original; onde há tinta, a média da pele vizinha sem tinta (convolução normalizada,
    # com raio maior onde a vizinhança próxima é toda tinta) e um grão leve, para não virar mancha lisa
    hole = diff.point(lambda v: 255 if v > 22 else 0).filter(ImageFilter.MaxFilter(7))
    keep = ImageChops.invert(hole)
    keep3 = Image.merge('RGB', (keep, keep, keep))
    num9, den9 = ImageChops.multiply(F, keep3).filter(ImageFilter.GaussianBlur(9)), keep.filter(ImageFilter.GaussianBlur(9))
    num25, den25 = ImageChops.multiply(F, keep3).filter(ImageFilter.GaussianBlur(25)), keep.filter(ImageFilter.GaussianBlur(25))
    # preenchimento: média da pele vizinha sem tinta (raio 9; raio 25 onde a vizinhança é toda tinta),
    # um pouco mais escura que a média (a média lisa parece mais clara que a pele com poros) e com grão
    fill = S2.copy()
    fp, hp0, sp = fill.load(), hole.load(), S2.load()
    n9, d9, n25, d25 = num9.load(), den9.load(), num25.load(), den25.load()
    grain = Image.effect_noise((W, H), 40).filter(ImageFilter.GaussianBlur(0.7)).load()
    for y in range(H):
        for x in range(W):
            if hp0[x, y]:
                g = (grain[x, y] - 128) * 0.09
                if d9[x, y] > 40:
                    c, w = n9[x, y], d9[x, y]
                elif d25[x, y] > 8:
                    c, w = n25[x, y], d25[x, y]
                else:
                    c, w = sp[x, y], 255
                fp[x, y] = tuple(max(0, min(255, int(v * 255 / w * 0.975 + g))) for v in c)
    C = Image.composite(fill, F, hole.filter(ImageFilter.GaussianBlur(1.5)))
    T = 32  # limiar do "é tinta" para a topologia
    d = diff.load()
    ink = bytearray(W * H)
    for y in range(H):
        for x in range(W):
            if d[x, y] > T:
                ink[y * W + x] = 1

    N8 = [(-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)]

    def bfs(starts, allowed):
        dist = {s: 0 for s in starts}
        q = deque(starts)
        while q:
            p = q.popleft()
            x, y = p % W, p // W
            dp = dist[p] + 1
            for dx, dy in N8:
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H:
                    n = ny * W + nx
                    if n in allowed and n not in dist:
                        dist[n] = dp
                        q.append(n)
        return dist

    # componentes ligados
    seen = bytearray(W * H)
    comps = []
    for i in range(W * H):
        if ink[i] and not seen[i]:
            seen[i] = 1
            q, pix = deque([i]), []
            while q:
                p = q.popleft(); pix.append(p)
                x, y = p % W, p // W
                for dx, dy in N8:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W and 0 <= ny < H:
                        n = ny * W + nx
                        if ink[n] and not seen[n]:
                            seen[n] = 1; q.append(n)
            comps.append(pix)

    proj = lambda p: (p % W) / W + 1 - (p // W) / H  # 0 no canto de baixo à esquerda, 2 no de cima à direita
    lines = [c for c in comps if len(c) >= 220]
    # ponto só conta se é escuro de verdade e fica perto do desenho (poro e pelo ficam de fora)
    CELL = 24
    near = set()
    for c in lines:
        for p in c[::7]:
            cx, cy = (p % W) // CELL, (p // W) // CELL
            for ox in range(-3, 4):
                for oy in range(-3, 4):
                    near.add((cx + ox, cy + oy))
    dots = [c for c in comps if len(c) < 220
            and max(d[p % W, p // W] for p in c) >= 48
            and ((c[0] % W) // CELL, (c[0] // W) // CELL) in near]
    kept = {id(c) for c in dots}
    for c in comps:
        if len(c) < 220 and id(c) not in kept:
            for p in c:
                M.putpixel((p % W, p // W), 0)

    # dentro de cada linha: distância pelo próprio traço, a partir da ponta mais baixa no eixo do braço
    drawn = []
    for c in lines:
        allowed = set(c)
        d0 = bfs([c[0]], allowed)
        a = max(d0, key=d0.get)
        da = bfs([a], allowed)
        b = max(da, key=da.get)
        if proj(b) < proj(a):
            da = bfs([b], allowed)
        start = min(proj(p) for p in c)
        drawn.append((start, da, max(da.values()) + 1))
    drawn.sort(key=lambda t: t[0])

    LINE_END, DOT_START = 0.66, 0.68
    order = {}
    total = sum(L + 40 for _, _, L in drawn)
    acc = 0
    for _, da, L in drawn:
        for p, v in da.items():
            order[p] = (acc + v) / total * LINE_END
        acc += L + 40
    random.seed(7)
    dots.sort(key=lambda c: proj(c[0]) + random.uniform(-0.12, 0.12))
    for i, c in enumerate(dots):
        o = DOT_START + (1 - DOT_START) * i / max(1, len(dots) - 1)
        for p in c:
            order[p] = o

    # borda macia da tinta (abaixo do limiar) herda a ordem do pixel de tinta mais próximo
    mm = M.load()
    soft = {p for p in range(W * H) if mm[p % W, p // W] > 0}
    q = deque(order.keys())
    while q:
        p = q.popleft()
        x, y = p % W, p // W
        for dx, dy in N8:
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H:
                n = ny * W + nx
                if n in soft and n not in order:
                    order[n] = order[p]; q.append(n)

    tinta = Image.new('RGB', (W, H), (255, 255, 255))
    tp = tinta.load()
    for y in range(H):
        for x in range(W):
            p = y * W + x
            if p in order:
                o = int(order[p] * 65534)
                tp[x, y] = (o >> 8, o & 255, mm[x, y])
            else:
                tp[x, y] = (255, 255, 0)
    tinta.save(f'{out}/tinta.png', optimize=True)

    # halo: pele irritada até R px em volta da tinta, com a ordem do traço mais próximo
    R = 22
    halo = Image.new('RGB', (W, H), (255, 255, 0))
    hp = halo.load()
    dist = {p: 0 for p in order}
    q = deque(order.keys())
    hord = dict(order)
    while q:
        p = q.popleft()
        if dist[p] >= R:
            continue
        x, y = p % W, p // W
        for dx, dy in N8:
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H:
                n = ny * W + nx
                if n not in dist:
                    dist[n] = dist[p] + 1; hord[n] = hord[p]; q.append(n)
    for p, dd in dist.items():
        o = int(hord[p] * 65534)
        s = int(255 * (1 - dd / R) ** 2.2)
        hp[p % W, p // W] = (o >> 8, o & 255, s)
    halo.save(f'{out}/halo.png', optimize=True)

    # decalque: só os traços, engrossados e borrados (o papel transfere uma linha mais grossa)
    risco = Image.new('L', (W, H), 0)
    rp = risco.load()
    for _, da, _ in drawn:
        for p in da:
            rp[p % W, p // W] = 255
    # só o miolo das linhas (o pontilhado e a sombra densa não vão para o papel), um pouco mais grosso e borrado
    risco = ImageChops.multiply(risco, diff.point(lambda v: 255 if v > 58 else 0))
    risco = risco.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    risco = ImageChops.offset(risco, 2, 1)  # o decalque nunca cai exatamente em cima do traço
    risco.save(f'{out}/risco.png', optimize=True)

    C.save(f'{out}/limpa.jpg', quality=90, subsampling=0, optimize=True)
    F.save(f'{out}/final.jpg', quality=90, subsampling=0, optimize=True)
    print(f'sessao: {len(lines)} linhas, {len(dots)} pontos, {len(order)} px de tinta')


def tinta():
    """Sprite 6x4 de 24 quadros: tinta preta manchando até cobrir tudo (alfa = visível)."""
    os.makedirs(f'{PUB}/tex', exist_ok=True)
    S, COLS, ROWS, N = 360, 6, 4, 24
    random.seed(3)
    base = Image.new('L', (S, S), 128)

    def octave(blur, amp):
        n = Image.effect_noise((S, S), 64).filter(ImageFilter.GaussianBlur(blur))
        # reestica o contraste depois do borrão
        lo, hi = n.getextrema()
        return n.point(lambda v: int((v - lo) / max(1, hi - lo) * 255)), amp

    layers = [octave(26, 0.5), octave(10, 0.36), octave(3, 0.14)]
    noise = Image.new('L', (S, S), 0)
    for img, amp in layers:
        noise = ImageChops.add(noise, img.point(lambda v, a=amp: int(v * a)))
    # gradiente diagonal: a tinta sobe do canto de baixo à esquerda
    grad = Image.new('L', (S, S))
    grad.putdata([int(255 * (x + (S - 1 - y)) / (2 * (S - 1))) for y in range(S) for x in range(S)])
    field = Image.blend(noise, grad, 0.34)
    lo, hi = field.getextrema()
    field = field.point(lambda v: int((v - lo) / max(1, hi - lo) * 255))

    # limiares pelo histograma: cada quadro cobre a mesma fração da área
    hist = field.histogram()
    cdf, acc = [], 0
    for h in hist:
        acc += h
        cdf.append(acc / (S * S))
    quant = lambda q: next(v for v in range(256) if cdf[v] >= q)
    sheet = Image.new('LA', (S * COLS, S * ROWS), (0, 0))
    for i in range(N):
        t = i / (N - 1)
        thr = -20 if i == 0 else quant(min(1.0, t * 1.02))  # quadro 0 vazio, último cheio
        a = field.point(lambda v, thr=thr: max(0, min(255, int((thr - v) * 9))))
        if i == N - 1:
            a = Image.new('L', (S, S), 255)
        frame = Image.merge('LA', (Image.new('L', (S, S), 0), a))
        sheet.paste(frame, ((i % COLS) * S, (i // COLS) * S))
    sheet.save(f'{PUB}/tex/tinta.png', optimize=True)
    print('tinta: ok')


def carimbo():
    """Falhas de carimbo: alfa quase cheio com furos pequenos e alguns riscos."""
    os.makedirs(f'{PUB}/tex', exist_ok=True)
    S = 900
    n = Image.effect_noise((S, S), 70).filter(ImageFilter.GaussianBlur(1.1))
    holes = n.point(lambda v: 0 if v < 70 else 255)
    big = Image.effect_noise((S, S), 60).filter(ImageFilter.GaussianBlur(7))
    lo, hi = big.getextrema()
    blot = big.point(lambda v: 0 if (v - lo) / max(1, hi - lo) < 0.16 else 255)
    a = ImageChops.multiply(holes, blot).filter(ImageFilter.GaussianBlur(0.6))
    a = a.point(lambda v: 40 + int(v * 215 / 255))  # furo nunca some de todo (tinta rala, não buraco)
    Image.merge('LA', (Image.new('L', (S, S), 0), a)).save(f'{PUB}/tex/carimbo.png', optimize=True)
    print('carimbo: ok')


if __name__ == '__main__':
    for cmd in sys.argv[1:] or ['sessao']:
        if cmd not in ('sessao', 'tinta', 'carimbo'):
            sys.exit(f'comando desconhecido: {cmd} (use sessao, tinta ou carimbo)')
        globals()[cmd]()
