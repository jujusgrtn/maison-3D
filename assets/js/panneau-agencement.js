/* Proposer d'autres dispositions pour la pièce, avec les meubles déjà choisis. */
import { choisir, etat, modifier, niveauActif, prevenir } from './etat.js?v=18';
import { chercher, meublesPrincipaux } from './agencement.js?v=18';
import { choixPartie, modele } from './catalogue.js?v=18';
import { finitions } from './finitions.js?v=18';
import { OUVERTURES, net, resoudre } from './plan.js?v=18';
import { objetDe } from './mobilier.js?v=18';
import { dire, el, section, titre } from './champs.js?v=18';

const copie = (v) => JSON.parse(JSON.stringify(v));
const EAU = new Set(['Évier', 'Meuble vasque', 'WC', 'Douche', 'Baignoire']);
let session = null;
let tour = 0;

const meublesDe = (piece) => niveauActif().meubles.filter((m) => m.piece === piece.id);
const empreinte = (piece) => meublesDe(piece).map((m) => `${m.id}:${m.modele}:${m.dim}`).join('|');
const places = (piece) => Object.fromEntries(meublesDe(piece).map((m) => [m.id, { x: m.x, y: m.y, rot: m.rot, ...(m.libre ? { libre: true } : {}) }]));

/** Plan miniature de la pièce : murs, ouvertures et meubles à leur couleur. */
function miniature(piece, disposition) {
  const n = niveauActif();
  const r = net(etat.projet, piece);
  const [L, P] = [r.x1 - r.x0, r.y1 - r.y0];
  const [l, h] = [560, 400];
  const c = el('canvas', { width: l, height: h, 'aria-hidden': 'true' });
  const g = c.getContext('2d');
  const k = Math.min((l - 44) / L, (h - 44) / P);
  g.translate((l - L * k) / 2, (h - P * k) / 2);
  g.fillStyle = '#fbfcfb';
  g.fillRect(0, 0, L * k, P * k);
  g.lineWidth = 12;
  g.strokeStyle = '#3b4a48';
  g.strokeRect(-6, -6, L * k + 12, P * k + 12);
  for (const o of n.ouvertures) {
    const t = resoudre(etat.projet, n, o);
    if (!t || (t.piece !== piece && t.voisin !== piece) || !OUVERTURES[o.type]) continue;
    g.fillStyle = ['fenetre', 'portefenetre'].includes(o.type) ? '#a9cfe2' : '#f3ede2';
    const [a, b] = t.horiz ? [(t.a0 - r.x0) * k, (t.c > (r.y0 + r.y1) / 2 ? P * k : -12)] : [(t.c > (r.x0 + r.x1) / 2 ? L * k : -12), (t.a0 - r.y0) * k];
    const e = (t.a1 - t.a0) * k;
    if (t.horiz) g.fillRect(a, b, e, 12); else g.fillRect(a, b, 12, e);
  }
  const rang = (m) => { const mod = modele(m.modele); return mod.tapis ? 0 : ({ sol: 1, dessus: 2, mur: 3, plafond: 9 }[mod.pose]); };
  const f = finitions(piece);
  for (const m of [...meublesDe(piece)].sort((a, b) => rang(a) - rang(b))) {
    const mod = modele(m.modele);
    if (mod.pose === 'plafond' || mod.rideau) continue;
    const q = disposition[m.id] || m;
    const objet = objetDe(m.id);
    const partie = objet && objet.parties[0];
    g.save();
    g.translate(q.x * k, q.y * k);
    g.rotate((-q.rot * Math.PI) / 180);
    g.fillStyle = partie ? choixPartie(mod, partie, m.mat, f).c : '#cdb597';
    g.strokeStyle = 'rgba(22,48,45,.55)';
    g.lineWidth = 2;
    const [w, d] = [m.dim[0] * k, m.dim[1] * k];
    const angle = mod.o && mod.o.angle;
    g.beginPath();
    if (angle) {
      const [p, b] = [Math.min(d, 0.95 * k), Math.min(w, 0.95 * k)];
      const pts = angle > 0
        ? [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [w / 2 - b, d / 2], [w / 2 - b, -d / 2 + p], [-w / 2, -d / 2 + p]]
        : [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, -d / 2 + p], [-w / 2 + b, -d / 2 + p], [-w / 2 + b, d / 2], [-w / 2, d / 2]];
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
    } else g.roundRect(-w / 2, -d / 2, w, d, Math.min(8, w / 4, d / 4));
    g.fill();
    g.stroke();
    if (['Canapé', 'Lit', 'Fauteuil'].includes(mod.type)) {
      // le dossier, pour lire l'orientation
      g.fillStyle = 'rgba(22,48,45,.32)';
      g.fillRect(-w / 2, -d / 2, w, Math.min(d * 0.2, 0.2 * k));
    }
    g.restore();
  }
  return c;
}

export function verrouiller(id, oui) {
  modifier((p) => {
    const m = p.niveaux[etat.niveau].meubles.find((q) => q.id === id);
    if (oui) m.fixe = true; else delete m.fixe;
  });
}

function appliquer(piece, disposition, i) {
  session.actif = i;
  modifier((p) => {
    for (const m of p.niveaux[etat.niveau].meubles) {
      const q = disposition[m.id];
      if (!q || m.piece !== piece.id || m.fixe) continue;
      delete m.libre;
      Object.assign(m, q);
    }
  });
}

function lancer(piece) {
  tour += 1;
  session = {
    piece: piece.id, niveau: etat.niveau, cle: empreinte(piece), depart: session && session.piece === piece.id && session.cle === empreinte(piece) ? session.depart : places(piece),
    liste: null, actif: -1, avancee: 0
  };
  const s = session;
  const projet = copie(etat.projet);
  const calcul = chercher(projet, projet.niveaux[etat.niveau], projet.niveaux[etat.niveau].pieces.find((q) => q.id === piece.id), { graine: tour });
  if (etat.meuble) choisir(piece.id);
  prevenir('panneau');
  const suite = () => {
    if (session !== s) return;
    const t0 = performance.now();
    let q = null;
    try {
      while (performance.now() - t0 < 14) { q = calcul.next(); if (q.done) break; }
    } catch { q = { done: true, value: [] }; }
    if (q.done) {
      s.liste = q.value;
      prevenir('panneau');
      if (s.liste.length) dire('Touche une proposition pour l\u2019essayer dans la pièce.', 4500);
      return;
    }
    const barre = document.getElementById('avancee');
    if (barre) barre.value = Math.max(barre.value, q.value);
    setTimeout(suite, 0);
  };
  setTimeout(suite, 30);
}

/** Bouton affiché au-dessus du catalogue. */
export function boutonAgencement(piece) {
  if (!piece || piece.type === 'placard' || meublesPrincipaux(niveauActif(), piece).length < 2) return null;
  return el('div', { class: 'reorganiser' },
    el('button', { type: 'button', class: 'bouton plein', id: 'reorganiser', onclick: () => lancer(piece) }, 'Réorganiser cette pièce'),
    el('p', { class: 'note' }, 'Quand tes meubles sont choisis, l\u2019app te propose plusieurs dispositions.'));
}
export function agencementOuvert(piece) {
  if (!session || !piece) return false;
  if (session.piece !== piece.id || session.niveau !== etat.niveau || session.cle !== empreinte(piece)) { session = null; return false; }
  return true;
}

export function panneauAgencement(piece) {
  const s = session;
  const fermer = () => { session = null; prevenir('panneau'); };
  const tete = titre('Réorganiser', piece.nom, { nom: 'Retour au catalogue', fn: fermer });
  if (!s.liste) {
    return [tete, el('div', { class: 'champ' },
      el('label', { for: 'avancee' }, 'Recherche de dispositions'), el('progress', { id: 'avancee', max: 1, value: 0 }))];
  }
  const principaux = meublesPrincipaux(niveauActif(), piece);
  const garder = section('Meubles verrouillés', ...principaux.map((m) => {
    const c = el('input', { type: 'checkbox', 'data-cle': `fixe-${m.id}` });
    c.checked = Boolean(m.fixe);
    c.addEventListener('change', () => verrouiller(m.id, c.checked));
    return el('label', { class: 'coche' }, c, modele(m.modele).nom);
  }));
  const relancer = el('button', { type: 'button', class: 'bouton', 'data-cle': 'autres', onclick: () => lancer(piece) }, 'Chercher d\u2019autres idées');
  if (!s.liste.length) {
    return [tete,
      el('p', { class: 'note' }, 'Aucune autre disposition ne tient sans bloquer un passage. Retire ou réduis un meuble, ou déverrouille ceux que tu as bloqués.'),
      garder, relancer];
  }
  // la disposition affichée peut avoir été retouchée à la main depuis
  const ici = places(piece);
  const pareil = (d) => Object.entries(d).every(([id, q]) => ici[id] && Math.abs(ici[id].x - q.x) < 0.002 && Math.abs(ici[id].y - q.y) < 0.002 && ((Math.round(ici[id].rot - q.rot) % 360) + 360) % 360 === 0);
  const carte = (nom, faits, disposition, i) => {
    const active = pareil(disposition);
    return el('button', { type: 'button', class: 'disposition', 'aria-pressed': String(active), 'data-cle': `disposition-${i}`, onclick: () => { if (!active) appliquer(piece, disposition, i); } },
      miniature(piece, disposition), el('strong', {}, nom), el('small', {}, faits));
  };
  return [
    tete,
    el('p', { class: 'note' }, 'Touche une carte pour l\u2019essayer. Tu peux ensuite déplacer les meubles à la main.'),
    el('div', { class: 'dispositions' },
      ...s.liste.map((d, i) => carte(d.nom, d.faits, d.places, i)),
      carte('Ma disposition', 'Telle que tu l\u2019avais placée.', s.depart, 'depart')),
    principaux.some((m) => EAU.has(modele(m.modele).type)) ? el('p', { class: 'note' }, 'Avant de déplacer un évier, une douche ou un WC en vrai, vérifie les arrivées d\u2019eau et les évacuations.') : null,
    el('div', { class: 'duo' }, relancer, el('button', { type: 'button', class: 'bouton plein', 'data-cle': 'garder', onclick: () => { fermer(); dire('Disposition gardée.'); } }, 'C\u2019est bon')),
    garder
  ];
}
