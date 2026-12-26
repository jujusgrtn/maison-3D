/* Géométrie du plan : fonctions pures, sans affichage.
   Les murs sont posés sur des axes partagés (projet.axes). Déplacer un axe
   déplace donc le mur pour toutes les pièces qui le touchent, aux deux niveaux. */

export const DEMI = 0.05;   // demi-épaisseur d'une cloison (m)
export const FACADE = 0.2;  // débord extérieur des façades (m)
export const DALLE = 0.25;  // épaisseur du plancher entre deux niveaux (m)
export const COTES = ['N', 'E', 'S', 'O'];
export const NOMS_COTES = { N: 'haut', E: 'droite', S: 'bas', O: 'gauche' };

export const OUVERTURES = {
  porte: { nom: 'Porte', largeur: 0.8, hauteur: 2.0, allege: 0 },
  passage: { nom: 'Passage sans porte', largeur: 0.9, hauteur: 2.0, allege: 0 },
  arche: { nom: 'Arche', largeur: 0.95, hauteur: 2.0, allege: 0 },
  fenetre: { nom: 'Fenêtre', largeur: 1.2, hauteur: 1.05, allege: 0.95 },
  portefenetre: { nom: 'Porte-fenêtre', largeur: 1.2, hauteur: 2.0, allege: 0 },
  entree: { nom: 'Porte extérieure', largeur: 0.9, hauteur: 2.0, allege: 0 },
  garage: { nom: 'Porte de garage', largeur: 2.4, hauteur: 2.0, allege: 0 },
  placard: { nom: 'Portes de placard', largeur: 1.3, hauteur: 2.0, allege: 0 }
};

const EPS = 0.02;

export function horizontal(cote) { return cote === 'N' || cote === 'S'; }

/** Rectangle de la pièce mesuré aux axes des murs. */
export function brut(projet, piece) {
  const { x, y } = projet.axes;
  return { x0: x[piece.x[0]], x1: x[piece.x[1]], y0: y[piece.y[0]], y1: y[piece.y[1]] };
}

/** Rectangle intérieur, mur à mur. */
export function net(projet, piece) {
  const r = brut(projet, piece);
  return { x0: r.x0 + DEMI, x1: r.x1 - DEMI, y0: r.y0 + DEMI, y1: r.y1 - DEMI };
}

export function dimensions(projet, piece) {
  const r = net(projet, piece);
  const l = r.x1 - r.x0;
  const p = r.y1 - r.y0;
  return { largeur: l, profondeur: p, surface: l * p };
}

export function elevation(projet, index) {
  let h = 0;
  for (let i = 0; i < index; i += 1) h += projet.niveaux[i].hauteur + DALLE;
  return h;
}

/** Position de l'axe d'un côté, et étendue du côté le long du mur. */
export function ligne(projet, piece, cote) {
  const r = brut(projet, piece);
  if (cote === 'N') return { c: r.y0, a0: r.x0, a1: r.x1 };
  if (cote === 'S') return { c: r.y1, a0: r.x0, a1: r.x1 };
  if (cote === 'O') return { c: r.x0, a0: r.y0, a1: r.y1 };
  return { c: r.x1, a0: r.y0, a1: r.y1 };
}

const OPPOSE = { N: 'S', S: 'N', E: 'O', O: 'E' };

/** Découpe un côté en portions : devant une autre pièce, ou en façade. */
export function portions(projet, niveau, piece, cote) {
  const l = ligne(projet, piece, cote);
  const voisins = [];
  for (const autre of niveau.pieces) {
    if (autre === piece) continue;
    const m = ligne(projet, autre, OPPOSE[cote]);
    if (Math.abs(m.c - l.c) > EPS) continue;
    const a0 = Math.max(l.a0, m.a0);
    const a1 = Math.min(l.a1, m.a1);
    if (a1 - a0 > EPS) voisins.push({ a0, a1, voisin: autre });
  }
  voisins.sort((a, b) => a.a0 - b.a0);
  const res = [];
  let curseur = l.a0;
  for (const v of voisins) {
    if (v.a0 - curseur > EPS) res.push({ a0: curseur, a1: v.a0, voisin: null });
    res.push(v);
    curseur = v.a1;
  }
  if (l.a1 - curseur > EPS) res.push({ a0: curseur, a1: l.a1, voisin: null });
  return res;
}

/** Place une ouverture dans son mur, en l'empêchant de déborder. */
export function resoudre(projet, niveau, ouverture) {
  const piece = niveau.pieces.find((p) => p.id === ouverture.piece);
  if (!piece) return null;
  const l = ligne(projet, piece, ouverture.cote);
  const centreVoulu = l.a0 + DEMI + ouverture.pos;
  const parts = portions(projet, niveau, piece, ouverture.cote);
  let part = parts.find((p) => centreVoulu >= p.a0 && centreVoulu <= p.a1);
  if (!part) part = centreVoulu < l.a0 ? parts[0] : parts[parts.length - 1];
  const marge = DEMI + 0.01;
  const min = part.a0 + marge;
  const max = part.a1 - marge;
  const largeur = Math.min(ouverture.largeur, max - min);
  const centre = Math.min(Math.max(centreVoulu, min + largeur / 2), max - largeur / 2);
  const allege = Math.min(ouverture.allege, niveau.hauteur - 0.3);
  const haut = Math.min(allege + ouverture.hauteur, niveau.hauteur);
  return {
    ouverture,
    piece,
    voisin: part.voisin,
    horiz: horizontal(ouverture.cote),
    c: l.c,
    a0: centre - largeur / 2,
    a1: centre + largeur / 2,
    allege,
    haut,
    // sens « vers l'intérieur de la pièce » sur l'axe perpendiculaire au mur
    vers: ouverture.cote === 'N' || ouverture.cote === 'O' ? 1 : -1
  };
}

/** Murs de structure d'un niveau, avec le côté extérieur s'il y en a un. */
export function murs(projet, niveau) {
  const liste = [];
  for (const piece of niveau.pieces) {
    for (const cote of COTES) {
      const { c } = ligne(projet, piece, cote);
      const signe = cote === 'N' || cote === 'O' ? -1 : 1;
      for (const p of portions(projet, niveau, piece, cote)) {
        // une cloison partagée n'est comptée qu'une fois
        if (p.voisin && signe < 0) continue;
        liste.push({ horiz: horizontal(cote), c, a0: p.a0, a1: p.a1, dehors: p.voisin ? 0 : signe });
      }
    }
  }
  const dedans = (x, y) => niveau.pieces.some((q) => {
    const r = brut(projet, q);
    return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
  });
  for (const m of liste) {
    m.e0 = DEMI;
    m.e1 = DEMI;
    if (!m.dehors) continue;
    const libre = (a) => {
      const pts = [m.c + m.dehors * 0.1, m.c - m.dehors * 0.1];
      return pts.every((q) => (m.horiz ? !dedans(a, q) : !dedans(q, a)));
    };
    if (libre(m.a0 - 0.1)) m.e0 = FACADE;
    if (libre(m.a1 + 0.1)) m.e1 = FACADE;
  }
  return liste;
}

/** Vérifie que les pièces gardent une taille minimale et ne se recouvrent pas. */
export function coherent(projet) {
  for (const niveau of projet.niveaux) {
    const rects = niveau.pieces.map((p) => brut(projet, p));
    for (let i = 0; i < rects.length; i += 1) {
      const a = rects[i];
      if (a.x1 - a.x0 < 0.45 || a.y1 - a.y0 < 0.45) return false;
      for (let j = i + 1; j < rects.length; j += 1) {
        const b = rects[j];
        const x = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const y = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        if (x > EPS && y > EPS) return false;
      }
    }
  }
  return true;
}

/** Déplace le mur d'une pièce.
    mode « cloison » : seul ce mur bouge, la pièce voisine compense.
    mode « maison »  : tout ce qui est derrière se décale, la maison change de taille. */
export function deplacerMur(projet, piece, cote, valeur, mode) {
  const dim = horizontal(cote) ? 'y' : 'x';
  const indice = cote === 'N' || cote === 'O' ? 0 : 1;
  const axes = projet.axes[dim];
  const id = piece[dim][indice];
  const depart = axes[id];
  const delta = valeur - depart;
  if (Math.abs(delta) < 0.0005) return false;
  const copie = { ...axes };
  if (mode === 'maison') {
    for (const k of Object.keys(axes)) {
      if (indice === 1 ? axes[k] >= depart - EPS : axes[k] <= depart + EPS) copie[k] = axes[k] + delta;
    }
  } else {
    copie[id] = valeur;
  }
  projet.axes[dim] = copie;
  if (coherent(projet)) return true;
  projet.axes[dim] = axes;
  return false;
}

/** Calcule la volée d'un escalier dans un repère local (u = sens de descente). */
export function volee(projet, esc) {
  const iBas = projet.niveaux.findIndex((n) => n.pieces.some((p) => p.id === esc.bas));
  const iHaut = projet.niveaux.findIndex((n) => n.pieces.some((p) => p.id === esc.haut));
  if (iBas < 0 || iHaut !== iBas + 1) return null;
  const nBas = projet.niveaux[iBas];
  const rBas = net(projet, nBas.pieces.find((p) => p.id === esc.bas));
  const rHaut = net(projet, projet.niveaux[iHaut].pieces.find((p) => p.id === esc.haut));
  const surY = esc.sens === 'S' || esc.sens === 'N';
  const s = esc.sens === 'S' || esc.sens === 'E' ? 1 : -1;
  const [d, f] = surY ? ['y0', 'y1'] : ['x0', 'x1'];
  const [g, h] = surY ? ['x0', 'x1'] : ['y0', 'y1'];
  // l'escalier peut commencer un peu avant la cage, dans le couloir
  const avance = esc.avance || 0;
  const debut = (s > 0 ? rHaut[d] : rHaut[f]) - s * avance;
  const debutBas = s > 0 ? rBas[d] : rBas[f];
  const bout = s > 0 ? Math.min(rHaut[f], rBas[f]) : Math.max(rHaut[d], rBas[d]);
  const v0 = Math.max(rBas[g], rHaut[g]);
  const v1 = Math.min(rBas[h], rHaut[h]);
  const large = v1 - v0;
  if (large < 0.4) return null;
  const total = nBas.hauteur + DALLE;
  const longueurMax = (bout - debut) * s;
  let fin = longueurMax;
  if (esc.fin) fin = Math.min(longueurMax, (projet.axes[surY ? 'y' : 'x'][esc.fin] - s * DEMI - debut) * s);
  const tournantes = esc.virage ? 3 : 0;
  const tour = esc.virage ? Math.min(large, 0.75) : 0;
  const droit = fin - tour;
  let n = Math.max(4, Math.round(total / 0.18));
  while (total / (n - 1) <= 0.22 && droit / (n - 1 - tournantes) < 0.22) n -= 1;
  const marches = n - 1 - tournantes;
  const giron = Math.min(droit / marches, 0.26);
  const longueur = esc.fin ? fin : giron * marches + tour;
  return {
    iBas, surY, s, avance, debut, v0, v1, large, total, n, marches,
    giron: esc.fin ? droit / marches : giron,
    longueur, longueurMax,
    // la cage peut se prolonger derrière la volée, à un seul niveau ou aux deux
    resteBas: ((s > 0 ? rBas[f] : rBas[d]) - debut) * s - longueur,
    resteHaut: ((s > 0 ? rHaut[f] : rHaut[d]) - debut) * s - longueur,
    retraitBas: Math.max(0, (debutBas - debut) * s),
    hauteurBas: nBas.hauteur
  };
}

/** Ouvertures dans le plancher d'un niveau, au-dessus des escaliers. */
export function tremies(projet, index) {
  const res = [];
  for (const esc of projet.escaliers) {
    const v = volee(projet, esc);
    if (!v || v.iBas + 1 !== index) continue;
    const u = [v.debut, v.debut + v.s * v.longueur].sort((a, b) => a - b);
    res.push(v.surY ? { x0: v.v0, x1: v.v1, y0: u[0], y1: u[1] } : { x0: u[0], x1: u[1], y0: v.v0, y1: v.v1 });
  }
  return res;
}

/** Découpe un rectangle autour de trous rectangulaires. */
export function percer(r, trous) {
  let morceaux = [r];
  for (const t of trous) {
    morceaux = morceaux.flatMap((m) => {
      const x0 = Math.max(m.x0, t.x0);
      const x1 = Math.min(m.x1, t.x1);
      const y0 = Math.max(m.y0, t.y0);
      const y1 = Math.min(m.y1, t.y1);
      if (x1 - x0 < 0.001 || y1 - y0 < 0.001) return [m];
      return [
        { ...m, y1: y0 }, { ...m, y0: y1 },
        { x0: m.x0, x1: x0, y0, y1 }, { x0: x1, x1: m.x1, y0, y1 }
      ].filter((q) => q.x1 - q.x0 > 0.001 && q.y1 - q.y0 > 0.001);
    });
  }
  return morceaux;
}

export const FORMES_CHEMINEE = { origine: 'D\u2019origine', droite: 'Coffre droit', sans: 'Sans hotte' };
/** Cotes utiles de la cheminée : hotte, poutre et tablette, le long du mur et vers la pièce. */
export function foyer(projet, niveau, o) {
  const piece = niveau.pieces.find((p) => p.id === o.piece);
  if (!piece) return null;
  const l = ligne(projet, piece, o.cote);
  const s = o.cote === 'N' || o.cote === 'O' ? 1 : -1;
  const long = Math.min(1.9, l.a1 - l.a0 - 2 * DEMI);
  const [min, max] = [l.a0 + DEMI + long / 2, l.a1 - DEMI - long / 2];
  const centre = Math.min(Math.max(l.a0 + DEMI + o.pos, min), max);
  const sens = o.inverse ? -1 : 1;
  const k = long / 1.9;
  const A = (v) => centre + sens * (v - 0.95) * k;
  const bande = (v0, v1) => [Math.min(A(v0), A(v1)), Math.max(A(v0), A(v1))];
  const forme = (o.fini && o.fini.forme) || 'origine';
  return {
    horiz: horizontal(o.cote), cote: o.cote, s, d: l.c + s * DEMI, A, sens, forme, H: niveau.hauteur,
    hotte: forme === 'sans' ? null : { bas: bande(0.58, 1.84), haut: forme === 'droite' ? bande(0.58, 1.84) : bande(0.74, 1.68), p0: forme === 'droite' ? 0.36 : 0.62, p1: forme === 'droite' ? 0.36 : 0.44 },
    poutre: { a: bande(0.5, 1.9), y: 1.16, p: 0.74 },
    tablette: { a: bande(0, 0.55), y: 0.37, p: 0.82 }
  };
}
