/* Interface : barre du haut, panneau de réglages, fenêtre projet. */
import {
  COTES, NOMS_COTES, OUVERTURES, deplacerMur, dimensions, ligne, portions, resoudre
} from './plan.js';
import {
  annuler, charger, choisir, ecouter, etat, finGroupe, modifier, niveauActif, ouvertureActive,
  peutAnnuler, peutRetablir, pieceActive, prevenir, retablir
} from './etat.js';
import {
  cadrer, capturer, changerVue, ecouterPiece, entrer, manette, pieceVisitee, piecesVisitables, reconstruire
} from './vue.js';
import { ajouterVersion, listerVersions, supprimerVersion } from './stockage.js';
import { valider } from './schema.js';
import { DEMO } from './demo.js';

const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

function el(nom, attributs = {}, ...enfants) {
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
export function dire(message, duree = 3200) {
  const a = $('astuce');
  a.textContent = message;
  a.classList.remove('cachee');
  clearTimeout(minuteur);
  minuteur = setTimeout(() => a.classList.add('cachee'), duree);
}

/* ---------- champs ---------- */
let compteur = 0;

/** Champ avec boutons moins / plus ; un appui long répète. */
function pas({ libelle, cle, valeur, min, max, increment = 0.05, surChange }) {
  compteur += 1;
  const id = `pas-${compteur}`;
  const champ = el('input', { type: 'text', inputmode: 'decimal', id, autocomplete: 'off', 'data-cle': cle });
  champ.value = fmt.format(valeur);
  const appliquer = (v) => {
    const borne = Math.min(max, Math.max(min, Math.round(v * 1000) / 1000));
    if (!surChange(borne)) dire('Impossible : une pièce voisine serait trop petite.');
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
  return el('div', { class: 'pas' }, el('label', { for: id }, `${libelle} (m)`), bouton(-1, 'Diminuer'), champ, bouton(1, 'Augmenter'));
}

/* Le panneau est redessiné à chaque pas : on passe par une table pour que l'appui long survive. */
const actionsPas = new Map();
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

function segments(libelle, options, actuel, surChange) {
  return el('div', { class: 'segments', role: 'group', 'aria-label': libelle },
    ...options.map(([v, nom]) => el('button', { type: 'button', 'aria-pressed': String(v === actuel), 'data-cle': `${libelle}-${v}`, onclick: () => surChange(v) }, nom)));
}

function choix(libelle, options, actuel, surChange) {
  compteur += 1;
  const id = `choix-${compteur}`;
  const s = el('select', { id, 'data-cle': libelle }, ...options.map(([v, nom]) => el('option', { value: v, selected: v === actuel }, nom)));
  s.addEventListener('change', () => surChange(s.value));
  return el('div', { class: 'champ' }, el('label', { for: id }, libelle), s);
}

const titre = (texte, sous, retour) => el('div', { class: 'titre' },
  retour ? el('button', { type: 'button', class: 'bouton icone', 'aria-label': retour.nom, onclick: retour.fn }, fleche()) : null,
  el('div', {}, el('h2', {}, texte), sous ? el('p', { class: 'sous-titre' }, sous) : ''));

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

/* ---------- panneau ---------- */
function panneauNiveau() {
  const n = niveauActif();
  const total = n.pieces.reduce((s, p) => s + dimensions(etat.projet, p).surface, 0);
  return [
    titre(n.nom, `${fmt1.format(total)} m² au total, murs exclus`),
    pas({
      libelle: 'Hauteur sous plafond', cle: 'hauteur', valeur: n.hauteur, min: 1.8, max: 6,
      surChange: (v) => modifier(() => { niveauActif().hauteur = v; }, 'hauteur')
    }),
    el('h3', {}, 'Pièces'),
    el('ul', { class: 'liste' }, ...n.pieces.map((p) => {
      const d = dimensions(etat.projet, p);
      return el('li', {}, el('button', { type: 'button', 'data-cle': `piece-${p.id}`, onclick: () => choisir(p.id) },
        el('span', {}, p.nom), el('span', { class: 'valeur' }, `${fmt1.format(d.surface)} m²`)));
    }))
  ];
}

function ouverturesDe(piece) {
  const n = niveauActif();
  const liste = [];
  for (const o of n.ouvertures) {
    const t = resoudre(etat.projet, n, o);
    if (!t) continue;
    if (t.piece === piece) liste.push({ o, cote: o.cote, autre: t.voisin });
    else if (t.voisin === piece) liste.push({ o, cote: { N: 'S', S: 'N', E: 'O', O: 'E' }[o.cote], autre: t.piece });
  }
  return liste.sort((a, b) => COTES.indexOf(a.cote) - COTES.indexOf(b.cote));
}

function panneauPiece(piece) {
  const d = dimensions(etat.projet, piece);
  const r = (cote) => ligne(etat.projet, piece, cote).c;
  const nom = el('input', { type: 'text', id: 'nom-piece', maxlength: 60, autocomplete: 'off', 'data-cle': 'nom-piece' });
  nom.value = piece.nom;
  nom.addEventListener('change', () => modifier(() => { pieceActive().nom = nom.value.trim() || 'Pièce'; }));
  return [
    titre(piece.nom, `${fmt1.format(d.surface)} m²`, { nom: 'Retour à la liste des pièces', fn: () => choisir(null) }),
    pas({
      libelle: 'Largeur', cle: 'largeur', valeur: d.largeur, min: 0.4, max: 20,
      surChange: (v) => modifier((p) => deplacerMur(p, pieceActive(), 'E', r('E') + v - d.largeur, etat.mode), 'largeur')
    }),
    pas({
      libelle: 'Profondeur', cle: 'profondeur', valeur: d.profondeur, min: 0.4, max: 20,
      surChange: (v) => modifier((p) => deplacerMur(p, pieceActive(), 'S', r('S') + v - d.profondeur, etat.mode), 'profondeur')
    }),
    el('div', { class: 'champ' }, el('span', { class: 'libelle' }, 'Quand un mur bouge'),
      segments('Quand un mur bouge', [['cloison', 'Pièce voisine'], ['maison', 'Toute la maison']], etat.mode, (v) => { etat.mode = v; prevenir('panneau'); })),
    el('p', { class: 'note' }, etat.mode === 'cloison'
      ? 'La pièce d\u2019à côté s\u2019agrandit ou se réduit. Un mur commun aux deux niveaux bouge aux deux niveaux.'
      : 'Les autres pièces gardent leur taille et se décalent. La maison change de dimensions.'),
    el('h3', {}, 'Portes et fenêtres'),
    el('ul', { class: 'liste' }, ...ouverturesDe(piece).map(({ o, cote, autre }) => el('li', {},
      el('button', { type: 'button', 'data-cle': `ouv-${o.id}`, onclick: () => choisir(piece.id, o.id) },
        el('span', {}, OUVERTURES[o.type].nom), el('span', { class: 'valeur' }, autre ? `vers ${autre.nom}` : `mur ${NOMS_COTES[cote]}`))))),
    el('button', { type: 'button', class: 'bouton', onclick: () => ajouterOuverture(piece) }, 'Ajouter une ouverture'),
    el('div', { class: 'champ' }, el('label', { for: 'nom-piece' }, 'Nom de la pièce'), nom)
  ];
}

function ajouterOuverture(piece) {
  const n = niveauActif();
  // de préférence sur un mur de façade
  let cible = null;
  for (const cote of COTES) {
    for (const p of portions(etat.projet, n, piece, cote)) {
      const note = (p.voisin ? 0 : 100) + (p.a1 - p.a0);
      if (!cible || note > cible.note) cible = { note, cote, p };
    }
  }
  const type = cible.p.voisin ? 'porte' : 'fenetre';
  const base = OUVERTURES[type];
  const id = `o${Date.now().toString(36)}`;
  const pos = (cible.p.a0 + cible.p.a1) / 2 - ligne(etat.projet, piece, cible.cote).a0 - 0.05;
  modifier(() => {
    niveauActif().ouvertures.push({
      id, type, piece: piece.id, cote: cible.cote, pos: Math.max(0, pos),
      largeur: base.largeur, hauteur: base.hauteur, allege: base.allege, gonds: 'debut', sens: 'piece'
    });
  });
  choisir(piece.id, id);
}

function panneauOuverture(piece, o) {
  const n = niveauActif();
  const t = resoudre(etat.projet, n, o);
  const hote = t.piece;
  const l = ligne(etat.projet, hote, o.cote);
  const long = l.a1 - l.a0 - 0.1;
  const changer = (fn, groupe) => modifier(() => fn(ouvertureActive()), groupe);
  const glisse = el('input', { type: 'range', id: 'position', min: 0, max: long.toFixed(2), step: 0.01, 'data-cle': 'position' });
  glisse.value = ((t.a0 + t.a1) / 2 - l.a0 - 0.05).toFixed(2);
  glisse.addEventListener('input', () => {
    glisseEnCours = true;
    changer((q) => { q.pos = Number(glisse.value); }, 'position');
    glisseEnCours = false;
  });
  glisse.addEventListener('change', () => { finGroupe(); prevenir('panneau'); });
  const battant = o.type === 'porte' || o.type === 'entree';
  return [
    titre(OUVERTURES[o.type].nom, t.voisin ? `Entre ${hote.nom} et ${t.voisin.nom}` : `${hote.nom}, vers l\u2019extérieur`,
      { nom: `Retour à ${piece.nom}`, fn: () => choisir(piece.id) }),
    choix('Type', Object.entries(OUVERTURES).map(([k, v]) => [k, v.nom]), o.type, (v) => changer((q) => {
      const b = OUVERTURES[v];
      Object.assign(q, { type: v, largeur: b.largeur, hauteur: b.hauteur, allege: b.allege });
    })),
    el('div', { class: 'champ' }, el('span', { class: 'libelle' }, `Mur (${hote.nom})`),
      segments('Mur', COTES.map((c) => [c, NOMS_COTES[c][0].toUpperCase() + NOMS_COTES[c].slice(1)]), o.cote, (v) => changer((q) => { q.cote = v; }))),
    el('div', { class: 'champ' }, el('label', { for: 'position' }, 'Position le long du mur'), glisse),
    pas({ libelle: 'Largeur', cle: 'o-largeur', valeur: o.largeur, min: 0.4, max: 6, surChange: (v) => changer((q) => { q.largeur = v; }, 'o-largeur') }),
    pas({ libelle: 'Hauteur', cle: 'o-hauteur', valeur: o.hauteur, min: 0.3, max: 4, surChange: (v) => changer((q) => { q.hauteur = v; }, 'o-hauteur') }),
    o.type === 'fenetre' ? pas({ libelle: 'Bas de fenêtre', cle: 'o-allege', valeur: o.allege, min: 0, max: 3, surChange: (v) => changer((q) => { q.allege = v; }, 'o-allege') }) : null,
    battant ? el('div', { class: 'duo' },
      el('button', { type: 'button', class: 'bouton', 'data-cle': 'gonds', onclick: () => changer((q) => { q.gonds = q.gonds === 'fin' ? 'debut' : 'fin'; }) }, 'Inverser les gonds'),
      t.voisin ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'sens', onclick: () => changer((q) => { q.sens = q.sens === 'voisin' ? 'piece' : 'voisin'; }) }, 'Ouvrir de l\u2019autre côté') : null) : null,
    el('button', { type: 'button', class: 'bouton danger', onclick: () => {
      modifier(() => {
        const m = niveauActif();
        m.ouvertures = m.ouvertures.filter((q) => q.id !== o.id);
      });
      choisir(piece.id);
      dire('Ouverture supprimée. Tu peux annuler.');
    } }, 'Supprimer cette ouverture')
  ];
}

let glisseEnCours = false;
let dernierPanneau = '';
function dessinerPanneau() {
  if (glisseEnCours) return;
  const p = $('panneau');
  const cleActive = document.activeElement && p.contains(document.activeElement) ? document.activeElement.dataset.cle : null;
  actionsPas.clear();
  const piece = pieceActive();
  const o = ouvertureActive();
  let contenu;
  if (piece && o) contenu = panneauOuverture(piece, o);
  else contenu = piece ? panneauPiece(piece) : panneauNiveau();
  const cle = `${etat.niveau}/${etat.piece}/${etat.ouverture}`;
  const haut = cle === dernierPanneau ? p.scrollTop : 0;
  dernierPanneau = cle;
  p.replaceChildren(...contenu.filter(Boolean));
  p.scrollTop = haut;
  if (cleActive) {
    const f = [...p.querySelectorAll('[data-cle]')].find((x) => x.dataset.cle === cleActive);
    if (f) f.focus({ preventScroll: true });
  }
}

/* ---------- barre ---------- */
function dessinerBarre() {
  $('nom-projet').textContent = etat.projet.nom;
  $('annuler').disabled = !peutAnnuler();
  $('retablir').disabled = !peutRetablir();
  for (const b of document.querySelectorAll('[data-vue]')) b.setAttribute('aria-pressed', String(b.dataset.vue === etat.vue));
  $('niveaux').replaceChildren(...etat.projet.niveaux.map((n, i) => el('button', {
    type: 'button', 'aria-pressed': String(i === etat.niveau), onclick: () => allerNiveau(i)
  }, n.nom)));
  $('niveaux').hidden = etat.projet.niveaux.length < 2;
  const visite = etat.vue === 'visite';
  document.body.classList.toggle('en-visite', visite);
  $('barre-visite').hidden = !visite;
  $('manette').hidden = !visite;
  $('recadrer').hidden = visite;
  if (visite) dessinerPiecesVisite();
}

function dessinerPiecesVisite() {
  const ici = pieceVisitee();
  $('pieces-visite').replaceChildren(...piecesVisitables().map((p) => el('button', {
    type: 'button', class: 'bouton', 'aria-current': String(p.id === ici), onclick: () => entrer(p.id)
  }, p.nom)));
}

function allerNiveau(i) {
  if (i === etat.niveau) return;
  etat.niveau = i;
  etat.piece = null;
  etat.ouverture = null;
  prevenir('niveau');
}

const AIDES = {
  dessus: 'Touche une pièce pour la modifier. Deux doigts pour zoomer.',
  '3d': 'Un doigt pour tourner, deux pour zoomer et déplacer.',
  visite: 'Glisse pour regarder, touche le sol pour avancer.'
};
function allerVue(v) {
  if (v === etat.vue) return;
  etat.vue = v;
  panneauVisible(v !== 'visite');
  dessinerBarre();
  changerVue();
  if (v === 'visite') dessinerPiecesVisite();
  dire(AIDES[v]);
}

function panneauVisible(oui) {
  $('panneau').hidden = !oui;
  $('basculer-panneau').setAttribute('aria-expanded', String(oui));
  $('basculer-panneau').setAttribute('aria-label', oui ? 'Masquer les réglages' : 'Afficher les réglages');
}

/* ---------- fichiers ---------- */
function nomFichier(ext) {
  const base = etat.projet.nom.normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase();
  return `${base || 'maison'}${ext}`;
}
function telecharger(blob, nom) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nom });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function importer(fichier) {
  try {
    if (fichier.size > 5e6) throw new Error('Ce fichier est trop lourd pour être un projet.');
    let donnees;
    try { donnees = JSON.parse(await fichier.text()); } catch { throw new Error('Ce fichier n\u2019est pas un JSON lisible.'); }
    ouvrirProjet(valider(donnees));
    $('fenetre-projet').close();
    dire(`« ${etat.projet.nom} » est ouvert.`);
  } catch (e) {
    $('fenetre-projet').close();
    dire(e.message, 6000);
  }
}

function ouvrirProjet(projet) {
  charger(projet);
}

/** Demande un second appui avant une action qui efface quelque chose. */
function confirmer(bouton, texte, fn) {
  if (bouton.dataset.pret) { fn(); return; }
  const avant = bouton.textContent;
  bouton.dataset.pret = '1';
  bouton.textContent = texte;
  setTimeout(() => { delete bouton.dataset.pret; bouton.textContent = avant; }, 3500);
}

async function dessinerVersions() {
  const ul = $('versions');
  let liste = [];
  try { liste = await listerVersions(); } catch { ul.replaceChildren(el('li', {}, 'Les versions ne sont pas disponibles en navigation privée.')); return; }
  if (!liste.length) { ul.replaceChildren(el('li', {}, 'Aucune version pour l\u2019instant.')); return; }
  ul.replaceChildren(...liste.reverse().map((v) => el('li', {},
    el('img', { src: v.vignette, alt: '' }),
    el('div', {}, el('strong', {}, v.nom), el('small', {}, new Date(v.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }))),
    el('button', { type: 'button', class: 'bouton', 'aria-label': `Ouvrir ${v.nom}`, onclick: (ev) => confirmer(ev.currentTarget, 'Remplacer ?', () => {
      try {
        ouvrirProjet(valider(v.projet));
        $('fenetre-projet').close();
        dire(`Version « ${v.nom} » ouverte.`);
      } catch (e) { dire(e.message, 6000); }
    }) }, 'Ouvrir'),
    el('button', { type: 'button', class: 'bouton danger', onclick: (ev) => confirmer(ev.currentTarget, 'Confirmer', async () => {
      await supprimerVersion(v.id);
      dessinerVersions();
    }) }, 'Supprimer'))));
}

/* ---------- mise en route ---------- */
export function initUI() {
  for (const b of document.querySelectorAll('[data-vue]')) b.addEventListener('click', () => allerVue(b.dataset.vue));
  $('annuler').addEventListener('click', annuler);
  $('retablir').addEventListener('click', retablir);
  $('recadrer').addEventListener('click', cadrer);
  $('basculer-panneau').addEventListener('click', () => panneauVisible($('panneau').hidden));
  window.addEventListener('keydown', (ev) => {
    if (!(ev.metaKey || ev.ctrlKey) || ev.key.toLowerCase() !== 'z' || ev.target.closest('input')) return;
    ev.preventDefault();
    if (ev.shiftKey) retablir(); else annuler();
  });

  const fen = $('fenetre-projet');
  $('ouvrir-projet').addEventListener('click', () => {
    $('champ-nom').value = etat.projet.nom;
    $('nom-version').value = '';
    dessinerVersions();
    fen.showModal();
  });
  $('fermer-projet').addEventListener('click', () => fen.close());
  fen.addEventListener('click', (ev) => { if (ev.target === fen) fen.close(); });
  $('champ-nom').addEventListener('change', (ev) => modifier((p) => { p.nom = ev.target.value.trim() || 'Ma maison'; }));
  $('importer').addEventListener('click', () => $('fichier').click());
  $('fichier').addEventListener('change', (ev) => {
    const f = ev.target.files[0];
    ev.target.value = '';
    if (f) importer(f);
  });
  $('exporter').addEventListener('click', () => {
    telecharger(new Blob([JSON.stringify(etat.projet, null, 2)], { type: 'application/json' }), nomFichier('.json'));
  });
  $('image').addEventListener('click', () => {
    fen.close();
    capturer().toBlob((b) => telecharger(b, nomFichier('.png')), 'image/png');
  });
  $('demo').addEventListener('click', (ev) => confirmer(ev.currentTarget, 'Remplacer le projet ouvert ?', () => {
    ouvrirProjet(valider(DEMO));
    fen.close();
  }));
  $('enregistrer-version').addEventListener('click', async () => {
    const nom = $('nom-version').value.trim() || `Version du ${new Date().toLocaleDateString('fr-FR')}`;
    try {
      await ajouterVersion({ nom, date: Date.now(), projet: JSON.parse(JSON.stringify(etat.projet)), vignette: capturer(240).toDataURL('image/jpeg', 0.8) });
      $('nom-version').value = '';
      dessinerVersions();
    } catch { fen.close(); dire('Enregistrement impossible. Exporte ton projet en JSON pour ne rien perdre.', 6000); }
  });

  // manette tactile de la visite
  const m = $('manette');
  const bouton = m.firstElementChild;
  let doigt = null;
  const bouger = (ev) => {
    const b = m.getBoundingClientRect();
    let x = (ev.clientX - b.left - b.width / 2) / 40;
    let y = (ev.clientY - b.top - b.height / 2) / 40;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    bouton.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    manette(x, y);
  };
  m.addEventListener('pointerdown', (ev) => { doigt = ev.pointerId; m.setPointerCapture(doigt); bouger(ev); });
  m.addEventListener('pointermove', (ev) => { if (ev.pointerId === doigt) bouger(ev); });
  const lacher = () => { doigt = null; bouton.style.transform = ''; manette(0, 0); };
  m.addEventListener('pointerup', lacher);
  m.addEventListener('pointercancel', lacher);

  ecouterPiece(() => { if (etat.vue === 'visite') dessinerPiecesVisite(); });
  ecouter((quoi) => {
    if (quoi === 'panneau') { dessinerPanneau(); return; }
    reconstruire();
    dessinerBarre();
    dessinerPanneau();
    if (quoi === 'charge' || quoi === 'niveau') {
      changerVue();
      if (etat.vue === 'visite') dessinerPiecesVisite();
    }
  });
}

/** Glissement d'une poignée de mur dans la vue de dessus. */
export function glisserMur(cote, depart, delta, fini) {
  if (fini) { finGroupe(); return; }
  const piece = pieceActive();
  if (!piece) return;
  modifier((p) => deplacerMur(p, piece, cote, depart + delta, etat.mode), `mur-${cote}`);
}

export { AIDES };
