/* Contrôle des fichiers importés. Rien n'est repris tel quel : chaque champ
   attendu est vérifié puis recopié, le reste est ignoré. */
import { COTES, FORMES_CHEMINEE, OUVERTURES, coherent } from './plan.js?v=18';
import { MATIERES, REVETEMENTS } from './matieres.js?v=18';
import { PARTIES, modele } from './catalogue.js?v=18';
import { COULISSES, GARDES, MATIERES_ESCALIER, MOTIFS_CONTREMARCHE, PARTIES_CHEMINEE, FACADES, INTERRUPTEURS, PLINTHES, POIGNEES, POIGNEES_CUISINE, POIGNEES_PLACARD, PORTES, RAMPES, SYSTEMES, SYSTEMES_PORTE } from './finitions.js?v=18';

const FORMAT = 'amenagement-maison';

function texte(v, defaut) {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : defaut;
}
function nombre(v, min, max, quoi) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
    throw new Error(`Valeur incorrecte pour ${quoi}.`);
  }
  return v;
}
function identifiant(v, quoi) {
  if (typeof v !== 'string' || !/^[\w-]{1,40}$/.test(v)) throw new Error(`Identifiant incorrect pour ${quoi}.`);
  return v;
}
function liste(v, max, quoi) {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > max) throw new Error(`Liste incorrecte : ${quoi}.`);
  return v;
}

const couleur = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const parmi = (table, v) => typeof v === 'string' && Object.hasOwn(table, v);
/** Les finitions illisibles sont simplement ignorées : elles ne bloquent pas l'ouverture. */
function choixMatiere(v) {
  return v && parmi(MATIERES, v.m) && couleur(v.c) ? { m: v.m, c: v.c.toLowerCase() } : null;
}
function revetement(quoi, v) {
  if (!v || !parmi(REVETEMENTS[quoi], v.t) || !parmi(REVETEMENTS[quoi][v.t].motifs, v.motif) || !couleur(v.c)) return null;
  const f = { t: v.t, motif: v.motif, c: v.c.toLowerCase() };
  if (couleur(v.c2)) f.c2 = v.c2.toLowerCase();
  if (v.r === true) f.r = true;
  if (typeof v.k === 'number' && v.k >= 0.02 && v.k <= 2) f.k = v.k;
  return f;
}
function lireFinitions(v) {
  if (!v || typeof v !== 'object') return null;
  const f = {};
  const garder = (cle, valeur) => { if (valeur) f[cle] = valeur; };
  garder('mur', revetement('mur', v.mur));
  garder('sol', revetement('sol', v.sol));
  if (v.murs && typeof v.murs === 'object') {
    const murs = {};
    for (const c of COTES) { const r = revetement('mur', v.murs[c]); if (r) murs[c] = r; }
    f.murs = murs;
  }
  if (v.plafond && couleur(v.plafond.c)) f.plafond = { c: v.plafond.c, corniche: v.plafond.corniche === true };
  if (v.plinthe && parmi(PLINTHES, v.plinthe.style) && choixMatiere(v.plinthe.m)) {
    f.plinthe = { style: v.plinthe.style, h: Math.min(0.3, Math.max(0.03, Number(v.plinthe.h) || 0.07)), m: choixMatiere(v.plinthe.m) };
  }
  if (v.inter && parmi(INTERRUPTEURS, v.inter.style) && choixMatiere(v.inter.m)) f.inter = { style: v.inter.style, m: choixMatiere(v.inter.m) };
  for (const cle of ['robinet', 'facade', 'plan', 'metalCuisine', 'credence']) garder(cle, choixMatiere(v[cle]));
  if (parmi(FACADES, v.styleFacade)) f.styleFacade = v.styleFacade;
  if (parmi(POIGNEES_CUISINE, v.poigneeCuisine)) f.poigneeCuisine = v.poigneeCuisine;
  return Object.keys(f).length ? f : null;
}
function lireFini(v) {
  if (!v || typeof v !== 'object') return null;
  const f = {};
  if (parmi(PORTES, v.modele)) f.modele = v.modele;
  if (parmi(POIGNEES, v.poignee) || parmi(POIGNEES_PLACARD, v.poignee)) f.poignee = v.poignee;
  if (choixMatiere(v.m)) f.m = choixMatiere(v.m);
  for (const k of ['pm', 'pn', 'cm']) if (choixMatiere(v[k])) f[k] = choixMatiere(v[k]);
  return Object.keys(f).length ? f : null;
}

function lireCheminee(v) {
  if (!v || typeof v !== 'object') return null;
  const mat = {};
  for (const [k, q] of Object.entries(v.mat || {})) if (parmi(PARTIES_CHEMINEE, k) && choixMatiere(q)) mat[k] = choixMatiere(q);
  const f = {};
  if (parmi(FORMES_CHEMINEE, v.forme)) f.forme = v.forme;
  if (Object.keys(mat).length) f.mat = mat;
  return Object.keys(f).length ? f : null;
}

function lireEscalier(v) {
  if (!v || typeof v !== 'object') return null;
  const f = {};
  for (const k of Object.keys(MATIERES_ESCALIER)) if (choixMatiere(v[k])) f[k] = choixMatiere(v[k]);
  if (parmi(MOTIFS_CONTREMARCHE, v.motif)) f.motif = v.motif;
  if (parmi(GARDES, v.style)) f.style = v.style;
  if (parmi(RAMPES, v.rampe)) f.rampe = v.rampe;
  for (const k of ['tapis', 'limon', 'led']) if (typeof v[k] === 'boolean') f[k] = v[k];
  return Object.keys(f).length ? f : null;
}

/** Nombre de meubles que cette version de l'app ne sait pas afficher. */
export function inconnus(brut) {
  const niveaux = brut && Array.isArray(brut.niveaux) ? brut.niveaux : [];
  return niveaux.flatMap((n) => (n && Array.isArray(n.meubles) ? n.meubles : [])).filter((m) => m && !modele(m.modele)).length;
}

export function valider(brut) {
  if (!brut || typeof brut !== 'object' || brut.format !== FORMAT) {
    throw new Error('Ce fichier n\u2019est pas un projet de maison exporté par cette app.');
  }
  if (brut.version !== 1) throw new Error('Ce projet vient d\u2019une version plus récente de l\u2019app.');
  const axes = { x: {}, y: {} };
  for (const dim of ['x', 'y']) {
    const source = brut.axes && brut.axes[dim];
    if (!source || typeof source !== 'object') throw new Error('Il manque les axes des murs.');
    for (const [k, v] of Object.entries(source).slice(0, 80)) {
      axes[dim][identifiant(k, 'un axe')] = nombre(v, -200, 200, `l\u2019axe ${k}`);
    }
  }
  const vus = new Set();
  const unique = (v, quoi) => {
    const id = identifiant(v, quoi);
    if (vus.has(id)) throw new Error(`L\u2019identifiant ${id} est utilisé deux fois.`);
    vus.add(id);
    return id;
  };
  const paire = (v, dim) => {
    if (!Array.isArray(v) || v.length !== 2 || !v.every((k) => Object.hasOwn(axes[dim], k))) {
      throw new Error('Une pièce utilise un axe inconnu.');
    }
    return [v[0], v[1]];
  };
  const niveaux = liste(brut.niveaux, 5, 'les niveaux').map((n, i) => {
    const pieces = liste(n.pieces, 60, 'les pièces').map((p) => {
      const q = { id: unique(p.id, 'une pièce'), nom: texte(p.nom, 'Pièce'), type: texte(p.type, 'autre'), x: paire(p.x, 'x'), y: paire(p.y, 'y') };
      const f = lireFinitions(p.finitions);
      if (f) q.finitions = f;
      return q;
    });
    const connues = new Set(pieces.map((p) => p.id));
    const dansPiece = (v) => {
      if (!connues.has(v)) throw new Error('Un élément est rattaché à une pièce inconnue.');
      return v;
    };
    const cote = (v) => {
      if (!COTES.includes(v)) throw new Error('Côté de mur inconnu.');
      return v;
    };
    return {
      id: unique(n.id, 'un niveau'),
      nom: texte(n.nom, `Niveau ${i}`),
      hauteur: nombre(n.hauteur, 1.8, 6, 'la hauteur sous plafond'),
      pieces,
      ouvertures: liste(n.ouvertures, 200, 'les ouvertures').map((o) => {
        if (!Object.hasOwn(OUVERTURES, o.type)) throw new Error('Type d\u2019ouverture inconnu.');
        const fini = lireFini(o.fini);
        const vitree = o.type === 'fenetre' || o.type === 'portefenetre';
        return {
          ...(fini ? { fini } : {}),
          ...(o.type === 'placard' && parmi(SYSTEMES, o.systeme) && o.systeme !== 'battant' ? { systeme: o.systeme } : {}),
          ...(o.type === 'porte' && parmi(SYSTEMES_PORTE, o.systeme) && o.systeme !== 'battant' ? { systeme: o.systeme } : {}),
          ...(o.type === 'porte' && o.fermee === true ? { fermee: true } : {}),
          ...(o.type === 'placard' && Number.isInteger(o.vantaux) && o.vantaux >= 1 && o.vantaux <= 6 ? { vantaux: o.vantaux } : {}),
          ...(vitree && parmi(COULISSES, o.coulisse) && o.coulisse !== 'battant' ? { coulisse: o.coulisse, ...(o.ouvert === true ? { ouvert: true } : {}) } : {}),
          id: unique(o.id, 'une ouverture'),
          type: o.type,
          piece: dansPiece(o.piece),
          cote: cote(o.cote),
          pos: nombre(o.pos, 0, 200, 'la position d\u2019une ouverture'),
          largeur: nombre(o.largeur, 0.3, 8, 'la largeur d\u2019une ouverture'),
          hauteur: nombre(o.hauteur, 0.2, 6, 'la hauteur d\u2019une ouverture'),
          allege: nombre(o.allege ?? 0, 0, 5, 'l\u2019allège d\u2019une ouverture'),
          gonds: o.gonds === 'fin' ? 'fin' : 'debut',
          sens: o.sens === 'voisin' ? 'voisin' : 'piece'
        };
      }),
      objets: liste(n.objets, 40, 'les éléments fixes').map((o) => {
        if (o.type !== 'cheminee') throw new Error('Élément fixe inconnu.');
        const fini = lireCheminee(o.fini);
        return {
          ...(fini ? { fini } : {}),
          id: unique(o.id, 'un élément fixe'),
          type: o.type,
          piece: dansPiece(o.piece),
          cote: cote(o.cote),
          pos: nombre(o.pos, 0, 200, 'la position de la cheminée'),
          inverse: o.inverse === true
        };
      }),
      meubles: liste(n.meubles, 400, 'les meubles').filter((m) => m && modele(m.modele)).map((m) => {
        const mod = modele(m.modele);
        const mat = {};
        for (const [k, v] of Object.entries(m.mat || {})) if (parmi(PARTIES, k) && choixMatiere(v)) mat[k] = choixMatiere(v);
        const dim = Array.isArray(m.dim) && m.dim.length === 3 ? m.dim.map((v) => nombre(v, 0.002, 12, 'les dimensions d\u2019un meuble')) : [...mod.dim];
        const q = {
          id: unique(m.id, 'un meuble'),
          modele: mod.id,
          piece: dansPiece(m.piece),
          x: nombre(m.x, -50, 200, 'la position d\u2019un meuble'),
          y: nombre(m.y, -50, 200, 'la position d\u2019un meuble'),
          rot: nombre(m.rot, -3600, 3600, 'la rotation d\u2019un meuble'),
          dim,
          mat
        };
        if (typeof m.z === 'number' && Number.isFinite(m.z)) q.z = Math.min(6, Math.max(0, m.z));
        else if (m.sur === true) q.sur = true;
        if (m.libre === true) q.libre = true;
        const opt = {};
        for (const [k, [, choix, depart]] of Object.entries(mod.reglages || {})) if (m.opt && parmi(choix, m.opt[k]) && m.opt[k] !== depart) opt[k] = m.opt[k];
        if (Object.keys(opt).length) q.opt = opt;
        if (m.fixe === true) q.fixe = true;
        if (m.masque === true) q.masque = true;
        if (m.halo && typeof m.halo === 'object') {
          const borne = (v, min, max, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
          q.halo = { a: borne(m.halo.a, 8, 50, 24), i: borne(m.halo.i, -40, 80, 8), f: borne(m.halo.f, 0.1, 2, 1) };
        }
        if (typeof m.nom === 'string' && m.nom.trim()) q.nom = texte(m.nom, '');
        return q;
      })
    };
  });
  if (!niveaux.length || niveaux.some((n) => !n.pieces.length)) throw new Error('Le projet ne contient aucune pièce.');
  const escaliers = liste(brut.escaliers, 6, 'les escaliers').map((e) => ({
    id: unique(e.id, 'un escalier'),
    bas: identifiant(e.bas, 'un escalier'),
    haut: identifiant(e.haut, 'un escalier'),
    ...(lireEscalier(e.fini) ? { fini: lireEscalier(e.fini) } : {}),
    sens: COTES.includes(e.sens) ? e.sens : 'S',
    virage: COTES.includes(e.virage) ? e.virage : null,
    ...(typeof e.avance === 'number' && e.avance > 0 && e.avance <= 2 ? { avance: e.avance } : {}),
    fin: typeof e.fin === 'string' && (Object.hasOwn(axes.x, e.fin) || Object.hasOwn(axes.y, e.fin)) ? e.fin : null
  }));
  const projet = { format: FORMAT, version: 1, nom: texte(brut.nom, 'Ma maison'), axes, niveaux, escaliers };
  if (!coherent(projet)) throw new Error('Des pièces se chevauchent ou sont trop petites dans ce fichier.');
  return projet;
}
