/* Onglet Finitions : murs, sols, plafond, plinthes, portes, interrupteurs, robinets, cuisine. */
import { etat, modifier, niveauActif, prevenir } from './etat.js?v=17';
import { COTES, FORMES_CHEMINEE, NOMS_COTES, net, resoudre } from './plan.js?v=17';
import {
  AMBIANCES, FACADES, INTERRUPTEURS, PARTIES_CHEMINEE, PLINTHES, POIGNEES, POIGNEES_CUISINE, POIGNEES_PLACARD, PORTES, SYSTEMES, finiCheminee, finiOuverture, finitions, nbVantaux, revetementNeuf
} from './finitions.js?v=17';
import { choix, choixRevetement, couleurs, dire, el, nuancier, pas, section, segments } from './champs.js?v=17';
import { NEUTRES } from './matieres.js?v=17';
import { modele } from './catalogue.js?v=17';
import { ouvrirPlacard, placardOuvert } from './vue.js?v=17';

let murVise = 'tous';
const copie = (v) => JSON.parse(JSON.stringify(v));

/** Mur le plus dégagé : c'est lui qui reçoit la couleur d'accent. */
function murAccent(piece) {
  const n = niveauActif();
  const r = net(etat.projet, piece);
  const libre = Object.fromEntries(COTES.map((c) => [c, c === 'N' || c === 'S' ? r.x1 - r.x0 : r.y1 - r.y0]));
  const oppose = { N: 'S', S: 'N', E: 'O', O: 'E' };
  for (const o of n.ouvertures) {
    const t = resoudre(etat.projet, n, o);
    if (!t) continue;
    if (t.piece === piece) libre[o.cote] -= (t.a1 - t.a0) * 1.5;
    if (t.voisin === piece) libre[oppose[o.cote]] -= (t.a1 - t.a0) * 1.5;
  }
  return COTES.reduce((a, b) => (libre[b] > libre[a] ? b : a));
}

export function panneauFinitions(piece) {
  if (!piece) return [el('p', { class: 'note' }, 'Choisis une pièce dans la liste, ou touche-la dans la maison.')];
  const f = finitions(piece);
  const id = piece.id;
  const cible = (p) => p.niveaux[etat.niveau].pieces.find((q) => q.id === id);
  const regler = (cle, valeur, groupe = null) => modifier((p) => {
    const q = cible(p);
    q.finitions = { ...(q.finitions || {}), [cle]: valeur };
  }, groupe && `${id}-${groupe}`);

  /* ambiances */
  const ambiances = el('div', { class: 'ambiances' }, ...AMBIANCES.map((a) => {
    const bandes = el('i', { 'aria-hidden': 'true' });
    for (const c of [a.f.mur.c, (a.f.accent || a.f.mur).c, a.f.sol.c]) { const b = el('b'); b.style.backgroundColor = c; bandes.append(b); }
    return el('button', { type: 'button', 'data-cle': `amb-${a.nom}`, onclick: () => modifier((p) => {
      const q = cible(p);
      const { accent, ...reste } = copie(a.f);
      q.finitions = { ...(q.finitions || {}), ...reste, murs: accent ? { [murAccent(piece)]: accent } : {} };
    }) }, bandes, el('span', {}, a.nom));
  }));

  /* murs */
  if (murVise !== 'tous' && !COTES.includes(murVise)) murVise = 'tous';
  const mur = murVise === 'tous' ? f.mur : f.murs[murVise] || f.mur;
  const changerMur = (v, groupe) => modifier((p) => {
    const q = cible(p);
    const g = finitions(q);
    if (murVise === 'tous') q.finitions = { ...(q.finitions || {}), mur: v };
    else q.finitions = { ...(q.finitions || {}), murs: { ...g.murs, [murVise]: v } };
  }, groupe && `${id}-${murVise}-${groupe}`);
  const murs = [
    segments('Mur à changer', [['tous', 'Tous'], ...COTES.map((c) => [c, NOMS_COTES[c][0].toUpperCase() + NOMS_COTES[c].slice(1)])], murVise, (v) => { murVise = v; prevenir('panneau'); }),
    ...choixRevetement('mur', mur, changerMur),
    murVise !== 'tous' && f.murs[murVise] ? el('button', { type: 'button', class: 'bouton', onclick: () => modifier((p) => {
      const q = cible(p);
      const m = { ...q.finitions.murs };
      delete m[murVise];
      q.finitions = { ...q.finitions, murs: m };
    }) }, 'Reprendre la finition des autres murs') : null,
    murVise === 'tous' && Object.keys(f.murs).length ? el('button', { type: 'button', class: 'bouton', onclick: () => regler('murs', {}) }, 'Mettre tous les murs pareils') : null
  ];

  /* sol */
  const sol = f.sol
    ? [
      ...choixRevetement('sol', f.sol, (v, g) => regler('sol', { ...v, ...(f.sol.r ? { r: true } : {}) }, g)),
      el('div', { class: 'duo' },
        el('button', { type: 'button', class: 'bouton', 'data-cle': 'sens-sol', onclick: () => regler('sol', { ...f.sol, r: !f.sol.r }) }, 'Tourner le sens'),
        el('button', { type: 'button', class: 'bouton', 'data-cle': 'sol-vide', onclick: () => regler('sol', null) }, 'Sol brut'))
    ]
    : [el('div', { class: 'motifs' }, ...[['parquet', 'Parquet'], ['carrelage', 'Carrelage'], ['beton', 'Béton'], ['moquette', 'Moquette']].map(([t, nom]) => {
      const b = el('button', { type: 'button', 'data-cle': `sol-${t}`, onclick: () => regler('sol', revetementNeuf('sol', t)) }, el('span', {}, nom));
      b.classList.add('simple');
      return b;
    }))];

  /* menuiseries de la pièce */
  const n = niveauActif();
  const touchees = n.ouvertures.map((o) => resoudre(etat.projet, n, o)).filter((t) => t && (t.piece === piece || t.voisin === piece)).map((t) => t.ouverture);
  const groupe = (types) => touchees.filter((o) => types.includes(o.type));
  const appliquer = (liste, champ, valeur, g) => {
    const ids = new Set(liste.map((o) => o.id));
    modifier((p) => { for (const o of p.niveaux[etat.niveau].ouvertures) if (ids.has(o.id)) o.fini = { ...(o.fini || {}), [champ]: valeur }; }, g && `${id}-${champ}-${g}`);
  };
  const partout = (types, source, quoi) => el('button', { type: 'button', class: 'bouton', onclick: () => {
    modifier((p) => { for (const v of p.niveaux) for (const o of v.ouvertures) if (types.includes(o.type)) o.fini = copie(source); });
    dire(`${quoi} de toute la maison mises à jour.`);
  } }, `Appliquer à toute la maison`);
  const portes = groupe(['porte']);
  const fenetres = groupe(['fenetre', 'portefenetre']);
  const exterieures = groupe(['entree', 'garage']);
  const placards = groupe(['placard']);
  const reglagesPorte = (liste, types, quoi) => {
    const v = finiOuverture(liste[0]);
    return [
      types[0] === 'garage' ? null : choix('Modèle de porte', Object.entries(PORTES), v.modele, (k) => appliquer(liste, 'modele', k)),
      nuancier('Finition de la porte', v.m, 'menuiserie', (m, g) => appliquer(liste, 'm', m, g)),
      choix('Poignée', Object.entries(types.includes('placard') ? POIGNEES_PLACARD : POIGNEES), v.poignee, (k) => appliquer(liste, 'poignee', k)),
      ...(types.includes('placard') ? reglagesVantaux(liste[0]) : []),
      nuancier('Couleur de la poignée', v.pm, 'poignee', (m, g) => appliquer(liste, 'pm', m, g)),
      partout(types, v, quoi)
    ];
  };

  const meubles = n.meubles.filter((m) => m.piece === id).map((m) => modele(m.modele));
  const cuisine = piece.type === 'cuisine' || meubles.some((m) => m.cuisine);
  const retour = (cle) => (f[cle] ? el('button', { type: 'button', class: 'bouton', onclick: () => regler(cle, null) }, 'Revenir au choix de départ') : null);

  /* cheminée */
  const foyerIci = n.objets.find((o) => o.piece === id);
  const reglerFoyer = (fn, g) => modifier((p) => {
    const o = p.niveaux[etat.niveau].objets.find((x) => x.id === foyerIci.id);
    o.fini = { ...(o.fini || {}) };
    fn(o.fini);
  }, g && `${id}-foyer-${g}`);
  const feu = foyerIci && finiCheminee(foyerIci);
  const cheminee = foyerIci ? section('Cheminée',
    segments('Forme de la cheminée', Object.entries(FORMES_CHEMINEE), feu.forme, (v) => reglerFoyer((f2) => { f2.forme = v; })),
    ...Object.entries(PARTIES_CHEMINEE).filter(([k]) => k !== 'hotte' || feu.forme !== 'sans')
      .map(([k, [nom, usage]]) => nuancier(nom, feu.mat[k], usage, (m, g) => reglerFoyer((f2) => { f2.mat = { ...(f2.mat || {}), [k]: m }; }, g && `${k}-${g}`))),
    el('p', { class: 'note' }, 'Dans Meubles, les cadres à poser se placent sur la poutre. Les tableaux muraux s\u2019accrochent aussi sur la hotte : glisse-les dessus.'),
    foyerIci.fini ? el('button', { type: 'button', class: 'bouton', onclick: () => modifier((p) => { delete p.niveaux[etat.niveau].objets.find((x) => x.id === foyerIci.id).fini; }) }, 'Revenir à la cheminée d\u2019origine') : null) : null;

  return [
    cheminee,
    section('Ambiances', el('p', { class: 'note' }, 'Un point de départ complet : murs, sol, robinets et cuisine. Tout reste modifiable.'), ambiances),
    section('Murs', murs),
    section('Sol', sol),
    section('Plafond',
      couleurs('Couleur du plafond', NEUTRES, f.plafond.c, (c, g) => regler('plafond', { ...f.plafond, c }, g ? 'plafond' : null)),
      coche('Corniche moulurée', f.plafond.corniche, (v) => regler('plafond', { ...f.plafond, corniche: v }))),
    section('Plinthes',
      segments('Modèle de plinthe', Object.entries(PLINTHES), f.plinthe.style, (v) => regler('plinthe', { ...f.plinthe, style: v })),
      f.plinthe.style === 'aucune' ? null : pas({ libelle: 'Hauteur', cle: 'h-plinthe', valeur: f.plinthe.h, min: 0.03, max: 0.3, increment: 0.01, surChange: (v) => regler('plinthe', { ...f.plinthe, h: v }, 'h-plinthe') }),
      f.plinthe.style === 'aucune' ? null : nuancier('Matière des plinthes', f.plinthe.m, 'menuiserie', (m, g) => regler('plinthe', { ...f.plinthe, m }, g))),
    portes.length ? section('Portes et poignées', reglagesPorte(portes, ['porte'], 'Les portes')) : null,
    placards.length ? section('Portes de placard', reglagesPorte(placards, ['placard'], 'Les portes de placard')) : null,
    exterieures.length ? section(exterieures[0].type === 'garage' ? 'Porte de garage' : 'Porte extérieure', reglagesPorte(exterieures, [exterieures[0].type], 'Les portes extérieures')) : null,
    fenetres.length ? section('Fenêtres',
      nuancier('Cadre des fenêtres', finiOuverture(fenetres[0]).m, 'menuiserie', (m, g) => appliquer(fenetres, 'm', m, g)),
      nuancier('Poignée de fenêtre', finiOuverture(fenetres[0]).pm, 'poignee', (m, g) => appliquer(fenetres, 'pm', m, g)),
      partout(['fenetre', 'portefenetre'], finiOuverture(fenetres[0]), 'Les fenêtres')) : null,
    section('Interrupteurs',
      segments('Modèle d\u2019interrupteur', Object.entries(INTERRUPTEURS), f.inter.style, (v) => regler('inter', { ...f.inter, style: v })),
      nuancier('Matière des interrupteurs', f.inter.m, 'menuiserie', (m, g) => regler('inter', { ...f.inter, m }, g))),
    section('Robinetterie',
      el('p', { class: 'note' }, 'S\u2019applique aux éviers, vasques, douches et baignoires de la pièce.'),
      nuancier('Métal des robinets', f.robinet || { m: 'metal', c: '#c79a55' }, 'robinet', (m, g) => regler('robinet', m, g)), retour('robinet')),
    cuisine ? section('Façades et plans de travail',
      el('p', { class: 'note' }, 'S\u2019applique à tous les éléments de cuisine de la pièce.'),
      choix('Style des façades', Object.entries(FACADES), f.styleFacade || 'lisse', (v) => regler('styleFacade', v)),
      nuancier('Matière des façades', f.facade || { m: 'laque', c: '#f7f3ec' }, 'facade', (m, g) => regler('facade', m, g)),
      f.styleFacade === 'gorge' ? null : choix('Poignées des placards', Object.entries(POIGNEES_CUISINE), f.poigneeCuisine || 'barre', (v) => regler('poigneeCuisine', v)),
      f.styleFacade === 'gorge' ? null : nuancier('Métal des poignées', f.metalCuisine || { m: 'metal', c: '#c79a55' }, 'metal', (m, g) => regler('metalCuisine', m, g)),
      meubles.some((m) => m.fn === 'credence') ? nuancier('Mur derrière l\u2019évier (crédence)', f.credence || { m: 'zellige', c: '#f7f3ec' }, 'mural', (m, g) => regler('credence', m, g))
        : el('p', { class: 'note' }, 'Pour habiller le mur derrière l\u2019évier, ajoute une crédence depuis Meubles.'),
      nuancier('Matière du plan de travail', f.plan || { m: 'bois', c: '#cfa878' }, 'plan', (m, g) => regler('plan', m, g))) : null,
    el('button', { type: 'button', class: 'bouton', onclick: () => {
      const source = copie(piece.finitions || {});
      modifier((p) => { for (const q of p.niveaux[etat.niveau].pieces) if (q.type !== 'placard') q.finitions = copie(source); });
      dire('Finitions copiées sur tout le niveau. Tu peux annuler.');
    } }, 'Copier ces finitions sur tout le niveau')
  ];
}

/** Façon d'ouvrir un placard et nombre de portes. */
function reglagesVantaux(o) {
  const changer = (fn) => modifier((p) => { fn(p.niveaux[etat.niveau].ouvertures.find((x) => x.id === o.id)); });
  const systeme = o.systeme || 'battant';
  const choixN = systeme === 'pliant' ? [2, 4, 6] : (systeme === 'coulissant' ? [2, 3, 4] : [1, 2, 4]);
  return [
    segments('Ouverture des portes', Object.entries(SYSTEMES), systeme, (v) => changer((q) => { delete q.vantaux; if (v === 'battant') delete q.systeme; else q.systeme = v; })),
    segments('Nombre de portes', choixN.map((v) => [v, `${v} porte${v > 1 ? 's' : ''}`]), nbVantaux(o, o.largeur), (v) => changer((q) => { q.vantaux = v; })),
    etat.vue === 'visite' ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'placard-ouvrir', onclick: () => ouvrirPlacard(o.id) }, placardOuvert(o.id) ? 'Fermer le placard' : 'Ouvrir le placard') : null
  ];
}

/** Couleurs d'une seule porte ou fenêtre, avec la possibilité de les étendre à la maison. */
export function reglagesOuverture(o) {
  if (['passage', 'arche'].includes(o.type)) return [];
  const v = finiOuverture(o);
  const fenetre = ['fenetre', 'portefenetre'].includes(o.type);
  const memes = fenetre ? ['fenetre', 'portefenetre'] : [o.type];
  const regler = (champ, valeur, g) => modifier((p) => {
    const q = p.niveaux[etat.niveau].ouvertures.find((x) => x.id === o.id);
    q.fini = { ...(q.fini || {}), [champ]: valeur };
  }, g && `${o.id}-${champ}-${g}`);
  return [
    el('h3', {}, 'Style et couleurs'),
    fenetre || o.type === 'garage' ? null : choix('Modèle de porte', Object.entries(PORTES), v.modele, (k) => regler('modele', k)),
    nuancier(fenetre ? 'Couleur du cadre' : 'Couleur de la porte', v.m, 'menuiserie', (m, g) => regler('m', m, g)),
    fenetre || o.type === 'garage' ? null : choix('Poignée', Object.entries(o.type === 'placard' ? POIGNEES_PLACARD : POIGNEES), v.poignee, (k) => regler('poignee', k)),
    ...(o.type === 'placard' ? reglagesVantaux(o) : []),
    nuancier('Couleur de la poignée', v.pm, 'poignee', (m, g) => regler('pm', m, g)),
    el('button', { type: 'button', class: 'bouton', 'data-cle': 'ouv-partout', onclick: () => {
      const source = copie(finiOuverture(o));
      modifier((p) => { for (const n of p.niveaux) for (const q of n.ouvertures) if (memes.includes(q.type)) q.fini = copie(source); });
      dire(fenetre ? 'Toutes les fenêtres ont ce style.' : 'Toutes les portes de ce type ont ce style.');
    } }, fenetre ? 'Pareil sur toutes les fenêtres' : 'Pareil sur toute la maison'),
    el('h3', {}, 'Place et dimensions')
  ];
}

function coche(libelle, active, surChange) {
  const c = el('input', { type: 'checkbox', 'data-cle': libelle });
  c.checked = active;
  c.addEventListener('change', () => surChange(c.checked));
  return el('label', { class: 'coche' }, c, libelle);
}
