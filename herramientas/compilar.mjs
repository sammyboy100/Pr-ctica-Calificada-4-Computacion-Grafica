// Compila las fichas (imágenes marcador) de static/piezas.json en static/assets/targets/museo.mind
// Uso (desde esta carpeta):  npm install   y luego   npm run compilar
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { OfflineCompiler } from 'mind-ar/src/image-target/offline-compiler.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const piezas = JSON.parse(fs.readFileSync(path.join(raiz, 'static', 'piezas.json'), 'utf8'));
const salida = path.join(raiz, 'static', 'assets', 'targets', 'museo.mind');

function leerImagen(ruta) {
  const buf = fs.readFileSync(ruta);
  if (/\.png$/i.test(ruta)) {
    const png = PNG.sync.read(buf);
    return { width: png.width, height: png.height, rgba: png.data };
  }
  const j = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 1024 });
  return { width: j.width, height: j.height, rgba: j.data };
}

const imagenes = piezas.map((p, i) => {
  const ruta = path.join(raiz, p.marcador.replace(/^\//, ''));
  const img = leerImagen(ruta);
  console.log(`  [${i}] ${p.nombre}  <-  ${p.marcador}  (${img.width}x${img.height})`);
  return img;
});

console.log(`Compilando ${imagenes.length} ficha(s)...`);
const compilador = new OfflineCompiler();
let ultimo = -20;
await compilador.compileImageTargets(imagenes, (p) => {
  if (p - ultimo >= 20) { console.log(`  ${p.toFixed(0)}%`); ultimo = p; }
});
fs.writeFileSync(salida, Buffer.from(compilador.exportData()));
console.log('Listo:', path.relative(raiz, salida));
