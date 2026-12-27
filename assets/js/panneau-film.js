/* Visite en vidéo : lecture dans l'app et enregistrement d'un fichier, entièrement sur l'appareil. */
import { choisir, etat, prevenir } from './etat.js?v=18';
import { ALLURES, IMAGES_PAR_SECONDE, parcours } from './film.js?v=18';
import { arreterFilm, basculerSoir, lancerFilm, pieceVisitee } from './vue.js?v=18';
import { nomFichier, telecharger } from './fichiers.js?v=18';
import { $, choix, dire, el, segments } from './champs.js?v=18';

const reglages = { quoi: 'maison', allure: 'normale', soir: false, noms: true, format: 'large', taille: '720' };
const FORMATS = { large: 'Paysage', haut: 'Portrait' };
let actions = { avant: () => {}, apres: () => {} };
let fichier = null;
let adresse = '';

const duree = (s) => { const t = Math.max(1, Math.round(s / 5) * 5); return t < 60 ? `${t} secondes` : `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}`; };
const nomPiece = (id) => { for (const n of etat.projet.niveaux) for (const p of n.pieces) if (p.id === id) return p.nom; return ''; };
/** Format vidéo que ce navigateur sait enregistrer, de préférence du MP4. */
function formatVideo() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
  return ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || null;
}
const calculer = () => parcours(etat.projet, { quoi: reglages.quoi, niveau: etat.niveau, piece: pieceVisitee(), allure: reglages.allure });

function dessiner() {
  const zone = $('film-corps');
  const cle = document.activeElement && zone.contains(document.activeElement) ? document.activeElement.dataset.cle : null;
  const f = calculer();
  const type = formatVideo();
  const regler = (k) => (v) => { reglages[k] = v; dessiner(); };
  const coche = (nom, k) => {
    const c = el('input', { type: 'checkbox', 'data-cle': `film-${k}` });
    c.checked = reglages[k];
    c.addEventListener('change', () => { reglages[k] = c.checked; });
    return el('label', { class: 'coche' }, c, nom);
  };
  const champ = (nom, s) => el('div', { class: 'champ' }, el('span', { class: 'libelle' }, nom), s);
  zone.replaceChildren(
    champ('Ce qu\u2019on visite', segments('Ce qu\u2019on visite', [['maison', 'Toute la maison'], ['etage', 'Cet étage'], ['piece', 'Cette pièce']], reglages.quoi, regler('quoi'))),
    champ('Allure', segments('Allure', Object.entries(ALLURES), reglages.allure, regler('allure'))),
    coche('Ambiance du soir, lampes allumées', 'soir'),
    coche('Afficher le nom des pièces', 'noms'),
    el('p', { class: 'duree', role: 'status' }, f.images.length ? `Durée : environ ${duree(f.duree)}` : 'Rien à visiter ici : la pièce n\u2019a pas d\u2019accès.'),
    el('button', { type: 'button', class: 'bouton plein', id: 'film-lire', disabled: !f.images.length, onclick: () => jouer(f, null) }, 'Regarder la visite'),
    el('h3', {}, 'Enregistrer une vidéo'),
    el('div', { class: 'duo' },
      choix('Format', Object.entries(FORMATS), reglages.format, regler('format')),
      choix('Qualité', [['720', 'HD, plus fluide'], ['1080', 'Full HD, plus nette']], reglages.taille, regler('taille'))),
    el('p', { class: 'note' }, type ? 'L\u2019enregistrement dure autant que la visite. Laisse l\u2019app ouverte à l\u2019écran jusqu\u2019au bout. La vidéo reste sur cet appareil.' : 'Ce navigateur ne sait pas enregistrer de vidéo. Mets-le à jour, ou filme l\u2019écran pendant la visite.'),
    el('button', { type: 'button', class: 'bouton', id: 'film-enregistrer', disabled: !type || !f.images.length, onclick: () => jouer(f, type) }, 'Enregistrer en vidéo'));
  const b = cle && [...zone.querySelectorAll('[data-cle]')].find((x) => x.dataset.cle === cle);
  if (b) b.focus();
}

/** Lance la visite. « type » : format de la vidéo à enregistrer, ou null pour seulement regarder. */
function jouer({ images }, type) {
  $('fenetre-film').close();
  const soirAvant = etat.soir;
  if (etat.meuble) choisir(etat.piece);
  if (etat.soir !== reglages.soir) basculerSoir();
  actions.avant();
  document.body.classList.add('en-film');
  $('barre-film').hidden = false;
  $('film-arret').textContent = type ? 'Terminer ici' : 'Arrêter';
  $('barre-film').classList.toggle('rec', Boolean(type));
  const progres = $('film-progres');
  progres.max = images.length;
  let nom = '';
  let enr = null;
  const cote = Number(reglages.taille);
  const [L, H] = reglages.format === 'haut' ? [cote, (cote * 16) / 9] : [(cote * 16) / 9, cote];
  if (type) enr = enregistreur(type, L, H);
  $('film-arret').focus({ preventScroll: true });
  lancerFilm(images, IMAGES_PAR_SECONDE, {
    taille: type ? [L, H] : null,
    surImage: (source, f, i) => {
      if (enr) enr.image(source, f, reglages.noms ? nomPiece(f.piece) : '');
      progres.value = i;
      const n = nomPiece(f.piece);
      if (n !== nom) { nom = n; $('film-nom').textContent = n; }
      $('film-noir').style.opacity = f.noir ? f.noir.toFixed(2) : '0';
    },
    surFin: async (raison) => {
      document.body.classList.remove('en-film');
      $('barre-film').hidden = true;
      $('film-noir').style.opacity = '0';
      if (etat.soir !== soirAvant) basculerSoir();
      actions.apres();
      prevenir('niveau');
      if (!enr) { if (raison === 'cache') dire('La visite s\u2019est arrêtée : l\u2019app n\u2019était plus à l\u2019écran.'); return; }
      const video = await enr.finir();
      if (video.size < 2000) { dire('La vidéo n\u2019a pas pu être enregistrée. Essaie en qualité HD.', 6000); return; }
      montrer(video, type);
    }
  });
}

/** Compose chaque image (vue 3D, nom de la pièce, fondu) sur une toile, et la filme. */
function enregistreur(type, L, H) {
  const toile = document.createElement('canvas');
  toile.width = L;
  toile.height = H;
  const g = toile.getContext('2d', { alpha: false });
  const rec = new MediaRecorder(toile.captureStream(IMAGES_PAR_SECONDE), { mimeType: type, videoBitsPerSecond: L * H > 1e6 ? 14e6 : 8e6 });
  const morceaux = [];
  rec.addEventListener('dataavailable', (ev) => { if (ev.data.size) morceaux.push(ev.data); });
  let titre = '';
  let age = 0;
  let lance = false;
  return {
    image(source, f, nom) {
      g.globalAlpha = 1;
      g.drawImage(source, 0, 0, L, H);
      if (nom !== titre) { titre = nom; age = 0; }
      age += 1;
      if (titre) {
        const k = Math.min(L, H) / 720;
        g.globalAlpha = Math.min(1, age / 20);
        g.font = `650 ${Math.round(30 * k)}px "Bricolage Grotesque", sans-serif`;
        g.textBaseline = 'middle';
        const l = g.measureText(titre).width;
        g.fillStyle = 'rgb(251 252 251 / 88%)';
        g.beginPath();
        g.roundRect(36 * k, H - 96 * k, l + 48 * k, 58 * k, 12 * k);
        g.fill();
        g.fillStyle = '#16302d';
        g.fillText(titre, 60 * k, H - 66 * k);
      }
      if (f.noir) { g.globalAlpha = f.noir; g.fillStyle = '#101716'; g.fillRect(0, 0, L, H); }
      if (!lance) { lance = true; rec.start(1000); }
    },
    finir: () => new Promise((ok) => {
      const fin = () => ok(new Blob(morceaux, { type: type.split(';')[0] }));
      if (!lance || rec.state === 'inactive') { fin(); return; }
      rec.addEventListener('stop', fin);
      rec.stop();
    })
  };
}

function montrer(video, type) {
  if (adresse) URL.revokeObjectURL(adresse);
  adresse = URL.createObjectURL(video);
  const ext = type.includes('mp4') ? '.mp4' : '.webm';
  fichier = new File([video], nomFichier(`-visite${ext}`), { type: video.type });
  $('video').src = adresse;
  $('video-poids').textContent = `${fichier.name}, ${(video.size / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo${ext === '.webm' ? '. Ce navigateur enregistre en WebM ; sur iPad, tu obtiens un MP4.' : ''}`;
  $('video-partager').hidden = !(navigator.canShare && navigator.canShare({ files: [fichier] }));
  $('fenetre-video').showModal();
}

export function initFilm(a) {
  actions = a;
  const [f, v] = [$('fenetre-film'), $('fenetre-video')];
  $('voir-film').addEventListener('click', () => { reglages.soir = etat.soir; dessiner(); f.showModal(); });
  for (const [d, b] of [[f, 'fermer-film'], [v, 'fermer-video']]) {
    $(b).addEventListener('click', () => d.close());
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
  }
  v.addEventListener('close', () => $('video').pause());
  $('film-arret').addEventListener('click', () => arreterFilm('arret'));
  $('video-enregistrer').addEventListener('click', () => telecharger(fichier, fichier.name));
  $('video-partager').addEventListener('click', async () => { try { await navigator.share({ files: [fichier] }); } catch (e) { if (e.name !== 'AbortError') dire('Partage impossible. Utilise « Télécharger la vidéo ».', 5000); } });
}
