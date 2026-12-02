"""
Genera las fichas (imágenes marcador) del Museo Virtual UNI a partir de static/piezas.json.

Para cada obra crea:
  static/assets/marcadores/color/pieza-NN.png   ficha a color, 1600x2000 (para imprimir)
  static/assets/marcadores/bn/pieza-NN.png      la misma ficha en blanco y negro
  static/assets/marcadores/pieza-NN.png         800x1000, la que se compila a museo.mind
y además los PDF con todas las fichas (A4, una por página).

Uso (desde la raíz del proyecto):
    pip install -r herramientas/requirements.txt
    python herramientas/generar_fichas.py
Después hay que recompilar los marcadores:  cd herramientas && npm install && npm run compilar

Diseño de la ficha: borde con figuras al azar (dan muchos puntos de anclaje al seguimiento de
MindAR, y como cada ficha usa otra semilla, todas son distintas), logos, foto de la obra, título.
La semilla es fija (100 + índice), así que el resultado es siempre idéntico.
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTES = os.path.join(RAIZ, 'herramientas', 'fuentes')
SALIDA = os.path.join(RAIZ, 'static', 'assets', 'marcadores')
GRANATE = (138, 26, 20)


def ruta(rel):
    return os.path.join(RAIZ, rel.lstrip('/').replace('/', os.sep))


LOGO_U = Image.open(ruta('static/img/logo-uni.png'))
LOGO_M = Image.open(ruta('static/img/logo-museo.png'))


def ficha(num, titulo, subtitulo, foto, semilla, K=2):
    rng = np.random.default_rng(semilla)
    W, H, B = 800 * K, 1000 * K, 70 * K
    img = Image.new('RGB', (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)
    # borde con figuras al azar (textura rica para el seguimiento)
    paleta = [(17, 17, 17), GRANATE, (90, 90, 90), (190, 150, 140), (200, 200, 200)]
    for _ in range(900):
        x = int(rng.integers(0, W)); y = int(rng.integers(0, H))
        if B < x < W - B and B < y < H - B:
            continue
        s = int(rng.integers(6, 26)) * K
        c = paleta[int(rng.integers(0, len(paleta)))]
        if rng.random() < .5:
            d.rectangle([x, y, x + s, y + int(s * rng.uniform(.4, 2))], fill=c)
        else:
            d.ellipse([x, y, x + s, y + s], fill=c)
    d.rectangle([B, B, W - B, H - B], fill=(255, 255, 255), outline=(17, 17, 17), width=3 * K)
    # logos
    for logo, izquierda in [(LOGO_U, True), (LOGO_M, False)]:
        l = logo.copy(); l.thumbnail((70 * K, 70 * K))
        x = B + 18 * K if izquierda else W - B - 18 * K - l.width
        img.paste(l, (x, B + 16 * K), l)
    # foto de la obra (fondo transparente -> blanco)
    im = Image.open(foto).convert('RGBA')
    fondo = Image.new('RGBA', im.size, (255, 255, 255, 255)); fondo.alpha_composite(im)
    im = fondo.convert('RGB')
    im.thumbnail((W - 2 * B - 60 * K, 540 * K))
    img.paste(im, ((W - im.width) // 2, B + 100 * K))
    # textos
    f1 = ImageFont.truetype(os.path.join(FUENTES, 'DejaVuSerif-Bold.ttf'), (38 if len(titulo) < 22 else 30) * K)
    f2 = ImageFont.truetype(os.path.join(FUENTES, 'DejaVuSerif.ttf'), 24 * K)
    y = B + 100 * K + 540 * K + 28 * K
    d.text((W // 2, y), titulo, font=f1, fill=(17, 17, 17), anchor='mt')
    d.text((W // 2, y + 56 * K), subtitulo, font=f2, fill=(90, 90, 90), anchor='mt')
    d.line([B + 20 * K, H - B - 58 * K, W - B - 20 * K, H - B - 58 * K], fill=GRANATE, width=2 * K)
    d.text((B + 20 * K, H - B - 42 * K), f'MUSEO UNI  ·  N.º {num:02d}', font=f2, fill=GRANATE)
    d.text((W - B - 20 * K, H - B - 42 * K), 'Realidad aumentada', font=f2, fill=(90, 90, 90), anchor='ra')
    return img


def pdf(paginas, destino):
    A4 = (2480, 3508)  # 300 ppp
    hojas = []
    for p in paginas:
        hoja = Image.new('RGB', A4, 'white')
        q = p.copy(); q.thumbnail((1900, 2400))
        hoja.paste(q, ((A4[0] - q.width) // 2, 300))
        hojas.append(hoja)
    hojas[0].save(destino, save_all=True, append_images=hojas[1:], resolution=300)


def main():
    piezas = json.load(open(ruta('static/piezas.json'), encoding='utf-8'))
    os.makedirs(os.path.join(SALIDA, 'color'), exist_ok=True)
    os.makedirs(os.path.join(SALIDA, 'bn'), exist_ok=True)
    color, bn = [], []
    for i, p in enumerate(piezas):
        f = p.get('ficha', {})
        c = ficha(i + 1, f.get('titulo', p['nombre']), f.get('subtitulo', p['autor']), ruta(p['foto']), 100 + i)
        b = ImageOps.grayscale(c).convert('RGB')
        nombre = f'pieza-{i + 1:02d}.png'
        c.save(os.path.join(SALIDA, 'color', nombre))
        b.save(os.path.join(SALIDA, 'bn', nombre))
        c.resize((800, 1000), Image.LANCZOS).save(os.path.join(SALIDA, nombre))
        color.append(c); bn.append(b)
        print(f'  [{i}] {p["nombre"]} -> {nombre}')
    pdf(color, os.path.join(SALIDA, 'fichas-museo-uni-color.pdf'))
    pdf(bn, os.path.join(SALIDA, 'fichas-museo-uni-bn.pdf'))
    print('Listo. Ahora recompila: cd herramientas && npm install && npm run compilar')


if __name__ == '__main__':
    main()
