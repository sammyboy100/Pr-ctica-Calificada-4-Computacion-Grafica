# Museo Virtual UNI — Realidad aumentada en la web

**Práctica Calificada 4 · Computación Gráfica · Universidad Nacional de Ingeniería**

Museo virtual con obras del **Museo de Artes y Ciencias «Eduardo de Habich»** de la UNI. Al apuntar
la cámara a una **ficha** (imagen marcador), la obra aparece en 3D sobre ella, con su cédula,
información ampliada y un minijuego. Funciona en el navegador del celular o de la laptop, sin
instalar ninguna app.

### Integrantes
| Integrante | Código |
|---|---|
| Erick Daniel Ortega Morán | 20210209H |
| Sergio Sebastián Ninasivincha Ore | 20232692C |
| Isaac Antonio Martel Balvín | 20231462D |
| Gabriel Arturo Rincón Miranda | 20231285E |

Basado en [WebXR-demo3](https://github.com/PeterTXS09/WebXR-demo3) (Flask + MindAR + Three.js).

---

## 1. Ejecutar el proyecto

**Requisitos:** Python 3.9 o superior y un navegador moderno (Chrome, Edge, Safari o Firefox) con cámara.

### Opción rápida
- **Windows:** doble clic en `iniciar.bat`.
- **macOS / Linux:** `bash iniciar.sh`.

El script crea un entorno virtual, instala las dependencias, levanta el servidor y abre
http://localhost:5050.

### Opción manual
```bash
python -m venv .venv
.venv\Scripts\activate          # Windows   (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python main.py
```
Abrir **http://localhost:5050**.

### Probar la realidad aumentada
1. Abrir **Fichas para la demo** (`/marcadores`). Se pueden imprimir (PDF a color o B/N) o mostrar
   en otra pantalla con el botón **Mostrar**.
2. Abrir **Iniciar recorrido AR** (`/ar`), permitir la cámara y apuntar a una ficha.

> **La cámara solo funciona en `localhost` o con HTTPS** (es una regla de los navegadores).
> Para probar desde un celular, exponer el servidor con un túnel HTTPS, por ejemplo:
> ```bash
> npx cloudflared tunnel --url http://localhost:5050
> ```
> y abrir en el celular el enlace `https://….trycloudflare.com` que aparece.
> También se puede desplegar en Render u otro servicio: el `Procfile` ya está configurado.

---

## 2. Rutas

| Ruta | Contenido |
|---|---|
| `/` | Portada del museo |
| `/ar` | Recorrido en realidad aumentada |
| `/ar?modo=juego` | Minijuego **Limpia la obra** |
| `/ar?estable=0` | Recorrido sin el estabilizador (para comparar) |
| `/coleccion`, `/obra/<n>` | Visor 3D sin cámara (OrbitControls) con toda la información de cada obra |
| `/marcadores` | Fichas: PDF y PNG a color y B/N |
| `/ficha/<n>` | Ficha a pantalla completa, para mostrarla en otro celular |
| `/demo`, `/rostros`, `/pg` | Demos originales de WebXR-demo3 |

---

## 3. Uso

- **Recorrido AR:** cada ficha muestra su obra. Arrastrar para girar, pellizcar (o rueda del mouse)
  para acercar, doble toque para reiniciar. Botones laterales ⟲ − ◎ + ⟳ ⇅ y teclado (flechas, + / −,
  R = reiniciar, M = orientación).
- **Tocar la obra** abre su cédula ampliada: obra, contexto y curiosidades.
- **Orientación automática:** con la ficha sobre una mesa, la obra se para encima; con la ficha de pie
  (en la mano o en una pared), la obra queda parada delante. El botón ⇅ permite forzarla.
- **Minijuego Limpia la obra:** la obra aparece cubierta de polvo; se frota con el dedo hasta dejarla
  limpia (90 %), luego se responde una pregunta y se gana un sello del pasaporte (9 obras).

---

## 4. Qué viene del repositorio base y qué se implementó

**Del repositorio base:** MindAR 1.0 (seguimiento de imágenes), Three.js r132 (`GLTFLoader`,
`OrbitControls`), `static/libs/loader.js`, el servidor Flask y el `Procfile`, y el patrón
`MindARThree → addAnchor → start → setAnimationLoop`. Las demos originales se conservan.

**Implementado en este proyecto:**

| Componente | Archivo | Técnica |
|---|---|---|
| Recorrido AR de 9 obras con carga en segundo plano | `static/museo.js` | MindAR + Three.js, `GLTFLoader` |
| Estabilizador de pose | `static/museo.js` (`estabilizar`) | Filtro adaptativo con zona muerta: `lerp` de posición y `slerp` de cuaterniones con rigidez según la magnitud del movimiento, más tolerancia a pérdidas breves |
| Orientación mesa / pared | `static/museo.js` (`orientarMontaje`) | Normal de la ficha (columna Z de la matriz) comparada con la gravedad (acelerómetro) o el eje Y de la cámara, con histéresis |
| Gestos y botones | `static/museo.js` | Pointer events: arrastre, pellizco, rueda, doble toque |
| Cédula al tocar la obra | `static/museo.js` (`tocar`) | `THREE.Raycaster` contra la malla |
| Minijuego Limpia la obra | `static/museo.js` | Ver sección 5 |
| Fotos que miran a la cámara | `static/museo.js` | Billboard en un eje con inclinación según la elevación de la cámara |
| Visor 3D sin cámara | `static/visor.js` | `OrbitControls`, rotación automática |
| Sitio web | `templates/`, `static/museo.css` | Flask + Jinja, diseño adaptado al celular |
| Catálogo e investigación | `static/piezas.json` | Cédulas transcritas de las fotos del museo y fuentes públicas |
| Fichas y recursos | `herramientas/` | Ver sección 6 |

---

## 5. Minijuego «Limpia la obra»: técnica

1. **Raycasting sobre la superficie:** el dedo lanza un `THREE.Raycaster` contra la malla y obtiene el
   punto 3D tocado. Un trazo rápido se muestrea en varios puntos para limpiar una franja continua.
2. **Proyección cilíndrica:** el punto se pasa a coordenadas de la obra (`worldToLocal`) y se convierte en
   (u, v) = (ángulo alrededor del eje vertical, altura). Así funciona con cualquier malla, tenga o no UVs.
3. **Máscara pintada:** en esa (u, v) se dibuja un pincel suave sobre un canvas 2D que se usa como
   `CanvasTexture` (negro = sucio, blanco = limpio).
4. **Shader inyectado** (`material.onBeforeCompile`): el vertex shader calcula la posición de cada
   fragmento en coordenadas de la obra, con una matriz que se actualiza cada cuadro porque la obra se
   mueve con la ficha. El fragment shader mezcla un polvo hecho con **ruido 3D procedural** y el color
   real según la máscara.
5. **Progreso:** la máscara se compara con un mapa de cobertura (qué píxeles corresponden a superficie
   real, calculado proyectando los vértices) para medir el porcentaje limpio.

---

## 6. Regenerar los recursos (opcional)

Todos los recursos ya están en el repositorio; esto solo hace falta para agregar o cambiar obras.

```bash
pip install -r herramientas/requirements.txt
```

| Paso | Comando | Resultado |
|---|---|---|
| Quitar el fondo de una foto | `python herramientas/recortar_fotos.py FOTO.jpg static/assets/fotos-piezas/obra.png` | PNG sin fondo (rembg, IS-Net) |
| Preparar un modelo de Tripo | `python herramientas/preparar_modelo.py modelo.obj static/assets/models/obra/obra.glb` | `.glb` optimizado para celular |
| Generar las fichas | `python herramientas/generar_fichas.py` | PNG color/BN y PDF en `static/assets/marcadores/` |
| Compilar los marcadores | `cd herramientas && npm install && npm run compilar` | `static/assets/targets/museo.mind` (requiere Node.js) |

**Agregar una obra:** añadirla al final de `static/piezas.json`, con su foto, modelo y textos, y luego
generar las fichas y compilar. El orden en `piezas.json` es el orden de los marcadores en `museo.mind`.

El compilador (`herramientas/compilar.mjs`) usa el compilador oficial de MindAR (`mind-ar` 1.2.5)
desde Node. La carpeta `canvas-stub` reemplaza la librería nativa `canvas`, que suele fallar al
instalarse en Windows y que el compilador solo usa para leer los píxeles.

---

## 7. Estructura

```
main.py                  servidor Flask (rutas)
requirements.txt         dependencias para ejecutar
iniciar.bat / .sh        arranque rápido
templates/               páginas (Jinja)
static/
  museo.js               recorrido AR + minijuego
  visor.js               visor 3D sin cámara
  museo.css              estilos
  piezas.json            catálogo de obras (datos, textos, rutas)
  img/                   logos UNI y museo
  assets/
    models/<obra>/       modelos 3D .glb
    fotos-piezas/        fotos recortadas de las obras
    marcadores/          fichas (color, bn, pdf)
    targets/museo.mind   marcadores compilados para MindAR
  libs/                  MindAR y Three.js (del repositorio base)
herramientas/            scripts para regenerar fichas, recortes, modelos y marcadores
presentacion/            presentación en Manim (HTML, PPTX, PDF y código fuente)
```

---

## 8. Créditos

- **Obras y cédulas:** Museo de Artes y Ciencias «Eduardo de Habich», Universidad Nacional de Ingeniería.
- **Base del proyecto:** [WebXR-demo3](https://github.com/PeterTXS09/WebXR-demo3).
- **Librerías:** [MindAR](https://github.com/hiukim/mind-ar-js) (MIT), [Three.js](https://threejs.org) (MIT), Flask.
- **Modelos 3D:** generados con [Tripo](https://www.tripo3d.ai) a partir de fotografías tomadas en el museo.
- **Recorte de fotos:** [rembg](https://github.com/danielgatis/rembg).
- **Tipografía de las fichas:** DejaVu Serif (licencia libre, ver `herramientas/fuentes/`).
