/* Réglages de l'escalier : marches, contremarches, garde-corps, main courante, tapis, lumière. */
import { etat, modifier } from './etat.js?v=18';
import { GARDES, MATIERES_ESCALIER, MOTIFS_CONTREMARCHE, RAMPES, STYLES_ESCALIER, finiEscalier } from './finitions.js?v=18';
import { MATIERES } from './matieres.js?v=18';
import { choix, el, nuancier, section, segments } from './champs.js?v=18';

export const escalierDe = (piece) => (piece ? etat.projet.escaliers.find((e) => e.bas === piece.id || e.haut === piece.id) : null) || null;
const copie = (v) => JSON.parse(JSON.stringify(v));

export function reglagesEscalier(esc) {
  const f = finiEscalier(esc);
  const cible = (p) => p.escaliers.find((e) => e.id === esc.id);
  const regler = (k, v, g) => modifier((p) => { const e = cible(p); e.fini = { ...(e.fini || {}), [k]: v }; }, g && `${esc.id}-${k}-${g}`);
  const matiere = (k, nom = MATIERES_ESCALIER[k][0]) => nuancier(nom, f[k], MATIERES_ESCALIER[k][1], (m, g) => regler(k, m, g));
  const coche = (nom, k) => {
    const c = el('input', { type: 'checkbox', 'data-cle': `esc-${k}` });
    c.checked = f[k];
    c.addEventListener('change', () => regler(k, c.checked));
    return el('label', { class: 'coche' }, c, nom);
  };
  const styles = el('div', { class: 'ambiances' }, ...STYLES_ESCALIER.map(([nom, s]) => {
    const bandes = el('i', { 'aria-hidden': 'true' });
    for (const c of [s.marche.c, (s.motif && s.motif !== 'uni' ? s.contre2 : s.contre).c, (s.tapis ? s.tapism : s.garde).c]) { const b = el('b'); b.style.backgroundColor = c; bandes.append(b); }
    return el('button', { type: 'button', 'data-cle': `esc-${nom}`, onclick: () => modifier((p) => { cible(p).fini = copie(s); }) }, bandes, el('span', {}, nom));
  }));
  return [
    section('Styles d\u2019escalier', el('p', { class: 'note' }, 'Un point de départ complet. Tout reste modifiable en dessous.'), styles,
      esc.fini ? el('button', { type: 'button', class: 'bouton', 'data-cle': 'esc-origine', onclick: () => modifier((p) => { delete cible(p).fini; }) }, 'Revenir à l\u2019escalier d\u2019origine') : null),
    section('Marches', matiere('marche', `Matière des marches (${MATIERES[f.marche.m].nom.toLowerCase()})`), coche('Rubans lumineux sous les marches', 'led')),
    section('Contremarches',
      choix('Dessin', Object.entries(MOTIFS_CONTREMARCHE), f.motif, (v) => regler('motif', v)),
      matiere('contre', f.motif === 'uni' ? 'Matière et couleur' : 'Première couleur'),
      f.motif === 'uni' ? null : matiere('contre2', 'Seconde couleur')),
    section('Tapis d\u2019escalier', coche('Poser un tapis au milieu des marches', 'tapis'), f.tapis ? matiere('tapism', 'Matière du tapis') : null),
    section('Main courante et garde-corps',
      el('div', { class: 'champ' }, el('span', { class: 'libelle' }, 'Main courante au mur'), segments('Main courante au mur', Object.entries(RAMPES), f.rampe, (v) => regler('rampe', v))),
      f.rampe === 'aucune' ? null : matiere('rampem'),
      choix('Garde-corps à l\u2019étage', Object.entries(GARDES), f.style, (v) => regler('style', v)),
      matiere('garde')),
    section('Plinthe rampante', coche('Suivre la pente le long des murs', 'limon'), f.limon ? matiere('limonm') : null)
  ];
}
