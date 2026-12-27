/* Catalogue : la liste des modèles, leurs dimensions et leurs matières de départ. */
import { Atelier } from './atelier.js?v=18';
import { FABRIQUE } from './meubles.js?v=18';
import { FABRIQUE_PLUS } from './meubles-plus.js?v=18';
import { FABRIQUE_ANGLE } from './meubles-angle.js?v=18';
import { FABRIQUE_ATELIER } from './meubles-atelier.js?v=18';
import { estSpecial, matiere, special } from './matieres.js?v=18';

export const RAYONS = [
  ['salon', 'Salon'], ['cuisine', 'Cuisine'], ['repas', 'Salle à manger'], ['chambre', 'Chambres'], ['bain', 'Salle de bain'],
  ['bureau', 'Bureau'], ['entree', 'Entrée'], ['cellier', 'Cellier'], ['garage', 'Garage et atelier'], ['rangement', 'Rangements'], ['lumiere', 'Luminaires'],
  ['tapis', 'Tapis'], ['rideaux', 'Rideaux'], ['plante', 'Plantes'], ['deco', 'Déco']
];

/** Parties modifiables : [nom affiché, usage]. */
export const PARTIES = {
  tissu: ['Tissu', 'tissu'], bois: ['Bois', 'bois'], structure: ['Structure', 'structure'], plateau: ['Plateau', 'plateau'],
  facade: ['Façades', 'facade'], plan: ['Plan de travail', 'plan'], caisson: ['Caissons', 'structure'], cuve: ['Évier', 'ceramique'],
  robinet: ['Robinetterie', 'robinet'], assise: ['Assise', 'bois'], pied: ['Pieds', 'structure'], metal: ['Métal et poignées', 'metal'],
  fibre: ['Tressage', 'fibre'], cannage: ['Cannage', 'fibre'], coussin: ['Coussins et textiles', 'tissu'], couette: ['Couette', 'tissu'], plaid: ['Plaid', 'tissu'],
  tapis: ['Tapis', 'tapis'], motif: ['Motif', 'tapis'], motif2: ['Second motif', 'tapis'], cadre: ['Cadre', 'metal'], abat: ['Abat-jour', 'abat'],
  verreabat: ['Verre', 'abat'], pot: ['Pot ou vase', 'pot'], ceramique: ['Céramique', 'ceramique'], receveur: ['Receveur', 'ceramique'],
  tablier: ['Habillage', 'mural'], coffrage: ['Coffrage', 'mural'], mural: ['Revêtement', 'mural'], hotte: ['Hotte', 'mural'],
  carrosserie: ['Couleur', 'metal'], socle: ['Socle', 'plan'], laque: ['Profilé', 'menuiserie'], accent: ['Couleur', 'metal'],
  voile: ['Voilage', 'voile'], miroir: ['Miroir', 'miroir'], fond: ['Fond', 'objet'], lumiere: ['Lumière', 'lumiere'], feuille: ['Feuillage', 'feuillage'], feuilleclaire: ['Feuillage clair', 'feuillage'],
  pampa: ['Plumes', 'feuillage'], tronc: ['Tiges', 'bois'], literie: ['Draps et oreillers', 'tissu'], verre: ['Vitrage', 'vitre'], couvercle: ['Couvercles', 'bois'],
  livre1: ['Livres et objets, couleur 1', 'objet'], livre2: ['Livres et objets, couleur 2', 'objet'], livre3: ['Livres et objets, couleur 3', 'objet'],
  fruit1: ['Fruits, couleur 1', 'objet'], fruit2: ['Fruits, couleur 2', 'objet'], papier: ['Rouleau', 'objet'],
  projcentre: ['Lumière : centre', 'lumiere'], projbord: ['Lumière : bord du cercle', 'lumiere'], projtour: ['Lumière : autour', 'lumiere'], cuir2: ['Coussinets', 'tissu'],
  inox: ['Détails inox', 'metal'], vitro: ['Verre du four ou de la plaque', 'electro'], noir: ['Détails sombres', 'menuiserie'], blanc: ['Détails clairs', 'menuiserie']
};
/** Petits détails : réglables, mais cités dans la liste seulement s'ils ont été changés. */
export const DETAILS = new Set(Object.keys(PARTIES).slice(Object.keys(PARTIES).indexOf('fond')));

const B = (c) => ({ m: 'bois', c });
const T = (c, m = 'lin') => ({ m, c });
const L = (c) => ({ m: 'laque', c });
const CLAIR = B('#e3c9a3');
const CHENE = B('#cfa878');
const NOYER = B('#8d6240');
const LAITON = { m: 'metal', c: '#c79a55' };
const NOIR = { m: 'metal', c: '#26282a' };
const INOX = { m: 'metal', c: '#c3c7c8' };
const TERRA = '#c06a40';
const BLANC = L('#ffffff');
const CASSE = L('#f7f3ec');
const TRAV = { m: 'pierre', c: '#e6d9c4' };
const ROTIN = { m: 'rotin', c: '#d3b283' };
const CANNAGE = { m: 'cannage', c: '#d3b283' };

const DEFAUTS = {
  tissu: T('#dccbb2'), bois: CHENE, structure: CHENE, plateau: CHENE, facade: CASSE, plan: CHENE, caisson: CASSE, cuve: { m: 'ceramique', c: '#ffffff' },
  robinet: LAITON, assise: CHENE, pied: CHENE, metal: LAITON, fibre: CANNAGE, coussin: T(TERRA), couette: T('#eee5d6'), plaid: T('#8f7b68'),
  tapis: { m: 'jute', c: '#d3b283' }, motif: L('#c8744a'), motif2: L('#e2b094'), cadre: CHENE, abat: ROTIN, verreabat: { m: 'verre', c: '#e4f0f0' },
  pot: { m: 'terre', c: '#b9653f' }, ceramique: { m: 'ceramique', c: '#ffffff' }, receveur: { m: 'ceramique', c: '#ffffff' }, tablier: BLANC, coffrage: CASSE,
  mural: { m: 'zellige', c: '#f7f3ec' }, hotte: CASSE, carrosserie: L('#ffffff'), socle: { m: 'marbre', c: '#f4f1ec' }, laque: BLANC, accent: L('#4a5d68'),
  cannage: CANNAGE, livre1: L('#c8744a'), livre2: L('#e9dcc6'), livre3: L('#7d8a6a'), fond: L('#f7f3ec'), papier: BLANC, couvercle: CHENE,
  miroir: { m: 'miroir', c: '#dfe7e8' }, fruit1: L('#d98a3d'), fruit2: L('#b9bd5b'),
  voile: { m: 'verre', c: '#ffffff' }, vitro: { m: 'verrelaque', c: '#17191b' }, noir: L('#232526'), blanc: L('#fbfaf7'), inox: INOX, verre: { m: 'verre', c: '#e4f0f0' }, literie: T('#fbf8f2'), tronc: L('#7a5d44'),
  projcentre: { m: 'lumiere', c: '#8f6bff' }, projbord: { m: 'lumiere', c: '#ff2f8e' }, projtour: { m: 'lumiere', c: '#ff7a2f' }, cuir2: { m: 'cuir', c: '#a5653a' },
  feuille: { m: 'feuillage', c: '#5f7d4a' }, feuilleclaire: { m: 'feuillage', c: '#8fa585' }, pampa: { m: 'feuillage', c: '#dcc6a0' }, lumiere: { m: 'lumiere', c: '#fff3d6' }
};

const LISTE = [];
/** id, nom, rayon, type, fabrique, options, [l, p, h], matières, extra */
function m(id, nom, rayon, type, fn, o, dim, mat = {}, extra = {}) {
  LISTE.push({ id, nom, rayon, type, fn, o, dim, mat, pose: 'sol', ...extra });
}
const MUR = (z, extra) => ({ pose: 'mur', z, adosse: true, ...extra });
const DOS = { adosse: true };
const SUP = { support: true };
const DOSSUP = { adosse: true, support: true };
const PLAF = { pose: 'plafond' };
const SUR = { pose: 'dessus' };
const c = (...t) => ({ cases: t.map((x) => (typeof x === 'string' ? { t: x } : x)) });

/* salon */
m('canape-2', 'Canapé 2 places', 'salon', 'Canapé', 'canape', { places: 2 }, [1.7, 0.95, 0.82], {}, { ...DOS, support: 0.44 });
m('canape-3', 'Canapé 3 places', 'salon', 'Canapé', 'canape', { places: 3 }, [2.25, 0.95, 0.82], {}, { ...DOS, support: 0.44 });
m('canape-angle-d', 'Canapé d\u2019angle à droite', 'salon', 'Canapé', 'canape', { angle: 1 }, [2.7, 1.75, 0.8], {}, { ...DOS, support: 0.44 });
m('canape-angle-g', 'Canapé d\u2019angle à gauche', 'salon', 'Canapé', 'canape', { angle: -1 }, [2.7, 1.75, 0.8], {}, { ...DOS, support: 0.44 });
m('canape-rond', 'Canapé arrondi bouclette', 'salon', 'Canapé', 'canape', { places: 1, rond: true, hp: 0.02, bras: 0.24, hbras: 0.64 }, [2.1, 1, 0.76], { tissu: T('#eee5d6', 'boucle') }, { ...DOS, support: 0.44 });
m('canape-velours', 'Canapé velours', 'salon', 'Canapé', 'canape', { places: 2, hp: 0.15, bras: 0.13 }, [2, 0.9, 0.84], { tissu: T('#c06a40', 'velours'), coussin: T('#eee5d6'), pied: LAITON }, { ...DOS, support: 0.44 });
m('canape-cuir', 'Canapé cuir', 'salon', 'Canapé', 'canape', { places: 3, bras: 0.16 }, [2.15, 0.92, 0.8], { tissu: { m: 'cuir', c: '#a5653a' }, coussin: T('#eee5d6') }, { ...DOS, support: 0.44 });
m('canape-lit', 'Canapé convertible', 'salon', 'Canapé', 'convertible', { places: 2, hp: 0.04, bras: 0.15 }, [1.95, 0.98, 0.86], { tissu: T('#bda88d') }, { ...DOS, support: 0.44 });
m('meridienne', 'Méridienne', 'salon', 'Canapé', 'canape', { places: 1, sansBras: true, hp: 0.14 }, [0.9, 1.5, 0.78], { tissu: T('#a3aa86', 'velours') }, { ...DOS, support: 0.44 });
m('fauteuil-club', 'Fauteuil', 'salon', 'Fauteuil', 'fauteuil', {}, [0.86, 0.88, 0.8], {}, {});
m('fauteuil-boule', 'Fauteuil enveloppant', 'salon', 'Fauteuil', 'fauteuil', { style: 'boule' }, [0.86, 0.84, 0.74], { tissu: T('#eee5d6', 'boucle') });
m('fauteuil-bois', 'Fauteuil bois et tissu', 'salon', 'Fauteuil', 'fauteuil', { style: 'bois' }, [0.7, 0.8, 0.82]);
m('fauteuil-rotin', 'Fauteuil en rotin', 'salon', 'Fauteuil', 'fauteuil', { style: 'rotin' }, [0.74, 0.7, 0.84], { fibre: ROTIN, metal: NOIR, tissu: T('#eee5d6') });
m('pouf-rond', 'Pouf cannelé', 'salon', 'Pouf', 'pouf', { style: 'cannele' }, [0.5, 0.5, 0.42], { tissu: T(TERRA, 'velours') }, SUP);
m('pouf-jute', 'Pouf en jute', 'salon', 'Pouf', 'pouf', { style: 'tresse' }, [0.55, 0.55, 0.36], { fibre: { m: 'jute', c: '#d3b283' } }, SUP);
m('pouf-carre', 'Repose-pieds', 'salon', 'Pouf', 'pouf', {}, [0.7, 0.55, 0.4], {}, SUP);
m('table-cannelee', 'Table basse cannelée', 'salon', 'Table basse', 'tableBasse', { style: 'cannelee' }, [0.85, 0.85, 0.36], { bois: B('#efe4d2'), plateau: B('#efe4d2') }, SUP);
m('table-galet', 'Table basse galet', 'salon', 'Table basse', 'tableBasse', { style: 'galet' }, [1.15, 0.7, 0.36], { plateau: TRAV }, SUP);
m('table-gigogne', 'Tables gigognes', 'salon', 'Table basse', 'tableBasse', { style: 'gigogne' }, [1, 0.8, 0.44], {}, SUP);
m('table-basse-bois', 'Table basse en bois', 'salon', 'Table basse', 'tableBasse', { tablette: true }, [1.1, 0.6, 0.4], {}, SUP);
m('table-basse-bloc', 'Table basse bloc', 'salon', 'Table basse', 'tableBasse', { style: 'bloc' }, [1.1, 0.65, 0.34], {}, SUP);
m('bout-canape', 'Bout de canapé', 'salon', 'Table basse', 'tableBasse', { forme: 'rond' }, [0.45, 0.45, 0.5], {}, SUP);
m('meuble-tv', 'Meuble TV suspendu', 'salon', 'Meuble TV', 'meuble', { cols: [c('p'), c('p'), c('p')], assise: 'suspendu', poi: 'aucune' }, [1.9, 0.4, 0.34], {}, MUR(0.22, SUP));
m('meuble-tv-cannage', 'Meuble TV cannage', 'salon', 'Meuble TV', 'meuble', { cols: [c('p'), c('o', 'o'), c('p')], style: 'cannage', hp: 0.16, pied: 'bois', poi: 'bouton' }, [1.6, 0.4, 0.52], {}, DOSSUP);
m('meuble-tv-bas', 'Meuble TV tiroirs', 'salon', 'Meuble TV', 'meuble', { cols: [c('t'), c('o'), c('t')], assise: 'socle', hp: 0.05, face: 'facade' }, [1.8, 0.42, 0.42], { facade: CHENE }, DOSSUP);
m('tele-55', 'Téléviseur 55 pouces', 'salon', 'Télévision', 'tele', { pied: true }, [1.23, 0.22, 0.76], {}, SUR);
m('tele-mur', 'Téléviseur mural 65 pouces', 'salon', 'Télévision', 'tele', {}, [1.45, 0.05, 0.83], {}, MUR(0.9));
m('enfilade-cannage', 'Buffet cannage', 'salon', 'Buffet', 'meuble', { cols: [c('p'), c('p'), c('p')], style: 'cannage', hp: 0.17, pied: 'bois', poi: 'bouton' }, [1.5, 0.42, 0.8], {}, DOSSUP);
m('enfilade-cannelee', 'Buffet cannelé', 'salon', 'Buffet', 'meuble', { cols: [c('p'), c('p'), c('p')], style: 'cannele', assise: 'socle', hp: 0.06, poi: 'aucune' }, [1.6, 0.42, 0.76], {}, DOSSUP);

/* cuisine */
const bas = (id, nom, o, l, extra = {}) => m(id, nom, 'cuisine', 'Meuble bas', 'cuisineBas', o, [l, 0.62, 0.9], {}, { ...DOSSUP, cuisine: true, ...extra });
bas('bas-porte', 'Bas 1 porte', { cols: [c({ t: 'p', d: 1 })] }, 0.6);
bas('bas-2portes', 'Bas 2 portes', { cols: [c({ t: 'p', d: 2 })] }, 0.8);
bas('bas-tiroirs', 'Bas 3 tiroirs', { cols: [c({ t: 't', h: 0.6 }, 't', 't')] }, 0.6);
bas('bas-casseroles', 'Bas casseroliers', { cols: [c('t', 't')] }, 0.8);
bas('bas-etroit', 'Bas étroit', { cols: [c({ t: 'p', d: 1 })] }, 0.3);
bas('bas-ouvert', 'Bas ouvert', { cols: [c({ t: 'o', n: 1 })] }, 0.6);
m('bas-angle', 'Bas d\u2019angle', 'cuisine', 'Meuble bas', 'cuisineAngle', {}, [0.95, 0.95, 0.9], {}, { ...DOSSUP, cuisine: true, coin: true });
bas('evier-1', 'Évier 1 bac', { cols: [c({ t: 'p', d: 2 })], evier: 1 }, 0.8, { type: 'Évier' });
bas('evier-2', 'Évier 2 bacs', { cols: [c({ t: 'p', d: 2 })], evier: 2 }, 1.2, { type: 'Évier' });
bas('lave-vaisselle', 'Lave-vaisselle intégré', { cols: [c({ t: 'p', d: 1, bascule: 'bas', dedans: 'lave' })], lave: true }, 0.6, { type: 'Électroménager' });
bas('four-plaque', 'Four et plaque', { four: true, plaque: true }, 0.6, { type: 'Électroménager' });
bas('plaque-tiroirs', 'Plaque sur tiroirs', { cols: [c({ t: 't', h: 0.6 }, 't', 't')], plaque: true }, 0.8, { type: 'Électroménager' });
const haut = (id, nom, o, dim, z = 1.4) => m(id, nom, 'cuisine', 'Meuble haut', 'cuisineHaut', o, dim, {}, MUR(z, { cuisine: true }));
haut('haut-porte', 'Haut 1 porte', { cols: [c({ t: 'p', d: 1 })] }, [0.6, 0.36, 0.65]);
haut('haut-2portes', 'Haut 2 portes', { cols: [c({ t: 'p', d: 2 })] }, [0.8, 0.36, 0.65]);
haut('haut-vitre', 'Haut vitré', { cols: [c({ t: 'v', d: 2 })] }, [0.8, 0.36, 0.65]);
haut('haut-ouvert', 'Haut ouvert', { ouvert: true }, [0.8, 0.3, 0.65]);
m('colonne-four', 'Colonne four et micro-ondes', 'cuisine', 'Colonne', 'colonne', { four: true }, [0.6, 0.62, 2.05], {}, { ...DOS, cuisine: true });
m('colonne-frigo', 'Réfrigérateur intégré', 'cuisine', 'Colonne', 'colonne', { cases: [{ t: 'p', h: 1.4, d: 1, dedans: 'frigo' }, { t: 'p', h: 0.7, d: 1, dedans: 'congel' }] }, [0.6, 0.62, 2.05], {}, { ...DOS, cuisine: true });
m('colonne-range', 'Colonne garde-manger', 'cuisine', 'Colonne', 'colonne', {}, [0.6, 0.62, 2.05], {}, { ...DOS, cuisine: true });
m('frigo', 'Réfrigérateur', 'cuisine', 'Électroménager', 'frigo', {}, [0.6, 0.66, 1.85], { metal: INOX, carrosserie: INOX }, DOS);
m('frigo-us', 'Réfrigérateur américain', 'cuisine', 'Électroménager', 'frigo', { americain: true }, [0.91, 0.72, 1.78], { metal: INOX, carrosserie: INOX }, DOS);
m('frigo-retro', 'Réfrigérateur rétro', 'cuisine', 'Électroménager', 'frigo', { retro: true }, [0.6, 0.66, 1.6], { metal: INOX, carrosserie: L('#efe6d8') }, DOS);
m('piano', 'Piano de cuisson', 'cuisine', 'Électroménager', 'piano', {}, [0.9, 0.62, 0.91], { carrosserie: L('#3a3c3c') }, DOSSUP);
m('cuisiniere', 'Cuisinière', 'cuisine', 'Électroménager', 'piano', {}, [0.6, 0.62, 0.9], { metal: INOX }, DOSSUP);
m('hotte-inox', 'Hotte murale', 'cuisine', 'Hotte', 'hotte', {}, [0.6, 0.48, 0.55], { metal: INOX }, MUR(1.5));
m('hotte-cloche', 'Hotte maçonnée', 'cuisine', 'Hotte', 'hotte', { style: 'cloche' }, [1, 0.5, 0.6], {}, MUR(1.5));
m('ilot', 'Îlot central', 'cuisine', 'Îlot', 'ilot', {}, [1.6, 0.8, 0.92], {}, { ...SUP, cuisine: true });
m('ilot-snack', 'Îlot avec coin repas', 'cuisine', 'Îlot', 'ilot', { snack: true }, [1.8, 1, 0.92], {}, { ...SUP, cuisine: true });
m('plan', 'Plan de travail seul', 'cuisine', 'Plan et crédence', 'planTravail', {}, [1.2, 0.64, 0.038], {}, MUR(0.862, { cuisine: true, support: true }));
m('credence', 'Crédence', 'cuisine', 'Plan et crédence', 'credence', {}, [1.8, 0.012, 0.5], {}, MUR(0.9));
m('credence-led', 'Crédence éclairée', 'cuisine', 'Plan et crédence', 'credence', { led: true }, [1.8, 0.012, 0.5], {}, MUR(0.9));
m('desserte', 'Desserte à roulettes', 'cuisine', 'Îlot', 'desserte', {}, [0.8, 0.45, 0.86], { metal: NOIR }, SUP);
m('poubelle', 'Poubelle', 'cuisine', 'Accessoire', 'poubelle', {}, [0.3, 0.3, 0.62], { metal: INOX });
m('vaisselle', 'Vaisselle', 'cuisine', 'Accessoire', 'vaisselle', {}, [0.45, 0.25, 0.09], { pot: { m: 'terre', c: '#ead8c3' } }, SUR);
m('fruits', 'Coupe de fruits', 'cuisine', 'Accessoire', 'fruits', {}, [0.28, 0.28, 0.15], { pot: { m: 'bois', c: '#b78a5a' } }, SUR);

/* repas */
const table = (id, nom, o, dim, mat) => m(id, nom, 'repas', 'Table', 'table', o, dim, mat, SUP);
table('table-ovale', 'Table ovale', { forme: 'ovale', pied: 'colonnes' }, [2, 1, 0.75]);
table('table-bois', 'Table rectangulaire', {}, [1.8, 0.9, 0.75]);
table('table-metal', 'Table pieds métal', { pied: 'u' }, [1.8, 0.9, 0.75], { structure: NOIR });
table('table-ferme', 'Table tréteaux', { pied: 'treteau' }, [2, 0.95, 0.76]);
table('table-ronde', 'Table ronde', { forme: 'rond', pied: 'croix' }, [1.2, 1.2, 0.75]);
table('table-tulipe', 'Table tulipe', { forme: 'rond', pied: 'tulipe' }, [1.1, 1.1, 0.74], { plateau: { m: 'marbre', c: '#f4f1ec' }, structure: BLANC });
table('table-bistrot', 'Table bistrot', { forme: 'rond', pied: 'tulipe' }, [0.7, 0.7, 0.75], { plateau: { m: 'marbre', c: '#f4f1ec' }, structure: NOIR });
const chaise = (id, nom, o, dim, mat, type = 'Chaise') => m(id, nom, 'repas', type, 'chaise', o, dim, mat, { support: o.hAssise || 0.46 });
chaise('chaise-coque', 'Chaise enveloppante', { style: 'coque' }, [0.56, 0.54, 0.78], { tissu: T('#eee5d6', 'boucle') });
chaise('chaise-tissu', 'Chaise tissu', { style: 'tissu' }, [0.47, 0.54, 0.84]);
chaise('chaise-velours', 'Chaise velours', { style: 'coque' }, [0.54, 0.54, 0.8], { tissu: T(TERRA, 'velours'), pied: LAITON });
chaise('chaise-cannage', 'Chaise cannage', { style: 'cannage' }, [0.46, 0.5, 0.82]);
chaise('chaise-bistrot', 'Chaise bistrot', { style: 'bistrot' }, [0.42, 0.48, 0.88], { pied: NOYER, assise: NOYER });
chaise('chaise-barreaux', 'Chaise à barreaux', { style: 'barreaux' }, [0.46, 0.48, 0.82]);
chaise('tabouret-bar', 'Tabouret de bar', { style: 'tabouret', haut: true, hAssise: 0.65 }, [0.4, 0.4, 0.65], {}, 'Tabouret');
chaise('tabouret-dossier', 'Tabouret à dossier', { style: 'cannage', haut: true, hAssise: 0.65 }, [0.44, 0.46, 0.95], {}, 'Tabouret');
chaise('tabouret-bas', 'Tabouret bas', { style: 'tabouret' }, [0.36, 0.36, 0.45], {}, 'Tabouret');
m('banc-bois', 'Banc en bois', 'repas', 'Banc', 'banc', {}, [1.5, 0.35, 0.45], {}, SUP);
m('banc-tissu', 'Banquette', 'repas', 'Banc', 'banc', { tissu: true }, [1.2, 0.42, 0.46], {}, SUP);
m('vaisselier', 'Vaisselier vitré', 'repas', 'Vaisselier', 'meuble', { cols: [c({ t: 'v', h: 1.5, d: 2 }, { t: 'p', h: 0.9, d: 2 })], style: 'cadre', hp: 0.12, pied: 'bois', poi: 'bouton' }, [1, 0.42, 1.85], {}, DOS);
m('buffet-haut', 'Buffet haut cannage', 'repas', 'Vaisselier', 'meuble', { cols: [c('p'), c('p')], style: 'cannage', hp: 0.18, pied: 'bois', poi: 'bouton' }, [0.9, 0.4, 1.3], {}, DOSSUP);
m('buffet-bas', 'Buffet 4 portes', 'repas', 'Vaisselier', 'meuble', { cols: [c('p'), c('p'), c('p'), c('p')], style: 'cadre', hp: 0.14, pied: 'bois', face: 'facade' }, [1.8, 0.45, 0.85], { facade: L('#b9bd9b') }, DOSSUP);

/* chambre */
const lit = (id, nom, o, dim, mat) => m(id, nom, 'chambre', 'Lit', 'lit', o, dim, mat, { ...DOS, support: 0.54 });
lit('lit-tissu', 'Lit tête tissu 160', {}, [1.68, 2.15, 1.1]);
lit('lit-capiton', 'Lit tête matelassée 160', { capiton: true }, [1.68, 2.15, 1.15], { tissu: T('#bda88d', 'velours') });
lit('lit-cannage', 'Lit cannage 160', { tete: 'cannage' }, [1.68, 2.12, 1.1]);
lit('lit-cannele', 'Lit tasseaux 160', { tete: 'cannele', large: 0.5 }, [2.18, 2.12, 1.05]);
lit('lit-arche', 'Lit tête arrondie 160', { tete: 'arche' }, [1.68, 2.12, 1.15]);
lit('lit-coffre', 'Lit coffre 160', { coffre: true }, [1.68, 2.15, 1.05], { tissu: T('#eee5d6', 'boucle') });
lit('lit-tiroirs', 'Lit à tiroirs 140', { tete: 'planche', coffre: true, tiroirs: true }, [1.48, 2.05, 0.95]);
lit('lit-baldaquin', 'Lit à baldaquin 160', { tete: 'planche', baldaquin: true }, [1.72, 2.15, 2]);
lit('lit-180', 'Lit tête tissu 180', {}, [1.88, 2.15, 1.15], { tissu: T('#8f7b68') });
lit('lit-140', 'Lit bois 140', { tete: 'planche' }, [1.48, 2.05, 0.95]);
lit('lit-90', 'Lit simple 90', { tete: 'planche', plaid: false }, [0.98, 2.05, 0.9]);
m('berceau', 'Lit bébé', 'chambre', 'Lit', 'berceau', {}, [1.26, 0.66, 0.9], {}, DOS);
const chevet = (id, nom, o, dim, mat, extra = DOSSUP) => m(id, nom, 'chambre', 'Chevet', 'meuble', o, dim, mat, extra);
chevet('chevet-tiroir', 'Chevet tiroir et niche', { cols: [c('t', 'o')], hp: 0.12, pied: 'bois', poi: 'bouton' }, [0.45, 0.38, 0.52]);
chevet('chevet-cannage', 'Chevet cannage', { cols: [c('p')], style: 'cannage', hp: 0.16, pied: 'bois', poi: 'bouton' }, [0.42, 0.36, 0.55]);
chevet('chevet-suspendu', 'Chevet suspendu', { cols: [c('t')], assise: 'suspendu', poi: 'aucune' }, [0.45, 0.32, 0.18], {}, MUR(0.42, SUP));
m('chevet-rond', 'Chevet rond cannelé', 'chambre', 'Chevet', 'tableBasse', { style: 'cannelee' }, [0.42, 0.42, 0.48], {}, SUP);
const commode = (id, nom, o, dim, mat) => m(id, nom, 'chambre', 'Commode', 'meuble', o, dim, mat, DOSSUP);
commode('commode-3', 'Commode 3 tiroirs', { cols: [c('t', 't', 't')], hp: 0.14, pied: 'bois', poi: 'bouton' }, [0.9, 0.45, 0.82]);
commode('commode-6', 'Commode 6 tiroirs', { cols: [c('t', 't', 't'), c('t', 't', 't')], hp: 0.12, pied: 'bois', face: 'facade' }, [1.4, 0.45, 0.8], { facade: CASSE });
commode('commode-cannelee', 'Commode cannelée', { cols: [c('t', 't', 't')], style: 'cannele', assise: 'socle', hp: 0.05, poi: 'aucune' }, [1, 0.45, 0.8]);
commode('chiffonnier', 'Chiffonnier', { cols: [c('t', 't', 't', 't', 't')], hp: 0.12, pied: 'bois', poi: 'bouton' }, [0.5, 0.4, 1.15]);
const armoire = (id, nom, o, dim, mat, type = 'Armoire') => m(id, nom, 'chambre', type, 'armoire', o, dim, mat, DOS);
armoire('armoire-2', 'Armoire 2 portes', { tiroir: true }, [1, 0.58, 2], { facade: CHENE });
armoire('armoire-cadre', 'Armoire moulurée', { facade: 'cadre', assise: 'pieds', poi: 'bouton' }, [1.2, 0.58, 1.95]);
armoire('armoire-cannage', 'Armoire cannage', { facade: 'cannage', assise: 'pieds', poi: 'bouton' }, [1, 0.55, 1.9], { facade: CHENE });
armoire('armoire-coulissante', 'Armoire coulissante', { coulissante: true }, [1.8, 0.64, 2.05], { facade: CHENE });
armoire('armoire-miroir', 'Armoire coulissante miroir', { coulissante: true, miroir: true }, [1.8, 0.64, 2.05]);
armoire('dressing', 'Dressing ouvert', { dressing: true }, [1.8, 0.55, 2.05], { facade: CHENE }, 'Dressing');
m('portant', 'Portant à vêtements', 'chambre', 'Dressing', 'portant', {}, [1.1, 0.48, 1.55], { metal: NOIR });
m('coiffeuse', 'Coiffeuse', 'chambre', 'Coiffeuse', 'coiffeuse', {}, [0.95, 0.42, 1.35], { facade: CHENE }, DOS);
m('bout-lit', 'Bout de lit', 'chambre', 'Banc', 'banc', { tissu: true }, [1.2, 0.42, 0.45], { tissu: T('#eee5d6', 'boucle') }, SUP);

/* salle de bain */
const vasque = (id, nom, o, dim, mat) => m(id, nom, 'bain', 'Meuble vasque', 'vasque', o, dim, { facade: CHENE, plan: { m: 'ceramique', c: '#ffffff' }, ...mat }, DOSSUP);
vasque('vasque-60', 'Meuble vasque 60', { serviette: true }, [0.6, 0.46, 0.86]);
vasque('vasque-80', 'Meuble vasque 80', { led: true }, [0.8, 0.46, 0.86]);
vasque('vasque-double', 'Double vasque', { n: 2, led: true }, [1.2, 0.5, 0.86]);
vasque('vasque-pierre', 'Double vasque en pierre', { n: 2, led: true, tiroirs: 1, hm: 0.4 }, [1.4, 0.52, 0.86], { plan: TRAV, facade: NOYER });
vasque('vasque-posee', 'Vasque posée', { posee: true, tiroirs: 1, hm: 0.3 }, [0.9, 0.48, 0.9], { plan: CHENE, ceramique: { m: 'terre', c: '#ead8c3' } });
vasque('vasque-posee-2', 'Deux vasques posées', { posee: true, n: 2, hm: 0.4 }, [1.4, 0.5, 0.9], { plan: CHENE });
m('lave-mains', 'Lave-mains', 'bain', 'Meuble vasque', 'laveMains', {}, [0.45, 0.25, 0.84], { facade: CHENE }, DOS);
m('wc-suspendu', 'WC suspendu', 'bain', 'WC', 'wc', { suspendu: true }, [0.9, 0.7, 1.12], {}, DOSSUP);
m('wc-pose', 'WC à poser', 'bain', 'WC', 'wc', {}, [0.38, 0.66, 0.8], { robinet: INOX }, DOS);
/** Réglages propres à un modèle : clé → [nom, { choix: libellé }, choix de départ]. */
const REGLAGES_DOUCHE = (vitre, style) => ({
  vitre: ['Place de la vitre', { gauche: 'Devant, à gauche', droite: 'Devant, à droite', cotegauche: 'Sur le côté gauche', cotedroit: 'Sur le côté droit', angleg: 'Devant et côté gauche', angled: 'Devant et côté droit', ferme: 'Devant, avec une porte', cabineg: 'Porte devant, vitre à gauche', cabined: 'Porte devant, vitre à droite', aucune: 'Sans vitre' }, vitre],
  receveur: ['Type de receveur', { plat: 'Extra-plat', sureleve: 'Surélevé', caniveau: 'Aucun : sol carrelé et caniveau', lattes: 'Caillebotis en bois' }, 'plat'],
  style: ['Style de vitre', { lisse: 'Transparente', cannelee: 'Cannelée', verriere: 'Verrière' }, style],
  colonne: ['Colonne de douche', { fond: 'Mur du fond', gauche: 'Mur de gauche', droite: 'Mur de droite' }, 'fond']
});
const douche = (id, nom, vitre, style, dim, mat) => m(id, nom, 'bain', 'Douche', 'douche', {}, dim, mat, { ...DOS, sansOmbre: true, reglages: REGLAGES_DOUCHE(vitre, style) });
douche('douche-italienne', 'Douche à l\u2019italienne', 'gauche', 'lisse', [1.4, 0.9, 2], { receveur: TRAV });
douche('douche-verriere', 'Douche verrière', 'gauche', 'verriere', [1.2, 0.9, 2], { metal: NOIR, robinet: NOIR });
douche('douche-cabine', 'Cabine d\u2019angle', 'cabined', 'lisse', [0.9, 0.9, 2], { metal: INOX, robinet: INOX });
m('baignoire-ilot', 'Baignoire îlot', 'bain', 'Baignoire', 'baignoire', { ilot: true }, [1.65, 0.75, 0.58]);
m('baignoire', 'Baignoire encastrée', 'bain', 'Baignoire', 'baignoire', {}, [1.7, 0.75, 0.56], { tablier: { m: 'zellige', c: '#f7f3ec' } }, DOS);
m('seche-serviettes', 'Sèche-serviettes', 'bain', 'Accessoire', 'secheServiette', {}, [0.5, 0.1, 1.2], { metal: { m: 'metal', c: '#f3f3f0' } }, MUR(0.6));
m('porte-serviette', 'Porte-serviette', 'bain', 'Accessoire', 'porteServiette', {}, [0.55, 0.09, 0.6], {}, MUR(0.75));
m('derouleur', 'Dérouleur papier', 'bain', 'Accessoire', 'porteServiette', { rouleau: true }, [0.16, 0.09, 0.16], {}, MUR(0.62));
m('miroir-led', 'Miroir rétroéclairé', 'bain', 'Miroir', 'miroir', { forme: 'rect', led: true }, [1.1, 0.04, 0.65], {}, MUR(1.1));
m('miroir-led-rond', 'Miroir rond rétroéclairé', 'bain', 'Miroir', 'miroir', { led: true }, [0.75, 0.04, 0.75], {}, MUR(1.1));
m('colonne-bain', 'Colonne de rangement', 'bain', 'Rangement', 'meuble', { cols: [c({ t: 'p', d: 1 }, { t: 'o', h: 0.7, n: 1 }, { t: 'p', d: 1 })], assise: 'suspendu', poi: 'aucune' }, [0.38, 0.32, 1.6], {}, MUR(0.3));
m('niche-bain', 'Niche éclairée', 'bain', 'Rangement', 'etagereMurale', { n: 4, cube: true, led: true, garni: true }, [0.5, 0.2, 1.5], {}, MUR(0.4));

/* bureau */
const bureau = (id, nom, o, dim, mat) => m(id, nom, 'bureau', 'Bureau', 'bureau', o, dim, mat, DOSSUP);
bureau('bureau-tiroirs', 'Bureau à tiroirs', { tiroirs: true }, [1.2, 0.6, 0.75], { facade: CHENE });
bureau('bureau-treteaux', 'Bureau sur tréteaux', { style: 'treteau' }, [1.5, 0.7, 0.75], { structure: NOIR });
bureau('bureau-caisson', 'Bureau avec caisson', { style: 'caisson' }, [1.4, 0.65, 0.75]);
bureau('bureau-debout', 'Bureau assis-debout', { style: 'assisdebout' }, [1.4, 0.7, 0.74], { structure: { m: 'metal', c: '#f3f3f0' } });
m('secretaire', 'Secrétaire', 'bureau', 'Bureau', 'secretaire', {}, [0.95, 0.55, 1.05], { facade: CHENE }, DOS);
m('chaise-bureau', 'Fauteuil de bureau', 'bureau', 'Siège', 'chaise', { style: 'bureau', pivot: true, hAssise: 0.48 }, [0.62, 0.62, 1], { metal: NOIR, tissu: T('#8f7b68') });
m('chaise-bureau-coque', 'Siège pivotant', 'bureau', 'Siège', 'chaise', { style: 'coque', pivot: true, hAssise: 0.48 }, [0.58, 0.56, 0.82], { tissu: T('#eee5d6', 'boucle') });
m('caisson', 'Caisson à tiroirs', 'bureau', 'Rangement', 'meuble', { cols: [c('t', 't', 't')], assise: 'socle', hp: 0.05, face: 'facade' }, [0.42, 0.5, 0.58], {}, SUP);
m('ecran', 'Écran et clavier', 'bureau', 'Informatique', 'ecran', {}, [0.62, 0.45, 0.5], { metal: INOX }, SUR);
m('portable', 'Ordinateur portable', 'bureau', 'Informatique', 'ecran', { portable: true }, [0.33, 0.24, 0.23], { metal: INOX }, SUR);

/* entrée */
m('console-cannage', 'Console', 'entree', 'Console', 'meuble', { cols: [c('t'), c('t')], hp: 0.62, pied: 'bois', poi: 'bouton' }, [1, 0.32, 0.8], {}, DOSSUP);
m('console-metal', 'Console fine', 'entree', 'Console', 'bureau', { style: 'droit' }, [1.1, 0.3, 0.8], { structure: NOIR }, DOSSUP);
m('chaussures', 'Meuble à chaussures', 'entree', 'Chaussures', 'meuble', { cols: [c({ t: 't', poi: 'aucune' }, { t: 't', poi: 'aucune' }, { t: 't', poi: 'aucune' })], assise: 'suspendu', face: 'facade' }, [0.75, 0.2, 1.1], {}, MUR(0.12, SUP));
m('banc-chaussures', 'Banc à chaussures', 'entree', 'Chaussures', 'banc', { coffre: true, ouvert: true }, [1, 0.38, 0.48], {}, DOSSUP);
m('banc-coffre', 'Banc coffre', 'entree', 'Chaussures', 'banc', { coffre: true }, [1, 0.4, 0.48], { facade: CHENE }, DOSSUP);
m('patere', 'Patères murales', 'entree', 'Vestiaire', 'patere', {}, [0.7, 0.1, 0.16], {}, MUR(1.6));
m('vestiaire', 'Vestiaire garni', 'entree', 'Vestiaire', 'patere', { tablette: true, garni: true }, [0.9, 0.24, 0.26], {}, MUR(1.55));
m('porte-manteau', 'Porte-manteau', 'entree', 'Vestiaire', 'porteManteau', {}, [0.5, 0.5, 1.75]);

/* cellier */
m('lave-linge', 'Lave-linge', 'cellier', 'Électroménager', 'laveLinge', {}, [0.6, 0.6, 0.85], { metal: INOX }, DOSSUP);
m('lave-seche', 'Lave-linge et sèche-linge', 'cellier', 'Électroménager', 'laveLinge', { duo: true }, [0.6, 0.6, 0.85], { metal: INOX }, DOS);
m('chauffe-eau', 'Chauffe-eau', 'cellier', 'Électroménager', 'chauffeEau', {}, [0.45, 0.45, 0.8], { metal: INOX }, MUR(1.15));
m('evier-cellier', 'Évier de service', 'cellier', 'Évier', 'cuisineBas', { cols: [c({ t: 'p', d: 2 })], evier: 1 }, [0.8, 0.6, 0.9], { facade: BLANC, robinet: INOX }, DOSSUP);
m('garde-manger', 'Étagères garde-manger', 'cellier', 'Étagère', 'garde', {}, [0.8, 0.32, 1.95], { fibre: ROTIN }, DOS);
m('garde-manger-large', 'Grand garde-manger', 'cellier', 'Étagère', 'garde', {}, [1.3, 0.35, 1.95], { fibre: ROTIN }, DOS);
m('aspirateur', 'Aspirateur mural', 'cellier', 'Accessoire', 'aspirateur', {}, [0.25, 0.2, 1.15], {}, MUR(0.25));

/* rangements */
m('biblio', 'Bibliothèque', 'rangement', 'Bibliothèque', 'bibliotheque', { garni: true }, [0.8, 0.3, 1.9], {}, DOS);
m('biblio-large', 'Grande bibliothèque', 'rangement', 'Bibliothèque', 'bibliotheque', { garni: true, bas: true }, [1.6, 0.34, 1.95], { facade: CHENE }, DOS);
m('biblio-vide', 'Bibliothèque vide', 'rangement', 'Bibliothèque', 'bibliotheque', {}, [0.8, 0.3, 1.9], {}, DOS);
m('biblio-metal', 'Étagère bois et métal', 'rangement', 'Bibliothèque', 'bibliotheque', { style: 'metal', garni: true }, [0.9, 0.34, 1.75], { metal: NOIR }, DOS);
m('biblio-echelle', 'Étagère échelle', 'rangement', 'Bibliothèque', 'bibliotheque', { style: 'echelle', garni: true }, [0.6, 0.42, 1.8], {}, DOS);
m('cubes', 'Étagère à cases', 'rangement', 'Bibliothèque', 'bibliotheque', { cube: true, garni: true }, [1.14, 0.38, 1.14], {}, DOSSUP);
m('etagere', 'Étagère murale', 'rangement', 'Étagère murale', 'etagereMurale', {}, [0.9, 0.22, 0.035], {}, MUR(1.45, SUP));
m('etagere-garnie', 'Étagère murale garnie', 'rangement', 'Étagère murale', 'etagereMurale', { garni: true }, [1, 0.22, 0.035], {}, MUR(1.45));
m('etagere-led', 'Étagères éclairées', 'rangement', 'Étagère murale', 'etagereMurale', { n: 2, led: true, garni: true }, [0.9, 0.22, 0.42], {}, MUR(1.2));
m('etagere-equerres', 'Étagères sur équerres', 'rangement', 'Étagère murale', 'etagereMurale', { n: 3, equerres: true }, [0.9, 0.22, 0.75], {}, MUR(1));
m('meuble-metal', 'Meuble d\u2019appoint', 'rangement', 'Petit meuble', 'meuble', { cols: [c('p')], hp: 0.1, piedStyle: 'droit', face: 'facade', bois: 'facade', dessus: 'facade' }, [0.5, 0.4, 0.75], { facade: L('#a94f2c') }, DOSSUP);
m('panier-linge', 'Panier à linge', 'rangement', 'Panier', 'panier', { rond: true }, [0.42, 0.42, 0.52], { fibre: ROTIN });
m('panier-plaid', 'Panier et plaid', 'rangement', 'Panier', 'panier', { rond: true, plaid: true }, [0.42, 0.42, 0.34], { fibre: { m: 'jute', c: '#d3b283' }, tissu: T(TERRA) });
m('panier-carre', 'Panier rectangulaire', 'rangement', 'Panier', 'panier', {}, [0.34, 0.26, 0.2], { fibre: ROTIN }, SUR);

/* luminaires */
const susp = (id, nom, o, dim, mat) => m(id, nom, 'lumiere', 'Suspension', 'suspension', o, dim, mat, PLAF);
susp('susp-cloche', 'Suspension cloche en rotin', { style: 'cloche', ha: 0.34 }, [0.42, 0.42, 0.6]);
susp('susp-plateau', 'Suspension large tressée', { style: 'plateau', ha: 0.2 }, [0.6, 0.6, 0.45]);
susp('susp-boule', 'Suspension boule papier', { style: 'boule' }, [0.45, 0.45, 0.6], { abat: { m: 'papier', c: '#f7f3ec' } });
susp('susp-globe', 'Suspension globe en verre', { style: 'globe' }, [0.28, 0.28, 0.6]);
susp('susp-dome', 'Suspension dôme métal', { style: 'dome', ha: 0.24 }, [0.36, 0.36, 0.55], { abat: { m: 'metal', c: '#26282a' } });
susp('susp-tissu', 'Suspension tambour', { style: 'tambour', ha: 0.24 }, [0.42, 0.42, 0.5], { abat: T('#eee5d6') });
susp('susp-terre', 'Suspension terre cuite', { style: 'dome', ha: 0.2 }, [0.26, 0.26, 0.55], { abat: { m: 'terre', c: '#b9653f' } });
susp('susp-anneaux', 'Suspension anneaux', { style: 'anneaux' }, [0.7, 0.7, 0.6]);
susp('susp-barre', 'Suspension barre', { barre: 3 }, [1, 0.26, 0.6], { metal: NOIR });
susp('susp-branche', 'Suspension branche', { barre: 2, branche: true }, [0.7, 0.26, 0.5]);
const plaf = (id, nom, o, dim, mat) => m(id, nom, 'lumiere', 'Plafonnier', 'plafonnier', o, dim, mat, PLAF);
plaf('plaf-tissu', 'Plafonnier tissu', { style: 'tissu' }, [0.42, 0.42, 0.16], { abat: T('#eee5d6') });
plaf('plaf-verre', 'Plafonnier verre', {}, [0.3, 0.3, 0.16]);
plaf('plaf-rail', 'Rail de spots', { style: 'rail' }, [1.1, 0.12, 0.16], { metal: NOIR });
plaf('spot', 'Spot encastré', { style: 'spot' }, [0.09, 0.09, 0.01], { metal: { m: 'metal', c: '#f3f3f0' } });
const lampadaire = (id, nom, o, dim, mat) => m(id, nom, 'lumiere', 'Lampadaire', 'lampadaire', o, dim, mat);
lampadaire('lamp-arc', 'Lampadaire arc', { style: 'arc' }, [1.35, 0.36, 1.85], { abat: { m: 'metal', c: '#c79a55' } });
lampadaire('lamp-trepied', 'Lampadaire trépied', { style: 'trepied' }, [0.48, 0.48, 1.5], { abat: T('#eee5d6') });
lampadaire('lamp-droit', 'Lampadaire droit', {}, [0.4, 0.4, 1.55], { structure: NOIR, abat: T('#eee5d6') });
lampadaire('lamp-fibre', 'Lampe de sol tressée', { style: 'fibre' }, [0.36, 0.36, 0.65]);
const lampe = (id, nom, o, dim, mat) => m(id, nom, 'lumiere', 'Lampe à poser', 'lampePoser', o, dim, mat, SUR);
lampe('lampe-ceramique', 'Lampe céramique', {}, [0.28, 0.28, 0.44], { structure: { m: 'terre', c: '#ead8c3' }, abat: T('#eee5d6') });
lampe('lampe-champignon', 'Lampe champignon', { style: 'champignon' }, [0.26, 0.26, 0.32], { structure: { m: 'ceramique', c: '#efe6d8' }, abat: { m: 'ceramique', c: '#efe6d8' } });
lampe('lampe-boule', 'Lampe boule', { style: 'boule' }, [0.2, 0.2, 0.22]);
lampe('lampe-bureau', 'Lampe de bureau', { style: 'bureau' }, [0.32, 0.18, 0.45], { metal: NOIR });
const applique = (id, nom, o, dim, mat, z = 1.45) => m(id, nom, 'lumiere', 'Applique', 'applique', o, dim, mat, MUR(z));
applique('applique-globe', 'Applique globe', { style: 'globe' }, [0.14, 0.18, 0.14]);
applique('applique-fibre', 'Applique tressée', {}, [0.2, 0.22, 0.26]);
applique('applique-demi', 'Applique vers le haut', { style: 'demi' }, [0.24, 0.13, 0.13], { abat: { m: 'terre', c: '#ead8c3' } });
applique('applique-tube', 'Applique double faisceau', { style: 'tube' }, [0.08, 0.1, 0.18]);
m('bandeau-led', 'Bandeau LED de plafond', 'lumiere', 'Bandeau LED', 'bandeau', {}, [2, 0.07, 0.7], {}, { pose: 'mur', adosse: true, auPlafond: true });

/* tapis */
const tapis = (id, nom, o, dim, mat) => m(id, nom, 'tapis', 'Tapis', 'tapis', o, dim, mat, { tapis: true });
tapis('tapis-jute', 'Tapis en jute', { bord: true }, [2, 1.4, 0.012], { motif: { m: 'jute', c: '#b98f5c' } });
tapis('tapis-jute-rond', 'Tapis rond en jute', { forme: 'rond', bord: true }, [1.6, 1.6, 0.012], { motif: { m: 'jute', c: '#b98f5c' } });
tapis('tapis-berbere', 'Tapis berbère', { losange: true, franges: true }, [2.3, 1.6, 0.02], { tapis: T('#eee5d6', 'boucle'), motif: L('#5d3f2b') });
tapis('tapis-uni', 'Tapis uni', {}, [2.3, 1.6, 0.018], { tapis: T('#dccbb2', 'boucle') });
tapis('tapis-raye', 'Tapis rayé', { rayures: true, franges: true }, [2, 1.4, 0.01], { tapis: T('#eee5d6'), motif: L('#c8744a') });
tapis('tapis-galet', 'Tapis organique', { forme: 'galet' }, [2.2, 1.6, 0.018], { tapis: T('#dba489', 'boucle') });
tapis('tapis-couloir', 'Tapis de couloir', { bord: true }, [2.2, 0.7, 0.012], { motif: { m: 'jute', c: '#b98f5c' } });
tapis('tapis-bain', 'Tapis de bain', {}, [0.8, 0.5, 0.018], { tapis: T('#eee5d6', 'boucle') });
tapis('paillasson', 'Paillasson', {}, [0.7, 0.42, 0.015]);

/* rideaux */
const rideau = (id, nom, o, dim, mat, type = 'Rideaux') => m(id, nom, 'rideaux', type, o.store ? 'store' : 'rideau', o, dim, mat, MUR(0, { rideau: true, sol: !o.store }));
rideau('rideaux-lin', 'Rideaux en lin', {}, [1.9, 0.09, 2.02], { tissu: T('#eee5d6') });
rideau('rideaux-velours', 'Rideaux occultants', {}, [1.9, 0.09, 2.02], { tissu: T('#8f7b68', 'velours') });
rideau('voilage', 'Voilage', { un: true }, [1.6, 0.08, 2.02], { tissu: { m: 'verre', c: '#ffffff' } });
rideau('store-bateau', 'Store bateau', { store: true, style: 'bateau' }, [1.3, 0.05, 1.15], { tissu: T('#dccbb2') }, 'Store');
rideau('store-enrouleur', 'Store enrouleur', { store: true }, [1.3, 0.05, 1.15], { tissu: T('#eee5d6'), metal: { m: 'metal', c: '#f3f3f0' } }, 'Store');
rideau('store-bois', 'Store vénitien', { store: true, style: 'venitien' }, [1.3, 0.06, 1.15], {}, 'Store');

/* plantes */
const plante = (id, nom, type, o, dim, mat, extra) => m(id, nom, 'plante', type, 'plante', o, dim, mat, extra);
plante('olivier', 'Olivier', 'Grande plante', { type: 'olivier' }, [0.75, 0.75, 1.75], { pot: { m: 'ceramique', c: '#f7f3ec' } });
plante('monstera', 'Monstera', 'Grande plante', { type: 'monstera', panier: true }, [0.85, 0.85, 1.15], { fibre: ROTIN });
plante('palmier', 'Palmier', 'Grande plante', { type: 'palmier', panier: true }, [1.05, 1.05, 1.6], { fibre: ROTIN });
plante('sansevieria', 'Sansevieria', 'Grande plante', { type: 'sansevieria' }, [0.4, 0.4, 0.9]);
plante('cactus', 'Cactus', 'Grande plante', { type: 'cactus' }, [0.42, 0.42, 1.05]);
plante('petite-monstera', 'Petite plante verte', 'Petite plante', { type: 'monstera' }, [0.34, 0.34, 0.4], { pot: { m: 'ceramique', c: '#f7f3ec' } }, SUR);
plante('petite-sansevieria', 'Petite sansevieria', 'Petite plante', { type: 'sansevieria' }, [0.2, 0.2, 0.36], {}, SUR);
plante('petit-cactus', 'Petit cactus', 'Petite plante', { type: 'cactus' }, [0.14, 0.14, 0.24], {}, SUR);
plante('retombante', 'Plante retombante', 'Petite plante', { type: 'retombante', hp: 0.13, chute: 0.5 }, [0.36, 0.3, 0.26], { pot: { m: 'ceramique', c: '#f7f3ec' } }, { pose: 'dessus', auBord: true });
m('plante-suspendue', 'Plante suspendue', 'plante', 'Petite plante', 'planteSuspendue', {}, [0.4, 0.4, 1.1], { fibre: { m: 'jute', c: '#e7d9bf' } }, PLAF);
const vase = (id, nom, o, dim, mat) => m(id, nom, 'plante', 'Bouquet', 'vase', o, dim, mat, SUR);
vase('vase-eucalyptus', 'Vase d\u2019eucalyptus', { fleurs: 'eucalyptus' }, [0.34, 0.34, 0.52]);
vase('vase-pampa', 'Herbes de la pampa', { fleurs: 'pampa', forme: 'boule' }, [0.36, 0.36, 0.7], { pot: { m: 'terre', c: '#ead8c3' } });
m('pampa-sol', 'Grand vase de pampa', 'plante', 'Bouquet', 'vase', { fleurs: 'pampa', forme: 'amphore' }, [0.55, 0.55, 1.35], { pot: { m: 'terre', c: '#ead8c3' } });

/* déco */
const tab = (id, nom, o, dim, mat) => m(id, nom, 'deco', 'Tableau', 'tableau', o, dim, mat, MUR(1.2));
tab('tab-arches', 'Affiche arches', { dessin: 'arches' }, [0.5, 0.025, 0.7]);
tab('tab-feuille', 'Affiche feuille', { dessin: 'feuille' }, [0.5, 0.025, 0.7]);
tab('tab-soleil', 'Affiche soleil', { dessin: 'soleil' }, [0.6, 0.025, 0.8]);
tab('tab-formes', 'Affiche formes', { dessin: 'formes' }, [0.5, 0.025, 0.7]);
tab('tab-lignes', 'Affiche lignes', { dessin: 'lignes' }, [0.4, 0.025, 0.5]);
tab('tab-duo', 'Duo d\u2019affiches', { n: 2, dessins: ['feuille', 'formes'] }, [0.85, 0.025, 0.55]);
tab('tab-trio', 'Trio d\u2019affiches', { n: 3, dessins: ['arches', 'feuille', 'soleil'] }, [1.4, 0.025, 0.6]);
const mir = (id, nom, o, dim, mat, extra = MUR(1.05)) => m(id, nom, 'deco', 'Miroir', 'miroir', o, dim, mat, extra);
mir('miroir-rond', 'Miroir rond', {}, [0.7, 0.03, 0.7]);
mir('miroir-ovale', 'Miroir ovale', {}, [0.5, 0.03, 0.9]);
mir('miroir-arche', 'Miroir arche', { forme: 'arche' }, [0.6, 0.03, 0.95], { cadre: LAITON });
mir('miroir-pied', 'Grand miroir en pied', { forme: 'arche' }, [0.7, 0.04, 1.75], { cadre: LAITON }, MUR(0.02));
mir('miroir-galet', 'Miroir organique', { forme: 'galet' }, [0.65, 0.03, 0.85], { cadre: LAITON });
m('miroir-soleil', 'Miroir soleil', 'deco', 'Miroir', 'soleil', {}, [0.75, 0.03, 0.75], { cadre: ROTIN }, MUR(1.1));
vase('vase-bouteille', 'Vase bouteille', {}, [0.15, 0.15, 0.32]);
vase('vase-boule', 'Vase boule', { forme: 'boule' }, [0.2, 0.2, 0.2], { pot: { m: 'terre', c: '#ead8c3' } });
LISTE.slice(-2).forEach((x) => { x.rayon = 'deco'; x.type = 'Vase'; });
m('amphore', 'Grande amphore', 'deco', 'Vase', 'vase', { forme: 'amphore' }, [0.38, 0.38, 0.62], { pot: { m: 'terre', c: '#d99a78' } });
m('bougies', 'Trio de bougies', 'deco', 'Objet', 'bougies', {}, [0.32, 0.12, 0.17], { pot: { m: 'terre', c: '#ead8c3' } }, SUR);
m('livres', 'Rangée de livres', 'deco', 'Objet', 'livres', {}, [0.4, 0.16, 0.24], {}, SUR);
m('livres-pile', 'Pile de livres', 'deco', 'Objet', 'livres', { pile: true }, [0.28, 0.2, 0.12], {}, SUR);
m('plateau', 'Plateau garni', 'deco', 'Objet', 'plateau', {}, [0.4, 0.4, 0.16], {}, SUR);
m('sculpture-arche', 'Sculpture arches', 'deco', 'Objet', 'objet', { style: 'arche' }, [0.24, 0.05, 0.22], { motif: { m: 'terre', c: '#ead8c3' } }, SUR);
m('sculpture-anneau', 'Sculpture anneau', 'deco', 'Objet', 'objet', {}, [0.22, 0.09, 0.28], { pot: TRAV }, SUR);
m('horloge', 'Horloge', 'deco', 'Objet', 'horloge', {}, [0.35, 0.04, 0.35], {}, MUR(1.45));
m('coussin', 'Coussin', 'deco', 'Coussin', 'coussins', {}, [0.45, 0.25, 0.45], {}, SUR);
m('coussins-duo', 'Duo de coussins', 'deco', 'Coussin', 'coussins', { n: 2 }, [0.8, 0.3, 0.45], { motif: T('#eee5d6', 'boucle') }, SUR);
m('plaid', 'Plaid plié', 'deco', 'Coussin', 'plaid', {}, [0.5, 0.4, 0.08], { tissu: T(TERRA) }, SUR);

/* nouveautés : pièces inspirées du tableau d'idées */
const ECRU = T('#eee5d6', 'boucle');
const TAUPE = L('#c9b9a3');
const TERRE = { m: 'terre', c: '#cbb89c' };
m('canape-modul-d', 'Canapé modulable à droite', 'salon', 'Canapé', 'canape', { angle: 1, bras: 0.27, hp: 0.02, hbras: 0.62, rond: true }, [2.9, 1.85, 0.78], { tissu: ECRU, coussin: T('#bda88d') }, { ...DOS, support: 0.44 });
m('canape-modul-g', 'Canapé modulable à gauche', 'salon', 'Canapé', 'canape', { angle: -1, bras: 0.27, hp: 0.02, hbras: 0.62, rond: true }, [2.9, 1.85, 0.78], { tissu: ECRU, coussin: T('#bda88d') }, { ...DOS, support: 0.44 });
m('canape-profond', 'Canapé profond', 'salon', 'Canapé', 'canape', { places: 3, bras: 0.27, hp: 0.02, hbras: 0.62, rond: true }, [2.5, 1.02, 0.78], { tissu: ECRU, coussin: T('#8f7b68') }, { ...DOS, support: 0.44 });
m('pouf-meridienne', 'Grand pouf et plaid', 'salon', 'Pouf', 'grandPouf', {}, [1, 0.8, 0.43], { tissu: ECRU, plaid: T('#cdb597') }, SUP);
m('table-dalle', 'Table basse dalle travertin', 'salon', 'Table basse', 'tableBasse', { style: 'socles' }, [1.05, 1.05, 0.32], { plateau: TRAV, bois: TRAV }, SUP);
m('table-tambour', 'Table basse tambour', 'salon', 'Table basse', 'tableBasse', { style: 'tambour' }, [0.95, 0.95, 0.34], { bois: B('#b78a5a'), plateau: B('#b78a5a') }, SUP);
m('table-pilier', 'Table basse ronde en travertin', 'salon', 'Table basse', 'tableBasse', { style: 'pilier' }, [0.9, 0.9, 0.36], { plateau: TRAV, bois: TRAV }, SUP);
m('bout-bobine', 'Bout de canapé bobine', 'salon', 'Table basse', 'tableBasse', { style: 'bobine' }, [0.38, 0.38, 0.5], { bois: NOYER, plateau: NOYER }, SUP);
m('bout-tambour', 'Bout de canapé tambour', 'salon', 'Table basse', 'tableBasse', { style: 'tambour' }, [0.42, 0.42, 0.52], { bois: L('#2c2826'), plateau: L('#2c2826') }, SUP);
m('meuble-tv-led', 'Meuble TV suspendu éclairé', 'salon', 'Meuble TV', 'meubleLed', {}, [2.2, 0.38, 0.36], { facade: TAUPE, bois: CHENE }, MUR(0.26, SUP));
m('meuble-tv-arrondi', 'Meuble TV arrondi', 'salon', 'Meuble TV', 'meubleArrondi', {}, [2, 0.42, 0.45], { facade: CHENE, bois: CHENE }, DOSSUP);
m('barre-son', 'Barre de son', 'salon', 'Objet', 'barreSon', {}, [0.9, 0.11, 0.065], {}, SUR);
m('niche-arche', 'Niche arche éclairée', 'rangement', 'Étagère murale', 'nicheArche', {}, [0.52, 0.2, 1.45], { bois: L('#efe6d8'), fond: L('#e3d3bd'), pot: { m: 'terre', c: '#ab8a66' } }, MUR(0.55));
table('table-fut', 'Table ronde pied fût', { forme: 'rond', pied: 'fut' }, [1.3, 1.3, 0.75], { plateau: B('#b78a5a'), structure: B('#b78a5a') });
table('table-arrondie', 'Table aux angles arrondis', { forme: 'arrondi', pied: 'fut' }, [2.1, 1, 0.75], { plateau: TRAV, structure: TRAV });
chaise('chaise-coque-laiton', 'Chaise coque pieds laiton', { style: 'coque' }, [0.56, 0.55, 0.8], { tissu: T('#eee5d6'), pied: LAITON });
chaise('tabouret-coque', 'Tabouret coque', { style: 'coque', haut: true, hAssise: 0.65 }, [0.5, 0.48, 0.94], { tissu: ECRU }, 'Tabouret');
m('ilot-cascade', 'Îlot en pierre avec évier', 'cuisine', 'Îlot', 'ilotCascade', { evier: true }, [2, 0.9, 0.92], { facade: CHENE, plan: { m: 'pierre', c: '#e6d9c4' } }, { ...SUP, cuisine: true });
m('ilot-cascade-bar', 'Îlot en pierre éclairé, coin repas', 'cuisine', 'Îlot', 'ilotCascade', { bar: true }, [2, 1.05, 0.92], { facade: NOYER, plan: { m: 'pierre', c: '#e6d9c4' } }, { ...SUP, cuisine: true });
m('credence-marbre', 'Crédence en marbre éclairée', 'cuisine', 'Plan et crédence', 'credence', { led: true }, [2.4, 0.014, 0.52], { mural: { m: 'marbre', c: '#e6d9c4' } }, MUR(0.9));
m('coupe-laiton', 'Coupe en laiton', 'cuisine', 'Accessoire', 'coupe', {}, [0.28, 0.28, 0.1], { pot: LAITON }, SUR);
m('planches', 'Planches à découper', 'cuisine', 'Accessoire', 'planches', {}, [0.42, 0.12, 0.42], { bois: NOYER, assise: CHENE }, { ...SUR, adosse: true });
m('trio-vases', 'Trio de vases', 'deco', 'Vase', 'trioVases', {}, [0.42, 0.18, 0.3], { pot: L('#f7f3ec'), motif: TERRE }, SUR);
m('wc-noir', 'WC suspendu, plaque noire', 'bain', 'WC', 'wc', { suspendu: true }, [0.9, 0.7, 1.12], { robinet: NOIR, blanc: L('#4a4c4c'), coffrage: { m: 'beton', c: '#d6cbbb' }, plan: { m: 'beton', c: '#d6cbbb' } }, DOSSUP);
m('wc-zellige', 'WC suspendu, coffrage carrelé', 'bain', 'WC', 'wc', { suspendu: true }, [0.9, 0.7, 1.12], { robinet: BLANC, coffrage: { m: 'zellige', c: '#f7f3ec' }, plan: CHENE }, DOSSUP);
m('douchette', 'Douchette WC', 'bain', 'Accessoire', 'douchette', {}, [0.14, 0.08, 0.5], { robinet: NOIR }, MUR(0.3));
m('brosse-wc', 'Brosse WC', 'bain', 'Accessoire', 'brosse', {}, [0.1, 0.1, 0.42], {});
m('plan-vasque', 'Plan suspendu et vasque noire', 'bain', 'Meuble vasque', 'planVasque', { bas: true }, [1.1, 0.48, 0.98], { plan: B('#a5713f'), ceramique: { m: 'ceramique', c: '#3a3c3c' }, robinet: NOIR, metal: NOIR, livre2: L('#5d3f2b') }, DOS);
m('plan-vasque-fin', 'Plan suspendu et vasque posée', 'bain', 'Meuble vasque', 'planVasque', { centre: true }, [0.75, 0.42, 0.98], { plan: CHENE, ceramique: { m: 'ceramique', c: '#ffffff' } }, DOS);
m('etageres-wc', 'Duo d\u2019étagères garnies', 'rangement', 'Étagère murale', 'etagereMurale', { n: 2, garni: true }, [0.9, 0.2, 0.42], { bois: NOYER }, MUR(1.28));
m('statue-zen', 'Statue assise', 'deco', 'Objet', 'statue', {}, [0.24, 0.16, 0.36], { pot: L('#5d4a3c'), bois: NOYER }, SUR);
m('panneau-sculpte', 'Panneau sculpté', 'deco', 'Tableau', 'relief', {}, [0.55, 0.035, 0.8], { bois: B('#c79b68'), assise: B('#6d4a30') }, MUR(1.1));
m('miroir-bois', 'Miroir rond cadre large', 'deco', 'Miroir', 'miroir', { epais: 0.055 }, [0.85, 0.035, 0.85], { cadre: NOYER }, MUR(1.05));
m('miroir-verriere', 'Miroir verrière', 'deco', 'Miroir', 'verriere', {}, [0.8, 0.03, 1.2], { cadre: NOIR }, MUR(0.8));
susp('susp-lanterne', 'Suspension lanterne', { style: 'lanterne' }, [0.3, 0.3, 0.7]);
LISTE[LISTE.length - 1].fn = 'lanterne';
m('lave-seche-noir', 'Lave-linge et sèche-linge noirs', 'cellier', 'Électroménager', 'laveLinge', { duo: true }, [0.6, 0.6, 0.85], { metal: INOX, carrosserie: L('#3a3c3c') }, DOS);
m('meuble-buanderie', 'Meuble de buanderie', 'cellier', 'Petit meuble', 'buanderie', {}, [1.4, 0.6, 0.9], { facade: CHENE, plan: TRAV, fibre: ROTIN }, DOSSUP);
m('tringle', 'Tringle à cintres', 'cellier', 'Vestiaire', 'tringle', { garni: true }, [0.9, 0.36, 0.95], { livre1: L('#e9dcc6'), livre2: L('#f7f3ec'), livre3: L('#bda88d') }, MUR(1.05));
m('placard-lames', 'Placard sur mesure en bois', 'rangement', 'Armoire', 'placardMesure', { lames: true }, [1.6, 0.6, 2.08], { facade: B('#b78a5a') }, DOS);
m('placard-mesure', 'Placard sur mesure', 'rangement', 'Armoire', 'placardMesure', {}, [1.8, 0.6, 2.08], { facade: L('#e3d9ca'), metal: L('#4a3a2e') }, DOS);
m('biblio-led', 'Colonne bibliothèque éclairée', 'rangement', 'Bibliothèque', 'biblioLed', {}, [0.55, 0.32, 2.05], { bois: B('#b78a5a') }, DOS);
m('biblio-led-large', 'Bibliothèque éclairée', 'rangement', 'Bibliothèque', 'biblioLed', {}, [1.4, 0.32, 2.05], { bois: B('#b78a5a') }, DOS);
m('bureau-arrondi', 'Bureau arrondi', 'bureau', 'Bureau', 'bureauArrondi', {}, [1.5, 0.68, 0.75], { plateau: B('#8d6240'), facade: L('#e3d9ca'), structure: L('#e3d9ca') }, DOSSUP);
m('bureau-plein', 'Bureau plein en bois', 'bureau', 'Bureau', 'bureauPlein', {}, [1.6, 0.65, 0.75], { plateau: B('#a5713f'), structure: B('#a5713f'), facade: B('#a5713f') }, DOSSUP);
m('chaise-bureau-cuir', 'Fauteuil de bureau en cuir', 'bureau', 'Siège', 'chaise', { style: 'bureau', pivot: true, hAssise: 0.48 }, [0.62, 0.62, 1.02], { metal: NOIR, tissu: { m: 'cuir', c: '#5b4a3a' } });
lampe('lampe-dome', 'Lampe champignon en laiton', { style: 'champignon' }, [0.24, 0.24, 0.4], { structure: LAITON, abat: LAITON });
tapis('tapis-persan', 'Tapis d\u2019Orient', {}, [2.4, 1.6, 0.012], { tapis: T('#d9c8ab'), motif: L('#a08562'), motif2: L('#c4ab86') });
LISTE[LISTE.length - 1].fn = 'persan';
rideau('rideaux-doubles', 'Rideaux et voilage', { double: true }, [2.2, 0.14, 2.03], { tissu: T('#bda88d'), metal: NOIR });
m('olivier-grand', 'Grand olivier en jarre', 'plante', 'Grande plante', 'potGrand', { type: 'olivier' }, [0.95, 0.95, 2], { pot: TERRE });
plante('palmier-pot', 'Petit palmier en pot', 'Petite plante', { type: 'palmier' }, [0.5, 0.5, 0.55], { pot: TERRE }, SUR);
vase('vase-olivier', 'Vase et branches d\u2019olivier', { fleurs: 'branches', forme: 'boule' }, [0.5, 0.5, 0.68], { pot: TERRE });
vase('vase-verre', 'Vase en verre et feuillage', { fleurs: 'branches', forme: 'bouteille' }, [0.36, 0.36, 0.6], { pot: { m: 'verre', c: '#e4f0f0' } });
m('bougie-verre', 'Bougie en verre ambré', 'deco', 'Objet', 'bougieVerre', {}, [0.09, 0.09, 0.11], { verreabat: { m: 'verre', c: '#c9a377' } }, SUR);
m('plateau-bougie', 'Plateau, bougie et feuillage', 'deco', 'Objet', 'plateauBougie', {}, [0.36, 0.36, 0.2], { bois: NOYER, pot: TERRE, verreabat: { m: 'verre', c: '#c9a377' } }, SUR);
m('bout-lit-garni', 'Bout de lit garni', 'chambre', 'Banc', 'bancGarni', {}, [1.3, 0.44, 0.46], { tissu: ECRU, plaid: T('#cdb597'), pot: TERRE, bois: NOYER, verreabat: { m: 'verre', c: '#c9a377' } }, {});
tab('tab-trio-noir', 'Trio abstrait cadres noirs', { n: 3, dessins: ['formes', 'arches', 'formes'] }, [1.7, 0.025, 0.75], { cadre: L('#2c2826'), motif: L('#4a4038'), motif2: L('#cdb597') });
tab('tab-rameau', 'Affiche rameau', { dessin: 'rameau' }, [0.5, 0.025, 0.7], { motif: L('#46564a') });
tab('tab-rameaux', 'Trio de rameaux', { n: 3, dessins: ['rameau', 'feuille', 'rameau'] }, [1.2, 0.025, 0.52], { motif: L('#56664f'), motif2: L('#e3d3bd') });
m('galerie', 'Mur de cadres', 'deco', 'Tableau', 'galerie', {}, [1.7, 0.025, 1.15], { cadre: L('#2c2826'), motif: L('#7d8a6a'), motif2: L('#cdb597') }, MUR(0.85));
const POSE = { pose: 'dessus', adosse: true, cheminee: true };
m('cadre-pose', 'Cadre à poser', 'deco', 'Cadre à poser', 'cadrePose', { dessins: ['arches'] }, [0.4, 0.09, 0.55], {}, POSE);
m('cadre-pose-rameau', 'Cadre rameau à poser', 'deco', 'Cadre à poser', 'cadrePose', { dessins: ['rameau'] }, [0.35, 0.08, 0.48], { cadre: L('#2c2826'), motif: L('#46564a') }, POSE);
m('cadres-poses', 'Duo de cadres à poser', 'deco', 'Cadre à poser', 'cadrePose', { duo: true, dessins: ['formes', 'rameau'] }, [0.62, 0.1, 0.6], { motif: L('#8f7b68') }, POSE);
m('miroir-pose', 'Miroir arche à poser', 'deco', 'Cadre à poser', 'cadrePose', { miroir: 'arche' }, [0.5, 0.1, 0.72], { cadre: LAITON }, POSE);
/* cuisine sur mesure : modules toute hauteur, plan d'un seul tenant */
const basNu = (id, nom, o, l) => m(id, nom, 'cuisine', 'Meuble bas', 'cuisineBas', { sansPlan: true, ...o }, [l, 0.58, 0.892], {}, { ...DOSSUP, cuisine: true });
basNu('bas-porte-nu', 'Bas 1 porte, sans plan', { cols: [c({ t: 'p', d: 1 })] }, 0.6);
basNu('bas-porte-nu-g', 'Bas 1 porte, sans plan, poignée à gauche', { cols: [c({ t: 'p', d: 1, g: true })] }, 0.6);
basNu('sous-evier', 'Sous-évier 2 portes, sans plan', { cols: [c({ t: 'p', d: 2 })], evier: 1 }, 0.9);
basNu('lave-vaisselle-nu', 'Lave-vaisselle intégré, sans plan', { cols: [c({ t: 'p', d: 1, centre: true, bascule: 'bas', dedans: 'lave' })] }, 0.6);
const HAUTE = [0.6, 0.58, 2.332];
m('colonne-frigo-haute', 'Réfrigérateur intégré, toute hauteur', 'cuisine', 'Colonne', 'colonne', { massif: true, cases: [{ t: 'p', h: 1.44, d: 1, dedans: 'frigo' }, { t: 'p', h: 0.792, d: 1, dedans: 'congel' }] }, HAUTE, {}, { ...DOS, cuisine: true });
m('colonne-range-haute', 'Colonne de rangement, toute hauteur', 'cuisine', 'Colonne', 'colonne', { massif: true, cases: [{ t: 'p', h: 1.44, d: 1, g: true }, { t: 'p', h: 0.792, d: 1, g: true }] }, HAUTE, {}, { ...DOS, cuisine: true });
m('colonne-fours-haute', 'Four et micro-ondes, toute hauteur', 'cuisine', 'Colonne', 'colonneFours', {}, HAUTE, {}, { ...DOS, cuisine: true });
m('colonne-four-cache', 'Four et micro-ondes caché, toute hauteur', 'cuisine', 'Colonne', 'colonneFours', { cache: true }, HAUTE, {}, { ...DOS, cuisine: true });
m('colonne-range-haute-d', 'Colonne de rangement, poignées à droite', 'cuisine', 'Colonne', 'colonne', { massif: true, cases: [{ t: 'p', h: 1.44, d: 1 }, { t: 'p', h: 0.792, d: 1 }] }, HAUTE, {}, { ...DOS, cuisine: true });
haut('niche-cuisine', 'Niche ouverte garnie', {}, [0.3, 0.37, 0.812], 1.52);
haut('niche-cuisine-vide', 'Niche ouverte vide', {}, [0.3, 0.37, 0.812], 1.52);
LISTE.slice(-2).forEach((x, i) => Object.assign(x, { fn: 'nicheHaute', o: { garni: !i }, mat: { fond: L('#4a3b31'), livre1: L('#2f5a50'), livre2: L('#e9dcc6'), livre3: L('#b98a66'), pot: { m: 'ceramique', c: '#cfc6b6' } } }));
m('plaque-cuisson', 'Plaque de cuisson', 'cuisine', 'Électroménager', 'plaquePosee', {}, [0.78, 0.52, 0.006], {}, SUR);
m('fileur', 'Fileur', 'cuisine', 'Finition', 'fileur', {}, [0.06, 0.58, 2.332], {}, { ...DOS, cuisine: true });
m('fileur-haut', 'Fileur suspendu', 'cuisine', 'Finition', 'fileur', {}, [0.17, 0.37, 0.792], {}, MUR(1.54, { cuisine: true }));
m('coffrage-haut', 'Coffrage jusqu\u2019au plafond', 'cuisine', 'Finition', 'coffrageHaut', {}, [2.4, 0.6, 0.166], { coffrage: L('#f5f3ee') }, MUR(2.333, { voileHaut: true }));
m('plan-evier', 'Plan de travail avec évier et égouttoir', 'cuisine', 'Évier', 'planEvier', {}, [2.17, 0.6, 0.038], {}, MUR(0.892, { cuisine: true, support: true }));
m('plan-evier-g', 'Plan de travail, égouttoir à droite', 'cuisine', 'Évier', 'planEvier', { inverse: true }, [2.17, 0.6, 0.038], {}, MUR(0.892, { cuisine: true, support: true }));
m('credence-pierre', 'Crédence en pierre éclairée', 'cuisine', 'Plan et crédence', 'credence', { led: true }, [2.17, 0.012, 0.61], { mural: { m: 'limestone', c: '#b7b0a7' } }, MUR(0.93));
m('peninsule-d', 'Péninsule, plaque et coin repas (mur à droite)', 'cuisine', 'Îlot', 'peninsule', { mur: 1, plaque: true }, [2.76, 0.9, 0.93], {}, { ...SUP, cuisine: true });
m('peninsule-nue-d', 'Péninsule sans plaque (mur à droite)', 'cuisine', 'Îlot', 'peninsule', { mur: 1 }, [2.76, 0.9, 0.93], {}, { ...SUP, cuisine: true });
m('peninsule-nue-g', 'Péninsule sans plaque (mur à gauche)', 'cuisine', 'Îlot', 'peninsule', { mur: -1 }, [2.76, 0.9, 0.93], {}, { ...SUP, cuisine: true });
m('peninsule-g', 'Péninsule, plaque et coin repas (mur à gauche)', 'cuisine', 'Îlot', 'peninsule', { mur: -1, plaque: true }, [2.76, 0.9, 0.93], {}, { ...SUP, cuisine: true });
const dejaLa = LISTE.length; // tout ce qui suit apparaît dans « Nouveautés »
const VERT = L('#7d8a6a');
const AMBRE = { m: 'verre', c: '#c9a377' };
const TEXT = { livre1: L('#c8744a'), livre2: L('#e9dcc6'), livre3: L('#7d8a6a'), coussin: T('#dccbb2') };

/* salle de bain */
const sdb = (id, nom, type, fn, o, dim, mat, extra) => m(id, nom, 'bain', type, fn, o, dim, mat, extra);
sdb('vasque-cannelee', 'Meuble vasque cannelé et travertin', 'Meuble vasque', 'vasque', { posee: true, facade: 'cannele', tiroirs: 1, hm: 0.42, led: true }, [1, 0.48, 0.92], { facade: CHENE, plan: TRAV, ceramique: { m: 'pierre', c: '#e6d9c4' } }, DOS);
sdb('vasque-taupe', 'Meuble vasque taupe, plan en pierre', 'Meuble vasque', 'vasque', { n: 1 }, [0.9, 0.48, 0.86], { facade: TAUPE, plan: TRAV }, DOS);
sdb('vasque-colonne', 'Vasque sur pied en pierre', 'Meuble vasque', 'vasqueColonne', {}, [0.44, 0.44, 0.88], { ceramique: { m: 'pierre', c: '#e6d9c4' } }, DOS);
sdb('armoire-toilette', 'Armoire de toilette à miroir', 'Miroir', 'armoireToilette', { led: true }, [0.85, 0.15, 0.7], {}, MUR(1.15));
sdb('colonne-douche', 'Colonne de douche', 'Douche', 'colonneDouche', {}, [0.34, 0.42, 1.2], {}, MUR(0.92));
sdb('colonne-douche-noire', 'Colonne de douche noire', 'Douche', 'colonneDouche', {}, [0.34, 0.42, 1.2], { robinet: NOIR }, MUR(0.92));
sdb('paroi-cannelee', 'Paroi en verre cannelé', 'Douche', 'paroiCannelee', {}, [0.9, 0.03, 2], {}, {});
sdb('niche-douche', 'Niche carrelée éclairée', 'Rangement', 'nicheDouche', { led: true }, [0.6, 0.12, 0.62], { plan: TRAV, verreabat: AMBRE, pot: TERRE }, MUR(1.05));
sdb('etagere-douche', 'Étagère de douche garnie', 'Accessoire', 'etagereDouche', {}, [0.4, 0.13, 0.46], { verreabat: AMBRE, pot: TERRE }, MUR(1.1));
sdb('miroir-bras', 'Miroir grossissant sur bras', 'Miroir', 'miroirBras', {}, [0.34, 0.2, 0.2], {}, MUR(1.35));
sdb('echelle-serviettes', 'Échelle à serviettes', 'Accessoire', 'echelleServiettes', {}, [0.5, 0.36, 1.7], { coussin: T(TERRA), plaid: T('#dccbb2') }, DOS);
sdb('peignoir', 'Peignoir sur patère', 'Accessoire', 'peignoir', {}, [0.5, 0.16, 1.15], { coussin: T('#eee5d6', 'boucle'), plaid: T('#dccbb2') }, MUR(0.6));
sdb('tabouret-teck', 'Tabouret de bain en teck', 'Accessoire', 'tabouretLattes', {}, [0.42, 0.32, 0.42], { bois: B('#a5713f') }, SUP);
sdb('serviettes-panier', 'Panier de serviettes roulées', 'Accessoire', 'serviettesRoulees', {}, [0.42, 0.3, 0.32], { fibre: ROTIN, coussin: T('#fbf8f2'), plaid: T('#dba489') }, SUR);
sdb('flacons', 'Flacons sur plateau', 'Accessoire', 'flacons', {}, [0.28, 0.12, 0.2], { plateau: TRAV, verreabat: AMBRE, pot: TERRE }, SUR);
sdb('gobelet', 'Gobelet et brosses à dents', 'Accessoire', 'gobelet', {}, [0.08, 0.08, 0.19], { pot: { m: 'pierre', c: '#e6d9c4' } }, SUR);
sdb('pont-baignoire', 'Pont de baignoire', 'Accessoire', 'pontBaignoire', {}, [0.8, 0.17, 0.09], { coussin: T('#fbf8f2'), verreabat: AMBRE }, { ...SUR });
tapis('tapis-bain', 'Tapis de bain', {}, [0.8, 0.5, 0.02], { tapis: { m: 'boucle', c: '#eee5d6' } });
Object.assign(LISTE[LISTE.length - 1], { rayon: 'bain', type: 'Tapis' });

/* bureau */
const bur = (id, nom, type, fn, o, dim, mat, extra) => m(id, nom, 'bureau', type, fn, o, dim, mat, extra);
bur('bureau-angle', 'Bureau d\u2019angle', 'Bureau', 'bureauAngle', {}, [1.7, 1.35, 0.75], { facade: L('#e3d9ca'), structure: CHENE }, DOSSUP);
bur('bureau-double', 'Bureau pour deux', 'Bureau', 'bureauDouble', {}, [2.4, 0.68, 0.75], { facade: CHENE, structure: NOIR }, DOSSUP);
bur('bureau-rabattable', 'Bureau mural rabattable', 'Bureau', 'bureauRabat', {}, [0.95, 0.24, 0.66], { facade: CHENE }, MUR(0.74));
bur('caisson-roulettes', 'Caisson à roulettes et coussin', 'Rangement', 'caissonRoulettes', {}, [0.42, 0.48, 0.56], { facade: L('#e3d9ca') }, {});
bur('double-ecran', 'Double écran et clavier', 'Informatique', 'doubleEcran', {}, [1.1, 0.5, 0.5], { metal: NOIR }, SUR);
bur('imprimante', 'Imprimante', 'Informatique', 'imprimante', {}, [0.42, 0.36, 0.2], {}, SUR);
bur('rehausse', 'Rehausse d\u2019écran à tiroir', 'Accessoire', 'rehausse', {}, [0.56, 0.26, 0.11], { facade: CHENE }, { ...SUR, support: true });
bur('lampe-architecte', 'Lampe d\u2019architecte', 'Lampe', 'lampeArchitecte', {}, [0.5, 0.18, 0.56], { metal: LAITON, abat: LAITON }, SUR);
bur('lampe-banquier', 'Lampe de banquier', 'Lampe', 'lampeBanquier', {}, [0.28, 0.17, 0.36], { abat: { m: 'ceramique', c: '#46564a' } }, SUR);
bur('organiseur', 'Organiseur garni', 'Accessoire', 'organiseur', {}, [0.36, 0.17, 0.2], { pot: TERRE }, SUR);
bur('range-revues', 'Range-revues', 'Accessoire', 'rangeRevues', {}, [0.3, 0.25, 0.31], {}, SUR);
bur('casque', 'Casque sur support', 'Informatique', 'casque', {}, [0.2, 0.18, 0.27], {}, SUR);
bur('corbeille', 'Corbeille à papier', 'Accessoire', 'corbeille', {}, [0.3, 0.3, 0.32], { fibre: ROTIN });
bur('panneau-perfore', 'Panneau perforé garni', 'Mural', 'panneauPerfore', {}, [0.9, 0.16, 0.7], { assise: NOYER, pot: TERRE }, MUR(1.05));
bur('tableau-liege', 'Tableau en liège', 'Mural', 'tableauLiege', {}, [0.8, 0.03, 0.55], { fibre: { m: 'jute', c: '#c89a68' } }, MUR(1.15));
bur('planning-mural', 'Planning mural', 'Mural', 'tableauLiege', { blanc: true }, [0.9, 0.025, 0.65], {}, MUR(1.1));

/* cellier */
const cel = (id, nom, type, fn, o, dim, mat, extra) => m(id, nom, 'cellier', type, fn, o, dim, mat, extra);
cel('colonne-linge', 'Colonne lave-linge habillée', 'Électroménager', 'colonneLinge', {}, [0.68, 0.64, 2.08], { facade: L('#e3d9ca'), plan: CHENE, metal: LAITON, fibre: ROTIN }, DOS);
cel('cave-vin', 'Cave à vin', 'Électroménager', 'caveVin', {}, [0.6, 0.58, 0.86], { carrosserie: L('#232526'), metal: LAITON }, DOSSUP);
cel('cave-vin-haute', 'Grande cave à vin', 'Électroménager', 'caveVin', {}, [0.6, 0.6, 1.75], { carrosserie: L('#232526'), metal: LAITON }, DOS);
cel('congelateur', 'Congélateur coffre', 'Électroménager', 'congelateur', {}, [0.95, 0.6, 0.86], { metal: INOX }, DOSSUP);
cel('armoire-menage', 'Armoire à balais', 'Armoire', 'armoireMenage', {}, [0.6, 0.45, 1.95], { facade: L('#e3d9ca') }, DOS);
cel('armoire-menage-sauge', 'Grande armoire de ménage', 'Armoire', 'armoireMenage', { facade: 'cadre' }, [0.95, 0.48, 1.98], { facade: L('#b9bd9b') }, DOS);
cel('casier-bouteilles', 'Casier à bouteilles', 'Étagère', 'casierBouteilles', {}, [0.65, 0.3, 0.9], { verreabat: AMBRE }, DOSSUP);
cel('etagere-bocaux', 'Étagères à bocaux', 'Étagère', 'etagereBocaux', {}, [0.9, 0.16, 0.85], {}, MUR(1));
cel('caisses-bois', 'Caisses en bois empilées', 'Rangement', 'caisses', {}, [0.52, 0.36, 0.84], { bois: CLAIR }, {});
cel('chariot-paniers', 'Chariot à paniers', 'Linge', 'chariotPaniers', {}, [0.46, 0.36, 0.95], { fibre: ROTIN, metal: NOIR }, {});
cel('etendoir', 'Étendoir garni', 'Linge', 'etendoir', {}, [1.1, 0.56, 0.98], { metal: { m: 'metal', c: '#f3f3f0' } }, {});
cel('etendoir-mural', 'Étendoir mural', 'Linge', 'etendoir', { mural: true }, [0.85, 0.42, 0.62], {}, MUR(1.15));
cel('table-repasser', 'Table à repasser', 'Linge', 'tableRepasser', {}, [1.3, 0.38, 0.88], { tissu: T('#dccbb2') }, {});
cel('range-balais', 'Range-balais garni', 'Accessoire', 'rangeBalais', {}, [0.8, 0.14, 1.4], {}, MUR(0.1));
cel('lessive', 'Plateau à lessive', 'Accessoire', 'lessive', {}, [0.5, 0.18, 0.28], { pot: { m: 'ceramique', c: '#ffffff' }, verreabat: AMBRE }, SUR);
cel('bacs-tri', 'Bacs de tri', 'Rangement', 'bacsTri', {}, [0.96, 0.36, 0.6], {}, {});
cel('escabeau', 'Escabeau en bois', 'Accessoire', 'escabeau', {}, [0.44, 0.5, 0.78], {}, {});

/* intérieurs de placard : ils prennent la largeur du placard quand on les y ajoute */
const plac = (id, nom, o, dim = [1.38, 0.55, 2.02], mat = {}) => m(id, nom, 'rangement', 'Intérieur de placard', 'amenagement', o, dim, { ...TEXT, facade: CHENE, fibre: ROTIN, ...mat }, { ...DOS, placard: true });
plac('pl-penderie', 'Penderie et étagère haute', { cols: [{ z: [{ t: 'e', h: 0.36, g: 3 }, { t: 'p', h: 1.6 }] }] });
plac('pl-mixte', 'Penderie et étagères', { cols: [{ w: 1.15, z: [{ t: 'e', h: 0.34, g: 3 }, { t: 'p', h: 1.6 }] }, { w: 0.85, z: [{ t: 'e', h: 1.94, n: 6 }] }] });
plac('pl-tiroirs', 'Penderie, étagères et tiroirs', { cols: [{ w: 1.1, z: [{ t: 'e', h: 0.34, g: 3 }, { t: 'p', h: 1.02 }, { t: 't', h: 0.58, n: 2 }] }, { w: 0.9, z: [{ t: 'e', h: 1.2, n: 4 }, { t: 't', h: 0.74, n: 3 }] }] });
plac('pl-double', 'Double penderie', { cols: [{ z: [{ t: 'p', h: 0.98 }, { t: 'p', h: 0.98 }] }, { z: [{ t: 'e', h: 0.34, g: 3 }, { t: 'p', h: 1.62 }] }] });
plac('pl-chaussures', 'Penderie et chaussures', { cols: [{ w: 1.1, z: [{ t: 'e', h: 0.34, g: 3 }, { t: 'p', h: 1.6 }] }, { w: 0.9, z: [{ t: 'e', h: 0.9, n: 3 }, { t: 'c', h: 1.04, n: 4 }] }] });
plac('pl-paniers', 'Étagères et paniers', { cols: [{ z: [{ t: 'e', h: 1.1, n: 3 }, { t: 'b', h: 0.84, n: 3 }] }, { z: [{ t: 'e', h: 1.94, n: 6, g: 2 }] }] });
plac('pl-lingere', 'Lingère toute largeur', { cols: [{ z: [{ t: 'e', h: 1.94, n: 6 }] }, { z: [{ t: 'e', h: 1.94, n: 6, g: 1 }] }] });
plac('pl-eclaire', 'Dressing éclairé en noyer', { led: true, cols: [{ w: 1, z: [{ t: 'e', h: 0.34, g: 3 }, { t: 'p', h: 1.6 }] }, { w: 0.8, z: [{ t: 'e', h: 0.9, n: 3 }, { t: 't', h: 1.04, n: 4 }] }] }, undefined, { bois: NOYER, facade: NOYER });
plac('pl-vide-penderie', 'Penderie vide', { garni: false, cols: [{ z: [{ t: 'e', h: 0.36 }, { t: 'p', h: 1.6 }] }] });
plac('pl-vide-mixte', 'Penderie et étagères, vides', { garni: false, cols: [{ w: 1.15, z: [{ t: 'e', h: 0.34 }, { t: 'p', h: 1.6 }] }, { w: 0.85, z: [{ t: 'e', h: 1.94, n: 6 }] }] });
plac('pl-bloc-tiroirs', 'Bloc de tiroirs', { cols: [{ z: [{ t: 't', h: 0.8, n: 4 }] }] }, [0.5, 0.5, 0.84]);
LISTE[LISTE.length - 1].placard = 'bloc';
LISTE[LISTE.length - 1].support = true;
plac('pl-bloc-etageres', 'Colonne d\u2019étagères', { cols: [{ z: [{ t: 'e', h: 1.94, n: 6 }] }] }, [0.45, 0.5, 2.02]);
LISTE[LISTE.length - 1].placard = 'bloc';
m('pl-tablette', 'Tablette de placard garnie', 'rangement', 'Intérieur de placard', 'tablettePlacard', { garni: true }, [1.38, 0.5, 0.022], TEXT, MUR(1.68, { placard: true }));
m('pl-tablette-vide', 'Tablette de placard', 'rangement', 'Intérieur de placard', 'tablettePlacard', {}, [1.38, 0.5, 0.022], TEXT, MUR(1.68, { placard: true, support: true }));
m('pl-boites', 'Boîtes de rangement', 'rangement', 'Intérieur de placard', 'boites', {}, [0.34, 0.36, 0.6], TEXT, SUR);
m('pl-valises', 'Valises', 'rangement', 'Intérieur de placard', 'valises', {}, [0.66, 0.46, 0.7], { livre1: L('#ab947c'), livre3: VERT }, {});

/* projecteurs d'ambiance */
const proj = (id, nom, o, dim, mat = {}, extra = SUR) => m(id, nom, 'lumiere', 'Projecteur d\u2019ambiance', 'projecteur', o, dim, { structure: L('#1d1f20'), metal: INOX, ...mat }, { ...extra, projecteur: true });
const lueurs = (x, y, z) => ({ projcentre: { m: 'lumiere', c: x }, projbord: { m: 'lumiere', c: y }, projtour: { m: 'lumiere', c: z } });
proj('projecteur-trepied', 'Mini projecteur coucher de soleil', { style: 'trepied' }, [0.17, 0.17, 0.26]);
proj('projecteur-soleil', 'Mini projecteur soleil doré', { style: 'trepied' }, [0.17, 0.17, 0.26], lueurs('#ffc42e', '#ff7a2f', '#ff3b30'));
proj('projecteur-rond', 'Projecteur rond en laiton', { style: 'rond' }, [0.16, 0.12, 0.18], { structure: LAITON, metal: LAITON, ...lueurs('#ff7a2f', '#ff2f8e', '#8f6bff') });
proj('projecteur-lagon', 'Projecteur aurore', { style: 'rond', motif: 'aurore' }, [0.16, 0.12, 0.18], { structure: L('#f7f3ec'), metal: INOX, ...lueurs('#22c7e8', '#8f6bff', '#3b4dff') });
proj('projecteur-etoiles', 'Veilleuse ciel étoilé', { style: 'dome', motif: 'etoiles' }, [0.15, 0.15, 0.13], { structure: L('#f7f3ec'), ...lueurs('#3b4dff', '#8f6bff', '#ffffff') });
proj('projecteur-pied', 'Lampadaire coucher de soleil', { style: 'pied' }, [0.26, 0.26, 1.3], lueurs('#ffc42e', '#ff7a2f', '#ff2f8e'), {});

/* meubles d'angle : le dos et le côté gauche vont contre les murs */
const ANGLE = { adosse: true, coin: true, angle: true };
const ANGLESUP = { ...ANGLE, support: true };
const ang = (id, nom, rayon, type, fn, o, dim, mat = {}, extra = ANGLE) => m(id, nom, rayon, type, fn, o, dim, { livre3: VERT, ...mat }, extra);
ang('etagere-angle', 'Étagère d\u2019angle arrondie', 'salon', 'Étagère', 'quartRond', { n: 5 }, [0.42, 0.42, 1.8], { pot: TERRE });
ang('etagere-angle-laiton', 'Étagère d\u2019angle en laiton', 'salon', 'Étagère', 'quartRond', { n: 4, metal: true, k: 1 }, [0.45, 0.45, 1.5], { bois: NOYER, pot: TERRE });
ang('tablettes-angle', 'Trois tablettes d\u2019angle', 'salon', 'Étagère', 'quartRond', { n: 3, mural: true }, [0.36, 0.36, 0.85], { pot: TERRE }, { ...ANGLE, depart: 1.05 });
ang('bibliotheque-angle', 'Bibliothèque d\u2019angle', 'salon', 'Bibliothèque', 'bibliothequeAngle', {}, [1.5, 1.1, 2], { pot: TERRE, fibre: ROTIN });
ang('tv-angle', 'Meuble TV d\u2019angle', 'salon', 'Meuble TV', 'panCoupe', { hp: 0.1, assise: 'pieds', tiroirs: 1, q: 0.36, niche: 0.42, facade: 'cannele' }, [1.05, 1.05, 0.5], { pied: LAITON, pot: TERRE }, ANGLESUP);
ang('buffet-angle', 'Buffet d\u2019angle', 'repas', 'Buffet', 'panCoupe', { facade: 'cannele', dedans: 'vaisselle' }, [0.85, 0.85, 0.88], { pot: { m: 'ceramique', c: '#f1ebe0' } }, ANGLESUP);
ang('vitrine-angle', 'Vitrine d\u2019angle', 'repas', 'Vaisselier', 'panCoupe', { vitre: true, dedans: 'vaisselle', tablettes: 4 }, [0.7, 0.7, 1.95], { pot: { m: 'ceramique', c: '#f1ebe0' } });
ang('banquette-angle', 'Banquette d\u2019angle', 'repas', 'Banc', 'banquetteAngle', {}, [1.9, 1.4, 0.86], { facade: CHENE, tissu: T('#dccbb2', 'boucle'), plaid: T('#8f7b68') });
ang('armoire-angle', 'Armoire d\u2019angle', 'chambre', 'Armoire', 'panCoupe', { dressing: true, q: 0.55 }, [1.05, 1.05, 2.05], { facade: L('#e3d9ca'), coussin: T('#dccbb2') });
ang('dressing-angle', 'Dressing d\u2019angle ouvert', 'chambre', 'Dressing', 'dressingAngle', { led: true }, [1.9, 1.5, 2.05], { facade: CHENE, coussin: T('#dccbb2') });
ang('dressing-angle-vide', 'Dressing d\u2019angle, vide', 'chambre', 'Dressing', 'dressingAngle', { vide: true }, [1.9, 1.5, 2.05], { facade: CHENE });
ang('commode-angle', 'Commode d\u2019angle', 'chambre', 'Commode', 'panCoupe', { tiroirs: 3, assise: 'pieds', hp: 0.12, dedans: 'linge' }, [0.8, 0.8, 0.85], { facade: L('#b9bd9b') }, ANGLESUP);
ang('vasque-angle', 'Meuble vasque d\u2019angle', 'bain', 'Meuble vasque', 'vasqueAngle', {}, [0.68, 0.68, 0.86], { facade: CHENE, plan: TRAV });
ang('vasque-angle-suspendue', 'Vasque d\u2019angle suspendue', 'bain', 'Meuble vasque', 'vasqueAngle', { suspendu: true, facade: 'lisse' }, [0.6, 0.6, 0.86], { facade: TAUPE, plan: TRAV });
ang('lave-mains-angle', 'Lave-mains d\u2019angle', 'bain', 'Lave-mains', 'laveMainsAngle', {}, [0.4, 0.4, 0.88], { plan: TRAV });
ang('baignoire-angle', 'Baignoire d\u2019angle', 'bain', 'Baignoire', 'baignoireAngle', {}, [1.4, 1.4, 0.58], { tablier: TRAV, livre2: AMBRE });
ang('colonne-angle', 'Colonne d\u2019angle', 'bain', 'Rangement', 'panCoupe', { dedans: 'linge', tablettes: 4, niche: 0.24, q: 0.5 }, [0.42, 0.42, 1.75], { facade: CHENE, coussin: T('#fbf8f2'), pot: TERRE });
ang('bureau-coin', 'Petit bureau d\u2019angle', 'bureau', 'Bureau', 'bureauPan', {}, [0.95, 0.95, 0.75], { structure: NOIR, facade: CHENE }, ANGLESUP);
ang('entree-angle', 'Meuble d\u2019entrée d\u2019angle', 'entree', 'Console', 'panCoupe', { q: 0.5, dedans: 'divers', facade: 'cannage' }, [0.6, 0.6, 0.86], { pot: TERRE }, ANGLESUP);
ang('etagere-cellier-angle', 'Étagères de cellier d\u2019angle', 'cellier', 'Étagère', 'bibliothequeAngle', { bocaux: true }, [1.35, 1.1, 1.95], { fibre: ROTIN });
ang('armoire-cellier-angle', 'Placard de cellier d\u2019angle', 'cellier', 'Armoire', 'panCoupe', { dedans: 'epicerie', tablettes: 5 }, [0.8, 0.8, 1.95], { facade: L('#e3d9ca') });
ang('haut-angle', 'Meuble haut d\u2019angle', 'cuisine', 'Meuble haut', 'panCoupe', { assise: 'suspendu', bois: 'caisson', dedans: 'vaisselle', q: 0.58, tablettes: 1 }, [0.64, 0.64, 0.72], {}, { ...ANGLE, cuisine: true, depart: 1.45 });
ang('bas-angle-pan', 'Bas d\u2019angle à pan coupé', 'cuisine', 'Meuble bas', 'panCoupe', { bois: 'caisson', plan: 'plan', socle: 'facade', hp: 0.1, dedans: 'vaisselle', q: 0.64 }, [0.92, 0.92, 0.9], {}, { ...ANGLESUP, cuisine: true });

/* pour surélever une machine ou un meuble */
const SOCLE = { ...DOSSUP };
cel('socle-tiroir', 'Socle à tiroir pour machine', 'Socle', 'socleMachine', {}, [0.64, 0.62, 0.36], { facade: L('#e3d9ca'), plan: CHENE }, SOCLE);
cel('socle-niche', 'Socle à panier pour machine', 'Socle', 'socleMachine', { niche: true }, [0.64, 0.62, 0.45], { facade: L('#e3d9ca'), plan: CHENE, fibre: ROTIN }, SOCLE);
cel('socle-double', 'Meuble surélevé pour deux machines', 'Socle', 'socleMachine', {}, [1.3, 0.64, 0.42], { facade: CHENE, plan: TRAV }, SOCLE);
cel('estrade', 'Estrade à habiller', 'Socle', 'estrade', {}, [1, 0.8, 0.2], { mural: { m: 'zellige', c: '#f7f3ec' }, plan: CHENE }, SUP);

/* garage et atelier */
const ROUGE = L('#b5402c');
const PETROLE = L('#2f5a63');
const atl = (id, nom, type, fn, o, dim, mat = {}, extra = {}) => m(id, nom, 'garage', type, fn, o, dim, { livre2: L('#efe6d8'), livre3: VERT, accent: ROUGE, fruit1: L('#e08a2e'), fruit2: L('#d6b43c'), noir: L('#26282a'), ...mat }, extra);
atl('etabli', 'Établi en bois avec étau', 'Établi', 'etabli', { caisson: true }, [1.8, 0.65, 0.9], { facade: L('#e3d9ca'), plateau: CHENE, structure: CLAIR, bois: CLAIR }, DOSSUP);
atl('etabli-complet', 'Coin bricolage complet', 'Établi', 'etabliComplet', { caisson: true }, [1.9, 0.65, 1.95], { facade: PETROLE, plateau: NOYER, structure: NOIR, assise: L('#e3d9ca') }, DOS);
atl('etabli-metal', 'Établi métal et chêne', 'Établi', 'etabli', { garni: false }, [1.5, 0.6, 0.88], { structure: NOIR, plateau: CHENE }, DOSSUP);
atl('etabli-rabattable', 'Établi mural rabattable', 'Établi', 'etabliRabat', {}, [1.2, 0.55, 0.55], { metal: NOIR }, MUR(0.38, { support: true }));
atl('treteaux', 'Table sur tréteaux', 'Établi', 'treteaux', {}, [1.8, 0.75, 0.8], { bois: CLAIR }, SUP);
atl('panneau-outils', 'Panneau à outils garni', 'Outils', 'panneauOutils', {}, [1.4, 0.14, 0.95], { assise: CLAIR }, MUR(1));
atl('panneau-outils-sauge', 'Petit panneau à outils', 'Outils', 'panneauOutils', {}, [0.9, 0.14, 0.62], { assise: L('#b9bd9b'), accent: PETROLE }, MUR(1.1));
atl('servante', 'Servante à tiroirs', 'Outils', 'servante', {}, [0.68, 0.46, 0.98], {}, SUP);
atl('servante-petrole', 'Servante bleu pétrole', 'Outils', 'servante', { n: 5 }, [0.62, 0.44, 0.88], { accent: PETROLE }, SUP);
atl('caisse-outils', 'Caisse à outils', 'Outils', 'caisseOutils', {}, [0.46, 0.24, 0.26], {}, SUR);
atl('perceuse-colonne', 'Perceuse à colonne', 'Machine', 'perceuseColonne', {}, [0.32, 0.46, 0.85], { accent: PETROLE }, SUR);
atl('scie-table', 'Scie sur table', 'Machine', 'scieTable', {}, [0.75, 0.68, 0.88], { structure: NOIR });
atl('scie-onglet', 'Scie à onglet', 'Machine', 'scieOnglet', {}, [0.56, 0.5, 0.48], {}, SUR);
atl('compresseur', 'Compresseur', 'Machine', 'compresseur', {}, [0.72, 0.34, 0.66]);
atl('aspirateur-atelier', 'Aspirateur d\u2019atelier', 'Machine', 'aspirateurAtelier', {}, [0.46, 0.46, 0.6], { accent: L('#e0a72e') });
atl('etagere-lourde', 'Étagère d\u2019atelier garnie', 'Rangement', 'etagereLourde', {}, [1.2, 0.45, 1.85], { metal: NOIR, accent: NOIR, bois: CLAIR }, DOS);
atl('etagere-lourde-vide', 'Étagère d\u2019atelier vide', 'Rangement', 'etagereLourde', { vide: true }, [1.2, 0.45, 1.85], { metal: INOX, accent: INOX, bois: CLAIR }, DOS);
atl('armoire-atelier', 'Armoire métallique', 'Rangement', 'armoireOutils', {}, [0.9, 0.42, 1.8], { accent: PETROLE, facade: PETROLE }, DOS);
atl('armoire-atelier-murale', 'Petite armoire murale', 'Rangement', 'armoireOutils', {}, [0.7, 0.28, 0.62], { accent: ROUGE, facade: ROUGE }, MUR(1.25));
atl('bacs-vis', 'Mur de bacs à visserie', 'Rangement', 'bacsVis', {}, [0.9, 0.2, 0.75], { metal: { m: 'metal', c: '#f3f3f0' } }, MUR(1));
atl('casier-vis', 'Casier à petites pièces', 'Rangement', 'casierVis', {}, [0.4, 0.16, 0.42], { accent: PETROLE }, SUR);
atl('coffre-garage', 'Coffre de rangement', 'Rangement', 'coffreRangement', {}, [0.8, 0.45, 0.5], { accent: L('#7d8a6a') }, SUP);
atl('rack-bois', 'Range-planches mural', 'Rangement', 'rackBois', {}, [2, 0.32, 0.9], { metal: NOIR, bois: CLAIR, plateau: NOYER }, MUR(0.9));
atl('jardinage', 'Outils de jardin au mur', 'Rangement', 'jardinage', {}, [1, 0.16, 1.55], { accent: PETROLE, fibre: { m: 'jute', c: '#c9a15f' } }, MUR(0.12));
atl('tabouret-atelier', 'Tabouret d\u2019atelier', 'Siège', 'tabouretAtelier', {}, [0.5, 0.5, 0.62], {});
atl('neon-atelier', 'Réglette d\u2019atelier', 'Éclairage', 'neon', {}, [1.25, 0.1, 0.07], {}, PLAF);
atl('projecteur-chantier', 'Projecteur de chantier', 'Éclairage', 'baladeuse', {}, [0.34, 0.3, 0.42], { accent: L('#e0a72e') }, SUR);
atl('peinture', 'Pots de peinture et rouleau', 'Accessoire', 'peinture', {}, [0.52, 0.46, 0.34], { fibre: { m: 'jute', c: '#c9a15f' } });
atl('echelle-alu', 'Échelle appuyée', 'Accessoire', 'echelle', {}, [0.42, 0.55, 2.05], { metal: INOX }, DOS);
atl('diable', 'Diable de transport', 'Accessoire', 'diable', {}, [0.5, 0.45, 1.15], { accent: L('#e0a72e') });
atl('jerricans', 'Jerricans', 'Accessoire', 'jerrican', {}, [0.52, 0.18, 0.42], { accent: VERT });
atl('extincteur', 'Extincteur', 'Accessoire', 'extincteur', {}, [0.24, 0.2, 0.5], {}, MUR(0.9));
atl('borne', 'Borne de recharge', 'Accessoire', 'borne', {}, [0.26, 0.2, 0.6], { lumiere: { m: 'lumiere', c: '#bfe8c6' } }, MUR(0.85));
atl('tapis-atelier', 'Dalles de sol d\u2019atelier', 'Accessoire', 'tapisAtelier', {}, [2.4, 1.6, 0.012], { tapis: L('#6d6f6c'), motif: L('#b9b5ae') }, { tapis: true });
atl('velo', 'Vélo', 'Véhicule', 'velo', {}, [1.75, 0.6, 0.98], { accent: PETROLE });
atl('velo-mural', 'Vélo au mur', 'Véhicule', 'veloMural', {}, [1.75, 0.64, 0.98], { accent: L('#c06a40') }, MUR(0.75));
atl('velos-mural', 'Deux vélos au mur', 'Véhicule', 'veloMural', { n: 2 }, [1.75, 0.64, 2], { accent: VERT }, MUR(0.05));
atl('scooter', 'Scooter', 'Véhicule', 'moto', {}, [0.68, 1.85, 1.15], { accent: L('#e9dcc6'), cuir2: { m: 'cuir', c: '#a5653a' } });
atl('voiture', 'Petite voiture', 'Véhicule', 'voiture', {}, [1.75, 3.75, 1.48], { carrosserie: L('#a9b7ae'), vitro: { m: 'verrelaque', c: '#17191b' } });
atl('pneus', 'Pile de pneus', 'Véhicule', 'pneus', {}, [0.62, 0.62, 0.84]);
atl('pneus-mural', 'Pneus sur support mural', 'Véhicule', 'pneus', { mural: true }, [0.92, 0.62, 0.62], { metal: NOIR }, MUR(1.35));
atl('tondeuse', 'Tondeuse', 'Jardin', 'tondeuse', {}, [0.5, 1.25, 0.98], { accent: VERT, fibre: T('#3a3b3b') });
LISTE.slice(dejaLa).forEach((x) => { x.nouveau = true; });

for (const x of LISTE) if (/^(canape-angle|bureau-angle|bas-angle|douche-cabine)/.test(x.id)) x.angle = true;
// l'ombre rectangulaire tomberait dans le creux des meubles en équerre
for (const x of LISTE) if (x.angle) x.sansOmbre = true;

export const CATALOGUE = LISTE;
const INDEX = new Map(LISTE.map((x) => [x.id, x]));
export const modele = (id) => INDEX.get(id);
export const NOMS_RAYONS = Object.fromEntries(RAYONS);

/** Couleur ou matière retenue pour une partie : choix du meuble, puis de la pièce, puis du modèle. */
const DE_LA_PIECE = { facade: 'facade', plan: 'plan', robinet: 'robinet', metal: 'metalCuisine', mural: 'credence' };
export function choixPartie(mod, partie, mat = {}, finitions = null) {
  if (mat[partie]) return mat[partie];
  const cle = DE_LA_PIECE[partie];
  if (cle && finitions && finitions[cle] && (partie === 'robinet' || (partie === 'mural' ? mod.fn === 'credence' : mod.cuisine))) return finitions[cle];
  return mod.mat[partie] || DEFAUTS[partie] || DEFAUTS.bois;
}

/** Construit un meuble. Renvoie { groupe, lampes, parties, mobiles }.
    « ouverture » donne le degré d'ouverture de chaque porte ou tiroir, de 0 à 1. */
const GENRES = { Vaisselier: 'vaisselle', Buffet: 'vaisselle', Commode: 'linge', Chevet: 'divers', Armoire: 'linge' };
/** Réglages retenus pour un meuble : ses choix, sinon ceux du modèle. */
export function reglagesDe(mod, opt = {}) {
  return Object.fromEntries(Object.entries(mod.reglages || {}).map(([k, [, choix, depart]]) => [k, opt && Object.hasOwn(choix, opt[k]) ? opt[k] : depart]));
}
export function fabriquer(mod, dim, mat, finitions, ouverture = null, halo = null, opt = null) {
  const a = new Atelier();
  if (ouverture) a.ouverture = ouverture;
  const options = { ...mod.o, ...reglagesDe(mod, opt) };
  if (mod.fn === 'meuble') options.dedans = GENRES[mod.type] || (mod.rayon === 'bain' || mod.rayon === 'chambre' ? 'linge' : 'divers');
  if (mod.cuisine && finitions && finitions.styleFacade) options.facade = finitions.styleFacade;
  if (mod.cuisine && finitions && finitions.poigneeCuisine) options.poi = finitions.poigneeCuisine;
  if (halo) options.halo = halo;
  (FABRIQUE[mod.fn] || FABRIQUE_PLUS[mod.fn] || FABRIQUE_ANGLE[mod.fn] || FABRIQUE_ATELIER[mod.fn])(a, { l: dim[0], p: dim[1], h: dim[2] }, options);
  const parties = Object.keys(PARTIES).filter((k) => a.lots.has(k)).sort((x, y) => DETAILS.has(x) - DETAILS.has(y));
  const groupe = a.finir((lot) => (estSpecial(lot) ? special(lot) : matiere(choixPartie(mod, lot, mat, finitions))));
  const teinte = mat.lumiere ? mat.lumiere.c : null;
  return { groupe, lampes: a.lampes.map((l) => ({ ...l, c: teinte })), parties, mobiles: a.mobiles, projections: a.projections.map((q) => ({ ...q, teintes: ['projcentre', 'projbord', 'projtour'].map((k) => choixPartie(mod, k, mat, finitions).c) })) };
}
