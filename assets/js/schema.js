/* Contrôle des fichiers importés. Rien n'est repris tel quel : chaque champ
   attendu est vérifié puis recopié, le reste est ignoré. */
import { COTES, OUVERTURES, coherent } from './plan.js';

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
    const pieces = liste(n.pieces, 60, 'les pièces').map((p) => ({
      id: unique(p.id, 'une pièce'),
      nom: texte(p.nom, 'Pièce'),
      type: texte(p.type, 'autre'),
      x: paire(p.x, 'x'),
      y: paire(p.y, 'y')
    }));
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
        return {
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
        return {
          id: unique(o.id, 'un élément fixe'),
          type: o.type,
          piece: dansPiece(o.piece),
          cote: cote(o.cote),
          pos: nombre(o.pos, 0, 200, 'la position de la cheminée'),
          inverse: o.inverse === true
        };
      })
    };
  });
  if (!niveaux.length || niveaux.some((n) => !n.pieces.length)) throw new Error('Le projet ne contient aucune pièce.');
  const escaliers = liste(brut.escaliers, 6, 'les escaliers').map((e) => ({
    id: unique(e.id, 'un escalier'),
    bas: identifiant(e.bas, 'un escalier'),
    haut: identifiant(e.haut, 'un escalier'),
    sens: COTES.includes(e.sens) ? e.sens : 'S',
    virage: COTES.includes(e.virage) ? e.virage : null,
    fin: typeof e.fin === 'string' && (Object.hasOwn(axes.x, e.fin) || Object.hasOwn(axes.y, e.fin)) ? e.fin : null
  }));
  const projet = { format: FORMAT, version: 1, nom: texte(brut.nom, 'Ma maison'), axes, niveaux, escaliers };
  if (!coherent(projet)) throw new Error('Des pièces se chevauchent ou sont trop petites dans ce fichier.');
  return projet;
}
