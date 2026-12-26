/* Images du catalogue, fabriquées à la demande par le moteur 3D de l'app. */
import * as THREE from '../vendor/three/three.min.js';
import { fabriquer } from './catalogue.js?v=17';

const T = 192;
let renderer = null;
let scene;
let camera;
let cible;
const cache = new Map();
const file = [];
let actif = false;
const versSRGB = new Uint8Array(4096);
for (let i = 0; i < 4096; i += 1) {
  const v = i / 4095;
  versSRGB[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
}

export function initVignettes(r) {
  renderer = r;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#edf1f0');
  scene.add(new THREE.HemisphereLight('#ffffff', '#d8d3c9', 2.5));
  const s = new THREE.DirectionalLight('#fff4e2', 1.4);
  s.position.set(3, 6, 5);
  scene.add(s);
  camera = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
  cible = new THREE.WebGLRenderTarget(T, T, { samples: 4, type: THREE.HalfFloatType });
}

function photographier(mod) {
  const { groupe } = fabriquer(mod, mod.dim, {}, null);
  scene.add(groupe);
  const boite = new THREE.Box3().setFromObject(groupe);
  const c = boite.getCenter(new THREE.Vector3());
  const rayon = boite.getSize(new THREE.Vector3()).length() / 2;
  const d = (rayon / Math.sin(THREE.MathUtils.degToRad(12))) * 0.94;
  const dir = mod.tapis ? new THREE.Vector3(0.35, 1.5, 0.9) : (mod.pose === 'mur' && mod.dim[1] < 0.1 ? new THREE.Vector3(0.35, 0.18, 1) : new THREE.Vector3(0.62, 0.46, 1));
  camera.position.copy(c).addScaledVector(dir.normalize(), d);
  camera.lookAt(c);
  renderer.setRenderTarget(cible);
  renderer.render(scene, camera);
  const pix = new Uint16Array(T * T * 4);
  renderer.readRenderTargetPixels(cible, 0, 0, T, T, pix);
  renderer.setRenderTarget(null);
  scene.remove(groupe);
  groupe.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  const img = new ImageData(T, T);
  for (let y = 0; y < T; y += 1) {
    for (let x = 0; x < T; x += 1) {
      const i = ((T - 1 - y) * T + x) * 4;
      const j = (y * T + x) * 4;
      for (let k = 0; k < 3; k += 1) img.data[j + k] = versSRGB[Math.max(0, Math.min(4095, Math.round(THREE.DataUtils.fromHalfFloat(pix[i + k]) * 4095)))];
      img.data[j + 3] = 255;
    }
  }
  return img;
}

function suivant() {
  const t0 = performance.now();
  while (file.length && performance.now() - t0 < 10) {
    const { mod, toile } = file.shift();
    if (!toile.isConnected && !toile.dataset.force) continue;
    if (!cache.has(mod.id)) cache.set(mod.id, photographier(mod));
    toile.getContext('2d').putImageData(cache.get(mod.id), 0, 0);
  }
  if (file.length) requestAnimationFrame(suivant);
  else actif = false;
}

/** Dessine la vignette d'un modèle dans un canvas, dès que possible. */
export function vignette(mod, toile) {
  toile.width = T;
  toile.height = T;
  if (cache.has(mod.id)) { toile.getContext('2d').putImageData(cache.get(mod.id), 0, 0); return; }
  file.push({ mod, toile });
  if (!actif) { actif = true; requestAnimationFrame(suivant); }
}
