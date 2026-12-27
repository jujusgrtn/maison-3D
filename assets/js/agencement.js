/* Réorganisation d'une pièce : cherche plusieurs dispositions avec les meubles déjà choisis.
   Tout est calculé ici, sur l'appareil. Aucun meuble n'est ajouté, retiré ou redimensionné.
   Repère : coin haut gauche de la pièce, en mètres. */
import { modele } from './catalogue.js?v=18';
import { horizontal, ligne, net, resoudre, tremies } from './plan.js?v=18';
import { ROT, altitude, attacher, coteDe, demi, position, surHotte } from './placement.js?v=18';

const RAD = Math.PI / 180;
const COTES = ['N', 'E', 'S', 'O'];
const PASSAGES = ['porte', 'passage', 'arche', 'entree', 'portefenetre', 'garage', 'placard'];
const mod360 = (r) => ((Math.round(r) % 360) + 360) % 360;
const quart = (r) => mod360(Math.round(r / 90) * 90);
const type = (m) => modele(m.modele).type;

function alea(graine) {
  let s = (graine % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
const croise = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/* ---------- la pièce ---------- */
function lirePiece(projet, niveau, piece, souplesse) {
  const r = net(projet, piece);
  const P = { L: r.x1 - r.x0, l: r.y1 - r.y0, H: niveau.hauteur, r, interdits: [], vitres: [], portes: [], fenetres: [] };
  const repere = (b) => ({ x0: b.x0 - r.x0, x1: b.x1 - r.x0, y0: b.y0 - r.y0, y1: b.y1 - r.y0 });
  for (const o of niveau.ouvertures) {
    const t = resoudre(projet, niveau, o);
    if (!t || (t.piece !== piece && t.voisin !== piece)) continue;
    const large = t.a1 - t.a0;
    const zone = (d) => repere(t.horiz ? { x0: t.a0, x1: t.a1, y0: t.c - d, y1: t.c + d } : { x0: t.c - d, x1: t.c + d, y0: t.a0, y1: t.a1 });
    const milieu = t.horiz ? { x: (t.a0 + t.a1) / 2 - r.x0, y: t.c - r.y0 } : { x: t.c - r.x0, y: (t.a0 + t.a1) / 2 - r.y0 };
    // l'épaisseur du demi-mur compte dans la distance à la cloison
    if (PASSAGES.includes(o.type)) {
      const ici = (o.sens === 'voisin' ? t.voisin : t.piece) === piece;
      const profondeur = o.type === 'porte' && ici ? Math.min(0.9, large) : (o.type === 'placard' ? 0.6 : 0.55);
      P.interdits.push({ ...zone(0.05 + profondeur * souplesse), z0: 0, z1: 9 });
      P.vitres.push({ ...zone(0.2), z0: 0, z1: t.haut });
      P.portes.push({ ...milieu, large, seuil: zone(0.3) });
      if (o.type === 'portefenetre') P.fenetres.push({ ...milieu, horiz: t.horiz, large });
    } else {
      P.vitres.push({ ...zone(0.2), z0: t.allege + 0.03, z1: t.haut });
      P.fenetres.push({ ...milieu, horiz: t.horiz, large });
    }
  }
  for (const f of niveau.objets) {
    if (f.piece !== piece.id) continue;
    const l = ligne(projet, piece, f.cote);
    const s = f.cote === 'N' || f.cote === 'O' ? 1 : -1;
    const u = Math.min(Math.max(l.a0 + 0.05 + f.pos, l.a0 + 1), l.a1 - 1);
    const [c0, c1] = [Math.min(l.c, l.c + s * 1.05), Math.max(l.c, l.c + s * 1.05)];
    P.interdits.push({ ...repere(horizontal(f.cote) ? { x0: u - 0.95, x1: u + 0.95, y0: c0, y1: c1 } : { x0: c0, x1: c1, y0: u - 0.95, y1: u + 0.95 }), z0: 0, z1: 9, dur: true });
  }
  for (const t of tremies(projet, projet.niveaux.indexOf(niveau))) P.interdits.push({ ...repere(t), z0: 0, z1: 9, dur: true });
  return P;
}

/* ---------- ensembles : un meuble principal et ce qui va avec ---------- */
/** Membre placé dans le repère du meuble principal : u = largeur, v = vers l'avant. */
const membre = (m, u, v, r = 0) => ({ m, u, v, r });
/** Emprise d'un meuble ; un canapé d'angle garde son creux libre. */
function formes(m, u, v, r, z) {
  const o = modele(m.modele).o || {};
  const h = { z0: z, z1: z + m.dim[2] };
  const d = demi({ rot: r, dim: m.dim });
  if (!o.angle || r) return [{ x0: u - d.x, x1: u + d.x, y0: v - d.y, y1: v + d.y, ...h }];
  const [L, Q] = [m.dim[0] / 2, m.dim[1] / 2];
  const bras = o.angle > 0 ? { x0: u + L - 0.95, x1: u + L } : { x0: u - L, x1: u - L + 0.95 };
  return [{ x0: u - L, x1: u + L, y0: v - Q, y1: v - Q + Math.min(0.95, 2 * Q), ...h }, { ...bras, y0: v - Q, y1: v + Q, ...h }];
}

const DEVANT = {
  Lit: 0.6, Armoire: 0.75, Dressing: 0.8, Commode: 0.7, Buffet: 0.65, Vaisselier: 0.7, 'Meuble vasque': 0.7, WC: 0.6, Douche: 0.65, Baignoire: 0.55,
  Bureau: 0.35, Coiffeuse: 0.35, 'Bibliothèque': 0.6, 'Étagère': 0.65, 'Électroménager': 0.8, 'Évier': 0.8, 'Meuble bas': 0.8, Colonne: 0.8, Console: 0.5,
  'Meuble TV': 0.5, Canapé: 0.4, Fauteuil: 0.4, Chaussures: 0.6, Rangement: 0.5, 'Petit meuble': 0.5, Table: 0.3, 'Îlot': 0.75
};
const COIN = new Set(['Grande plante', 'Lampadaire', 'Panier', 'Vestiaire', 'Vase', 'Bouquet', 'Accessoire']);

function placesAutour(table, chaises, rentre = 0) {
  const [L, Q] = [table.dim[0] / 2, table.dim[1] / 2];
  const rond = Math.abs(L - Q) < 0.03 && /ronde|tulipe/.test(table.modele);
  const reste = [...chaises];
  const res = [];
  if (rond) {
    const n = reste.length;
    reste.splice(0).forEach((c, i) => {
      const a = (i * 2 * Math.PI) / n;
      const d = L + c.dim[1] / 2 - 0.08 - rentre;
      res.push(membre(c, Math.sin(a) * d, Math.cos(a) * d, mod360(180 + (a / RAD))));
    });
    return [res, reste];
  }
  const adosse = modele(table.modele).adosse;
  const ilot = type(table) === 'Îlot';
  const ligneDe = (s, n) => {
    for (let i = 0; i < n && reste.length; i += 1) {
      const c = reste.shift();
      const banc = type(c) === 'Banc';
      res.push(membre(c, banc ? 0 : ((i + 0.5) / n - 0.5) * (2 * L - 0.1), s * (Q + c.dim[1] / 2 + 0.02 - rentre), s > 0 ? 180 : 0));
      if (banc) break;
    }
  };
  const large = reste.length ? Math.max(...reste.map((c) => c.dim[0])) : 0.5;
  const max = Math.max(1, Math.floor((2 * L + 0.05) / (large + 0.06)));
  if (adosse || ilot) ligneDe(1, Math.min(max, reste.length));
  else {
    const cotes = Math.min(max, Math.ceil(reste.length / 2));
    ligneDe(1, cotes);
    ligneDe(-1, Math.min(max, reste.length));
    for (const s of [1, -1]) {
      if (!reste.length) break;
      const c = reste.shift();
      res.push(membre(c, s * (L + c.dim[1] / 2 + 0.02 - rentre), 0, s > 0 ? 270 : 90));
    }
  }
  return [res, reste];
}

/** Regroupe les meubles de la pièce. Ce qui n'a pas de lien devient un ensemble à lui seul. */
const SATELLITES = {
  Table: ['Chaise', 'Tabouret', 'Banc', 'Tapis'], 'Îlot': ['Tabouret', 'Chaise'], Lit: ['Chevet', 'Banc', 'Tapis'], Canapé: ['Table basse', 'Tapis'],
  Bureau: ['Siège', 'Chaise', 'Tapis'], Coiffeuse: ['Siège', 'Chaise', 'Tabouret']
};
function former(projet, niveau, piece, P, souplesse) {
  // quand la place manque, les chaises se rangent sous la table
  const rentre = souplesse < 1 ? 0.24 : 0;
  const tous = niveau.meubles.filter((m) => m.piece === piece.id);
  const fixes = new Set(tous.filter((m) => m.fixe).map((m) => m.id));
  // une table verrouillée garde ses chaises, un lit ses chevets
  for (const m of tous.filter((q) => q.fixe && SATELLITES[type(q)])) {
    const p = position(projet, niveau, m);
    for (const v of tous) {
      if (!SATELLITES[type(m)].includes(type(v))) continue;
      const q = position(projet, niveau, v);
      if (Math.hypot(p.x - q.x, p.y - q.y) < Math.hypot(m.dim[0], m.dim[1]) / 2 + 0.75) fixes.add(v.id);
    }
  }
  const pos = new Map(tous.map((m) => { const p = position(projet, niveau, m); return [m.id, { x: p.x - P.r.x0, y: p.y - P.r.y0, z: altitude(projet, niveau, m) }]; }));
  const pris = new Set();
  const D = (a, b) => Math.hypot(pos.get(a.id).x - pos.get(b.id).x, pos.get(a.id).y - pos.get(b.id).y);
  const libres = (t, f = () => true) => tous.filter((m) => !pris.has(m.id) && !fixes.has(m.id) && t.includes(type(m)) && f(m));
  const proches = (liste, a, n = 99) => liste.sort((x, y) => D(x, a) - D(y, a)).slice(0, n);
  const ensembles = [];
  const immobiles = [];
  const suiveurs = [];

  // objets posés sur un meuble : ils le suivent tels quels
  for (const s of tous) {
    for (const l of attacher(projet, niveau, s)) {
      if (pris.has(l.id)) continue;
      pris.add(l.id);
      if (fixes.has(s.id)) continue;
      suiveurs.push({ ...l, support: s.id });
    }
  }
  for (const m of tous) {
    const mod = modele(m.modele);
    if (pris.has(m.id)) continue;
    // rideaux, bandeaux et objets sans support restent où ils sont
    if (mod.rideau || mod.pose === 'dessus' || m.sur || surHotte(projet, niveau, m)) { pris.add(m.id); immobiles.push(m); }
    else if (fixes.has(m.id)) { pris.add(m.id); immobiles.push(m); }
  }
  // les suspensions suivent la table ou l'îlot qu'elles éclairent
  const sousLampe = [];
  for (const m of tous) {
    if (pris.has(m.id) || modele(m.modele).pose !== 'plafond') continue;
    pris.add(m.id);
    const t = tous.filter((v) => ['Table', 'Îlot'].includes(type(v)) && D(v, m) < Math.max(0.5, v.dim[0] / 2)).sort((a, b) => D(a, m) - D(b, m))[0];
    if (t && !fixes.has(t.id)) sousLampe.push({ m, t }); else immobiles.push(m);
  }
  const ajouter = (m, membres = [], plus = {}) => {
    pris.add(m.id);
    for (const q of membres) pris.add(q.m.id);
    const e = { cle: m.id, m, type: type(m), mod: modele(m.modele), membres: [membre(m, 0, 0), ...membres], ...plus };
    ensembles.push(e);
    return e;
  };
  const grand = (a, b) => b.dim[0] * b.dim[1] - a.dim[0] * a.dim[1];

  const tapisDe = (m, v) => proches(libres(['Tapis']), m, 1).map((t) => membre(t, 0, v(t)));
  const lits = libres(['Lit']).sort(grand);
  const canapes = libres(['Canapé']).sort(grand);
  const tables = libres(['Table']).sort(grand);

  lits.forEach((b, i) => {
    const [L, Q] = [b.dim[0] / 2, b.dim[1] / 2];
    const chevets = proches(libres(['Chevet']), b, 2);
    const M = chevets.map((c, k) => membre(c, (k ? 1 : -1) * (L + c.dim[0] / 2 + 0.04), c.dim[1] / 2 - Q));
    for (const c of proches(libres(['Banc'], (x) => /lit/.test(x.modele)), b, 1)) M.push(membre(c, 0, Q + c.dim[1] / 2 + 0.05));
    if (!i && !canapes.length) M.push(...tapisDe(b, () => 0.35));
    ajouter(b, M);
  });
  canapes.forEach((c, i) => {
    if (i) { ajouter(c, [], { assise: true }); return; }
    const [L, Q] = [c.dim[0] / 2, c.dim[1] / 2];
    const angle = (c && modele(c.modele).o.angle) || 0;
    const M = [];
    const basses = proches(libres(['Table basse']), c);
    const bouts = basses.filter((t) => t.dim[0] <= 0.5);
    const centre = basses.find((t) => t.dim[0] > 0.5) || bouts.shift();
    if (centre) M.push(angle ? membre(centre, -angle * 0.475, -Q + 0.95 + 0.38 + centre.dim[1] / 2) : membre(centre, 0, Q + 0.4 + centre.dim[1] / 2));
    bouts.slice(0, 2).forEach((t, k) => M.push(membre(t, (k ? 1 : -1) * (L + t.dim[0] / 2 + 0.05), -Q + 0.45)));
    M.push(...tapisDe(c, (t) => (angle ? -Q + 0.95 + t.dim[1] / 2 - 0.3 : Q + t.dim[1] / 2 - 0.35)));
    ajouter(c, M, { assise: true });
  });
  tables.forEach((t, i) => {
    const bancs = libres(['Banc'], (b) => !/lit/.test(b.modele));
    const chaises = libres(['Chaise', 'Tabouret']);
    const autres = tables.length - i;
    const [M] = placesAutour(t, [...proches(bancs, t, 1), ...proches(chaises, t, Math.ceil(chaises.length / autres))], rentre);
    if (!canapes.length) M.push(...tapisDe(t, () => 0));
    ajouter(t, M);
  });
  for (const t of libres(['Îlot'])) ajouter(t, placesAutour(t, proches(libres(['Tabouret', 'Chaise']), t), rentre)[0]);
  for (const b of libres(['Bureau', 'Coiffeuse'])) {
    ajouter(b, proches(libres(['Siège', 'Chaise', 'Tabouret']), b, 1).map((s) => membre(s, 0, b.dim[1] / 2 + s.dim[1] / 2 + 0.02, 180)));
  }
  // la télé va avec son meuble, le miroir avec sa vasque ou sa console
  const murPour = (m, types) => proches(libres(types, (x) => modele(x.modele).pose === 'mur'), m, 1).map((x) => membre(x, 0, x.dim[1] / 2 - m.dim[1] / 2));
  for (const t of libres(['Meuble TV'])) ajouter(t, murPour(t, ['Télévision']));
  for (const v of [...libres(['Meuble vasque']), ...libres(['Console']), ...libres(['Commode'])]) ajouter(v, murPour(v, ['Miroir']));

  // cuisine : les éléments sont remis en ligne, voir plus bas
  const cuisine = { bas: [], haut: [], hottes: [], plans: [] };
  const lineaire = tous.filter((m) => !pris.has(m.id) && modele(m.modele).adosse && modele(m.modele).pose === 'sol'
    && (modele(m.modele).cuisine || (type(m) === 'Électroménager' && modele(m.modele).rayon === 'cuisine')));
  if (lineaire.length > 1) {
    for (const m of lineaire) { pris.add(m.id); cuisine.bas.push(m); }
    for (const m of libres(['Hotte'])) { pris.add(m.id); cuisine.hottes.push(m); }
    for (const m of libres(['Meuble haut'])) { pris.add(m.id); cuisine.haut.push(m); }
    for (const m of libres(['Plan et crédence'])) { pris.add(m.id); cuisine.plans.push(m); }
  }

  // les objets muraux restent au-dessus du meuble qu'ils surplombent
  const reste = tous.filter((m) => !pris.has(m.id)).sort(grand);
  for (const m of reste) {
    if (pris.has(m.id)) continue;
    if (modele(m.modele).pose === 'mur') {
      const cote = coteDe(m);
      const hote = ensembles.find((e) => {
        if (!e.mod.adosse || quart(e.m.rot) !== quart(ROT[cote])) return false;
        const [p, q] = [pos.get(m.id), pos.get(e.m.id)];
        const [along, dos] = horizontal(cote) ? [Math.abs(p.x - q.x), Math.abs(p.y - q.y)] : [Math.abs(p.y - q.y), Math.abs(p.x - q.x)];
        return along < e.m.dim[0] / 2 && dos < e.m.dim[1] && p.z > e.m.dim[2] * 0.5;
      });
      if (hote) {
        const p = pos.get(m.id);
        const q = pos.get(hote.m.id);
        const a = quart(hote.m.rot) * RAD;
        const u = (p.x - q.x) * Math.cos(a) - (p.y - q.y) * Math.sin(a);
        hote.membres.push(membre(m, Math.round(u * 100) / 100, m.dim[1] / 2 - hote.m.dim[1] / 2));
        pris.add(m.id);
        continue;
      }
    }
    if (modele(m.modele).auPlafond) { pris.add(m.id); immobiles.push(m); continue; }
    ajouter(m, [], { assise: type(m) === 'Fauteuil' });
  }

  for (const e of ensembles) {
    e.solides = [];
    e.tapis = [];
    for (const q of e.membres) {
      for (const f of formes(q.m, q.u, q.v, q.r, pos.get(q.m.id).z)) (modele(q.m.modele).tapis ? e.tapis : e.solides).push(f);
    }
    const d = DEVANT[e.type] || 0;
    const [L, Q] = [e.m.dim[0] / 2, e.m.dim[1] / 2];
    const avant = Math.max(Q, ...e.solides.filter((f) => f.z0 < 1).map((f) => f.y1));
    e.degagement = [];
    if (d && (e.mod.pose !== 'mur' || e.type === 'Meuble TV')) e.degagement.push({ x0: -L, x1: L, y0: avant, y1: avant + d });
    if (e.type === 'Lit') for (const s of [-1, 1]) e.degagement.push({ x0: s < 0 ? -L - 0.55 : L, x1: s < 0 ? -L : L + 0.55, y0: -Q + 0.45, y1: Q, cote: true });
    if (e.type === 'Table') {
      const k = Math.max(L, ...e.solides.map((f) => f.x1));
      e.degagement.push({ x0: -k - 0.35, x1: k + 0.35, y0: -avant - 0.35, y1: -Q });
    }
    e.aire = e.solides.reduce((s, f) => s + (f.x1 - f.x0) * (f.y1 - f.y0), 0);
    e.haut = Math.max(...e.solides.map((f) => f.z1), 0);
    e.mural = e.mod.pose === 'mur' && !e.solides.some((f) => f.z0 < 0.35);
    e.dos = Boolean(e.mod.adosse) || e.type === 'Canapé';
    e.depart = { ...pos.get(e.m.id), rot: quart(e.m.rot) };
  }
  return { ensembles, immobiles, suiveurs, sousLampe, cuisine, pos, tous };
}

/* ---------- placement ---------- */
function monde(e, c, f) {
  const a = c.rot * RAD;
  const [co, si] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  const X = [f.x0, f.x1].flatMap((u) => [f.y0, f.y1].map((v) => c.x + u * co + v * si));
  const Y = [f.x0, f.x1].flatMap((u) => [f.y0, f.y1].map((v) => c.y - u * si + v * co));
  return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y), z0: f.z0 || 0, z1: f.z1 ?? 2 };
}
const regard = (rot) => ({ x: Math.round(Math.sin(rot * RAD)), y: Math.round(Math.cos(rot * RAD)) });
const COTE_DE = { 0: 'N', 90: 'O', 180: 'S', 270: 'E' };

/** Pose un ensemble : renvoie son emprise, ou null s'il ne tient pas. */
function essayer(P, e, c, poses, tolerance = 0) {
  const solides = e.solides.map((f) => monde(e, c, f));
  const E = 0.006;
  for (const s of solides) {
    if (s.x0 < -E || s.y0 < -E || s.x1 > P.L + E || s.y1 > P.l + E) return null;
    for (const z of P.interdits) if (s.z0 < (z.dur ? 9 : 2) && croise(s, z) > (z.dur ? 0.002 : 0.004 + tolerance)) { if (!e.mural || z.dur) return null; }
    for (const v of P.vitres) if (Math.min(s.z1, v.z1) - Math.max(s.z0, v.z0) > 0.02 && croise(s, v) > 0.004) return null;
  }
  if (!solides.length) {
    for (const s of e.tapis.map((f) => monde(e, c, f))) if (s.x0 < -E || s.y0 < -E || s.x1 > P.L + E || s.y1 > P.l + E) return null;
  }
  for (const p of poses) {
    if (p.e === e) continue;
    for (const s of solides) for (const q of p.solides) if (Math.min(s.z1, q.z1) - Math.max(s.z0, q.z0) > 0.015 && croise(s, q) > 0.0015) return null;
  }
  return { e, c, solides, zones: e.degagement.map((f) => ({ ...monde(e, c, f), cote: f.cote })), tapis: e.tapis.map((f) => monde(e, c, f)) };
}

function candidats(P, e, poses, r) {
  const res = [];
  const g = Math.min(...e.solides.map((f) => f.x0));
  const d = Math.max(...e.solides.map((f) => f.x1));
  const Q = e.m.dim[1] / 2;
  if (e.mod.coin && !e.mod.cuisine) {
    const [a, b] = [e.m.dim[0] / 2, Q];
    return [{ x: a, y: b, rot: 0, mur: 'N' }, { x: P.L - b, y: a, rot: 270, mur: 'E' }, { x: P.L - a, y: P.l - b, rot: 180, mur: 'S' }, { x: b, y: P.l - a, rot: 90, mur: 'O' }];
  }
  if (e.dos) {
    for (const cote of COTES) {
      const h = horizontal(cote);
      const long = h ? P.L : P.l;
      const rot = mod360(ROT[cote]);
      // sens de u le long du mur : inversé pour S et O
      const s = cote === 'N' || cote === 'E' ? 1 : -1;
      const [min, max] = s > 0 ? [-g, long - d] : [d, long + g];
      if (max < min - 0.005) continue;
      const as = [min, max, (min + max) / 2, long / 2];
      const n = Math.floor((max - min) / 0.17);
      const deca = r() * 0.17;
      for (let i = 0; i < n; i += 1) as.push(min + deca + i * 0.17);
      for (const f of P.fenetres) if (f.horiz === h) as.push(h ? f.x : f.y);
      for (const p of poses) for (const q of p.solides) as.push((h ? q.x1 : q.y1) + (s > 0 ? -g : d), (h ? q.x0 : q.y0) - (s > 0 ? d : -g));
      for (const a of as) {
        if (a < min - 0.001 || a > max + 0.001) continue;
        const b = cote === 'N' || cote === 'O' ? Q : (h ? P.l : P.L) - Q;
        res.push({ x: h ? a : b, y: h ? b : a, rot, mur: cote });
      }
    }
  }
  if (!e.mod.adosse || (e.type === 'Canapé' && P.L * P.l > 17)) {
    const pas = P.L * P.l > 14 ? 0.32 : 0.22;
    const [dx, dy] = [r() * pas, r() * pas];
    const rots = e.type === 'Table' || e.type === 'Îlot' ? [0, 90] : [0, 90, 180, 270];
    for (const rot of rots) for (let x = dx; x < P.L; x += pas) for (let y = dy; y < P.l; y += pas) res.push({ x, y, rot });
    // bien centré, contre un bord ou dans un coin
    for (const rot of rots) {
      const k = demi({ rot, dim: e.m.dim });
      const [mx, my] = [k.x + 0.05, k.y + 0.05];
      for (const x of [mx, P.L / 2, P.L - mx]) for (const y of [my, P.l / 2, P.l - my]) res.push({ x, y, rot });
    }
  }
  return res;
}

const angle = (dir, dx, dy) => (dir.x * dx + dir.y * dy) / Math.max(0.01, Math.hypot(dx, dy));

/** Note d'un ensemble posé, en tenant compte des autres. Plus c'est bas, mieux c'est. */
function noter(P, p, poses, S) {
  const { e, c, solides } = p;
  let n = 0;
  // place pour s'en servir
  for (const z of p.zones) {
    const aire = Math.max(0.01, (z.x1 - z.x0) * (z.y1 - z.y0));
    let pris = Math.max(0, aire - croise(z, { x0: 0, y0: 0, x1: P.L, y1: P.l }));
    for (const q of poses) if (q.e !== e) for (const s of q.solides) if (s.z0 < 1.2) pris += croise(z, s);
    n += Math.min(1, pris / aire) * (z.cote ? 0.9 : 3.2);
  }
  for (const q of poses) {
    if (q.e === e) continue;
    for (const z of q.zones) for (const s of solides) if (s.z0 < 1.2) n += (croise(z, s) / Math.max(0.05, (z.x1 - z.x0) * (z.y1 - z.y0))) * (z.cote ? 0.9 : 3.2);
    for (const a of p.tapis) for (const b of q.tapis) n += croise(a, b) * 2;
  }
  for (const t of p.tapis) {
    const aire = (t.x1 - t.x0) * (t.y1 - t.y0);
    n += Math.max(0, aire - croise(t, { x0: 0, y0: 0, x1: P.L, y1: P.l })) * 2;
  }
  const s0 = solides[0] || p.tapis[0];
  if (c.mur) {
    // pas de fente inutilisable entre deux meubles ou avec le coin
    const h = horizontal(c.mur);
    const [a0, a1, long] = h ? [Math.min(...solides.map((s) => s.x0)), Math.max(...solides.map((s) => s.x1)), P.L] : [Math.min(...solides.map((s) => s.y0)), Math.max(...solides.map((s) => s.y1)), P.l];
    // un WC a besoin d'un peu de place de chaque côté
    if (e.type === 'WC') n += Math.min(a0, long - a1) < 0.15 ? 0.6 : 0;
    else for (const f of [a0, long - a1]) if (f > 0.02 && f < 0.32) n += 0.35;
    for (const q of poses) {
      if (q.e === e || q.c.mur !== c.mur) continue;
      for (const s of q.solides) for (const f of h ? [a0 - s.x1, s.x0 - a1] : [a0 - s.y1, s.y0 - a1]) if (f > 0.02 && f < 0.26) n += 0.25;
    }
    const ecart = Math.abs((a0 + a1) / 2 - long / 2);
    if (['Lit', 'Canapé', 'Meuble TV', 'Télévision', 'Console', 'Tableau', 'Buffet'].includes(e.type)) n += Math.min(1.2, ecart) * 0.5 * S.centre;
    if (['Douche', 'Baignoire', 'Armoire', 'Dressing', 'Chauffage'].includes(e.type)) n += Math.min(a0, long - a1) > 0.03 ? 0.9 : 0;
  } else if (e.type === 'Canapé') n += S.flottant;
  if (e.haut > 1.3 && !e.mural) for (const f of P.fenetres) if (Math.hypot(f.x - c.x, f.y - c.y) < f.large / 2 + e.m.dim[0] / 2 + 0.2) n += 0.35;
  const dir = regard(c.rot);
  const fenetre = P.fenetres.length ? Math.min(...P.fenetres.map((f) => Math.hypot(f.x - c.x, f.y - c.y))) : 0;
  const trouver = (...types) => poses.filter((q) => q.e !== e && types.includes(q.e.type));

  if (e.type === 'Lit') {
    for (const f of P.fenetres) if (c.mur && ((f.horiz === horizontal(c.mur)) && Math.hypot(f.x - (c.x - dir.x * e.m.dim[1] / 2), f.y - (c.y - dir.y * e.m.dim[1] / 2)) < f.large / 2 + e.m.dim[0] / 2)) n += 1.1;
    for (const d of P.portes) if (Math.hypot(d.x - c.x, d.y - c.y) < 1.5) n += 0.7;
    if (e.m.dim[0] < 1.05) n += 0; else for (const z of p.zones) if (z.cote && (z.x0 < -0.1 || z.y0 < -0.1 || z.x1 > P.L + 0.1 || z.y1 > P.l + 0.1)) n += 0.8;
  }
  if (e.type === 'Bureau' || e.type === 'Coiffeuse') {
    n += fenetre * 0.35 * S.lumiere;
    // dos à la fenêtre : reflets sur l'écran
    for (const f of P.fenetres) if (angle(dir, f.x - c.x, f.y - c.y) < -0.8) n += 0.15;
  }
  if (e.type === 'Table') {
    n += fenetre * 0.22 * S.lumiere;
    for (const d of P.portes) if (Math.hypot(d.x - c.x, d.y - c.y) < 1.2) n += 0.5;
  }
  if (e.type === 'Canapé' && e.membres.length >= 1) n += fenetre * 0.12 * S.lumiere;
  // canapé et télé se font face
  const paire = (canape, tele) => {
    const [dx, dy] = [tele.c.x - canape.c.x, tele.c.y - canape.c.y];
    const dist = Math.hypot(dx, dy);
    const a = angle(regard(canape.c.rot), dx, dy);
    const b = angle(regard(tele.c.rot), -dx, -dy);
    return (1 - a) * 2.8 + (1 - b) * 2.4 + Math.max(0, 1.9 - dist) * 1.2 + Math.max(0, dist - 4) * 0.5;
  };
  const TELE = ['Meuble TV', 'Télévision'];
  if (e.type === 'Canapé') for (const t of trouver(...TELE)) n += paire(p, t);
  if (TELE.includes(e.type)) {
    for (const t of trouver('Canapé')) n += paire(t, p);
    for (const l of trouver('Lit')) n += (1 - angle(regard(l.c.rot), c.x - l.c.x, c.y - l.c.y)) * 0.8;
    for (const f of P.fenetres) if (c.mur && f.horiz === horizontal(c.mur) && Math.hypot(f.x - c.x, f.y - c.y) < 1.2) n += 0.5;
  }
  // les sièges se regardent autour du canapé
  if (e.assise && !(e.type === 'Canapé' && e.membres.length > 1)) {
    const c0 = poses.find((q) => q.e !== e && q.e.type === 'Canapé');
    const tele = trouver(...TELE)[0];
    if (c0) {
      const v = regard(c0.c.rot);
      const foyer = { x: c0.c.x + v.x * 1.35, y: c0.c.y + v.y * 1.35 };
      const [dx, dy] = [foyer.x - c.x, foyer.y - c.y];
      const dist = Math.hypot(dx, dy);
      n += (1 - angle(dir, dx, dy)) * 1.1 + (Math.abs(dist - 1.25) * 0.8 + Math.max(0, dist - 2) * 0.8) * S.convivial;
      if (tele && Math.hypot(tele.c.x - c.x, tele.c.y - c.y) < 1) n += 0.6;
    } else {
      n += fenetre * 0.25 + (1 - angle(dir, P.L / 2 - c.x, P.l / 2 - c.y)) * 0.6;
    }
  }
  if (e.type === 'Pouf' || e.type === 'Table basse') {
    const c0 = poses.find((q) => q.e !== e && (q.e.type === 'Canapé' || q.e.type === 'Fauteuil'));
    if (c0) n += Math.abs(Math.hypot(c0.c.x - c.x, c0.c.y - c.y) - 1.2) * 0.7;
  }
  if (COIN.has(e.type) || e.type === 'Grande plante') {
    const coin = Math.min(...[[0, 0], [P.L, 0], [0, P.l], [P.L, P.l]].map(([x, y]) => Math.hypot(x - c.x, y - c.y)));
    if (e.type === 'Lampadaire') {
      const c0 = poses.find((q) => q.e !== e && (q.e.assise || q.e.type === 'Lit'));
      if (c0) n += Math.min(1.5, Math.max(0, Math.hypot(c0.c.x - c.x, c0.c.y - c.y) - c0.e.m.dim[0] / 2 - 0.3)) * 0.9;
      else n += coin * 0.7;
    } else n += coin * 0.8;
    if (e.type === 'Grande plante') n += fenetre * 0.3;
  }
  if (e.type === 'Tapis') {
    // tapis seul : devant la vasque, la douche ou au centre
    const c0 = poses.find((q) => ['Meuble vasque', 'Douche', 'Baignoire', 'Bureau', 'Évier'].includes(q.e.type));
    if (c0) { const v = regard(c0.c.rot); n += Math.hypot(c0.c.x + v.x * (c0.e.m.dim[1] / 2 + e.m.dim[1] / 2 + 0.1) - c.x, c0.c.y + v.y * (c0.e.m.dim[1] / 2 + e.m.dim[1] / 2 + 0.1) - c.y) * 1.5; }
    else n += Math.hypot(P.L / 2 - c.x, P.l / 2 - c.y) * 0.6;
    if (e.m.dim[0] > e.m.dim[1] + 0.1 && (P.L > P.l) !== (c.rot % 180 === 0) && !c0) n += 0.5;
  }
  if (e.m.modele === 'derouleur') for (const w of trouver('WC')) n += Math.abs(Math.hypot(w.c.x - c.x, w.c.y - c.y) - 0.5) * 1.5;
  if (e.type === 'WC') for (const d of P.portes) if (Math.hypot(d.x - c.x, d.y - c.y) < 1) n += 0.4;
  if (!c.mur && !e.dos && !COIN.has(e.type) && !['Table', 'Îlot', 'Tapis'].includes(e.type) && !e.assise) n += 0.1;
  if (e.type === 'Îlot') n += Math.hypot(P.L / 2 - c.x, P.l / 2 - c.y) * 0.35;
  // espace libre : on préfère longer les murs
  n += S.vide * Math.min(P.L / 2 - Math.abs(P.L / 2 - (s0.x0 + s0.x1) / 2), P.l / 2 - Math.abs(P.l / 2 - (s0.y0 + s0.y1) / 2)) * Math.min(1, e.aire);
  // rester près de la disposition actuelle, ou au contraire s'en éloigner
  if (!S.fidele || !e.depart) return n;
  const bouge = Math.min(2, Math.hypot(c.x - e.depart.x, c.y - e.depart.y)) + (c.rot === e.depart.rot ? 0 : 0.7);
  n += S.fidele * bouge * Math.min(1, 0.3 + e.aire);
  return n;
}

/* ---------- circulation et espace libre ---------- */
const CASE = 0.1;
function circuler(P, poses) {
  const [nx, ny] = [Math.max(1, Math.round(P.L / CASE)), Math.max(1, Math.round(P.l / CASE))];
  const plein = new Uint8Array(nx * ny);
  const bloquer = (b, marge, k) => {
    const [i0, i1] = [Math.max(0, Math.ceil((b.x0 - marge) / CASE - 0.5)), Math.min(nx - 1, Math.floor((b.x1 + marge) / CASE - 0.5))];
    const [j0, j1] = [Math.max(0, Math.ceil((b.y0 - marge) / CASE - 0.5)), Math.min(ny - 1, Math.floor((b.y1 + marge) / CASE - 0.5))];
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) plein[j * nx + i] |= k;
  };
  const bas = poses.flatMap((p) => p.solides.filter((s) => s.z0 < 1.2 && s.z1 > 0.12));
  for (const s of bas) { bloquer(s, 0.22, 1); bloquer(s, 0, 2); }
  for (const z of P.interdits) if (z.dur) { bloquer(z, 0.2, 1); bloquer(z, 0, 2); }
  const zone = new Uint8Array(nx * ny);
  const remplir = (d) => {
    const file = [];
    for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) {
      const [x, y] = [(i + 0.5) * CASE, (j + 0.5) * CASE];
      if (x > d.seuil.x0 && x < d.seuil.x1 && y > d.seuil.y0 && y < d.seuil.y1 && !(plein[j * nx + i] & 1)) { file.push(j * nx + i); zone[j * nx + i] = 1; }
    }
    while (file.length) {
      const k = file.pop();
      const i = k % nx;
      for (const q of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) {
        if (q < 0 || q >= nx * ny || zone[q] || plein[q] & 1) continue;
        zone[q] = 1;
        file.push(q);
      }
    }
  };
  if (P.portes.length) remplir(P.portes[0]);
  const touche = (b, marge) => {
    for (let j = Math.max(0, Math.floor((b.y0 - marge) / CASE)); j < Math.min(ny, (b.y1 + marge) / CASE); j += 1) {
      for (let i = Math.max(0, Math.floor((b.x0 - marge) / CASE)); i < Math.min(nx, (b.x1 + marge) / CASE); i += 1) if (zone[j * nx + i]) return true;
    }
    return false;
  };
  let bloques = 0;
  if (P.portes.length) {
    for (const d of P.portes.slice(1)) if (!touche(d.seuil, 0)) bloques += 1.5;
    for (const p of poses) {
      if (p.e.mural || p.e.type === 'Tapis') continue;
      const cibles = p.zones.length ? p.zones : p.solides;
      if (!cibles.some((z) => touche(z, 0.15))) bloques += 1;
    }
  }
  // plus grand carré vide
  const t = new Uint16Array(nx * ny);
  let max = 0;
  for (let k = 0; k < nx * ny; k += 1) {
    if (plein[k] & 2) continue;
    const i = k % nx;
    t[k] = i && k >= nx ? 1 + Math.min(t[k - 1], t[k - nx], t[k - nx - 1]) : 1;
    max = Math.max(max, t[k]);
  }
  return { bloques, vide: max * CASE };
}

/* ---------- cuisine : éléments remis en ligne le long des murs ---------- */
function ligneCuisine(P, K, fixes, r, hauteur) {
  const { bas, haut, hottes, plans } = K;
  const est = (m, re) => re.test(m.modele);
  const colonnes = bas.filter((m) => m.dim[2] > 1.4);
  const coins = bas.filter((m) => modele(m.modele).coin);
  let suite = bas.filter((m) => m.dim[2] <= 1.4 && !modele(m.modele).coin);
  for (let i = suite.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [suite[i], suite[j]] = [suite[j], suite[i]]; }
  // le lave-vaisselle reste à côté de l'évier
  const lv = suite.find((m) => est(m, /lave-vaisselle/));
  const ev = suite.find((m) => type(m) === 'Évier');
  if (lv && ev) { suite = suite.filter((m) => m !== lv); suite.splice(suite.indexOf(ev) + (r() < 0.5 ? 0 : 1), 0, lv); }
  const auDebut = r() < 0.5;
  suite = auDebut ? [...colonnes, ...suite] : [...suite, ...colonnes];
  const c1 = COTES[Math.floor(r() * 4)];
  const sens = r() < 0.5 ? 1 : -1; // on parcourt le mur dans un sens ou dans l'autre
  const tourne = { N: ['E', 'O'], S: ['E', 'O'], E: ['S', 'N'], O: ['S', 'N'] }[c1][sens > 0 ? 0 : 1];
  const oppose = { N: 'S', S: 'N', E: 'O', O: 'E' }[c1];
  const second = r() < 0.65 ? tourne : oppose;
  const enL = second === tourne;
  const poses = [];
  const poserSur = (m, cote, a) => {
    const h = horizontal(cote);
    const Q = m.dim[1] / 2;
    const b = cote === 'N' || cote === 'O' ? Q : (h ? P.l : P.L) - Q;
    const z = hauteur(m);
    const e = { cle: m.id, m, type: type(m), mod: modele(m.modele), membres: [membre(m, 0, 0)], solides: formes(m, 0, 0, 0, z), tapis: [], degagement: z < 0.5 ? [{ x0: -m.dim[0] / 2, x1: m.dim[0] / 2, y0: Q, y1: Q + 0.85 }] : [], mural: z > 0.5, dos: true, cuisine: true };
    return essayer(P, e, { x: h ? a : b, y: h ? b : a, rot: mod360(ROT[cote]), mur: cote }, [...fixes, ...poses]);
  };
  let cote = c1;
  let long = horizontal(cote) ? P.L : P.l;
  let dir = sens;
  let cur = r() < 0.75 ? 0 : r() * 0.6;
  // un élément d'angle ouvre la ligne
  for (const m of coins) {
    const p = COTES.map((c) => ({ c, a: c === 'N' || c === 'E' ? m.dim[0] / 2 : (horizontal(c) ? P.L : P.l) - m.dim[0] / 2 })).map((q) => poserSur(m, q.c, q.a)).filter(Boolean);
    if (!p.length) return null;
    poses.push(p[Math.floor(r() * p.length)]);
  }
  const attente = [...suite];
  const change = r() < 0.5 ? Math.ceil(suite.length * (0.45 + r() * 0.3)) : 99;
  let faits = 0;
  while (attente.length) {
    const m = attente[0];
    if (cur + m.dim[0] > long + 0.004 || (faits >= change && cote === c1)) {
      if (cote !== c1) return null;
      cote = second;
      long = horizontal(cote) ? P.L : P.l;
      // en L, on repart du coin commun ; sinon du même bout
      if (enL) {
        dir = { N: 1, S: -1, E: -1, O: 1 }[c1];
        cur = Math.max(0.62, ...poses.filter((p) => p.c.mur === c1).map((p) => p.e.m.dim[1]));
      } else cur = 0;
      continue;
    }
    const a = dir > 0 ? cur + m.dim[0] / 2 : long - cur - m.dim[0] / 2;
    const p = poserSur(m, cote, a);
    if (p) { poses.push(p); attente.shift(); cur += m.dim[0]; faits += 1; } else cur += 0.05;
  }
  // hottes au-dessus de la cuisson, puis meubles hauts et crédences sur le même mur
  const cuisson = poses.filter((p) => /plaque|piano|cuisiniere/.test(p.e.m.modele));
  const long1 = (p) => (horizontal(p.c.mur) ? p.c.x : p.c.y);
  for (const m of hottes) {
    const c = cuisson.shift() || poses.find((p) => p.e.m.dim[2] < 1.2);
    const p = c && poserSur(m, c.c.mur, long1(c));
    if (!p) return null;
    poses.push(p);
  }
  const lineaires = poses.filter((p) => !p.e.mural && p.e.m.dim[2] < 1.4);
  for (const m of [...plans, ...haut]) {
    let mieux = null;
    for (const b of lineaires) {
      const q = long1(b);
      for (const a of [q, q - b.e.m.dim[0] / 2 + m.dim[0] / 2, q + b.e.m.dim[0] / 2 - m.dim[0] / 2]) {
        const p = poserSur(m, b.c.mur, a);
        if (!p) continue;
        const voisin = Math.min(9, ...poses.filter((v) => v.e.mural && v.c.mur === b.c.mur).map((v) => Math.abs(Math.abs(long1(v) - a) - (v.e.m.dim[0] + m.dim[0]) / 2)));
        const note = voisin + r() * 0.05;
        if (!mieux || note < mieux.note) mieux = { note, p };
      }
    }
    if (!mieux) return null;
    poses.push(mieux.p);
  }
  return poses;
}
function noterCuisine(P, poses, S) {
  let n = 0;
  const bas = poses.filter((p) => !p.e.mural);
  const ev = bas.find((p) => p.e.type === 'Évier');
  const cu = bas.find((p) => /plaque|piano|cuisiniere/.test(p.e.m.modele));
  const fr = bas.find((p) => /frigo/.test(p.e.m.modele));
  const D = (a, b) => Math.hypot(a.c.x - b.c.x, a.c.y - b.c.y);
  if (ev && cu) { const d = D(ev, cu); n += Math.max(0, 0.95 - d) * 3 + Math.max(0, d - 2.4) * 0.8; }
  if (fr && ev) n += Math.max(0, D(fr, ev) - 2.6) * 0.7;
  if (fr && cu) n += Math.max(0, 0.9 - D(fr, cu)) * 2.5;
  if (ev && P.fenetres.length) n += Math.min(3, ...P.fenetres.map((f) => Math.hypot(f.x - ev.c.x, f.y - ev.c.y))) * 0.3 * S.lumiere;
  for (const p of bas) {
    if (p.e.m.dim[2] > 1.4) for (const f of P.fenetres) if (Math.hypot(f.x - p.c.x, f.y - p.c.y) < f.large / 2 + 0.55) n += 0.4;
    n += noter(P, p, poses, { ...S, fidele: 0, vide: 0 });
  }
  n += (new Set(bas.map((p) => p.c.mur)).size - 1) * 0.3;
  return n;
}

/* ---------- recherche ---------- */
const NEUTRE = { centre: 1, lumiere: 1, convivial: 1, flottant: 0.9, vide: 0.15, fidele: 0 };
export const INTENTIONS = [
  { cle: 'equilibre', nom: 'Équilibrée', S: { centre: 2 } },
  { cle: 'espace', nom: 'Espace au centre', S: { vide: 1.4, flottant: 3, centre: 0.4 } },
  { cle: 'lumiere', nom: 'Près des fenêtres', S: { lumiere: 3.4, centre: 0.5 } },
  { cle: 'convivial', nom: 'Regroupée', S: { convivial: 2.2, flottant: 0.15, vide: 0 } },
  { cle: 'douce', nom: 'Peu de changements', S: { fidele: 0.9 } },
  { cle: 'autre', nom: 'Tout autrement', S: { fidele: -0.7 } }
];
const RANG = { Lit: 9, Canapé: 8, Douche: 8, Baignoire: 8, 'Meuble TV': 7, Armoire: 7, Table: 6.5, 'Îlot': 6.5, 'Meuble vasque': 6, Bureau: 6, WC: 5.5, Dressing: 6, 'Télévision': 6 };

/** Calcul découpé en petites étapes, pour ne jamais bloquer l'écran. */
export function* chercher(projet, niveau, piece, options = {}) {
  // petite pièce pleine de portes : on accepte de s'en approcher davantage
  const liste = [];
  for (const souplesse of [1, 0.5, 0.2]) {
    liste.push(...yield* explorer(projet, niveau, piece, souplesse, options, liste));
    if (liste.length >= 3) break;
  }
  // un nom par proposition, sans doublon
  const vus = new Set();
  let n = 0;
  for (const d of liste) {
    if (vus.has(d.nom)) { n += 1; d.nom = n > 1 ? `Autre idée ${n}` : 'Autre idée'; }
    vus.add(d.nom);
  }
  return liste;
}
function* explorer(projet, niveau, piece, souplesse, { graine = 1 }, deja) {
  const P = lirePiece(projet, niveau, piece, souplesse);
  const F = former(projet, niveau, piece, P, souplesse);
  const { ensembles, cuisine, pos } = F;
  const hauteur = (m) => pos.get(m.id).z;
  const immobiles = F.immobiles.filter((m) => modele(m.modele).pose !== 'plafond' && modele(m.modele).pose !== 'dessus').map((m) => {
    const p = pos.get(m.id);
    const e = { cle: m.id, m, type: type(m), mod: modele(m.modele), membres: [membre(m, 0, 0)], tapis: [], solides: [], degagement: [], mural: modele(m.modele).pose === 'mur' };
    const d = demi(m);
    const b = { x0: p.x - d.x, x1: p.x + d.x, y0: p.y - d.y, y1: p.y + d.y, z0: p.z, z1: p.z + m.dim[2] };
    const mod = modele(m.modele);
    return { e, c: { x: p.x, y: p.y, rot: quart(m.rot) }, solides: mod.tapis || mod.rideau ? [] : [b], zones: [], tapis: mod.tapis ? [b] : [], fixe: true };
  });
  if (!ensembles.length && !cuisine.bas.length) return [];
  const r = alea(graine * 7919 + 13);
  const utiles = INTENTIONS.filter((I) => (I.cle !== 'lumiere' || P.fenetres.length) && (I.cle !== 'convivial' || ensembles.filter((e) => e.assise).length > 1 || ensembles.some((e) => e.type === 'Canapé')));
  const total = utiles.length;
  const lots = [];
  let fait = 0;

  for (const I of utiles) {
    const S = { ...NEUTRE, ...I.S };
    const trouvees = [];
    const essais = 16;
    for (let k = 0; k < essais; k += 1) {
      const tolerance = k > 10 && !trouvees.length ? 0.12 : 0;
      let base = [...immobiles];
      if (cuisine.bas.length) {
        let mieux = null;
        for (let i = 0; i < 70; i += 1) {
          const l = ligneCuisine(P, cuisine, immobiles, r, hauteur);
          if (l) { const n = noterCuisine(P, l, S) + r() * 0.5; if (!mieux || n < mieux.n) mieux = { n, l }; }
          if (i % 12 === 11) yield fait / total;
        }
        if (!mieux) continue;
        base = [...base, ...mieux.l];
      }
      const ordre = ensembles.map((e) => ({ e, n: (RANG[e.type] || (e.mural ? 0 : (COIN.has(e.type) || e.type === 'Tapis' ? 1 : 3))) + Math.min(1.5, e.aire) + r() * 2.2 })).sort((a, b) => b.n - a.n).map((q) => q.e);
      let poses = [...base];
      const placer = (e, bruit) => {
        let mieux = null;
        for (const c of candidats(P, e, poses, r)) {
          const p = essayer(P, e, c, poses, tolerance);
          if (!p) continue;
          const n = noter(P, p, poses, S) + r() * bruit;
          if (!mieux || n < mieux.n) mieux = { n, p };
        }
        if (mieux) poses.push(mieux.p);
        return Boolean(mieux);
      };
      let ok = true;
      for (const e of ordre) {
        if (!placer(e, 0.7)) { ok = false; break; }
        yield (fait + k / essais) / total;
      }
      if (!ok) continue;
      const juger = (L) => {
        const q = circuler(P, L);
        // un canapé qui tourne le dos ou le côté à la télé n'est pas une bonne proposition
        const c0 = L.find((p) => p.e.type === 'Canapé' && p.e.membres);
        const tv = L.find((p) => ['Meuble TV', 'Télévision'].includes(p.e.type));
        if (c0 && tv && angle(regard(c0.c.rot), tv.c.x - c0.c.x, tv.c.y - c0.c.y) < 0.7) q.bloques += 0.5;
        const n = L.filter((p) => !p.fixe && !p.e.cuisine).reduce((s, p) => s + noter(P, p, L, S), 0) + q.bloques * 6 - q.vide * (0.5 + S.vide);
        return { n, ...q };
      };
      let note = juger(poses);
      // on retire un ou deux ensembles et on les repose mieux
      for (let i = 0; i < 10 + ensembles.length * 3; i += 1) {
        const avant = poses;
        const sortis = new Set([ordre[Math.floor(r() * ordre.length)], ...(r() < 0.5 ? [ordre[Math.floor(r() * ordre.length)]] : [])]);
        poses = poses.filter((p) => !sortis.has(p.e));
        const bien = [...sortis].every((e) => placer(e, 0.25));
        const n2 = bien ? juger(poses) : null;
        if (n2 && n2.n < note.n) note = n2; else poses = avant;
        yield (fait + (k + 0.5) / essais) / total;
      }
      trouvees.push({ I, poses, ...note });
    }
    lots.push(trouvees.sort((a, b) => a.n - b.n));
    fait += 1;
  }

  // on garde des dispositions vraiment différentes
  const gros = (A) => A.poses.filter((p) => !p.fixe && !p.e.mural && p.e.aire > 0.12);
  const aireDe = (p) => p.e.m.dim[0] * p.e.m.dim[1];
  const ecart = (A, trouver) => {
    let s = 0;
    let t = 0;
    for (const p of A.poses) {
      if (p.fixe || p.e.mural || p.e.type === 'Tapis') continue;
      const q = trouver(p.e.cle);
      if (!q) continue;
      const w = 0.15 + aireDe(p);
      t += w;
      s += w * Math.min(1, Math.hypot(p.c.x - q.x, p.c.y - q.y) / 0.9 + (quart(p.c.rot) === quart(q.rot) ? 0 : 0.5));
    }
    return t ? s / t : 0;
  };
  const entre = (A, B) => ecart(A, (cle) => { const p = B.poses.find((q) => q.e.cle === cle); return p && p.c; });
  const actuel = (A) => ecart(A, (cle) => { const m = F.tous.find((q) => q.id === cle); return { ...pos.get(cle), rot: m.rot }; });
  const minimum = Math.min(...lots.flat().map((t) => t.bloques));
  const gardees = [];
  for (const lot of lots) {
    const choix = lot.find((A) => A.bloques <= minimum && actuel(A) > 0.08 && gardees.every((B) => entre(A, B) > 0.17));
    if (choix) gardees.push(choix);
  }
  // s'il en manque, on complète avec les suivantes
  const suite = lots.flat().filter((A) => A.bloques <= minimum).sort((a, b) => a.n - b.n);
  for (const [combien, seuil] of [[5, 0.11], [3, 0.05]]) {
    for (const A of suite) {
      if (gardees.length >= combien) break;
      if (!gardees.includes(A) && actuel(A) > seuil * 0.7 && gardees.every((B) => entre(A, B) > seuil)) gardees.push(A);
    }
  }
  const dejaVue = (A) => deja.some((d) => ecart(A, (cle) => d.places[cle]) < 0.05);
  return gardees.filter((A) => !dejaVue(A)).map((A) => ({ nom: A.I.nom, places: ecrire(P, F, A), faits: decrire(P, A, gros(A)) }));
}

/** Positions finales de chaque meuble, dans le format du projet. */
function ecrire(P, F, A) {
  const res = {};
  const mettre = (id, x, y, rot) => { res[id] = { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, rot: mod360(rot) }; };
  for (const p of A.poses) {
    if (p.fixe) continue;
    const a = p.c.rot * RAD;
    for (const q of p.e.membres) mettre(q.m.id, p.c.x + q.u * Math.cos(a) + q.v * Math.sin(a), p.c.y - q.u * Math.sin(a) + q.v * Math.cos(a), p.c.rot + q.r);
  }
  for (const { m, t } of F.sousLampe) {
    const o = res[t.id];
    if (!o) continue;
    const [p, q] = [F.pos.get(m.id), F.pos.get(t.id)];
    const a = (o.rot - t.rot) * RAD;
    const [dx, dy] = [p.x - q.x, p.y - q.y];
    mettre(m.id, o.x + dx * Math.cos(a) + dy * Math.sin(a), o.y - dx * Math.sin(a) + dy * Math.cos(a), m.rot + o.rot - t.rot);
  }
  // les objets posés suivent leur support, y compris l'un sur l'autre
  for (const l of F.suiveurs) {
    const o = res[l.support];
    if (!o) continue;
    const a = o.rot * RAD;
    mettre(l.id, o.x + l.u * Math.cos(a) + l.v * Math.sin(a), o.y - l.u * Math.sin(a) + l.v * Math.cos(a), o.rot + l.r);
  }
  return res;
}

/** Ce qu'il faut retenir d'une disposition, constaté sur le résultat. */
function decrire(P, A, gros) {
  const T = [];
  const de = (...types) => gros.find((p) => types.includes(p.e.type));
  const pres = (p) => P.fenetres.some((f) => Math.hypot(f.x - p.c.x, f.y - p.c.y) < 1.5 + p.e.m.dim[1] / 2);
  const canape = de('Canapé');
  const tele = A.poses.find((p) => ['Meuble TV', 'Télévision'].includes(p.e.type));
  if (canape && tele) {
    const a = angle(regard(canape.c.rot), tele.c.x - canape.c.x, tele.c.y - canape.c.y);
    if (a > 0.8) T.push('canapé face à la télé');
  }
  if (canape && !canape.c.mur) T.push('canapé détaché du mur');
  for (const [types, nom] of [[['Table'], 'table'], [['Bureau'], 'bureau'], [['Évier'], 'évier']]) {
    const p = de(...types) || A.poses.find((q) => types.includes(q.e.type));
    if (p && pres(p)) T.push(`${nom} près de la fenêtre`);
  }
  const lit = de('Lit');
  if (lit && lit.zones.filter((z) => z.cote).every((z) => z.x0 > -0.1 && z.y0 > -0.1 && z.x1 < P.L + 0.1 && z.y1 < P.l + 0.1)) T.push('lit accessible des deux côtés');
  const cuisine = new Set(A.poses.filter((p) => p.e.cuisine && !p.e.mural).map((p) => p.c.mur));
  if (cuisine.size === 1) T.push('cuisine sur un seul mur');
  if (cuisine.size === 2) T.push(cuisine.has('N') === cuisine.has('S') ? 'cuisine face à face' : 'cuisine en L');
  const v = A.vide.toFixed(1).replace('.', ',');
  T.push(`espace libre de ${v} × ${v} m`);
  const t = T.slice(-4).join(', ');
  return `${t[0].toUpperCase()}${t.slice(1)}.`;
}

/** Meubles que l'on peut demander de laisser en place. */
export function meublesPrincipaux(niveau, piece) {
  return niveau.meubles.filter((m) => {
    const mod = modele(m.modele);
    return m.piece === piece.id && mod.pose === 'sol' && !mod.tapis && !['Chaise', 'Tabouret', 'Siège'].includes(mod.type) && m.dim[0] * m.dim[1] > 0.12;
  });
}
