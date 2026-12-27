/* Interface : barre du haut, onglets, réglages du plan, fenêtre projet. */
import { COTES, NOMS_COTES, OUVERTURES, deplacerMur, dimensions, ligne, portions, resoudre } from './plan.js?v=18';
import {
  annuler, charger, choisir, ecouter, etat, finGroupe, meubleActif, modifier, niveauActif, ouvertureActive,
  peutAnnuler, peutRetablir, pieceActive, prevenir, retablir
} from './etat.js?v=18';
import {
  basculerMurs, basculerSoir, cadrer, capturer, changerVue, ecouterEscalier, ecouterFoyer, ecouterMurs, ecouterOuverture, ecouterPiece, ecouterPorte, ecouterTaille, entrer, fermerPiece, manette, pieceVisitee, piecesVisitables, placardsVisitables, reconstruire
} from './vue.js?v=18';
import { ajouterVersion, listerVersions, supprimerVersion } from './stockage.js?v=18';
import { inconnus, valider } from './schema.js?v=18';
import { DEMO } from './demo.js?v=18';
import { $, actionsPas, choix, continu, dire, el, fmt1, ouvrirSection, pas, segments, titre } from './champs.js?v=18';
import { panneauFinitions, reglagesOuverture } from './panneau-finitions.js?v=18';
import { COULISSES } from './finitions.js?v=18';
import { initMeubles, panneauCatalogue, panneauMeuble } from './panneau-meubles.js?v=18';
import { agencementOuvert, boutonAgencement, panneauAgencement } from './panneau-agencement.js?v=18';
import { panneauListe } from './panneau-liste.js?v=18';
import { montrerCalque, panneauCalques } from './panneau-calques.js?v=18';
import { telecharger, nomFichier } from './fichiers.js?v=18';
import { initFilm } from './panneau-film.js?v=18';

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

/** Longueur de mur restante une fois les vantaux rentrés (négative si le mur est trop court). */
function placeGalandage(t, l) {
  const large = t.a1 - t.a0;
  const vantail = large > 0.75 ? large / 2 : large;
  return (t.ouverture.gonds === 'fin' ? l.a1 - t.a1 : t.a0 - l.a0) - vantail;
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
    continu.actif = true;
    changer((q) => { q.pos = Number(glisse.value); }, 'position');
    continu.actif = false;
  });
  glisse.addEventListener('change', () => { finGroupe(); prevenir('panneau'); });
  const vitree = o.type === 'fenetre' || o.type === 'portefenetre';
  return [
    titre(OUVERTURES[o.type].nom, t.voisin ? `Entre ${hote.nom} et ${t.voisin.nom}` : `${hote.nom}, vers l\u2019extérieur`,
      { nom: `Retour à ${piece.nom}`, fn: () => choisir(piece.id) }),
    ...reglagesOuverture(o),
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
    vitree ? choix('Ouverture', Object.entries(COULISSES), o.coulisse || 'battant', (v) => changer((q) => {
      if (v === 'battant') { delete q.coulisse; delete q.ouvert; } else q.coulisse = v;
    })) : null,
    o.coulisse ? el('div', { class: 'duo' },
      el('button', { type: 'button', class: 'bouton', 'data-cle': 'coulisser', onclick: () => changer((q) => { if (q.ouvert) delete q.ouvert; else q.ouvert = true; }) }, o.ouvert ? 'Fermer' : 'Ouvrir'),
      el('button', { type: 'button', class: 'bouton', 'data-cle': 'gonds', onclick: () => changer((q) => { q.gonds = q.gonds === 'fin' ? 'debut' : 'fin'; }) }, 'Ranger de l\u2019autre côté')) : null,
    o.coulisse === 'galandage' && placeGalandage(t, l) < 0 ? el('p', { class: 'note' }, 'De ce côté, le mur est trop court pour cacher les vantaux. Range-les de l\u2019autre côté ou réduis la largeur.') : null,
    o.type === 'entree' ? el('div', { class: 'duo' },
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

/** Pièce concernée par les finitions et le catalogue. */
export function pieceCourante() {
  const p = pieceActive();
  // l'escalier ne se meuble pas : il n'a que des finitions
  if (p && (p.type !== 'escalier' || etat.onglet === 'finitions')) return p;
  const visitee = etat.vue === 'visite' && niveauActif().pieces.find((p) => p.id === pieceVisitee());
  return visitee || null;
}
function choixPiece() {
  const p = pieceCourante();
  const liste = niveauActif().pieces.filter((q) => q.type !== 'escalier' || etat.onglet === 'finitions');
  return choix('Pièce', [...(p ? [] : [['', 'Choisis une pièce']]), ...liste.map((q) => [q.id, q.nom])], p ? p.id : '', (id) => {
    if (!id) return;
    choisir(id);
    if (etat.vue === 'visite') { entrer(id); etat.piece = id; prevenir('selection'); }
  });
}

let dernierPanneau = '';
function dessinerPanneau() {
  if (continu.actif) return;
  const p = $('panneau-corps');
  const cleActive = document.activeElement && p.contains(document.activeElement) ? document.activeElement.dataset.cle : null;
  for (const b of document.querySelectorAll('[data-onglet]')) b.setAttribute('aria-pressed', String(b.dataset.onglet === etat.onglet));
  actionsPas.clear();
  const piece = pieceActive();
  const o = ouvertureActive();
  // dans les calques, toucher un meuble montre sa ligne ; ses réglages s'ouvrent à la demande
  const m = (etat.onglet === 'calques' ? etat.fiche === 'reglages' : etat.fiche) ? meubleActif() : null;
  let contenu;
  if (m) contenu = panneauMeuble(m);
  else if (etat.onglet === 'finitions') contenu = [choixPiece(), ...panneauFinitions(pieceCourante())];
  else if (etat.onglet === 'meubles' && agencementOuvert(pieceCourante())) contenu = panneauAgencement(pieceCourante());
  else if (etat.onglet === 'meubles') contenu = [choixPiece(), boutonAgencement(pieceCourante()), ...panneauCatalogue(pieceCourante())];
  else if (etat.onglet === 'calques') contenu = [choixPiece(), ...panneauCalques(pieceCourante(), allerRubrique)];
  else if (etat.onglet === 'liste') contenu = panneauListe();
  else if (piece && o) contenu = panneauOuverture(piece, o);
  else contenu = piece ? panneauPiece(piece) : panneauNiveau();
  const cle = [etat.niveau, etat.onglet, etat.onglet === 'plan' ? etat.piece : (etat.onglet === 'calques' && pieceCourante() ? pieceCourante().id : ''), etat.ouverture, m ? m.id : ''].join('/');
  const zone = $('panneau');
  const hauteurs = dessinerPanneau.hauteurs || (dessinerPanneau.hauteurs = new Map());
  hauteurs.set(dernierPanneau, zone.scrollTop);
  p.replaceChildren(...contenu.filter(Boolean));
  zone.scrollTop = cle === dernierPanneau || cle.includes('/meubles/') ? hauteurs.get(cle) || 0 : 0;
  dernierPanneau = cle;
  if (etat.onglet === 'calques' && !m) montrerCalque(p);
  if (cleActive) {
    const f = [...p.querySelectorAll('[data-cle]')].find((x) => x.dataset.cle === cleActive);
    if (f) f.focus({ preventScroll: true });
  }
}
/** Depuis les calques : ouvre un onglet sur une rubrique ou une ouverture. */
function allerRubrique(onglet, piece, section, ouverture = null) {
  etat.onglet = onglet;
  choisir(piece, ouverture);
  const titreSection = section && [...document.querySelectorAll('#panneau-corps summary')].find((s) => s.textContent === section);
  if (titreSection) titreSection.scrollIntoView({ block: 'start' });
}
/** Bouton posé sur la vue : ouvre les calques de la pièce, ou les referme. */
function basculerCalques() {
  if (etat.onglet === 'calques' && !$('panneau').hidden && etat.fiche !== 'reglages') {
    if (etat.vue === 'visite') { panneauVisible(false); dessinerBarre(); } else allerOnglet('meubles');
    return;
  }
  panneauVisible(true);
  etat.onglet = 'calques';
  etat.fiche = false;
  etat.ouverture = null;
  prevenir('selection');
}
function allerOnglet(k) {
  etat.onglet = k;
  etat.fiche = false;
  etat.ouverture = null;
  etat.meuble = null;
  prevenir('selection');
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
  $('soir').hidden = !visite;
  $('voir-mur').hidden = etat.vue === 'dessus';
  $('voir-film').hidden = !visite;
  const portes = portesInterieures();
  $('voir-portes').hidden = !portes.length;
  $('voir-portes').classList.toggle('cote', etat.vue === 'dessus');
  $('voir-portes-nom').textContent = portes.every((o) => o.fermee) ? 'Ouvrir les portes' : 'Fermer les portes';
  $('voir-calques').setAttribute('aria-pressed', String(etat.onglet === 'calques' && !$('panneau').hidden));
  $('soir').setAttribute('aria-pressed', String(etat.soir));
  if (visite) dessinerPiecesVisite();
}

/** Portes entre les pièces du niveau affiché. */
const portesInterieures = () => niveauActif().ouvertures.filter((o) => o.type === 'porte');

function dessinerPiecesVisite() {
  const ici = pieceVisitee();
  const placard = etat.piece && placardsVisitables().some((p) => p.id === etat.piece) ? etat.piece : null;
  $('pieces-visite').replaceChildren(...[...piecesVisitables(), ...placardsVisitables()].map((p) => el('button', {
    type: 'button', class: 'bouton', 'aria-current': String(p.id === (placard || ici)), onclick: () => { etat.meuble = null; etat.piece = p.id; entrer(p.id); etat.piece = p.id; prevenir('selection'); }
  }, p.nom)));
}

function allerNiveau(i) {
  if (i === etat.niveau) return;
  etat.niveau = i;
  etat.piece = null;
  etat.ouverture = null;
  etat.meuble = null;
  prevenir('niveau');
}

const AIDES = {
  dessus: 'Touche une pièce pour la modifier. Deux doigts pour zoomer.',
  '3d': 'Un doigt pour tourner, deux pour zoomer et déplacer.',
  visite: 'Glisse pour regarder, touche le sol pour avancer. Touche une porte ou un tiroir pour l\u2019ouvrir, un meuble pour le régler.'
};
function allerVue(v) {
  if (v === etat.vue) return;
  etat.vue = v;
  panneauVisible(v !== 'visite');
  dessinerBarre();
  changerVue();
  prevenir('panneau'); // certains réglages ne concernent que la visite
  if (v === 'visite') dessinerPiecesVisite();
  dire(AIDES[v]);
}

function panneauVisible(oui) {
  $('panneau').hidden = !oui;
  $('basculer-panneau').setAttribute('aria-expanded', String(oui));
  $('basculer-panneau').setAttribute('aria-label', oui ? 'Masquer les réglages' : 'Afficher les réglages');
}

/* ---------- fichiers ---------- */
/** Vrai si le fichier est un plan vide de la maison déjà ouverte et aménagée. */
function memeMaison(nouveau) {
  const a = etat.projet.niveaux;
  const b = nouveau.niveaux;
  const amenage = (n) => n.meubles.length || n.pieces.some((q) => q.finitions) || n.ouvertures.some((o) => o.fini) || n.objets.some((o) => o.fini);
  if (a.length !== b.length || a.some((n, i) => n.id !== b[i].id) || !a.some(amenage) || b.some(amenage)) return false;
  // une pièce peut avoir été ajoutée au plan, mais aucune pièce aménagée ne doit manquer
  const ids = b.map((n) => new Set(n.pieces.map((q) => q.id)));
  const communes = a.reduce((t, n, i) => t + n.pieces.filter((q) => ids[i].has(q.id)).length, 0);
  const total = a.reduce((t, n) => t + n.pieces.length, 0);
  return communes >= total * 0.8 && a.every((n, i) => n.meubles.every((m) => ids[i].has(m.piece)));
}
function reporterChoix(nouveau) {
  const p = JSON.parse(JSON.stringify(nouveau));
  p.nom = etat.projet.nom;
  p.niveaux.forEach((n, i) => {
    const avant = etat.projet.niveaux[i];
    n.meubles = avant.meubles;
    for (const q of n.pieces) {
      const x = avant.pieces.find((y) => y.id === q.id);
      if (x && x.finitions) q.finitions = x.finitions;
    }
    for (const o of n.ouvertures) {
      const x = avant.ouvertures.find((y) => y.id === o.id);
      if (x && x.fini) o.fini = x.fini;
    }
    for (const o of n.objets) {
      const x = avant.objets.find((y) => y.id === o.id);
      if (x && x.fini) o.fini = x.fini;
    }
  });
  return p;
}

async function importer(fichier) {
  try {
    if (fichier.size > 5e6) throw new Error('Ce fichier est trop lourd pour être un projet.');
    let donnees;
    try { donnees = JSON.parse(await fichier.text()); } catch { throw new Error('Ce fichier n\u2019est pas un JSON lisible.'); }
    const nouveau = valider(donnees);
    const n = inconnus(donnees);
    if (n) throw new Error(`Ce fichier contient ${n} meuble${n > 1 ? 's' : ''} que cette version du site ne connaît pas. Recharge la page, puis importe-le à nouveau.`);
    $('fenetre-projet').close();
    if (memeMaison(nouveau)) {
      // simple mise à jour du plan : on garde les choix déjà faits
      const fusion = valider(reporterChoix(nouveau));
      modifier((p) => { Object.assign(p, fusion); });
      prevenir('niveau');
      dire('Plan mis à jour. Tes meubles et tes finitions sont conservés.', 5000);
      return;
    }
    ouvrirProjet(nouveau);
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
  $('soir').addEventListener('click', () => { basculerSoir(); $('soir').setAttribute('aria-pressed', String(etat.soir)); prevenir('panneau'); });
  $('voir-mur').addEventListener('click', basculerMurs);
  $('voir-calques').addEventListener('click', basculerCalques);
  ecouterMurs((quoi) => {
    $('voir-mur').setAttribute('aria-pressed', String(quoi !== 'fin'));
    if (quoi === 'choix') dire('Touche le mur à rendre transparent.', 6000);
    if (quoi === 'rate') dire('Touche plutôt un mur.');
    if (quoi === 'mur') dire('Il revient tout seul 10 secondes après ton dernier geste. Tu peux en toucher un autre.', 5000);
  });
  ecouterFoyer((piece) => {
    ouvrirSection('Cheminée');
    etat.onglet = 'finitions';
    panneauVisible(true);
    choisir(piece);
    $('panneau').scrollTop = 0;
  });
  const reglerOuverture = (id) => {
    const o = niveauActif().ouvertures.find((x) => x.id === id);
    if (!o) return;
    etat.onglet = 'plan';
    panneauVisible(true);
    choisir(o.piece, id);
  };
  ecouterOuverture(reglerOuverture);
  ecouterPorte((id) => {
    const o = niveauActif().ouvertures.find((x) => x.id === id);
    dire(o.type === 'placard' ? 'Placard.' : (o.fermee ? 'Porte fermée.' : 'Porte ouverte.'), 6000, { nom: 'Changer son style', fn: () => reglerOuverture(id) });
  });
  ecouterEscalier((id) => {
    const e = etat.projet.escaliers.find((x) => x.id === id);
    const p = niveauActif().pieces.find((x) => x.id === e.bas || x.id === e.haut);
    if (!p) return;
    etat.onglet = 'finitions';
    panneauVisible(true);
    choisir(p.id);
    $('panneau').scrollTop = 0;
  });
  $('voir-portes').addEventListener('click', () => {
    const liste = portesInterieures();
    const fermer = !liste.every((o) => o.fermee);
    fermerPiece(liste.map((o) => o.id), fermer);
    dire(fermer ? 'Portes de l\u2019étage fermées. En visite, touche une porte pour l\u2019ouvrir.' : 'Portes ouvertes.');
  });
  let panneauAvant = false;
  initFilm({
    avant: () => { panneauAvant = !$('panneau').hidden; panneauVisible(false); },
    apres: () => { panneauVisible(panneauAvant); }
  });
  ecouterTaille((texte) => dire(texte, 1800));
  for (const b of document.querySelectorAll('[data-onglet]')) b.addEventListener('click', () => allerOnglet(b.dataset.onglet));
  initMeubles({ pieceCourante, montrer: () => panneauVisible(true) });
  $('basculer-panneau').addEventListener('click', () => { panneauVisible($('panneau').hidden); dessinerBarre(); });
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

  ecouterPiece((id) => {
    if (etat.vue !== 'visite') return;
    // les finitions et le catalogue suivent la pièce visitée
    if (!etat.meuble && etat.piece !== id) etat.piece = id;
    dessinerPiecesVisite();
    if (!$('panneau').hidden) dessinerPanneau();
  });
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
