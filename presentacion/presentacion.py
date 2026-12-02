"""
Presentación del proyecto Museo Virtual UNI (PC4 · Computación Gráfica).

Estilo pedido: solo blanco y negro (fondo blanco, tinta #111111, grises para notas),
toda la tipografía en LaTeX (Computer Modern) con Tex y MathTex, líneas finas y
recuadros simples, imágenes en escala de grises.

Renderizar y presentar (requiere manim y manim-slides):
    manim render -qh presentacion.py Presentacion
    manim-slides present Presentacion          # presentar (flechas para avanzar)
    manim-slides convert Presentacion presentacion.html   # versión para navegador
"""
import os

import numpy as np
from manim import (Group, DOWN, LEFT, ORIGIN, RIGHT, UP, UL, UR, DL, DR, Arrow, Circle, Create, DashedLine,
                   Dot, Ellipse, FadeIn, FadeOut, GrowArrow, ImageMobject, Line, MathTex,
                   Rectangle, RoundedRectangle, Tex, TexTemplate, VGroup, Write, Axes, config,
                   LaggedStart, Polygon, Arc, AnimationGroup)
from manim_slides import Slide

config.background_color = '#FFFFFF'
TINTA = '#111111'
GRIS = '#6B6B6B'
GRIS_CLARO = '#BDBDBD'
IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'img')

PLANTILLA = TexTemplate()


TOTAL = 17


def T(texto, tam=32, color=TINTA, **kw):
    return Tex(texto, font_size=tam, color=color, tex_template=PLANTILLA, **kw)


def M(formula, tam=36, color=TINTA, **kw):
    return MathTex(formula, font_size=tam, color=color, tex_template=PLANTILLA, **kw)


def imagen(nombre, alto):
    im = ImageMobject(os.path.join(IMG, nombre))
    im.height = alto
    return im


def marco(mob, buff=0.06, color=GRIS_CLARO):
    return Rectangle(width=mob.width + 2 * buff, height=mob.height + 2 * buff,
                     stroke_color=color, stroke_width=1).move_to(mob)


def caja(texto, ancho=2.6, alto=0.9, tam=26, nota=None):
    r = Rectangle(width=ancho, height=alto, stroke_color=TINTA, stroke_width=1.2)
    t = T(texto, tam)
    g = VGroup(r, t)
    if nota:
        n = T(nota, 18, GRIS).next_to(t, DOWN, buff=0.08)
        VGroup(t, n).move_to(r)
        g.add(n)
    return g


def flecha(a, b, **kw):
    return Arrow(a, b, buff=0.06, stroke_width=1.6, color=TINTA, max_tip_length_to_length_ratio=0.45,
                 max_stroke_width_to_length_ratio=20, tip_length=0.14, **kw)


def lista(items, tam=28, ancho=6.0, vineta=r'\textbullet', separacion=0.28):
    filas = []
    for it in items:
        v = T(vineta, tam)
        t = T(it, tam, tex_environment=None) if False else T(r'\parbox{%.1fcm}{\raggedright %s}' % (ancho, it), tam)
        filas.append(VGroup(v, t).arrange(RIGHT, buff=0.2, aligned_edge=UP))
    return VGroup(*filas).arrange(DOWN, aligned_edge=LEFT, buff=separacion)


class Presentacion(Slide):
    skip_reversing = True  # no genera videos en reversa (más rápido; retroceder salta a la diapositiva anterior)

    # ------------------------------------------------------------------ utilidades
    def encabezado(self, titulo, n, sobretitulo=None):
        t = T(titulo, 44).to_corner(UL, buff=0.55)
        grupo = [t]
        if sobretitulo:
            s = T(sobretitulo.upper(), 18, GRIS).next_to(t, UP, aligned_edge=LEFT, buff=0.12)
            grupo.append(s)
        linea = Line(LEFT * 6.6, RIGHT * 6.6, stroke_width=0.8, color=TINTA).next_to(t, DOWN, buff=0.22)
        linea.set_x(0)
        pie = VGroup(
            T(r'Museo Virtual UNI \textperiodcentered\ PC4 Computaci\'on Gr\'afica', 16, GRIS).to_corner(DL, buff=0.35),
            T(f'{n}/{TOTAL}', 16, GRIS).to_corner(DR, buff=0.35),
        )
        return VGroup(*grupo, linea), pie

    def cambiar(self, titulo, n, sobretitulo=None):
        """Limpia la diapositiva anterior y escribe el encabezado de la nueva."""
        if self.mobjects:
            self.play(*[FadeOut(m) for m in self.mobjects], run_time=0.4)
        cab, pie = self.encabezado(titulo, n, sobretitulo)
        self.play(Write(cab[0]), *[FadeIn(m) for m in cab[1:]], FadeIn(pie), run_time=0.8)
        return cab

    # ------------------------------------------------------------------ diapositivas
    def construct(self):
        self.d01_portada()
        self.d02_agenda()
        self.d03_problema()
        self.d04_coleccion()
        self.d05_arquitectura()
        self.d06_base()
        self.d07_recursos()
        self.d08_seguimiento()
        self.d09_estabilizador()
        self.d10_orientacion()
        self.d11_raycasting()
        self.d12_demo()
        self.d13_juego()
        self.d14_proyeccion()
        self.d15_shader()
        self.d16_resultados()
        self.d17_gracias()

    def d01_portada(self):
        uni = imagen('g_logo_uni.png', 1.25).to_corner(UL, buff=0.5)
        museo = imagen('g_logo_museo.png', 1.15).to_corner(UR, buff=0.55)
        sobre = T(r'UNIVERSIDAD NACIONAL DE INGENIER\'IA', 18, GRIS).move_to(UP * 2.55)
        titulo = T('Museo Virtual UNI', 76).next_to(sobre, DOWN, buff=0.3)
        sub = T(r'Realidad aumentada en la web con MindAR y Three.js', 30, GRIS).next_to(titulo, DOWN, buff=0.25)
        linea = Line(LEFT * 3.2, RIGHT * 3.2, stroke_width=0.8, color=TINTA).next_to(sub, DOWN, buff=0.35)
        curso = T(r'Pr\'actica Calificada 4 \textperiodcentered\ Computaci\'on Gr\'afica', 26).next_to(linea, DOWN, buff=0.3)
        integrantes = [('Erick Daniel Ortega Mor\\\'an', '20210209H'),
                       ('Sergio Sebasti\\\'an Ninasivincha Ore', '20232692C'),
                       ('Isaac Antonio Martel Balv\\\'in', '20231462D'),
                       ('Gabriel Arturo Rinc\\\'on Miranda', '20231285E')]
        filas = VGroup(*[VGroup(T(nom, 24), T(cod, 22, GRIS)).arrange(RIGHT, buff=0.5) for nom, cod in integrantes])
        for f in filas:
            f[1].set_x(2.6, direction=LEFT)
            f[0].set_x(2.2, direction=RIGHT)
        filas.arrange(DOWN, buff=0.14).next_to(curso, DOWN, buff=0.35)
        for f in filas:
            f[0].align_to(np.array([2.3, 0, 0]), RIGHT)
            f[1].align_to(np.array([2.7, 0, 0]), LEFT)
        filas.set_x(0)
        self.play(FadeIn(uni), FadeIn(museo), FadeIn(sobre), run_time=0.6)
        self.play(Write(titulo), run_time=1.2)
        self.play(FadeIn(sub), Create(linea), run_time=0.7)
        self.play(FadeIn(curso), LaggedStart(*[FadeIn(f, shift=UP * 0.1) for f in filas], lag_ratio=0.15), run_time=1.2)
        self.next_slide()

    def d02_agenda(self):
        self.cambiar('Agenda', 2)
        bloques = [('Introducci\\\'on y la colecci\\\'on', 'Sergio Ninasivincha', '1--4'),
                   ('Arquitectura y recursos', 'Isaac Martel', '5--7'),
                   ('C\\\'odigo: seguimiento y estabilidad', 'Gabriel Rinc\\\'on', '8--11'),
                   ('Demo en vivo y minijuego', 'Erick Ortega', '12--17')]
        filas = VGroup()
        for i, (tema, quien, d) in enumerate(bloques):
            num = T(f'{i + 1}', 54, GRIS)
            texto = VGroup(T(tema, 32), T(quien, 22, GRIS)).arrange(DOWN, aligned_edge=LEFT, buff=0.08)
            fila = VGroup(num, texto).arrange(RIGHT, buff=0.45)
            filas.add(fila)
        filas.arrange(DOWN, aligned_edge=LEFT, buff=0.42).move_to(DOWN * 0.3 + LEFT * 1.6)
        self.play(LaggedStart(*[FadeIn(f, shift=RIGHT * 0.2) for f in filas], lag_ratio=0.2), run_time=1.6)
        self.next_slide()

    def d03_problema(self):
        self.cambiar('Problema y objetivo', 3)
        p_t = T('Problema', 32).move_to(LEFT * 3.4 + UP * 1.7)
        p = lista([r'El museo de la UNI es poco visitado.',
                   r'Sus obras solo se pueden ver en persona.',
                   r'Una foto no muestra el volumen ni la historia de la pieza.'], 26, 5.2)
        p.next_to(p_t, DOWN, aligned_edge=LEFT, buff=0.35)
        o_t = T('Objetivo', 32).move_to(RIGHT * 2.6 + UP * 1.7)
        o = lista([r'Llevar las obras a cualquier mesa: una ficha impresa y un celular.',
                   r'Ver la obra en 3D, girarla y conocer su contexto.',
                   r'Sin instalar nada: funciona en el navegador.'], 26, 5.2)
        o.next_to(o_t, DOWN, aligned_edge=LEFT, buff=0.35)
        p_t.align_to(p, LEFT)
        o_t.align_to(o, LEFT)
        div = Line(UP * 2, DOWN * 2.3, stroke_width=0.6, color=GRIS_CLARO).move_to(RIGHT * 0.1 + DOWN * 0.2)
        self.play(FadeIn(p_t), FadeIn(p), run_time=0.8)
        self.play(Create(div), run_time=0.3)
        self.play(FadeIn(o_t), FadeIn(o), run_time=0.8)
        self.next_slide()

    def d04_coleccion(self):
        self.cambiar(r'La colecci\'on: 9 obras', 4, r'Museo de Artes y Ciencias Eduardo de Habich')
        nombres = ['Sin t\\\'itulo', 'Yawar fiesta', 'El guardi\\\'an del tiempo', 'C\\\'antaro', 'Cuchimilco',
                   'Cuchimilco', 'Reloj de pie', 'Tel\\\'efono', 'E. de Habich']
        autores = ['A. Guzm\\\'an', 'V. Delf\\\'in', 'J. Tola', 'Chancay', 'Chancay', 'Chancay', '1890',
                   'Ericsson', 'L. Astete']
        celdas = []
        for i in range(9):
            im = imagen(f'g_obra{i + 1}.png', 1.45)
            cap = VGroup(T(nombres[i], 18), T(autores[i], 15, GRIS)).arrange(DOWN, buff=0.04)
            celdas.append((im, cap))
        anims = []
        for i, (im, cap) in enumerate(celdas):
            fila, col = (0, i) if i < 5 else (1, i - 5)
            x = -5.0 + col * 2.5 if fila == 0 else -3.75 + col * 2.5
            y = 1.15 if fila == 0 else -1.2
            im.move_to(np.array([x, y, 0]))
            cap.next_to(im, DOWN, buff=0.08)
            anims.append(AnimationGroup(FadeIn(im), FadeIn(cap)))
        grupos = Group_(celdas)
        nota = T(r'Prehisp\'anico \textperiodcentered\ moderno \textperiodcentered\ contempor\'aneo \textperiodcentered\ ciencia \textperiodcentered\ pintura',
                 20, GRIS).move_to(DOWN * 2.85)
        cifra = T(r'8 de 9 modeladas en 3D a partir de fotograf\'ias tomadas en el museo', 20).next_to(nota, DOWN, buff=0.1)
        self.play(LaggedStart(*anims, lag_ratio=0.1), run_time=2)
        self.play(FadeIn(nota), FadeIn(cifra), run_time=0.6)
        self.next_slide()

    def d05_arquitectura(self):
        self.cambiar('Arquitectura', 5)
        cam = caja(r'C\'amara', 2.1, 0.9, 26, 'video')
        mind = caja('MindAR', 2.4, 0.9, 26, 'seguimiento de la ficha')
        three = caja('Three.js', 2.4, 0.9, 26, 'dibuja la obra')
        pant = caja('Pantalla', 2.1, 0.9, 26, 'video + 3D')
        fila = VGroup(cam, mind, three, pant).arrange(RIGHT, buff=0.75).move_to(UP * 1.0)
        nav = Rectangle(width=fila.width + 0.6, height=1.9, stroke_color=GRIS_CLARO, stroke_width=1).move_to(fila)
        nav_t = T('Navegador (celular o laptop)', 18, GRIS).next_to(nav, UP, aligned_edge=LEFT, buff=0.06)
        flask = caja('Servidor Flask', 3.0, 0.9, 26, r'p\'aginas y recursos')
        recursos = VGroup(T(r'\texttt{piezas.json}', 22), T(r'\texttt{museo.mind}', 22), T(r'modelos \texttt{.glb}', 22))
        recursos.arrange(RIGHT, buff=0.6)
        abajo = VGroup(flask, recursos).arrange(RIGHT, buff=0.8).move_to(DOWN * 1.9)
        a1, a2, a3 = flecha(cam.get_right(), mind.get_left()), flecha(mind.get_right(), three.get_left()), flecha(three.get_right(), pant.get_left())
        pose = M(r'M_{4\times4}', 22, GRIS).next_to(a2, UP, buff=0.05)
        sub = flecha(flask.get_top(), nav.get_bottom() + LEFT * 1.6)
        http = T('HTTP(S)', 18, GRIS).next_to(sub, RIGHT, buff=0.1)
        self.play(Create(nav), FadeIn(nav_t), run_time=0.5)
        self.play(FadeIn(cam), run_time=0.3)
        self.play(GrowArrow(a1), FadeIn(mind), run_time=0.5)
        self.play(GrowArrow(a2), FadeIn(pose), FadeIn(three), run_time=0.5)
        self.play(GrowArrow(a3), FadeIn(pant), run_time=0.5)
        self.next_slide()
        self.play(FadeIn(flask), FadeIn(recursos), GrowArrow(sub), FadeIn(http), run_time=0.8)
        nota = T(r'Todo el procesamiento ocurre en el navegador; el servidor solo entrega archivos.', 22, GRIS).to_edge(DOWN, buff=0.75)
        self.play(FadeIn(nota), run_time=0.4)
        self.next_slide()

    def d06_base(self):
        self.cambiar(r'Repositorio base y lo implementado', 6)
        izq_t = T('Del repositorio WebXR-demo3', 28, GRIS)
        izq = lista([r'MindAR 1.0 (seguimiento de im\'agenes)', r'Three.js r132, \texttt{GLTFLoader}, \texttt{OrbitControls}',
                     r'Cargador de modelos \texttt{loader.js}', r'Servidor Flask y \texttt{Procfile}'], 24, 4.8)
        der_t = T('Implementado por el grupo', 28)
        der = lista([r'Recorrido de 9 obras con carga en segundo plano', r'Estabilizador de pose',
                     r'Orientaci\'on autom\'atica mesa / de pie', r'C\'edula interactiva con raycasting',
                     r'Visor 3D sin c\'amara', r'Minijuego \emph{Limpia la obra} (shader propio)',
                     r'Sitio web, fichas e investigaci\'on de las obras', r'Herramientas para regenerar fichas y modelos'], 24, 5.6, separacion=0.18)
        VGroup(izq_t, izq).arrange(DOWN, aligned_edge=LEFT, buff=0.35).move_to(LEFT * 3.5 + DOWN * 0.1)
        VGroup(der_t, der).arrange(DOWN, aligned_edge=LEFT, buff=0.35).move_to(RIGHT * 3.1 + DOWN * 0.2)
        VGroup(izq_t, izq).align_to(der_t, UP)
        div = Line(UP * 2, DOWN * 2.5, stroke_width=0.6, color=GRIS_CLARO).move_to(LEFT * 0.35 + DOWN * 0.3)
        self.play(FadeIn(izq_t), FadeIn(izq), run_time=0.7)
        self.play(Create(div), run_time=0.3)
        self.play(FadeIn(der_t), LaggedStart(*[FadeIn(f) for f in der], lag_ratio=0.12), run_time=1.4)
        self.next_slide()

    def d07_recursos(self):
        self.cambiar(r'C\'omo se fabrican los recursos', 7)
        foto = imagen('g_foto_cantaro.png', 1.2)
        recorte = imagen('g_foto_cantaro.png', 1.2)
        ficha = imagen('g_ficha04.png', 1.25)
        n1 = [caja('rembg', 2.0, 0.85, 22, 'quita el fondo'), caja('Tripo', 2.0, 0.85, 22, 'genera el 3D'),
              caja(r'\texttt{preparar\_modelo}', 2.7, 0.85, 20, r'optimiza, sRGB$\to$lineal'), caja(r'modelo \texttt{.glb}', 2.0, 0.85, 22)]
        n2 = [caja(r'\texttt{generar\_fichas}', 2.7, 0.85, 20, 'logos + borde aleatorio'),
              caja(r'\texttt{compilar.mjs}', 2.5, 0.85, 20, 'compilador MindAR'), caja(r'\texttt{museo.mind}', 2.2, 0.85, 22)]
        f1 = Group(foto, *n1).arrange(RIGHT, buff=0.45).move_to(UP * 0.95)
        f2 = Group(recorte, n2[0], ficha, n2[1], n2[2]).arrange(RIGHT, buff=0.45).move_to(DOWN * 1.35)
        e1 = T('Obras', 24, GRIS).next_to(f1, UP, aligned_edge=LEFT, buff=0.15)
        e2 = T('Fichas', 24, GRIS).next_to(f2, UP, aligned_edge=LEFT, buff=0.15)
        fl1 = [flecha(f1[i].get_right(), f1[i + 1].get_left()) for i in range(len(f1) - 1)]
        fl2 = [flecha(f2[i].get_right(), f2[i + 1].get_left()) for i in range(len(f2) - 1)]
        self.play(FadeIn(e1), FadeIn(foto), run_time=0.4)
        self.play(LaggedStart(*[AnimationGroup(GrowArrow(fl1[i]), FadeIn(f1[i + 1])) for i in range(len(fl1))], lag_ratio=0.35), run_time=1.6)
        self.next_slide()
        self.play(FadeIn(e2), FadeIn(recorte), run_time=0.4)
        self.play(LaggedStart(*[AnimationGroup(GrowArrow(fl2[i]), FadeIn(f2[i + 1])) for i in range(len(fl2))], lag_ratio=0.35), run_time=1.6)
        nota = T(r'El borde aleatorio ayuda al seguimiento; cada ficha es distinta.', 20, GRIS).to_edge(DOWN, buff=0.75)
        self.play(FadeIn(nota), run_time=0.4)
        self.next_slide()

    def d08_seguimiento(self):
        self.cambiar('Seguimiento de la ficha', 8)
        # ficha en perspectiva con sus ejes
        ficha = Polygon([-2.2, -0.9, 0], [0.6, -1.3, 0], [1.4, 0.6, 0], [-1.3, 1.0, 0], stroke_color=TINTA, stroke_width=1.2)
        ficha.move_to(LEFT * 3.2 + DOWN * 0.4)
        o = ficha.get_center()
        ex = flecha(o, o + np.array([1.4, -0.2, 0]))
        ey = flecha(o, o + np.array([0.45, 1.0, 0]))
        ez = flecha(o, o + np.array([-0.35, 1.9, 0]))
        ez.set_color(TINTA)
        lx, ly, lz = M('x', 26).next_to(ex.get_end(), RIGHT, 0.08), M('y', 26).next_to(ey.get_end(), RIGHT, 0.08), M(r'z = \hat n', 26).next_to(ez.get_end(), UP, 0.08)
        texto = lista([r'MindAR entrega, en cada cuadro, la pose de la ficha respecto a la c\'amara.',
                       r'La ficha es el plano $xy$; su normal es el eje $z$.',
                       r'Todo lo que cuelga de esa matriz aparece pegado al papel.'], 26, 5.4)
        texto.move_to(RIGHT * 2.9 + UP * 0.6)
        mat = M(r'M = \begin{bmatrix} R & t \\ 0 & 1 \end{bmatrix} \in \mathbb{R}^{4\times4}, \qquad \hat n = M_{\ast,3}', 34)
        mat.next_to(texto, DOWN, buff=0.55)
        self.play(Create(ficha), run_time=0.6)
        self.play(GrowArrow(ex), GrowArrow(ey), GrowArrow(ez), FadeIn(lx), FadeIn(ly), FadeIn(lz), run_time=0.8)
        self.play(FadeIn(texto), run_time=0.6)
        self.play(Write(mat), run_time=1)
        self.next_slide()

    def d09_estabilizador(self):
        self.cambiar('Estabilizador de pose', 9)
        rng = np.random.default_rng(7)
        n = 160
        tt = np.linspace(0, 8, n)
        real = np.where(tt < 4.5, 0.0, 1.2)  # el celular quieto, luego un movimiento real
        crudo = real + rng.normal(0, 0.12, n)
        suave = np.zeros(n)
        dt = tt[1] - tt[0]
        for i in range(1, n):
            d = abs(crudo[i] - suave[i - 1])
            if d < 0.15:
                suave[i] = suave[i - 1]
                continue
            m = min(1, d / 0.6)
            k = 4 + 18 * m
            a = 1 - np.exp(-k * dt)
            suave[i] = suave[i - 1] + a * (crudo[i] - suave[i - 1])
        ejes = Axes(x_range=[0, 8, 1], y_range=[-0.5, 1.7, 0.5], x_length=6.4, y_length=3.4, tips=False,
                    axis_config={'color': GRIS, 'stroke_width': 1, 'include_ticks': False}).move_to(LEFT * 2.9 + DOWN * 0.45)
        cr = ejes.plot_line_graph(tt, crudo, add_vertex_dots=False, line_color=GRIS_CLARO, stroke_width=1.5)
        su = ejes.plot_line_graph(tt, suave, add_vertex_dots=False, line_color=TINTA, stroke_width=2.5)
        lx = T('tiempo', 18, GRIS).next_to(ejes, DOWN, buff=0.1)
        ly = T(r'posici\'on', 18, GRIS).next_to(ejes, LEFT, buff=0.1).rotate(np.pi / 2)
        ley = VGroup(VGroup(Line(ORIGIN, RIGHT * 0.4, color=GRIS_CLARO, stroke_width=2), T('pose cruda', 18, GRIS)).arrange(RIGHT, buff=0.12),
                     VGroup(Line(ORIGIN, RIGHT * 0.4, color=TINTA, stroke_width=3), T('estabilizada', 18)).arrange(RIGHT, buff=0.12)
                     ).arrange(DOWN, aligned_edge=LEFT, buff=0.08).next_to(ejes, UP, aligned_edge=LEFT, buff=0.05)
        f = VGroup(T(r'Zona muerta: si el cambio es m\'inimo, no se mueve.', 22),
                   M(r'm = \min\!\left(1,\ \max\!\left(\tfrac{d}{0.06},\ \tfrac{\theta}{0.1}\right)\right)', 30),
                   M(r'k = 4 + 18\,m, \qquad \alpha = 1 - e^{-k\,\Delta t}', 30),
                   M(r'p \leftarrow p + \alpha\,(p^{\ast} - p)', 30),
                   M(r'q \leftarrow \operatorname{slerp}(q,\ q^{\ast},\ \alpha)', 30)).arrange(DOWN, aligned_edge=LEFT, buff=0.24)
        f.move_to(RIGHT * 3.6 + UP * 0.25)
        res = T(r'Temblor por cuadro: $1.55 \to 0.10$ \ ($\approx 15\times$ menos)', 26).to_edge(DOWN, buff=0.75)
        self.play(Create(ejes), FadeIn(lx), FadeIn(ly), FadeIn(ley[0]), run_time=0.6)
        self.play(Create(cr), run_time=1.4)
        self.next_slide()
        self.play(FadeIn(ley[1]), Create(su), run_time=1.6)
        self.play(LaggedStart(*[FadeIn(x) for x in f], lag_ratio=0.2), run_time=1.4)
        self.play(Write(res), run_time=0.8)
        self.next_slide()

    def d10_orientacion(self):
        self.cambiar(r'Orientaci\'on autom\'atica', 10)

        def escena(vertical, etiqueta):
            g = VGroup()
            suelo = Line(LEFT * 1.4, RIGHT * 1.4, stroke_width=1, color=GRIS_CLARO)
            if vertical:
                papel = Line(DOWN * 0.0, UP * 1.3, stroke_width=4, color=TINTA).move_to(UP * 0.65)
                n = flecha(papel.get_center(), papel.get_center() + LEFT * 1.0)
                obra = Rectangle(width=0.35, height=0.9, stroke_color=TINTA, stroke_width=1, fill_color=GRIS_CLARO, fill_opacity=0.6).next_to(papel, LEFT, buff=0.15).align_to(suelo, DOWN)
            else:
                papel = Line(LEFT * 0.8, RIGHT * 0.8, stroke_width=4, color=TINTA).move_to(UP * 0.02)
                n = flecha(papel.get_center(), papel.get_center() + UP * 1.0)
                obra = Rectangle(width=0.35, height=0.9, stroke_color=TINTA, stroke_width=1, fill_color=GRIS_CLARO, fill_opacity=0.6).next_to(papel, UP, buff=0.02).shift(RIGHT * 0.45)
            g_ = flecha(RIGHT * 1.15 + UP * 0.2, RIGHT * 1.15 + UP * 1.2)
            ln = M(r'\hat n', 26).next_to(n.get_end(), UP if not vertical else LEFT, buff=0.06)
            lg = M(r'\hat g', 26).next_to(g_.get_end(), RIGHT, buff=0.06)
            et = T(etiqueta, 22, GRIS).next_to(suelo, DOWN, buff=0.2)
            g.add(suelo, papel, obra, n, ln, g_, lg, et)
            return g

        mesa = escena(False, r'sobre la mesa: $d \approx 1$, la obra se para encima').move_to(LEFT * 3.2 + UP * 0.3)
        pie = escena(True, r'de pie: $d \approx 0$, la obra se para delante').move_to(RIGHT * 3.2 + UP * 0.3)
        f = M(r'd = \hat n \cdot \hat g \qquad \text{mesa si } d > 0.6, \qquad \text{de pie si } d < 0.3', 32).to_edge(DOWN, buff=1.35)
        nota = T(r'$\hat g$: del aceler\'ometro en el celular; en la laptop se asume la webcam derecha. Dos umbrales (hist\'eresis) evitan saltos.', 20, GRIS).to_edge(DOWN, buff=0.75)
        self.play(FadeIn(mesa), run_time=0.8)
        self.play(FadeIn(pie), run_time=0.8)
        self.play(Write(f), FadeIn(nota), run_time=1)
        self.next_slide()

    def d11_raycasting(self):
        self.cambiar('Raycasting: tocar la obra', 11)
        camara = Dot(LEFT * 5.2 + DOWN * 0.4, color=TINTA, radius=0.07)
        lc = T(r'c\'amara $o$', 20, GRIS).next_to(camara, DOWN, buff=0.12)
        pantalla = Polygon([-3.3, -1.7, 0], [-3.3, 1.0, 0], [-2.7, 1.5, 0], [-2.7, -1.2, 0], stroke_color=TINTA, stroke_width=1)
        lp = T('pantalla', 20, GRIS).next_to(pantalla, DOWN, buff=0.12)
        toque = Dot([-3.0, 0.05, 0], color=TINTA, radius=0.06)
        obra = Circle(radius=0.75, stroke_color=TINTA, stroke_width=1.2, fill_color=GRIS_CLARO, fill_opacity=0.5).move_to(LEFT * 0.4 + UP * 0.6)
        lo = T('obra', 20, GRIS).next_to(obra, UP, buff=0.1)
        rayo = DashedLine(camara.get_center(), obra.get_center() + LEFT * 0.72 + DOWN * 0.08, stroke_width=1.4, color=TINTA)
        golpe = Dot(rayo.get_end(), color=TINTA, radius=0.06)
        f = VGroup(M(r'x_{ndc} = \frac{2x}{w} - 1, \quad y_{ndc} = 1 - \frac{2y}{h}', 30),
                   M(r'r(t) = o + t\,\hat d, \quad t \ge 0', 30),
                   T(r'Intersecci\'on m\'as cercana $\Rightarrow$ se abre la c\'edula.', 24)).arrange(DOWN, aligned_edge=LEFT, buff=0.35)
        f.move_to(RIGHT * 3.6 + UP * 0.2)
        self.play(FadeIn(camara), FadeIn(lc), Create(pantalla), FadeIn(lp), FadeIn(obra), FadeIn(lo), run_time=0.8)
        self.play(FadeIn(toque), run_time=0.3)
        self.play(Create(rayo), run_time=0.8)
        self.play(FadeIn(golpe), obra.animate.set_fill(GRIS, 0.5), run_time=0.4)
        self.play(LaggedStart(*[FadeIn(x) for x in f], lag_ratio=0.25), run_time=1.2)
        self.next_slide()

    def d12_demo(self):
        self.cambiar('Demo en vivo', 12)
        ar = imagen('g_ar.png', 4.3)
        ced = imagen('g_cedula.png', 4.3)
        vis = imagen('g_visor.png', 2.6)
        VGroup_imgs = [ar, ced]
        ar.move_to(LEFT * 4.6 + DOWN * 0.45)
        ced.next_to(ar, RIGHT, buff=0.3)
        pasos = lista([r'Portada y fichas', r'Recorrido AR: la obra sobre la ficha, estable',
                       r'Girar con el dedo y acercar', r'Ficha de pie: la obra se acomoda sola',
                       r'Tocar la obra: c\'edula y curiosidades', r'Visor 3D sin c\'amara'], 24, 4.6, vineta=r'$\circ$', separacion=0.2)
        pasos.next_to(ced, RIGHT, buff=0.55).align_to(ced, UP)
        self.play(FadeIn(ar), FadeIn(marco(ar)), run_time=0.5)
        self.play(FadeIn(ced), FadeIn(marco(ced)), run_time=0.5)
        self.play(LaggedStart(*[FadeIn(p) for p in pasos], lag_ratio=0.15), run_time=1.2)
        self.next_slide()

    def d13_juego(self):
        self.cambiar(r'Minijuego: \emph{Limpia la obra}', 13)
        sucio = imagen('g_sucio.png', 3.6).move_to(LEFT * 4.0 + UP * 0.05)
        limpio = imagen('g_limpio.png', 3.6).move_to(LEFT * 0.6 + UP * 0.05)
        fl = flecha(sucio.get_right(), limpio.get_left())
        ls = T('cubierta de polvo', 20, GRIS).next_to(sucio, DOWN, buff=0.12)
        ll = T(r'frotando con el dedo', 20, GRIS).next_to(limpio, DOWN, buff=0.12)
        pasos = VGroup()
        for i, t in enumerate([r'Frotar hasta dejarla \textbf{90\,\%} limpia', r'Responder una pregunta sobre la obra', r'Ganar su sello en el pasaporte (9 obras)']):
            pasos.add(VGroup(T(f'{i + 1}', 40, GRIS), T(r'\parbox{4.2cm}{\raggedright ' + t + '}', 24)).arrange(RIGHT, buff=0.3, aligned_edge=UP))
        pasos.arrange(DOWN, aligned_edge=LEFT, buff=0.4).move_to(RIGHT * 4.3 + UP * 0.1)
        pts = T(r'300 pts + bono por rapidez \textperiodcentered\ +300 si la respuesta es correcta', 22, GRIS).to_edge(DOWN, buff=0.75)
        self.play(FadeIn(sucio), FadeIn(marco(sucio)), FadeIn(ls), run_time=0.5)
        self.play(GrowArrow(fl), FadeIn(limpio), FadeIn(marco(limpio)), FadeIn(ll), run_time=0.7)
        self.play(LaggedStart(*[FadeIn(p) for p in pasos], lag_ratio=0.25), run_time=1)
        self.play(FadeIn(pts), run_time=0.4)
        self.next_slide()

    def d14_proyeccion(self):
        self.cambiar(r'D\'onde limpiar: proyecci\'on cil\'indrica', 14)
        # cilindro
        c = LEFT * 4.0 + DOWN * 0.3
        arriba = Ellipse(width=2.2, height=0.6, stroke_color=TINTA, stroke_width=1.2).move_to(c + UP * 1.5)
        abajo = Arc(radius=1.1, start_angle=np.pi, angle=np.pi, stroke_color=TINTA, stroke_width=1.2).stretch(0.27, 1).move_to(c + DOWN * 1.5 + DOWN * 0.15)
        abajo_oc = DashedLine(c + DOWN * 1.5 + LEFT * 1.1, c + DOWN * 1.5 + RIGHT * 1.1, stroke_width=0.6, color=GRIS_CLARO)
        lados = VGroup(Line(c + UP * 1.5 + LEFT * 1.1, c + DOWN * 1.5 + LEFT * 1.1, stroke_width=1.2, color=TINTA),
                       Line(c + UP * 1.5 + RIGHT * 1.1, c + DOWN * 1.5 + RIGHT * 1.1, stroke_width=1.2, color=TINTA))
        eje = DashedLine(c + DOWN * 1.9, c + UP * 1.9, stroke_width=0.8, color=GRIS)
        p = Dot(c + RIGHT * 0.55 + UP * 0.4, color=TINTA, radius=0.07)
        lp = M(r'p=(x,y,z)', 22).next_to(p, RIGHT, buff=0.08)
        cil = VGroup(arriba, abajo, abajo_oc, lados, eje, p, lp)
        # rectángulo (u,v) con la máscara
        masc = imagen('g_mascara.png', 2.2).move_to(RIGHT * 1.15 + DOWN * 0.3)
        borde = marco(masc, 0.0, TINTA)
        lu = M('u', 24).next_to(borde, DOWN, buff=0.1)
        lv = M('v', 24).next_to(borde, LEFT, buff=0.1)
        lm = T(r'm\'ascara: negro = sucio, blanco = limpio', 18, GRIS).next_to(borde, UP, buff=0.1)
        fl = flecha(VGroup(arriba, lados).get_right() + RIGHT * 0.15 + DOWN * 0.3, borde.get_left() + LEFT * 0.45 + DOWN * 0.3)
        f = VGroup(M(r'u = \frac{\operatorname{atan2}(x,\, z)}{2\pi} + \frac12', 32),
                   M(r'v = \frac{y}{h}', 32),
                   T(r'\parbox{3.7cm}{\raggedright Funciona con cualquier malla, tenga o no coordenadas de textura.}', 20, GRIS)
                   ).arrange(DOWN, aligned_edge=LEFT, buff=0.3).move_to(RIGHT * 5.0 + DOWN * 0.2)
        pasos = T(r'raycast $\to$ punto $p$ de la obra $\to$ $(u,v)$ $\to$ pincel en un \texttt{canvas} $\to$ \texttt{CanvasTexture}', 20, GRIS).to_edge(DOWN, buff=0.75)
        self.play(Create(VGroup(arriba, abajo, abajo_oc, lados)), FadeIn(eje), run_time=0.8)
        self.play(FadeIn(p), FadeIn(lp), run_time=0.4)
        self.play(GrowArrow(fl), FadeIn(masc), Create(borde), FadeIn(lu), FadeIn(lv), FadeIn(lm), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(x) for x in f], lag_ratio=0.25), run_time=1)
        self.play(FadeIn(pasos), run_time=0.4)
        self.next_slide()

    def d15_shader(self):
        self.cambiar('El shader del polvo', 15)
        b1 = caja(r'm\'ascara $m(u,v)$', 2.8, 0.62, 22)
        b2 = caja(r'ruido 3D $n(p)$', 2.8, 0.62, 22)
        b3 = caja('color real', 2.8, 0.62, 20, 'textura o color por v\\\'ertice')
        ent = VGroup(b1, b2, b3).arrange(DOWN, buff=0.18).move_to(LEFT * 4.3 + UP * 1.0)
        sh = caja(r'\textit{fragment shader}', 3.0, 1.1, 24, r'inyectado con \texttt{onBeforeCompile}').move_to(LEFT * 0.4 + UP * 1.0)
        sal = caja(r'color final', 2.2, 0.8, 22).move_to(RIGHT * 3.0 + UP * 1.0)
        fls = [flecha(b.get_right(), sh.get_left()) for b in ent] + [flecha(sh.get_right(), sal.get_left())]
        f1 = M(r'c = \operatorname{mix}\!\big(c_{polvo},\ c_{real},\ \operatorname{smoothstep}(0.15,\,0.85,\,m)\big)', 30)
        f2 = M(r'c_{polvo} = (0.56,\,0.52,\,0.46)\,(0.7 + 0.45\,n(p))', 28)
        f3 = M(r'P = \frac{|\{k \in C : m_k > \tau\}|}{|C|} \ \ge\ 0.9', 30)
        lf3 = T(r'$C$: p\'ixeles de la m\'ascara que son superficie real (proyectando los v\'ertices)', 18, GRIS)
        fs = VGroup(f1, f2, VGroup(f3, lf3).arrange(DOWN, buff=0.1)).arrange(DOWN, buff=0.28).move_to(DOWN * 1.75)
        self.play(LaggedStart(*[FadeIn(b) for b in ent], lag_ratio=0.2), run_time=0.8)
        self.play(*[GrowArrow(a) for a in fls[:3]], FadeIn(sh), run_time=0.7)
        self.play(GrowArrow(fls[3]), FadeIn(sal), run_time=0.5)
        self.next_slide()
        self.play(Write(f1), run_time=1)
        self.play(FadeIn(f2), run_time=0.5)
        self.play(FadeIn(fs[2]), run_time=0.6)
        self.next_slide()

    def d16_resultados(self):
        self.cambiar('Resultados', 16)
        datos = [('9', 'obras del museo'), ('8', 'modeladas en 3D'), (r'15$\times$', 'menos temblor'), ('0', 'apps que instalar')]
        cajas = VGroup()
        for num, txt in datos:
            r = Rectangle(width=2.7, height=1.9, stroke_color=TINTA, stroke_width=1)
            g = VGroup(T(num, 64), T(txt, 22, GRIS)).arrange(DOWN, buff=0.15).move_to(r)
            cajas.add(VGroup(r, g))
        cajas.arrange(RIGHT, buff=0.35).move_to(UP * 0.7)
        concl = lista([r'La realidad aumentada en el navegador es viable sin instalar nada: basta una ficha impresa y un celular.',
                       r'El estabilizador y la orientaci\'on autom\'atica hacen que la obra se sienta presente.',
                       r'El minijuego combina raycasting, proyecci\'on y shaders para ense\~nar mirando la obra.'], 24, 10.5, separacion=0.2)
        concl.next_to(cajas, DOWN, buff=0.55)
        self.play(LaggedStart(*[FadeIn(c, shift=UP * 0.15) for c in cajas], lag_ratio=0.15), run_time=1.2)
        self.play(FadeIn(concl), run_time=0.8)
        self.next_slide()

    def d17_gracias(self):
        if self.mobjects:
            self.play(*[FadeOut(m) for m in self.mobjects], run_time=0.4)
        g = T('Gracias', 90)
        p = T(r'¿Preguntas?', 40, GRIS).next_to(g, DOWN, buff=0.35)
        l = Line(LEFT * 3, RIGHT * 3, stroke_width=0.8, color=TINTA).next_to(p, DOWN, buff=0.45)
        repo = T(r'\texttt{github.com/sammyboy100/Pr-ctica-Calificada-4-Computacion-Grafica}', 22, GRIS).next_to(l, DOWN, buff=0.3)
        uni = imagen('g_logo_uni.png', 1.0).to_corner(DL, buff=0.5)
        museo = imagen('g_logo_museo.png', 0.95).to_corner(DR, buff=0.5)
        VGroup(g, p, l, repo).move_to(UP * 0.3)
        self.play(Write(g), run_time=1)
        self.play(FadeIn(p), Create(l), FadeIn(repo), FadeIn(uni), FadeIn(museo), run_time=0.8)
        self.next_slide()


def Group_(celdas):  # agrupa imágenes y textos (Group admite ImageMobject)
    from manim import Group
    return Group(*[Group(im, cap) for im, cap in celdas])
