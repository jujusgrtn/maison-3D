/* Affichage des meubles : un objet par meuble, reconstruit seulement s'il change. */
import * as THREE from '../vendor/three/three.min.js';
import { fabriquer, modele } from './catalogue.js?v=18';
import { finitions } from './finitions.js?v=18';
import { elevation } from './plan.js?v=18';
import { altitude, pieceDe, position, surHotte } from './placement.js?v=18';

const objets = new Map();
/** Portes ouvertes : meuble → numéro de porte → { k: degré, but: 0 ou 1 }. Rien n'est enregistré. */
const portes = new Map();
const doux = (t) => t * t * (3 - 2 * t);
const degre = (id, i) => { const q = portes.get(id) && portes.get(id).get(i); return q ? doux(q.k) : 0; };
const signature = (id) => (portes.has(id) ? [...portes.get(id)].map(([i, q]) => `${i}:${q.k.toFixed(3)}`).join() : '');

export const nbPortes = (id) => (objets.has(id) ? objets.get(id).mobiles.length : 0);
export const estOuvert = (id) => portes.has(id) && [...portes.get(id).values()].some((q) => q.but === 1);
/** Ouvre ou ferme une porte (ou toutes si i est nul). */
export function actionner(id, i = null, oui = null) {
  const n = nbPortes(id);
  if (!n) return;
  const liste = portes.get(id) || new Map();
  portes.set(id, liste);
  const but = oui === null ? (i === null ? !estOuvert(id) : !(liste.get(i) && liste.get(i).but)) : oui;
  for (let q = 0; q < n; q += 1) {
    if (i !== null && q !== i) continue;
    // deux portes coulissantes ouvertes en même temps ne montreraient rien
    if (i === null && but && q % 2 && objets.get(id).mobiles[q] === 'coulisse') continue;
    liste.set(q, { k: liste.get(q) ? liste.get(q).k : 0, but: but ? 1 : 0 });
  }
}
/** Fait avancer les portes ; renvoie vrai tant qu'il en reste en mouvement. */
export function avancerPortes(pas) {
  let bouge = false;
  for (const [id, liste] of portes) {
    for (const [i, q] of liste) {
      if (q.k !== q.but) q.k = q.but ? Math.min(1, q.k + pas) : Math.max(0, q.k - pas);
      if (q.k !== q.but) bouge = true;
      else if (!q.but) liste.delete(i);
    }
    if (!liste.size) portes.delete(id);
  }
  return bouge;
}
export function fermerPortes() { portes.clear(); }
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
  // un meuble suspendu ne pose pas d'ombre sous lui
  const s = o.racine.getObjectByName('ombre');
  if (s) s.visible = z < 0.01 || m.sur === true;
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
      const cle = JSON.stringify([m.modele, m.dim, m.mat, f.robinet, mod.fn === 'credence' && f.credence, mod.cuisine ? [f.facade, f.plan, f.styleFacade, f.poigneeCuisine, f.metalCuisine] : 0, m.halo || 0, m.opt || 0, signature(m.id)]);
      vus.add(m.id);
      let o = objets.get(m.id);
      if (!o || o.cle !== cle) {
        if (o) liberer(o);
        const { groupe, lampes, parties, mobiles, projections: projete } = fabriquer(mod, m.dim, m.mat, f, (q) => degre(m.id, q), m.halo, m.opt);
        const racine = new THREE.Group();
        racine.add(groupe);
        if (mod.pose === 'sol' && !mod.tapis && !mod.sansOmbre) {
          const g = new THREE.PlaneGeometry(m.dim[0] + 0.24, m.dim[1] + 0.24);
          g.rotateX(-Math.PI / 2);
          const s = new THREE.Mesh(g, matiereOmbre());
          s.position.y = 0.022;
          s.renderOrder = 1;
          s.name = 'ombre';
          racine.add(s);
        }
        racine.traverse((x) => {
          x.userData.meuble = m.id;
          if (!x.isMesh || !x.material.isMeshLambertMaterial) return;
          x.receiveShadow = true;
          x.castShadow = !x.material.transparent && !mod.projecteur; // un projecteur ne se fait pas d'ombre
        });
        o = { cle, racine, lampes, parties, mobiles, mod, projete };
        objets.set(m.id, o);
      }
      o.niveau = i;
      o.masque = m.masque === true;
      parents[i].add(o.racine);
      situer(projet, i, m);
    }
  });
  for (const [id, o] of objets) if (!vus.has(id)) { liberer(o); objets.delete(id); portes.delete(id); }
}

export const objetDe = (id) => objets.get(id);
export function chaqueObjet(fn) { for (const [id, o] of objets) fn(o, id); }

/** Lumières projetées d'un niveau : départ, direction et couleurs, dans la maison. */
export function projections(i) {
  const res = [];
  for (const [id, o] of objets) {
    if (o.niveau !== i || o.masque || !o.projete.length) continue;
    o.racine.updateMatrixWorld();
    for (const q of o.projete) res.push({ ...q, id, p: new THREE.Vector3(...q.p).applyMatrix4(o.racine.matrixWorld), d: new THREE.Vector3(...q.d).transformDirection(o.racine.matrixWorld) });
  }
  return res;
}

/** Lampes d'un niveau, en coordonnées de la maison. */
export function lampes(i) {
  const res = [];
  const v = new THREE.Vector3();
  for (const o of objets.values()) {
    if (o.niveau !== i || o.masque) continue;
    o.racine.updateMatrixWorld();
    for (const l of o.lampes) {
      v.set(l.x, l.y, l.z).applyMatrix4(o.racine.matrixWorld);
      res.push({ x: v.x, y: v.y, z: v.z, force: l.force, c: l.c });
    }
  }
  return res;
}
