# Museo Virtual UNI — Realidad aumentada en la web

Basado en [WebXR-demo3](https://github.com/PeterTXS09/WebXR-demo3) (Flask + MindAR + Three.js).
Al apuntar la cámara a una **ficha** (imagen marcador), la pieza del museo aparece en 3D sobre ella con su cédula informativa.

## Ejecutar en local
```bash
pip install -r requirements.txt
python main.py
```
| Ruta | Qué es |
|---|---|
| `/` | Portada del museo |
| `/ar` | Recorrido en realidad aumentada |
| `/ar?modo=juego` | Minijuego **Cazador de fragmentos** (raycasting) |
| `/coleccion`, `/obra/<n>` | Visor 3D sin cámara (OrbitControls) con la información de cada obra |
| `/marcadores` | Fichas: PDF, PNG a color y B/N |
| `/ficha/<n>` | Ficha a pantalla completa para mostrarla en otro celular |
| `/demo`, `/rostros`, `/pg` | Demos originales de WebXR-demo3 |

> La cámara solo funciona en `localhost` o con **HTTPS**. Para probar en el celular, despliega (Render) o usa un túnel HTTPS.

## Agregar una pieza
1. Copia el modelo (`.glb`) en `static/assets/models/<nombre>/`.
2. Copia su ficha (imagen `.png`/`.jpg`, con bastante detalle y contraste) en `static/assets/marcadores/`.
3. Agrega la pieza al final de `static/piezas.json`.
4. Recompila los marcadores:
   ```bash
   cd herramientas
   npm install      # solo la primera vez
   npm run compilar # genera static/assets/targets/museo.mind
   ```

## Interacción
- Arrastrar: girar · Pellizcar o rueda: acercar/alejar · Doble toque: reiniciar.
- Botones laterales ⟲ − ◎ + ⟳ y teclado (flechas, + / −, R) para la demo en laptop.
- **Raycasting:** tocar la obra abre su cédula ampliada (obra, contexto, curiosidades).

## Minijuego: Limpia la obra (`/ar?modo=juego`)
Cada obra aparece **cubierta de polvo**. Al frotarla con el dedo (o el mouse) se descubren sus colores
reales. Al llegar al 90 % limpio se gana su restauración (300 pts + bono por rapidez) y aparece una
pregunta sobre la obra (+300 si es correcta). Cada obra completada da un sello en el **pasaporte**
(progreso guardado en `localStorage`).

Técnica:
1. **Raycasting sobre la superficie**: el dedo lanza un `THREE.Raycaster` contra la malla de la obra y
   obtiene el punto 3D tocado. Un trazo rápido se muestrea en varios puntos para limpiar una franja continua.
2. **Proyección cilíndrica**: ese punto se pasa a coordenadas de la obra y se convierte a (u, v) =
   (ángulo alrededor del eje vertical, altura). Así funciona con cualquier malla, tenga o no UVs.
3. **Máscara pintada**: en esa (u, v) se dibuja un pincel suave sobre un canvas 2D que se usa como
   textura (`CanvasTexture`): negro = sucio, blanco = limpio.
4. **Shader inyectado** (`material.onBeforeCompile`): el vertex shader calcula la posición de cada
   fragmento en coordenadas de la obra (con una matriz que se actualiza cada cuadro, porque la obra se
   mueve con la ficha) y el fragment shader mezcla un "polvo" hecho con ruido 3D procedural y el color
   real según la máscara.
5. **Progreso**: se compara la máscara con un mapa de cobertura (qué píxeles corresponden a superficie
   real, calculado proyectando los vértices) para medir el % limpio.
