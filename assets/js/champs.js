/* Champs réutilisés par les panneaux : pas à pas, choix, nuanciers. */
import { finGroupe, prevenir } from './etat.js?v=18';
import { MATIERES, NEUTRES, PALETTE_BOIS, REVETEMENTS, USAGES, apercuRevetement, bicolore, tailleCarreau } from './matieres.js?v=18';
import { revetementNeuf } from './finitions.js?v=18';

export const $ = (id) => document.getElementById(id);
export const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export function el(nom, attributs = {}, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attributs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v !== null) e.setAttribute(k, v);
  }
  e.append(...enfants.filter((x) => x !== null));
  return e;
}

let minuteur = 0;
/** Message passager. « action » : { nom, fn } ajoute un bouton. */
export function dire(message, duree = 3200, action = null) {
  const a = $('astuce');
  a.textContent = message;
  if (action) a.append(' ', el('button', { type: 'button', class: 'lien', onclick: () => { a.classList.add('cachee'); action.fn(); } }, action.nom));
  a.classList.remove('cachee');
  clearTimeout(minuteur);
  minuteur = setTimeout(() => a.classList.add('cachee'), duree);
}

/* ---------- champs ---------- */
let compteur = 0;

/** Champ avec boutons moins / plus ; un appui long répète. */
export function pas({ libelle, cle, valeur, min, max, increment = 0.05, unite = 'm', refus = 'Impossible : une pièce voisine serait trop petite.', surChange }) {
  compteur += 1;
  const id = `pas-${compteur}`;
  const champ = el('input', { type: 'text', inputmode: 'decimal', id, autocomplete: 'off', 'data-cle': cle });
  champ.value = (unite === 'm' ? fmt : fmt1).format(valeur);
  const appliquer = (v) => {
    const borne = Math.min(max, Math.max(min, Math.round(v * 1000) / 1000));
    if (surChange(borne) === false) dire(refus);
  };
  champ.addEventListener('focus', () => champ.select());
  champ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') champ.blur(); });
  champ.addEventListener('change', () => {
    const v = Number.parseFloat(champ.value.replace(/\s|m/g, '').replace(',', '.'));
    finGroupe();
    if (Number.isFinite(v)) appliquer(v);
    prevenir('panneau');
  });
  const bouton = (signe, texte) => {
    const b = el('button', { type: 'button', class: 'bouton icone', 'aria-label': `${texte} : ${libelle}`, 'data-cle': `${cle}${signe}` }, signe > 0 ? '+' : '−');
    b.addEventListener('click', (ev) => { if (ev.detail === 0) repeter(cle, signe * increment, min, max); });
    b.addEventListener('pointerdown', () => appuiLong(() => repeter(cle, signe * increment, min, max)));
    return b;
  };
  actionsPas.set(cle, { lire: () => valeur, appliquer });
  return el('div', { class: 'pas' }, el('label', { for: id }, `${libelle} (${unite})`), bouton(-1, 'Diminuer'), champ, bouton(1, 'Augmenter'));
}

/* Le panneau est redessiné à chaque pas : on passe par une table pour que l'appui long survive. */
export const actionsPas = new Map();
function repeter(cle, delta, min, max) {
  const a = actionsPas.get(cle);
  if (!a) return;
  const v = a.lire();
  const cible = Math.round((v + delta) * 100) / 100;
  if (cible < min - 0.001 || cible > max + 0.001) return;
  a.appliquer(cible);
}
let boucle = 0;
function appuiLong(fn) {
  arreter();
  fn();
  boucle = setTimeout(() => { boucle = setInterval(fn, 90); }, 420);
}
function arreter() { clearTimeout(boucle); clearInterval(boucle); }
for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, arreter);

export function segments(libelle, options, actuel, surChange) {
  return el('div', { class: 'segments', role: 'group', 'aria-label': libelle },
    ...options.map(([v, nom]) => el('button', { type: 'button', 'aria-pressed': String(v === actuel), 'data-cle': `${libelle}-${v}`, onclick: () => surChange(v) }, nom)));
}

export function choix(libelle, options, actuel, surChange) {
  compteur += 1;
  const id = `choix-${compteur}`;
  const s = el('select', { id, 'data-cle': libelle }, ...options.map(([v, nom]) => el('option', { value: v, selected: v === actuel }, nom)));
  s.addEventListener('change', () => surChange(s.value));
  return el('div', { class: 'champ' }, el('label', { for: id }, libelle), s);
}

export const titre = (texte, sous, retour) => el('div', { class: 'titre' },
  retour ? el('button', { type: 'button', class: 'bouton icone', 'aria-label': retour.nom, onclick: retour.fn }, fleche()) : null,
  el('div', {}, el('h2', {}, texte), sous ? el('p', { class: 'sous-titre' }, sous) : ''));

/** Petite icône au trait, à partir de ses tracés. */
export function icone(traces) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  for (const d of traces) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    s.append(p);
  }
  return s;
}
function fleche() {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'm14 6-6 6 6 6');
  s.append(p);
  return s;
}


/* ---------- couleurs et matières ---------- */
/** Vrai pendant un réglage continu : le panneau ne doit pas être redessiné sous le doigt. */
export const continu = { actif: false };
export function pendant(fn) {
  continu.actif = true;
  fn();
  continu.actif = false;
}

export function couleurs(libelle, palette, actuelle, surChange) {
  const boite = el('div', { class: 'pastilles', role: 'group', 'aria-label': libelle });
  for (const [c, nom] of palette) {
    const b = el('button', { type: 'button', class: 'pastille', 'aria-label': nom, title: nom, 'aria-pressed': String(c === actuelle), 'data-cle': `${libelle}-${c}` });
    b.style.backgroundColor = c;
    b.addEventListener('click', () => surChange(c));
    boite.append(b);
  }
  const libre = el('input', { type: 'color', 'aria-label': `${libelle} : autre couleur`, title: 'Autre couleur', 'data-cle': `${libelle}-libre` });
  libre.value = actuelle;
  libre.classList.toggle('active', !palette.some(([c]) => c === actuelle));
  libre.addEventListener('input', () => pendant(() => surChange(libre.value, true)));
  libre.addEventListener('change', () => { finGroupe(); prevenir('panneau'); });
  const etiquette = el('label', { class: 'libre' }, el('i', { 'aria-hidden': 'true' }), 'Autre', libre);
  boite.append(etiquette);
  return boite;
}

/** Choix d'une matière et de sa couleur. */
export function nuancier(libelle, valeur, usage, surChange) {
  const liste = [...USAGES[usage]];
  if (!liste.includes(valeur.m)) liste.unshift(valeur.m);
  const appliquer = (v, enCours) => surChange(v, enCours ? `couleur-${libelle}` : null);
  return el('div', { class: 'champ' },
    liste.length > 1
      ? choix(libelle, liste.map((k) => [k, MATIERES[k].nom]), valeur.m, (k) => appliquer({ m: k, c: MATIERES[k].palette[0][0] }))
      : el('span', { class: 'libelle' }, libelle),
    couleurs(libelle, MATIERES[valeur.m].palette, valeur.c, (c, enCours) => appliquer({ m: valeur.m, c }, enCours)));
}

/** Choix d'un revêtement de mur ou de sol. */
export function choixRevetement(quoi, f, surChange) {
  const types = REVETEMENTS[quoi];
  const bois = f.t === 'parquet' || (f.t === 'lambris');
  const palette = bois ? [...PALETTE_BOIS, ...(f.t === 'lambris' ? NEUTRES : [])] : NEUTRES;
  const motifs = el('div', { class: 'motifs', role: 'group', 'aria-label': 'Motif' }, ...Object.entries(types[f.t].motifs).map(([k, nom]) => {
    const c = apercuRevetement(quoi, { ...f, motif: k, c2: f.c2 || types[f.t].c2 });
    c.setAttribute('aria-hidden', 'true');
    return el('button', { type: 'button', 'aria-pressed': String(k === f.motif), 'data-cle': `motif-${quoi}-${k}`, onclick: () => surChange({ ...f, motif: k, k: undefined, c2: f.c2 || types[f.t].c2 }) }, c, el('span', {}, nom));
  }));
  const carreau = tailleCarreau(quoi, f);
  return [
    choix(quoi === 'mur' ? 'Revêtement du mur' : 'Revêtement du sol', Object.entries(types).map(([k, v]) => [k, v.nom]), f.t, (t) => surChange(revetementNeuf(quoi, t, f))),
    motifs,
    carreau ? reglageCarreau(quoi, f, carreau, surChange) : null,
    couleurs(quoi === 'mur' ? 'Couleur du mur' : 'Couleur du sol', palette, f.c, (c, enCours) => surChange({ ...f, c }, enCours ? `rev-${quoi}` : null)),
    bicolore(f.t, f.motif) ? el('div', { class: 'champ' }, el('span', { class: 'libelle' }, 'Deuxième couleur'), couleurs('Deuxième couleur', NEUTRES, f.c2 || types[f.t].c2, (c2, enCours) => surChange({ ...f, c2 }, enCours ? `rev2-${quoi}` : null))) : null
  ];
}

/** Taille des carreaux : formats courants ou valeur libre. */
function reglageCarreau(quoi, f, [l, h], surChange) {
  const cm = Math.round(l * 1000) / 10;
  const ratio = h / l;
  const nom = quoi === 'mur' ? 'Carreaux du mur' : 'Carreaux du sol';
  const formats = quoi === 'mur' ? [10, 15, 20, 30, 40, 60] : [20, 30, 40, 50, 60, 80];
  return el('div', { class: 'champ' },
    el('span', { class: 'libelle' }, `Taille des carreaux : ${fmt1.format(cm)} × ${fmt1.format(cm * ratio)} cm`),
    segments(nom, formats.map((v) => [v, String(v)]), cm, (v) => surChange({ ...f, k: v / 100 })),
    pas({ libelle: 'Largeur', cle: `carreau-${quoi}`, unite: 'cm', valeur: cm, min: 2, max: 150, increment: 5, surChange: (v) => surChange({ ...f, k: v / 100 }, `carreau-${quoi}`) }));
}

const ouverts = new Set(['Ambiances', 'Murs', 'Styles d\u2019escalier']);
export function ouvrirSection(nom) { ouverts.add(nom); }
/** Section repliable qui se souvient de son état. */
export function section(nom, ...contenu) {
  const d = el('details', { class: 'section', open: ouverts.has(nom) }, el('summary', {}, nom), el('div', {}, ...contenu.flat().filter(Boolean)));
  d.addEventListener('toggle', () => { if (d.open) ouverts.add(nom); else ouverts.delete(nom); });
  return d;
}
