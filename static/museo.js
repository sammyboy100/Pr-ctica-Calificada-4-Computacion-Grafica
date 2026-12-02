// Museo Virtual UNI · Recorrido en realidad aumentada (MindAR + Three.js)
// - Cada ficha (imagen marcador) muestra su obra sobre ella.
// - Raycasting: tocar la obra abre su cédula; en el minijuego, frotarla la limpia.
// - Gestos: arrastrar = girar, pellizcar = zoom, doble toque = reiniciar. También botones y teclado.
import {loadGLTF} from './libs/loader.js';

const THREE = window.MINDAR.IMAGE.THREE;
const params = new URLSearchParams(location.search);
const MODO_JUEGO = params.get('modo') === 'juego';

const $ = (id) => document.getElementById(id);
const ui = {
  cargando: $('cargando'), error: $('error'), toast: $('toast'), visor: $('visor'),
  hudModo: $('hud-modo'), hudPuntos: $('hud-puntos'), hudSellos: $('hud-sellos'), btnPasaporte: $('btn-pasaporte'),
  controles: $('controles'),
  ficha: $('ficha'), fichaNum: $('ficha-num'), fichaNombre: $('ficha-nombre'), fichaMeta: $('ficha-meta'),
  fichaTec: $('ficha-tec'), fichaDesc: $('ficha-desc'), fichaBio: $('ficha-bio'), fichaDatos: $('ficha-datos'),
  ficha3d: $('ficha-3d'), fichaToggle: $('ficha-toggle'), fichaTirador: $('ficha-tirador'),
  quiz: $('quiz'), quizObra: $('quiz-obra'), quizTexto: $('quiz-texto'), quizOpciones: $('quiz-opciones'),
  quizExplicacion: $('quiz-explicacion'), quizSeguir: $('quiz-seguir'),
  pasaporte: $('pasaporte'), pasPuntos: $('pas-puntos'), pasSellos: $('pas-sellos'), pasLista: $('pas-lista'),
};

// Catálogo: static/piezas.json. El orden DEBE coincidir con el orden de las
// imágenes con que se compiló static/assets/targets/museo.mind (índice 0, 1, 2...).
let PIEZAS = [];

/* ------------------------------------------------------------------ */
/* Utilidades de escena                                                */
/* ------------------------------------------------------------------ */

// Escala el modelo a `altura` (en anchos de ficha), lo centra y apoya su base en el plano.
function normalizar(objeto, altura) {
  const caja = new THREE.Box3().setFromObject(objeto);
  const tam = new THREE.Vector3();
  const centro = new THREE.Vector3();
  caja.getSize(tam);
  caja.getCenter(centro);
  const s = altura / (tam.y || 1);
  objeto.scale.setScalar(s);
  objeto.position.set(-centro.x * s, -caja.min.y * s, -centro.z * s);
}

// Materiales mate: los modelos fotogramétricos traen el color en los vértices o en la textura
function materialMate(objeto) {
  objeto.traverse((n) => {
    if (!n.isMesh) return;
    const mats = Array.isArray(n.material) ? n.material : [n.material];
    mats.forEach((m) => {
      if ('metalness' in m) m.metalness = 0;
      if ('roughness' in m) m.roughness = 0.85;
      if (n.geometry.attributes.color) m.vertexColors = true;
      m.needsUpdate = true;
    });
  });
}

function crearSombra(radio) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radio * 2, radio * 2),
    new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false})
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.002;
  return m;
}

// Obra fotográfica: plano vertical con la foto recortada (PNG con transparencia).
const cargadorTex = new THREE.TextureLoader();
function crearPlanoFoto(p) {
  return new Promise((resolve, reject) => {
    cargadorTex.load(p.foto, (tex) => {
      tex.encoding = THREE.sRGBEncoding;
      const h = p.altura;
      const w = h * (tex.image.width / tex.image.height);
      const grupo = new THREE.Group();
      const plano = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide})
      );
      plano.position.y = h / 2;
      grupo.add(plano);
      if (p.tipo === 'cuadro') {
        plano.material.side = THREE.FrontSide;
        plano.position.z = 0.011;
        const reverso = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.02),
          new THREE.MeshStandardMaterial({color: 0x2a2a2a, roughness: 0.9})
        );
        reverso.position.y = h / 2;
        reverso.userData.noLimpiar = true; // el reverso del cuadro no participa del minijuego
        grupo.add(reverso);
      }
      resolve(grupo);
    }, undefined, reject);
  });
}

/* ------------------------------------------------------------------ */
/* Cédula (panel inferior)                                             */
/* ------------------------------------------------------------------ */

function llenarFicha(i) {
  const p = PIEZAS[i];
  ui.fichaNum.textContent = `Obra N.º ${String(i + 1).padStart(2, '0')} · ${p.categoria || ''}`;
  ui.fichaNombre.textContent = p.nombre;
  ui.fichaMeta.textContent = [p.autor, p.anio].filter(Boolean).join(' · ');
  ui.fichaTec.textContent = p.tecnica || '';
  ui.fichaDesc.textContent = p.descripcion || '';
  ui.fichaBio.textContent = p.autorBio || '';
  ui.fichaDatos.innerHTML = '';
  (p.curiosidades || []).forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    ui.fichaDatos.appendChild(li);
  });
  ui.ficha3d.href = `/obra/${i + 1}`;
}
function mostrarFicha(i) {
  llenarFicha(i);
  ui.ficha.classList.add('visible');
  ui.visor.classList.add('oculto');
}
function ocultarFicha() {
  ui.ficha.classList.remove('visible', 'abierta');
  ui.fichaToggle.textContent = 'Saber más ▴';
  ui.visor.classList.remove('oculto');
}
function alternarFicha(forzar) {
  const abierta = forzar ?? !ui.ficha.classList.contains('abierta');
  ui.ficha.classList.toggle('abierta', abierta);
  ui.fichaToggle.textContent = abierta ? 'Cerrar ▾' : 'Saber más ▴';
}
ui.fichaToggle.addEventListener('click', () => alternarFicha());
ui.fichaTirador.addEventListener('click', () => alternarFicha());
document.querySelectorAll('.pestanas button').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.pestanas button, .ficha-mas .tab').forEach((e) => e.classList.remove('activa'));
    b.classList.add('activa');
    document.querySelector(`.ficha-mas .tab[data-tab="${b.dataset.tab}"]`).classList.add('activa');
  });
});

let toastTimer;
function toast(texto, tipo = '') {
  ui.toast.textContent = texto;
  ui.toast.className = `toast visible ${tipo}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('visible'), 1400);
}
const vibrar = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* sin soporte */ } };

/* ------------------------------------------------------------------ */
/* Minijuego: estado y puntaje                                         */
/* ------------------------------------------------------------------ */

const CLAVE = 'museo-uni-juego-v1';
const juego = (() => {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || null; } catch (e) { return null; }
})() || {puntos: 0, sellos: {}};
juego.limpias = juego.limpias || {};
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(juego)); } catch (e) { /* modo privado */ } };

function actualizarHud() {
  ui.hudPuntos.textContent = juego.puntos;
  ui.hudSellos.textContent = Object.keys(juego.sellos).length;
}

function sumar(puntos, texto) {
  juego.puntos += puntos;
  guardar();
  actualizarHud();
  toast(`+${puntos} ${texto || ''}`.trim(), 'puntos');
}

/* ------------------------------------------------------------------ */
/* Minijuego: Limpia la obra                                           */
/* ------------------------------------------------------------------ */
// La obra aparece cubierta de polvo. Al frotarla con el dedo se descubren sus colores.
//  · Raycasting: el dedo da un punto 3D sobre la superficie de la obra.
//  · Ese punto se pasa a coordenadas de la obra y se proyecta en un cilindro (u = ángulo, v = altura):
//    así funciona con cualquier malla, tenga o no coordenadas de textura.
//  · En esa (u,v) se pinta una MÁSCARA (canvas 2D → textura).
//  · Un shader inyectado en el material (onBeforeCompile) mezcla "polvo" y color real según la máscara.
const ctx = {particulas: [], trazo: []}; // camera, renderer, raycaster: se llenan en iniciar()
const MASCARA_W = 256, MASCARA_H = 128;   // u da la vuelta completa (más ancho) y v es la altura
const META = 0.9;                          // 90 % limpio para ganar
const _invPivote = new THREE.Matrix4();
const _local = new THREE.Vector3();

function banner(texto) {
  const b = document.getElementById('banner');
  b.textContent = texto;
  b.classList.remove('visible');
  void b.offsetWidth; // reinicia la animación
  b.classList.add('visible');
}

// partículas de polvo: pequeños tetraedros que caen y se desvanecen
const geoChispa = new THREE.TetrahedronGeometry(0.012);
function explotar(padre, pos, n, color) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geoChispa, new THREE.MeshBasicMaterial({color, transparent: true}));
    m.position.copy(pos);
    padre.add(m);
    ctx.particulas.push({m, padre, vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.4, (Math.random() - 0.5) * 0.6), t: 0});
  }
}
function animarParticulas(dt) {
  ctx.particulas = ctx.particulas.filter((q) => {
    q.t += dt;
    q.vel.y -= 1.5 * dt;
    q.m.position.addScaledVector(q.vel, dt);
    q.m.rotation.x += dt * 8;
    q.m.material.opacity = Math.max(0, 1 - q.t / 0.7);
    if (q.t > 0.7) { q.padre.remove(q.m); q.m.material.dispose(); return false; }
    return true;
  });
}

// (u,v) cilíndricas de un punto en coordenadas de la obra (pivote)
function uvCilindro(p, altura) {
  return [Math.atan2(p.x, p.z) / (Math.PI * 2) + 0.5, THREE.MathUtils.clamp(p.y / altura, 0, 1)];
}

// Inyecta la suciedad en un material (MeshStandard o MeshBasic)
function ensuciarMaterial(m, L) {
  const c = m.clone();
  c.onBeforeCompile = (sh) => {
    sh.uniforms.uMascara = {value: L.textura};
    sh.uniforms.uInvObra = L.uInvObra;
    sh.uniforms.uAltura = {value: L.altura};
    sh.vertexShader = 'uniform mat4 uInvObra;\nvarying vec3 vObra;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n  vObra = (uInvObra * modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `uniform sampler2D uMascara;
uniform float uAltura;
varying vec3 vObra;
float hash3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float ruido(vec3 p) { // ruido de valor 3D: manchas de polvo
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
` + sh.fragmentShader.replace('#include <dithering_fragment>', `
  {
    vec2 uvM = vec2(atan(vObra.x, vObra.z) / 6.2831853 + 0.5, clamp(vObra.y / uAltura, 0.0, 1.0));
    float limpio = texture2D(uMascara, uvM).r;
    float n = ruido(vObra * 14.0) * 0.6 + ruido(vObra * 45.0) * 0.4;
    vec3 polvo = vec3(0.56, 0.52, 0.46) * (0.7 + 0.45 * n);
    float lum = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11));
    vec3 sucio = mix(polvo, vec3(lum) * 0.8 + polvo * 0.2, 0.25);
    gl_FragColor.rgb = mix(sucio, gl_FragColor.rgb, smoothstep(0.15, 0.85, limpio));
  }
  #include <dithering_fragment>`);
  };
  c.customProgramCacheKey = () => 'limpia-la-obra';
  return c;
}

function iniciarLimpieza(v) {
  const p = PIEZAS[v.indice];
  if (juego.sellos[p.id]) return;
  if (juego.limpias[p.id]) { abrirQuiz(v.indice); return; }
  if (!v.listo) { v.limpiarAlCargar = true; return; }
  if (v.limpieza) { hudLimpieza(v); return; }

  // máscara (negro = sucio, blanco = limpio)
  const lienzo = document.createElement('canvas');
  lienzo.width = MASCARA_W; lienzo.height = MASCARA_H;
  const g = lienzo.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, MASCARA_W, MASCARA_H);
  const textura = new THREE.CanvasTexture(lienzo);
  const L = {lienzo, g, textura, uInvObra: {value: new THREE.Matrix4()}, altura: p.altura,
    progreso: 0, inicio: performance.now(), ultimoCalculo: 0, originales: []};

  // cobertura: qué píxeles de la máscara corresponden a superficie real de la obra
  v.seguidor.updateMatrixWorld(true);
  _invPivote.copy(v.pivote.matrixWorld).invert();
  const cob = document.createElement('canvas');
  cob.width = 64; cob.height = 32;
  const gc = cob.getContext('2d');
  gc.fillStyle = '#fff';
  const rel = new THREE.Matrix4();
  v.obra.traverse((n) => {
    if (!n.isMesh || n.userData.noLimpiar) return;
    rel.multiplyMatrices(_invPivote, n.matrixWorld);
    const pos = n.geometry.attributes.position;
    const paso = Math.max(1, Math.floor(pos.count / 6000));
    for (let k = 0; k < pos.count; k += paso) {
      _local.fromBufferAttribute(pos, k).applyMatrix4(rel);
      const [u, vv] = uvCilindro(_local, p.altura);
      gc.fillRect(Math.floor(u * 64) - 1, Math.floor((1 - vv) * 32) - 1, 3, 3);
    }
  });
  const datosCob = gc.getImageData(0, 0, 64, 32).data;
  L.cobertura = [];
  for (let k = 0; k < 64 * 32; k++) if (datosCob[k * 4 + 3] > 0) L.cobertura.push(k);

  // materiales sucios (copias; los originales se restauran al terminar)
  v.obra.traverse((n) => {
    if (!n.isMesh || n.userData.noLimpiar) return;
    L.originales.push([n, n.material]);
    n.material = Array.isArray(n.material) ? n.material.map((m) => ensuciarMaterial(m, L)) : ensuciarMaterial(n.material, L);
  });
  v.limpieza = L;
  v.autoGiro = v.esModelo; // la obra gira despacio para poder limpiar todos sus lados
  hudLimpieza(v);
  banner('¡Frota para limpiarla!');
}

function hudLimpieza(v) {
  const L = v.limpieza;
  const pct = Math.round(Math.min(1, L.progreso / META) * 100);
  const seg = Math.floor((performance.now() - L.inicio) / 1000);
  mostrarReto(`<span class="reto-linea"><b>Limpia la obra</b> · frota con el dedo · ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}</span>
    <span class="vida limpieza"><i style="width:${pct}%"></i></span>
    <span class="reto-linea sutil-r">${pct}% limpio</span>`);
}

// pinta en la máscara alrededor de un punto (u,v); repite a ±1 en u porque el cilindro da la vuelta
function pintarMascara(L, u, vv) {
  const x = u * MASCARA_W, y = (1 - vv) * MASCARA_H, r = 13;
  [x - MASCARA_W, x, x + MASCARA_W].forEach((cx) => {
    if (cx < -r || cx > MASCARA_W + r) return;
    const grad = L.g.createRadialGradient(cx, y, 0, cx, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    L.g.fillStyle = grad;
    L.g.fillRect(cx - r, y - r, r * 2, r * 2);
  });
  L.textura.needsUpdate = true;
}

const lienzoMedida = document.createElement('canvas');
lienzoMedida.width = 64; lienzoMedida.height = 32;
function medirProgreso(L) {
  const g = lienzoMedida.getContext('2d');
  g.drawImage(L.lienzo, 0, 0, 64, 32);
  const d = g.getImageData(0, 0, 64, 32).data;
  let limpios = 0;
  L.cobertura.forEach((k) => { if (d[k * 4] > 140) limpios++; });
  L.progreso = L.cobertura.length ? limpios / L.cobertura.length : 1;
}

// el dedo pasó por (clientX, clientY): raycast contra la obra y limpiar ahí
function frotar(v, hit) {
  const L = v.limpieza;
  _local.copy(hit.point);
  v.pivote.worldToLocal(_local);
  const [u, vv] = uvCilindro(_local, L.altura);
  pintarMascara(L, u, vv);
  if (Math.random() < 0.35) explotar(v.pivote, _local, 2, 0x9a9184); // polvo que cae
  const ahora = performance.now();
  if (ahora - L.ultimoCalculo > 250) {
    L.ultimoCalculo = ahora;
    medirProgreso(L);
    hudLimpieza(v);
    if (L.progreso >= META) terminarLimpieza(v);
  }
}

function terminarLimpieza(v) {
  const L = v.limpieza;
  const p = PIEZAS[v.indice];
  L.originales.forEach(([n, m]) => { n.material = m; });
  L.textura.dispose();
  v.limpieza = null;
  juego.limpias[p.id] = true;
  const seg = (performance.now() - L.inicio) / 1000;
  const pts = 300 + Math.max(0, Math.round(600 - seg * 15)); // base + bono por rapidez
  sumar(pts, `obra restaurada en ${Math.round(seg)} s`);
  vibrar([30, 40, 30]);
  v.pulso = 1;
  v.destello = 1;
  ocultarReto();
  banner('¡Obra restaurada!');
  setTimeout(() => abrirQuiz(v.indice), 1500);
}

// cada cuadro: la matriz que lleva del mundo a coordenadas de la obra (la obra se mueve con la ficha)
function actualizarLimpieza(v) {
  if (!v.limpieza) return;
  v.limpieza.uInvObra.value.copy(v.pivote.matrixWorld).invert();
}

// Indicador del reto en curso; durante un reto la cédula se esconde para dejar libre la pantalla
const uiReto = () => document.getElementById('reto');
function mostrarReto(html, ocultaCedula = true) {
  const e = uiReto(); e.innerHTML = html; e.classList.remove('oculto');
  document.body.classList.toggle('en-reto', ocultaCedula);
}
function ocultarReto() { uiReto().classList.add('oculto'); document.body.classList.remove('en-reto'); }

function abrirQuiz(i) {
  const p = PIEZAS[i];
  const q = p.pregunta;
  if (!q) return;
  ui.quizObra.textContent = p.nombre;
  ui.quizTexto.textContent = q.texto;
  ui.quizExplicacion.textContent = '';
  ui.quizSeguir.classList.add('oculto');
  ui.quizOpciones.innerHTML = '';
  q.opciones.forEach((op, k) => {
    const b = document.createElement('button');
    b.className = 'opcion';
    b.textContent = op;
    b.addEventListener('click', () => {
      ui.quizOpciones.querySelectorAll('button').forEach((x) => (x.disabled = true));
      const ok = k === q.correcta;
      b.classList.add(ok ? 'correcta' : 'incorrecta');
      ui.quizOpciones.children[q.correcta].classList.add('correcta');
      ui.quizExplicacion.textContent = (ok ? '¡Correcto! ' : 'No exactamente. ') + q.explicacion;
      juego.sellos[p.id] = ok ? 'oro' : 'plata';
      sumar(ok ? 300 : 50, ok ? 'respuesta' : '');
      vibrar(ok ? [30, 40, 30] : 80);
      ui.quizSeguir.classList.remove('oculto');
    });
    ui.quizOpciones.appendChild(b);
  });
  ui.quiz.classList.remove('oculto');
}
ui.quizSeguir.addEventListener('click', () => {
  ui.quiz.classList.add('oculto');
  if (Object.keys(juego.sellos).length === PIEZAS.length) abrirPasaporte(true);
  else toast('¡Sello conseguido! Busca otra ficha', 'puntos');
});

function abrirPasaporte(completo = false) {
  ui.pasPuntos.textContent = juego.puntos;
  ui.pasSellos.textContent = Object.keys(juego.sellos).length;
  ui.pasLista.innerHTML = '';
  PIEZAS.forEach((p, i) => {
    const li = document.createElement('li');
    const s = juego.sellos[p.id];
    li.className = s ? `sello ${s}` : '';
    li.innerHTML = `<img src="${p.foto}" alt=""><span>${String(i + 1).padStart(2, '0')} · ${p.nombre}</span><b>${s === 'oro' ? '★' : s === 'plata' ? '☆' : juego.limpias[p.id] ? '?' : '—'}</b>`;
    ui.pasLista.appendChild(li);
  });
  ui.pasaporte.querySelector('h3').textContent = completo ? '¡Recorriste todo el museo!' : 'Pasaporte del museo';
  ui.pasaporte.classList.remove('oculto');
}
ui.btnPasaporte.addEventListener('click', () => abrirPasaporte());
$('pas-cerrar').addEventListener('click', () => ui.pasaporte.classList.add('oculto'));
$('pas-reiniciar').addEventListener('click', () => {
  if (!confirmarReinicio()) return;
  juego.puntos = 0; juego.sellos = {}; juego.limpias = {};
  guardar();
  location.reload();
});
function confirmarReinicio() {
  const b = $('pas-reiniciar');
  if (b.dataset.confirmar) return true;
  b.dataset.confirmar = '1';
  b.textContent = 'Toca otra vez para borrar';
  return false;
}

/* ------------------------------------------------------------------ */
/* Arranque                                                            */
/* ------------------------------------------------------------------ */

async function iniciar() {
  PIEZAS = await (await fetch('/static/piezas.json')).json();
  if (MODO_JUEGO) {
    document.body.classList.add('juego');
    ui.hudModo.textContent = 'Limpia la obra';
    ui.btnPasaporte.classList.remove('oculto');
    actualizarHud();
  }

  const mindarThree = new window.MINDAR.IMAGE.MindARThree({
    container: $('ar'),
    imageTargetSrc: '/static/assets/targets/museo.mind',
    maxTrack: 1,
    uiScanning: 'no',
    uiLoading: 'no',
  });
  const {renderer, scene, camera} = mindarThree;
  renderer.outputEncoding = THREE.sRGBEncoding; // texturas de los modelos y fotos están en sRGB

  scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 0.8));
  const sol = new THREE.DirectionalLight(0xffffff, 0.5);
  sol.position.set(0.5, 1, 1);
  scene.add(sol);

  // anchor -> seguidor (pose estabilizada) -> base (orienta según montaje)
  //   -> pivote (giro/escala del usuario) -> obra
  // Las obras se cargan en segundo plano: la cámara arranca sin esperar a los modelos.
  async function cargarObra(p) {
    let obra;
    if (p.tipo === 'modelo' && p.modelo) {
      const gltf = await loadGLTF(p.modelo);
      obra = gltf.scene;
      materialMate(obra);
      normalizar(obra, p.altura);
    } else {
      obra = await crearPlanoFoto(p);
    }
    if (p.giro) { // corrige hacia dónde mira el modelo
      const g = new THREE.Group();
      g.rotation.y = THREE.MathUtils.degToRad(p.giro);
      g.add(obra);
      return g;
    }
    return obra;
  }

  const vitrinas = [];
  let activa = null;
  let fichaMostrada = -1;

  PIEZAS.forEach((p, i) => {
    const anchor = mindarThree.addAnchor(i);
    const base = new THREE.Group();
    // En MindAR la imagen es el plano XY y Z sale de ella. Ficha sobre mesa: el "arriba" del modelo (Y) pasa a ser Z.
    // El montaje (mesa o pared) se decide en cada cuadro según la orientación de la ficha: ver orientarMontaje().

    const pivote = new THREE.Group();
    pivote.rotation.order = 'YXZ';
    base.add(crearSombra(0.35), pivote);
    base.visible = false;
    // La obra no cuelga directamente del ancla de MindAR (que tiembla): cuelga de un
    // "seguidor" que persigue la pose del ancla con suavizado (ver estabilizar()).
    const seguidor = new THREE.Group();
    seguidor.add(base);
    scene.add(seguidor);

    const esModelo = p.tipo === 'modelo';
    const v = {
      indice: i, base, pivote, esModelo, anchor, seguidor, saltar: true, perdidaDesde: 0,
      billboard: !esModelo,
      escala: 1, aparicion: 1, autoGiro: esModelo, giroExtra: 0, pulso: 0,
    };
    vitrinas.push(v);
    v.listo = false;
    cargarObra(p).then((obra) => {
      pivote.add(obra);
      v.obra = obra;
      v.listo = true;
      v.aparicion = 0;
      if (v.limpiarAlCargar) { v.limpiarAlCargar = false; iniciarLimpieza(v); }
    }).catch((e) => console.error('No se pudo cargar', p.nombre, e));

    anchor.onTargetFound = () => {
      vitrinas.forEach((o) => { if (o !== v && o.base.visible) o.ocultar(); }); // una obra a la vez
      if (!base.visible) { v.saltar = true; v.mesa = undefined; } // primera pose: sin suavizado
      v.perdidaDesde = 0;
      base.visible = true;
      activa = v;
      fichaMostrada = i;
      v.aparicion = 0;
      mostrarFicha(i);
      if (!v.listo) toast('Cargando obra…');
      ui.controles.classList.remove('oculto');
      ui.controles.classList.toggle('sin-giro', v.billboard);
      if (MODO_JUEGO && !juego.sellos[p.id]) {
        if (!juego.limpias[p.id]) {
          iniciarLimpieza(v);
        } else {
          abrirQuiz(i); // ya limpia: falta la pregunta
        }
      } else if (MODO_JUEGO) {
        const n = Object.keys(juego.sellos).length;
        mostrarReto(`<span class="reto-linea">✓ <b>${p.nombre}</b> ya tiene su sello · busca otra ficha (${n}/${PIEZAS.length})</span>`, false);
      } else {
        ocultarReto();
      }
    };
    anchor.onTargetLost = () => {
      // Pérdidas breves (mano que tapa, desenfoque) no deben hacer parpadear la obra:
      // se mantiene quieta en su última pose durante GRACIA_MS antes de ocultarla.
      v.perdidaDesde = performance.now();
    };
    v.ocultar = () => {
      base.visible = false;
      ocultarReto();
      v.perdidaDesde = 0;
      if (activa === v) {
        activa = null;
        ui.controles.classList.add('oculto');
      }
      // solo ocultamos la cédula si es la de esta obra (los eventos pueden llegar desordenados)
      if (fichaMostrada === i) {
        fichaMostrada = -1;
        ocultarFicha();
      }
    };
  });

  /* ---------- Raycasting: tocar la obra ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function tocar(clientX, clientY) {
    if (!activa) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (activa.limpieza) return; // limpiando: los toques se procesan en frotarEn()
    if (raycaster.intersectObject(activa.pivote, true).length) {
      activa.pulso = 1;
      vibrar(15);
      alternarFicha(true);
    }
  }
  // Limpieza: raycast desde el dedo contra la superficie de la obra
  Object.assign(ctx, {camera, renderer, raycaster});
  ctx.enJuego = () => !!(activa && activa.limpieza);
  ctx.frotarEn = (clientX, clientY) => {
    if (!activa || !activa.limpieza) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(activa.obra, true).find((h) => !h.object.userData.noLimpiar);
    if (hit) frotar(activa, hit);
  };
  // Exponer para pruebas automáticas
  window.__museo = {
    obraEnPantalla() { // rectángulo de la obra en pantalla (para pruebas)
      if (!activa || !activa.obra) return null;
      const r = renderer.domElement.getBoundingClientRect();
      const caja = new THREE.Box3().setFromObject(activa.obra);
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const q = new THREE.Vector3(k & 1 ? caja.max.x : caja.min.x, k & 2 ? caja.max.y : caja.min.y, k & 4 ? caja.max.z : caja.min.z).project(camera);
        pts.push([r.left + (q.x + 1) / 2 * r.width, r.top + (1 - q.y) / 2 * r.height]);
      }
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
    },
    limpieza() { const L = activa && activa.limpieza; return L ? {progreso: L.progreso} : null; },
    montaje() { return activa ? {mesa: activa.mesa, arriba: arribaCam.toArray(), gravedad: hayGravedad} : null; },
    pose() { // para medir el temblor: posición cruda del ancla vs. posición estabilizada
      if (!activa) return null;
      const a = new THREE.Vector3().setFromMatrixPosition(activa.anchor.group.matrixWorld);
      return {crudo: a.toArray(), estable: activa.seguidor.position.toArray()};
    },
  };

  configurarGestos(() => activa, tocar);
  configurarBotones(() => activa);

  await mindarThree.start();
  ui.cargando.classList.add('oculto');
  ui.visor.classList.remove('oculto');

  const reloj = new THREE.Clock();
  const tmp = new THREE.Vector3();

  /* ---------- Estabilizador de pose ----------
     MindAR entrega una pose nueva en cada cuadro y con ruido (la obra "tiembla").
     El seguidor persigue esa pose con un filtro adaptativo:
       · zona muerta: cambios diminutos (temblor) se ignoran por completo;
       · movimiento pequeño -> suavizado fuerte; movimiento grande -> respuesta rápida,
         para que la obra no se quede atrás cuando el usuario mueve el celular de verdad.
     Desactivable con ?estable=0 para comparar. */
  const ESTABLE = params.get('estable') !== '0';

  /* ---------- Montaje automático: ficha sobre la mesa o de pie ----------
     Si la ficha está horizontal (sobre una mesa) la obra se para sobre ella; si está vertical
     (en la mano frente a la webcam, o pegada en una pared) la obra se para delante, con los pies
     en el borde inferior. Se compara la normal de la ficha con la dirección "arriba":
       · en el celular, "arriba" sale del acelerómetro (gravedad);
       · en la laptop se asume la webcam derecha: arriba = +Y de la cámara.
     Con histéresis para que no salte entre modos, y transición animada. */
  const arribaCam = new THREE.Vector3(0, 1, 0);
  let hayGravedad = false;
  const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function leerGravedad(e) {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    let x = a.x, y = a.y, z = a.z;
    if (esIOS) { x = -x; y = -y; z = -z; } // iOS reporta el signo invertido
    // pasar de coordenadas del dispositivo a las de la pantalla (portrait / landscape)
    const ang = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;
    const xs = x * Math.cos(ang) + y * Math.sin(ang);
    const ys = -x * Math.sin(ang) + y * Math.cos(ang);
    const v = new THREE.Vector3(xs, ys, z);
    if (v.lengthSq() < 1) return;
    arribaCam.lerp(v.normalize(), 0.2).normalize(); // suavizado
    hayGravedad = true;
  }
  window.addEventListener('devicemotion', leerGravedad);
  // iOS pide permiso para el acelerómetro: se solicita con el primer toque
  if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') {
    window.addEventListener('pointerdown', () => DeviceMotionEvent.requestPermission().catch(() => {}), {once: true});
  }
  let montajeForzado = null; // null = automático; 'mesa' | 'pared'
  window.__alternarMontaje = () => {
    montajeForzado = montajeForzado === null ? 'mesa' : montajeForzado === 'mesa' ? 'pared' : null;
    toast(montajeForzado === null ? 'Orientación: automática' : montajeForzado === 'mesa' ? 'Orientación: ficha sobre la mesa' : 'Orientación: ficha de pie');
  };
  const _n = new THREE.Vector3();
  function orientarMontaje(v, dt) {
    v.seguidor.updateMatrixWorld();
    _n.setFromMatrixColumn(v.seguidor.matrixWorld, 2).normalize(); // normal de la ficha (sale del papel)
    const d = _n.dot(arribaCam);
    let objetivo;
    if (montajeForzado) objetivo = montajeForzado === 'mesa' ? 1 : 0;
    else if (v.mesa === undefined) objetivo = d > 0.45 ? 1 : 0;
    else objetivo = v.mesaObjetivo === 1 ? (d < 0.3 ? 0 : 1) : (d > 0.6 ? 1 : 0); // histéresis
    v.mesaObjetivo = objetivo;
    if (v.mesa === undefined || v.saltarMontaje) { v.mesa = objetivo; v.saltarMontaje = false; }
    v.mesa += (objetivo - v.mesa) * Math.min(1, dt * 6);
    const m = v.mesa;
    v.base.rotation.x = m * Math.PI / 2;            // mesa: el "arriba" de la obra sale del papel
    v.base.position.set(0, (1 - m) * -0.58, (1 - m) * 0.12); // pared: pies en el borde inferior, un poco delante
  }
  const GRACIA_MS = 450;
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _s = new THREE.Vector3();
  function estabilizar(v, dt) {
    if (v.perdidaDesde) {
      if (performance.now() - v.perdidaDesde > GRACIA_MS) v.ocultar();
      return; // mientras dura la gracia, la obra se queda quieta
    }
    if (!v.base.visible) return;
    v.anchor.group.updateMatrixWorld();
    v.anchor.group.matrixWorld.decompose(_p, _q, _s);
    const sg = v.seguidor;
    if (v.saltar || !ESTABLE) {
      sg.position.copy(_p); sg.quaternion.copy(_q); sg.scale.copy(_s);
      v.saltar = false;
      return;
    }
    const ancho = Math.abs(_s.x) || 1;               // ancho de la ficha en unidades de mundo
    const dist = sg.position.distanceTo(_p) / ancho;  // desplazamiento en anchos de ficha
    const ang = sg.quaternion.angleTo(_q);           // radianes
    if (dist < 0.006 && ang < 0.01) return;          // zona muerta (~0.6 % y ~0.6°)
    const mov = Math.min(1, Math.max(dist / 0.06, ang / 0.1));
    const k = THREE.MathUtils.lerp(4, 22, mov);      // rigidez del resorte
    const a = 1 - Math.exp(-k * dt);
    sg.position.lerp(_p, a);
    sg.quaternion.slerp(_q, a);
    sg.scale.lerp(_s, a);
  }
  renderer.setAnimationLoop(() => {
    const dt = Math.min(reloj.getDelta(), 0.1);
    const t = reloj.elapsedTime;
    vitrinas.forEach((v) => estabilizar(v, dt));
    vitrinas.forEach((v) => { if (v.base.visible) orientarMontaje(v, dt); });
    vitrinas.forEach((v) => { if (v.base.visible) actualizarLimpieza(v); });
    animarParticulas(dt);
    dibujarTrazo();
    vitrinas.forEach((v) => {
      if (!v.base.visible) return;
      if (v.billboard) {
        // la foto gira sobre su eje vertical para mirar a la cámara;
        // si se mira desde arriba, se inclina hacia atrás para no verse de canto
        tmp.setFromMatrixPosition(camera.matrixWorld);
        v.base.worldToLocal(tmp);
        v.pivote.rotation.y = Math.atan2(tmp.x, tmp.z);
        const elev = Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z));
        v.pivote.rotation.x = -THREE.MathUtils.clamp(elev - 0.35, 0, 1.05);
      } else {
        if (v.autoGiro) v.pivote.rotation.y += dt * 0.4;
        if (Math.abs(v.giroExtra) > 0.001) { // giro suave de los botones
          const paso = v.giroExtra * Math.min(1, dt * 8);
          v.pivote.rotation.y += paso;
          v.giroExtra -= paso;
        }
      }
      v.aparicion = Math.min(1, v.aparicion + dt * 2.5);
      v.pulso = Math.max(0, v.pulso - dt * 3);
      if (v.destello > 0) {
        if (!v.anillo) {
          v.anillo = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.34, 64),
            new THREE.MeshBasicMaterial({color: 0x8a1a14, transparent: true, side: THREE.DoubleSide}));
          v.anillo.rotation.x = -Math.PI / 2;
          v.base.add(v.anillo);
        }
        v.destello = Math.max(0, v.destello - dt * 1.2);
        v.anillo.visible = v.destello > 0;
        v.anillo.scale.setScalar(1 + (1 - v.destello) * 2.2);
        v.anillo.material.opacity = v.destello;
      }
      const e = 1 - Math.pow(1 - v.aparicion, 3);
      v.pivote.scale.setScalar(v.escala * e * (1 + 0.08 * Math.sin(v.pulso * Math.PI)));
      v.sacudida = Math.max(0, (v.sacudida || 0) - dt);
      v.pivote.position.x = Math.sin(t * 70) * v.sacudida * 0.06;

    });
    renderer.render(scene, camera);
  });
}

/* ------------------------------------------------------------------ */
/* Gestos: arrastrar = girar · pellizcar = zoom · toque = raycast       */
/* ------------------------------------------------------------------ */
function configurarGestos(getActiva, tocar) {
  const zona = $('ar');
  const punteros = new Map();
  let distInicial = 0;
  let escalaInicial = 1;
  let ultimoToque = 0;
  let inicio = null;

  zona.addEventListener('pointerdown', (e) => {
    punteros.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (ctx.enJuego && ctx.enJuego()) {
      ctx.trazo.push({x: e.clientX, y: e.clientY, t: performance.now(), corte: true});
      ctx.frotarEn(e.clientX, e.clientY);
      inicio = null;
      return;
    }
    inicio = {x: e.clientX, y: e.clientY, t: performance.now(), mov: 0};
    const v = getActiva();
    if (!v) return;
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      distInicial = Math.hypot(a.x - b.x, a.y - b.y);
      escalaInicial = v.escala;
    }
  });

  zona.addEventListener('pointermove', (e) => {
    if (!punteros.has(e.pointerId)) return;
    const previo = punteros.get(e.pointerId);
    punteros.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (ctx.enJuego && ctx.enJuego()) {
      // frotado: varios puntos intermedios para que un trazo rápido limpie una franja continua
      const pasos = Math.max(1, Math.ceil(Math.hypot(e.clientX - previo.x, e.clientY - previo.y) / 10));
      for (let k = 1; k <= pasos; k++) {
        ctx.frotarEn(previo.x + (e.clientX - previo.x) * k / pasos, previo.y + (e.clientY - previo.y) * k / pasos);
      }
      ctx.trazo.push({x: e.clientX, y: e.clientY, t: performance.now()});
      return;
    }
    if (inicio) inicio.mov += Math.hypot(e.clientX - previo.x, e.clientY - previo.y);
    const v = getActiva();
    if (!v) return;
    if (punteros.size === 1 && !v.billboard && inicio && inicio.mov > 6) {
      v.autoGiro = false;
      v.pivote.rotation.y += (e.clientX - previo.x) * 0.01;
    } else if (punteros.size === 2 && distInicial > 0) {
      const [a, b] = [...punteros.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      v.escala = THREE.MathUtils.clamp(escalaInicial * (d / distInicial), 0.3, 3);
    }
  });

  const soltar = (e) => {
    const eraUnico = punteros.size === 1;
    punteros.delete(e.pointerId);
    if (punteros.size < 2) distInicial = 0;
    if (e.type !== 'pointerup' || !eraUnico || !inicio) return;
    const esToque = inicio.mov < 10 && performance.now() - inicio.t < 350;
    if (!esToque) return;
    const ahora = performance.now();
    const v = getActiva();
    if (v && ahora - ultimoToque < 300) { // doble toque: reiniciar
      v.escala = 1;
      v.autoGiro = v.esModelo;
    } else {
      tocar(e.clientX, e.clientY);
    }
    ultimoToque = ahora;
  };
  zona.addEventListener('pointerup', soltar);
  zona.addEventListener('pointercancel', soltar);
  zona.addEventListener('wheel', (e) => {
    const v = getActiva();
    if (!v) return;
    e.preventDefault();
    v.escala = THREE.MathUtils.clamp(v.escala * (e.deltaY < 0 ? 1.1 : 0.9), 0.3, 3);
  }, {passive: false});
}

// Estela del dedo mientras se limpia (canvas 2D encima de la escena)
function dibujarTrazo() {
  const c = document.getElementById('trazo');
  if (!c) return;
  const w = innerWidth, h = innerHeight;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  const ahora = performance.now();
  ctx.trazo = ctx.trazo.filter((q) => ahora - q.t < 220);
  g.lineCap = 'round';
  for (let i = 1; i < ctx.trazo.length; i++) {
    const a = ctx.trazo[i - 1], b = ctx.trazo[i];
    if (b.corte) continue;
    const vida = 1 - (ahora - b.t) / 220;
    g.strokeStyle = `rgba(255,255,255,${vida})`;
    g.lineWidth = 2 + vida * 8;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
}

// Botones en pantalla y teclado (para la demo en laptop con webcam)
function configurarBotones(getActiva) {
  const accion = (a) => {
    const v = getActiva();
    if (!v) return;
    if (a === 'izq' || a === 'der') {
      if (v.billboard) return;
      v.autoGiro = false;
      v.giroExtra += (a === 'izq' ? -1 : 1) * Math.PI / 6;
    } else if (a === 'mas') v.escala = Math.min(3, v.escala * 1.2);
    else if (a === 'menos') v.escala = Math.max(0.3, v.escala / 1.2);
    else if (a === 'reset') { v.escala = 1; v.autoGiro = v.esModelo; }
    else if (a === 'montaje') window.__alternarMontaje();
  };
  ui.controles.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => accion(b.dataset.accion)));
  window.addEventListener('keydown', (e) => {
    const mapa = {ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'mas', ArrowDown: 'menos', '+': 'mas', '-': 'menos', r: 'reset', m: 'montaje'};
    if (mapa[e.key]) accion(mapa[e.key]);
  });
}

iniciar().catch((err) => {
  console.error(err);
  ui.cargando.classList.add('oculto');
  ui.error.classList.remove('oculto');
  ui.error.innerHTML =
    'No se pudo acceder a la cámara.<br><small>Abre la página con HTTPS (o en localhost) y concede el permiso de cámara.</small>';
});
