// Visor 3D de una obra (sin cámara): OrbitControls para girar con el dedo o el mouse.
import * as THREE from './libs/three.js-r132/build/three.module.js';
import {OrbitControls} from './libs/three.js-r132/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from './libs/three.js-r132/examples/jsm/loaders/GLTFLoader.js';

const p = window.OBRA;
const cont = document.getElementById('lienzo');

const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
cont.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 0.9));
const sol = new THREE.DirectionalLight(0xffffff, 0.6);
sol.position.set(1, 2, 1.5);
scene.add(sol);

// pedestal sobrio
const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.42, 0.04, 64),
  new THREE.MeshStandardMaterial({color: 0xeeeeee, roughness: 1})
);
pedestal.position.y = -0.02;
scene.add(pedestal);

const pieza = new THREE.Group();
scene.add(pieza);
const H = 1;

function encuadrar() {
  camera.position.set(0, H * 0.6, H * 2.6);
  controls.target.set(0, H * 0.45, 0);
  controls.update();
}

if (p.tipo === 'modelo' && p.modelo) {
  new GLTFLoader().load(p.modelo, (g) => {
    const o = g.scene;
    o.traverse((n) => {
      if (n.isMesh && n.material) {
        n.material.metalness = 0;
        n.material.roughness = 0.85;
        if (n.geometry.attributes.color) n.material.vertexColors = true;
      }
    });
    const caja = new THREE.Box3().setFromObject(o);
    const tam = caja.getSize(new THREE.Vector3());
    const c = caja.getCenter(new THREE.Vector3());
    const s = H / tam.y;
    o.scale.setScalar(s);
    o.position.set(-c.x * s, -caja.min.y * s, -c.z * s);
    pieza.add(o);
    if (p.giro) pieza.rotation.y = THREE.MathUtils.degToRad(p.giro);
  });
} else {
  new THREE.TextureLoader().load(p.foto, (tex) => {
    tex.encoding = THREE.sRGBEncoding;
    const w = H * tex.image.width / tex.image.height;
    const plano = new THREE.Mesh(
      new THREE.PlaneGeometry(w, H),
      new THREE.MeshBasicMaterial({map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide})
    );
    plano.position.y = H / 2;
    pieza.add(plano);
    if (p.tipo === 'cuadro') {
      plano.material.side = THREE.FrontSide;
      plano.position.z = 0.011;
      const reverso = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, H + 0.02, 0.02),
        new THREE.MeshStandardMaterial({color: 0x2a2a2a}));
      reverso.position.y = H / 2;
      pieza.add(reverso);
    }
  });
}
renderer.outputEncoding = THREE.sRGBEncoding; // texturas y colores en sRGB

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 1;
controls.maxDistance = 6;
controls.maxPolarAngle = Math.PI * 0.55;
controls.autoRotate = true;
controls.autoRotateSpeed = 1.5;
encuadrar();

function ajustar() {
  const w = cont.clientWidth;
  const h = cont.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(ajustar).observe(cont);
ajustar();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});

// botones
const girar = (ang) => {
  const off = camera.position.clone().sub(controls.target);
  off.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
  camera.position.copy(controls.target).add(off);
};
const zoom = (f) => {
  const off = camera.position.clone().sub(controls.target).multiplyScalar(f);
  if (off.length() > controls.minDistance && off.length() < controls.maxDistance) camera.position.copy(controls.target).add(off);
};
document.querySelectorAll('.controles-visor button').forEach((b) => b.addEventListener('click', () => {
  const a = b.dataset.accion;
  if (a === 'izq') girar(-Math.PI / 6);
  if (a === 'der') girar(Math.PI / 6);
  if (a === 'mas') zoom(0.85);
  if (a === 'menos') zoom(1.15);
  if (a === 'auto') {
    controls.autoRotate = !controls.autoRotate;
    b.classList.toggle('activo', controls.autoRotate);
  }
}));
renderer.domElement.addEventListener('pointerdown', () => {
  controls.autoRotate = false;
  document.querySelector('[data-accion="auto"]').classList.remove('activo');
});

// pregunta de práctica
const q = p.pregunta;
document.querySelectorAll('#quiz-inline .opcion').forEach((b) => b.addEventListener('click', () => {
  const k = Number(b.dataset.k);
  document.querySelectorAll('#quiz-inline .opcion').forEach((x, i) => {
    x.disabled = true;
    if (i === q.correcta) x.classList.add('correcta');
  });
  if (k !== q.correcta) b.classList.add('incorrecta');
  document.getElementById('quiz-exp').textContent = (k === q.correcta ? '¡Correcto! ' : 'No exactamente. ') + q.explicacion;
}));
