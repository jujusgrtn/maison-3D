/* Visite filmée : calcule un parcours dans la maison, image par image. */
import { modele } from './catalogue.js?v=18';
import { altitude, demi, position } from './placement.js?v=18';
import { elevation, net, resoudre, tremies, volee } from './plan.js?v=18';

const PAS = 0.12;          // maille de la grille de déplacement
const CADENCE = 30;
const YEUX = 1.6;
export const ALLURES = { lente: 'Lente', normale: 'Normale', rapide: 'Rapide' };
const VITESSES = { lente: [0.7, 26], normale: [1.1, 44], rapide: [1.5, 62] }; // mètres et degrés par seconde
const RAD = Math.PI / 180;
const tourne = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Grille d'un étage : où l'on peut marcher, et ce que cela coûte. */
function grille(projet, i) {
  const n = projet.niveaux[i];
  const pieces = n.pieces.filter((p) => !['escalier', 'placard'].includes(p.type)).map((p) => ({ p, r: net(projet, p) }));
  const [x0, y0] = [Math.min(...pieces.map((q) => q.r.x0)), Math.min(...pieces.map((q) => q.r.y0))];
  const [x1, y1] = [Math.max(...pieces.map((q) => q.r.x1)), Math.max(...pieces.map((q) => q.r.y1))];
  const [L, H] = [Math.ceil((x1 - x0) / PAS) + 1, Math.ceil((y1 - y0) / PAS) + 1];
  const cout = new Float32Array(L * H).fill(Infinity);
  const zone = new Int16Array(L * H).fill(-1);
  const passages = n.ouvertures.filter((o) => ['porte', 'passage', 'arche'].includes(o.type)).map((o) => resoudre(projet, n, o))
    .filter((t) => t && t.voisin && ![t.piece.type, t.voisin.type].some((k) => ['escalier', 'placard'].includes(k)));
  const trous = tremies(projet, i);
  const obstacles = n.meubles.filter((m) => !m.masque && ['sol', 'mur'].includes(modele(m.modele).pose) && !modele(m.modele).tapis).map((m) => {
    const z = altitude(projet, n, m);
    return { p: position(projet, n, m), d: demi(m), haut: z + m.dim[2], bas: z };
  }).filter((o) => o.haut > 0.25 && o.bas < 1.75);
  for (let b = 0; b < H; b += 1) {
    for (let a = 0; a < L; a += 1) {
      const [x, y] = [x0 + a * PAS, y0 + b * PAS];
      const k = b * L + a;
      const dans = pieces.findIndex(({ r }) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1);
      let c = Infinity;
      if (dans >= 0) {
        const { r } = pieces[dans];
        const m = Math.min(x - r.x0, r.x1 - x, y - r.y0, r.y1 - y);
        if (m > 0.2) c = 1 + Math.max(0, 0.5 - m) * 2.4;
        zone[k] = dans;
      }
      for (const t of passages) {
        const [u, d] = t.horiz ? [x, y] : [y, x];
        if (u > t.a0 + 0.14 && u < t.a1 - 0.14 && Math.abs(d - t.c) < 0.42) c = Math.min(c, 1 + Math.abs(u - (t.a0 + t.a1) / 2) * 5);
      }
      if (trous.some((t) => x > t.x0 - 0.16 && x < t.x1 + 0.16 && y > t.y0 - 0.16 && y < t.y1 + 0.16)) c = Infinity;
      if (c < Infinity) {
        for (const o of obstacles) {
          const [dx, dy] = [Math.abs(x - o.p.x) - o.d.x, Math.abs(y - o.p.y) - o.d.y];
          const e = Math.max(dx, dy);
          if (o.haut > 1.3) { if (e < 0.12) { c = Infinity; break; } if (e < 0.35) c += 1.5; } else if (e < 0.08) c += 5; else if (e < 0.2) c += 1;
        }
      }
      cout[k] = c;
    }
  }
  return { x0, y0, L, H, cout, zone, pieces, i };
}
const cellule = (g, x, y) => Math.round((y - g.y0) / PAS) * g.L + Math.round((x - g.x0) / PAS);
const lieu = (g, k) => [g.x0 + (k % g.L) * PAS, g.y0 + Math.floor(k / g.L) * PAS];
/** Cellule praticable la plus proche d'un point. */
function proche(g, x, y) {
  let choix = null;
  for (let k = 0; k < g.cout.length; k += 1) {
    if (g.cout[k] === Infinity) continue;
    const [a, b] = lieu(g, k);
    const d = Math.hypot(a - x, b - y);
    if (!choix || d < choix.d) choix = { d, k };
  }
  return choix ? choix.k : -1;
}

/** Distances depuis une cellule (Dijkstra, tas binaire). */
function explorer(g, depart) {
  const dist = new Float64Array(g.cout.length).fill(Infinity);
  const avant = new Int32Array(g.cout.length).fill(-1);
  const tas = [[0, depart]];
  dist[depart] = 0;
  const pousser = (v) => { let i = tas.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
  const tirer = () => {
    const v = tas[0];
    const f = tas.pop();
    if (tas.length) {
      tas[0] = f;
      let i = 0;
      for (;;) { let m = i; for (const e of [2 * i + 1, 2 * i + 2]) if (e < tas.length && tas[e][0] < tas[m][0]) m = e; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; }
    }
    return v;
  };
  while (tas.length) {
    const [d, k] = tirer();
    if (d > dist[k]) continue;
    const a = k % g.L;
    const b = (k - a) / g.L;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if ((!dx && !dy) || a + dx < 0 || b + dy < 0 || a + dx >= g.L || b + dy >= g.H) continue;
        const v = k + dy * g.L + dx;
        if (g.cout[v] === Infinity || (dx && dy && (g.cout[k + dx] === Infinity || g.cout[k + dy * g.L] === Infinity))) continue;
        const e = d + Math.hypot(dx, dy) * PAS * (g.cout[k] + g.cout[v]) * 0.5;
        if (e < dist[v] - 1e-6) { dist[v] = e; avant[v] = k; pousser([e, v]); }
      }
    }
  }
  return { dist, avant };
}
/** Chemin tendu : on supprime les détours de la grille quand la voie est libre. */
function chemin(g, { avant }, but) {
  const pts = [];
  for (let k = but; k >= 0; k = avant[k]) pts.unshift(k);
  const libre = (a, b) => {
    const [[x0, y0], [x1, y1]] = [lieu(g, a), lieu(g, b)];
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (PAS / 2));
    const max = Math.max(g.cout[a], g.cout[b]) + 0.35;
    for (let i = 1; i < n; i += 1) if (!(g.cout[cellule(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)] <= max)) return false;
    return true;
  };
  const res = [pts[0]];
  for (let i = 0; i < pts.length - 1;) {
    let j = Math.min(pts.length - 1, i + 60);
    while (j > i + 1 && !libre(pts[i], pts[j])) j -= 1;
    res.push(pts[j]);
    i = j;
  }
  return res.map((k) => lieu(g, k));
}

/** Meilleur endroit d'une pièce pour regarder autour de soi. */
function pointDeVue(g, q, dist) {
  const { r } = g.pieces[q];
  const petit = (r.x1 - r.x0) * (r.y1 - r.y0) < 2.8 || Math.min(r.x1 - r.x0, r.y1 - r.y0) < 1.05;
  const [cx, cy] = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  let choix = null;
  for (let k = 0; k < g.cout.length; k += 1) {
    if (g.zone[k] !== q || g.cout[k] === Infinity || dist[k] === Infinity) continue;
    const [x, y] = lieu(g, k);
    const m = Math.min(1.1, x - r.x0, r.x1 - x, y - r.y0, r.y1 - y);
    const note = petit ? -dist[k] : m * 1.2 - Math.hypot(x - cx, y - cy) * 0.35 - (g.cout[k] - 1) * 0.22;
    if (!choix || note > choix.note) choix = { note, k };
  }
  return choix ? { k: choix.k, petit } : null;
}

/** Parcours complet. « quoi » : maison, etage ou piece. Renvoie { images, duree }. */
export function parcours(projet, { quoi = 'maison', niveau = 0, piece = null, allure = 'normale' }) {
  const [vitesse, tour] = VITESSES[allure] || VITESSES.normale;
  const brut = []; // { x, y, z, cap, site, niveau, piece, noir }
  let etape = 0;
  let cap = null;
  const noter = (x, y, z, c, site, i, nom, noir = 0) => { brut.push({ x, y, z, cap: c, site, niveau: i, piece: nom, noir, etape }); cap = c; };
  const yeux = (i) => elevation(projet, i) + Math.min(YEUX, projet.niveaux[i].hauteur - 0.2);
  const nomDe = (g, x, y, defaut) => { const q = g.pieces.find(({ r }) => x > r.x0 - 0.06 && x < r.x1 + 0.06 && y > r.y0 - 0.06 && y < r.y1 + 0.06); return q ? q.p.id : defaut; };

  /** Marche le long d'une ligne brisée ; hauteur et nom viennent de fonctions du point. */
  const marcher = (pts, i, v, z, nom, site = -0.06) => {
    const longs = [0];
    for (let k = 1; k < pts.length; k += 1) longs.push(longs[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const total = longs[longs.length - 1];
    if (total < 0.02) return;
    const en = (s) => {
      const t = Math.min(total, Math.max(0, s));
      let k = 1;
      while (k < longs.length - 1 && longs[k] < t) k += 1;
      const u = (t - longs[k - 1]) / Math.max(1e-6, longs[k] - longs[k - 1]);
      return pts[k].map((c, j) => pts[k - 1][j] + (c - pts[k - 1][j]) * u);
    };
    const n = Math.max(2, Math.round((total / v) * CADENCE));
    let c = cap;
    for (let k = 0; k <= n; k += 1) {
      const s = (total * k) / n;
      const p = en(s);
      const a = en(s + 0.7);
      if (Math.hypot(a[0] - p[0], a[1] - p[1]) > 0.15 || c === null) { const b = Math.atan2(-(a[0] - p[0]), -(a[1] - p[1])); c = c === null ? b : c + tourne(b - c); }
      noter(p[0], p[1], z(p), c, site, typeof i === 'function' ? i(p) : i, nom(p));
    }
  };
  /** Tourne sur place, du cap actuel vers « vers », en balayant la pièce. */
  const balayer = (x, y, i, id, petit, vers) => {
    const depart = cap;
    const etapes = [];
    if (petit) {
      etapes.push([depart + 38 * RAD, -0.3], [depart - 38 * RAD, -0.3], [vers === null ? depart : depart + tourne(vers - depart), -0.08]);
    } else {
      const d = vers === null ? 0 : tourne(vers - depart);
      const choix = [d - 4 * Math.PI, d - 2 * Math.PI, d, d + 2 * Math.PI, d + 4 * Math.PI].filter((v) => Math.abs(v) >= 230 * RAD).sort((a, b) => Math.abs(Math.abs(a) - 300 * RAD) - Math.abs(Math.abs(b) - 300 * RAD))[0];
      etapes.push([depart + choix, -0.12]);
    }
    let c = depart;
    for (const [but, site] of etapes) {
      const n = Math.max(6, Math.round((Math.abs(but - c) / (tour * RAD)) * CADENCE));
      const c0 = c;
      for (let k = 1; k <= n; k += 1) { c = c0 + ((but - c0) * k) / n; noter(x, y, yeux(i), c, site, i, id); }
    }
  };
  const pause = (s) => { const d = brut[brut.length - 1]; for (let k = 0; k < s * CADENCE; k += 1) brut.push({ ...d }); };

  /** Tour d'un étage. « entree » : point de départ ; « sortie » : point où finir. */
  const etage = (i, entree, sortie, seule = null) => {
    const g = grille(projet, i);
    if (!g.pieces.length) return;
    const n = projet.niveaux[i];
    let ici = entree ? proche(g, entree[0], entree[1]) : -1;
    if (ici < 0) {
      const porte = n.ouvertures.filter((o) => o.type === 'entree').map((o) => resoudre(projet, n, o)).find((t) => t && t.piece.type === 'entree') || n.ouvertures.filter((o) => o.type === 'entree').map((o) => resoudre(projet, n, o)).find(Boolean);
      if (porte) { const a = (porte.a0 + porte.a1) / 2; const d = porte.c + porte.vers * 0.45; ici = proche(g, ...(porte.horiz ? [a, d] : [d, a])); } else { const { r } = g.pieces[0]; ici = proche(g, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); }
    }
    if (seule) {
      const q = g.pieces.findIndex((v) => v.p.id === seule);
      if (q < 0) return;
      const t = n.ouvertures.map((o) => resoudre(projet, n, o)).find((v) => v && v.voisin && (v.piece.id === seule || v.voisin.id === seule) && ['porte', 'arche', 'passage'].includes(v.ouverture.type) && ![v.piece.type, v.voisin.type].includes('escalier'));
      if (t) { const a = (t.a0 + t.a1) / 2; ici = proche(g, ...(t.horiz ? [a, t.c] : [t.c, a])); } else ici = proche(g, (g.pieces[q].r.x0 + g.pieces[q].r.x1) / 2, (g.pieces[q].r.y0 + g.pieces[q].r.y1) / 2);
    }
    // on traverse les couloirs sans s'y arrêter
    const reste = new Set(g.pieces.map((_, q) => q).filter((q) => (seule ? g.pieces[q].p.id === seule : g.pieces[q].p.type !== 'couloir')));
    if (!reste.size) reste.add(0);
    const [x0, y0] = lieu(g, ici);
    if (cap === null) {
      // on regarde d'abord vers la pièce
      const q = seule ? g.pieces[[...reste][0]] : g.pieces[Math.max(0, g.zone[ici])];
      cap = Math.atan2(-((q.r.x0 + q.r.x1) / 2 - x0), -((q.r.y0 + q.r.y1) / 2 - y0));
    }
    if (!brut.length || brut[brut.length - 1].niveau !== i) noter(x0, y0, yeux(i), cap, -0.06, i, nomDe(g, x0, y0, g.pieces[0].p.id));
    let attente = null; // on ne tourne qu'une fois connue la suite du trajet
    while (reste.size) {
      const c = explorer(g, ici);
      let choix = null;
      for (const q of reste) {
        const v = pointDeVue(g, q, c.dist);
        if (!v) continue;
        // la pièce où l'on se trouve d'abord, puis la plus proche
        const d = c.dist[v.k] - (g.zone[ici] === q ? 3 : 0);
        if (!choix || d < choix.d) choix = { ...v, q, d };
      }
      if (!choix) break; // pièces sans accès
      reste.delete(choix.q);
      const pts = chemin(g, c, choix.k);
      const [a, b] = [pts[0], pts[Math.min(1, pts.length - 1)]];
      if (attente) attente(Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.05 ? Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) : null);
      etape += 1;
      marcher(pts, i, vitesse, () => yeux(i), (p) => nomDe(g, p[0], p[1], g.pieces[choix.q].p.id));
      ici = choix.k;
      const [vx, vy] = lieu(g, ici);
      const { petit, q } = choix;
      attente = (vers) => balayer(vx, vy, i, g.pieces[q].p.id, petit, vers);
    }
    if (sortie) {
      const c = explorer(g, ici);
      const but = proche(g, sortie[0], sortie[1]);
      if (c.dist[but] < Infinity) {
        const pts = [...chemin(g, c, but), sortie];
        const [a, b] = [pts[0], pts[1]];
        if (attente) attente(Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])));
        marcher(pts, i, vitesse, () => yeux(i), (p) => nomDe(g, p[0], p[1], brut[brut.length - 1].piece));
        return;
      }
    }
    if (attente) attente(null);
  };

  if (quoi === 'piece') etage(niveau, null, null, piece);
  else if (quoi === 'etage') etage(niveau, null, null);
  else {
    let entree = null;
    projet.niveaux.forEach((n, i) => {
      const esc = projet.escaliers.find((e) => n.pieces.some((p) => p.id === e.bas));
      const v = esc && volee(projet, esc);
      let bas = null;
      if (v) {
        // pied de l'escalier : le passage qui y mène
        const t = n.ouvertures.map((o) => resoudre(projet, n, o)).find((q) => q && q.voisin && (q.piece.id === esc.bas || q.voisin.id === esc.bas) && ['porte', 'passage', 'arche'].includes(q.ouverture.type));
        if (t) { const a = (t.a0 + t.a1) / 2; bas = t.horiz ? [a, t.c] : [t.c, a]; }
      }
      etage(i, entree, bas);
      entree = null;
      if (!v || i + 1 >= projet.niveaux.length) return;
      const w = (v.v0 + v.v1) / 2;
      const XY = (u) => (v.surY ? [w, v.debut + v.s * u] : [v.debut + v.s * u, w]);
      const sol = elevation(projet, i);
      const haut = elevation(projet, i + 1);
      const [y0, y1] = [yeux(i) - sol, yeux(i + 1) - haut];
      const arrivee = XY(-0.55);
      if (bas) {
        const tournant = v.marches * v.giron + (v.longueur - v.marches * v.giron) / 2;
        const pts = [bas, ...(esc.virage ? [XY(tournant)] : [XY(v.longueur)]), XY(tournant * 0.6), XY(0.1), arrivee];
        const u = (p) => ((v.surY ? p[1] : p[0]) - v.debut) * v.s;
        const pied = pts[0];
        const montee = (p) => { const k = 1 - Math.min(1, Math.max(0, u(p) / v.longueur)); const proche2 = Math.hypot(p[0] - pied[0], p[1] - pied[1]) < 0.25 ? 0 : 1; return (haut - sol) * k * proche2; };
        marcher(pts, (p) => (montee(p) > (haut - sol) * 0.55 ? i + 1 : i), vitesse * 0.72, (p) => { const h = montee(p); return sol + h + y0 + ((y1 - y0) * h) / (haut - sol); }, (p) => (montee(p) > (haut - sol) * 0.55 ? esc.haut : esc.bas), 0.06);
      } else {
        // pas d'accès à pied : fondu au noir
        for (let k = 0; k < 12; k += 1) brut[brut.length - 1 - k].noir = 1 - k / 12;
        cap = null;
        const j = brut.length;
        noter(arrivee[0], arrivee[1], yeux(i + 1), v.surY ? (v.s > 0 ? 0 : Math.PI) : (v.s > 0 ? Math.PI / 2 : -Math.PI / 2), -0.06, i + 1, esc.haut);
        brut[j].coupe = true;
        for (let k = 1; k < 12; k += 1) brut.push({ ...brut[j], coupe: false, noir: 1 - k / 12 });
      }
      entree = arrivee;
    });
  }
  if (!brut.length) return { images: [], duree: 0 };
  pause(0.6);
  return { images: adoucir(brut), duree: brut.length / CADENCE };
}

/** Lisse les mouvements : départs, arrêts et virages sans à-coups. */
function adoucir(b) {
  const debut = Array.from({ length: Math.round(CADENCE * 0.8) }, () => ({ ...b[0] }));
  const L = [...debut, ...b];
  const passe = (cles, r) => {
    for (const cle of cles) {
      const v = L.map((q) => q[cle]);
      const somme = new Float64Array(v.length + 1);
      v.forEach((x, i) => { somme[i + 1] = somme[i] + x; });
      // un fondu sépare deux lieux : on ne mélange pas de part et d'autre
      let gauche = 0;
      const bornes = v.map((_, i) => { if (L[i].coupe) gauche = i; return gauche; });
      let droite = v.length - 1;
      for (let i = v.length - 1; i >= 0; i -= 1) {
        const [a, z] = [Math.max(bornes[i], i - r), Math.min(droite, i + r)];
        const m = Math.min(i - a, z - i);
        L[i][cle] = (somme[i + m + 1] - somme[i - m]) / (2 * m + 1);
        if (L[i].coupe) droite = i - 1;
      }
    }
  };
  for (let k = 0; k < 2; k += 1) { passe(['x', 'y', 'z'], 8); passe(['cap', 'site'], 15); }
  return L;
}
export const IMAGES_PAR_SECONDE = CADENCE;
