/* Affichage : caméras, gestes, visite à pied, étiquettes et capture d'image. */
import * as THREE from '../vendor/three/three.min.js';
import { OrbitControls } from '../vendor/three/three.min.js';
import { COTES, DEMI, dimensions, elevation, foyer, horizontal, ligne, net, resoudre, tremies } from './plan.js?v=18';
import { construire, detruire, emprise } from './scene.js?v=18';
import { choisir, etat, meubleActif, modifier, niveauActif, pieceActive, prevenir } from './etat.js?v=18';
import { creerReflets, purger } from './matieres.js?v=18';
import { modele } from './catalogue.js?v=18';
import { actionner, avancerPortes, chaqueObjet, fermerPortes, lampes, majMobilier, nbPortes, objetDe, projections, situer } from './mobilier.js?v=18';
import { PART_CERCLE, imageProjetee } from './projections.js?v=18';
import { aimanterAngle, altitude, amener, attacher, bornesTaille, demi, position, suivre } from './placement.js?v=18';
import { initVignettes } from './vignettes.js?v=18';

const FOND = '#e6ebea';
const CIEL = '#cfe2ec';
const YEUX = 1.6;
const RAYON = 0.2;
const metres = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

let hote;
let calque;
let renderer;
let scene;
let camPlan;
let cam3d;
let camVisite;
let ctlPlan;
let ctl3d;
let maison = null;
let terrain;
let demande = false;
let poignees = {};
let etiquettes = new Map();
let surPoignee = () => {};
let outils;
let hemi;
let soleil;
let retour;
let cadreMeuble;
let glisse = null;
let empreinte = '';
const taillers = {};
let etirer = null;
let film = null; // visite filmée en cours
const DUREE_MUR = 10000;
const transparents = { actif: false, pans: new Set(), minuteur: 0, prevenir: () => {} };
const mobilier = [];
const ampoules = [];

const visite = { x: 0, y: 0, cap: 0, site: 0, piece: null, surSeuil: false, anim: null, manette: null, touches: new Set(), dernier: 0 };

export function dessiner() {
  if (demande) return;
  demande = true;
  requestAnimationFrame(rendre);
}

function camera() {
  if (etat.vue === 'dessus') return camPlan;
  return etat.vue === '3d' ? cam3d : camVisite;
}

export function initVue(elements, actions) {
  hote = elements.hote;
  calque = elements.calque;
  outils = elements.outils;
  surPoignee = actions.deplacer;
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  // les ombres ne servent qu'aux projecteurs d'ambiance : on ne les recalcule qu'en cas de changement
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  hote.prepend(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(FOND);
  hemi = new THREE.HemisphereLight('#ffffff', '#d8d3c9', 2.6);
  scene.add(hemi);
  soleil = new THREE.DirectionalLight('#fff4e2', 1.2);
  soleil.position.set(5, 9, 7);
  retour = new THREE.DirectionalLight('#e8f1ff', 0.2);
  retour.position.set(-7, 4, -3);
  scene.add(soleil, retour);
  terrain = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshLambertMaterial({ color: '#a8b59a' }));
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.y = -0.06;
  scene.add(terrain);

  camPlan = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  camPlan.up.set(0, 0, -1);
  camPlan.position.set(0, 40, 0);
  cam3d = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  cam3d.position.set(8, 12, 14);
  camVisite = new THREE.PerspectiveCamera(66, 1, 0.03, 200);
  camVisite.rotation.order = 'YXZ';

  ctlPlan = new OrbitControls(camPlan, renderer.domElement);
  ctlPlan.enableRotate = false;
  ctlPlan.enableDamping = false;
  ctlPlan.screenSpacePanning = true;
  ctlPlan.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
  ctlPlan.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  ctlPlan.minZoom = 0.4;
  ctlPlan.maxZoom = 8;
  ctl3d = new OrbitControls(cam3d, renderer.domElement);
  ctl3d.enableDamping = false;
  ctl3d.maxPolarAngle = Math.PI * 0.485;
  ctl3d.minDistance = 2;
  ctl3d.maxDistance = 45;
  ctlPlan.addEventListener('change', dessiner);
  ctl3d.addEventListener('change', dessiner);

  creerReflets();
  initVignettes(renderer);
  cadreMeuble = new THREE.Group();
  const accent = new THREE.MeshBasicMaterial({ color: '#b94a26', depthTest: false, transparent: true });
  for (let i = 0; i < 12; i += 1) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), accent);
    b.renderOrder = 9;
    cadreMeuble.add(b);
  }
  cadreMeuble.visible = false;
  scene.add(cadreMeuble);
  for (const cote of COTES) creerPoignee(cote);
  for (const t of TAILLES) creerTaille(t);
  creerTour();
  gestes();
  new ResizeObserver(taille).observe(hote);
  taille();
}

function taille() {
  if (film && film.dim) return; // la vidéo garde sa taille jusqu'au bout
  const l = hote.clientWidth;
  const h = hote.clientHeight;
  if (!l || !h) return;
  renderer.setSize(l, h);
  const demiH = (camPlan.top - camPlan.bottom) / 2;
  camPlan.left = -demiH * (l / h);
  camPlan.right = demiH * (l / h);
  camPlan.updateProjectionMatrix();
  for (const c of [cam3d, camVisite]) {
    c.aspect = l / h;
    c.updateProjectionMatrix();
  }
  // en portrait, on élargit le champ pour garder les murs latéraux
  camVisite.fov = l / h < 1 ? 78 : 66;
  camVisite.updateProjectionMatrix();
  dessiner();
}

/** Reconstruit ce qui a changé après une modification. */
export function reconstruire() {
  const selection = {
    niveau: etat.vue === 'visite' ? -1 : etat.niveau,
    piece: etat.meuble ? null : etat.piece,
    ouverture: etat.onglet === 'plan' ? etat.ouverture : null,
    voile: etat.onglet === 'plan'
  };
  if (transparents.actif && [...transparents.pans].some((k) => Number(k.split('/')[0]) !== etat.niveau)) remettreMurs();
  const cle = JSON.stringify([etat.projet.axes, etat.projet.escaliers, etat.projet.niveaux.map((n) => ({ ...n, meubles: 0 })), selection]);
  if (cle !== empreinte) {
    empreinte = cle;
    if (maison) {
      scene.remove(maison.racine);
      detruire(maison);
    }
    maison = construire(etat.projet, selection);
    maison.racine.traverse((o) => {
      if (!o.isMesh || !o.material.isMeshLambertMaterial) return;
      o.receiveShadow = true;
      o.castShadow = o.userData.ouverture !== undefined && !o.material.transparent;
    });
    poserVantaux();
    scene.add(maison.racine);
    appliquerPans();
  }
  while (mobilier.length < etat.projet.niveaux.length) {
    const g = new THREE.Group();
    mobilier.push(g);
    scene.add(g);
  }
  majMobilier(etat.projet, mobilier);
  const utilises = new Set();
  scene.traverse((o) => {
    if (o.material) utilises.add(o.material);
    if (o.userData.plein) utilises.add(o.userData.plein);
  });
  purger(utilises);
  majEtiquettes();
  visibilites();
  eclairer();
  if (etat.vue === 'visite' && !permis(visite.x, visite.y)) entrer(visite.piece);
  dessiner();
}

/** Projecteurs d'ambiance de la pièce visitée : au plus deux à la fois, avec leurs ombres. */
const projecteurs = [];
const PROJECTEURS_MAX = 2;
function eclairerProjections(nuit, dedans) {
  const liste = nuit ? projections(etat.niveau).filter((q) => dedans(q.p)).sort((a, b) => Math.hypot(a.p.x - visite.x, a.p.z - visite.y) - Math.hypot(b.p.x - visite.x, b.p.z - visite.y)).slice(0, PROJECTEURS_MAX) : [];
  while (projecteurs.length < liste.length) {
    const s = new THREE.SpotLight('#ffffff', 0);
    s.decay = 0;
    s.penumbra = 0.12;
    s.castShadow = true;
    s.shadow.mapSize.set(1024, 1024);
    s.shadow.camera.near = 0.06;
    s.shadow.camera.far = 14;
    s.shadow.bias = -0.0015;
    s.shadow.normalBias = 0.012;
    s.shadow.radius = 3;
    projecteurs.push(s);
    scene.add(s, s.target);
  }
  projecteurs.forEach((s, i) => {
    const q = liste[i];
    s.visible = Boolean(q);
    if (!q) return;
    s.position.copy(q.p);
    s.target.position.copy(q.p).add(q.d);
    s.angle = Math.min(1.3, Math.atan(Math.tan(THREE.MathUtils.degToRad(q.a)) / PART_CERCLE));
    s.map = imageProjetee(q.motif || 'cercle', q.teintes);
    s.intensity = Math.PI * 1.15 * q.f;
    s.target.updateMatrixWorld();
  });
  renderer.shadowMap.needsUpdate = liste.length > 0;
  return liste;
}
/** Point du mur que touche un projecteur. */
const tir = new THREE.Raycaster();
function impact(q) {
  tir.set(q.p, q.d);
  tir.far = 12;
  const h = maison ? tir.intersectObject(maison.niveaux[etat.niveau].tout, true)[0] : null;
  return q.p.clone().addScaledVector(q.d, h ? h.distance : 3);
}
/** Tourne le regard vers le cercle de lumière d'un projecteur. */
export function regarderLumiere(id) {
  const q = projections(etat.niveau).find((v) => v.id === id);
  if (etat.vue !== 'visite' || !q) return;
  const c = impact(q);
  // on recule autant que possible, à peu près dans l'axe de la lumière
  const m = niveauActif().meubles.find((v) => v.id === id);
  const r = net(etat.projet, niveauActif().pieces.find((p) => p.id === m.piece));
  const axe = Math.atan2(q.d.x, q.d.z);
  let mieux = null;
  for (let x = r.x0 + 0.3; x <= r.x1 - 0.3; x += 0.2) {
    for (let y = r.y0 + 0.3; y <= r.y1 - 0.3; y += 0.2) {
      if (!permis(x, y)) continue;
      const a = Math.atan2(c.x - x, c.z - y) - axe;
      const note = Math.hypot(c.x - x, c.z - y) - 1.6 * Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - (Math.hypot(q.p.x - x, q.p.z - y) < 0.5 ? 0.6 : 0);
      if (!mieux || note > mieux.note) mieux = { x, y, note };
    }
  }
  if (mieux) { visite.x = mieux.x; visite.y = mieux.y; }
  const [dx, dy] = [c.x - visite.x, c.z - visite.y];
  visite.cap = Math.atan2(-dx, -dy);
  visite.site = Math.max(-0.6, Math.min(0.6, Math.atan2(c.y - elevation(etat.projet, etat.niveau) - Math.min(YEUX, niveauActif().hauteur - 0.2), Math.max(0.4, Math.hypot(dx, dy)))));
  visite.anim = null;
  dessiner();
}

/** Éclairage de jour, ou ambiance du soir avec les lampes de la pièce visitée. */
function eclairer() {
  const nuit = etat.soir && etat.vue === 'visite';
  hemi.intensity = nuit ? 0.62 : 2.6;
  hemi.color.set(nuit ? '#ffdcb0' : '#ffffff');
  soleil.intensity = nuit ? 0.12 : 1.2;
  retour.intensity = nuit ? 0.1 : 0.2;
  terrain.material.color.set(nuit ? '#39453c' : '#a8b59a');
  if (etat.vue === 'visite') scene.background.set(nuit ? '#27313d' : CIEL);
  let liste = [];
  const chambre = nuit ? niveauActif().pieces.find((p) => p.id === visite.piece) : null;
  const cadreP = chambre ? net(etat.projet, chambre) : null;
  const ambiance = eclairerProjections(nuit, (q) => cadreP && q.x > cadreP.x0 - 0.1 && q.x < cadreP.x1 + 0.1 && q.z > cadreP.y0 - 0.1 && q.z < cadreP.y1 + 0.1);
  const teinte = new THREE.Color('#d8cbe2');
  if (ambiance.length) {
    teinte.lerp(new THREE.Color(ambiance[0].teintes[0]), 0.3);
    // un projecteur est allumé : on tamise le reste, sinon ses couleurs se perdent
    hemi.intensity = 0.4;
    hemi.color.copy(teinte);
    soleil.intensity = 0.04;
    retour.intensity = 0.04;
    scene.background.set('#1a2029');
  }
  if (nuit) {
    const r = cadreP;
    const dist = (l) => Math.hypot(l.x - visite.x, l.z - visite.y);
    const dedans = (l) => r && l.x > r.x0 - 0.1 && l.x < r.x1 + 0.1 && l.z > r.y0 - 0.1 && l.z < r.y1 + 0.1;
    liste = lampes(etat.niveau).sort((a, b) => (dedans(b) - dedans(a)) || dist(a) - dist(b)).slice(0, 6);
    if (r && !ambiance.length && !liste.some(dedans)) {
      liste.unshift({ x: (r.x0 + r.x1) / 2, y: elevation(etat.projet, etat.niveau) + niveauActif().hauteur - 0.25, z: (r.y0 + r.y1) / 2, force: 0.8 });
      liste.length = Math.min(liste.length, 6);
    }
  }
  if (nuit && !ampoules.length) {
    for (let i = 0; i < 6; i += 1) {
      const l = new THREE.PointLight('#ffc98a', 0, 7, 1.5);
      ampoules.push(l);
      scene.add(l);
    }
  }
  // plus il y a de lampes, moins chacune éclaire : la pièce reste lisible
  const dose = 3 / Math.max(0.8, liste.reduce((t, l) => t + l.force, 0)) ** 0.8 * (ambiance.length ? 0.22 : 1);
  // la lumière renvoyée par le mur teinte doucement la pièce
  for (const q of ambiance) {
    const c = impact(q).addScaledVector(q.d, -1.1);
    liste = [{ x: c.x, y: c.y, z: c.z, c: q.teintes[q.motif ? 0 : 1], force: 0.5 * q.f, rebond: true }, ...liste].slice(0, 6);
  }
  ampoules.forEach((l, i) => {
    l.visible = nuit;
    const q = liste[i];
    l.intensity = q ? (q.rebond ? 1 : dose) * q.force : 0;
    l.color.set((q && q.c) || '#ffc98a');
    if (q) l.position.set(q.x, q.y, q.z);
  });
}
export function basculerSoir() {
  etat.soir = !etat.soir;
  eclairer();
  dessiner();
}

function visibilites() {
  if (!maison) return;
  const v = etat.vue;
  maison.niveaux.forEach((g, i) => {
    const actif = i === etat.niveau;
    g.tout.visible = v === 'visite' || (v === '3d' ? i <= etat.niveau : actif);
    g.objets.visible = v === 'visite' || (v === '3d' && i <= etat.niveau);
    g.coiffe.visible = v !== 'visite' && actif;
    g.plan.visible = v === 'dessus' && actif;
    g.enveloppe.visible = v === 'visite' || (v === '3d' && i < etat.niveau);
    for (const f of g.facades) for (const o of f.objets) o.visible = true;
  });
  mobilier.forEach((g, i) => { g.visible = Boolean(film) || i === etat.niveau; });
  // un coffrage de plafond cacherait la cuisine vue d'en haut
  chaqueObjet((o, id) => { o.racine.visible = !o.masque && (v === 'visite' || !o.mod.voileHaut || id === etat.meuble); });
  terrain.visible = v === 'visite';
  scene.background.set(v === 'visite' ? CIEL : FOND);
  ctlPlan.enabled = v === 'dessus' && !glisse;
  ctl3d.enabled = v === '3d' && !glisse;
}

/** Recadre la vue sur la maison entière. */
export function cadrer() {
  const r = emprise(etat.projet, etat.vue === 'dessus' ? etat.niveau : null);
  const cx = (r.x0 + r.x1) / 2;
  const cy = (r.y0 + r.y1) / 2;
  const l = r.x1 - r.x0 + 1.6;
  const p = r.y1 - r.y0 + 1.8;
  const ratio = hote.clientWidth / Math.max(1, hote.clientHeight);
  if (etat.vue === 'dessus') {
    const demiH = Math.max(p / 2, l / 2 / ratio);
    camPlan.top = demiH;
    camPlan.bottom = -demiH;
    camPlan.left = -demiH * ratio;
    camPlan.right = demiH * ratio;
    camPlan.zoom = 1;
    ctlPlan.target.set(cx, 0, cy);
    camPlan.position.set(cx, 40, cy);
    camPlan.updateProjectionMatrix();
    ctlPlan.update();
  } else if (etat.vue === '3d') {
    const y = elevation(etat.projet, etat.niveau) * 0.6 + 0.6;
    const rayon = Math.hypot(l, p) / 2;
    const demiV = THREE.MathUtils.degToRad(cam3d.fov / 2);
    const demiL = Math.atan(Math.tan(demiV) * ratio);
    const dist = (rayon / Math.sin(Math.min(demiV, demiL))) * (etat.niveau ? 0.95 : 0.86);
    ctl3d.target.set(cx, y, cy);
    cam3d.position.set(cx + dist * 0.3, y + dist * 0.76, cy + dist * 0.58);
    ctl3d.update();
  }
  dessiner();
}

export function changerVue() {
  // les portes ne s'ouvrent qu'en visite : on referme tout en la quittant
  if (etat.vue !== 'visite') { fermerPortes(); majMobilier(etat.projet, mobilier); battants.clear(); poserVantaux(); visite.placard = null; }
  remettreMurs();
  reconstruire();
  if (etat.vue === 'visite') entrer(etat.piece || visite.piece);
  else cadrer();
  dessiner();
}

/* ---------- rendu ---------- */
function rendre(temps) {
  demande = false;
  if (!maison) return;
  if (film) { if (!filmer()) return; } else if (etat.vue === 'visite') avancer(temps);
  const c = camera();
  if (etat.vue === '3d') {
    for (const f of maison.niveaux[etat.niveau].facades) {
      const devant = ((f.horiz ? c.position.z : c.position.x) - f.c) * f.dehors > 0;
      for (const o of f.objets) o.visible = !devant;
    }
    // un objet accroché à un mur effacé s'efface avec lui
    chaqueObjet((o) => {
      if (o.niveau !== etat.niveau || o.masque || o.mod.pose !== 'mur') return;
      const a = o.racine.rotation.y;
      const q = o.racine.position;
      o.racine.visible = (c.position.x - q.x) * Math.sin(a) + (c.position.z - q.z) * Math.cos(a) > 0;
    });
  }
  majCadre();
  renderer.render(scene, c);
  if (film) { film.surImage(renderer.domElement, film.image, film.i); dessiner(); return; }
  placerCalque();
}

/* ---------- visite filmée ---------- */
/** Joue une suite d'images. taille : [l, h] de la vidéo, ou null pour remplir l'écran. */
export function lancerFilm(images, cadence, { taille: dim, surImage, surFin }) {
  remettreMurs();
  film = { images, cadence, dim, surImage, surFin, t0: 0, i: 0, image: images[0], niveau: etat.niveau, piece: visite.piece };
  visite.anim = null;
  if (dim) {
    const [l, h] = dim;
    renderer.setPixelRatio(1);
    renderer.setSize(l, h, false);
    const k = Math.min(hote.clientWidth / l, hote.clientHeight / h);
    Object.assign(renderer.domElement.style, { width: `${Math.floor(l * k)}px`, height: `${Math.floor(h * k)}px`, margin: 'auto' });
    camVisite.aspect = l / h;
    camVisite.fov = l < h ? 78 : 66;
    camVisite.updateProjectionMatrix();
  }
  poserVantaux();
  visibilites();
  dessiner();
}
export function arreterFilm(raison = 'arret') {
  if (!film) return;
  const f = film;
  film = null;
  etat.niveau = f.niveau;
  visite.piece = f.piece;
  if (f.dim) {
    renderer.domElement.style.margin = '';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    taille();
  }
  poserVantaux();
  visibilites();
  eclairer();
  f.surFin(raison);
}
/** Place la caméra sur l'image du moment. Renvoie faux quand la visite est finie. */
function filmer() {
  const t = performance.now();
  if (!film.t0) film.t0 = t;
  const p = ((t - film.t0) / 1000) * film.cadence;
  const n = film.images.length;
  if (p >= n - 1) { arreterFilm('fin'); return false; }
  const i = Math.floor(p);
  const [a, b] = [film.images[i], film.images[i + 1]];
  const k = b.coupe ? 0 : p - i;
  const m = (cle) => a[cle] + (b[cle] - a[cle]) * k;
  film.i = i;
  film.image = a;
  camVisite.position.set(m('x'), m('z'), m('y'));
  camVisite.rotation.set(m('site'), m('cap'), 0);
  [visite.x, visite.y] = [a.x, a.y];
  if (a.niveau !== etat.niveau || a.piece !== visite.piece) {
    etat.niveau = a.niveau;
    visite.piece = a.piece;
    visibilites();
    if (etat.soir) eclairer();
  }
  return true;
}

const point = new THREE.Vector3();
function ecran(x, y, z) {
  point.set(x, y, z).project(camera());
  return { x: (point.x + 1) / 2 * hote.clientWidth, y: (1 - point.y) / 2 * hote.clientHeight, devant: point.z < 1 };
}

function majEtiquettes() {
  for (const e of etiquettes.values()) e.remove();
  etiquettes = new Map();
  for (const piece of niveauActif().pieces) {
    const d = document.createElement('div');
    d.className = 'etiquette';
    const nom = document.createElement('strong');
    nom.textContent = piece.nom;
    const surface = document.createElement('span');
    surface.textContent = `${metres.format(dimensions(etat.projet, piece).surface)} m²`;
    d.append(nom, surface);
    d.classList.toggle('choisie', piece.id === etat.piece);
    calque.append(d);
    etiquettes.set(piece.id, d);
  }
}

function placerCalque() {
  const enPlan = etat.vue === 'dessus';
  const meublees = etat.onglet === 'plan' ? new Set() : new Set(niveauActif().meubles.map((m) => m.piece));
  const e = elevation(etat.projet, etat.niveau);
  for (const piece of niveauActif().pieces) {
    const d = etiquettes.get(piece.id);
    if (!d) continue;
    if (etat.vue === 'visite' || piece.type === 'escalier' || meublees.has(piece.id)) { d.hidden = true; continue; }
    const r = net(etat.projet, piece);
    const cx = (r.x0 + r.x1) / 2;
    const cy = (r.y0 + r.y1) / 2;
    const s = ecran(cx, e + 0.05, cy);
    const g = ecran(r.x0, e + 0.05, cy);
    const h = ecran(cx, e + 0.05, r.y0);
    const larg = 2 * Math.hypot(s.x - g.x, s.y - g.y);
    const haut = 2 * Math.hypot(s.x - h.x, s.y - h.y);
    d.hidden = !s.devant || Math.max(larg, haut) < 58 || Math.min(larg, haut) < 22;
    if (d.hidden) continue;
    const debout = enPlan && larg < 70 && haut > larg * 1.4;
    d.classList.toggle('petite', Math.min(larg, haut) < 74 || larg < 100);
    d.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)${debout ? ' rotate(-90deg)' : ''}`;
  }
  placerOutils();
  placerTailles();
  placerTour();
  const piece = enPlan && etat.onglet === 'plan' && !etat.meuble ? pieceActive() : null;
  for (const cote of COTES) {
    const b = poignees[cote];
    b.hidden = !piece;
    if (!piece) continue;
    const l = ligne(etat.projet, piece, cote);
    const m = (l.a0 + l.a1) / 2;
    const s = horizontal(cote) ? ecran(m, e, l.c) : ecran(l.c, e, m);
    b.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`;
  }
}

/* ---------- meuble sélectionné ---------- */
function majCadre() {
  const m = meubleActif();
  cadreMeuble.visible = Boolean(m);
  if (!m) return;
  const o = objetDe(m.id);
  if (!o) return;
  cadreMeuble.position.copy(o.racine.position);
  cadreMeuble.rotation.y = o.racine.rotation.y;
  const [l, p, h] = m.dim;
  const e = etat.vue === 'dessus' ? 0.03 : 0.014;
  const y = etat.vue === 'dessus' ? h + 0.02 : 0.004;
  const [a, b] = [l / 2 + 0.03, p / 2 + 0.03];
  [[0, b, 2 * a + e, e], [0, -b, 2 * a + e, e], [a, 0, e, 2 * b], [-a, 0, e, 2 * b]].forEach(([x, z, w, d], i) => {
    const c = cadreMeuble.children[i];
    c.position.set(x, y, z);
    c.scale.set(w, 0.004, d);
  });
  // depuis les calques, une cage complète montre l'élément même caché derrière un autre
  const cage = etat.onglet === 'calques' && etat.vue !== 'dessus' && !document.getElementById('panneau').hidden;
  for (let i = 4; i < 12; i += 1) cadreMeuble.children[i].visible = cage;
  if (!cage) return;
  [[0, b, 2 * a + e, e], [0, -b, 2 * a + e, e], [a, 0, e, 2 * b], [-a, 0, e, 2 * b]].forEach(([x, z, w, d], i) => {
    cadreMeuble.children[4 + i].position.set(x, h + 0.01, z);
    cadreMeuble.children[4 + i].scale.set(w, 0.008, d);
    cadreMeuble.children[8 + i].position.set(i % 2 ? a : -a, h / 2, i < 2 ? b : -b);
    cadreMeuble.children[8 + i].scale.set(e, h, e);
  });
}

/** En visite, va dans la pièce du meuble et tourne la tête vers lui. */
export function regarder(id) {
  if (etat.vue !== 'visite') return;
  const n = niveauActif();
  const m = n.meubles.find((q) => q.id === id);
  if (!m) return;
  if (visite.placard ? visite.placard !== m.piece : visite.piece !== m.piece) entrer(m.piece);
  if (visite.placard) { dessiner(); return; } // devant un placard, on voit déjà tout
  const p = position(etat.projet, n, m);
  const [dx, dy] = [p.x - visite.x, p.y - visite.y];
  const loin = Math.hypot(dx, dy);
  if (loin > 0.05) visite.cap = Math.atan2(-dx, -dy);
  const y = altitude(etat.projet, n, m) + m.dim[2] / 2;
  visite.site = Math.max(-0.95, Math.min(0.7, Math.atan2(y - Math.min(YEUX, n.hauteur - 0.2), Math.max(loin, 0.4))));
  visite.anim = null;
  dessiner();
}

/** Centre du meuble choisi, à l'écran. */
export function centreMeuble() {
  const m = meubleActif();
  const p = position(etat.projet, niveauActif(), m);
  return ecran(p.x, elevation(etat.projet, etat.niveau) + altitude(etat.projet, niveauActif(), m), p.y);
}

function placerOutils() {
  const m = meubleActif();
  outils.hidden = !m || Boolean(glisse);
  if (outils.hidden) return;
  for (const b of outils.children) if (['m-tourner', 'm-supprimer'].includes(b.id)) b.hidden = Boolean(m.fixe);
  outils.querySelector('#m-ouvrir').hidden = etat.vue !== 'visite' || !nbPortes(m.id);
  const verrou = outils.querySelector('#m-verrou');
  verrou.setAttribute('aria-pressed', String(Boolean(m.fixe)));
  const n = niveauActif();
  const o3 = objetDe(m.id);
  const p = o3 ? { x: o3.racine.position.x, y: o3.racine.position.z } : position(etat.projet, n, m);
  const d = demi(m);
  const e = elevation(etat.projet, etat.niveau) + altitude(etat.projet, n, m);
  let haut = Infinity;
  let bas = -Infinity;
  for (const x of [-d.x, d.x]) for (const y of [-d.y, d.y]) for (const h of [0, m.dim[2]]) {
    const q = ecran(p.x + x, e + h, p.y + y);
    haut = Math.min(haut, q.y);
    bas = Math.max(bas, q.y);
  }
  const c = ecran(p.x, e, p.y);
  if (!c.devant && etat.vue === 'visite') { outils.hidden = true; return; }
  const L = outils.offsetWidth / 2 + 8;
  const x = Math.min(Math.max(c.x, L), hote.clientWidth - L);
  // on laisse la place aux poignées de taille
  const marge = etat.vue === 'visite' ? 40 : 78;
  let y = haut - marge;
  if (y < 40) y = bas + marge < hote.clientHeight - 90 ? bas + marge : 40;
  outils.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
}

/** Redessine un meuble en cours de manipulation, sans rien reconstruire. */
export function bouger(liens = []) {
  const m = meubleActif();
  const n = niveauActif();
  situer(etat.projet, etat.niveau, m);
  for (const l of liens) {
    const q = n.meubles.find((v) => v.id === l.id);
    if (q) situer(etat.projet, etat.niveau, q);
  }
  if (etat.soir && etat.vue === 'visite') eclairer();
  dessiner();
}

/* ---------- taille du meuble choisi, au doigt ---------- */
/** Chaque poignée étire une dimension ; le bord opposé ne bouge pas. */
const TAILLES = [
  { id: 'droite', dim: 0, sens: 1, nom: 'Largeur, côté droit' },
  { id: 'gauche', dim: 0, sens: -1, nom: 'Largeur, côté gauche' },
  { id: 'avant', dim: 1, sens: 1, nom: 'Profondeur' },
  { id: 'haut', dim: 2, sens: 1, nom: 'Hauteur' }
];
const CM = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
/** Repère du meuble : centre, base et direction d'étirement dans la maison. */
function axeTaille(m, t) {
  const n = niveauActif();
  const p = position(etat.projet, n, m);
  const y = elevation(etat.projet, etat.niveau) + altitude(etat.projet, n, m);
  const a = (m.rot * Math.PI) / 180;
  const d = t.dim === 0 ? [Math.cos(a), 0, -Math.sin(a)] : (t.dim === 1 ? [Math.sin(a), 0, Math.cos(a)] : [0, 1, 0]);
  const milieu = etat.vue === 'dessus' ? 0 : m.dim[2] / 2;
  const base = t.dim === 2 ? [p.x, y, p.y] : [p.x, y + milieu, p.y];
  const l = t.dim === 2 ? m.dim[2] : m.dim[t.dim] / 2;
  return { d: d.map((v) => v * t.sens), bout: base.map((v, i) => v + d[i] * t.sens * l) };
}
function placerTailles() {
  const m = meubleActif();
  for (const t of TAILLES) {
    const b = taillers[t.id];
    b.hidden = !m || m.fixe || Boolean(glisse) || etat.vue === 'visite' || (t.dim === 2 && etat.vue === 'dessus') || Boolean(etirer && etirer.t !== t);
    if (b.hidden) continue;
    const { d, bout } = axeTaille(m, t);
    const s = ecran(...bout);
    const q = ecran(...bout.map((v, i) => v + d[i] * 0.1));
    const [dx, dy] = [q.x - s.x, q.y - s.y];
    const l = Math.hypot(dx, dy);
    // vue par la tranche : la poignée ne servirait à rien
    if (!s.devant || l < 1.2) { b.hidden = true; continue; }
    const [x, y] = [s.x + (dx / l) * 26, s.y + (dy / l) * 26];
    b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
  }
}
/* ---------- rotation du meuble choisi, au doigt ---------- */
let tour = null;
let bTour = null;
function placerTour() {
  const m = meubleActif();
  bTour.hidden = !m || m.fixe || Boolean(glisse || etirer) || etat.vue === 'visite' || modele(m.modele).pose === 'mur';
  if (bTour.hidden) return;
  // au coin avant droit, un peu à l'écart
  const p = position(etat.projet, niveauActif(), m);
  const y = elevation(etat.projet, etat.niveau) + altitude(etat.projet, niveauActif(), m);
  const a = (m.rot * Math.PI) / 180;
  const [u, v] = [m.dim[0] / 2, m.dim[1] / 2];
  const c = ecran(p.x, y, p.y);
  const s = ecran(p.x + u * Math.cos(a) + v * Math.sin(a), y, p.y - u * Math.sin(a) + v * Math.cos(a));
  const [dx, dy] = [s.x - c.x, s.y - c.y];
  const l = Math.hypot(dx, dy) || 1;
  const x = Math.min(Math.max(s.x + (dx / l) * 34, 26), hote.clientWidth - 26);
  const z = Math.min(Math.max(s.y + (dy / l) * 34, 26), hote.clientHeight - 26);
  bTour.style.transform = `translate(${x.toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%)`;
}
/** Direction du doigt autour du centre du meuble, sur le sol. */
function directionDoigt(ev) {
  viser(ev);
  const q = pointVise({ modele: meubleActif().modele, piece: null }, tour.base);
  return q ? Math.atan2(q.y - tour.y, q.x - tour.x) : null;
}
function creerTour() {
  bTour = document.createElement('button');
  bTour.type = 'button';
  bTour.id = 'poignee-tour';
  bTour.className = 'poignee tour';
  bTour.hidden = true;
  bTour.setAttribute('aria-label', 'Orienter le meuble');
  calque.append(bTour);
  const finir = (garder) => {
    if (!tour) return;
    const { avant, bouge } = tour;
    tour = null;
    const n = niveauActif();
    const apres = JSON.parse(JSON.stringify(n.meubles));
    n.meubles = JSON.parse(avant);
    if (bouge && garder) modifier(() => { niveauActif().meubles = apres; });
    else { majMobilier(etat.projet, mobilier); dessiner(); }
  };
  bTour.addEventListener('pointerdown', (ev) => {
    const m = meubleActif();
    if (!m || !ev.isPrimary) return;
    ev.preventDefault();
    bTour.setPointerCapture(ev.pointerId);
    const n = niveauActif();
    const p = position(etat.projet, n, m);
    tour = { x: p.x, y: p.y, base: elevation(etat.projet, etat.niveau) + altitude(etat.projet, n, m), rot: m.rot, avant: JSON.stringify(n.meubles), liens: attacher(etat.projet, n, m), bouge: false };
    tour.a = directionDoigt(ev);
  });
  bTour.addEventListener('pointermove', (ev) => {
    if (!tour) return;
    const a = directionDoigt(ev);
    if (a === null || tour.a === null) return;
    const m = meubleActif();
    const rot = aimanterAngle(tour.rot - ((a - tour.a) * 180) / Math.PI);
    if (!tour.bouge && rot === aimanterAngle(tour.rot)) return;
    tour.bouge = true;
    m.rot = rot;
    m.libre = true;
    suivre(etat.projet, niveauActif(), m, tour.liens);
    bouger(tour.liens);
    surTaille(`${modele(m.modele).nom} : ${rot}°`);
  });
  bTour.addEventListener('pointerup', () => finir(true));
  bTour.addEventListener('pointercancel', () => finir(false));
  bTour.addEventListener('keydown', (ev) => {
    const pas = { ArrowLeft: 5, ArrowUp: 5, ArrowRight: -5, ArrowDown: -5 }[ev.key];
    if (!pas || !meubleActif()) return;
    ev.preventDefault();
    const id = etat.meuble;
    modifier((p) => {
      const n = p.niveaux[etat.niveau];
      const m = n.meubles.find((q) => q.id === id);
      const liens = attacher(p, n, m);
      m.rot = (((m.rot + pas) % 360) + 360) % 360;
      m.libre = true;
      suivre(p, n, m, liens);
    }, `${id}-tour`);
  });
}
/** Change une dimension en gardant le bord opposé en place. */
export function changerTaille(projet, n, m, t, valeur) {
  const mod = modele(m.modele);
  const [min, max] = bornesTaille(mod, t.dim);
  let v = Math.min(max, Math.max(min, valeur));
  const p = position(projet, n, m);
  const r = net(projet, n.pieces.find((q) => q.id === m.piece));
  if (t.dim === 2) v = Math.min(v, n.hauteur - 0.02 - (mod.auPlafond || mod.pose === 'plafond' ? 0 : altitude(projet, n, m)));
  v = Math.round(v * 100) / 100;
  const delta = v - m.dim[t.dim];
  m.dim[t.dim] = v;
  if (t.dim === 2) return;
  const a = (m.rot * Math.PI) / 180;
  const d = t.dim === 0 ? [Math.cos(a), -Math.sin(a)] : [Math.sin(a), Math.cos(a)];
  m.x = p.x + (d[0] * t.sens * delta) / 2 - r.x0;
  m.y = p.y + (d[1] * t.sens * delta) / 2 - r.y0;
  const q = position(projet, n, m);
  m.x = Math.round((q.x - r.x0) * 1000) / 1000;
  m.y = Math.round((q.y - r.y0) * 1000) / 1000;
}
function creerTaille(t) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'poignee taille horizontale';
  b.hidden = true;
  b.dataset.taille = t.id;
  b.setAttribute('aria-label', `Changer la taille : ${t.nom.toLowerCase()}`);
  calque.append(b);
  taillers[t.id] = b;
  const finir = (garder) => {
    if (!etirer) return;
    const { avant, bouge } = etirer;
    etirer = null;
    const n = niveauActif();
    const apres = JSON.parse(JSON.stringify(n.meubles));
    n.meubles = JSON.parse(avant);
    if (bouge && garder) modifier(() => { niveauActif().meubles = apres; });
    else { majMobilier(etat.projet, mobilier); dessiner(); }
  };
  b.addEventListener('pointerdown', (ev) => {
    const m = meubleActif();
    if (!m || !ev.isPrimary) return;
    ev.preventDefault();
    b.setPointerCapture(ev.pointerId);
    const { d, bout } = axeTaille(m, t);
    const s = ecran(...bout);
    const q = ecran(...bout.map((v, i) => v + d[i] * 0.1));
    const parMetre = [(q.x - s.x) * 10, (q.y - s.y) * 10];
    const n = niveauActif();
    etirer = { t, x: ev.clientX, y: ev.clientY, parMetre, depart: m.dim[t.dim], modele: JSON.stringify(m), avant: JSON.stringify(n.meubles), liens: attacher(etat.projet, n, m), bouge: false };
  });
  b.addEventListener('pointermove', (ev) => {
    if (!etirer || etirer.t !== t) return;
    const [px, py] = etirer.parMetre;
    const ecart = ((ev.clientX - etirer.x) * px + (ev.clientY - etirer.y) * py) / (px * px + py * py);
    if (!etirer.bouge && Math.abs(ecart) < 0.01) return;
    etirer.bouge = true;
    const n = niveauActif();
    const m = meubleActif();
    Object.assign(m, JSON.parse(etirer.modele));
    changerTaille(etat.projet, n, m, t, etirer.depart + ecart);
    suivre(etat.projet, n, m, etirer.liens);
    majMobilier(etat.projet, mobilier);
    surTaille(`${modele(m.modele).nom} : ${m.dim.map((v) => CM.format(v * 100)).join(' × ')} cm`);
    dessiner();
  });
  b.addEventListener('pointerup', () => finir(true));
  b.addEventListener('pointercancel', () => finir(false));
  b.addEventListener('keydown', (ev) => {
    const pas = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    if (!pas || !meubleActif()) return;
    ev.preventDefault();
    const id = etat.meuble;
    modifier((p) => {
      const n = p.niveaux[etat.niveau];
      const m = n.meubles.find((q) => q.id === id);
      const liens = attacher(p, n, m);
      changerTaille(p, n, m, t, m.dim[t.dim] + pas * 0.05);
      suivre(p, n, m, liens);
    }, `${id}-taille-${t.id}`);
  });
}
let surOuverture = () => {};
/** Prévient quand on touche une porte ou une fenêtre. */
export function ecouterOuverture(fn) { surOuverture = fn; }
/** Ouverture touchée en premier, si elle est bien sur le niveau affiché. */
function ouvertureTouchee(h) {
  const u = h && h.object.userData;
  return u && u.ouverture && u.niveau === etat.niveau ? u.ouverture : null;
}
let surEscalier = () => {};
/** Prévient quand on touche l'escalier. */
export function ecouterEscalier(fn) { surEscalier = fn; }
let surFoyer = () => {};
/** Prévient quand on touche la cheminée. */
export function ecouterFoyer(fn) { surFoyer = fn; }
let surTaille = () => {};
export function ecouterTaille(fn) { surTaille = fn; }

/* ---------- murs transparents, pour un instant ---------- */
function appliquerPans() {
  if (!maison) return;
  for (const m of maison.pans) {
    const oui = transparents.pans.has(m.userData.pan);
    if (oui === Boolean(m.userData.plein)) continue;
    if (oui) {
      m.userData.plein = m.material;
      m.material = m.material.clone();
      Object.assign(m.material, { transparent: true, opacity: 0.12, depthWrite: false });
      m.renderOrder = 3;
    } else {
      m.material.dispose();
      m.material = m.userData.plein;
      m.userData.plein = null;
      m.renderOrder = 0;
    }
  }
  dessiner();
}
export function remettreMurs() {
  clearTimeout(transparents.minuteur);
  if (!transparents.actif) return;
  transparents.actif = false;
  transparents.pans.clear();
  appliquerPans();
  transparents.prevenir('fin');
}
/** Relance le compte à rebours : le mur revient dix secondes après le dernier geste. */
function relancerMurs() {
  if (!transparents.actif) return;
  clearTimeout(transparents.minuteur);
  transparents.minuteur = setTimeout(remettreMurs, DUREE_MUR);
}
export function basculerMurs() {
  if (transparents.actif) { remettreMurs(); return; }
  transparents.actif = true;
  transparents.prevenir('choix');
  relancerMurs();
}
export function ecouterMurs(fn) { transparents.prevenir = fn; }
export const nbTransparents = () => transparents.pans.size;
/** Vrai si le toucher a servi à choisir un mur. */
function toucherMur(ev) {
  if (!transparents.actif) return false;
  const premier = !transparents.pans.size;
  if (!premier && meubleSous(ev)) return false;
  viser(ev);
  const h = rayon.intersectObject(maison.racine, true).find((q) => {
    for (let o = q.object; o; o = o.parent) if (!o.visible) return false;
    return q.object.userData.piece && !q.object.userData.plein;
  });
  const pan = h && h.object.userData.pan;
  if (!pan || Number(pan.split('/')[0]) !== etat.niveau) {
    if (premier) transparents.prevenir('rate');
    return premier;
  }
  transparents.pans.add(pan);
  appliquerPans();
  relancerMurs();
  transparents.prevenir('mur');
  return true;
}

/** Point visé par le doigt : sur le sol, à la hauteur du meuble, ou sur un mur. */
function pointVise(m, base) {
  const { origin: o, direction: d } = rayon.ray;
  if (etat.vue === 'dessus') return { x: o.x, y: o.z, h: null };
  if (modele(m.modele).pose === 'mur') {
    const piece = niveauActif().pieces.find((p) => p.id === m.piece);
    let choix = null;
    for (const cote of COTES) {
      const l = ligne(etat.projet, piece, cote);
      const s = cote === 'N' || cote === 'O' ? 1 : -1;
      const c = l.c + s * DEMI;
      const h = horizontal(cote);
      const [dn, on] = h ? [d.z, o.z] : [d.x, o.x];
      if (dn * s >= -0.0001) continue;
      const t = (c - on) / dn;
      const a = h ? o.x + d.x * t : o.z + d.z * t;
      if (t < 0 || a < l.a0 || a > l.a1) continue;
      if (!choix || t < choix.t) choix = { t, x: h ? a : c, y: h ? c : a, h: o.y + d.y * t - elevation(etat.projet, etat.niveau) };
    }
    return choix;
  }
  const t = (base - o.y) / d.y;
  if (!(t > 0) || t > 60) return null;
  return { x: o.x + d.x * t, y: o.z + d.z * t, h: null };
}

/* ---------- portes et tiroirs, en visite ---------- */
let portesTemps = 0;
function animerPortes(temps) {
  const dt = Math.min(0.05, (temps - portesTemps) / 1000 || 0.016);
  portesTemps = temps;
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pas = calme ? 1 : dt / 0.55;
  const suite = [avancerPortes(pas), avancerVantaux(pas)].some(Boolean);
  majMobilier(etat.projet, mobilier);
  visibilites();
  if (etat.soir) eclairer();
  dessiner();
  if (suite) requestAnimationFrame(animerPortes);
  else portesTemps = 0;
}
function lancerPortes() {
  if (!portesTemps) { portesTemps = performance.now(); requestAnimationFrame(animerPortes); }
}
/* Portes des placards de la maison : « placard/vantail » → { k: degré, but: 0 ou 1 }. */
const battants = new Map();
function poserVantaux() {
  if (!maison) return;
  for (const v of maison.vantaux) {
    const q = battants.get(`${v.id}/${v.i}`);
    const k = q ? q.k * q.k * (3 - 2 * q.k) : (v.porte && film ? 1 : v.repos || 0);
    if (v.axe) v.g.position[v.axe] = v.depart + v.course * k;
    else v.g.rotation.y = v.base + v.angle * k;
    if (v.second) v.second.rotation.y = v.angle2 * k;
  }
}
function avancerVantaux(pas) {
  if (!battants.size) return false;
  let bouge = false;
  const repos = new Map(maison.vantaux.map((v) => [`${v.id}/${v.i}`, v.repos || 0]));
  for (const [cle, q] of battants) {
    q.k = q.but ? Math.min(1, q.k + pas) : Math.max(0, q.k - pas);
    if (q.k !== q.but) bouge = true;
    else if (q.but === (repos.get(cle) || 0)) battants.delete(cle);
  }
  poserVantaux();
  return bouge;
}
/** Ferme ou ouvre des portes entre les pièces, dans toutes les vues. Ce choix est enregistré avec le projet. */
export function fermerPiece(ids, fermer) {
  const liste = new Set([ids].flat());
  for (const v of maison.vantaux) {
    if (!liste.has(v.id)) continue;
    const cle = `${v.id}/${v.i}`;
    battants.set(cle, { k: battants.has(cle) ? battants.get(cle).k : v.repos, but: fermer ? 0 : 1 });
  }
  modifier((p) => { for (const n of p.niveaux) for (const o of n.ouvertures) if (liste.has(o.id)) { if (fermer) o.fermee = true; else delete o.fermee; } });
  lancerPortes();
}
let surPorte = () => {};
/** Prévient quand on vient de manœuvrer une porte ou un placard du doigt. */
export function ecouterPorte(fn) { surPorte = fn; }
export const placardOuvert = (id) => maison.vantaux.some((v) => v.id === id && battants.has(`${id}/${v.i}`) && battants.get(`${id}/${v.i}`).but === 1);
/** Ouvre ou ferme les portes d'un placard : une seule (i) ou toutes. */
export function ouvrirPlacard(id, i = null, oui = null) {
  if (etat.vue !== 'visite') return;
  const liste = maison.vantaux.filter((v) => v.id === id);
  const but = oui === null ? (i === null ? !placardOuvert(id) : !(battants.has(`${id}/${i}`) && battants.get(`${id}/${i}`).but)) : oui;
  for (const v of liste) {
    const cle = `${id}/${v.i}`;
    const k = battants.has(cle) ? battants.get(cle).k : 0;
    // des portes coulissantes ne s'ouvrent qu'une à la fois
    const glisse2 = v.systeme === 'coulissant';
    if (i === null ? !(glisse2 && but && v.i % 2) : v.i === i) battants.set(cle, { k, but: but ? 1 : 0 });
    else if (glisse2 && but && k) battants.set(cle, { k, but: 0 });
  }
  lancerPortes();
  prevenir('panneau');
}
/** Ouvre ou ferme : une porte (i), tout le meuble, ou une liste de meubles. */
export function ouvrir(ids, i = null, oui = null) {
  if (etat.vue !== 'visite') return;
  for (const id of [ids].flat()) actionner(id, i, oui);
  lancerPortes();
  prevenir('panneau');
}
/** Numéro de la porte touchée, s'il y en a une sous le doigt. */
function porteSous(ev, id) {
  if (etat.vue !== 'visite' || !nbPortes(id)) return null;
  viser(ev);
  const h = rayon.intersectObject(objetDe(id).racine, true).find((q) => q.object.visible && q.object.material.depthWrite !== false);
  const i = h && h.object.userData.mobiles ? h.object.userData.mobiles[h.faceIndex] : -1;
  return i >= 0 ? i : null;
}

function meubleSous(ev) {
  viser(ev);
  const n = niveauActif();
  if (etat.vue === 'dessus') {
    const { x, z } = rayon.ray.origin;
    let choix = null;
    for (const m of n.meubles) {
      if (m.masque) continue;
      const p = position(etat.projet, n, m);
      const a = (m.rot * Math.PI) / 180;
      const [dx, dy] = [x - p.x, z - p.y];
      const u = Math.abs(dx * Math.cos(a) - dy * Math.sin(a));
      const v = Math.abs(dx * Math.sin(a) + dy * Math.cos(a));
      const [l, q] = [Math.max(m.dim[0] / 2, 0.13), Math.max(m.dim[1] / 2, 0.13)];
      if (u > l || v > q) continue;
      const mod = modele(m.modele);
      const note = (mod.tapis ? 100 : 0) - (m.sur ? 20 : 0) + (m.id === etat.meuble ? -50 : 0) + l * q;
      if (!choix || note < choix.note) choix = { note, id: m.id };
    }
    return choix ? choix.id : null;
  }
  const h = rayon.intersectObjects([mobilier[etat.niveau], maison.racine], true).find((q) => {
    for (let o = q.object; o; o = o.parent) if (!o.visible) return false;
    return !q.object.material.transparent || q.object.userData.meuble === etat.meuble;
  });
  return h ? h.object.userData.meuble || null : null;
}

function debutGlisse(ev) {
  const m = meubleActif();
  if (!m || m.fixe || ev.target !== renderer.domElement || !ev.isPrimary) return;
  // le meuble déjà choisi reste saisissable même derrière une cloison
  const vise = meubleSous(ev) === m.id || (etat.vue === '3d' && rayon.intersectObject(objetDe(m.id).racine, true).length > 0);
  if (!vise) return;
  const n = niveauActif();
  const p = position(etat.projet, n, m);
  const z = altitude(etat.projet, n, m);
  const base = elevation(etat.projet, etat.niveau) + z;
  const v = pointVise(m, base);
  if (!v) return;
  glisse = {
    doigt: ev.pointerId, base, avant: JSON.stringify(n.meubles), liens: attacher(etat.projet, n, m),
    dx: p.x - v.x, dy: p.y - v.y, dz: v.h === null ? 0 : z - v.h, x: ev.clientX, y: ev.clientY, bouge: false
  };
  ctlPlan.enabled = false;
  ctl3d.enabled = false;
  renderer.domElement.setPointerCapture(ev.pointerId);
}
function suiteGlisse(ev) {
  if (!glisse || ev.pointerId !== glisse.doigt) return;
  if (!glisse.bouge && Math.hypot(ev.clientX - glisse.x, ev.clientY - glisse.y) < 6) return;
  glisse.bouge = true;
  viser(ev);
  const m = meubleActif();
  const n = niveauActif();
  const v = pointVise(m, glisse.base);
  if (!v) return;
  const mod = modele(m.modele);
  if (v.h !== null) {
    amener(etat.projet, n, m, v.x, v.y);
    if (!mod.auPlafond && !mod.sol) m.z = Math.max(0, Math.round((v.h + glisse.dz) * 50) / 50);
  } else amener(etat.projet, n, m, v.x + glisse.dx, v.y + glisse.dy);
  suivre(etat.projet, n, m, glisse.liens);
  bouger(glisse.liens);
}
function finGlisse(ev) {
  if (!glisse || ev.pointerId !== glisse.doigt) return;
  const { bouge, avant } = glisse;
  glisse = null;
  visibilites();
  if (bouge) {
    // on remet l'état d'avant, puis on enregistre le résultat comme une seule étape
    const n = niveauActif();
    const apres = JSON.parse(JSON.stringify(n.meubles));
    n.meubles = JSON.parse(avant);
    modifier(() => { niveauActif().meubles = apres; });
  } else if (ev.type === 'pointerup' && etat.vue === 'visite') {
    const porte = porteSous(ev, etat.meuble);
    if (porte !== null) ouvrir(etat.meuble, porte);
  }
  dessiner();
}

/* ---------- poignées de murs ---------- */
function creerPoignee(cote) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `poignee ${horizontal(cote) ? 'verticale' : 'horizontale'}`;
  b.hidden = true;
  b.setAttribute('aria-label', `Déplacer le mur du ${{ N: 'haut', S: 'bas' }[cote] || `côté ${cote === 'E' ? 'droit' : 'gauche'}`}`);
  calque.append(b);
  poignees[cote] = b;
  let depart = null;
  b.addEventListener('pointerdown', (ev) => {
    const piece = pieceActive();
    if (!piece) return;
    b.setPointerCapture(ev.pointerId);
    const parPixel = (camPlan.top - camPlan.bottom) / camPlan.zoom / hote.clientHeight;
    depart = { x: ev.clientX, y: ev.clientY, c: ligne(etat.projet, piece, cote).c, parPixel };
    ev.preventDefault();
  });
  b.addEventListener('pointermove', (ev) => {
    if (!depart) return;
    const d = (horizontal(cote) ? ev.clientY - depart.y : ev.clientX - depart.x) * depart.parPixel;
    surPoignee(cote, depart.c, Math.round(d * 20) / 20, false);
  });
  const fin = () => {
    if (depart) surPoignee(cote, depart.c, 0, true);
    depart = null;
  };
  b.addEventListener('pointerup', fin);
  b.addEventListener('pointercancel', fin);
  b.addEventListener('keydown', (ev) => {
    const pas = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[ev.key];
    const piece = pieceActive();
    if (!pas || !piece) return;
    ev.preventDefault();
    surPoignee(cote, ligne(etat.projet, piece, cote).c, pas * 0.05, false);
  });
}

/* ---------- gestes ---------- */
const rayon = new THREE.Raycaster();
function viser(ev) {
  const b = renderer.domElement.getBoundingClientRect();
  rayon.setFromCamera(new THREE.Vector2(((ev.clientX - b.left) / b.width) * 2 - 1, 1 - ((ev.clientY - b.top) / b.height) * 2), camera());
}

function toucher(ev) {
  if (toucherMur(ev)) return;
  const id = meubleSous(ev);
  if (id) {
    const m = niveauActif().meubles.find((q) => q.id === id);
    const porte = porteSous(ev, id);
    if (etat.meuble !== id) choisir(m.piece, null, id);
    if (porte !== null) ouvrir(id, porte);
    return;
  }
  if (etat.vue === 'dessus') {
    const { x, z } = rayon.ray.origin;
    const n = niveauActif();
    const feu = n.objets.find((o) => {
      const q = foyer(etat.projet, n, o);
      const [a, p] = q.horiz ? [x, (z - q.d) * q.s] : [z, (x - q.d) * q.s];
      return p > 0 && p < 0.82 && a > Math.min(q.A(0), q.A(1.9)) && a < Math.max(q.A(0), q.A(1.9));
    });
    if (feu && etat.onglet !== 'plan') { surFoyer(feu.piece); return; }
    const ouv = n.ouvertures.find((o) => {
      const t = resoudre(etat.projet, n, o);
      if (!t || (etat.onglet === 'plan' && etat.piece !== t.piece.id && !(t.voisin && t.voisin.id === etat.piece))) return false;
      const [a, d] = t.horiz ? [x, z] : [z, x];
      return a > t.a0 - 0.05 && a < t.a1 + 0.05 && Math.abs(d - t.c) < 0.22;
    });
    if (ouv && etat.onglet === 'plan') { choisir(etat.piece, ouv.id); return; }
    if (ouv && etat.onglet === 'finitions') { surOuverture(ouv.id); return; }
    const p = n.pieces.find((q) => {
      const r = net(etat.projet, q);
      return x > r.x0 - DEMI && x < r.x1 + DEMI && z > r.y0 - DEMI && z < r.y1 + DEMI;
    });
    choisir(p ? p.id : null);
    return;
  }
  const touches = rayon.intersectObject(maison.racine, true).filter((h) => h.object.visible && h.object.parent.visible && !h.object.userData.plein);
  if (etat.vue === '3d') {
    const porte = ouvertureTouchee(touches.find((q) => q.object.userData.piece || q.object.userData.ouverture || q.object.userData.escalier));
    const marche = touches.find((q) => q.object.userData.piece || q.object.userData.ouverture || q.object.userData.escalier);
    if (marche && marche.object.userData.escalier) { surEscalier(marche.object.userData.escalier); return; }
    if (porte) { surOuverture(porte); return; }
    const h = touches.find((q) => q.object.userData.piece);
    if (h && h.object.userData.cheminee) { surFoyer(h.object.userData.piece); return; }
    const id = h && h.object.userData.piece;
    choisir(niveauActif().pieces.some((p) => p.id === id) ? id : null);
    return;
  }
  if (etat.meuble) choisir(null);
  const h = touches[0];
  if (h && h.object.userData.cheminee) { surFoyer(h.object.userData.piece); return; }
  if (h && h.object.userData.escalier) { surEscalier(h.object.userData.escalier); return; }
  if (ouvertureTouchee(h) && (h.object.userData.vantail !== undefined || h.object.userData.porte)) {
    const { ouverture, vantail, porte } = h.object.userData;
    if (porte) fermerPiece(ouverture, !niveauActif().ouvertures.find((o) => o.id === ouverture).fermee);
    else ouvrirPlacard(ouverture, vantail);
    surPorte(ouverture);
    return;
  }
  if (ouvertureTouchee(h)) { surOuverture(h.object.userData.ouverture); return; }
  if (h && h.object.userData.sol && h.object.userData.niveau === etat.niveau && permis(h.point.x, h.point.z)) {
    visite.anim = { x0: visite.x, y0: visite.y, x1: h.point.x, y1: h.point.z, t0: performance.now(), duree: 650 };
    dessiner();
  }
}

function gestes() {
  const el = renderer.domElement;
  const doigts = new Map();
  let tape = null;
  // le meuble choisi passe avant la caméra
  hote.addEventListener('pointerdown', (ev) => { if (film && ev.target === el) ev.stopPropagation(); else debutGlisse(ev); }, true);
  hote.addEventListener('pointermove', suiteGlisse, true);
  hote.addEventListener('pointerup', finGlisse, true);
  hote.addEventListener('pointercancel', finGlisse, true);
  for (const nom of ['pointerdown', 'pointermove', 'pointerup']) hote.addEventListener(nom, relancerMurs, true);
  el.addEventListener('pointerdown', (ev) => {
    if (glisse) return;
    doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    tape = doigts.size === 1 ? { x: ev.clientX, y: ev.clientY, t: performance.now() } : null;
    if (etat.vue === 'visite') el.setPointerCapture(ev.pointerId);
  });
  el.addEventListener('pointermove', (ev) => {
    const d = doigts.get(ev.pointerId);
    if (!d) return;
    if (tape && Math.hypot(ev.clientX - tape.x, ev.clientY - tape.y) > 9) tape = null;
    if (etat.vue === 'visite' && doigts.size === 1 && !tape) {
      const k = THREE.MathUtils.degToRad(camVisite.fov) / hote.clientHeight;
      visite.cap += (ev.clientX - d.x) * k * 1.15;
      visite.site = Math.max(-1.35, Math.min(1.35, visite.site + (ev.clientY - d.y) * k * 1.15));
      dessiner();
    }
    d.x = ev.clientX;
    d.y = ev.clientY;
  });
  const lacher = (ev) => {
    doigts.delete(ev.pointerId);
    if (ev.type === 'pointerup' && tape && performance.now() - tape.t < 450) toucher(ev);
    tape = null;
  };
  el.addEventListener('pointerup', lacher);
  el.addEventListener('pointercancel', lacher);
  el.addEventListener('contextmenu', (ev) => ev.preventDefault());

  const noms = { ArrowUp: 'av', z: 'av', w: 'av', ArrowDown: 'ar', s: 'ar', ArrowLeft: 'tg', ArrowRight: 'td', q: 'g', a: 'g', d: 'd' };
  window.addEventListener('keydown', (ev) => {
    if (etat.vue !== 'visite' || ev.metaKey || ev.ctrlKey || ev.target.closest('input, select, button, dialog')) return;
    if (noms[ev.key]) { visite.touches.add(noms[ev.key]); ev.preventDefault(); dessiner(); }
  });
  window.addEventListener('keyup', (ev) => { if (noms[ev.key]) visite.touches.delete(noms[ev.key]); });
  window.addEventListener('blur', () => visite.touches.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) arreterFilm('cache'); });
}

/* ---------- visite ---------- */
export function piecesVisitables() {
  return niveauActif().pieces.filter((p) => p.type !== 'escalier' && p.type !== 'placard');
}

function permis(x, y) {
  const n = niveauActif();
  // on ne tombe pas dans l'escalier
  if (tremies(etat.projet, etat.niveau).some((t) => x > t.x0 - 0.12 && x < t.x1 + 0.12 && y > t.y0 - 0.12 && y < t.y1 + 0.12)) return false;
  for (const p of piecesVisitables()) {
    const r = net(etat.projet, p);
    if (x > r.x0 + RAYON && x < r.x1 - RAYON && y > r.y0 + RAYON && y < r.y1 - RAYON) return true;
  }
  return n.ouvertures.some((o) => {
    if (!['porte', 'passage', 'arche'].includes(o.type) || o.fermee) return false;
    const t = resoudre(etat.projet, n, o);
    if (!t || !t.voisin || t.voisin.type === 'escalier' || t.piece.type === 'escalier') return false;
    const [a, d] = t.horiz ? [x, y] : [y, x];
    return a > t.a0 + 0.12 && a < t.a1 - 0.12 && Math.abs(d - t.c) < RAYON + DEMI + 0.05;
  });
}

/** Placards qu'on peut ouvrir depuis une pièce, avec la porte qui y mène. */
function acces(piece) {
  const n = niveauActif();
  return n.ouvertures.map((o) => resoudre(etat.projet, n, o)).find((t) => t && ['placard', 'porte', 'passage', 'arche'].includes(t.ouverture.type)
    && ((t.piece === piece && t.voisin) || t.voisin === piece)) || null;
}
export function placardsVisitables() {
  return niveauActif().pieces.filter((p) => ['placard', 'escalier'].includes(p.type) && acces(p));
}
/** Se place devant un placard, face à lui, et l'ouvre. */
function entrerPlacard(piece) {
  const t = acces(piece);
  if (!t) return false;
  const devant = t.piece === piece ? t.voisin : t.piece;
  const s = t.piece === piece ? -t.vers : t.vers;
  const a = (t.a0 + t.a1) / 2;
  let [x, y] = [0, 0];
  for (let recul = 1.75; recul > 0.4; recul -= 0.1) {
    [x, y] = t.horiz ? [a, t.c + s * recul] : [t.c + s * recul, a];
    if (permis(x, y)) break;
  }
  const marches = piece.type === 'escalier' ? (etat.projet.escaliers.some((q) => q.haut === piece.id) ? -0.72 : 0.02) : -0.2;
  Object.assign(visite, { x, y, cap: t.horiz ? Math.atan2(0, s) : Math.atan2(s, 0), site: marches, anim: null, surSeuil: false, placard: piece.id });
  signalerPiece(devant.id);
  if (etat.meuble === null) etat.piece = piece.id;
  if (t.ouverture.type === 'placard') ouvrirPlacard(t.ouverture.id, null, true);
  if (etat.soir) eclairer();
  dessiner();
  return true;
}

/** Place le visiteur dans une pièce, dos au coin, tourné vers le centre. */
export function entrer(id) {
  const reduit = niveauActif().pieces.find((p) => p.id === id && ['placard', 'escalier'].includes(p.type));
  if (reduit && entrerPlacard(reduit)) return;
  visite.placard = null;
  const liste = piecesVisitables();
  const piece = liste.find((p) => p.id === id) || liste[0];
  if (!piece) return;
  const r = net(etat.projet, piece);
  const cx = (r.x0 + r.x1) / 2;
  const cy = (r.y0 + r.y1) / 2;
  const mx = Math.min(0.45, (r.x1 - r.x0) / 2 - 0.02);
  const my = Math.min(0.45, (r.y1 - r.y0) / 2 - 0.02);
  // on choisit le coin d'où l'on voit le plus de fenêtres
  const n = niveauActif();
  const vues = n.ouvertures.map((o) => resoudre(etat.projet, n, o))
    .filter((t) => t && t.piece === piece && !t.voisin)
    .map((t) => (t.horiz ? [(t.a0 + t.a1) / 2, t.c] : [t.c, (t.a0 + t.a1) / 2]));
  // portes ouvertes qui empiètent dans la pièce
  const battants = n.ouvertures.map((o) => resoudre(etat.projet, n, o))
    .filter((t) => t && t.ouverture.type === 'porte' && !t.ouverture.fermee && !['coulissant', 'galandage'].includes(t.ouverture.systeme) && (t.ouverture.sens === 'voisin' ? t.voisin : t.piece) === piece)
    .map((t) => {
      const a = t.ouverture.gonds === 'fin' ? t.a1 : t.a0;
      const vers = t.ouverture.sens === 'voisin' ? -t.vers : t.vers;
      return t.horiz ? [a, t.c + vers * 0.4] : [t.c + vers * 0.4, a];
    });
  let choix = null;
  // petite pièce : on se place dans l'embrasure de la porte
  if ((r.x1 - r.x0) * (r.y1 - r.y0) < 2.6) {
    const t = n.ouvertures.map((o) => resoudre(etat.projet, n, o))
      .find((q) => q && q.voisin && (q.piece === piece || q.voisin === piece) && ['porte', 'passage', 'arche'].includes(q.ouverture.type));
    if (t) {
      const a = (t.a0 + t.a1) / 2;
      // porte fermée : on reste à l'intérieur, dos à elle
      const recul = t.c + 0.25 * Math.sign(t.c - (t.horiz ? cy : cx)) * (t.ouverture.fermee ? -1 : 1);
      choix = { x: t.horiz ? a : recul, y: t.horiz ? recul : a, note: Infinity };
    }
  }
  // pièce étroite : on se met au bout le plus dégagé, dans l'axe
  const [lx0, ly0] = [r.x1 - r.x0, r.y1 - r.y0];
  if (!choix && Math.min(lx0, ly0) < 1.3 && Math.max(lx0, ly0) > 2 * Math.min(lx0, ly0) && piece.type !== 'couloir') {
    const bouts = lx0 > ly0 ? [[r.x0 + 0.25, cy], [r.x1 - 0.25, cy]] : [[cx, r.y0 + 0.25], [cx, r.y1 - 0.25]];
    const degage = ([x, y]) => Math.min(9, ...battants.map((v) => Math.hypot(v[0] - x, v[1] - y)));
    const [x, y] = bouts.reduce((p, q) => (degage(q) > degage(p) ? q : p));
    choix = { x, y, note: 1e6 };
  }
  // on évite aussi de démarrer dans un meuble
  const gros = n.meubles.filter((m) => m.piece === piece.id && ['sol', 'mur'].includes(modele(m.modele).pose) && !modele(m.modele).tapis && m.dim[2] > 0.3)
    .map((m) => ({ p: position(etat.projet, n, m), d: demi(m), haut: altitude(etat.projet, n, m) + m.dim[2] }));
  const lx = [r.x0 + mx, r.x1 - mx];
  const ly = [r.y0 + my, r.y1 - my];
  if (gros.length) { lx.push(cx, r.x0 + mx * 1.9, r.x1 - mx * 1.9); ly.push(cy, r.y0 + my * 1.9, r.y1 - my * 1.9); }
  for (const x of lx) {
    for (const y of ly) {
      let note = 0;
      for (const o of gros) if (Math.abs(x - o.p.x) < o.d.x + 0.25 && Math.abs(y - o.p.y) < o.d.y + 0.25) note -= o.haut > 1.2 ? 9 : 2.5;
      for (const v of vues) note += Math.hypot(v[0] - x, v[1] - y);
      for (const v of battants) if (Math.hypot(v[0] - x, v[1] - y) < 0.95) note -= 1.5;
      if (!choix || note > choix.note + 0.01) choix = { x, y, note };
    }
  }
  visite.x = choix.x;
  visite.y = choix.y;
  const dx = cx - choix.x;
  const dy = cy - choix.y;
  visite.cap = Math.hypot(dx, dy) < 0.05 ? 0 : Math.atan2(-dx, -dy);
  visite.site = choix.note === Infinity ? -0.45 : -0.1;
  visite.anim = null;
  visite.surSeuil = true;
  signalerPiece(piece.id);
  if (etat.soir) eclairer();
  dessiner();
}

let surPiece = () => {};
export function ecouterPiece(fn) { surPiece = fn; }
/** Charge d'affichage de la dernière image, utile pour surveiller la fluidité. */
export function mesure() { return { ...renderer.info.render }; }
export function pieceVisitee() { return visite.piece; }
function signalerPiece(id) {
  if (id === visite.piece) return;
  visite.piece = id;
  if (etat.soir) eclairer();
  surPiece(id);
}

export function manette(x, y) {
  visite.manette = x || y ? { x, y } : null;
  dessiner();
}

function avancer(temps) {
  const dt = Math.min(0.05, (temps - visite.dernier) / 1000 || 0.016);
  visite.dernier = temps;
  let suite = false;
  const k = visite.touches;
  let av = (k.has('av') ? 1 : 0) - (k.has('ar') ? 1 : 0);
  let lat = (k.has('d') ? 1 : 0) - (k.has('g') ? 1 : 0);
  const tour = (k.has('tg') ? 1 : 0) - (k.has('td') ? 1 : 0);
  if (visite.manette) { av -= visite.manette.y; lat += visite.manette.x; }
  if (tour) { visite.cap += tour * dt * 1.7; suite = true; }
  if (av || lat) {
    visite.anim = null;
    const v = 1.5 * dt;
    const s = Math.sin(visite.cap);
    const c = Math.cos(visite.cap);
    const dx = (-s * av + c * lat) * v;
    const dy = (-c * av - s * lat) * v;
    if (permis(visite.x + dx, visite.y + dy)) { visite.x += dx; visite.y += dy; }
    else if (permis(visite.x + dx, visite.y)) visite.x += dx;
    else if (permis(visite.x, visite.y + dy)) visite.y += dy;
    suite = true;
  }
  if (visite.anim) {
    const a = visite.anim;
    const t = Math.min(1, (performance.now() - a.t0) / a.duree);
    const q = t * t * (3 - 2 * t);
    visite.x = a.x0 + (a.x1 - a.x0) * q;
    visite.y = a.y0 + (a.y1 - a.y0) * q;
    if (t >= 1) visite.anim = null;
    suite = true;
  }
  const H = niveauActif().hauteur;
  camVisite.position.set(visite.x, elevation(etat.projet, etat.niveau) + Math.min(YEUX, H - 0.2), visite.y);
  camVisite.rotation.set(visite.site, visite.cap, 0);
  const ici = piecesVisitables().find((p) => {
    const r = net(etat.projet, p);
    return visite.x > r.x0 && visite.x < r.x1 && visite.y > r.y0 && visite.y < r.y1;
  });
  // à l'arrivée dans une petite pièce on est encore sur le seuil : on attend le premier pas
  if (suite) visite.surSeuil = false;
  if (ici && !visite.surSeuil) signalerPiece(ici.id);
  if (suite) dessiner();
}

/* ---------- image ---------- */
export function capturer(largeurMax = 0) {
  cadreMeuble.scale.setScalar(0);
  rendre(performance.now());
  cadreMeuble.scale.setScalar(1);
  dessiner();
  const src = renderer.domElement;
  const k = largeurMax ? Math.min(1, largeurMax / src.width) : 1;
  const c = document.createElement('canvas');
  c.width = Math.round(src.width * k);
  c.height = Math.round(src.height * k);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0, c.width, c.height);
  if (largeurMax) return c;
  const r = src.width / hote.clientWidth;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const base = hote.getBoundingClientRect();
  for (const d of etiquettes.values()) {
    if (d.hidden) continue;
    const b = d.getBoundingClientRect();
    const petit = d.classList.contains('petite');
    g.save();
    g.translate((b.left + b.width / 2 - base.left) * r, (b.top + b.height / 2 - base.top) * r);
    if (d.style.transform.includes('rotate')) g.rotate(-Math.PI / 2);
    g.fillStyle = '#16302d';
    g.font = `600 ${(petit ? 12 : 15) * r}px "Bricolage Grotesque", sans-serif`;
    g.fillText(d.firstChild.textContent, 0, -8 * r);
    g.font = `400 ${(petit ? 11 : 13) * r}px "Bricolage Grotesque", sans-serif`;
    g.fillText(d.lastChild.textContent, 0, 9 * r);
    g.restore();
  }
  return c;
}
