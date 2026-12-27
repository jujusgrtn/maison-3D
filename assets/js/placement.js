/* Pose des meubles : murs, voisins, hauteur, recherche d'une place libre.
   La position d'un meuble est mesurée depuis le coin haut gauche de sa pièce. */
import { modele } from './catalogue.js?v=18';
import { brut, foyer, horizontal, ligne, net, resoudre, tremies } from './plan.js?v=18';

const RAD = Math.PI / 180;
export const ROT = { N: 0, S: 180, O: 90, E: -90 };
const COTES = ['N', 'E', 'S', 'O'];
const AIMANT = 0.09;

/** Limites d'une dimension, en mètres : assez larges pour un meuble sur mesure. */
export function bornesTaille(mod, i) {
  return [Math.max(0.005, mod.dim[i] * 0.35), Math.max(mod.dim[i] * 2.6, 0.3)];
}

export function pieceDe(niveau, m) { return niveau.pieces.find((p) => p.id === m.piece); }

/** Demi-encombrement au sol, une fois le meuble tourné. */
export function demi(m) {
  const c = Math.abs(Math.cos(m.rot * RAD));
  const s = Math.abs(Math.sin(m.rot * RAD));
  return { x: (c * m.dim[0] + s * m.dim[1]) / 2, y: (s * m.dim[0] + c * m.dim[1]) / 2 };
}

/** Position dans la maison, bornée à la pièce. */
export function position(projet, niveau, m) {
  const r = net(projet, pieceDe(niveau, m));
  const d = demi(m);
  const borne = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(Math.max(v, a), b));
  return { x: borne(r.x0 + m.x, r.x0 + d.x, r.x1 - d.x), y: borne(r.y0 + m.y, r.y0 + d.y, r.y1 - d.y) };
}
function poser(projet, niveau, m, x, y) {
  const r = net(projet, pieceDe(niveau, m));
  m.x = Math.round((x - r.x0) * 1000) / 1000;
  m.y = Math.round((y - r.y0) * 1000) / 1000;
  const p = position(projet, niveau, m);
  m.x = Math.round((p.x - r.x0) * 1000) / 1000;
  m.y = Math.round((p.y - r.y0) * 1000) / 1000;
}

const rectangle = (projet, niveau, m) => {
  const p = position(projet, niveau, m);
  const d = demi(m);
  return { x0: p.x - d.x, x1: p.x + d.x, y0: p.y - d.y, y1: p.y + d.y };
};

/** Dessus de cheminée sous un point : hauteur et profondeur disponible devant la hotte. */
function surCheminee(projet, niveau, idPiece, x, y) {
  for (const o of niveau.objets) {
    if (o.piece !== idPiece) continue;
    const q = foyer(projet, niveau, o);
    const [a, p] = q.horiz ? [x, (y - q.d) * q.s] : [y, (x - q.d) * q.s];
    const dans = (z) => a >= z.a[0] - 0.02 && a <= z.a[1] + 0.02 && p >= -0.01 && p <= z.p + 0.02;
    const face = q.hotte && a > q.hotte.bas[0] - 0.02 && a < q.hotte.bas[1] + 0.02 ? q.hotte.p0 : 0;
    if (dans(q.poutre)) return { q, a, p, z: q.poutre, face };
    if (dans(q.tablette)) return { q, a, p, z: q.tablette, face: 0 };
  }
  return null;
}
/** Cadre accroché sur la hotte : de combien il avance et s'incline. */
export function surHotte(projet, niveau, m) {
  if (modele(m.modele).pose !== 'mur' || modele(m.modele).rideau) return null;
  const cote = coteDe(m);
  for (const o of niveau.objets) {
    if (o.piece !== m.piece || o.cote !== cote) continue;
    const q = foyer(projet, niveau, o);
    if (!q.hotte) continue;
    const p = position(projet, niveau, m);
    const a = q.horiz ? p.x : p.y;
    const z = altitude(projet, niveau, m);
    if (z < 1.1 || a < q.hotte.bas[0] || a > q.hotte.bas[1]) continue;
    const pente = (q.hotte.p0 - q.hotte.p1) / (q.H - 1.16);
    const avance = q.hotte.p0 - pente * Math.max(0, z - 1.16) + 0.002;
    return { dx: q.horiz ? 0 : q.s * avance, dy: q.horiz ? q.s * avance : 0, angle: -Math.atan(pente) };
  }
  return null;
}

/** Vrai si l'on peut poser un autre meuble sur celui-ci. */
export function porteur(mod, m) { return mod.pose === 'sol' && !mod.tapis && mod.type !== 'Véhicule' && (Boolean(mod.support) || m.dim[2] <= 1.5); }
/** Angle entier, attiré par les huitièmes de tour. */
export function aimanterAngle(r) {
  const n = ((Math.round(r) % 360) + 360) % 360;
  const pres = Math.round(n / 45) * 45;
  return Math.abs(n - pres) <= 4 ? pres % 360 : n;
}

/** Hauteur du bas du meuble au-dessus du sol. « vus » évite de tourner en rond entre deux meubles empilés. */
export function altitude(projet, niveau, m, vus = []) {
  const mod = modele(m.modele);
  const H = niveau.hauteur;
  if (mod.pose === 'plafond' || mod.auPlafond) return H - m.dim[2];
  if (typeof m.z === 'number') return Math.max(0, Math.min(m.z, H - Math.min(m.dim[2], H)));
  if (mod.pose === 'mur') return Math.max(0, Math.min(mod.z, H - m.dim[2]));
  if (mod.pose !== 'dessus' && !m.sur) return 0;
  const p = position(projet, niveau, m);
  const foyerIci = surCheminee(projet, niveau, m.piece, p.x, p.y);
  let haut = foyerIci ? foyerIci.z.y : 0;
  for (const s of niveau.meubles) {
    const ms = modele(s.modele);
    if (s.id === m.id || vus.includes(s.id) || s.piece !== m.piece || !(ms.support || (m.sur && porteur(ms, s)))) continue;
    // point ramené dans le repère du support, pour gérer les meubles tournés
    const q = position(projet, niveau, s);
    const a = s.rot * RAD;
    const dx = p.x - q.x;
    const dy = p.y - q.y;
    const u = dx * Math.cos(a) - dy * Math.sin(a);
    const v = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(u) > s.dim[0] / 2 + 0.01 || Math.abs(v) > s.dim[1] / 2 + 0.01) continue;
    const base = ms.pose === 'mur' || s.sur || typeof s.z === 'number' ? altitude(projet, niveau, s, [...vus, m.id]) : 0;
    const plateau = typeof ms.support !== 'number' ? s.dim[2] : ms.support * (s.dim[2] / ms.dim[2]);
    haut = Math.max(haut, base + plateau);
  }
  return Math.max(0, Math.min(haut, H - (m.sur ? m.dim[2] : 0.05)));
}

export function pieceSous(projet, niveau, x, y) {
  return niveau.pieces.find((p) => {
    const r = brut(projet, p);
    return p.type !== 'escalier' && x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  });
}

function coteProche(projet, piece, x, y) {
  const r = net(projet, piece);
  const d = { N: y - r.y0, S: r.y1 - y, O: x - r.x0, E: r.x1 - x };
  return COTES.reduce((a, b) => (d[b] < d[a] ? b : a));
}
function distanceCote(projet, piece, cote, x, y) {
  const r = net(projet, piece);
  return { N: y - r.y0, S: r.y1 - y, O: x - r.x0, E: r.x1 - x }[cote];
}
function plaquer(projet, niveau, m, cote, a) {
  const piece = pieceDe(niveau, m);
  const r = net(projet, piece);
  m.rot = ROT[cote];
  const d = m.dim[1] / 2;
  if (horizontal(cote)) poser(projet, niveau, m, a, cote === 'N' ? r.y0 + d : r.y1 - d);
  else poser(projet, niveau, m, cote === 'O' ? r.x0 + d : r.x1 - d, a);
}

function interval(projet, niveau, m) {
  const z = altitude(projet, niveau, m);
  return [z, z + m.dim[2]];
}

/** Pose un meuble sur le meilleur support de la pièce. Renvoie ce support, ou null s'il n'y en a pas. */
export function poserSur(projet, niveau, m) {
  const p = position(projet, niveau, m);
  const portes = new Set(poses(projet, niveau, m).map((e) => e.id));
  let choix = null;
  for (const s of niveau.meubles) {
    const ms = modele(s.modele);
    if (s.id === m.id || s.piece !== m.piece || portes.has(s.id) || !porteur(ms, s)) continue;
    const q = position(projet, niveau, s);
    // de préférence assez large, proche, et fait pour cela
    const manque = Math.max(0, m.dim[0] - s.dim[0] - 0.06) + Math.max(0, m.dim[1] - s.dim[1] - 0.1);
    const note = Math.hypot(q.x - p.x, q.y - p.y) + manque * 6 + (ms.type === 'Socle' ? -1.5 : 0) + (ms.support ? 0 : 1);
    if (manque < 0.45 && (!choix || note < choix.note)) choix = { note, s, q };
  }
  if (!choix) return null;
  m.sur = true;
  delete m.z;
  m.rot = choix.s.rot;
  poser(projet, niveau, m, choix.q.x, choix.q.y);
  return choix.s;
}

const COINS = [['N', 0, 0], ['E', 1, 0], ['S', 1, 1], ['O', 0, 1]];
/** Cale un meuble d'angle dans un coin de sa pièce (0 à 3, dans le sens des aiguilles). */
function caler(projet, niveau, m, i) {
  const r = net(projet, pieceDe(niveau, m));
  const [cote, x, y] = COINS[i];
  m.rot = ROT[cote];
  poser(projet, niveau, m, x ? r.x1 : r.x0, y ? r.y1 : r.y0);
}

/** Déplace un meuble vers un point de la maison, avec aimantation. */
export function amener(projet, niveau, m, x, y) {
  const mod = modele(m.modele);
  const sous = pieceSous(projet, niveau, x, y);
  if (sous) m.piece = sous.id;
  const piece = pieceDe(niveau, m);
  if (mod.pose === 'mur') {
    const cote = coteProche(projet, piece, x, y);
    let a = horizontal(cote) ? x : y;
    if (mod.rideau) {
      // les rideaux se centrent sur la fenêtre la plus proche
      for (const o of niveau.ouvertures) {
        const t = resoudre(projet, niveau, o);
        if (!t || t.voisin || t.piece !== piece || o.cote !== cote) continue;
        if (Math.abs((t.a0 + t.a1) / 2 - a) < 0.3) a = (t.a0 + t.a1) / 2;
      }
    }
    plaquer(projet, niveau, m, cote, a);
  } else if (mod.coin && !m.libre && coinProche(projet, piece, m, x, y) >= 0) {
    caler(projet, niveau, m, coinProche(projet, piece, m, x, y));
    return;
  } else {
    if (mod.adosse && !m.libre) {
      const cote = coteProche(projet, piece, x, y);
      if (distanceCote(projet, piece, cote, x, y) < m.dim[1] / 2 + 0.3) m.rot = ROT[cote];
    }
    poser(projet, niveau, m, x, y);
    // contre les murs
    const r = net(projet, piece);
    const d = demi(m);
    if (mod.pose === 'sol' && !mod.tapis) {
      const p = position(projet, niveau, m);
      let [px, py] = [p.x, p.y];
      if (p.x - d.x - r.x0 < AIMANT) px = r.x0 + d.x;
      if (r.x1 - p.x - d.x < AIMANT) px = r.x1 - d.x;
      if (p.y - d.y - r.y0 < AIMANT) py = r.y0 + d.y;
      if (r.y1 - p.y - d.y < AIMANT) py = r.y1 - d.y;
      poser(projet, niveau, m, px, py);
    }
  }
  if (mod.pose === 'dessus') {
    // sur la poutre de la cheminée, l'objet se range devant la hotte
    const p = position(projet, niveau, m);
    const f = surCheminee(projet, niveau, m.piece, p.x, p.y);
    if (f) {
      if (mod.adosse && !m.libre) m.rot = ROT[f.q.cote];
      const d = demi(m);
      const [large, fond] = f.q.horiz ? [d.x, d.y] : [d.y, d.x];
      const v = Math.min(Math.max(f.p, f.face + fond), Math.max(f.face + fond, f.z.p - fond));
      const a = Math.min(Math.max(f.a, f.z.a[0] + Math.min(large, 0.1)), f.z.a[1] - Math.min(large, 0.1));
      const c = f.q.d + f.q.s * v;
      if (f.q.horiz) poser(projet, niveau, m, a, c); else poser(projet, niveau, m, c, a);
    }
  }
  if (mod.pose === 'plafond' || mod.pose === 'dessus' || mod.tapis) return;
  // contre les voisins
  const a = rectangle(projet, niveau, m);
  const za = interval(projet, niveau, m);
  let [dx, dy] = [0, 0];
  for (const v of niveau.meubles) {
    if (v.id === m.id || v.piece !== m.piece) continue;
    const mv = modele(v.modele);
    if (mv.tapis || mv.pose === 'dessus' || mv.pose === 'plafond' || mv.rideau) continue;
    const zb = interval(projet, niveau, v);
    if (Math.min(za[1], zb[1]) - Math.max(za[0], zb[0]) < 0.02) continue;
    const b = rectangle(projet, niveau, v);
    if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.05) {
      for (const e of [b.x0 - a.x1, b.x1 - a.x0]) if (Math.abs(e) < AIMANT && !dx) dx = e;
    }
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.05) {
      for (const e of [b.y0 - a.y1, b.y1 - a.y0]) if (Math.abs(e) < AIMANT && !dy) dy = e;
    }
  }
  if (mod.pose === 'mur') { if (horizontal(coteDe(m))) dy = 0; else dx = 0; }
  if (dx || dy) {
    const p = position(projet, niveau, m);
    poser(projet, niveau, m, p.x + dx, p.y + dy);
  }
}
/** Coin de pièce visé par un meuble d'angle, ou -1. */
function coinProche(projet, piece, m, x, y) {
  const r = net(projet, piece);
  const d = COINS.map(([, i, j]) => Math.max(Math.abs(x - (i ? r.x1 : r.x0)), Math.abs(y - (j ? r.y1 : r.y0))));
  const i = d.indexOf(Math.min(...d));
  return d[i] < Math.max(m.dim[0], m.dim[1]) / 2 + 0.35 ? i : -1;
}
export function coteDe(m) {
  const r = ((Math.round(m.rot) % 360) + 360) % 360;
  return { 0: 'N', 180: 'S', 90: 'O', 270: 'E' }[r] || 'N';
}

/** Objets posés sur un meuble : ils le suivent. */
export function poses(projet, niveau, m) {
  const mod = modele(m.modele);
  const porte = porteur(mod, m);
  if (!mod.support && !porte) return [];
  const p = position(projet, niveau, m);
  const a = m.rot * RAD;
  return niveau.meubles.filter((e) => {
    if (e.id === m.id || e.piece !== m.piece || typeof e.z === 'number' || !(e.sur ? porte : mod.support && modele(e.modele).pose === 'dessus')) return false;
    const q = position(projet, niveau, e);
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) <= m.dim[0] / 2 + 0.01 && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= m.dim[1] / 2 + 0.01;
  });
}
/** Mémorise où sont posés les objets, pour les replacer après un mouvement du support. */
export function attacher(projet, niveau, m) {
  const p = position(projet, niveau, m);
  const a = m.rot * RAD;
  return poses(projet, niveau, m).map((e) => {
    const q = position(projet, niveau, e);
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    return { id: e.id, u: dx * Math.cos(a) - dy * Math.sin(a), v: dx * Math.sin(a) + dy * Math.cos(a), r: e.rot - m.rot };
  });
}
export function suivre(projet, niveau, m, liens) {
  const p = position(projet, niveau, m);
  const a = m.rot * RAD;
  for (const l of liens) {
    const e = niveau.meubles.find((q) => q.id === l.id);
    if (!e) continue;
    e.piece = m.piece;
    e.rot = m.rot + l.r;
    poser(projet, niveau, e, p.x + l.u * Math.cos(a) + l.v * Math.sin(a), p.y - l.u * Math.sin(a) + l.v * Math.cos(a));
  }
}

function gene(projet, niveau, m) {
  const mod = modele(m.modele);
  const a = rectangle(projet, niveau, m);
  const za = interval(projet, niveau, m);
  const aire = (b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) - 0.005) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) - 0.005);
  let total = 0;
  for (const v of niveau.meubles) {
    if (v.id === m.id || v.piece !== m.piece) continue;
    const mv = modele(v.modele);
    if (Boolean(mv.tapis) !== Boolean(mod.tapis)) continue;
    const zb = interval(projet, niveau, v);
    if (!mod.tapis && Math.min(za[1], zb[1]) - Math.max(za[0], zb[0]) < 0.01) continue;
    total += aire(rectangle(projet, niveau, v)) * 4;
  }
  if (mod.tapis || mod.rideau || mod.pose === 'plafond' || mod.pose === 'dessus') return total;
  const piece = pieceDe(niveau, m);
  for (const t of tremies(projet, projet.niveaux.indexOf(niveau))) total += aire(t) * 6;
  for (const o of niveau.ouvertures) {
    const t = resoudre(projet, niveau, o);
    if (!t || (t.piece !== piece && t.voisin !== piece)) continue;
    const passage = !['fenetre'].includes(o.type);
    if (za[0] > t.haut || za[1] < t.allege + 0.03) continue;
    const prof = passage && mod.pose !== 'mur' ? 0.75 : 0.12;
    const [u0, u1] = [t.a0 + 0.05, t.a1 - 0.05];
    const b = t.horiz ? { x0: u0, x1: u1, y0: t.c - prof, y1: t.c + prof } : { x0: t.c - prof, x1: t.c + prof, y0: u0, y1: u1 };
    total += aire(b) * 6;
  }
  for (const f of niveau.objets) {
    // un cadre peut s'accrocher sur la hotte
    if (f.piece !== piece.id || (mod.pose === 'mur' && za[0] >= 1.16)) continue;
    const l = ligne(projet, piece, f.cote);
    const s = f.cote === 'N' || f.cote === 'O' ? 1 : -1;
    const u = Math.min(Math.max(l.a0 + f.pos, l.a0 + 0.95), l.a1 - 0.95);
    const b = horizontal(f.cote) ? { x0: u - 0.95, x1: u + 0.95, y0: Math.min(l.c, l.c + s * 1), y1: Math.max(l.c, l.c + s * 1) } : { x0: Math.min(l.c, l.c + s * 1), x1: Math.max(l.c, l.c + s * 1), y0: u - 0.95, y1: u + 0.95 };
    total += aire(b) * 6;
  }
  return total;
}

/* Associations courantes : où l'on pose d'habitude tel meuble par rapport à tel autre. */
const PRES_DE = {
  'Télévision': ['mur', ['Meuble TV']],
  Miroir: ['mur', ['Meuble vasque', 'Console', 'Commode']],
  Hotte: ['mur', ['plaque-tiroirs', 'four-plaque', 'piano', 'cuisiniere']],
  'Meuble haut': ['mur', ['Meuble bas', 'Évier', 'lave-vaisselle']],
  Chevet: ['cote', ['Lit']],
  Chaise: ['autour', ['Table', 'Bureau', 'Coiffeuse']],
  Tabouret: ['autour', ['Îlot', 'Table']],
  'Siège': ['autour', ['Bureau', 'Coiffeuse']],
  'Table basse': ['devant', ['Canapé']],
  Tapis: ['tapis', ['Canapé', 'Table', 'Lit']]
};
function associer(projet, niveau, m) {
  const regle = PRES_DE[modele(m.modele).type];
  if (!regle) return false;
  const [mode, avec] = regle;
  const cibles = niveau.meubles.filter((v) => v.id !== m.id && v.piece === m.piece && (avec.includes(modele(v.modele).type) || avec.includes(v.modele)))
    .sort((a, b) => avec.indexOf(modele(a.modele).type) - avec.indexOf(modele(b.modele).type));
  const essayer = (x, y, rot) => {
    m.rot = rot;
    poser(projet, niveau, m, x, y);
    const p = position(projet, niveau, m);
    return Math.hypot(p.x - x, p.y - y) < 0.06 && gene(projet, niveau, m) < 0.004;
  };
  for (const c of cibles) {
    const p = position(projet, niveau, c);
    const a = c.rot * RAD;
    // (u, v) dans le repère du meuble voisin : u = largeur, v = vers l'avant
    const monde = (u, v) => [p.x + u * Math.cos(a) + v * Math.sin(a), p.y - u * Math.sin(a) + v * Math.cos(a)];
    const [L, P] = [c.dim[0] / 2, c.dim[1] / 2];
    if (mode === 'mur') {
      const dos = m.dim[1] / 2 - P;
      if (essayer(...monde(0, dos), c.rot)) return true;
    } else if (mode === 'cote') {
      for (const s of [-1, 1]) if (essayer(...monde(s * (L + m.dim[0] / 2 + 0.04), m.dim[1] / 2 - P), c.rot)) return true;
    } else if (mode === 'devant') {
      for (const d of [0.4, 0.3]) for (const u of [0, -0.45, 0.45]) if (essayer(...monde(u, P + d + m.dim[1] / 2), c.rot)) return true;
    } else if (mode === 'tapis') {
      const t = modele(c.modele).type;
      const [x, y] = monde(0, t === 'Canapé' ? P + m.dim[1] / 2 - 0.35 : (t === 'Lit' ? 0.35 : 0));
      if (gene(projet, niveau, m) < 0.01 || t !== 'Table') { essayer(x, y, c.rot); return true; }
    } else {
      const d = m.dim[1] / 2 + 0.02;
      const n = Math.max(1, Math.floor((c.dim[0] - 0.2) / (m.dim[0] + 0.12)));
      const places = [];
      const adosse = modele(c.modele).adosse;
      for (const s of adosse ? [1] : [1, -1]) {
        for (let i = 0; i < n; i += 1) places.push([((i + 0.5) / n - 0.5) * (c.dim[0] - 0.2), s * (P + d), s > 0 ? 180 : 0]);
      }
      if (!adosse) places.push([L + d, 0, -90], [-L - d, 0, 90]);
      for (const [u, v, r] of places) if (essayer(...monde(u, v), (((c.rot + r) % 360) + 360) % 360)) return true;
    }
  }
  m.rot = 0;
  return false;
}

/** Cherche une bonne place dans la pièce pour un nouveau meuble. */
/** Dans un placard : au fond, face aux portes, à la première place libre. */
function placerPlacard(projet, niveau, m, piece) {
  const porte = niveau.ouvertures.map((o) => resoudre(projet, niveau, o))
    .find((t) => t && (t.piece === piece || t.voisin === piece) && ['placard', 'porte'].includes(t.ouverture.type));
  if (!porte) return false;
  const avant = COTES.find((c) => horizontal(c) === porte.horiz && Math.abs(ligne(projet, piece, c).c - porte.c) < 0.02);
  const fond = { N: 'S', S: 'N', E: 'O', O: 'E' }[avant];
  const r = net(projet, piece);
  const [a0, a1] = horizontal(fond) ? [r.x0, r.x1] : [r.y0, r.y1];
  const za = interval(projet, niveau, m);
  const autres = niveau.meubles.filter((v) => v.id !== m.id && v.piece === piece.id && ['sol', 'mur'].includes(modele(v.modele).pose) && !modele(v.modele).tapis);
  for (let a = a0 + m.dim[0] / 2; a <= a1 - m.dim[0] / 2 + 0.011; a += 0.01) {
    plaquer(projet, niveau, m, fond, a);
    const q = rectangle(projet, niveau, m);
    if (!autres.some((v) => { const zb = interval(projet, niveau, v); return Math.min(za[1], zb[1]) - Math.max(za[0], zb[0]) > 0.01 && aire2(q, rectangle(projet, niveau, v)) > 0.002; })) return true;
  }
  plaquer(projet, niveau, m, fond, (a0 + a1) / 2);
  return true;
}
const aire2 = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** Adapte un élément à la taille du placard où on l'ajoute. */
export function ajusterPlacard(projet, niveau, m) {
  const mod = modele(m.modele);
  const r = net(projet, pieceDe(niveau, m));
  const porte = niveau.ouvertures.map((o) => resoudre(projet, niveau, o)).find((t) => t && (t.piece.id === m.piece || (t.voisin && t.voisin.id === m.piece)));
  const [l, p] = !porte || porte.horiz ? [r.x1 - r.x0, r.y1 - r.y0] : [r.y1 - r.y0, r.x1 - r.x0];
  const rond = (v) => Math.floor(v * 1000) / 1000;
  m.dim[0] = rond(mod.placard === true ? l - 0.01 : Math.min(m.dim[0], l - 0.01));
  m.dim[1] = rond(Math.min(m.dim[1], p - 0.03));
  m.dim[2] = Math.min(m.dim[2], rond(niveau.hauteur - 0.03));
}

export function placer(projet, niveau, m) {
  const mod = modele(m.modele);
  const piece = pieceDe(niveau, m);
  if (piece.type === 'placard' && (mod.pose === 'mur' || mod.pose === 'sol') && placerPlacard(projet, niveau, m, piece)) return;
  const r = net(projet, piece);
  const [cx, cy] = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  if (mod.rideau) {
    const f = niveau.ouvertures.map((o) => resoudre(projet, niveau, o))
      .filter((t) => t && !t.voisin && t.piece === piece && ['fenetre', 'portefenetre'].includes(t.ouverture.type))
      .find((t) => !niveau.meubles.some((v) => {
        if (!modele(v.modele).rideau || v.piece !== piece.id) return false;
        const p = position(projet, niveau, v);
        return Math.hypot(p.x - (t.horiz ? (t.a0 + t.a1) / 2 : t.c), p.y - (t.horiz ? t.c : (t.a0 + t.a1) / 2)) < 0.35;
      }));
    if (f) {
      const large = f.a1 - f.a0;
      if (mod.sol) {
        m.dim = [Math.min(large + 0.55, f.horiz ? r.x1 - r.x0 : r.y1 - r.y0), m.dim[1], Math.min(niveau.hauteur - 0.03, Math.max(f.haut + 0.08, 2))];
        m.z = 0;
      } else {
        m.dim = [large + 0.1, m.dim[1], Math.min(f.haut - f.allege + 0.08, niveau.hauteur - f.allege)];
        m.z = Math.max(0, f.allege - 0.03);
      }
      plaquer(projet, niveau, m, f.ouverture.cote, (f.a0 + f.a1) / 2);
      return;
    }
  }
  if (mod.pose !== 'dessus' && associer(projet, niveau, m)) return;
  if (mod.pose === 'dessus' && mod.cheminee) {
    const o = niveau.objets.find((x) => x.piece === piece.id);
    if (o) {
      const q = foyer(projet, niveau, o);
      const milieu = (q.poutre.a[0] + q.poutre.a[1]) / 2;
      const demiL = (q.poutre.a[1] - q.poutre.a[0]) / 2 - m.dim[0] / 2;
      m.rot = ROT[q.cote];
      for (const k of [0, -0.62, 0.62, -0.95, 0.95, -0.35, 0.35]) {
        const [a, c] = [milieu + k * Math.max(0, demiL), q.d + q.s * ((q.hotte ? q.hotte.p0 : 0) + m.dim[1] / 2 + 0.01)];
        amener(projet, niveau, m, q.horiz ? a : c, q.horiz ? c : a);
        if (gene(projet, niveau, m) < 0.002) return;
      }
      return;
    }
  }
  if (mod.pose === 'dessus') {
    const prefere = (v) => (mod.type === 'Télévision' && modele(v.modele).type === 'Meuble TV') || (mod.type === 'Informatique' && modele(v.modele).type === 'Bureau') || (mod.type === 'Coussin' && ['Canapé', 'Lit'].includes(modele(v.modele).type));
    const assise = (v) => ['Canapé', 'Lit', 'Chaise', 'Tabouret', 'Banc', 'Pouf'].includes(modele(v.modele).type);
    const s = niveau.meubles.filter((v) => v.piece === piece.id && modele(v.modele).support && v.dim[0] >= m.dim[0] * 0.8 && (mod.type === 'Coussin' || !assise(v)))
      .sort((a, b) => prefere(b) - prefere(a) || poses(projet, niveau, a).length - poses(projet, niveau, b).length || b.dim[0] - a.dim[0])[0];
    if (s) {
      const p = position(projet, niveau, s);
      const n = poses(projet, niveau, s).length;
      const k = Math.max(0, s.dim[0] / 2 - m.dim[0] / 2 - 0.03) * [0, -0.85, 0.85, -0.45, 0.45][n % 5];
      m.rot = s.rot;
      poser(projet, niveau, m, p.x + k * Math.cos(s.rot * RAD), p.y - k * Math.sin(s.rot * RAD));
      return;
    }
  }
  if (mod.coin) {
    let choix = null;
    for (let i = 0; i < 4; i += 1) {
      caler(projet, niveau, m, i);
      const note = gene(projet, niveau, m) * 100 + i * 0.01 + (mod.cuisine ? voisinage(projet, niveau, m, 0, 0, 0) : 0);
      if (!choix || note < choix.note) choix = { note, i };
    }
    caler(projet, niveau, m, choix.i);
    return;
  }
  if (mod.pose === 'mur' || mod.adosse) {
    let choix = null;
    for (const cote of COTES) {
      const [a0, a1] = horizontal(cote) ? [r.x0, r.x1] : [r.y0, r.y1];
      const demiL = m.dim[0] / 2;
      if (a1 - a0 < m.dim[0] - 0.01) continue;
      const pas = [];
      for (let a = a0 + demiL; a <= a1 - demiL + 0.001; a += 0.1) pas.push(a);
      pas.push(a1 - demiL, (a0 + a1) / 2);
      for (const a of pas) {
        plaquer(projet, niveau, m, cote, a);
        let note = gene(projet, niveau, m) * 100;
        // au milieu du mur de préférence ; collé aux voisins pour la cuisine
        note += Math.abs(a - (a0 + a1) / 2) * 0.05 - (a1 - a0) * 0.08;
        if (mod.cuisine) note += voisinage(projet, niveau, m, a, a0, a1);
        if (!choix || note < choix.note - 0.0001) choix = { note, cote, a };
      }
    }
    if (choix) { plaquer(projet, niveau, m, choix.cote, choix.a); return; }
  }
  if (['Grande plante', 'Lampadaire', 'Panier', 'Vestiaire', 'Vase', 'Bouquet', 'Accessoire'].includes(mod.type) && mod.pose === 'sol') {
    // ces objets vont d'abord dans les coins
    const d = demi(m);
    for (const [x, y] of [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]]) {
      poser(projet, niveau, m, x === r.x0 ? x + d.x + 0.06 : x - d.x - 0.06, y === r.y0 ? y + d.y + 0.06 : y - d.y - 0.06);
      if (gene(projet, niveau, m) < 0.004) return;
    }
  }
  let mieux = null;
  for (let i = 0; i < 60; i += 1) {
    const t = i * 2.4;
    const q = 0.16 * Math.sqrt(i);
    poser(projet, niveau, m, cx + Math.cos(t) * q * 1.2, cy + Math.sin(t) * q * 1.2);
    const note = gene(projet, niveau, m) * 100 + q;
    if (!mieux || note < mieux.note) mieux = { note, x: m.x, y: m.y };
    if (note === q) break;
  }
  m.x = mieux.x;
  m.y = mieux.y;
}
function voisinage(projet, niveau, m, a, a0, a1) {
  const x = rectangle(projet, niveau, m);
  const z = interval(projet, niveau, m);
  for (const v of niveau.meubles) {
    if (v.id === m.id || v.piece !== m.piece || !modele(v.modele).cuisine) continue;
    const b = rectangle(projet, niveau, v);
    const zb = interval(projet, niveau, v);
    if (Math.min(z[1], zb[1]) - Math.max(z[0], zb[0]) < 0.05) continue;
    const colleX = Math.min(Math.abs(b.x0 - x.x1), Math.abs(b.x1 - x.x0)) < 0.06 && Math.min(x.y1, b.y1) - Math.max(x.y0, b.y0) > 0.2;
    const colleY = Math.min(Math.abs(b.y0 - x.y1), Math.abs(b.y1 - x.y0)) < 0.06 && Math.min(x.x1, b.x1) - Math.max(x.x0, b.x0) > 0.2;
    if (colleX || colleY) return -4;
  }
  return Math.min(a - a0, a1 - a) * 0.4;
}
/** Colle exactement un meuble neuf à son voisin et à son mur. */
export function ajuster(projet, niveau, m) {
  const p = position(projet, niveau, m);
  const rot = m.rot;
  if (modele(m.modele).pose === 'dessus') return;
  amener(projet, niveau, m, p.x, p.y);
  if (!modele(m.modele).adosse) m.rot = rot;
}
