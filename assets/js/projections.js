/* Images des projecteurs d'ambiance, dessinées par le code. */
import * as THREE from '../vendor/three/three.min.js';

const T = 512;
/** Part de l'image occupée par le cercle ; le reste est la lueur du pourtour. */
export const PART_CERCLE = 0.66;
const images = new Map();
const rvb = (c) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
const rgba = (c, a) => `rgba(${rvb(c).join()},${a})`;
const clair = (c, k) => `#${rvb(c).map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('')}`;
function alea(g) { let s = g; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** Cercle franc bordé d'un liseré, et une lueur tout autour. */
function cercle(g, [c, b, t]) {
  const m = T / 2;
  const R = m * PART_CERCLE;
  const lueur = g.createRadialGradient(m, m, R * 0.86, m, m, m);
  lueur.addColorStop(0, rgba(t, 0.95));
  lueur.addColorStop(0.45, rgba(t, 0.5));
  lueur.addColorStop(1, rgba(t, 0));
  g.fillStyle = lueur;
  g.fillRect(0, 0, T, T);
  const d = g.createRadialGradient(m, m, 0, m, m, R);
  d.addColorStop(0, c);
  d.addColorStop(0.72, c);
  d.addColorStop(0.88, b);
  d.addColorStop(0.96, b);
  d.addColorStop(1, rgba(b, 0));
  g.fillStyle = d;
  g.fillRect(0, 0, T, T);
  // un reflet plus clair vers le bas, comme une lentille
  const f = g.createRadialGradient(m, m * 1.35, 0, m, m * 1.35, R * 0.8);
  f.addColorStop(0, rgba(clair(c, 0.55), 0.6));
  f.addColorStop(1, rgba(c, 0));
  g.fillStyle = f;
  g.beginPath();
  g.arc(m, m, R * 0.86, 0, 7);
  g.fill();
}
function aurore(g, teintes) {
  const m = T / 2;
  g.save();
  g.beginPath();
  g.arc(m, m, m * 0.97, 0, 7);
  g.clip();
  g.fillStyle = rgba(teintes[2], 0.35);
  g.fillRect(0, 0, T, T);
  g.globalCompositeOperation = 'lighter';
  g.filter = 'none';
  for (let i = 0; i < 9; i += 1) {
    const c = teintes[i % 3];
    const y0 = T * (0.16 + i * 0.085);
    for (let k = 0; k < 14; k += 1) {
      g.strokeStyle = rgba(c, 0.06);
      g.lineWidth = 6 + k * 5;
      g.beginPath();
      for (let x = -10; x <= T + 10; x += 12) g.lineTo(x, y0 + Math.sin(x * 0.012 + i * 1.7) * 34 + Math.sin(x * 0.027 + i) * 13);
      g.stroke();
    }
  }
  g.restore();
}
function etoiles(g, [c, b, t]) {
  const m = T / 2;
  const r = alea(7);
  const fond = g.createRadialGradient(m, m, 0, m, m, m);
  fond.addColorStop(0, rgba(c, 0.6));
  fond.addColorStop(0.7, rgba(c, 0.38));
  fond.addColorStop(1, rgba(c, 0));
  g.fillStyle = fond;
  g.fillRect(0, 0, T, T);
  for (let i = 0; i < 16; i += 1) {
    const [x, y, q] = [m + (r() - 0.5) * T * 0.62, m + (r() - 0.5) * T * 0.62, 30 + r() * 70];
    const d = g.createRadialGradient(x, y, 0, x, y, q);
    d.addColorStop(0, rgba(i % 2 ? b : c, 0.5));
    d.addColorStop(1, rgba(b, 0));
    g.fillStyle = d;
    g.fillRect(x - q, y - q, 2 * q, 2 * q);
  }
  for (let i = 0; i < 300; i += 1) {
    const a = r() * 6.3;
    const d = Math.sqrt(r()) * m * 0.93;
    g.fillStyle = rgba(clair(t, 0.4), 0.55 + r() * 0.45);
    g.beginPath();
    g.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 0.5 + r() ** 3 * 1.5, 0, 7);
    g.fill();
  }
}
const MOTIFS = { cercle, aurore, etoiles };

export function imageProjetee(motif, teintes) {
  const cle = `${motif}/${teintes.join()}`;
  if (images.has(cle)) return images.get(cle);
  const toile = document.createElement('canvas');
  const fin = motif === 'etoiles' ? 2 : 1; // des étoiles nettes demandent une image plus fine
  toile.width = T * fin;
  toile.height = T * fin;
  const g = toile.getContext('2d');
  g.scale(fin, fin);
  g.fillStyle = '#000000';
  g.fillRect(0, 0, T, T);
  (MOTIFS[motif] || cercle)(g, teintes);
  const t = new THREE.CanvasTexture(toile);
  t.colorSpace = THREE.SRGBColorSpace;
  // on garde les dernières images utilisées
  if (images.size > 12) { const [k, v] = images.entries().next().value; v.dispose(); images.delete(k); }
  images.set(cle, t);
  return t;
}
