"""
Prepara un modelo 3D (de Tripo u otro) para el museo: lo convierte a .glb, reduce caras si es muy
pesado para el celular y corrige los colores por vértice.

Uso:
    pip install -r herramientas/requirements.txt
    python herramientas/preparar_modelo.py ENTRADA.(obj|glb) static/assets/models/NOMBRE/NOMBRE.glb [--caras 50000]

Luego, en static/piezas.json, en la obra correspondiente:
    "tipo": "modelo",
    "modelo": "/static/assets/models/NOMBRE/NOMBRE.glb",
    "giro": 0          (opcional: grados para girar el modelo si no mira de frente)

Notas:
  * Los modelos con textura (la mayoría de Tripo) se exportan tal cual si no superan el límite de caras.
  * Los modelos con color por vértice (OBJ de Tripo) traen el color en sRGB, pero glTF espera color
    lineal: se convierte para que no se vean "lavados".
  * El museo escala y centra cada modelo solo (altura en piezas.json), así que no importa su tamaño.
"""
import argparse

import numpy as np
import trimesh


def srgb_a_lineal(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def preparar(entrada, salida, caras_max=50000):
    escena = trimesh.load(entrada)
    if isinstance(escena, trimesh.Scene) and len(escena.geometry) == 1:
        malla = list(escena.geometry.values())[0]
    elif isinstance(escena, trimesh.Trimesh):
        malla = escena
    else:
        escena.export(salida)
        print('Escena con varias mallas: exportada sin cambios ->', salida)
        return
    tiene_color_vertice = malla.visual.kind == 'vertex'
    print(f'{entrada}: {len(malla.faces)} caras, color={malla.visual.kind}')
    if len(malla.faces) > caras_max:
        if not tiene_color_vertice:
            print('  Aviso: reducir caras en un modelo con textura puede deformar su mapeo UV; se exporta sin reducir.')
        else:
            from scipy.spatial import cKDTree
            original = malla.copy()
            original.merge_vertices()
            malla = original.simplify_quadric_decimation(face_count=caras_max)
            _, idx = cKDTree(original.vertices).query(malla.vertices)  # transferir colores
            malla.visual = trimesh.visual.ColorVisuals(malla, vertex_colors=original.visual.vertex_colors[idx])
            print(f'  reducido a {len(malla.faces)} caras')
    if tiene_color_vertice:
        c = malla.visual.vertex_colors.astype(float) / 255
        c[:, :3] = srgb_a_lineal(c[:, :3])
        malla.visual = trimesh.visual.ColorVisuals(malla, vertex_colors=(c * 255).round().astype(np.uint8))
    malla.export(salida)
    print('  ->', salida)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('entrada')
    ap.add_argument('salida')
    ap.add_argument('--caras', type=int, default=50000)
    a = ap.parse_args()
    preparar(a.entrada, a.salida, a.caras)
