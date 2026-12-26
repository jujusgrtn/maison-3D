/* Finitions : réglages de départ, choix proposés et ambiances prêtes à l'emploi. */
import { REVETEMENTS } from './matieres.js?v=17';

const L = (c) => ({ m: 'laque', c });
export const PORTES = { pleine: 'Lisse', panneaux: 'Moulurée', vitree: 'Vitrée', verriere: 'Verrière', cannage: 'Cannage', lames: 'Rainurée', miroir: 'Miroir', persienne: 'Persiennes' };
export const POIGNEES = { bec: 'Béquille', plate: 'Barre plate', bouton: 'Bouton', ronde: 'Béquille ronde' };
export const POIGNEES_PLACARD = { simple: 'Petite barre', plate: 'Barre plate', longue: 'Grande barre', bouton: 'Bouton', aucune: 'Sans poignée' };
export const SYSTEMES = { battant: 'Battantes', coulissant: 'Coulissantes', pliant: 'Pliantes' };
/** Nombre de vantaux d'un placard : celui choisi, sinon selon la largeur. */
export function nbVantaux(o, largeur) {
  const s = o.systeme || 'battant';
  const auto = s === 'coulissant' ? Math.max(2, Math.round(largeur / 0.9)) : (s === 'pliant' ? Math.max(2, 2 * Math.round(largeur / 0.8)) : Math.max(1, largeur < 0.7 ? 1 : 2 * Math.max(1, Math.round(largeur / 1.5))));
  const n = o.vantaux || auto;
  return s === 'pliant' ? Math.max(2, 2 * Math.round(n / 2)) : (s === 'coulissant' ? Math.max(2, n) : n);
}
export const INTERRUPTEURS = { carre: 'Carré', rond: 'Rond', levier: 'À levier' };
export const PLINTHES = { droite: 'Droite', moulure: 'Moulurée', aucune: 'Aucune' };
export const FACADES = { lisse: 'Lisse', cadre: 'À cadre', cannele: 'Cannelée', cannage: 'Cannage', gorge: 'Sans poignée' };
export const POIGNEES_CUISINE = { barre: 'Barre fine', rainuree: 'Barre rainurée', bouton: 'Bouton', aucune: 'Aucune' };
export const COULISSES = { battant: 'À battants', rails: 'Coulissante, un vantail sur l\u2019autre', galandage: 'À galandage, rentre dans le mur' };

const DEPART = {
  mur: { t: 'peinture', motif: 'mate', c: '#f5f3ee' },
  murs: {},
  sol: null,
  plafond: { c: '#fbfaf7', corniche: false },
  plinthe: { style: 'droite', h: 0.07, m: L('#ffffff') },
  inter: { style: 'carre', m: L('#ffffff') },
  robinet: null,
  facade: null,
  plan: null,
  styleFacade: null,
  poigneeCuisine: null,
  credence: null,
  metalCuisine: null
};
export function finitions(piece) {
  return { ...DEPART, ...(piece.finitions || {}) };
}

const MENUISERIES = {
  porte: { modele: 'pleine', m: L('#f6f4ef') },
  entree: { modele: 'panneaux', m: L('#4a2c22') },
  placard: { modele: 'pleine', m: L('#b9bd9b'), poignee: 'simple' },
  garage: { modele: 'pleine', m: L('#ffffff') }
};
export function finiOuverture(o) {
  return { modele: 'pleine', m: L('#ffffff'), poignee: 'bec', pm: { m: 'metal', c: '#c3c7c8' }, ...(MENUISERIES[o.type] || {}), ...(o.fini || {}) };
}

/** Revêtement neuf pour un type donné. */
export function revetementNeuf(quoi, t, ancien) {
  const def = REVETEMENTS[quoi][t];
  const f = { t, motif: Object.keys(def.motifs)[0], c: def.c };
  if (def.c2) f.c2 = (ancien && ancien.c2) || def.c2;
  return f;
}

const mur = (c, motif = 'mate') => ({ t: 'peinture', motif, c });
const metal = (c) => ({ m: 'metal', c });
export const AMBIANCES = [
  {
    nom: 'Terracotta',
    f: { mur: mur('#efe6d8'), accent: mur('#c8744a', 'chaux'), sol: { t: 'parquet', motif: 'lames', c: '#e3c9a3' }, robinet: metal('#c79a55'), facade: L('#f7f3ec'), plan: { m: 'bois', c: '#cfa878' } }
  },
  {
    nom: 'Naturel clair',
    f: { mur: mur('#f7f3ec'), sol: { t: 'parquet', motif: 'chevron', c: '#efe4d2' }, robinet: metal('#c79a55'), facade: { m: 'bois', c: '#e3c9a3' }, plan: { m: 'pierre', c: '#e6d9c4' } }
  },
  {
    nom: 'Taupe',
    f: { mur: mur('#efe6d8'), accent: mur('#ab947c'), sol: { t: 'parquet', motif: 'lames', c: '#efe4d2' }, robinet: metal('#c79a55'), facade: L('#cdb597'), plan: { m: 'bois', c: '#8d6240' } }
  },
  {
    nom: 'Pierre et laiton',
    f: { mur: { t: 'carrelage', motif: 'grand', c: '#cdb597', c2: '#c8744a' }, accent: mur('#c8744a', 'chaux'), sol: { t: 'carrelage', motif: 'grand', c: '#cdb597', c2: '#a94f2c' }, robinet: metal('#c79a55'), facade: { m: 'bois', c: '#8d6240' }, plan: { m: 'pierre', c: '#e6d9c4' } }
  },
  {
    nom: 'Gris minéral',
    f: { mur: mur('#f7f3ec', 'chaux'), accent: { t: 'carrelage', motif: 'grand', c: '#959a97', c2: '#c8744a' }, sol: { t: 'carrelage', motif: 'grand', c: '#959a97', c2: '#a94f2c' }, robinet: metal('#c3c7c8'), facade: { m: 'bois', c: '#a89682' }, plan: { m: 'ceramique', c: '#ffffff' } }
  },
  {
    nom: 'Ciment fleuri',
    f: { mur: mur('#efe6d8'), accent: mur('#c8744a'), sol: { t: 'carrelage', motif: 'rosace', c: '#efe6d8', c2: '#c8744a' }, robinet: metal('#c79a55'), facade: { m: 'bois', c: '#cfa878' }, plan: { m: 'bois', c: '#cfa878' } }
  },
  {
    nom: 'Sauge',
    f: { mur: mur('#f7f3ec'), accent: mur('#b9bd9b'), sol: { t: 'parquet', motif: 'batons', c: '#cfa878' }, robinet: metal('#c79a55'), facade: L('#b9bd9b'), plan: { m: 'bois', c: '#cfa878' } }
  },
  {
    nom: 'Beige minéral',
    f: { mur: mur('#efe6d8', 'chaux'), accent: { t: 'mineral', motif: 'travertin', c: '#e3d3bd' }, sol: { t: 'parquet', motif: 'lames', c: '#d9bd95' }, robinet: metal('#c79a55'), facade: L('#c9b9a3'), styleFacade: 'gorge', plan: { m: 'pierre', c: '#e6d9c4' } }
  },
  {
    nom: 'Bois et terre',
    f: { mur: mur('#cdb597', 'chaux'), accent: { t: 'lambris', motif: 'tasseaux', c: '#8d6240', c2: '#f7f3ec' }, sol: { t: 'carrelage', motif: 'grand', c: '#d8c7ad', c2: '#a94f2c' }, robinet: metal('#26282a'), facade: { m: 'bois', c: '#8d6240' }, plan: { m: 'bois', c: '#b78a5a' } }
  },
  {
    nom: 'Nuit',
    f: { mur: mur('#f7f3ec'), accent: mur('#3f5560'), sol: { t: 'parquet', motif: 'lames', c: '#8d6240' }, robinet: metal('#26282a'), facade: L('#3f5560'), plan: { m: 'marbre', c: '#f4f1ec' } }
  }
];

/** Cheminée : parties réglables et matières de départ. */
export const PARTIES_CHEMINEE = {
  hotte: ['Hotte', 'mural', L('#f5f3ee')], corps: ['Corps et socle', 'mural', L('#d3bd94')], poutre: ['Poutre', 'plan', L('#8a5836')],
  linteau: ['Sole et linteau', 'mural', L('#8d5a44')], insert: ['Insert', 'menuiserie', L('#1d1f1f')], metal: ['Barres de l\u2019insert', 'metal', L('#9aa09e')]
};
export function finiCheminee(o) {
  const f = o.fini || {};
  return { forme: f.forme || 'origine', mat: Object.fromEntries(Object.entries(PARTIES_CHEMINEE).map(([k, v]) => [k, (f.mat && f.mat[k]) || v[2]])) };
}
