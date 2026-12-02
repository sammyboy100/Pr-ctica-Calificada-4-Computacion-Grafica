import json
import os
from flask import Flask, render_template, abort

app = Flask(__name__)
BASE = os.path.dirname(os.path.abspath(__file__))


def cargar_piezas():
    with open(os.path.join(BASE, 'static', 'piezas.json'), encoding='utf-8') as f:
        return json.load(f)


@app.route("/")
def inicio():
    return render_template('inicio.html', piezas=cargar_piezas())


@app.route("/ar")
def ar():
    return render_template('ar.html')


@app.route("/coleccion")
def coleccion():
    return render_template('coleccion.html', piezas=cargar_piezas())


@app.route("/obra/<int:n>")
def obra(n):
    piezas = cargar_piezas()
    if not 1 <= n <= len(piezas):
        abort(404)
    return render_template('obra.html', p=piezas[n - 1], n=n, total=len(piezas))


@app.route("/marcadores")
def marcadores():
    return render_template('marcadores.html', piezas=cargar_piezas())


@app.route("/ficha/<int:n>")
def ficha(n):
    total = len(cargar_piezas())
    if not 1 <= n <= total:
        abort(404)
    return render_template('ficha.html', n=n, total=total)


# --- Demos originales de WebXR-demo3 ---
@app.route("/demo")
def demo():
    return render_template('main_html.html')

@app.route("/rostros")
def rostros():
    return render_template('main_html_face.html')

@app.route("/pg")
def pg():
    return render_template('index_pg.html')


if __name__ == "__main__":
    # debug apagado: con el túnel la página es pública y el depurador de Flask permitiría ejecutar código
    app.run(host='0.0.0.0', port=5050, debug=os.environ.get('FLASK_DEBUG') == '1')
