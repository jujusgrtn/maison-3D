/* Affichage : caméras, gestes, visite à pied, étiquettes et capture d'image. */
import * as THREE from '../vendor/three/three.min.js';
import { OrbitControls } from '../vendor/three/three.min.js';
import { COTES, DEMI, dimensions, elevation, horizontal, ligne, net, resoudre } from './plan.js';
import { construire, detruire, emprise } from './scene.js';
import { choisir, etat, niveauActif, pieceActive } from './etat.js';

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
  surPoignee = actions.deplacer;
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  hote.prepend(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(FOND);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d8d3c9', 2.6));
  const soleil = new THREE.DirectionalLight('#fff4e2', 1.2);
  soleil.position.set(5, 9, 7);
  const retour = new THREE.DirectionalLight('#e8f1ff', 0.2);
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

  for (const cote of COTES) creerPoignee(cote);
  gestes();
  new ResizeObserver(taille).observe(hote);
  taille();
}

function taille() {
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

/** Reconstruit la maison après une modification. */
export function reconstruire() {
  if (maison) {
    scene.remove(maison.racine);
    detruire(maison);
  }
  maison = construire(etat.projet, etat);
  scene.add(maison.racine);
  majEtiquettes();
  visibilites();
  if (etat.vue === 'visite' && !permis(visite.x, visite.y)) entrer(visite.piece);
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
  terrain.visible = v === 'visite';
  scene.background.set(v === 'visite' ? CIEL : FOND);
  ctlPlan.enabled = v === 'dessus';
  ctl3d.enabled = v === '3d';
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
  visibilites();
  if (etat.vue === 'visite') entrer(etat.piece || visite.piece);
  else cadrer();
  dessiner();
}

/* ---------- rendu ---------- */
function rendre(temps) {
  demande = false;
  if (!maison) return;
  if (etat.vue === 'visite') avancer(temps);
  const c = camera();
  if (etat.vue === '3d') {
    for (const f of maison.niveaux[etat.niveau].facades) {
      const devant = ((f.horiz ? c.position.z : c.position.x) - f.c) * f.dehors > 0;
      for (const o of f.objets) o.visible = !devant;
    }
  }
  renderer.render(scene, c);
  placerCalque();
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
  const e = elevation(etat.projet, etat.niveau);
  for (const piece of niveauActif().pieces) {
    const d = etiquettes.get(piece.id);
    if (!d) continue;
    if (etat.vue === 'visite' || piece.type === 'escalier') { d.hidden = true; continue; }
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
  const piece = enPlan ? pieceActive() : null;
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
  viser(ev);
  if (etat.vue === 'dessus') {
    const { x, z } = rayon.ray.origin;
    const n = niveauActif();
    const ouv = n.ouvertures.find((o) => {
      const t = resoudre(etat.projet, n, o);
      if (!t || (etat.piece !== t.piece.id && !(t.voisin && t.voisin.id === etat.piece))) return false;
      const [a, d] = t.horiz ? [x, z] : [z, x];
      return a > t.a0 - 0.05 && a < t.a1 + 0.05 && Math.abs(d - t.c) < 0.22;
    });
    if (ouv) { choisir(etat.piece, ouv.id); return; }
    const p = n.pieces.find((q) => {
      const r = net(etat.projet, q);
      return x > r.x0 - DEMI && x < r.x1 + DEMI && z > r.y0 - DEMI && z < r.y1 + DEMI;
    });
    choisir(p ? p.id : null);
    return;
  }
  const touches = rayon.intersectObject(maison.racine, true).filter((h) => h.object.visible && h.object.parent.visible);
  if (etat.vue === '3d') {
    const h = touches.find((q) => q.object.userData.piece);
    const id = h && h.object.userData.piece;
    choisir(niveauActif().pieces.some((p) => p.id === id) ? id : null);
    return;
  }
  const h = touches[0];
  if (h && h.object.userData.sol && h.object.userData.niveau === etat.niveau && permis(h.point.x, h.point.z)) {
    visite.anim = { x0: visite.x, y0: visite.y, x1: h.point.x, y1: h.point.z, t0: performance.now(), duree: 650 };
    dessiner();
  }
}

function gestes() {
  const el = renderer.domElement;
  const doigts = new Map();
  let tape = null;
  el.addEventListener('pointerdown', (ev) => {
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
}

/* ---------- visite ---------- */
export function piecesVisitables() {
  return niveauActif().pieces.filter((p) => p.type !== 'escalier' && p.type !== 'placard');
}

function permis(x, y) {
  const n = niveauActif();
  for (const p of piecesVisitables()) {
    const r = net(etat.projet, p);
    if (x > r.x0 + RAYON && x < r.x1 - RAYON && y > r.y0 + RAYON && y < r.y1 - RAYON) return true;
  }
  return n.ouvertures.some((o) => {
    if (!['porte', 'passage', 'arche'].includes(o.type)) return false;
    const t = resoudre(etat.projet, n, o);
    if (!t || !t.voisin || t.voisin.type === 'escalier' || t.piece.type === 'escalier') return false;
    const [a, d] = t.horiz ? [x, y] : [y, x];
    return a > t.a0 + 0.12 && a < t.a1 - 0.12 && Math.abs(d - t.c) < RAYON + DEMI + 0.05;
  });
}

/** Place le visiteur dans une pièce, dos au coin, tourné vers le centre. */
export function entrer(id) {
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
    .filter((t) => t && t.ouverture.type === 'porte' && (t.ouverture.sens === 'voisin' ? t.voisin : t.piece) === piece)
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
      const recul = t.c + 0.25 * Math.sign(t.c - (t.horiz ? cy : cx));
      choix = { x: t.horiz ? a : recul, y: t.horiz ? recul : a, note: Infinity };
    }
  }
  for (const x of [r.x0 + mx, r.x1 - mx]) {
    for (const y of [r.y0 + my, r.y1 - my]) {
      let note = 0;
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
  rendre(performance.now());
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
