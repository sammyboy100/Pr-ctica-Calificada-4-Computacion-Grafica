"""
Quita el fondo de las fotos de las obras (para las fichas y para Tripo) con rembg (modelo IS-Net).

Uso:
    pip install -r herramientas/requirements.txt
    python herramientas/recortar_fotos.py FOTO_ENTRADA SALIDA.png [--cuadrado]

  --cuadrado   centra el recorte en un lienzo cuadrado con margen (formato que mejor acepta Tripo)

Acepta JPG, PNG y HEIC (fotos de iPhone). La primera vez rembg descarga su modelo (~180 MB).
Ejemplo:
    python herramientas/recortar_fotos.py fotos/IMG_1634.HEIC static/assets/fotos-piezas/guzman-sin-titulo.png
"""
import argparse

from PIL import Image

try:  # soporte para fotos .HEIC de iPhone
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass


def recortar(entrada, salida, cuadrado=False, lado_max=2048):
    from rembg import new_session, remove
    im = Image.open(entrada).convert('RGB')
    im.thumbnail((lado_max, lado_max))
    out = remove(im, session=new_session('isnet-general-use'))
    alfa = out.split()[3].point(lambda v: 255 if v > 128 else 0)
    out = out.crop(alfa.getbbox())
    if cuadrado:
        S = int(max(out.size) * 1.1)
        lienzo = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        lienzo.paste(out, ((S - out.width) // 2, (S - out.height) // 2))
        out = lienzo.resize((1536, 1536), Image.LANCZOS) if S > 1536 else lienzo
    out.save(salida)
    print(f'{entrada} -> {salida} {out.size}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('entrada')
    ap.add_argument('salida')
    ap.add_argument('--cuadrado', action='store_true')
    a = ap.parse_args()
    recortar(a.entrada, a.salida, a.cuadrado)
