/* Onglet Meubles : catalogue, ajout, fiche d'un meuble et ses commandes. */
import { choisir, etat, finGroupe, meubleActif, modifier, niveauActif, prevenir } from './etat.js?v=18';
import { CATALOGUE, NOMS_RAYONS, PARTIES, RAYONS, choixPartie, fabriquer, modele, reglagesDe } from './catalogue.js?v=18';
import { MATIERES } from './matieres.js?v=18';
import { finitions } from './finitions.js?v=18';
import { aimanterAngle, ajuster, ajusterPlacard, altitude, amener, attacher, bornesTaille, demi, pieceDe, placer, poserSur, position, suivre } from './placement.js?v=18';
import { vignette } from './vignettes.js?v=18';
import { bouger, centreMeuble, ouvrir, regarderLumiere } from './vue.js?v=18';
import { estOuvert, nbPortes, objetDe } from './mobilier.js?v=18';
import { verrouiller } from './panneau-agencement.js?v=18';
import { $, choix, dire, el, nuancier, pas, pendant, segments, titre } from './champs.js?v=18';

let outils = { pieceCourante: () => null, montrer: () => {} };
const cm = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
export const tailleCm = (d) => d.map((v) => cm.format(v * 100)).join(' × ');
/** Nom donné par la personne, ou nom du modèle. */
export const nomMeuble = (m) => m.nom || modele(m.modele).nom;
const copie = (v) => JSON.parse(JSON.stringify(v));
let compte = 0;
function identifiant() {
  compte += 1;
  return `m${Date.now().toString(36)}${compte.toString(36)}`;
}

/* ---------- filtres ---------- */
const filtre = { rayon: 'tout', texte: '', type: '', matiere: '', large: '' };
const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, ' ').toLowerCase();
const index = new Map(CATALOGUE.map((m) => [m.id, simple(`${m.nom} ${m.type} ${NOMS_RAYONS[m.rayon]}`)]));
const matieresDe = new Map();
function contient(m, k) {
  if (!matieresDe.has(m.id)) {
    const { groupe, parties } = fabriquer(m, m.dim, {}, null);
    groupe.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    matieresDe.set(m.id, new Set(parties.map((p) => choixPartie(m, p).m)));
  }
  return matieresDe.get(m.id).has(k);
}
function trouver() {
  const mots = simple(filtre.texte).split(/\s+/).filter(Boolean).map((t) => (t.length > 3 ? t.replace(/[sx]$/, '') : t));
  return CATALOGUE.filter((m) => {
    if (!mots.length && filtre.rayon === 'nouveau' && !m.nouveau) return false;
    if (!mots.length && filtre.rayon === 'angle' && !m.angle) return false;
    // une recherche porte sur tout le catalogue
    if (!mots.length && !['tout', 'nouveau', 'angle'].includes(filtre.rayon) && m.rayon !== filtre.rayon) return false;
    if (filtre.type && m.type !== filtre.type) return false;
    if (filtre.large && m.dim[0] > Number(filtre.large) + 0.001) return false;
    if (!mots.every((t) => index.get(m.id).includes(t))) return false;
    return !filtre.matiere || contient(m, filtre.matiere);
  });
}

/* ---------- catalogue (construit une fois, puis conservé) ---------- */
let noeud = null;
let grille;
let voyant;
let champType;
let resume;
function construireCatalogue() {
  const recherche = el('input', { type: 'search', id: 'recherche', placeholder: 'Chercher un meuble', autocomplete: 'off', enterkeyhint: 'search' });
  recherche.addEventListener('input', () => { filtre.texte = recherche.value; filtre.type = ''; remplir(); });
  recherche.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') recherche.blur(); });
  const loupe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  loupe.setAttribute('viewBox', '0 0 24 24');
  loupe.setAttribute('aria-hidden', 'true');
  const trait = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  trait.setAttribute('d', 'M17 17l4 4M10.5 18a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15z');
  loupe.append(trait);
  const rayons = el('div', { class: 'rayons', role: 'group', 'aria-label': 'Catégorie' }, ...[['tout', 'Tout'], ['nouveau', 'Nouveautés'], ['angle', 'D\u2019angle'], ...RAYONS].map(([k, nom]) => el('button', {
    type: 'button', 'data-rayon': k, onclick: () => { filtre.rayon = k; filtre.type = ''; filtre.texte = ''; recherche.value = ''; remplir(); }
  }, nom)));
  champType = el('div');
  const matieres = [['', 'Toutes'], ...['bois', 'rotin', 'cannage', 'lin', 'boucle', 'velours', 'cuir', 'metal', 'pierre', 'marbre', 'terre', 'ceramique', 'verre', 'jute'].map((k) => [k, MATIERES[k].nom])];
  grille = el('div', { class: 'grille' });
  resume = el('p', { class: 'note', role: 'status' });
  voyant = new IntersectionObserver((entrees) => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      voyant.unobserve(e.target);
      vignette(modele(e.target.dataset.modele), e.target);
    }
  }, { rootMargin: '300px' });
  noeud = el('div', { class: 'catalogue' },
    el('div', { class: 'recherche' }, el('label', { class: 'invisible', for: 'recherche' }, 'Chercher un meuble'), loupe, recherche),
    rayons,
    champType,
    el('div', { class: 'duo' },
      choix('Matière', matieres, '', (v) => { filtre.matiere = v; remplir(); }),
      choix('Largeur max', [['', 'Toutes'], ['0.4', '40 cm'], ['0.6', '60 cm'], ['0.8', '80 cm'], ['1', '1 m'], ['1.2', '1,20 m'], ['1.6', '1,60 m'], ['2', '2 m']], '', (v) => { filtre.large = v; remplir(); })),
    resume, grille);
}
function remplir() {
  for (const b of noeud.querySelectorAll('[data-rayon]')) b.setAttribute('aria-pressed', String(!filtre.texte && b.dataset.rayon === filtre.rayon));
  const types = [...new Set(CATALOGUE.filter((m) => filtre.rayon === 'tout' || ({ nouveau: m.nouveau, angle: m.angle }[filtre.rayon] ?? m.rayon === filtre.rayon)).map((m) => m.type))];
  champType.hidden = Boolean(filtre.texte) || types.length < 2;
  champType.replaceChildren(choix('Type', [['', 'Tous les types'], ...types.map((t) => [t, t])], filtre.type, (v) => { filtre.type = v; remplir(); }));
  const liste = trouver();
  resume.textContent = liste.length ? `${liste.length} modèle${liste.length > 1 ? 's' : ''}. Touche une image pour l\u2019ajouter.` : 'Aucun modèle ne correspond. Essaie un autre mot ou retire un filtre.';
  voyant.disconnect();
  grille.replaceChildren(...liste.map((m) => {
    const c = el('canvas', { 'data-modele': m.id, 'aria-hidden': 'true', width: 2, height: 2 });
    voyant.observe(c);
    return el('button', { type: 'button', class: 'carte', 'data-ajout': m.id, onclick: () => ajouter(m) }, c, el('strong', {}, m.nom), el('small', {}, `${tailleCm(m.dim)} cm`));
  }));
}

const RAYON_PIECE = { salon: 'salon', cuisine: 'cuisine', chambre: 'chambre', bain: 'bain', wc: 'bain', bureau: 'bureau', entree: 'entree', couloir: 'entree', cellier: 'cellier', garage: 'garage', placard: 'rangement' };
let dernierePiece = null;
export function panneauCatalogue(piece) {
  if (!noeud) construireCatalogue();
  if (piece && piece.id !== dernierePiece) {
    dernierePiece = piece.id;
    filtre.rayon = RAYON_PIECE[piece.type] || 'tout';
    filtre.type = piece.type === 'placard' ? 'Intérieur de placard' : '';
    remplir();
  } else if (!grille.childElementCount) remplir();
  return [noeud];
}

/* ---------- actions ---------- */
function ajouter(mod) {
  const piece = outils.pieceCourante();
  if (!piece) { dire('Choisis d\u2019abord une pièce.'); return; }
  const n = niveauActif();
  const m = { id: identifiant(), modele: mod.id, piece: piece.id, x: 0, y: 0, rot: 0, dim: [...mod.dim], mat: {} };
  m.dim[2] = Math.min(m.dim[2], n.hauteur - 0.02);
  if (mod.depart) m.z = Math.max(0, Math.min(mod.depart, n.hauteur - m.dim[2] - 0.05));
  const reduit = piece.type === 'placard';
  let remplace = false;
  modifier((p) => {
    const v = p.niveaux[etat.niveau];
    if (reduit) {
      ajusterPlacard(p, v, m);
      // un aménagement complet prend la place du précédent
      const plein = (x) => x.placard === true && x.pose === 'sol';
      const avant = v.meubles.length;
      if (plein(mod)) v.meubles = v.meubles.filter((q) => q.piece !== piece.id || q.fixe || !plein(modele(q.modele)));
      remplace = v.meubles.length < avant;
    }
    v.meubles.push(m);
    placer(p, v, m);
    if (mod.cuisine) ajuster(p, v, m);
  });
  choisir(piece.id, null, m.id);
  etat.fiche = false;
  prevenir('selection');
  if (remplace) dire(`${mod.nom} : remplace l\u2019aménagement précédent de ${piece.nom}.`);
  else if (mod.projecteur) dire(`${mod.nom} : ajouté dans ${piece.nom}. Sa lumière se voit en visite, avec le bouton lune.`, 6000);
  else dire(`${mod.nom} : ajouté dans ${piece.nom}. Glisse-le pour le déplacer.`);
}

/** Vrai, avec un message, si le meuble choisi est verrouillé. */
function bloque() {
  const m = meubleActif();
  if (!m || !m.fixe) return false;
  dire('Ce meuble est verrouillé. Touche le cadenas pour le libérer.');
  return true;
}
function basculerVerrou() {
  const m = meubleActif();
  if (!m) return;
  const oui = !m.fixe;
  verrouiller(m.id, oui);
  dire(oui ? 'Verrouillé : il ne bougera plus, même si tu réorganises la pièce.' : 'Déverrouillé.');
}

function tournerDe(angle, groupe = null) {
  if (bloque()) return;
  const id = etat.meuble;
  modifier((p) => {
    const n = p.niveaux[etat.niveau];
    const m = n.meubles.find((q) => q.id === id);
    const mod = modele(m.modele);
    const liens = attacher(p, n, m);
    if (mod.pose === 'mur') {
      // un objet mural passe au mur suivant
      const r = position(p, n, m);
      const cible = { 0: 90, 90: 180, 180: 270, 270: 0 }[((Math.round(m.rot) % 360) + 360) % 360];
      const piece = pieceDe(n, m);
      const cote = { 0: 'N', 90: 'O', 180: 'S', 270: 'E' }[cible];
      const b = bornes(p, piece);
      const centre = { N: [(b.x0 + b.x1) / 2, b.y0], S: [(b.x0 + b.x1) / 2, b.y1], O: [b.x0, (b.y0 + b.y1) / 2], E: [b.x1, (b.y0 + b.y1) / 2] }[cote];
      if (r) amener(p, n, m, centre[0], centre[1]);
    } else {
      m.rot = (((Math.round(m.rot + angle) % 360) + 360) % 360);
      m.libre = true;
      const q = position(p, n, m);
      const b = bornes(p, pieceDe(n, m));
      m.x = q.x - b.x0;
      m.y = q.y - b.y0;
    }
    suivre(p, n, m, liens);
  }, groupe);
}
function bornes(p, piece) {
  const { x, y } = p.axes;
  return { x0: x[piece.x[0]] + 0.05, x1: x[piece.x[1]] - 0.05, y0: y[piece.y[0]] + 0.05, y1: y[piece.y[1]] - 0.05 };
}

function dupliquer() {
  const m = meubleActif();
  const id = identifiant();
  modifier((p) => {
    const n = p.niveaux[etat.niveau];
    const c = { ...copie(m), id };
    delete c.fixe;
    delete c.masque;
    n.meubles.push(c);
    const q = position(p, n, m);
    const a = (m.rot * Math.PI) / 180;
    const mod = modele(m.modele);
    const pas0 = m.dim[0] + (mod.pose === 'mur' || mod.cuisine ? 0 : 0.08);
    const b = bornes(p, pieceDe(n, m));
    const d = demi(m);
    for (const s of [1, -1]) {
      const [x, y] = [q.x + s * pas0 * Math.cos(a), q.y - s * pas0 * Math.sin(a)];
      c.x = x - b.x0;
      c.y = y - b.y0;
      if (x + d.x <= b.x1 + 0.02 && x - d.x >= b.x0 - 0.02 && y + d.y <= b.y1 + 0.02 && y - d.y >= b.y0 - 0.02) break;
    }
  });
  choisir(m.piece, null, id);
}
function supprimer() {
  const m = meubleActif();
  if (!m || bloque()) return;
  modifier((p) => { const n = p.niveaux[etat.niveau]; n.meubles = n.meubles.filter((q) => q.id !== m.id); });
  choisir(m.piece);
  dire(`${modele(m.modele).nom} supprimé. Tu peux annuler.`);
}

/* ---------- fiche ---------- */
export function panneauMeuble(m) {
  const mod = modele(m.modele);
  const n = niveauActif();
  const piece = pieceDe(n, m);
  const f = finitions(piece);
  const changer = (fn, groupe = null) => modifier((p) => {
    const v = p.niveaux[etat.niveau];
    const q = v.meubles.find((x) => x.id === m.id);
    const liens = attacher(p, v, q);
    fn(q, v, p);
    suivre(p, v, q, liens);
  }, groupe && `${m.id}-${groupe}`);
  const objet = objetDe(m.id);
  const parties = objet ? objet.parties : [];
  const dimension = (i, libelle) => pas({
    libelle, cle: `dim-${i}`, unite: 'cm', valeur: Math.round(m.dim[i] * 1000) / 10, min: bornesTaille(mod, i)[0] * 100, max: bornesTaille(mod, i)[1] * 100, increment: mod.dim[i] > 0.5 ? 5 : 1,
    surChange: (v) => changer((q) => { q.dim[i] = v / 100; }, `dim-${i}`)
  });
  const proportion = Math.round((m.dim[0] / mod.dim[0]) * 100);
  const ensemble = pas({
    libelle: 'Tout ensemble', cle: 'dim-tout', unite: '%', valeur: proportion, min: 35, max: 250, increment: 5,
    surChange: (v) => changer((q) => {
      const k = v / 100 / (q.dim[0] / mod.dim[0]);
      q.dim = q.dim.map((d, i) => {
        const [a, b] = bornesTaille(mod, i);
        return Math.round(Math.min(b, Math.max(a, d * k)) * 1000) / 1000;
      });
      q.dim[2] = Math.min(q.dim[2], n.hauteur - 0.02);
    }, 'dim-tout')
  });
  const origine = mod.dim.every((v, i) => Math.abs(v - m.dim[i]) < 0.002);
  const freres = CATALOGUE.filter((x) => x.type === mod.type && x.pose === mod.pose);
  const z = altitude(etat.projet, n, m);
  return [
    titre(nomMeuble(m), `Dans ${piece.nom}`, { nom: 'Retour', fn: () => {
      // depuis les calques, on revient à la liste sans perdre la sélection
      if (etat.onglet === 'calques') { etat.fiche = false; prevenir('panneau'); } else choisir(m.piece);
    } }),
    el('button', { type: 'button', class: 'bouton verrou', 'data-cle': 'verrou', 'aria-pressed': String(Boolean(m.fixe)), onclick: basculerVerrou }, m.fixe ? 'Déverrouiller' : 'Verrouiller à cette place'),
    etat.vue === 'visite' && nbPortes(m.id) ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'ouvrir', onclick: () => ouvrir(m.id) }, estOuvert(m.id) ? 'Fermer' : 'Ouvrir') : null,
    m.fixe ? el('p', { class: 'note' }, 'Sa place et sa taille sont bloquées. Les couleurs restent modifiables.') : null,
    freres.length > 1 && !m.fixe ? choix('Modèle', freres.map((x) => [x.id, x.nom]), mod.id, (k) => changer((q) => {
      const x = modele(k);
      q.modele = k;
      if (!(x.placard === true && mod.placard === true)) q.dim = [...x.dim];
      q.dim[2] = Math.min(q.dim[2], n.hauteur - 0.02);
      q.mat = {};
      delete q.opt;
      if (x.depart) q.z = x.depart; else if (mod.depart) delete q.z;
    })) : null,
    ...Object.entries(mod.reglages || {}).map(([k, [nom, liste, depart]]) => choix(nom, Object.entries(liste), reglagesDe(mod, m.opt)[k], (v) => changer((q) => {
      q.opt = { ...(q.opt || {}), [k]: v };
      if (v === depart) delete q.opt[k];
      if (!Object.keys(q.opt).length) delete q.opt;
    }))),
    ...(mod.pose === 'mur' || m.fixe ? [] : orientation(m)),
    ...(mod.pose === 'sol' && !mod.tapis && !mod.auPlafond && !m.fixe ? hauteurDePose(m, mod, n, z, changer) : []),
    ...(m.fixe ? [] : [el('h3', {}, 'Taille'),
      el('p', { class: 'note' }, 'Tire sur les poignées du meuble, ou règle ici au centimètre.'),
      dimension(0, 'Largeur'), dimension(1, 'Profondeur'), dimension(2, 'Hauteur'), ensemble]),
    origine || m.fixe ? null : el('button', { type: 'button', class: 'bouton', 'data-cle': 'dim-origine', onclick: () => changer((q) => { q.dim = [...mod.dim]; q.dim[2] = Math.min(q.dim[2], n.hauteur - 0.02); }) }, 'Revenir à la taille de départ'),
    !m.fixe && (mod.pose === 'mur' && !mod.auPlafond || mod.pose === 'dessus') ? pas({
      libelle: 'Au-dessus du sol', cle: 'alt', unite: 'cm', valeur: Math.round(z * 1000) / 10, min: 0, max: Math.round(n.hauteur * 100), increment: 5,
      surChange: (v) => changer((q) => { q.z = v / 100; }, 'alt')
    }) : null,
    !m.fixe && mod.pose === 'dessus' && typeof m.z === 'number' ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'reposer', onclick: () => changer((q) => { delete q.z; }) }, 'Reposer sur le meuble ou au sol') : null,
    ...(mod.projecteur ? reglagesProjecteur(m, changer) : []),
    champNom(m, mod, changer),
    el('h3', {}, 'Couleurs et matières'),
    ...parties.map((k) => nuancier(PARTIES[k][0], choixPartie(mod, k, m.mat, f), PARTIES[k][1], (v, g) => changer((q) => { q.mat[k] = v; }, g))),
    Object.keys(m.mat).length ? el('button', { type: 'button', class: 'bouton', onclick: () => changer((q) => { q.mat = {}; }) }, 'Revenir aux couleurs de départ') : null,
    el('div', { class: 'duo' },
      el('button', { type: 'button', class: 'bouton', onclick: dupliquer }, 'Dupliquer'),
      el('button', { type: 'button', class: 'bouton danger', disabled: Boolean(m.fixe), onclick: supprimer }, 'Supprimer'))
  ];
}
/** Lumière d'un projecteur : ambiances prêtes, taille, inclinaison et force. */
const LUEURS = [
  ['Coucher de soleil', '#8f6bff', '#ff2f8e', '#ff7a2f'], ['Soleil doré', '#ffc42e', '#ff7a2f', '#ff3b30'], ['Aube rose', '#f3b6d0', '#ff2f8e', '#8f6bff'],
  ['Braise', '#ff7a2f', '#ff3b30', '#ff2f8e'], ['Lagon', '#22c7e8', '#3b4dff', '#8f6bff'], ['Nuit bleue', '#3b4dff', '#8f6bff', '#ff2f8e']
];
function reglagesProjecteur(m, changer) {
  const h = { a: 24, i: 8, f: 1, ...(m.halo || {}) };
  const regler = (k, v) => changer((q) => { q.halo = { a: 24, i: 8, f: 1, ...(q.halo || {}), [k]: v }; }, `halo-${k}`);
  return [
    el('h3', {}, 'Lumière projetée'),
    el('p', { class: 'note' }, etat.vue === 'visite' ? 'Tourne le projecteur vers le mur que tu veux éclairer.' : 'Elle se voit en visite, le soir. Tourne le projecteur vers le mur que tu veux éclairer.'),
    etat.vue === 'visite' ? el('button', { type: 'button', class: 'bouton plein', 'data-cle': 'halo-soir', onclick: () => { $('soir').click(); if (etat.soir) regarderLumiere(m.id); } }, etat.soir ? 'Revenir au jour' : 'Voir le soir') : null,
    el('div', { class: 'lueurs', role: 'group', 'aria-label': 'Ambiances lumineuses' }, ...LUEURS.map(([nom, c, b, t]) => {
      const i = el('i', { 'aria-hidden': 'true' });
      i.style.background = `radial-gradient(circle, ${c} 48%, ${b} 60%, ${t} 78%, #1d1f20 100%)`;
      return el('button', { type: 'button', 'data-cle': `lueur-${nom}`, onclick: () => changer((q) => { Object.assign(q.mat, { projcentre: { m: 'lumiere', c }, projbord: { m: 'lumiere', c: b }, projtour: { m: 'lumiere', c: t } }); }) }, i, nom);
    })),
    pas({ libelle: 'Taille du cercle', cle: 'halo-a', unite: '°', valeur: h.a, min: 8, max: 50, increment: 2, surChange: (v) => regler('a', v) }),
    pas({ libelle: 'Inclinaison', cle: 'halo-i', unite: '°', valeur: h.i, min: -40, max: 80, increment: 4, surChange: (v) => regler('i', v) }),
    pas({ libelle: 'Intensité', cle: 'halo-f', unite: '%', valeur: Math.round(h.f * 100), min: 10, max: 200, increment: 10, surChange: (v) => regler('f', v / 100) })
  ];
}
function champNom(m, mod, changer) {
  const c = el('input', { type: 'text', id: 'nom-meuble', maxlength: 60, autocomplete: 'off', placeholder: mod.nom, 'data-cle': 'nom-meuble' });
  c.value = m.nom || '';
  c.addEventListener('change', () => { const v = c.value.trim(); changer((q) => { if (v) q.nom = v; else delete q.nom; }); });
  return el('div', { class: 'champ' }, el('label', { for: 'nom-meuble' }, 'Nom dans les calques'), c);
}
/** Orientation libre, au degré : curseur, valeur exacte et huitièmes de tour. */
function orientation(m) {
  const angle = ((Math.round(m.rot) % 360) + 360) % 360;
  const r = el('input', { type: 'range', id: 'rotation', min: 0, max: 359, step: 1, 'data-cle': 'rotation', 'aria-label': 'Orientation du meuble' });
  r.value = angle;
  r.addEventListener('input', () => pendant(() => tournerDe(aimanterAngle(Number(r.value)) - meubleActif().rot, 'rotation')));
  r.addEventListener('change', () => { finGroupe(); prevenir('panneau'); });
  const bouton = (nom, cle, fn) => el('button', { type: 'button', class: 'bouton', 'data-cle': cle, onclick: fn }, nom);
  return [
    el('h3', {}, 'Orientation'),
    el('p', { class: 'note' }, 'Tourne la poignée ronde du meuble, ou choisis l\u2019angle ici.'),
    r,
    pas({ libelle: 'Angle', cle: 'angle', unite: '°', valeur: angle, min: -10, max: 370, increment: 5, surChange: (v) => tournerDe(v - m.rot, `${m.id}-angle`) }),
    el('div', { class: 'duo' }, bouton('Tourner de 45°', 'tour-45', () => tournerDe(45)), bouton('Remettre droit', 'tour-droit', () => tournerDe(Math.round(m.rot / 90) * 90 - m.rot)))
  ];
}
/** Segments dont la largeur suit le texte. */
function segmentsAuto(...a) { const s = segments(...a); s.classList.add('auto'); return s; }
/** Au sol, sur un autre meuble, ou à une hauteur choisie. */
function hauteurDePose(m, mod, n, z, changer) {
  const mode = typeof m.z === 'number' ? 'libre' : (m.sur ? 'sur' : 'sol');
  const regler = (v) => {
    if (v === 'sur') {
      let support = null;
      changer((q, niveau, p) => { support = poserSur(p, niveau, q); });
      if (!support) { dire('Aucun meuble de cette pièce ne peut le porter. Ajoute par exemple un socle, dans Cellier.', 5000); return; }
      const reste = n.hauteur - altitude(etat.projet, niveauActif(), meubleActif()) - m.dim[2];
      dire(reste < 0.02 ? 'Posé, mais il touche le plafond : réduis sa hauteur.' : `Posé sur : ${nomMeuble(support)}. Glisse-le pour le décaler.`, 5000);
      return;
    }
    changer((q) => {
      delete q.sur;
      if (v === 'libre') q.z = Math.round(Math.max(z, 0.3) * 100) / 100; else delete q.z;
    });
  };
  return [
    el('h3', {}, 'Hauteur de pose'),
    segmentsAuto('Hauteur de pose', [['sol', 'Au sol'], ['sur', 'Sur un meuble'], ['libre', 'Au choix']], mode, regler),
    mode === 'libre' ? pas({
      libelle: 'Au-dessus du sol', cle: 'alt', unite: 'cm', valeur: Math.round(z * 1000) / 10, min: 0, max: Math.round((n.hauteur - m.dim[2]) * 100), increment: 5,
      surChange: (v) => changer((q) => { q.z = v / 100; }, 'alt')
    }) : null
  ];
}

/* ---------- barre d'outils posée près du meuble ---------- */
export function initMeubles(o) {
  outils = o;
  $('m-dupliquer').addEventListener('click', dupliquer);
  $('m-verrou').addEventListener('click', basculerVerrou);
  $('m-ouvrir').addEventListener('click', () => ouvrir(etat.meuble));
  $('m-supprimer').addEventListener('click', supprimer);
  $('m-regler').addEventListener('click', () => { etat.fiche = 'reglages'; outils.montrer(); prevenir('selection'); });

  // un appui tourne d'un quart de tour, un glissement tourne librement
  const b = $('m-tourner');
  let t = null;
  b.addEventListener('pointerdown', (ev) => {
    if (meubleActif().fixe) return;
    const c = centreMeuble();
    const r = $('scene').getBoundingClientRect();
    b.setPointerCapture(ev.pointerId);
    const [x, y] = [ev.clientX - r.left - c.x, ev.clientY - r.top - c.y];
    const n = niveauActif();
    t = { a: Math.atan2(y, x), r, c, x: ev.clientX, y: ev.clientY, bouge: false, rot: meubleActif().rot, avant: JSON.stringify(n.meubles), liens: attacher(etat.projet, n, meubleActif()) };
  });
  b.addEventListener('pointermove', (ev) => {
    if (!t || modele(meubleActif().modele).pose === 'mur') return;
    if (!t.bouge && Math.hypot(ev.clientX - t.x, ev.clientY - t.y) < 10) return;
    t.bouge = true;
    const a = Math.atan2(ev.clientY - t.r.top - t.c.y, ev.clientX - t.r.left - t.c.x);
    const m = meubleActif();
    m.rot = aimanterAngle(t.rot - ((a - t.a) * 180) / Math.PI);
    m.libre = true;
    suivre(etat.projet, niveauActif(), m, t.liens);
    bouger(t.liens);
  });
  const fin = (ev) => {
    if (!t) return;
    const { bouge, avant } = t;
    t = null;
    if (ev.type !== 'pointerup') return;
    if (!bouge) { tournerDe(90); return; }
    const n = niveauActif();
    const apres = copie(n.meubles);
    n.meubles = JSON.parse(avant);
    modifier((p) => { p.niveaux[etat.niveau].meubles = apres; });
  };
  b.addEventListener('pointerup', fin);
  b.addEventListener('pointercancel', fin);
  b.addEventListener('click', (ev) => { if (ev.detail === 0) tournerDe(90); });

  window.addEventListener('keydown', (ev) => {
    if (!etat.meuble || ev.metaKey || ev.ctrlKey || ev.target.closest('input, select, dialog, summary')) return;
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); supprimer(); return; }
    if (ev.key === 'Escape') { choisir(etat.piece); return; }
    const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[ev.key];
    if (!d || etat.vue === 'visite' || ev.target.closest('button')) return;
    ev.preventDefault();
    if (bloque()) return;
    const id = etat.meuble;
    modifier((p) => {
      const n = p.niveaux[etat.niveau];
      const m = n.meubles.find((q) => q.id === id);
      const liens = attacher(p, n, m);
      m.x += d[0];
      m.y += d[1];
      const q = position(p, n, m);
      const r = bornes(p, pieceDe(n, m));
      m.x = q.x - r.x0;
      m.y = q.y - r.y0;
      suivre(p, n, m, liens);
    }, `${id}-fleches`);
  });
}
