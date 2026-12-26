/* État de l'app : projet ouvert, sélection, annuler / rétablir. */
import { coherent } from './plan.js?v=14';

const LIMITE = 80;
const ecouteurs = new Set();
let passe = [];
let futur = [];
let dernierGroupe = null;
let dernierTemps = 0;

export const etat = {
  projet: null,
  niveau: 0,
  vue: 'dessus',
  piece: null,
  ouverture: null,
  meuble: null,
  mode: 'cloison',
  soir: false,
  onglet: 'plan',
  fiche: false
};

const copie = (v) => JSON.parse(JSON.stringify(v));

export function ecouter(fn) { ecouteurs.add(fn); }
export function prevenir(quoi) { for (const fn of ecouteurs) fn(quoi); }

export function charger(projet) {
  etat.projet = copie(projet);
  etat.niveau = 0;
  etat.piece = null;
  etat.ouverture = null;
  etat.meuble = null;
  passe = [];
  futur = [];
  dernierGroupe = null;
  prevenir('charge');
}

/** Modifie le projet. « groupe » fusionne les petits pas successifs en une seule étape d'annulation. */
export function modifier(fn, groupe = null) {
  const avant = copie(etat.projet);
  const resultat = fn(etat.projet);
  if (resultat === false || !coherent(etat.projet)) {
    etat.projet = avant;
    return false;
  }
  const t = Date.now();
  if (!groupe || groupe !== dernierGroupe || t - dernierTemps > 1000) {
    passe.push(avant);
    if (passe.length > LIMITE) passe.shift();
  }
  dernierGroupe = groupe;
  dernierTemps = t;
  futur = [];
  prevenir('projet');
  return true;
}

export function finGroupe() { dernierGroupe = null; }

function nettoyer() {
  const n = etat.projet.niveaux[etat.niveau];
  if (!n.pieces.some((p) => p.id === etat.piece)) etat.piece = null;
  if (!n.ouvertures.some((q) => q.id === etat.ouverture)) etat.ouverture = null;
  if (!n.meubles.some((q) => q.id === etat.meuble)) etat.meuble = null;
}

export function annuler() {
  if (!passe.length) return;
  futur.push(etat.projet);
  etat.projet = passe.pop();
  dernierGroupe = null;
  nettoyer();
  prevenir('projet');
}
export function retablir() {
  if (!futur.length) return;
  passe.push(etat.projet);
  etat.projet = futur.pop();
  dernierGroupe = null;
  nettoyer();
  prevenir('projet');
}
export const peutAnnuler = () => passe.length > 0;
export const peutRetablir = () => futur.length > 0;

export function choisir(piece, ouverture = null, meuble = null) {
  etat.piece = piece;
  etat.ouverture = ouverture;
  etat.meuble = meuble;
  etat.fiche = Boolean(meuble);
  prevenir('selection');
}
export function niveauActif() { return etat.projet.niveaux[etat.niveau]; }
export function pieceActive() { return niveauActif().pieces.find((p) => p.id === etat.piece) || null; }
export function ouvertureActive() { return niveauActif().ouvertures.find((q) => q.id === etat.ouverture) || null; }
export function meubleActif() { return niveauActif().meubles.find((q) => q.id === etat.meuble) || null; }
