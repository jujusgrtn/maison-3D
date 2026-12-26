/* Affichage des meubles : un objet par meuble, reconstruit seulement s'il change. */
import * as THREE from '../vendor/three/three.min.js';
import { fabriquer, modele } from './catalogue.js?v=14';
import { finitions } from './finitions.js?v=14';
import { elevation } from './plan.js?v=14';
import { altitude, pieceDe, position, surHotte } from './placement.js?v=14';

const objets = new Map();
let ombre = null;
function matiereOmbre() {
  if (ombre) return ombre;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 1) {
    for (let x = 0; x < 64; x += 1) {
      const b = (v) => Math.min(1, Math.max(0, (32 - Math.abs(v - 31.5)) / 11));
      const k = b(x) * b(y);
      d.data[(y * 64 + x) * 4 + 3] = 255 * k * k * (3 - 2 * k) * 0.36;
    }
  }
  g.putImageData(d, 0, 0);
  ombre = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#2a2118', transparent: true, depthWrite: false });
  return ombre;
}

function liberer(o) {
  o.racine.removeFromParent();
  o.racine.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
}

/** Place l'objet 3D d'un meuble sans le reconstruire. */
export function situer(projet, i, m) {
  const o = objets.get(m.id);
  if (!o) return;
  const n = projet.niveaux[i];
  const p = position(projet, n, m);
  const z = altitude(projet, n, m);
  const r = surHotte(projet, n, m);
  o.racine.position.set(p.x + (r ? r.dx : 0), elevation(projet, i) + z + (o.mod.tapis ? 0.006 : 0), p.y + (r ? r.dy : 0));
  o.racine.rotation.set(r ? r.angle : 0, (m.rot * Math.PI) / 180, 0, 'YXZ');
}

/** Met les objets 3D en accord avec le projet. */
export function majMobilier(projet, parents) {
  const vus = new Set();
  projet.niveaux.forEach((n, i) => {
    for (const m of n.meubles) {
      const mod = modele(m.modele);
      const f = finitions(pieceDe(n, m));
      const cle = JSON.stringify([m.modele, m.dim, m.mat, f.robinet, mod.fn === 'credence' && f.credence, mod.cuisine ? [f.facade, f.plan, f.styleFacade, f.poigneeCuisine, f.metalCuisine] : 0]);
      vus.add(m.id);
      let o = objets.get(m.id);
      if (!o || o.cle !== cle) {
        if (o) liberer(o);
        const { groupe, lampes, parties } = fabriquer(mod, m.dim, m.mat, f);
        const racine = new THREE.Group();
        racine.add(groupe);
        if (mod.pose === 'sol' && !mod.tapis) {
          const g = new THREE.PlaneGeometry(m.dim[0] + 0.24, m.dim[1] + 0.24);
          g.rotateX(-Math.PI / 2);
          const s = new THREE.Mesh(g, matiereOmbre());
          s.position.y = 0.022;
          s.renderOrder = 1;
          racine.add(s);
        }
        racine.traverse((x) => { x.userData.meuble = m.id; });
        o = { cle, racine, lampes, parties, mod };
        objets.set(m.id, o);
      }
      o.niveau = i;
      parents[i].add(o.racine);
      situer(projet, i, m);
    }
  });
  for (const [id, o] of objets) if (!vus.has(id)) { liberer(o); objets.delete(id); }
}

export const objetDe = (id) => objets.get(id);
export function chaqueObjet(fn) { for (const [id, o] of objets) fn(o, id); }

/** Lampes d'un niveau, en coordonnées de la maison. */
export function lampes(i) {
  const res = [];
  const v = new THREE.Vector3();
  for (const o of objets.values()) {
    if (o.niveau !== i) continue;
    o.racine.updateMatrixWorld();
    for (const l of o.lampes) {
      v.set(l.x, l.y, l.z).applyMatrix4(o.racine.matrixWorld);
      res.push({ x: v.x, y: v.y, z: v.z, force: l.force, c: l.c });
    }
  }
  return res;
}
