# Presentación · Museo Virtual UNI

Presentación hecha con **Manim** y **manim-slides**, en el estilo pedido: solo blanco y negro,
tipografía LaTeX (Computer Modern) con `Tex` y `MathTex`, líneas finas e imágenes en escala de grises.
El guion de exposición (quién dice qué en cada diapositiva) está en el documento compartido del grupo.

## Presentar (sin instalar nada)

| Archivo | Cómo usarlo |
|---|---|
| `salida/presentacion.html` | Abrir en Chrome/Edge (doble clic). Flecha → avanza, ← retrocede, **F** pantalla completa. Funciona sin internet: los videos están dentro del archivo y reveal.js está en `salida/reveal/`. |
| `salida/presentacion.pptx` | PowerPoint con las animaciones como videos (plan B). |
| `salida/presentacion.pdf` | Una página por diapositiva, para imprimir o enviar. |

## Volver a generarla (opcional)

Requisitos: Python 3.10+, LaTeX (MiKTeX en Windows o TeX Live) y FFmpeg.

```bash
pip install "manim==0.19.0" manim-slides
manim render -qh presentacion.py Presentacion        # 1080p (con -qm, 720p, más rápido)
manim-slides present Presentacion                     # presentar con la ventana de manim-slides
manim-slides convert Presentacion salida/presentacion.html --to html --one-file -ccdn_url=reveal -cbackground_color=white
manim-slides convert Presentacion salida/presentacion.pdf --to pdf
manim-slides convert Presentacion salida/presentacion.pptx --to pptx
```

Las imágenes de `img/` son capturas de la aplicación convertidas a escala de grises.
