/* Construction de la maison en 3D à partir du plan.
   Les faces des murs ne sont visibles que depuis l'intérieur : vus de dehors,
   les murs les plus proches s'effacent d'eux-mêmes et laissent voir les pièces. */
import * as THREE from '../vendor/three/three.min.js';
import {
  COTES, DALLE, DEMI, FACADE, brut, elevation, horizontal, ligne, foyer, murs, net, percer, resoudre, tremies, volee
} from './plan.js?v=17';
import { fusionner, geoBoite } from './atelier.js?v=17';
import { matiere, revetement } from './matieres.js?v=17';
import { finiOuverture, finitions, finiCheminee, nbVantaux } from './finitions.js?v=17';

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
  tranche: new THREE.MeshBasicMaterial({ color: '#3a4a47' }),
  facade: mat('#dcd9d1'),
  toit: mat('#cfd3d0'),
  socle: mat('#b9c2bf'),
  menuiserie: mat('#ffffff'),
  metal: mat('#9aa09e'),
  bois: mat('#8a5836'),
  boisclair: mat('#a26a42'),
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

function sol(f, r, y, haut = 1, tourne = false) {
  const uv = (a, b) => (tourne ? [b, a] : [a, b]);
  f.quad([r.x0, y, r.y0], [r.x1, y, r.y0], [r.x1, y, r.y1], [r.x0, y, r.y1], [0, haut, 0],
    uv(r.x0, r.y0), uv(r.x1, r.y0), uv(r.x1, r.y1), uv(r.x0, r.y1));
}

function boite(groupe, matiere, x0, x1, y0, y1, z0, z1) {
  const g = geoBoite(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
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
function tableau(f, fSol, t, e, d0, d1, trous = []) {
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
  const seuil = { x0: Math.min(q0[0], q1[0]), x1: Math.max(q0[0], q1[0]), y0: Math.min(q0[2], q1[2]), y1: Math.max(q0[2], q1[2]) };
  for (const r of percer(seuil, trous)) sol(cible, r, e + t.allege + 0.001);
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
/** Poignée sur un mur : s = côté vers lequel elle dépasse. */
function poignee(groupe, horiz, a, h, d, s, style, m, sens = 1) {
  const b = (a0, a1, h0, h1, p0, p1) => boiteMur(groupe, m, horiz, a0, a1, h0, h1, d + s * p0, d + s * p1);
  if (style === 'bouton') {
    b(a - 0.024, a + 0.024, h - 0.024, h + 0.024, 0, 0.008);
    b(a - 0.01, a + 0.01, h - 0.01, h + 0.01, 0.008, 0.04);
    const g = new THREE.SphereGeometry(0.027, 14, 10);
    const o = new THREE.Mesh(g, m);
    o.position.set(...surMur(horiz, a, h, d + s * 0.05));
    groupe.add(o);
    return;
  }
  if (style === 'plate') {
    b(a - 0.012, a + 0.012, h - 0.17, h + 0.17, 0.028, 0.04);
    for (const k of [-0.12, 0.12]) b(a - 0.008, a + 0.008, h + k - 0.008, h + k + 0.008, 0, 0.03);
    return;
  }
  if (style === 'ronde') b(a - 0.026, a + 0.026, h - 0.026, h + 0.026, 0, 0.008);
  else b(a - 0.018, a + 0.018, h - 0.1, h + 0.1, 0, 0.008);
  b(a - 0.009, a + 0.009, h - 0.009, h + 0.009, 0.008, 0.055);
  b(Math.min(a - sens * 0.009, a + sens * 0.12), Math.max(a - sens * 0.009, a + sens * 0.12), h - 0.009, h + 0.009, 0.042, 0.058);
}

/** Vantail plein ou décoré, dessiné dans le repère du mur entre a0 et a1. */
function vantail(g, horiz, a0, a1, h0, h1, d, ep, modele, m) {
  const b = (x0, x1, y0, y1, e = ep, mt = m) => boiteMur(g, mt, horiz, x0, x1, y0, y1, d - e / 2, d + e / 2);
  const l = a1 - a0;
  const H = h1 - h0;
  const q = Math.min(0.1, l * 0.16);
  const cadreV = (bas = 0.16) => {
    b(a0, a0 + q, h0, h1);
    b(a1 - q, a1, h0, h1);
    b(a0 + q, a1 - q, h1 - q, h1);
    b(a0 + q, a1 - q, h0, h0 + bas);
  };
  if (modele === 'panneaux') {
    b(a0, a1, h0, h1, ep * 0.6);
    cadreV();
    const m0 = h0 + H * 0.42;
    b(a0 + q, a1 - q, m0, m0 + q);
    for (const [y0, y1] of [[h0 + 0.16, m0], [m0 + q, h1 - q]]) b(a0 + q + 0.035, a1 - q - 0.035, y0 + 0.035, y1 - 0.035, ep * 0.86);
  } else if (modele === 'vitree' || modele === 'verriere') {
    const plein = modele === 'vitree';
    cadreV(plein ? 0.14 : 0.09);
    const y0 = plein ? h0 + H * 0.36 : h0 + 0.09;
    if (plein) { b(a0 + q, a1 - q, h0 + 0.14, y0, ep * 0.6); b(a0 + q, a1 - q, y0 - 0.05, y0 + 0.03); }
    b(a0 + q, a1 - q, y0, h1 - q, 0.006, M.vitre);
    b((a0 + a1) / 2 - 0.011, (a0 + a1) / 2 + 0.011, y0, h1 - q, ep * 0.8);
    const n = plein ? 4 : 4;
    for (let i = 1; i < n; i += 1) { const y = y0 + ((h1 - q - y0) * i) / n; b(a0 + q, a1 - q, y - 0.011, y + 0.011, ep * 0.8); }
  } else if (modele === 'cannage') {
    cadreV();
    const m0 = h0 + H * 0.4;
    b(a0 + q, a1 - q, m0, m0 + q);
    b(a0 + q, a1 - q, h0 + 0.16, m0, ep * 0.6);
    b(a0 + q, a1 - q, m0 + q, h1 - q, ep * 0.35, matiere({ m: 'cannage', c: '#d3b283' }));
  } else if (modele === 'lames') {
    const n = Math.max(3, Math.round(l / 0.1));
    b(a0, a1, h0, h1, ep * 0.6);
    for (let i = 0; i < n; i += 1) b(a0 + (l * i) / n + 0.003, a0 + (l * (i + 1)) / n - 0.003, h0, h1);
  } else if (modele === 'miroir') {
    b(a0, a1, h0, h1, ep * 0.8);
    for (const k of [-1, 1]) boiteMur(g, matiere({ m: 'miroir', c: '#dfe7e8' }), horiz, a0 + 0.022, a1 - 0.022, h0 + 0.022, h1 - 0.022, d + k * ep * 0.42 - 0.002, d + k * ep * 0.42 + 0.002);
  } else if (modele === 'persienne') {
    cadreV(0.09);
    b(a0 + q, a1 - q, h0 + H * 0.47, h0 + H * 0.47 + 0.07);
    const n = Math.round((H - 0.2) / 0.045);
    b(a0 + q, a1 - q, h0 + 0.09, h1 - q, ep * 0.2);
    for (let i = 0; i < n; i += 1) { const y = h0 + 0.095 + ((H - 0.1 - q) * i) / n; b(a0 + q, a1 - q, y, y + 0.024, ep * 0.72); }
  } else b(a0, a1, h0, h1);
}
/** Portes de placard. Chaque vantail est un groupe à part, que la visite fait bouger. */
function portesPlacard(t, e, groupe, niveau) {
  const o = t.ouverture;
  const fini = finiOuverture(o);
  const [m, pm] = [matiere(fini.m), matiere(fini.pm)];
  const h = t.horiz;
  const cadreFixe = new THREE.Group();
  cadre(cadreFixe, t, e, M.menuiserie, t.c - 0.065, t.c + 0.065, 0.045);
  const systeme = o.systeme || 'battant';
  const [a0, a1] = [t.a0 + 0.045, t.a1 - 0.045];
  const n = nbVantaux(o, t.a1 - t.a0);
  const l = (a1 - a0) / n;
  const haut = t.haut - 0.05;
  const face = h ? t.vers : -t.vers; // côté de la chambre, dans le repère du vantail
  const base = h ? 0 : -Math.PI / 2;
  const vantaux = [];
  /* Un vantail dessiné de 0 à s × l, charnières en 0 ; poignée au bout libre. */
  const feuille = (s, large, avecPoignee = true, libre = 0.045) => {
    const g = new THREE.Group();
    vantail(g, true, Math.min(0, s * large) + 0.002, Math.max(0, s * large) - 0.002, 0.02, haut, 0, 0.024, fini.modele, m);
    const x = s * (large - libre);
    const barre = (h0, h1, q = 0.007, p = 0.03) => { boiteMur(g, pm, true, x - q, x + q, h0, h1, face * p, face * (p + 0.012)); for (const y of [h0 + 0.02, h1 - 0.03]) boiteMur(g, pm, true, x - q * 0.7, x + q * 0.7, y, y + 0.01, face * 0.01, face * p); };
    if (avecPoignee && fini.poignee !== 'aucune') {
      if (fini.poignee === 'longue') barre(0.55, 1.55, 0.009);
      else if (fini.poignee === 'plate') barre(0.88, 1.2);
      else if (fini.poignee === 'bouton') poignee(g, true, x, 1.02, face * 0.012, face, 'bouton', pm);
      else barre(0.97, 1.1, 0.006, 0.024);
    }
    const f = fusionner(g);
    for (const x2 of f.children) { x2.userData.ouverture = o.id; x2.userData.niveau = niveau; x2.userData.vantail = vantaux.length; }
    return f;
  };
  const poser = (g, a, d) => { if (h) g.position.set(a, e, d); else g.position.set(d, e, a); g.rotation.y = base; groupe.add(g); };
  const d0 = t.c + t.vers * 0.03;
  for (let i = 0; i < n; i += 1) {
    if (systeme === 'coulissant') {
      const p = new THREE.Group();
      p.add(feuille(1, l + (n > 1 ? 0.02 : 0), true, i % 2 ? l - 0.03 : 0.045));
      const a = a0 + i * l - (i ? 0.02 : 0);
      poser(p, a, t.c + t.vers * (i % 2 ? 0.045 : 0.012));
      vantaux.push({ g: p, axe: h ? 'x' : 'z', depart: a, course: (i < n - 1 && i % 2 === 0 ? 1 : -1) * l });
    } else if (systeme === 'pliant') {
      // une paire : le premier vantail tient au montant, le second se replie contre lui
      const s = i < n / 2 ? 1 : -1;
      const p = new THREE.Group();
      p.add(feuille(s, l, false));
      const q = new THREE.Group();
      q.position.x = s * l;
      q.add(feuille(s, l, true, l - 0.05));
      p.add(q);
      const rang = s > 0 ? i / 2 : (n - 2 - i) / 2;
      poser(p, s > 0 ? a0 + rang * 2 * l : a1 - rang * 2 * l, d0);
      vantaux.push({ g: p, base, angle: -s * face * 1.42, second: q, angle2: s * face * 2.76 });
      i += 1;
      if (n === 2) break;
    } else {
      const s = i % 2 ? -1 : 1;
      const p = new THREE.Group();
      p.add(feuille(s, l));
      poser(p, s > 0 ? a0 + i * l : a0 + (i + 1) * l, d0);
      vantaux.push({ g: p, base, angle: -s * face * 1.85 });
    }
  }
  return { fixe: cadreFixe, vantaux: vantaux.map((v, i) => ({ ...v, i, id: o.id, systeme })) };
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
  const fini = finiOuverture(t.ouverture);
  const m = matiere(fini.m);
  cadre(g, t, e, fini.modele === 'verriere' ? m : M.menuiserie, t.c - 0.065, t.c + 0.065, 0.035);
  const largeur = t.a1 - t.a0 - 0.08;
  const haut = t.haut - 0.045;
  const vers = t.ouverture.sens === 'voisin' ? -t.vers : t.vers;
  const auDebut = t.ouverture.gonds !== 'fin';
  const s = auDebut ? 1 : -1;
  const pivot = new THREE.Group();
  vantail(pivot, true, Math.min(0, s * largeur), Math.max(0, s * largeur), 0.01, haut, 0, 0.04, fini.modele, m);
  for (const cote of [-1, 1]) poignee(pivot, true, s * (largeur - 0.05), 1.02, cote * 0.02, cote, fini.poignee, matiere(fini.pm), -s);
  const a = auDebut ? t.a0 + 0.04 : t.a1 - 0.04;
  const d = t.c + vers * 0.045;
  const angle = 1.45; // porte laissée ouverte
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

/** Place des vantaux coulissants le long du mur, fermés ou ouverts. */
function vantauxCoulissants(t) {
  const { coulisse, ouvert, gonds } = t.ouverture;
  const k = 0.045;
  const [a0, a1] = [t.a0 + k, t.a1 - k];
  const n = t.a1 - t.a0 > 0.75 ? 2 : 1;
  const l = n === 2 ? (a1 - a0) / 2 + 0.03 : a1 - a0;
  const fin = gonds === 'fin'; // côté où les vantaux se rangent
  const v = n === 2 ? [[a0, a0 + l], [a1 - l, a1]] : [[a0, a1]];
  if (!ouvert) return { v, l, fin };
  if (coulisse === 'galandage') return { v: v.map((_, i) => (fin ? [a1 - 0.05 - i * 0.02, a1] : [a0, a0 + 0.05 + i * 0.02])), l, fin, range: true };
  return { v: n === 2 ? v.map(() => (fin ? [a1 - l, a1] : [a0, a0 + l])) : v, l, fin };
}
/** Porte-fenêtre ou fenêtre coulissante : deux vantaux vitrés sur deux rails. */
function coulissante(t, e, m, pm) {
  const g = new THREE.Group();
  const h = t.horiz;
  const ext = -t.vers;
  const [y0, y1] = [e + t.allege, e + t.haut];
  const { v, fin, range } = vantauxCoulissants(t);
  const d = (q) => t.c + ext * q;
  cadre(g, t, e, m, d(-0.01), d(0.085), 0.045);
  boiteMur(g, m, h, t.a0, t.a1, y0, y0 + 0.018, d(-0.01), d(0.085));
  if (t.ouverture.coulisse === 'galandage') {
    // fente du mur où disparaissent les vantaux
    const a = fin ? t.a1 - 0.046 : t.a0 + 0.045;
    boiteMur(g, M.encre, h, a, a + 0.001, y0 + 0.018, y1 - 0.045, d(0), d(0.076));
  }
  v.forEach(([a0, a1], i) => {
    const [p0, p1] = i ? [0.042, 0.074] : [0.002, 0.034];
    const q = { ...t, a0, a1, allege: t.allege + 0.018, haut: t.haut - 0.045 };
    if (range) { boiteMur(g, m, h, a0, a1, y0 + 0.018, y1 - 0.045, d(p0), d(p1)); return; }
    cadre(g, q, e, m, d(p0), d(p1), 0.055);
    boiteMur(g, m, h, a0, a1, y0 + 0.018, y0 + 0.09, d(p0), d(p1));
    boiteMur(g, M.vitre, h, a0 + 0.05, a1 - 0.05, y0 + 0.085, y1 - 0.095, d((p0 + p1) / 2 - 0.003), d((p0 + p1) / 2 + 0.003));
  });
  // poignée cuvette sur le vantail intérieur
  const [b0, b1] = v[0];
  const x = range ? (b0 + b1) / 2 : (t.ouverture.ouvert && fin ? b0 + 0.028 : b1 - 0.028);
  const yp = t.allege > 0.3 ? (y0 + y1) / 2 : e + 1.02;
  boiteMur(g, pm, h, x - 0.013, x + 0.013, yp - 0.09, yp + 0.09, d(0.002), d(-0.006));
  return g;
}

function menuiserie(t, e) {
  const { type } = t.ouverture;
  const g = new THREE.Group();
  const h = t.horiz;
  const ext = -t.vers;
  const y0 = e + t.allege;
  const y1 = e + t.haut;
  const fini = finiOuverture(t.ouverture);
  const m = matiere(fini.m);
  const pm = matiere(fini.pm);
  if (type === 'porte') return porteBattante(t, e);
  if (t.ouverture.coulisse) return coulissante(t, e, m, pm);
  if (type === 'fenetre' || type === 'portefenetre') {
    const d0 = t.c;
    const d1 = t.c + ext * 0.06;
    cadre(g, t, e, m, d0, d1, 0.045);
    const vantaux = t.a1 - t.a0 > 0.75 ? 2 : 1;
    const l = (t.a1 - t.a0 - 0.09) / vantaux;
    for (let i = 0; i < vantaux; i += 1) {
      const a0 = t.a0 + 0.045 + i * l;
      const bas = type === 'portefenetre' ? y0 + 0.4 : y0 + 0.045;
      const v = { ...t, a0, a1: a0 + l, allege: t.allege + (t.allege > 0 ? 0.045 : 0.001), haut: t.haut - 0.045 };
      cadre(g, v, e, m, d0 - ext * 0.015, d1 - ext * 0.015, 0.055);
      if (type === 'portefenetre') boiteMur(g, m, h, a0, a0 + l, y0 + 0.01, bas, d0, d1);
      boiteMur(g, M.vitre, h, a0 + 0.05, a0 + l - 0.05, bas, y1 - 0.1, t.c + ext * 0.025, t.c + ext * 0.03);
    }
    poignee(g, h, vantaux === 2 ? (t.a0 + t.a1) / 2 + 0.03 : t.a1 - 0.075, type === 'portefenetre' ? e + 1 : (y0 + y1) / 2, d0 - ext * 0.015, -ext, fini.poignee === 'plate' ? 'bec' : fini.poignee, pm, 1);
  } else if (type === 'entree') {
    cadre(g, t, e, m, t.c - 0.06, t.c + 0.06, 0.05);
    vantail(g, h, t.a0 + 0.05, t.a1 - 0.05, y0 + 0.01, y1 - 0.05, t.c + ext * 0.02, 0.055, fini.modele, m);
    poignee(g, h, t.a1 - 0.1, e + 1, t.c - ext * 0.008, -ext, fini.poignee, pm, -1);
  } else if (type === 'garage') {
    const n = 4;
    const v = (t.haut - 0.02) / n;
    for (let i = 0; i < n; i += 1) {
      boiteMur(g, m, h, t.a0, t.a1, y0 + i * v + 0.012, y0 + (i + 1) * v, t.c + ext * 0.02, t.c + ext * 0.06);
    }
  } else if (type === 'placard') {
    throw new Error('Les portes de placard se construisent avec portesPlacard.');
  }
  return g;
}

/* ---------- plinthes, corniches, interrupteurs ---------- */
function habillage(projet, piece, r, e, H, trousDe, f) {
  const g = new THREE.Group();
  const p = f.plinthe;
  const mp = matiere(p.m);
  for (const cote of COTES) {
    const h = horizontal(cote);
    const { c } = ligne(projet, piece, cote);
    const s = cote === 'N' || cote === 'O' ? 1 : -1;
    const d = c + s * DEMI;
    const [a0, a1] = h ? [r.x0, r.x1] : [r.y0, r.y1];
    const lot = trousDe(cote);
    if (p.style !== 'aucune') {
      let curseur = a0;
      const segment = (u0, u1) => {
        if (u1 - u0 < 0.02) return;
        boiteMur(g, mp, h, u0, u1, e, e + p.h, d, d + s * 0.014);
        if (p.style === 'moulure') { boiteMur(g, mp, h, u0, u1, e, e + p.h * 0.72, d, d + s * 0.021); boiteMur(g, mp, h, u0, u1, e + p.h, e + p.h + 0.008, d, d + s * 0.008); }
      };
      for (const t of lot.filter((q) => q.allege < 0.02).sort((x, y) => x.a0 - y.a0)) { segment(curseur, t.a0); curseur = Math.max(curseur, t.a1); }
      segment(curseur, a1);
    }
    if (f.plafond.corniche) {
      const mc = matiere({ m: 'laque', c: f.plafond.c });
      boiteMur(g, mc, h, a0, a1, e + H - 0.025, e + H, d, d + s * 0.07);
      boiteMur(g, mc, h, a0, a1, e + H - 0.065, e + H - 0.025, d, d + s * 0.035);
    }
    const mi = matiere(f.inter.m);
    for (const t of lot) {
      if (!['porte', 'passage', 'arche', 'entree'].includes(t.ouverture.type)) continue;
      // du côté de la poignée, là où il reste de la place
      const fin = t.ouverture.gonds !== 'fin';
      const essais = fin ? [t.a1 + 0.14, t.a0 - 0.14] : [t.a0 - 0.14, t.a1 + 0.14];
      const a = essais.find((v) => v > a0 + 0.06 && v < a1 - 0.06 && !lot.some((q) => q !== t && v > q.a0 - 0.05 && v < q.a1 + 0.05));
      if (a === undefined) continue;
      const y = e + 1.1;
      if (f.inter.style === 'rond') {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.01, 24), mi);
        if (h) o.rotation.x = Math.PI / 2; else o.rotation.z = Math.PI / 2;
        o.position.set(...surMur(h, a, y, d + s * 0.005));
        g.add(o);
        boiteMur(g, mi, h, a - 0.012, a + 0.012, y - 0.016, y + 0.016, d, d + s * 0.018);
      } else {
        boiteMur(g, mi, h, a - 0.041, a + 0.041, y - 0.041, y + 0.041, d, d + s * 0.009);
        if (f.inter.style === 'levier') boiteMur(g, mi, h, a - 0.005, a + 0.005, y - 0.004, y + 0.022, d, d + s * 0.03);
        else boiteMur(g, mi, h, a - 0.027, a + 0.027, y - 0.027, y + 0.027, d, d + s * 0.013);
      }
    }
  }
  return fusionner(g);
}

/* ---------- cheminée ---------- */
function cheminee(projet, niveau, o, e) {
  const q = foyer(projet, niveau, o);
  const { horiz: h, s, d, A, H } = q;
  const m = Object.fromEntries(Object.entries(finiCheminee(o).mat).map(([k, v]) => [k, matiere(v)]));
  const g = new THREE.Group();
  const b = (mt, a0, a1, h0, h1, p0, p1) => boiteMur(g, mt, h, A(a0), A(a1), e + h0, e + h1, d + s * p0, d + s * p1);
  b(m.corps, 0, 1.9, 0, 0.3, 0, 0.78);         // socle
  b(m.corps, 0, 0.55, 0.3, 0.37, 0, 0.82);     // tablette basse
  b(m.corps, 0.55, 0.67, 0.3, 1.02, 0, 0.62);  // jambage
  b(m.linteau, 0.67, 1.33, 0.3, 0.36, 0, 0.74);
  b(m.insert, 0.67, 1.33, 0.36, 0.92, 0, 0.54);
  b(m.metal, 0.72, 1.28, 0.42, 0.44, 0.54, 0.56);
  b(m.metal, 0.72, 1.28, 0.86, 0.88, 0.54, 0.56);
  b(m.linteau, 0.67, 1.33, 0.92, 1.02, 0, 0.58);
  b(m.corps, 1.33, 1.45, 0.3, 1.02, 0, 0.62);
  b(m.corps, 1.45, 1.85, 0.3, 1.02, 0, 0.1);   // niche
  b(m.corps, 1.77, 1.88, 0.3, 1.02, 0.1, 0.62);
  b(m.poutre, 0.5, 1.9, 1.02, 1.16, 0, 0.74);
  if (q.hotte) {
    const f = new Faces();
    const P = (a, v, p) => surMur(h, a, e + v, d + s * p);
    const { bas: [a0, a1], haut: [c0, c1], p0, p1 } = q.hotte;
    const y = 1.16;
    const na = h ? [1, 0, 0] : [0, 0, 1];
    f.quad(P(a0, y, p0), P(a1, y, p0), P(c1, H, p1), P(c0, H, p1), normale(h, s));
    f.quad(P(a0, y, 0), P(a0, y, p0), P(c0, H, p1), P(c0, H, 0), na.map((v) => -v));
    f.quad(P(a1, y, 0), P(a1, y, p0), P(c1, H, p1), P(c1, H, 0), na);
    f.quad(P(c0, H - 0.002, 0), P(c1, H - 0.002, 0), P(c1, H - 0.002, p1), P(c0, H - 0.002, p1), [0, 1, 0]);
    g.add(f.mesh(m.hotte));
  }
  const tout = fusionner(g);
  for (const x of tout.children) {
    // motifs continus d'un bloc à l'autre, toujours posés à l'horizontale
    const [N, V, U] = [x.geometry.attributes.normal, x.geometry.attributes.position, x.geometry.attributes.uv];
    for (let i = 0; i < V.count; i += 1) {
      const [nx, ny, nz] = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))];
      if (ny > nx && ny > nz) U.setXY(i, h ? V.getX(i) : V.getZ(i), h ? V.getZ(i) : V.getX(i));
      else U.setXY(i, nz > nx ? V.getX(i) : V.getZ(i), V.getY(i) - e);
    }
    x.userData.piece = o.piece;
    x.userData.cheminee = o.id;
  }
  return tout;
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
    // une marche prise dans le plancher s'amincit plutôt que de percer le plafond du dessous
    const dessous = u0 < v.retraitBas - 0.01 && haut > e + v.hauteurBas + 0.012 ? Math.max(haut - 0.04, e + v.hauteurBas + 0.004) : haut - 0.04;
    const bas = u0 < v.retraitBas - 0.01 ? Math.min(e + v.hauteurBas + 0.02, dessous + 0.01) : e;
    const [x0, z0] = XZ(u0, v.v0 + 0.01);
    const [x1, z1] = XZ(u1, v.v1 - 0.01);
    const cible = bas > e ? amorce : g;
    boite(cible, M.bois, x0, x1, dessous, haut, z0, z1);
    if (bas < dessous) boite(cible, M.boisclair, x0, x1, bas, dessous, z0, z1);
  };
  for (let k = 1; k <= v.marches; k += 1) marche((k - 1) * v.giron, k * v.giron, k);
  const uDroit = v.marches * v.giron;
  // là où les premières marches passent sous le plafond du dessous, un coffrage les habille
  const basses = Array.from({ length: v.marches }, (_, k) => k + 1).filter((k) => (k - 1) * v.giron < v.retraitBas - 0.01 && v.total - k * pas <= v.hauteurBas + 0.012);
  if (basses.length) {
    const c = new Faces();
    const y1 = e + v.hauteurBas;
    const y0 = e + v.total - basses[basses.length - 1] * pas - 0.06;
    const u0 = (basses[0] - 1) * v.giron - 0.02;
    const u1 = v.retraitBas;
    const Q = (u, w, y) => { const [x, z] = XZ(u, w); return [x, y, z]; };
    const [a, b] = [v.v0 - 0.02, v.v1 + 0.02];
    const nu0 = v.surY ? [0, 0, -v.s] : [-v.s, 0, 0];
    const nw0 = v.surY ? [1, 0, 0] : [0, 0, 1];
    c.quad(Q(u0, a, y0), Q(u0, b, y0), Q(u1, b, y0), Q(u1, a, y0), [0, -1, 0]);
    c.quad(Q(u0, a, y0), Q(u0, b, y0), Q(u0, b, y1), Q(u0, a, y1), nu0);
    c.quad(Q(u0, a, y0), Q(u1, a, y0), Q(u1, a, y1), Q(u0, a, y1), nw0.map((k) => -k));
    c.quad(Q(u0, b, y0), Q(u1, b, y0), Q(u1, b, y1), Q(u0, b, y1), nw0);
    amorce.add(c.mesh(M.mur));
  }
  // garde-corps de part et d'autre de la partie qui avance dans le couloir
  if (v.avance > 0.2) {
    const h0 = e + v.total;
    for (const w of [v.v0 - 0.035, v.v1 + 0.035]) {
      const poteau = (u, l, y) => { const [x, z] = XZ(u, w); boite(amorce, M.bois, x - l / 2, x + l / 2, h0, h0 + y, z - l / 2, z + l / 2); };
      poteau(0.04, 0.08, 1);
      const n = Math.max(2, Math.round(v.avance / 0.12));
      for (let k = 1; k < n; k += 1) poteau(0.04 + (k * (v.avance - 0.06)) / n, 0.032, 0.9);
      for (const [y0, y1] of [[0.06, 0.1], [0.88, 0.94]]) {
        const [x0, z0] = XZ(0.04, w - 0.025);
        const [x1, z1] = XZ(v.avance - 0.01, w + 0.025);
        boite(amorce, M.bois, x0, x1, h0 + y0, h0 + y1, z0, z1);
      }
    }
  }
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
  const masses = [null, null];
  if (esc.fin) {
    const etages = [[v.resteBas, e, e + v.hauteurBas], [v.resteHaut, e + v.total, e + v.total + projet.niveaux[v.iBas + 1].hauteur]];
    etages.forEach(([reste, bas, haut], n) => {
      if (reste <= 0.1) return;
      // à l'étage, la cloison descend jusqu'au plafond du dessous
      const pied = n ? bas - DALLE : bas;
      for (const [u, sens] of [[fin, -1], [fin + 0.02, 1]]) {
        const [a, b] = [XZ(u, v.v0), XZ(u, v.v1)];
        f.quad([a[0], pied, a[1]], [b[0], pied, b[1]], [b[0], haut, b[1]], [a[0], haut, a[1]], nu.map((k) => k * sens));
      }
      const [p, q] = [XZ(fin, v.v0), XZ(fin + reste, v.v1)];
      masses[n] = { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), y0: Math.min(p[1], q[1]), y1: Math.max(p[1], q[1]) };
    });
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
  return { g, amorce, plan, masses, iBas: v.iBas };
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
  } else if (t.ouverture.coulisse) {
    trait([Q(t.a0, d0), Q(t.a1, d0)]);
    trait([Q(t.a0, d1), Q(t.a1, d1)]);
    const { v, l, fin } = vantauxCoulissants(t);
    if (t.ouverture.coulisse === 'galandage') {
      const bord = fin ? [t.a1, t.a1 + l] : [t.a0 - l, t.a0];
      ruban(groupe, [Q(bord[0], (d0 + d1) / 2), Q(bord[1], (d0 + d1) / 2)], 0.11, yy - 0.002, M.blanc);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) trait([Q(bord[0] + (l * (i + 0.2)) / 5, (d0 + d1) / 2 + s * 0.028), Q(bord[0] + (l * (i + 0.8)) / 5, (d0 + d1) / 2 + s * 0.028)], 0.014);
    }
    const versDehors = dehors || 1;
    v.forEach(([a, b], i) => trait([Q(a, (d0 + d1) / 2 + versDehors * (i ? 0.028 : -0.028)), Q(b, (d0 + d1) / 2 + versDehors * (i ? 0.028 : -0.028))], 0.034));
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

/** Le plafond reçoit peu de lumière directe : on l'éclaircit légèrement. */
const plafonds = new Map();
function plafond(c) {
  if (!plafonds.has(c)) plafonds.set(c, mat(c, { emissive: new THREE.Color(c).multiplyScalar(0.12) }));
  return plafonds.get(c);
}

/* ---------- assemblage ---------- */
export function construire(projet, selection) {
  const racine = new THREE.Group();
  const niveaux = [];
  const sols = [];
  const pans = [];
  const vantaux = [];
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
    const perces = tremies(projet, i);
    const percesDessus = tremies(projet, i + 1);

    for (const piece of niveau.pieces) {
      const r = net(projet, piece);
      const fin = finitions(piece);
      const trousDe = (cote) => {
        const { c } = ligne(projet, piece, cote);
        return trous.filter((t) => t.horiz === horizontal(cote) && Math.abs(t.c - c) < 0.02 && (t.piece === piece || t.voisin === piece));
      };
      for (const cote of COTES) {
        const h = horizontal(cote);
        const { c } = ligne(projet, piece, cote);
        const s = cote === 'N' || cote === 'O' ? 1 : -1;
        const [a0, a1] = h ? [r.x0, r.x1] : [r.y0, r.y1];
        const mt = revetement('mur', fin.murs[cote] || fin.mur);
        // un objet par mur : chacun peut devenir transparent
        const f = new Faces();
        faceMur(f, h, a0, a1, e, H, c + s * DEMI, s, trousDe(cote));
        if (!f.p.length) continue;
        const m = f.mesh(mt);
        m.userData.piece = piece.id;
        m.userData.pan = `${i}/${piece.id}/${cote}`;
        pans.push(m);
        g.tout.add(m);
      }
      if (piece.type !== 'escalier' && piece.type !== 'placard') g.tout.add(habillage(projet, piece, r, e, H, trousDe, fin));
      if (!cagesHaut.has(piece.id)) {
        const fs = new Faces();
        const morceaux = percer(r, perces);
        for (const q of morceaux) sol(fs, q, e, 1, Boolean(fin.sol && fin.sol.r));
        const ms = fs.mesh(fin.sol ? revetement('sol', fin.sol) : M.sol);
        ms.userData.piece = piece.id;
        ms.userData.sol = true;
        ms.userData.niveau = i;
        sols.push(ms);
        g.tout.add(ms);
        if (morceaux.length === 1) g.tout.add(ombrePiece(r, e + 0.003));
      }
      if (!cagesBas.has(piece.id)) {
        const fp = new Faces();
        sol(fp, r, e + H, -1);
        g.tout.add(fp.mesh(plafond(fin.plafond.c)));
      }
      if (selection.niveau === i && selection.piece === piece.id) {
        if (selection.voile) {
          const fv = new Faces();
          sol(fv, r, e + 0.008);
          g.tout.add(fv.mesh(M.voile));
        }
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
      if (!cagesBas.has(piece.id)) for (const q of percer(brut(projet, piece), percesDessus)) sol(toit, q, e + H + DALLE - 0.012);
    }
    g.enveloppe.add(toit.mesh(M.toit));

    // ouvertures
    const lots = new Map();
    const lot = (m) => { if (!lots.has(m)) lots.set(m, new Faces()); return lots.get(m); };
    for (const t of trous) {
      const dehors = t.voisin ? 0 : -t.vers;
      const fin = finitions(t.piece);
      const mur = fin.murs[t.ouverture.cote] || fin.mur;
      tableau(lot(mur.t === 'peinture' ? revetement('mur', mur) : M.mur), lot(fin.sol ? revetement('sol', fin.sol) : M.sol), t, e,
        t.c - (dehors < 0 ? FACADE : DEMI), t.c + (dehors > 0 ? FACADE : DEMI), perces);
      let brutes;
      if (t.ouverture.type === 'placard') {
        const q = portesPlacard(t, e, g.objets, i);
        brutes = q.fixe;
        vantaux.push(...q.vantaux);
      } else brutes = menuiserie(t, e);
      const m = fusionner(brutes);
      for (const x of m.children) { x.userData.ouverture = t.ouverture.id; x.userData.niveau = i; }
      g.objets.add(m);
      if (dehors) g.facades.push({ objets: [m], horiz: t.horiz, c: t.c, dehors });
      symbole(g.plan, t, e + H + 0.02, selection.niveau === i && selection.ouverture === t.ouverture.id);
    }
    for (const [m, f] of lots) if (f.p.length) g.tout.add(f.mesh(m));
    for (const o of niveau.objets) g.tout.add(cheminee(projet, niveau, o, e));

    racine.add(g.tout, g.coiffe, g.enveloppe, g.plan, g.objets);
    niveaux.push(g);
  });

  for (const esc of projet.escaliers) {
    const r = escalier(projet, esc);
    if (!r) continue;
    racine.add(fusionner(r.g));
    niveaux[r.iBas + 1].tout.add(fusionner(r.amorce));
    for (const i of [r.iBas, r.iBas + 1]) {
      const y = elevation(projet, i) + projet.niveaux[i].hauteur;
      const p = i === r.iBas ? r.plan : r.plan.clone();
      p.position.y = y + 0.02;
      niveaux[i].plan.add(p);
      const masse = r.masses[i - r.iBas];
      if (masse) {
        const f = new Faces();
        sol(f, masse, y - 0.002);
        niveaux[i].coiffe.add(f.mesh(M.tranche));
      }
    }
  }
  return { vantaux, racine, niveaux, sols, pans };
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
