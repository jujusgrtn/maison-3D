/* Construction de la maison en 3D à partir du plan.
   Les faces des murs ne sont visibles que depuis l'intérieur : vus de dehors,
   les murs les plus proches s'effacent d'eux-mêmes et laissent voir les pièces. */
import * as THREE from '../vendor/three/three.min.js';
import {
  COTES, DALLE, DEMI, FACADE, brut, elevation, horizontal, ligne, murs, net, resoudre, volee
} from './plan.js';

/* ---------- matières ---------- */
function textureSol() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(70,80,78,.3)';
  g.lineWidth = 2;
  g.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.6, 1 / 0.6);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const mat = (color, plus) => new THREE.MeshLambertMaterial({ color, ...plus });
const M = {
  mur: mat('#f5f3ee'),
  sol: mat('#d8d6cf', { map: textureSol() }),
  plafond: mat('#fbfaf7', { emissive: '#5d5b57' }),
  tranche: new THREE.MeshBasicMaterial({ color: '#3a4a47' }),
  facade: mat('#dcd9d1'),
  toit: mat('#cfd3d0'),
  socle: mat('#b9c2bf'),
  menuiserie: mat('#ffffff'),
  porte: mat('#f6f4ef'),
  portesombre: mat('#4a2c22'),
  metal: mat('#9aa09e'),
  placard: mat('#b9bd9b'),
  bois: mat('#8a5836'),
  boisclair: mat('#a26a42'),
  pierre: mat('#d3bd94'),
  briquette: mat('#8d5a44'),
  noir: mat('#1d1f1f'),
  vitre: new THREE.MeshBasicMaterial({ color: '#cfe4ea', transparent: true, opacity: 0.28, depthWrite: false }),
  encre: new THREE.MeshBasicMaterial({ color: '#16302d' }),
  blanc: new THREE.MeshBasicMaterial({ color: '#fbfcfb' }),
  accent: new THREE.MeshBasicMaterial({ color: '#b94a26' }),
  voile: new THREE.MeshBasicMaterial({ color: '#b94a26', transparent: true, opacity: 0.13, depthWrite: false }),
  ombre: new THREE.MeshBasicMaterial({ color: '#2a2622', vertexColors: true, transparent: true, depthWrite: false })
};

/* ---------- petits outils de géométrie ---------- */
class Faces {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = null; }

  tri(a, b, c, n, ua, ub, uc) {
    const x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const suite = x * n[0] + y * n[1] + z * n[2] >= 0 ? [[a, ua], [b, ub], [c, uc]] : [[a, ua], [c, uc], [b, ub]];
    for (const [q, uv] of suite) {
      this.p.push(q[0], q[1], q[2]);
      this.n.push(n[0], n[1], n[2]);
      this.u.push(uv[0], uv[1]);
    }
  }

  quad(a, b, c, d, n, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) {
    this.tri(a, b, c, n, ua, ub, uc);
    this.tri(a, c, d, n, ua, uc, ud);
  }

  mesh(matiere) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    if (this.c) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4));
    return new THREE.Mesh(g, matiere);
  }
}

/** Point sur un mur : a = le long du mur, h = hauteur, d = coordonnée perpendiculaire. */
const surMur = (horiz, a, h, d) => (horiz ? [a, h, d] : [d, h, a]);
const normale = (horiz, s) => (horiz ? [0, 0, s] : [s, 0, 0]);

function sol(f, r, y, haut = 1) {
  f.quad([r.x0, y, r.y0], [r.x1, y, r.y0], [r.x1, y, r.y1], [r.x0, y, r.y1], [0, haut, 0],
    [r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]);
}

function boite(groupe, matiere, x0, x1, y0, y1, z0, z1) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  const m = new THREE.Mesh(g, matiere);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  groupe.add(m);
  return m;
}
/** Boîte exprimée dans le repère d'un mur. */
function boiteMur(groupe, matiere, horiz, a0, a1, h0, h1, d0, d1) {
  return horiz
    ? boite(groupe, matiere, a0, a1, h0, h1, d0, d1)
    : boite(groupe, matiere, d0, d1, h0, h1, a0, a1);
}

const PAS_ARC = 14;
function arc(t) {
  const large = t.a1 - t.a0;
  const r = Math.min(large / 2, t.haut - 0.4);
  const naissance = t.haut - r;
  const pts = [];
  for (let i = 0; i <= PAS_ARC; i += 1) {
    const k = Math.PI * (1 - i / PAS_ARC);
    pts.push([(t.a0 + t.a1) / 2 + Math.cos(k) * large / 2, naissance + Math.sin(k) * r]);
  }
  return { pts, naissance };
}

/** Face de mur percée de ses ouvertures. */
function faceMur(f, horiz, a0, a1, e, H, d, s, trous) {
  const n = normale(horiz, s);
  const rect = (u0, u1, v0, v1) => {
    if (u1 - u0 < 0.001 || v1 - v0 < 0.001) return;
    f.quad(surMur(horiz, u0, e + v0, d), surMur(horiz, u1, e + v0, d), surMur(horiz, u1, e + v1, d), surMur(horiz, u0, e + v1, d),
      n, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  };
  const tries = trous
    .map((t) => ({ ...t, a0: Math.max(t.a0, a0), a1: Math.min(t.a1, a1) }))
    .filter((t) => t.a1 - t.a0 > 0.01)
    .sort((p, q) => p.a0 - q.a0);
  let curseur = a0;
  for (const t of tries) {
    if (t.a0 < curseur) t.a0 = curseur;
    if (t.a1 <= t.a0) continue;
    rect(curseur, t.a0, 0, H);
    rect(t.a0, t.a1, 0, t.allege);
    if (t.ouverture.type === 'arche') {
      const { pts } = arc(t);
      for (let i = 0; i < pts.length - 1; i += 1) {
        const [p, q] = [pts[i], pts[i + 1]];
        f.quad(surMur(horiz, p[0], e + p[1], d), surMur(horiz, q[0], e + q[1], d), surMur(horiz, q[0], e + H, d), surMur(horiz, p[0], e + H, d),
          n, p, q, [q[0], H], [p[0], H]);
      }
    } else rect(t.a0, t.a1, t.haut, H);
    curseur = t.a1;
  }
  rect(curseur, a1, 0, H);
}

/** Tableau de l'ouverture : l'épaisseur du mur, visible dans le passage. */
function tableau(f, fSol, t, e, d0, d1) {
  const h = t.horiz;
  const P = (a, v, d) => surMur(h, a, e + v, d);
  const axeA = h ? [1, 0, 0] : [0, 0, 1];
  const moins = axeA.map((v) => -v);
  const { pts, naissance } = t.ouverture.type === 'arche' ? arc(t) : { pts: null, naissance: t.haut };
  f.quad(P(t.a0, t.allege, d0), P(t.a0, t.allege, d1), P(t.a0, naissance, d1), P(t.a0, naissance, d0), axeA);
  f.quad(P(t.a1, t.allege, d0), P(t.a1, t.allege, d1), P(t.a1, naissance, d1), P(t.a1, naissance, d0), moins);
  if (pts) {
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [p, q] = [pts[i], pts[i + 1]];
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const n = h ? [dy, -dx, 0] : [0, -dx, dy];
      f.quad(P(p[0], p[1], d0), P(q[0], q[1], d0), P(q[0], q[1], d1), P(p[0], p[1], d1), n);
    }
  } else {
    f.quad(P(t.a0, t.haut, d0), P(t.a1, t.haut, d0), P(t.a1, t.haut, d1), P(t.a0, t.haut, d1), [0, -1, 0]);
  }
  const cible = t.allege > 0 ? f : fSol;
  const [q0, q1] = [P(t.a0, t.allege, d0), P(t.a1, t.allege, d1)];
  sol(cible, { x0: Math.min(q0[0], q1[0]), x1: Math.max(q0[0], q1[0]), y0: Math.min(q0[2], q1[2]), y1: Math.max(q0[2], q1[2]) }, e + t.allege + 0.001);
}

/** Ombre douce au pied des murs. */
function ombrePiece(r, y) {
  const f = new Faces();
  f.c = [];
  const k = Math.min(0.5, (r.x1 - r.x0) * 0.4, (r.y1 - r.y0) * 0.4);
  const A = [[r.x0, y, r.y0], [r.x1, y, r.y0], [r.x1, y, r.y1], [r.x0, y, r.y1]];
  const B = [[r.x0 + k, y, r.y0 + k], [r.x1 - k, y, r.y0 + k], [r.x1 - k, y, r.y1 - k], [r.x0 + k, y, r.y1 - k]];
  const fonce = [1, 1, 1, 0.13];
  const clair = [1, 1, 1, 0];
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    // ordre anti-horaire vu du dessus
    for (const [p, c] of [[A[i], fonce], [B[j], clair], [A[j], fonce], [A[i], fonce], [B[i], clair], [B[j], clair]]) {
      f.p.push(...p);
      f.n.push(0, 1, 0);
      f.u.push(0, 0);
      f.c.push(...c);
    }
  }
  return f.mesh(M.ombre);
}

/* ---------- menuiseries ---------- */
function poignee(groupe, horiz, a, h, d, s) {
  boiteMur(groupe, M.metal, horiz, a - 0.018, a + 0.018, h - 0.09, h + 0.09, d, d + s * 0.012);
  boiteMur(groupe, M.metal, horiz, a - 0.01, a + 0.01, h - 0.01, h + 0.01, d, d + s * 0.05);
}

function cadre(groupe, t, e, matiere, d0, d1, k = 0.05) {
  const y0 = e + t.allege;
  const y1 = e + t.haut;
  boiteMur(groupe, matiere, t.horiz, t.a0, t.a0 + k, y0, y1, d0, d1);
  boiteMur(groupe, matiere, t.horiz, t.a1 - k, t.a1, y0, y1, d0, d1);
  boiteMur(groupe, matiere, t.horiz, t.a0, t.a1, y1 - k, y1, d0, d1);
  if (t.allege > 0) boiteMur(groupe, matiere, t.horiz, t.a0, t.a1, y0, y0 + k, d0, d1);
}

function porteBattante(t, e) {
  const g = new THREE.Group();
  cadre(g, t, e, M.menuiserie, t.c - 0.065, t.c + 0.065, 0.035);
  const largeur = t.a1 - t.a0 - 0.08;
  const haut = t.haut - 0.045;
  const vers = t.ouverture.sens === 'voisin' ? -t.vers : t.vers;
  const auDebut = t.ouverture.gonds !== 'fin';
  const pivot = new THREE.Group();
  const s = auDebut ? 1 : -1;
  const vantail = new THREE.Mesh(new THREE.BoxGeometry(largeur, haut - 0.01, 0.04), M.porte);
  vantail.position.set(s * largeur / 2, (haut + 0.01) / 2, 0);
  pivot.add(vantail);
  for (const cote of [-1, 1]) {
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.012), M.metal);
    plaque.position.set(s * (largeur - 0.06), 1, cote * 0.026);
    const bec = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.018), M.metal);
    bec.position.set(s * (largeur - 0.11), 1.03, cote * 0.06);
    const tige = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.05), M.metal);
    tige.position.set(s * (largeur - 0.06), 1.03, cote * 0.04);
    pivot.add(plaque, bec, tige);
  }
  const a = auDebut ? t.a0 + 0.04 : t.a1 - 0.04;
  const d = t.c + vers * 0.045;
  const angle = 1.45; // porte laissée ouverte
  // direction du vantail fermé : le long du mur ; ouvert : vers la pièce
  if (t.horiz) {
    pivot.position.set(a, e, d);
    pivot.rotation.y = -s * vers * angle;
  } else {
    pivot.position.set(d, e, a);
    pivot.rotation.y = -Math.PI / 2 + s * vers * angle;
  }
  g.add(pivot);
  return g;
}

function menuiserie(t, e) {
  const { type } = t.ouverture;
  const g = new THREE.Group();
  const h = t.horiz;
  const ext = -t.vers;
  const y0 = e + t.allege;
  const y1 = e + t.haut;
  if (type === 'porte') return porteBattante(t, e);
  if (type === 'fenetre' || type === 'portefenetre') {
    const d0 = t.c + ext * 0.0;
    const d1 = t.c + ext * 0.06;
    cadre(g, t, e, M.menuiserie, d0, d1, 0.045);
    const vantaux = t.a1 - t.a0 > 0.75 ? 2 : 1;
    const l = (t.a1 - t.a0 - 0.09) / vantaux;
    for (let i = 0; i < vantaux; i += 1) {
      const a0 = t.a0 + 0.045 + i * l;
      const bas = type === 'portefenetre' ? y0 + 0.4 : y0 + 0.045;
      const v = { ...t, a0, a1: a0 + l, allege: t.allege + (t.allege > 0 ? 0.045 : 0.001), haut: t.haut - 0.045 };
      cadre(g, v, e, M.menuiserie, d0 - ext * 0.015, d1 - ext * 0.015, 0.055);
      if (type === 'portefenetre') boiteMur(g, M.menuiserie, h, a0, a0 + l, y0 + 0.01, bas, d0, d1);
      boiteMur(g, M.vitre, h, a0 + 0.05, a0 + l - 0.05, bas, y1 - 0.1, t.c + ext * 0.025, t.c + ext * 0.03);
    }
    poignee(g, h, vantaux === 2 ? (t.a0 + t.a1) / 2 + 0.03 : t.a1 - 0.075, type === 'portefenetre' ? e + 1 : (y0 + y1) / 2, d0 - ext * 0.015, -ext);
  } else if (type === 'entree') {
    cadre(g, t, e, M.portesombre, t.c - 0.06, t.c + 0.06, 0.05);
    const d = t.c - ext * 0.005;
    boiteMur(g, M.portesombre, h, t.a0 + 0.05, t.a1 - 0.05, y0 + 0.01, y1 - 0.05, d, d + ext * 0.05);
    const l = (t.a1 - t.a0 - 0.3) / 2;
    const v = (t.haut - 0.35) / 4;
    for (let i = 0; i < 2; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        const a = t.a0 + 0.12 + i * (l + 0.06);
        boiteMur(g, M.portesombre, h, a, a + l, y0 + 0.13 + j * v, y0 + 0.07 + (j + 1) * v, d - ext * 0.018, d + ext * 0.068);
      }
    }
    poignee(g, h, t.a1 - 0.1, e + 1, d - ext * 0.018, -ext);
  } else if (type === 'garage') {
    const n = 4;
    const v = (t.haut - 0.02) / n;
    for (let i = 0; i < n; i += 1) {
      boiteMur(g, M.menuiserie, h, t.a0, t.a1, y0 + i * v + 0.012, y0 + (i + 1) * v, t.c + ext * 0.02, t.c + ext * 0.06);
    }
  } else if (type === 'placard') {
    const n = Math.max(2, 2 * Math.round((t.a1 - t.a0) / 0.8));
    cadre(g, t, e, M.menuiserie, t.c - 0.065, t.c + 0.065, 0.045);
    const l = (t.a1 - t.a0 - 0.09) / n;
    const d = t.c + t.vers * 0.03;
    for (let i = 0; i < n; i += 1) {
      const a = t.a0 + 0.045 + i * l;
      boiteMur(g, M.placard, h, a + 0.003, a + l - 0.003, y0 + 0.02, y1 - 0.05, d - 0.012, d + 0.012);
      if (i % 2 === 0) boiteMur(g, M.metal, h, a + l - 0.05, a + l - 0.022, y0 + 0.98, y0 + 1.008, d, d + t.vers * 0.04);
    }
  }
  return g;
}

/* ---------- cheminée ---------- */
function cheminee(projet, niveau, o, e) {
  const piece = niveau.pieces.find((p) => p.id === o.piece);
  const h = horizontal(o.cote);
  const l = ligne(projet, piece, o.cote);
  const s = o.cote === 'N' || o.cote === 'O' ? 1 : -1;
  const d = l.c + s * DEMI;
  const long = Math.min(1.9, l.a1 - l.a0 - 2 * DEMI);
  const min = l.a0 + DEMI + long / 2;
  const max = l.a1 - DEMI - long / 2;
  const centre = Math.min(Math.max(l.a0 + DEMI + o.pos, min), max);
  const sens = o.inverse ? -1 : 1;
  const A = (v) => centre + sens * (v - 0.95) * (long / 1.9);
  const g = new THREE.Group();
  const b = (m, a0, a1, h0, h1, p0, p1) => boiteMur(g, m, h, A(a0), A(a1), e + h0, e + h1, d + s * p0, d + s * p1);
  b(M.pierre, 0, 1.9, 0, 0.3, 0, 0.78);         // socle
  b(M.pierre, 0, 0.55, 0.3, 0.37, 0, 0.82);     // tablette basse
  b(M.pierre, 0.55, 0.67, 0.3, 1.02, 0, 0.62);  // jambage
  b(M.briquette, 0.67, 1.33, 0.3, 0.36, 0, 0.74);
  b(M.noir, 0.67, 1.33, 0.36, 0.92, 0, 0.54);   // insert
  b(M.metal, 0.72, 1.28, 0.42, 0.44, 0.54, 0.56);
  b(M.metal, 0.72, 1.28, 0.86, 0.88, 0.54, 0.56);
  b(M.briquette, 0.67, 1.33, 0.92, 1.02, 0, 0.58);
  b(M.pierre, 1.33, 1.45, 0.3, 1.02, 0, 0.62);
  b(M.pierre, 1.45, 1.85, 0.3, 1.02, 0, 0.1);   // niche
  b(M.pierre, 1.77, 1.88, 0.3, 1.02, 0.1, 0.62);
  b(M.bois, 0.5, 1.9, 1.02, 1.16, 0, 0.74);     // poutre
  const H = niveau.hauteur;
  const f = new Faces();
  const P = (a, v, p) => surMur(h, A(a), e + v, d + s * p);
  const bas = [0.58, 1.84, 0.62];
  const hautT = [0.74, 1.68, 0.44];
  const y = 1.16;
  const nf = normale(h, s);
  const na = h ? [1, 0, 0] : [0, 0, 1];
  f.quad(P(bas[0], y, bas[2]), P(bas[1], y, bas[2]), P(hautT[1], H, hautT[2]), P(hautT[0], H, hautT[2]), nf);
  f.quad(P(bas[0], y, 0), P(bas[0], y, bas[2]), P(hautT[0], H, hautT[2]), P(hautT[0], H, 0), na.map((v) => -v * sens));
  f.quad(P(bas[1], y, 0), P(bas[1], y, bas[2]), P(hautT[1], H, hautT[2]), P(hautT[1], H, 0), na.map((v) => v * sens));
  f.quad(P(hautT[0], H - 0.002, 0), P(hautT[1], H - 0.002, 0), P(hautT[1], H - 0.002, hautT[2]), P(hautT[0], H - 0.002, hautT[2]), [0, 1, 0]);
  g.add(f.mesh(M.mur));
  return g;
}

/* ---------- escalier ---------- */
function escalier(projet, esc) {
  const v = volee(projet, esc);
  if (!v) return null;
  const g = new THREE.Group();
  const amorce = new THREE.Group(); // premières marches, prises dans l'épaisseur du plancher
  const plan = new THREE.Group();
  const e = elevation(projet, v.iBas);
  const pas = v.total / v.n;
  const U = (u) => v.debut + v.s * u;
  const XZ = (u, w) => (v.surY ? [w, U(u)] : [U(u), w]);
  const marche = (u0, u1, k) => {
    const haut = e + v.total - k * pas;
    const bas = u0 < v.retraitBas - 0.01 ? Math.min(e + v.hauteurBas + 0.02, haut - 0.04) : e;
    const [x0, z0] = XZ(u0, v.v0 + 0.01);
    const [x1, z1] = XZ(u1, v.v1 - 0.01);
    const cible = bas > e ? amorce : g;
    boite(cible, M.bois, x0, x1, haut - 0.04, haut, z0, z1);
    boite(cible, M.boisclair, x0, x1, bas, haut - 0.04, z0, z1);
  };
  for (let k = 1; k <= v.marches; k += 1) marche((k - 1) * v.giron, k * v.giron, k);
  const uDroit = v.marches * v.giron;
  if (esc.virage) {
    // quartier tournant : trois marches rayonnantes autour du pivot
    const versDebut = esc.virage === 'O' || esc.virage === 'N';
    const w0 = versDebut ? v.v0 : v.v1;
    const sg = versDebut ? 1 : -1;
    const L = v.large;
    const Lu = v.longueur - uDroit;
    const bord = (t) => (t <= 0.5 ? [L, Lu * t * 2] : [L * (1 - t) * 2, Lu]);
    for (let i = 0; i < 3; i += 1) {
      const t0 = i / 3;
      const t1 = (i + 1) / 3;
      const pts = [[0, 0], bord(t0)];
      if (t0 < 0.5 && t1 > 0.5) pts.push([L, Lu]);
      pts.push(bord(t1));
      const haut = e + v.total - (v.marches + 1 + i) * pas;
      const f = new Faces();
      const P = (p, y) => {
        const [x, z] = XZ(uDroit + p[1], w0 + sg * p[0]);
        return [x, y, z];
      };
      const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
      const C = P(c, haut);
      for (let j = 0; j < pts.length; j += 1) {
        const A = P(pts[j], haut);
        const B = P(pts[(j + 1) % pts.length], haut);
        f.tri(C, A, B, [0, 1, 0], [0, 0], [1, 0], [1, 1]);
        const n = [B[2] - A[2], 0, A[0] - B[0]];
        const m = [(A[0] + B[0]) / 2 - C[0], (A[2] + B[2]) / 2 - C[2]];
        const len = Math.hypot(n[0], n[2]) || 1;
        const q = n[0] * m[0] + n[2] * m[1] >= 0 ? 1 / len : -1 / len;
        f.quad([A[0], e, A[2]], [B[0], e, B[2]], B, A, [n[0] * q, 0, n[2] * q]);
      }
      g.add(f.mesh(M.bois));
      const [a, b] = [P([0, 0], 0), P(bord(t0), 0)];
      ruban(plan, [[a[0], a[2]], [b[0], b[2]]], 0.02, 0);
    }
  }
  // épaisseur du plancher autour de la trémie
  const f = new Faces();
  const y0 = e + v.hauteurBas;
  const y1 = y0 + DALLE;
  const fin = v.longueur;
  const bande = (p, q, n) => f.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], n);
  const nu = v.surY ? [0, 0, v.s] : [v.s, 0, 0];
  const nw = v.surY ? [1, 0, 0] : [0, 0, 1];
  const bout = esc.fin ? fin : v.longueurMax;
  bande(XZ(0, v.v0), XZ(0, v.v1), nu);
  bande(XZ(bout, v.v0), XZ(bout, v.v1), nu.map((k) => -k));
  bande(XZ(0, v.v0), XZ(bout, v.v0), nw);
  bande(XZ(0, v.v1), XZ(bout, v.v1), nw.map((k) => -k));
  // cloison au bout de la volée quand la cage continue derrière
  let masse = null;
  if (esc.fin && v.longueurMax - fin > 0.1) {
    const H = v.total + projet.niveaux[v.iBas + 1].hauteur;
    const [a, b] = [XZ(fin, v.v0), XZ(fin, v.v1)];
    f.quad([a[0], e, a[1]], [b[0], e, b[1]], [b[0], e + H, b[1]], [a[0], e + H, a[1]], nu.map((k) => -k));
    const [c, d] = [XZ(fin + 0.02, v.v0), XZ(fin + 0.02, v.v1)];
    f.quad([c[0], e, c[1]], [d[0], e, d[1]], [d[0], e + H, d[1]], [c[0], e + H, c[1]], nu);
    const [p, q] = [XZ(fin, v.v0), XZ(v.longueurMax, v.v1)];
    masse = { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), y0: Math.min(p[1], q[1]), y1: Math.max(p[1], q[1]) };
  }
  g.add(f.mesh(M.mur));
  // symbole du plan : nez de marches et flèche de montée
  const premiere = Math.ceil((v.retraitBas - 0.01) / v.giron);
  for (let k = premiere; k <= v.marches; k += 1) ruban(plan, [XZ(k * v.giron, v.v0), XZ(k * v.giron, v.v1)], 0.02, 0);
  const mid = (v.v0 + v.v1) / 2;
  const tete = v.retraitBas + 0.12;
  const ref = XZ(tete, mid);
  ruban(plan, [XZ(Math.max(uDroit, 0.6), mid), ref], 0.03, 0.002);
  ruban(plan, [XZ(tete + 0.18, mid - 0.12), ref, XZ(tete + 0.18, mid + 0.12)], 0.03, 0.002);
  return { g, amorce, plan, masse, iBas: v.iBas };
}

/* ---------- symboles du plan ---------- */
function ruban(groupe, pts, large, y, matiere = M.encre) {
  const f = new Faces();
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [a, b] = [pts[i], pts[i + 1]];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * (large / 2);
    const nz = (dx / l) * (large / 2);
    f.quad([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz], [0, 1, 0]);
  }
  groupe.add(f.mesh(matiere));
}

function symbole(groupe, t, y, choisi) {
  const encre = choisi ? M.accent : M.encre;
  const { type } = t.ouverture;
  const h = t.horiz;
  const Q = (a, d) => (h ? [a, d] : [d, a]);
  const dehors = t.voisin ? 0 : -t.vers;
  const d0 = t.c - (dehors < 0 ? FACADE : DEMI);
  const d1 = t.c + (dehors > 0 ? FACADE : DEMI);
  const f = new Faces();
  const [p, q] = [Q(t.a0, d0 - 0.004), Q(t.a1, d1 + 0.004)];
  sol(f, { x0: p[0], x1: q[0], y0: p[1], y1: q[1] }, y);
  groupe.add(f.mesh(M.blanc));
  const yy = y + 0.004;
  const trait = (pts, l = 0.025) => ruban(groupe, pts, l, yy, encre);
  if (type === 'porte' || type === 'entree') {
    const vers = t.ouverture.sens === 'voisin' && t.voisin ? -t.vers : t.vers;
    const debut = t.ouverture.gonds !== 'fin';
    const a = debut ? t.a0 : t.a1;
    const s = debut ? 1 : -1;
    const l = t.a1 - t.a0;
    const d = t.c + vers * DEMI;
    trait([Q(a, d), Q(a, d + vers * l)], 0.045);
    const pts = [];
    for (let i = 0; i <= 14; i += 1) {
      const k = (Math.PI / 2) * (i / 14);
      pts.push(Q(a + s * Math.cos(k) * l, d + vers * Math.sin(k) * l));
    }
    trait(pts, 0.016);
  } else if (type === 'fenetre' || type === 'portefenetre') {
    trait([Q(t.a0, d0), Q(t.a1, d0)]);
    trait([Q(t.a0, d1), Q(t.a1, d1)]);
    trait([Q(t.a0, t.c), Q(t.a1, t.c)], type === 'portefenetre' ? 0.05 : 0.02);
  } else if (type === 'garage' || type === 'placard') {
    trait([Q(t.a0, t.c), Q(t.a1, t.c)], 0.045);
  } else {
    const n = Math.max(3, Math.round((t.a1 - t.a0) / 0.16));
    for (const d of type === 'arche' ? [d0, d1] : []) {
      for (let i = 0; i < n; i += 1) {
        const a = t.a0 + ((i + 0.2) / n) * (t.a1 - t.a0);
        trait([Q(a, d), Q(a + 0.6 * ((t.a1 - t.a0) / n), d)], 0.02);
      }
    }
    if (choisi) trait([Q(t.a0, t.c), Q(t.a1, t.c)], 0.05);
  }
}

/* ---------- assemblage ---------- */
export function construire(projet, selection) {
  const racine = new THREE.Group();
  const niveaux = [];
  const sols = [];
  const cagesHaut = new Set(projet.escaliers.map((x) => x.haut));
  const cagesBas = new Set(projet.escaliers.map((x) => x.bas));

  projet.niveaux.forEach((niveau, i) => {
    const e = elevation(projet, i);
    const H = niveau.hauteur;
    const g = {
      tout: new THREE.Group(), coiffe: new THREE.Group(), enveloppe: new THREE.Group(),
      plan: new THREE.Group(), objets: new THREE.Group(), facades: []
    };
    const trous = niveau.ouvertures.map((o) => resoudre(projet, niveau, o)).filter(Boolean);

    for (const piece of niveau.pieces) {
      const r = net(projet, piece);
      const f = new Faces();
      for (const cote of COTES) {
        const h = horizontal(cote);
        const { c } = ligne(projet, piece, cote);
        const s = cote === 'N' || cote === 'O' ? 1 : -1;
        const [a0, a1] = h ? [r.x0, r.x1] : [r.y0, r.y1];
        const lot = trous.filter((t) => t.horiz === h && Math.abs(t.c - c) < 0.02 && (t.piece === piece || t.voisin === piece));
        faceMur(f, h, a0, a1, e, H, c + s * DEMI, s, lot);
      }
      const m = f.mesh(M.mur);
      m.userData.piece = piece.id;
      g.tout.add(m);
      if (!cagesHaut.has(piece.id)) {
        const fs = new Faces();
        sol(fs, r, e);
        const ms = fs.mesh(M.sol);
        ms.userData.piece = piece.id;
        ms.userData.sol = true;
        ms.userData.niveau = i;
        sols.push(ms);
        g.tout.add(ms, ombrePiece(r, e + 0.003));
      }
      if (!cagesBas.has(piece.id)) {
        const fp = new Faces();
        sol(fp, r, e + H, -1);
        g.tout.add(fp.mesh(M.plafond));
      }
      if (selection.niveau === i && selection.piece === piece.id) {
        const fv = new Faces();
        sol(fv, r, e + 0.008);
        g.tout.add(fv.mesh(M.voile));
        const q = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1], [r.x0, r.y0]];
        ruban(g.tout, q, 0.045, e + 0.012, M.accent);
      }
    }

    // tranches des murs et enveloppe extérieure
    const interieur = new Faces();
    for (const m of murs(projet, niveau)) {
      const d0 = m.dehors < 0 ? m.c - FACADE : m.c - DEMI;
      const d1 = m.dehors > 0 ? m.c + FACADE : m.c + DEMI;
      const f = m.dehors ? new Faces() : interieur;
      const p = m.horiz
        ? { x0: m.a0 - m.e0, x1: m.a1 + m.e1, y0: d0, y1: d1 }
        : { x0: d0, x1: d1, y0: m.a0 - m.e0, y1: m.a1 + m.e1 };
      sol(f, p, e + H);
      if (!m.dehors) continue;
      const coiffe = f.mesh(M.tranche);
      g.coiffe.add(coiffe);
      g.facades.push({ objets: [coiffe], horiz: m.horiz, c: m.c, dehors: m.dehors });
      const fe = new Faces();
      const lot = trous.filter((t) => !t.voisin && t.horiz === m.horiz && Math.abs(t.c - m.c) < 0.02 && t.a0 >= m.a0 - 0.01 && t.a1 <= m.a1 + 0.01);
      const haut = i < projet.niveaux.length - 1 ? H + DALLE : H + 0.12;
      faceMur(fe, m.horiz, m.a0 - m.e0, m.a1 + m.e1, e, haut, m.c + m.dehors * FACADE, m.dehors, lot);
      g.enveloppe.add(fe.mesh(M.facade));
      const pied = new Faces();
      sol(pied, p, e - 0.004);
      g.tout.add(pied.mesh(M.socle));
      const dessus = new Faces();
      sol(dessus, p, e + haut - 0.014); // juste sous le sol de l'étage
      g.enveloppe.add(dessus.mesh(M.toit));
    }
    g.coiffe.add(interieur.mesh(M.tranche));
    const toit = new Faces();
    for (const piece of niveau.pieces) {
      if (!cagesBas.has(piece.id)) sol(toit, brut(projet, piece), e + H + DALLE - 0.012);
    }
    g.enveloppe.add(toit.mesh(M.toit));

    // ouvertures
    const ft = new Faces();
    const fs = new Faces();
    for (const t of trous) {
      const dehors = t.voisin ? 0 : -t.vers;
      tableau(ft, fs, t, e, t.c - (dehors < 0 ? FACADE : DEMI), t.c + (dehors > 0 ? FACADE : DEMI));
      const m = menuiserie(t, e);
      g.objets.add(m);
      if (dehors) g.facades.push({ objets: [m], horiz: t.horiz, c: t.c, dehors });
      symbole(g.plan, t, e + H + 0.02, selection.niveau === i && selection.ouverture === t.ouverture.id);
    }
    if (ft.p.length) g.tout.add(ft.mesh(M.mur));
    if (fs.p.length) g.tout.add(fs.mesh(M.sol));
    for (const o of niveau.objets) g.tout.add(cheminee(projet, niveau, o, e));

    racine.add(g.tout, g.coiffe, g.enveloppe, g.plan, g.objets);
    niveaux.push(g);
  });

  for (const esc of projet.escaliers) {
    const r = escalier(projet, esc);
    if (!r) continue;
    racine.add(r.g);
    niveaux[r.iBas + 1].tout.add(r.amorce);
    for (const i of [r.iBas, r.iBas + 1]) {
      const y = elevation(projet, i) + projet.niveaux[i].hauteur;
      const p = i === r.iBas ? r.plan : r.plan.clone();
      p.position.y = y + 0.02;
      niveaux[i].plan.add(p);
      if (r.masse) {
        const f = new Faces();
        sol(f, r.masse, y - 0.002);
        niveaux[i].coiffe.add(f.mesh(M.tranche));
      }
    }
  }
  return { racine, niveaux, sols };
}

export function detruire(maison) {
  maison.racine.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}

/** Rectangle englobant un niveau ou toute la maison. */
export function emprise(projet, index = null) {
  const r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  projet.niveaux.forEach((n, i) => {
    if (index !== null && i !== index) return;
    for (const p of n.pieces) {
      const b = brut(projet, p);
      r.x0 = Math.min(r.x0, b.x0); r.x1 = Math.max(r.x1, b.x1);
      r.y0 = Math.min(r.y0, b.y0); r.y1 = Math.max(r.y1, b.y1);
    }
  });
  return r;
}
