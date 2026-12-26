/* Atelier : assemble des formes simples et les fusionne par matière.
   Un meuble complet tient ainsi en quelques objets légers à afficher.
   Repère d'un meuble : x = largeur, y = hauteur, z = profondeur ; dos en -z, face en +z. */
import * as THREE from '../vendor/three/three.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Boîte avec un placage en mètres ; le fil du bois suit le plus grand côté. */
export function geoBoite(l, h, p) {
  const g = new THREE.BoxGeometry(l, h, p);
  placage(g, l >= h && l >= p ? 0 : (h >= p ? 1 : 2));
  return g;
}

/** Coordonnées de texture en mètres d'après la position et la normale. */
export function placage(g, fil = 0) {
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i += 1) {
    const n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))];
    const q = [P.getX(i), P.getY(i), P.getZ(i)];
    const axe = n[0] > n[1] && n[0] > n[2] ? 0 : (n[1] > n[2] ? 1 : 2);
    const reste = [0, 1, 2].filter((k) => k !== axe);
    const a = reste.includes(fil) ? fil : reste[0];
    const b = reste.find((k) => k !== a);
    uv[2 * i] = q[a];
    uv[2 * i + 1] = q[b];
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function geoCoussin(l, h, p, r, k = 3) {
  const g = new THREE.BoxGeometry(1, 1, 1, k, k, k);
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const demi = [l / 2 - r, h / 2 - r, p / 2 - r];
  const pas = 0.5 / k;
  const n = V(0, 0, 0);
  for (let i = 0; i < P.count; i += 1) {
    const q = [P.getX(i), P.getY(i), P.getZ(i)];
    const s = q.map((v) => Math.sign(v));
    n.set(q[0] - s[0] * pas, q[1] - s[1] * pas, q[2] - s[2] * pas).normalize();
    P.setXYZ(i, demi[0] * s[0] + n.x * r, demi[1] * s[1] + n.y * r, demi[2] * s[2] + n.z * r);
    N.setXYZ(i, n.x, n.y, n.z);
  }
  placage(g);
  return g;
}

export class Atelier {
  constructor() {
    this.lots = new Map();
    this.lampes = [];
    this.projections = [];
    this.pile = [new THREE.Matrix4()];
    this.mobiles = [];             // portes et tiroirs du meuble, dans l'ordre
    this.ouverture = () => 0;      // degré d'ouverture de chacun, de 0 à 1
    this.courant = -1;
  }

  /** Partie mobile. « type » dit comment elle s'ouvre, « pivot » où sont ses charnières,
      « course » de combien elle glisse. Renvoie son degré d'ouverture. */
  mobile(type, pivot, fn, course = 0.4) {
    const i = this.mobiles.length;
    this.mobiles.push(type);
    const k = this.ouverture(i);
    const [x, y, z] = pivot;
    const angle = { gauche: [0, -1.75], droite: [0, 1.75], bas: [1.52, 0], haut: [-1.6, 0], couvercle: [-1.25, 0] }[type] || [0, 0];
    const glisse = { tiroir: [0, 0, course * k], coulisse: [course * k, 0, 0] }[type] || [0, 0, 0];
    const m = new THREE.Matrix4().compose(V(x + glisse[0], y + glisse[1], z + glisse[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(angle[0] * k, angle[1] * k, 0)), V(1, 1, 1));
    this.pile.push(this.base.clone().multiply(m).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z)));
    this.courant = i;
    fn(k);
    this.courant = -1;
    this.pile.pop();
    return k;
  }

  get base() { return this.pile[this.pile.length - 1]; }

  /** Exécute fn dans un repère déplacé et tourné. */
  dans(x, y, z, ry, fn, sx = 1) {
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(sx, 1, 1));
    this.pile.push(this.base.clone().multiply(m));
    fn();
    this.pile.pop();
  }

  /** Exécute fn dans un repère penché autour de l'axe horizontal. */
  penche(x, y, z, rx, fn) {
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), V(1, 1, 1));
    this.pile.push(this.base.clone().multiply(m));
    fn();
    this.pile.pop();
  }

  ajoute(lot, g, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
    const total = this.base.clone().multiply(m);
    const s = g.index ? g.toNonIndexed() : g;
    s.applyMatrix4(total);
    const dest = this.lots.get(lot) || { p: [], n: [], u: [], m: [] };
    this.lots.set(lot, dest);
    const [P, N, U] = [s.attributes.position.array, s.attributes.normal.array, s.attributes.uv.array];
    for (let i = 0; i < P.length / 9; i += 1) dest.m.push(this.courant);
    if (total.determinant() < 0) {
      // repère en miroir : on inverse l'ordre des sommets
      for (let i = 0; i < P.length / 3; i += 3) {
        for (const k of [i, i + 2, i + 1]) {
          dest.p.push(P[3 * k], P[3 * k + 1], P[3 * k + 2]);
          dest.n.push(N[3 * k], N[3 * k + 1], N[3 * k + 2]);
          dest.u.push(U[2 * k], U[2 * k + 1]);
        }
      }
    } else {
      for (let i = 0; i < P.length; i += 1) { dest.p.push(P[i]); dest.n.push(N[i]); }
      for (let i = 0; i < U.length; i += 1) dest.u.push(U[i]);
    }
    g.dispose();
    if (s !== g) s.dispose();
  }

  boite(lot, x, y, z, l, h, p, rx = 0, ry = 0, rz = 0) {
    if (l < 0.0005 || h < 0.0005 || p < 0.0005) return;
    this.ajoute(lot, geoBoite(l, h, p), x, y + h / 2, z, rx, ry, rz);
  }

  coussin(lot, x, y, z, l, h, p, r = 0.05, rx = 0, ry = 0, rz = 0) {
    const m = Math.min(r, l / 2 - 0.001, h / 2 - 0.001, p / 2 - 0.001);
    this.ajoute(lot, geoCoussin(l, h, p, m, m > 0.045 ? 5 : 3), x, y + h / 2, z, rx, ry, rz);
  }

  /** Cylindre ou cône tronqué : r0 en bas, r1 en haut. */
  cyl(lot, x, y, z, r0, r1, h, seg = 20, ouvert = false, rx = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, ouvert);
    const U = g.attributes.uv;
    const tour = Math.PI * 2 * Math.max(r0, r1);
    for (let i = 0; i < U.count; i += 1) U.setXY(i, U.getX(i) * tour, U.getY(i) * Math.max(h, r1));
    this.ajoute(lot, g, x, y + h / 2, z, rx, 0, rz);
  }

  /** Paroi fine visible des deux côtés (abat-jour, panier). */
  voile(lot, x, y, z, r0, r1, h, seg = 24) {
    this.cyl(lot, x, y, z, r0, r1, h, seg, true);
    const g = new THREE.CylinderGeometry(r1 - 0.004, r0 - 0.004, h, seg, 1, true);
    const N = g.attributes.normal;
    for (let i = 0; i < N.count; i += 1) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
    const I = g.index;
    for (let i = 0; i < I.count; i += 3) { const t = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, t); }
    this.ajoute(lot, g, x, y + h / 2, z);
  }

  /** Tige droite entre deux points. */
  tige(lot, a, b, r = 0.01, r2 = r, seg = 8) {
    const A = V(...a);
    const B = V(...b);
    const d = B.clone().sub(A);
    const l = d.length();
    if (l < 0.001) return;
    const g = new THREE.CylinderGeometry(r2, r, l, seg, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    g.applyQuaternion(q);
    const m = A.add(B).multiplyScalar(0.5);
    this.ajoute(lot, g, m.x, m.y, m.z);
  }

  tube(lot, pts, r = 0.012, pas = 14, seg = 7) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
    this.ajoute(lot, new THREE.TubeGeometry(c, pas, r, seg), 0, 0, 0);
  }

  boule(lot, x, y, z, rx, ry = rx, rz = rx, seg = 14) {
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
    g.scale(rx, ry, rz);
    placage(g);
    this.ajoute(lot, g, x, y, z);
  }

  /** Forme tournée autour d'un axe vertical, profil [[rayon, hauteur], ...]. */
  tour(lot, profil, x = 0, y = 0, z = 0, seg = 24) {
    const g = new THREE.LatheGeometry(profil.map((p) => new THREE.Vector2(Math.max(p[0], 0.0005), p[1])), seg);
    placage(g);
    this.ajoute(lot, g, x, y, z);
  }

  tore(lot, x, y, z, R, r, rx = Math.PI / 2, seg = 28, ry = 0) {
    this.ajoute(lot, new THREE.TorusGeometry(R, r, 7, seg), x, y, z, rx, ry);
  }

  /** Plaque horizontale de contour libre (points [x, z]). */
  plaque(lot, pts, y, h, arrondi = 0.004) {
    const f = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], -p[1])));
    const g = new THREE.ExtrudeGeometry(f, { depth: h - 2 * arrondi, bevelEnabled: arrondi > 0, bevelThickness: arrondi, bevelSize: arrondi, bevelOffset: -arrondi, bevelSegments: 1, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, arrondi, 0);
    placage(g);
    this.ajoute(lot, g, 0, y, 0);
  }

  /** Plaque verticale de contour libre (points [x, y]), face vers +z. */
  panneau(lot, pts, z, e) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), { depth: e, bevelEnabled: false });
    placage(g, 1);
    this.ajoute(lot, g, 0, 0, z);
  }

  /** Feuille : losange plié, visible des deux côtés. */
  feuille(lot, base, dir, long, large, courbe = 0.25, ronde = false) {
    const d = V(...dir).normalize();
    let c = new THREE.Vector3().crossVectors(d, V(0, 1, 0));
    if (c.lengthSq() < 0.001) c = V(1, 0, 0);
    c.normalize().multiplyScalar(large / 2);
    const A = V(...base);
    const M = A.clone().addScaledVector(d, long * 0.45);
    const B = A.clone().addScaledVector(d, long).add(V(0, -long * courbe, 0));
    const [L, R] = [M.clone().add(c), M.clone().sub(c)];
    let suite = [A, L, B, A, B, R];
    if (ronde) {
      const D = A.clone().addScaledVector(d, long * 0.2);
      const [L0, R0] = [D.clone().addScaledVector(c, 0.95), D.clone().addScaledVector(c, -0.95)];
      const N = A.clone().addScaledVector(d, long * 0.5).add(V(0, -0.012, 0));
      const E = A.clone().addScaledVector(d, long * 0.72).add(V(0, -long * courbe * 0.35, 0));
      const [L1, R1] = [E.clone().addScaledVector(c, 0.62), E.clone().addScaledVector(c, -0.62)];
      suite = [A, L0, N, L0, L, N, L, L1, N, L1, B, N, A, N, R0, R0, N, R, R, N, R1, R1, N, B];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(suite.flatMap((v) => [v.x, v.y, v.z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(suite.length * 2).fill(0), 2));
    g.computeVertexNormals();
    // éclairage doux : normales tirées vers le haut
    const N = g.attributes.normal;
    for (let i = 0; i < N.count; i += 1) {
      const n = V(N.getX(i), Math.abs(N.getY(i)) + 0.7, N.getZ(i)).normalize();
      N.setXYZ(i, n.x, n.y, n.z);
    }
    this.ajoute(lot, g, 0, 0, 0);
  }

  /** Quadrilatère orienté vers « n ». */
  facette(lot, P, n) {
    const [A, B, C, D] = P.map((q) => V(...q));
    const m = V(...n);
    const x = B.clone().sub(A).cross(C.clone().sub(A));
    const suite = x.dot(m) >= 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(suite.flatMap((v) => [v.x, v.y, v.z]), 3));
    const u = m.normalize();
    g.setAttribute('normal', new THREE.Float32BufferAttribute(suite.flatMap(() => [u.x, u.y, u.z]), 3));
    placage(g);
    this.ajoute(lot, g, 0, 0, 0);
  }

  /** Rectangle dégradé simulant la lumière sur un mur. */
  halo(x, y, z, l, h, rz = 0, rx = 0) {
    this.ajoute('halo', new THREE.PlaneGeometry(l, h), x, y, z, rx, 0, rz);
  }

  lampe(x, y, z, force = 1) {
    const p = V(x, y, z).applyMatrix4(this.base);
    this.lampes.push({ x: p.x, y: p.y, z: p.z, force });
  }

  /** Lumière projetée : point de départ, direction et réglages (a : ouverture en degrés, f : force, motif). */
  projette(x, y, z, dir, reglages) {
    const p = V(x, y, z).applyMatrix4(this.base);
    const d = V(...dir).transformDirection(this.base);
    this.projections.push({ p: [p.x, p.y, p.z], d: [d.x, d.y, d.z], ...reglages });
  }

  /** Transforme les lots en objets affichables. */
  finir(materiau) {
    const g = new THREE.Group();
    for (const [lot, d] of this.lots) {
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
      b.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
      b.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
      const m = new THREE.Mesh(b, materiau(lot));
      // à quelle porte appartient chaque triangle, pour ouvrir celle qu'on touche
      if (d.m.some((v) => v >= 0)) m.userData.mobiles = d.m;
      if (m.material.transparent) m.renderOrder = 2;
      g.add(m);
    }
    return g;
  }
}

/** Fusionne les objets d'un groupe qui partagent la même matière. */
export function fusionner(groupe) {
  groupe.updateMatrixWorld(true);
  const lots = new Map();
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    const s = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    s.applyMatrix4(o.matrixWorld);
    const d = lots.get(o.material) || { p: [], n: [], u: [] };
    lots.set(o.material, d);
    for (const [k, nom] of [['p', 'position'], ['n', 'normal'], ['u', 'uv']]) for (const v of s.attributes[nom].array) d[k].push(v);
    s.dispose();
    o.geometry.dispose();
  });
  const g = new THREE.Group();
  for (const [m, d] of lots) {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
    b.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2));
    g.add(new THREE.Mesh(b, m));
  }
  return g;
}
