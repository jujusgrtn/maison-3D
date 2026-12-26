/* Onglet Calques : tous les éléments d'une pièce, pour les trouver, les masquer ou les verrouiller. */
import { choisir, etat, meubleActif, modifier, niveauActif, prevenir } from './etat.js?v=17';
import { NOMS_COTES, OUVERTURES, resoudre } from './plan.js?v=17';
import { modele } from './catalogue.js?v=17';
import { vignette } from './vignettes.js?v=17';
import { ouvrir, regarder } from './vue.js?v=17';
import { estOuvert, nbPortes } from './mobilier.js?v=17';
import { nomMeuble, tailleCm } from './panneau-meubles.js?v=17';
import { verrouiller } from './panneau-agencement.js?v=17';
import { dire, el, icone, ouvrirSection } from './champs.js?v=17';

const DESSINS = {
  oeil: ['M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  masque: ['M4 4l16 16', 'M9.500 5.800A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6 7.600A17 17 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9'],
  libre: ['M6 11h12v9H6z', 'M8 11V7.500a4 4 0 0 1 7.600-1.700'],
  fixe: ['M6 11h12v9H6z', 'M8 11V7.500a4 4 0 0 1 8 0V11']
};
const GROUPES = [
  ['Posés sur un meuble', (x) => x.pose === 'dessus'],
  ['Au plafond', (x) => x.pose === 'plafond' || x.voileHaut],
  ['Au mur', (x) => x.pose === 'mur'],
  ['Au sol', () => true]
];
const ORDRE = ['Au sol', 'Au mur', 'Posés sur un meuble', 'Au plafond'];

const dansPiece = (piece) => niveauActif().meubles.filter((m) => m.piece === piece.id);

/** Numérote les éléments qui portent le même nom. */
function noms(liste) {
  const total = new Map();
  for (const m of liste) total.set(nomMeuble(m), (total.get(nomMeuble(m)) || 0) + 1);
  const rang = new Map();
  return new Map(liste.map((m) => {
    const n = nomMeuble(m);
    if (total.get(n) < 2) return [m.id, n];
    rang.set(n, (rang.get(n) || 0) + 1);
    return [m.id, `${n} (${rang.get(n)})`];
  }));
}

function changerTous(piece, fn) {
  modifier((p) => { for (const m of p.niveaux[etat.niveau].meubles) if (m.piece === piece.id) fn(m); });
}
function masquer(id, oui) {
  modifier((p) => {
    const m = p.niveaux[etat.niveau].meubles.find((q) => q.id === id);
    if (oui) m.masque = true; else delete m.masque;
  });
}

function ligne(m, nom) {
  const choisi = etat.meuble === m.id;
  const mod = modele(m.modele);
  const toile = el('canvas', { 'aria-hidden': 'true', width: 2, height: 2 });
  vignette(mod, toile);
  return el('li', { class: `calque-ligne${choisi ? ' choisi' : ''}${m.masque ? ' masque' : ''}` },
    el('div', { class: 'rang' },
      el('button', { type: 'button', class: 'nom', 'data-cle': `calque-${m.id}`, 'data-calque': m.id, 'aria-pressed': String(choisi), onclick: () => {
        if (choisi) { choisir(m.piece); return; }
        choisir(m.piece, null, m.id);
        regarder(m.id);
        if (m.masque) dire('Cet élément est masqué. Touche l\u2019œil pour le revoir.');
      } }, toile, el('span', {}, el('strong', {}, nom), el('small', {}, `${tailleCm(m.dim)} cm`))),
      el('button', { type: 'button', class: 'bouton icone', 'data-cle': `oeil-${m.id}`, 'aria-label': `Masquer : ${nom}`, 'aria-pressed': String(Boolean(m.masque)), onclick: () => masquer(m.id, !m.masque) }, icone(DESSINS[m.masque ? 'masque' : 'oeil'])),
      el('button', { type: 'button', class: 'bouton icone', 'data-cle': `verrou-${m.id}`, 'aria-label': `Verrouiller : ${nom}`, 'aria-pressed': String(Boolean(m.fixe)), onclick: () => verrouiller(m.id, !m.fixe) }, icone(DESSINS[m.fixe ? 'fixe' : 'libre']))),
    choisi ? el('button', { type: 'button', class: 'bouton plein', 'data-cle': 'calque-regler', onclick: () => { etat.fiche = 'reglages'; prevenir('panneau'); } }, 'Couleurs, taille et réglages') : null);
}

const lien = (nom, valeur, cle, fn) => el('li', {}, el('button', { type: 'button', 'data-cle': cle, onclick: fn }, nom, valeur ? el('span', { class: 'valeur' }, valeur) : null));

/** Murs, sol, ouvertures et cheminée : chaque ligne ouvre ses réglages. */
function structure(piece, aller) {
  const n = niveauActif();
  const finition = (section) => () => { ouvrirSection(section); aller('finitions', piece.id, section); };
  const ouvertures = n.ouvertures.map((o) => ({ o, t: resoudre(etat.projet, n, o) })).filter(({ t }) => t && (t.piece === piece || t.voisin === piece));
  return el('ul', { class: 'liste' },
    lien('Murs', '', 'calque-murs', finition('Murs')),
    lien('Sol', '', 'calque-sol', finition('Sol')),
    lien('Plafond', '', 'calque-plafond', finition('Plafond')),
    n.objets.some((o) => o.piece === piece.id) ? lien('Cheminée', '', 'calque-cheminee', finition('Cheminée')) : null,
    ...ouvertures.map(({ o, t }) => {
      const autre = t.piece === piece ? t.voisin : t.piece;
      return lien(OUVERTURES[o.type].nom, autre ? `vers ${autre.nom}` : `mur ${NOMS_COTES[o.cote]}`, `calque-${o.id}`, () => aller('plan', piece.id, null, o.id));
    }));
}

/** Contenu de l'onglet. « aller » ouvre un autre onglet sur la bonne rubrique. */
export function panneauCalques(piece, aller) {
  if (!piece) {
    const n = niveauActif();
    return [
      el('p', { class: 'note' }, 'Choisis une pièce pour voir tout ce qu\u2019elle contient.'),
      el('ul', { class: 'liste' }, ...n.pieces.filter((p) => p.type !== 'escalier').map((p) => {
        const k = dansPiece(p).length;
        return lien(p.nom, k ? `${k} élément${k > 1 ? 's' : ''}` : 'vide', `calques-${p.id}`, () => choisir(p.id));
      }))
    ];
  }
  const liste = dansPiece(piece);
  const N = noms(liste);
  const range = new Map(ORDRE.map((k) => [k, []]));
  for (const m of liste) range.get(GROUPES.find(([, f]) => f(modele(m.modele)))[0]).push(m);
  const caches = liste.filter((m) => m.masque).length;
  const ouvrables = etat.vue === 'visite' ? liste.filter((m) => nbPortes(m.id)).map((m) => m.id) : [];
  const ouverts = ouvrables.some(estOuvert);
  const tousFixes = liste.length > 0 && liste.every((m) => m.fixe);
  return [
    liste.length ? el('p', { class: 'note' }, 'Touche un nom pour le sélectionner dans la pièce, l\u2019œil pour le masquer, le cadenas pour le bloquer.')
      : el('p', { class: 'note' }, 'Aucun meuble ici pour l\u2019instant. Ajoute-en depuis l\u2019onglet Meubles.'),
    liste.length ? el('div', { class: 'duo' },
      el('button', { type: 'button', class: 'bouton', 'data-cle': 'calques-voir', onclick: () => changerTous(piece, (m) => { if (caches) delete m.masque; else m.masque = true; }) }, caches ? 'Tout afficher' : 'Tout masquer'),
      el('button', { type: 'button', class: 'bouton', 'data-cle': 'calques-verrou', onclick: () => changerTous(piece, (m) => { if (tousFixes) delete m.fixe; else m.fixe = true; }) }, tousFixes ? 'Tout libérer' : 'Tout verrouiller')) : null,
    ouvrables.length ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'calques-ouvrir', onclick: () => ouvrir(ouvrables, null, !ouverts) }, ouverts ? 'Fermer toutes les portes' : 'Ouvrir toutes les portes') : null,
    ...ORDRE.filter((k) => range.get(k).length).flatMap((k) => [
      el('h3', {}, k),
      el('ul', { class: 'calques' }, ...range.get(k).sort((a, b) => N.get(a.id).localeCompare(N.get(b.id), 'fr', { numeric: true })).map((m) => ligne(m, N.get(m.id))))
    ]),
    el('h3', {}, 'La pièce'),
    structure(piece, aller)
  ];
}

/** Amène la ligne du meuble choisi sous les yeux. */
export function montrerCalque(zone) {
  const m = meubleActif();
  const b = m && zone.querySelector(`[data-calque="${m.id}"]`);
  if (b) b.closest('li').scrollIntoView({ block: 'nearest' });
}
