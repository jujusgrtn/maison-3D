/* Téléchargements : tout est créé sur l'appareil. */
import { etat } from './etat.js?v=18';
import { el } from './champs.js?v=18';

export function nomFichier(ext) {
  const base = etat.projet.nom.normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase();
  return `${base || 'maison'}${ext}`;
}
export function telecharger(blob, nom) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nom });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
