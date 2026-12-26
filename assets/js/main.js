/* Point d'entrée. */
import { DEMO } from './demo.js?v=17';
import { charger, ecouter, etat } from './etat.js?v=17';
import { valider } from './schema.js?v=17';
import { demanderPersistance, ecrireCourant, lireCourant } from './stockage.js?v=17';
import { dire } from './champs.js?v=17';
import { AIDES, glisserMur, initUI } from './ui.js?v=17';
import { dessiner, initVue } from './vue.js?v=17';

function repli(message) {
  const p = document.createElement('p');
  p.className = 'note';
  p.textContent = message;
  document.getElementById('scene').append(p);
}

async function demarrer() {
  try {
    initVue({ hote: document.getElementById('scene'), calque: document.getElementById('calque'), outils: document.getElementById('outils-meuble') }, { deplacer: glisserMur });
  } catch {
    repli('L\u2019affichage 3D n\u2019est pas disponible dans ce navigateur.');
    return;
  }
  initUI();
  let projet = null;
  try {
    const garde = await lireCourant();
    if (garde) projet = valider(garde);
  } catch { /* stockage indisponible ou projet illisible : on repart de la démo */ }
  charger(projet || valider(DEMO));
  dire(projet ? AIDES.dessus : 'Voici une maison fictive. Ouvre le menu Projet pour importer la tienne.', 6000);

  // sauvegarde automatique, un instant après la dernière modification
  let attente = 0;
  const sauver = () => {
    clearTimeout(attente);
    attente = 0;
    ecrireCourant(JSON.parse(JSON.stringify(etat.projet))).catch(() => {});
  };
  ecouter((quoi) => {
    if (quoi !== 'projet' && quoi !== 'charge') return;
    clearTimeout(attente);
    attente = setTimeout(sauver, 400);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && attente) sauver(); });
  demanderPersistance();
  document.fonts.ready.then(dessiner);
}

demarrer();
