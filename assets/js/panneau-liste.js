/* Onglet Liste : tout ce qui a été choisi, pièce par pièce, avec les surfaces. */
import { choisir, etat, prevenir } from './etat.js?v=17';
import { COTES, dimensions, horizontal, net, resoudre } from './plan.js?v=17';
import { DETAILS, PARTIES, choixPartie, modele } from './catalogue.js?v=17';
import { decrire, decrireRevetement } from './matieres.js?v=17';
import { INTERRUPTEURS, PARTIES_CHEMINEE, PLINTHES, POIGNEES, PORTES, finiCheminee, finiOuverture, finitions } from './finitions.js?v=17';
import { objetDe } from './mobilier.js?v=17';
import { dire, el, fmt1, titre } from './champs.js?v=17';
import { nomFichier, telecharger } from './fichiers.js?v=17';
import { nomMeuble, tailleCm } from './panneau-meubles.js?v=17';

/** Surfaces utiles pour acheter peinture, sol et plinthes. */
function mesures(niveau, piece) {
  const r = net(etat.projet, piece);
  const oppose = { N: 'S', S: 'N', E: 'O', O: 'E' };
  const murs = {};
  let plinthe = 0;
  for (const c of COTES) {
    const l = horizontal(c) ? r.x1 - r.x0 : r.y1 - r.y0;
    let s = l * niveau.hauteur;
    let p = l;
    for (const o of niveau.ouvertures) {
      const t = resoudre(etat.projet, niveau, o);
      if (!t || !((t.piece === piece && o.cote === c) || (t.voisin === piece && oppose[o.cote] === c))) continue;
      s -= (t.a1 - t.a0) * (t.haut - t.allege);
      if (t.allege < 0.02) p -= t.a1 - t.a0;
    }
    murs[c] = Math.max(0, s);
    plinthe += Math.max(0, p);
  }
  return { murs, plinthe, sol: dimensions(etat.projet, piece).surface };
}

function lignes() {
  const res = [];
  etat.projet.niveaux.forEach((n, i) => {
    for (const piece of n.pieces) {
      if (piece.type === 'escalier') continue;
      if (piece.type === 'placard' && !n.meubles.some((m) => m.piece === piece.id)) continue;
      const f = finitions(piece);
      const q = mesures(n, piece);
      const L = [];
      const ajoute = (categorie, nom, detail, plus = {}) => L.push({ categorie, nom, detail, qte: 1, ...plus });
      const groupes = new Map();
      for (const c of COTES) {
        const d = decrireRevetement('mur', f.murs[c] || f.mur);
        groupes.set(d, (groupes.get(d) || 0) + q.murs[c]);
      }
      for (const [d, s] of groupes) ajoute('Finition', 'Murs', d, { mesure: s, unite: 'm²' });
      ajoute('Finition', 'Sol', f.sol ? decrireRevetement('sol', f.sol) : 'À choisir', { mesure: q.sol, unite: 'm²' });
      if (f.plinthe.style !== 'aucune') ajoute('Finition', 'Plinthes', `${PLINTHES[f.plinthe.style]}, ${decrire(f.plinthe.m).toLowerCase()}, ${fmt1.format(f.plinthe.h * 100)} cm`, { mesure: q.plinthe, unite: 'm' });
      ajoute('Finition', 'Interrupteurs', `${INTERRUPTEURS[f.inter.style]}, ${decrire(f.inter.m).toLowerCase()}`);
      for (const o of n.ouvertures) {
        if (o.piece !== piece.id || !['porte', 'placard'].includes(o.type)) continue;
        const v = finiOuverture(o);
        ajoute('Menuiserie', o.type === 'porte' ? 'Porte' : 'Portes de placard', `${PORTES[v.modele]}, ${decrire(v.m).toLowerCase()}${o.type === 'porte' ? `, poignée ${POIGNEES[v.poignee].toLowerCase()} ${decrire(v.pm).toLowerCase()}` : ''}`, { dim: `${Math.round(o.largeur * 100)} × ${Math.round(o.hauteur * 100)}` });
      }
      for (const o of n.objets) {
        if (o.piece !== piece.id) continue;
        const v = finiCheminee(o);
        ajoute('Finition', 'Cheminée', ['hotte', 'corps', 'poutre'].filter((k) => k !== 'hotte' || v.forme !== 'sans').map((k) => `${PARTIES_CHEMINEE[k][0].toLowerCase()} : ${decrire(v.mat[k]).toLowerCase()}`).join(' ; '));
      }
      const vus = new Map();
      for (const m of n.meubles) {
        if (m.piece !== piece.id) continue;
        const mod = modele(m.modele);
        const obj = objetDe(m.id);
        const detail = (obj ? obj.parties : []).filter((k) => !DETAILS.has(k) || m.mat[k]).map((k) => `${PARTIES[k][0].toLowerCase()} : ${decrire(choixPartie(mod, k, m.mat, f)).toLowerCase()}`).join(' ; ');
        const cle = `${mod.id}/${m.nom || ''}/${m.dim}/${detail}`;
        if (vus.has(cle)) { vus.get(cle).qte += 1; continue; }
        const l = { categorie: mod.type, nom: nomMeuble(m), detail, qte: 1, dim: tailleCm(m.dim), id: m.id, niveau: i, piece: piece.id };
        vus.set(cle, l);
        L.push(l);
      }
      res.push({ niveau: n.nom, piece: piece.nom, lignes: L });
    }
  });
  return res;
}

const protege = (v) => {
  let t = String(v ?? '');
  if (/^[=+\-@]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
};
function exporterCSV() {
  const nb = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1, useGrouping: false });
  const T = [['Niveau', 'Pièce', 'Catégorie', 'Élément', 'Quantité', 'Dimensions (cm)', 'Détail', 'Mesure', 'Unité']];
  for (const g of lignes()) for (const l of g.lignes) T.push([g.niveau, g.piece, l.categorie, l.nom, l.qte, l.dim || '', l.detail, l.mesure === undefined ? '' : nb.format(l.mesure), l.unite || '']);
  telecharger(new Blob(['\ufeff', T.map((r) => r.map(protege).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), nomFichier('-liste.csv'));
}
async function copier() {
  const texte = lignes().map((g) => `${g.niveau}, ${g.piece}\n${g.lignes.map((l) => `- ${l.qte > 1 ? `${l.qte} × ` : ''}${l.nom}${l.dim ? ` (${l.dim} cm)` : ''}${l.mesure === undefined ? '' : ` : ${fmt1.format(l.mesure)} ${l.unite}`}${l.detail ? `, ${l.detail}` : ''}`).join('\n')}`).join('\n\n');
  try {
    await navigator.clipboard.writeText(texte);
    dire('Liste copiée.');
  } catch { dire('Copie impossible ici. Utilise l\u2019export en tableur.'); }
}

export function panneauListe() {
  const G = lignes();
  const total = G.reduce((s, g) => s + g.lignes.filter((l) => l.id).reduce((a, l) => a + l.qte, 0), 0);
  return [
    titre('Éléments choisis', `${total} meuble${total > 1 ? 's' : ''} et objet${total > 1 ? 's' : ''}`),
    el('div', { class: 'duo' },
      el('button', { type: 'button', class: 'bouton plein', id: 'liste-csv', onclick: exporterCSV }, 'Export tableur'),
      el('button', { type: 'button', class: 'bouton', onclick: copier }, 'Copier')),
    ...G.flatMap((g) => [
      el('h3', {}, `${g.piece}, ${g.niveau}`),
      el('ul', { class: 'liste-pieces' }, ...g.lignes.map((l) => el('li', {},
        el('div', {}, l.id ? lien(l) : l.nom, el('small', {}, l.dim ? `${l.dim} cm` : l.detail)),
        el('span', { class: 'valeur' }, l.mesure === undefined ? (l.qte > 1 ? `× ${l.qte}` : '') : `${fmt1.format(l.mesure)} ${l.unite}`))))
    ])
  ];
}
function lien(l) {
  return el('button', { type: 'button', class: 'lien', onclick: () => {
    if (l.niveau !== etat.niveau) { etat.niveau = l.niveau; prevenir('niveau'); }
    choisir(l.piece, null, l.id);
  } }, l.nom);
}
