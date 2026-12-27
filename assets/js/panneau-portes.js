/* Réglages des portes : modèle, moulures, matières, façon de s'ouvrir. */
import { etat, modifier, niveauActif } from './etat.js?v=18';
import { AVEC_PANNEAU, POIGNEES, POIGNEES_PLACARD, PORTES, SYSTEMES, SYSTEMES_PORTE, nbVantaux } from './finitions.js?v=18';
import { ligne, resoudre } from './plan.js?v=18';
import { choix, el, nuancier, segments } from './champs.js?v=18';
import { fermerPiece, ouvrirPlacard, placardOuvert } from './vue.js?v=18';

const foncer = (c, k) => `#${[1, 3, 5].map((i) => Math.round(Math.max(0, Math.min(255, Number.parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('')}`;

/** Petit dessin d'un modèle de porte, dans ses couleurs. */
function apercu(k, c, p) {
  const t = document.createElement('canvas');
  const [L, H] = [96, 180];
  t.width = L;
  t.height = H;
  t.setAttribute('aria-hidden', 'true');
  const g = t.getContext('2d');
  const aplat = (x, y, l, h, teinte) => { g.fillStyle = teinte; g.fillRect(x, y, l, h); };
  const creux = (x, y, l, h, arc = false) => {
    g.beginPath();
    if (arc) { g.moveTo(x, y + h); g.lineTo(x, y + 18); g.quadraticCurveTo(x + l / 2, y - 16, x + l, y + 18); g.lineTo(x + l, y + h); g.closePath(); } else g.rect(x, y, l, h);
    g.fillStyle = p;
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = foncer(p, 0.72);
    g.stroke();
    g.lineWidth = 1.2;
    g.strokeStyle = foncer(p, 0.84);
    if (!arc) g.strokeRect(x + 6, y + 6, l - 12, h - 12);
  };
  aplat(0, 0, L, H, c);
  if (k === 'panneaux') { creux(17, 16, 62, 78); creux(17, 108, 62, 56); }
  if (k === 'cadre') creux(16, 16, 64, 148);
  if (k === 'haussmann') { creux(17, 16, 62, 66); creux(17, 94, 62, 20); creux(17, 126, 62, 40); }
  if (k === 'campagne') { creux(17, 18, 62, 78, true); creux(17, 110, 62, 54); }
  if (k === 'cannelee') for (let i = 0; i < 16; i += 1) { aplat(i * 6, 0, 6, H, p); aplat(i * 6 + 4.5, 0, 1.5, H, foncer(p, 0.74)); }
  if (k === 'lames') for (let i = 0; i < 6; i += 1) { aplat(i * 16, 0, 16, H, p); aplat(i * 16 + 14, 0, 2, H, foncer(p, 0.7)); }
  if (k === 'grange') {
    for (let i = 0; i < 5; i += 1) { aplat(i * 19.2, 0, 19.2, H, p); aplat(i * 19.2 + 17.5, 0, 1.7, H, foncer(p, 0.7)); }
    g.strokeStyle = foncer(c, 0.88);
    g.lineWidth = 11;
    for (const [a, b] of [[24, 82], [98, 160]]) { g.beginPath(); g.moveTo(8, b); g.lineTo(88, a); g.stroke(); }
    for (const y of [12, 84, 156]) aplat(0, y, L, 12, foncer(c, 0.9));
  }
  if (k === 'vitree' || k === 'verriere') {
    const y1 = k === 'vitree' ? 108 : 166;
    aplat(13, 14, 70, y1 - 14, '#cfe0e2');
    for (let i = 1; i < 4; i += 1) aplat(13, 14 + ((y1 - 14) * i) / 4 - 1.5, 70, 3, c);
    aplat(46, 14, 4, y1 - 14, c);
    if (k === 'vitree') creux(17, 120, 62, 46);
  }
  if (k === 'cannage') {
    aplat(15, 14, 66, 84, '#dcc49a');
    g.strokeStyle = '#a98a58';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = -84; i < 66; i += 8) { g.moveTo(15 + Math.max(0, i), 14 + Math.max(0, -i)); g.lineTo(15 + Math.min(66, i + 84), 14 + Math.min(84, 66 - i)); g.moveTo(81 - Math.max(0, i), 14 + Math.max(0, -i)); g.lineTo(81 - Math.min(66, i + 84), 14 + Math.min(84, 66 - i)); }
    g.stroke();
    creux(17, 112, 62, 52);
  }
  if (k === 'miroir') { const d = g.createLinearGradient(0, 0, L, H); d.addColorStop(0, '#eef4f5'); d.addColorStop(0.5, '#c3d1d4'); d.addColorStop(1, '#e6eef0'); aplat(5, 5, L - 10, H - 10, d); }
  if (k === 'persienne') { for (const [a, b] of [[14, 80], [98, 166]]) for (let y = a; y < b; y += 8) { aplat(14, y, 68, 6, p); aplat(14, y + 6, 68, 2, foncer(p, 0.66)); } }
  g.lineWidth = 2;
  g.strokeStyle = foncer(c, 0.75);
  g.strokeRect(1, 1, L - 2, H - 2);
  return t;
}

/** Modèle, matières et poignée. « regler(champ, valeur, groupe) » applique un choix ; une valeur nulle l'efface. */
export function styleDePorte(type, v, regler) {
  const pn = v.pn || v.m;
  return [
    el('div', { class: 'champ' }, el('span', { class: 'libelle' }, 'Modèle et moulures'),
      el('div', { class: 'motifs portes', role: 'group', 'aria-label': 'Modèle de porte' }, ...Object.entries(PORTES).map(([k, nom]) => el('button', {
        type: 'button', 'aria-pressed': String(k === v.modele), 'data-cle': `porte-${k}`, onclick: () => regler('modele', k)
      }, apercu(k, v.m.c, pn.c), el('span', {}, nom))))),
    nuancier('Matière de la porte', v.m, 'porte', (m, g) => regler('m', m, g)),
    AVEC_PANNEAU.has(v.modele) ? nuancier('Matière des panneaux', pn, 'panneau', (m, g) => regler('pn', m, g)) : null,
    AVEC_PANNEAU.has(v.modele) && v.pn ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'pn-pareil', onclick: () => regler('pn', null) }, 'Panneaux comme la porte') : null,
    nuancier('Encadrement', v.cm || { m: 'laque', c: '#f6f4ef' }, 'menuiserie', (m, g) => regler('cm', m, g)),
    choix('Poignée', Object.entries(type === 'placard' ? POIGNEES_PLACARD : POIGNEES), v.poignee, (k) => regler('poignee', k)),
    v.poignee === 'aucune' ? null : nuancier('Couleur de la poignée', v.pm, 'poignee', (m, g) => regler('pm', m, g))
  ];
}

/** Façon de s'ouvrir, nombre de vantaux, et bouton pour ouvrir ou fermer. */
export function ouvertureDePorte(liste) {
  const o = liste[0];
  const ids = new Set(liste.map((x) => x.id));
  const changer = (fn) => modifier((p) => { for (const n of p.niveaux) for (const q of n.ouvertures) if (ids.has(q.id)) fn(q); });
  const systeme = o.systeme || 'battant';
  const regler = (v) => changer((q) => { delete q.vantaux; if (v === 'battant') delete q.systeme; else q.systeme = v; });
  if (o.type === 'placard') {
    const choixN = systeme === 'pliant' ? [2, 4, 6] : (systeme === 'coulissant' ? [2, 3, 4] : [1, 2, 4]);
    return [
      segments('Ouverture des portes', Object.entries(SYSTEMES), systeme, regler),
      segments('Nombre de portes', choixN.map((v) => [v, `${v} porte${v > 1 ? 's' : ''}`]), nbVantaux(o, o.largeur), (v) => changer((q) => { q.vantaux = v; })),
      etat.vue === 'visite' ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'placard-ouvrir', onclick: () => ouvrirPlacard(o.id) }, placardOuvert(o.id) ? 'Fermer le placard' : 'Ouvrir le placard') : null
    ];
  }
  if (o.type !== 'porte') return [];
  const fermee = liste.every((x) => x.fermee);
  const court = ['coulissant', 'galandage'].includes(systeme) && liste.some(manque);
  return [
    el('button', { type: 'button', class: 'bouton plein', 'data-cle': 'porte-fermer', onclick: () => fermerPiece([...ids], !fermee) }, `${fermee ? 'Ouvrir' : 'Fermer'} ${liste.length > 1 ? 'les portes' : 'la porte'}`),
    el('div', { class: 'champ' }, el('span', { class: 'libelle' }, 'Façon de s\u2019ouvrir'),
      el('div', { class: 'segments quatre', role: 'group', 'aria-label': 'Façon de s\u2019ouvrir' }, ...Object.entries(SYSTEMES_PORTE).map(([k, nom]) => el('button', {
        type: 'button', 'aria-pressed': String(k === systeme), 'data-cle': `systeme-${k}`, onclick: () => regler(k)
      }, nom)))),
    systeme === 'double' ? null : el('button', { type: 'button', class: 'bouton', 'data-cle': 'gonds', onclick: () => changer((q) => { q.gonds = q.gonds === 'fin' ? 'debut' : 'fin'; }) }, systeme === 'battant' ? 'Changer le côté des gonds' : 'Glisser de l\u2019autre côté'),
    systeme === 'galandage' ? null : el('button', { type: 'button', class: 'bouton', 'data-cle': 'sens', onclick: () => changer((q) => { q.sens = q.sens === 'voisin' ? 'piece' : 'voisin'; }) }, systeme === 'coulissant' ? 'Mettre de l\u2019autre côté du mur' : 'Ouvrir vers l\u2019autre pièce'),
    court ? el('p', { class: 'note' }, 'De ce côté, le mur est trop court pour la porte ouverte. Fais-la glisser de l\u2019autre côté ou réduis sa largeur.') : null
  ];
}
/** Vrai si le mur est trop court pour ranger le vantail ouvert. */
function manque(o) {
  const n = niveauActif();
  const t = resoudre(etat.projet, n, o);
  if (!t) return false;
  const vers = o.sens === 'voisin' && t.voisin ? t.voisin : t.piece;
  const cotes = t.horiz ? ['N', 'S'] : ['O', 'E'];
  const l = ligne(etat.projet, vers, cotes[0]);
  return (o.gonds === 'fin' ? l.a1 - t.a1 : t.a0 - l.a0) < (t.a1 - t.a0) - 0.02;
}
