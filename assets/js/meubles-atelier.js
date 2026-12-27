/* Garage et atelier : établis, outils, machines, rangements, vélos et véhicules. */
import { TEINTES, bacOuvert, bouteille, caisson, contour, deuxCotes, facade, pieds, poignee, rangee } from './meubles.js?v=18';

const { PI, cos, floor, max, min, round, sin } = Math;

/* ---------- outils à main, dessinés de face (x, y), accrochés en z ---------- */
const OUTILS = {
  marteau(a, x, y, z, k) { a.tige('bois', [x, y - 0.24 * k, z], [x, y - 0.02 * k, z], 0.011 * k, 0.009 * k, 10); a.boite('inox', x + 0.01 * k, y - 0.035 * k, z, 0.1 * k, 0.03 * k, 0.026 * k); a.cyl('inox', x + 0.052 * k, y - 0.02 * k - 0.011 * k, z, 0.018 * k, 0.018 * k, 0.022 * k, 12, false, 0, PI / 2); },
  cle(a, x, y, z, k) { a.boite('inox', x, y - 0.18 * k, z, 0.014 * k, 0.16 * k, 0.006); for (const t of [0, -0.18]) { a.tore('inox', x, y + t * k, z, 0.013 * k, 0.005 * k, 0, 14); } },
  tournevis(a, x, y, z, k, lot = 'accent') { a.cyl(lot, x, y - 0.09 * k, z, 0.013 * k, 0.011 * k, 0.09 * k, 10); a.tige('inox', [x, y - 0.09 * k, z], [x, y - 0.21 * k, z], 0.0035 * k, 0.0035 * k, 8); },
  pince(a, x, y, z, k) { for (const s of deuxCotes) a.tube('accent', [[x + s * 0.004 * k, y - 0.06 * k, z], [x + s * 0.026 * k, y - 0.1 * k, z], [x + s * 0.02 * k, y - 0.19 * k, z]], 0.007 * k, 10, 7); a.boite('inox', x, y - 0.062 * k, z, 0.03 * k, 0.05 * k, 0.012); },
  scie(a, x, y, z, k) { a.panneau('inox', [[x - 0.045 * k, y - 0.42 * k], [x + 0.005 * k, y - 0.42 * k], [x + 0.055 * k, y - 0.1 * k], [x - 0.045 * k, y - 0.1 * k]], z - 0.001, 0.002); a.coussin('bois', x, y - 0.11 * k, z, 0.12 * k, 0.11 * k, 0.022, 0.01); },
  equerre(a, x, y, z, k) { a.boite('inox', x, y - 0.24 * k, z, 0.026 * k, 0.24 * k, 0.003); a.boite('bois', x + 0.05 * k, y - 0.03 * k, z, 0.12 * k, 0.03 * k, 0.014); },
  metre(a, x, y, z, k) { a.coussin('accent', x, y - 0.075 * k, z, 0.075 * k, 0.07 * k, 0.03, 0.014); a.cyl('inox', x, y - 0.045 * k, z + 0.015, 0.018 * k, 0.018 * k, 0.003, 16, false, PI / 2); },
  niveau(a, x, y, z, k) { a.boite('accent', x, y - 0.06 * k, z, 0.42 * k, 0.05 * k, 0.02); a.cyl('fruit2', x, y - 0.045 * k, z + 0.011, 0.012 * k, 0.012 * k, 0.03 * k, 12, false, 0, PI / 2); }
};
const SUITE = ['marteau', 'cle', 'cle', 'cle', 'tournevis', 'tournevis', 'tournevis', 'pince', 'scie', 'equerre', 'metre'];
const PLACE = { marteau: 0.14, cle: 0.05, tournevis: 0.055, pince: 0.085, scie: 0.15, equerre: 0.14, metre: 0.11 };
/** Rangées d'outils accrochés entre x0 et x1. */
function rangeeOutils(a, x0, x1, y, z, k = 1, d = 0) {
  let x = x0;
  for (let i = d; i < 60; i += 1) {
    const n = SUITE[i % SUITE.length];
    const w = PLACE[n] * k;
    if (x + w > x1) break;
    a.tige('inox', [x + w / 2, y + 0.006, z - 0.03], [x + w / 2, y + 0.006, z + 0.012], 0.003, 0.003, 6);
    OUTILS[n](a, x + w / 2 - (n === 'equerre' ? 0.035 * k : 0), y, z, k * (n === 'cle' ? [1.2, 1, 0.82][i % 3] : 1), ['accent', 'fruit1', 'noir'][i % 3]);
    x += w;
  }
}
function perceuse(a, x, y, z, k = 1, ry = 0) {
  a.dans(x, y, z, ry, () => {
    a.cyl('accent', -0.01 * k, 0.15 * k, 0, 0.034 * k, 0.034 * k, 0.12 * k, 18, false, 0, PI / 2);
    a.cyl('noir', 0.07 * k, 0.16 * k, 0, 0.026 * k, 0.018 * k, 0.045 * k, 16, false, 0, -PI / 2);
    a.tige('inox', [0.1 * k, 0.183 * k, 0], [0.17 * k, 0.183 * k, 0], 0.004 * k);
    a.boite('noir', -0.03 * k, 0.04 * k, 0, 0.042 * k, 0.12 * k, 0.036 * k, 0, 0, -0.12);
    a.coussin('noir', -0.025 * k, 0, 0, 0.09 * k, 0.045 * k, 0.07 * k, 0.012);
  });
}
function etau(a, x, y, z) {
  a.cyl('accent', x, y, z, 0.06, 0.07, 0.03, 20); a.boite('accent', x, y + 0.03, z - 0.03, 0.12, 0.09, 0.07); a.boite('accent', x, y + 0.03, z + 0.075, 0.12, 0.09, 0.05);
  a.boite('inox', x, y + 0.095, z + 0.012, 0.13, 0.035, 0.014); a.boite('inox', x, y + 0.095, z + 0.043, 0.13, 0.035, 0.014);
  a.cyl('inox', x, y + 0.06, z + 0.03, 0.014, 0.014, 0.14, 14, false, PI / 2); a.tige('inox', [x - 0.08, y + 0.062, z + 0.165], [x + 0.08, y + 0.062, z + 0.165], 0.006);
}
function potPeinture(a, x, y, z, r, h, lot) { a.cyl('inox', x, y, z, r, r, h, 24); a.cyl(lot, x, y + h * 0.2, z, r * 1.006, r * 1.006, h * 0.55, 24, true); a.cyl('inox', x, y + h, z, r * 1.03, r * 1.03, 0.008, 24); a.tore('inox', x, y + h * 0.95, z + r * 0.05, r * 0.98, 0.0025, 0.5, 20); }
/** Bac à bec en plastique. */
function bacBec(a, lot, x, y, z, w, h, p, plein = 0) {
  a.boite(lot, x, y, z, w, 0.004, p); a.boite(lot, x, y, z - p / 2, w, h, 0.004); a.boite(lot, x, y, z + p / 2, w, h * 0.5, 0.004);
  for (const s of deuxCotes) a.dans(x + s * (w / 2 - 0.002), y, z, -PI / 2, () => a.panneau(lot, [[-p / 2, 0], [p / 2, 0], [p / 2, h * 0.5], [p * 0.1, h], [-p / 2, h]], -0.002, 0.004));
  if (plein) rangee(4, (i) => a.boule(['inox', 'inox', 'metal', 'noir'][plein % 4], x + (i % 2 - 0.5) * w * 0.4, y + h * 0.26, z + (floor(i / 2) - 0.5) * p * 0.4, w * 0.24, h * 0.2, p * 0.22, 7));
}
function roue(a, x, y, z, R, l, jante = 'inox', rayons = 0) {
  // axe le long de z
  a.tore('noir', x, y, z, R - l * 0.5, l * 0.5, 0, 34);
  if (rayons) { a.tore(jante, x, y, z, R - l * 1.15, l * 0.16, 0, 34); rangee(rayons, (i) => { const t = (i / rayons) * PI * 2; a.tige(jante, [x, y, z + (i % 2 ? 0.02 : -0.02)], [x + cos(t) * (R - l * 1.1), y + sin(t) * (R - l * 1.1), z], 0.0011, 0.0011, 4); }); a.cyl(jante, x, y - 0.03, z, 0.016, 0.016, 0.06, 12, false, PI / 2); }
}
function pneu(a, x, y, z, R, l, jante, face = 1) {
  a.cyl('noir', x, y - l / 2, z, R, R, l, 36, false, PI / 2);
  a.cyl('noir', x, y - 0.004, z + face * (l / 2), R * 0.96, R * 0.99, 0.01, 36, false, PI / 2);
  a.cyl(jante, x, y - 0.004, z + face * (l / 2 + 0.003), R * 0.66, R * 0.66, 0.012, 30, false, PI / 2);
  rangee(5, (i) => { const t = (i / 5) * PI * 2 + 0.3; a.boite('noir', x + cos(t) * R * 0.38, y + sin(t) * R * 0.38 - R * 0.1, z + face * (l / 2 + 0.0095), R * 0.16, R * 0.2, 0.002, 0, 0, t); });
  a.cyl('inox', x, y - 0.004, z + face * (l / 2 + 0.01), R * 0.13, R * 0.13, 0.01, 18, false, PI / 2);
}
/** Vélo vu de profil, longueur 1,75 m, roues au sol. */
function velo(a, k = 1) {
  const R = 0.34 * k;
  const [A, B] = [[-0.52 * k, R, 0], [0.53 * k, R, 0]];
  for (const q of [A, B]) roue(a, q[0], q[1], 0, R, 0.036 * k, 'inox', 20);
  const pedalier = [-0.08 * k, 0.29 * k, 0]; const selle = [-0.24 * k, 0.76 * k, 0]; const fourche = [0.36 * k, 0.78 * k, 0]; const bas = [0.4 * k, 0.64 * k, 0];
  const T = (p, q, r = 0.015) => a.tige('accent', p, q, r * k, r * k, 12);
  T(selle, pedalier); T(selle, fourche); T(bas, pedalier, 0.018); T(fourche, bas, 0.018);
  for (const s of deuxCotes) { T([A[0], A[1], s * 0.05 * k], [pedalier[0], pedalier[1], s * 0.02], 0.009); T([A[0], A[1], s * 0.05 * k], [selle[0], selle[1], s * 0.015], 0.008); T([bas[0], bas[1], s * 0.03 * k], [B[0], B[1], s * 0.045 * k], 0.01); }
  a.tige('inox', selle, [selle[0] - 0.04 * k, 0.92 * k, 0], 0.012 * k); a.coussin('cuir2', selle[0] - 0.05 * k, 0.92 * k, 0, 0.26 * k, 0.05 * k, 0.14 * k, 0.022);
  a.tige('inox', fourche, [0.33 * k, 0.94 * k, 0], 0.011 * k); a.tube('inox', [[0.27 * k, 0.94 * k, -0.28 * k], [0.36 * k, 0.95 * k, -0.18 * k], [0.36 * k, 0.94 * k, 0], [0.36 * k, 0.95 * k, 0.18 * k], [0.27 * k, 0.94 * k, 0.28 * k]], 0.011 * k, 18, 8);
  for (const s of deuxCotes) a.tige('cuir2', [0.29 * k, 0.942 * k, s * 0.26 * k], [0.2 * k, 0.935 * k, s * 0.31 * k], 0.016 * k, 0.016 * k, 10);
  a.cyl('noir', pedalier[0], pedalier[1] - 0.003, 0.05 * k, 0.09 * k, 0.09 * k, 0.006, 26, false, PI / 2);
  for (const s of deuxCotes) { a.tige('inox', [pedalier[0], pedalier[1], s * 0.06 * k], [pedalier[0] + s * 0.1 * k, pedalier[1] - s * 0.13 * k, s * 0.075 * k], 0.008 * k); a.boite('noir', pedalier[0] + s * 0.1 * k, pedalier[1] - s * 0.13 * k - 0.01, s * 0.12 * k, 0.09 * k, 0.02, 0.07 * k); }
  a.tube('noir', [[pedalier[0], pedalier[1] + 0.085 * k, 0.05 * k], [A[0], A[1] + 0.035 * k, 0.05 * k], [A[0] - 0.035 * k, A[1], 0.05 * k], [A[0], A[1] - 0.035 * k, 0.05 * k], [pedalier[0], pedalier[1] - 0.085 * k, 0.05 * k]], 0.004, 24, 5);
}

export const FABRIQUE_ATELIER = {
  etabli(a, { l, p, h }, o) {
    const e = 0.06;
    a.boite('plateau', 0, h - e, 0, l, e, p);
    pieds(a, 'structure', l, p, h - e, { style: 'carre', r: 0.04, retrait: 0.07 });
    for (const s of deuxCotes) a.boite('structure', s * (l / 2 - 0.07), h - e - 0.12, 0, 0.05, 0.1, p - 0.2);
    a.boite('structure', 0, h - e - 0.12, -p / 2 + 0.07, l - 0.2, 0.1, 0.04);
    a.boite('bois', 0, 0.16, 0, l - 0.1, 0.022, p - 0.1);
    const w = o.caisson ? min(0.5, l * 0.34) : 0;
    if (w) a.dans(l / 2 - 0.12 - w / 2, 0.182, 0.005, 0, () => caisson(a, w, p - 0.16, h - e - 0.19, { cols: [{ cases: [{ t: 't' }, { t: 't' }, { t: 't', h: 1.4 }] }], assise: 'suspendu', face: 'facade', bois: 'bois', sansDessus: true, dedans: 'divers' }));
    // sous le plateau : caisse et pots
    a.boite('accent', -l / 2 + 0.36, 0.182, 0.02, 0.42, 0.2, 0.26); a.boite('noir', -l / 2 + 0.36, 0.38, 0.02, 0.43, 0.04, 0.27); a.tube('noir', [[-l / 2 + 0.26, 0.42, 0.02], [-l / 2 + 0.28, 0.47, 0.02], [-l / 2 + 0.44, 0.47, 0.02], [-l / 2 + 0.46, 0.42, 0.02]], 0.009, 14, 7);
    if (l - w > 1.1) { potPeinture(a, -l / 2 + 0.72, 0.182, -0.04, 0.085, 0.17, 'livre2'); potPeinture(a, -l / 2 + 0.9, 0.182, 0.05, 0.07, 0.14, 'livre3'); }
    etau(a, -l / 2 + 0.22, h, p / 2 - 0.13);
    if (o.garni === false) return;
    perceuse(a, l * 0.12, h, 0, 1, 0.5); a.boite('bois', l / 2 - 0.36, h, -0.06, 0.34, 0.022, 0.16, 0, 0.3); a.boite('bois', l / 2 - 0.32, h + 0.022, -0.05, 0.3, 0.022, 0.12, 0, -0.1);
    a.cyl('livre2', -l * 0.08, h, -p / 2 + 0.12, 0.045, 0.05, 0.12, 20); rangee(5, (i) => a.tige(['bois', 'accent', 'fruit1', 'bois', 'noir'][i], [-l * 0.08 + cos(i * 1.3) * 0.018, h + 0.04, -p / 2 + 0.12 + sin(i * 1.3) * 0.018], [-l * 0.08 + cos(i * 1.3) * 0.045, h + 0.2 + (i % 2) * 0.03, -p / 2 + 0.12 + sin(i * 1.3) * 0.04], 0.005));
  },
  /** Établi surmonté d'un panneau à outils et d'un éclairage. */
  etabliComplet(a, d, o) {
    const { l, p, h } = d;
    const ht = 0.9;
    a.dans(0, 0, 0, 0, () => FABRIQUE_ATELIER.etabli(a, { l, p, h: ht }, o));
    a.dans(0, ht + 0.02, -p / 2 + 0.09, 0, () => FABRIQUE_ATELIER.panneauOutils(a, { l: l - 0.06, p: 0.14, h: h - ht - 0.06 }, {}));
    a.boite('noir', 0, h - 0.04, -p / 2 + 0.2, l * 0.7, 0.03, 0.06); a.boite('lumiere', 0, h - 0.044, -p / 2 + 0.2, l * 0.68, 0.005, 0.045); a.lampe(0, h - 0.15, 0, 1);
    for (const s of deuxCotes) a.boite('noir', s * l * 0.3, h - 0.035, -p / 2 + 0.11, 0.02, 0.02, 0.16);
  },
  etabliRabat(a, { l, p, h }) {
    // plateau rabattable sur équerres ; h : hauteur du plateau au-dessus du bas
    a.boite('bois', 0, h - 0.12, -p / 2 + 0.014, l, 0.1, 0.028);
    a.mobile('haut', [0, h, -p / 2 + 0.03], () => { a.boite('plateau', 0, h - 0.035, 0.015, l, 0.035, p - 0.03); a.boite('structure', 0, h - 0.06, p / 2 - 0.04, l - 0.08, 0.025, 0.03); });
    for (const s of deuxCotes) { a.tige('metal', [s * l * 0.36, h - 0.04, p * 0.2], [s * l * 0.36, h - 0.45, -p / 2 + 0.02], 0.011); a.boite('metal', s * l * 0.36, h - 0.5, -p / 2 + 0.008, 0.03, 0.5, 0.012); }
  },
  panneauOutils(a, { l, p, h }) {
    const z = -p / 2;
    a.boite('assise', 0, 0, z + 0.009, l, h, 0.018);
    const [nx, ny] = [round(l / 0.09), round(h / 0.09)];
    rangee(nx, (i) => rangee(ny, (j) => a.boite('noir', -l / 2 + (l / nx) * (i + 0.5), (h / ny) * (j + 0.5) - 0.005, z + 0.0182, 0.01, 0.01, 0.0008)));
    const etages = h > 0.7 ? 2 : 1;
    rangee(etages, (i) => rangeeOutils(a, -l / 2 + 0.05, l / 2 - (i ? 0.05 : 0.05), h - 0.09 - i * 0.46, z + 0.045, 1, i * 5));
    if (h > 0.55) {
      const y = 0.03;
      const n = max(2, floor((l - 0.2) / 0.13));
      rangee(n, (i) => bacBec(a, ['fruit1', 'accent', 'livre3'][i % 3], -l / 2 + 0.1 + ((l - 0.2) * (i + 0.5)) / n, y, z + 0.075, 0.105, 0.07, 0.11, i + 1));
    }
  },
  servante(a, { l, p, h }, o) {
    const n = o.n || 6;
    const y0 = 0.13;
    const H = h - y0 - 0.05;
    for (const x of deuxCotes) for (const z of deuxCotes) { a.cyl('noir', x * (l / 2 - 0.07), 0.03, z * (p / 2 - 0.06), 0.052, 0.052, 0.03, 20, false, 0, PI / 2); a.boite('inox', x * (l / 2 - 0.07), 0.09, z * (p / 2 - 0.06), 0.05, 0.04, 0.05); }
    bacOuvert(a, 'accent', 0, y0, -p / 2, p / 2 - 0.022, l, H, 0.012);
    a.boite('noir', 0, h - 0.05, 0, l + 0.02, 0.05, p + 0.02); a.boite('i-fumee', 0, h - 0.002, 0, l - 0.05, 0.003, p - 0.05);
    const tailles = [1, 1, 1, 1, 1.6, 1.9].slice(0, n);
    const total = tailles.reduce((s, v) => s + v, 0);
    let y = y0 + H;
    tailles.forEach((t) => {
      const k = (H * t) / total;
      y -= k;
      const yy = y;
      a.mobile('tiroir', [0, yy, p / 2], (d) => {
        a.boite('accent', 0, yy + 0.003, p / 2 - 0.011, l - 0.016, k - 0.006, 0.022); a.boite('inox', 0, yy + k - 0.026, p / 2 + 0.006, l - 0.07, 0.013, 0.014);
        if (!d) return;
        const f = min(0.42, p - 0.07);
        a.boite('i-fumee', 0, yy + 0.008, p / 2 - 0.022 - f / 2, l - 0.05, 0.005, f); for (const s of deuxCotes) a.boite('i-gris', s * (l / 2 - 0.03), yy + 0.008, p / 2 - 0.022 - f / 2, 0.004, k * 0.7, f); a.boite('i-gris', 0, yy + 0.008, p / 2 - 0.022 - f, l - 0.05, k * 0.7, 0.004);
        rangee(9, (i) => a.boite(i % 4 === 3 ? 'i-rouge' : 'i-inox', -l / 2 + 0.07 + ((l - 0.14) * i) / 8, yy + 0.014, p / 2 - 0.022 - f / 2, 0.014, 0.01, f * (0.5 + ((i * 3) % 4) * 0.09)));
      }, min(0.38, p * 0.8));
    });
    a.tube('inox', [[l / 2 + 0.01, h - 0.12, -p * 0.3], [l / 2 + 0.06, h - 0.1, -p * 0.3], [l / 2 + 0.06, h - 0.1, p * 0.3], [l / 2 + 0.01, h - 0.12, p * 0.3]], 0.011, 18, 9);
  },
  caisseOutils(a, { l, p, h }) {
    a.coussin('accent', 0, 0, 0, l, h * 0.5, p, 0.014); a.coussin('noir', 0, h * 0.48, 0, l * 0.99, h * 0.22, p * 0.98, 0.014);
    for (const s of deuxCotes) { a.boite('inox', s * l * 0.3, h * 0.38, p / 2 + 0.002, 0.04, h * 0.2, 0.01); a.boite('noir', s * l * 0.32, h * 0.68, 0, 0.03, h * 0.2, 0.03); }
    a.tige('noir', [-l * 0.33, h * 0.92, 0], [l * 0.33, h * 0.92, 0], 0.015, 0.015, 14);
  },
  etagereLourde(a, { l, p, h }, o) {
    const n = max(3, round(h / 0.46));
    for (const x of deuxCotes) for (const z of deuxCotes) { a.boite('metal', x * (l / 2 - 0.018), 0, z * (p / 2 - 0.004), 0.036, h, 0.004); a.boite('metal', x * (l / 2 - 0.002), 0, z * (p / 2 - 0.018), 0.004, h, 0.036); }
    rangee(n, (i) => {
      const y = 0.08 + ((h - 0.12) * i) / (n - 1);
      a.boite('bois', 0, y, 0, l - 0.01, 0.018, p - 0.01); for (const z of deuxCotes) a.boite('accent', 0, y - 0.034, z * (p / 2 - 0.006), l - 0.04, 0.036, 0.01);
      if (o.vide || i === n - 1) return;
      const yy = y + 0.018; const H = (h - 0.12) / (n - 1) - 0.08;
      const g = i % 4;
      if (g === 0) { const m = max(2, floor(l / 0.42)); rangee(m, (q) => { const x = -l / 2 + (l * (q + 0.5)) / m; const w = (l / m) * 0.86; a.coussin(['livre1', 'livre3', 'livre2'][q % 3], x, yy, 0, w, H * 0.78, p * 0.8, 0.016); a.coussin('noir', x, yy + H * 0.76, 0, w + 0.02, 0.03, p * 0.84, 0.01); }); } else if (g === 1) { const m = floor((l - 0.1) / 0.2); rangee(m, (q) => potPeinture(a, -l / 2 + 0.05 + ((l - 0.1) * (q + 0.5)) / m, yy, (q % 2 - 0.5) * p * 0.24, 0.078, [0.17, 0.2, 0.14][q % 3], ['livre2', 'livre1', 'livre3', 'fruit2'][q % 4])); } else if (g === 2) { const m = floor((l - 0.06) / 0.155); rangee(m, (q) => rangee(2, (r) => { if (r * 0.13 + 0.12 < H) bacBec(a, ['accent', 'fruit1', 'livre3'][(q + r) % 3], -l / 2 + 0.03 + ((l - 0.06) * (q + 0.5)) / m, yy + r * 0.128, 0.03, 0.142, 0.12, min(0.26, p * 0.7), q + 1); })); } else { a.dans(-l * 0.26, yy, 0, 0, () => FABRIQUE_ATELIER.caisseOutils(a, { l: min(0.44, l * 0.42), p: min(0.24, p * 0.6), h: min(0.24, H) })); perceuse(a, l * 0.14, yy, 0, 1.1, -0.4); a.coussin('noir', l * 0.36, yy, 0, 0.18, 0.13, 0.22, 0.02); }
    });
  },
  /** Mur de bacs à bec sur rails. */
  bacsVis(a, { l, p, h }) {
    a.boite('metal', 0, 0, -p / 2 + 0.006, l, h, 0.012);
    const n = max(2, round(h / 0.15)); const m = max(2, round(l / 0.125));
    rangee(n, (j) => { const y = 0.012 + ((h - 0.02) * j) / n; a.boite('inox', 0, y + 0.085, -p / 2 + 0.014, l, 0.012, 0.006); rangee(m, (i) => bacBec(a, ['accent', 'fruit1', 'livre3', 'fruit2'][(j + floor(i / 3)) % 4], -l / 2 + (l * (i + 0.5)) / m, y, 0.008, (l / m) * 0.9, 0.1, p - 0.04, i + j + 1)); });
  },
  casierVis(a, { l, p, h }) {
    bacOuvert(a, 'accent', 0, 0, -p / 2, p / 2 - 0.006, l, h, 0.012);
    const [m, n] = [max(3, round(l / 0.075)), max(3, round(h / 0.055))];
    rangee(m, (i) => rangee(n, (j) => { const [w, k] = [(l - 0.024) / m, (h - 0.024) / n]; const [x, y] = [-l / 2 + 0.012 + w * (i + 0.5), 0.012 + k * j]; a.boite('inox', x, y + 0.005, 0, w - 0.012, k * 0.34 + ((i * 3 + j) % 3) * k * 0.12, p * 0.5); a.boite('verre', x, y + 0.002, p / 2 - 0.006, w - 0.005, k - 0.005, 0.01); a.boite('verre', x, y + 0.005, p / 2 + 0.004, w * 0.4, 0.008, 0.012); }));
  },
  armoireOutils(a, { l, p, h }) {
    const e = 0.014;
    bacOuvert(a, 'accent', 0, 0.06, -p / 2, p / 2 - 0.024, l, h - 0.06, e); a.boite('noir', 0, 0, -0.02, l - 0.05, 0.06, p - 0.08);
    let vu = 0;
    const n = l > 0.55 ? 2 : 1;
    rangee(n, (i) => { const w = l / n; const c = -l / 2 + w * (i + 0.5); const s = n === 2 && i ? -1 : 1; const k = a.mobile(s > 0 ? 'gauche' : 'droite', [c - (s * w) / 2, 0.06, p / 2], () => { a.boite('facade', c, 0.064, p / 2 - 0.012, w - 0.005, h - 0.07, 0.02); rangee(4, (q) => a.boite('noir', c, h - 0.2 - q * 0.022, p / 2 - 0.0015, w * 0.4, 0.007, 0.002)); a.boite('noir', c + s * (w / 2 - 0.05), h * 0.52, p / 2 + 0.006, 0.022, 0.13, 0.018); }); vu = max(vu, k); });
    if (!vu) return;
    const m = max(2, round(h / 0.38));
    rangee(m, (i) => { const y = 0.075 + ((h - 0.09) * i) / m; if (i) a.boite('i-gris', 0, y, -0.01, l - 0.03, 0.016, p - 0.06); const yy = y + 0.017; if (i % 3 === 0) rangee(max(2, floor(l / 0.24)), (q) => potPeinture(a, -l / 2 + 0.13 + q * 0.21, yy, -0.02, 0.075, 0.17, ['livre2', 'livre1', 'livre3'][q % 3])); else if (i % 3 === 1) rangee(floor((l - 0.06) / 0.09), (q) => bouteille(a, -l / 2 + 0.075 + q * 0.09, yy, (q % 2) * 0.07 - 0.04, TEINTES[(q + i) % 7], 0.23, 0.034)); else { a.boite('i-rouge', -l * 0.2, yy, 0, l * 0.42, 0.15, p * 0.55); a.boite('i-noir', l * 0.24, yy, 0, l * 0.32, 0.2, p * 0.5); } });
  },
  perceuseColonne(a, { l, p, h }) {
    a.boite('noir', 0, 0, 0.02, l * 0.8, 0.03, p * 0.8); a.cyl('inox', 0, 0.03, -p * 0.24, 0.036, 0.036, h * 0.7, 20);
    a.boite('inox', 0, h * 0.34, 0.05, l * 0.72, 0.022, l * 0.72); a.coussin('accent', 0, h * 0.62, 0.0, l * 0.62, h * 0.3, p * 0.86, 0.03); a.coussin('noir', 0, h * 0.91, 0, l * 0.58, h * 0.08, p * 0.84, 0.02);
    a.cyl('inox', 0, h * 0.5, p * 0.2, 0.02, 0.028, h * 0.13, 16); a.tige('inox', [0, h * 0.5, p * 0.2], [0, h * 0.42, p * 0.2], 0.005);
    rangee(3, (i) => { const t = (i / 3) * PI * 2 + 0.4; a.tige('inox', [l * 0.33, h * 0.7, p * 0.05], [l * 0.4, h * 0.7 + sin(t) * 0.12, p * 0.05 + cos(t) * 0.12], 0.006); a.boule('noir', l * 0.4, h * 0.7 + sin(t) * 0.12, p * 0.05 + cos(t) * 0.12, 0.016); });
    a.cyl('fruit1', -l * 0.16, h * 0.7, p * 0.435, 0.018, 0.018, 0.01, 16, false, PI / 2);
  },
  scieTable(a, { l, p, h }) {
    const y = h - 0.05;
    pieds(a, 'structure', l * 0.86, p * 0.9, y - 0.22, { style: 'compas', retrait: 0.05, r: 0.018 });
    a.coussin('accent', 0, y - 0.24, 0, l * 0.62, 0.24, p * 0.76, 0.02); a.boite('inox', 0, y, 0, l, 0.03, p);
    a.boite('noir', 0, y + 0.0302, 0.02, 0.014, 0.0008, p * 0.6);
    const pts = []; rangee(19, (i) => { const t = PI * (i / 18); pts.push([cos(t) * 0.125, sin(t) * 0.105]); }); a.dans(0, y + 0.03, -0.02, PI / 2, () => a.panneau('inox', pts, -0.0015, 0.003)); a.coussin('fruit1', 0, y + 0.11, -0.05, 0.03, 0.05, 0.24, 0.012);
    a.boite('inox', l * 0.22, y + 0.03, 0, 0.05, 0.06, p * 0.96); a.cyl('noir', -l * 0.1, y - 0.15, p * 0.38, 0.055, 0.055, 0.02, 22, false, PI / 2); a.boite('bois', -l * 0.24, y + 0.03, 0.05, l * 0.3, 0.02, p * 0.5);
  },
  scieOnglet(a, { l, p, h }) {
    a.boite('inox', 0, 0, 0.02, l, 0.06, p * 0.5); a.cyl('inox', 0, 0.06, 0.04, 0.13, 0.13, 0.012, 32); a.boite('inox', 0, 0.06, -p * 0.12, l, 0.07, 0.02);
    a.dans(0, 0.2, -p * 0.02, 0, () => { a.cyl('inox', -0.0015, 0, 0.02, 0.125, 0.125, 0.003, 34, false, 0, PI / 2); a.coussin('accent', 0.05, 0.02, 0.0, 0.1, 0.13, 0.2, 0.03); a.cyl('noir', 0.09, 0.05, -0.02, 0.05, 0.05, 0.12, 20, false, 0, -PI / 2); a.tube('noir', [[0, 0.13, -0.04], [0, h - 0.22, 0.02], [0, h - 0.24, 0.1], [0, 0.12, 0.13]], 0.014, 16, 9); });
    a.tige('inox', [0, 0.07, -p * 0.36], [0, 0.24, -p * 0.1], 0.02);
  },
  treteaux(a, { l, p, h }) {
    const t = h - 0.035;
    for (const s of deuxCotes) { const x = s * l * 0.33; a.boite('bois', x, t - 0.07, 0, 0.05, 0.07, p * 0.94); for (const z of deuxCotes) for (const k of deuxCotes) a.tige('bois', [x + k * 0.02, t - 0.03, z * p * 0.38], [x + k * 0.2, 0, z * p * 0.44], 0.02, 0.02, 4); for (const z of deuxCotes) a.boite('bois', x, 0.24, z * p * 0.42, 0.28, 0.04, 0.018); }
    a.boite('plateau', 0, t, 0, l, 0.035, p); a.boite('livre2', -l * 0.16, h, 0.02, 0.42, 0.002, 0.3, 0, 0.12); a.tige('fruit1', [l * 0.1, h + 0.006, 0.05], [l * 0.24, h + 0.006, 0.0], 0.005); a.dans(l * 0.3, h + 0.012, 0.06, 0, () => a.penche(0, 0, 0, -PI / 2, () => OUTILS.equerre(a, 0, 0.1, 0, 1)));
  },
  compresseur(a, { l, p, h }) {
    const r = h * 0.26;
    a.cyl('accent', 0, r + 0.09 - l * 0.4, 0, r, r, l * 0.8, 30, false, 0, PI / 2); for (const s of deuxCotes) a.boule('accent', s * l * 0.4, r + 0.09, 0, l * 0.07, r, r, 22);
    a.coussin('noir', -l * 0.14, 2 * r + 0.08, 0, l * 0.36, h * 0.3, p * 0.72, 0.03); a.cyl('inox', l * 0.2, 2 * r + 0.07, 0, 0.06, 0.05, h * 0.26, 20); a.cyl('livre2', l * 0.34, 2 * r + 0.1, p * 0.1, 0.032, 0.032, 0.014, 20, false, PI / 2);
    for (const z of deuxCotes) a.cyl('noir', -l * 0.34, 0.07, z * p * 0.42, 0.075, 0.075, 0.035, 22, false, PI / 2); a.boite('noir', l * 0.34, 0, 0, 0.05, 0.1, p * 0.6);
    a.tube('inox', [[l * 0.42, r + 0.12, -p * 0.24], [l * 0.52, h * 0.94, -p * 0.24], [l * 0.52, h * 0.94, p * 0.24], [l * 0.42, r + 0.12, p * 0.24]], 0.012, 20, 9);
    rangee(4, (i) => a.tore('fruit1', -l * 0.18, 2 * r + 0.1 + h * 0.3 + i * 0.012, 0, 0.1, 0.008, PI / 2, 24));
  },
  aspirateurAtelier(a, { l, h }) {
    const r = l * 0.42;
    a.cyl('inox', 0, 0.09, 0, r * 0.96, r, h * 0.5, 30); a.tour('accent', [[r * 1.04, 0], [r * 1.04, 0.04], [r * 0.98, h * 0.18], [r * 0.66, h * 0.28], [0, h * 0.29]], 0, 0.09 + h * 0.5, 0, 30); a.tube('noir', [[-r * 0.5, h * 0.87, 0], [-r * 0.4, h * 0.97, 0], [r * 0.4, h * 0.97, 0], [r * 0.5, h * 0.87, 0]], 0.013, 14, 8);
    rangee(4, (i) => { const t = (i / 4) * PI * 2 + PI / 4; a.boule('noir', cos(t) * r * 0.95, 0.045, sin(t) * r * 0.95, 0.036, 0.045, 0.036, 12); });
    a.tube('noir', [[r * 0.3, h * 0.45, r * 0.9], [r * 0.7, h * 0.5, r * 1.3], [r * 1.35, h * 0.3, r * 0.7], [r * 1.3, h * 0.1, -r * 0.4], [r * 0.6, h * 0.55, -r * 1.05]], 0.023, 34, 9);
  },
  tabouretAtelier(a, { l, h }) {
    const r = l * 0.36;
    a.cyl('cuir2', 0, h - 0.07, 0, r, r, 0.07, 30); a.tore('inox', 0, h - 0.07, 0, r * 1.0, 0.008, PI / 2, 30); a.cyl('inox', 0, h * 0.28, 0, 0.022, 0.028, h * 0.6, 18);
    rangee(5, (i) => { const t = (i / 5) * PI * 2; a.tige('noir', [0, h * 0.28, 0], [cos(t) * l * 0.46, 0.07, sin(t) * l * 0.46], 0.016, 0.012, 8); a.boule('noir', cos(t) * l * 0.46, 0.032, sin(t) * l * 0.46, 0.026, 0.032, 0.026, 12); }); a.tore('inox', 0, h * 0.38, 0, r * 0.9, 0.008, PI / 2, 28);
  },
  neon(a, { l, p, h }) { a.boite('carrosserie', 0, h * 0.45, 0, l, h * 0.55, p); a.boite('lumiere', 0, h * 0.1, 0, l - 0.05, h * 0.36, p * 0.62); a.lampe(-l * 0.25, -0.15, 0, 0.9); a.lampe(l * 0.25, -0.15, 0, 0.9); },
  baladeuse(a, { l, p, h }) {
    for (const s of deuxCotes) a.tige('noir', [s * l * 0.42, 0, p * 0.3], [s * l * 0.2, h * 0.5, 0], 0.011); a.tige('noir', [-l * 0.42, 0.012, p * 0.3], [l * 0.42, 0.012, p * 0.3], 0.011); a.tige('noir', [0, 0, -p * 0.45], [0, h * 0.5, 0], 0.011);
    a.penche(0, h * 0.68, 0, -0.2, () => { a.coussin('accent', 0, -h * 0.26, 0, l * 0.9, h * 0.52, p * 0.22, 0.02); a.boite('lumiere', 0, -h * 0.21, p * 0.115, l * 0.76, h * 0.42, 0.004); }); a.lampe(0, h * 0.7, p, 1.1);
  },
  peinture(a, { l, p, h }) {
    const r = l * 0.2;
    potPeinture(a, -l * 0.27, 0, -p * 0.1, r, h * 0.62, 'livre2'); potPeinture(a, l * 0.14, 0, -p * 0.14, r, h * 0.62, 'livre3'); potPeinture(a, -l * 0.07, h * 0.63, -p * 0.12, r * 0.86, h * 0.36, 'livre1');
    a.boite('noir', l * 0.24, 0, p * 0.3, l * 0.42, 0.045, p * 0.36, 0, 0.2); a.boite('livre1', l * 0.24, 0.045, p * 0.3, l * 0.36, 0.002, p * 0.28, 0, 0.2);
    a.cyl('literie', l * 0.16, 0.052, p * 0.24, 0.026, 0.026, 0.17, 18, false, 0, -PI / 2); a.tube('inox', [[l * 0.34, 0.078, p * 0.28], [l * 0.4, 0.09, p * 0.32], [l * 0.3, 0.12, p * 0.44]], 0.004, 12, 6); a.tige('fruit1', [l * 0.3, 0.12, p * 0.44], [l * 0.2, 0.15, p * 0.5], 0.013);
    a.boite('bois', -l * 0.28, h * 0.01, p * 0.36, 0.05, 0.016, 0.16, 0, 0.6); a.boite('fibre', -l * 0.22, h * 0.01, p * 0.45, 0.055, 0.014, 0.05, 0, 0.6);
  },
  echelle(a, { l, p, h }) {
    const P = (x, t) => [x, h * t, p / 2 - 0.03 - (p - 0.06) * t];
    for (const s of deuxCotes) a.tige('metal', P(s * (l / 2 - 0.03), 0), P(s * (l / 2 - 0.03), 1), 0.02, 0.02, 4);
    const n = round(h / 0.28); rangee(n - 1, (i) => a.tige('metal', P(-l / 2 + 0.03, (i + 0.8) / n), P(l / 2 - 0.03, (i + 0.8) / n), 0.014, 0.014, 10)); for (const s of deuxCotes) a.coussin('noir', s * (l / 2 - 0.03), 0, p / 2 - 0.03, 0.05, 0.04, 0.07, 0.01);
  },
  velo(a, { l, h }) { const k = min(l / 1.75, h / 0.98); velo(a, k); a.tige('noir', [-0.12 * k, 0.26 * k, 0.03], [-0.2 * k, 0, 0.2 * k], 0.008); },
  /** Un ou deux vélos accrochés au mur. */
  veloMural(a, { l, p, h }, o) {
    const k = min(l / 1.75, 1);
    const n = o.n || 1;
    a.boite('bois', 0, h * 0.02, -p / 2 + 0.012, 0.12, h * 0.96, 0.024);
    rangee(n, (i) => { const y = n > 1 ? i * h * 0.5 : 0; for (const s of deuxCotes) { a.tige('noir', [s * 0.1 * k, y + 0.7 * k, -p / 2 + 0.024], [s * 0.1 * k, y + 0.73 * k, 0.05], 0.011); } a.boite('noir', 0, y + 0.66 * k, -p / 2 + 0.03, 0.26 * k, 0.07, 0.014); a.dans(0, y, 0.04, i % 2 ? PI : 0, () => velo(a, k)); });
  },
  pneus(a, { l, p, h }, o) {
    const R = min(l, p) / 2;
    if (o.mural) { const n = 4; for (const y of [0.1, 0.32]) for (const s of deuxCotes) a.tige('metal', [s * l / 2, y, -p / 2], [s * l / 2, y, p / 2 - 0.02], 0.012); const w = l / n; rangee(n, (i) => a.dans(-l / 2 + w * (i + 0.5), 0, 0, PI / 2, () => pneu(a, 0, h / 2, 0, min(h, p) / 2, w * 0.86, 'inox'))); for (const z of [-p / 2 + 0.12, p / 2 - 0.12]) a.tige('metal', [-l / 2, 0.1, z], [l / 2, 0.1, z], 0.012); return; }
    const n = 4; const e = h / n; rangee(n, (i) => { a.tour('noir', [[R * 0.62, 0], [R * 0.94, 0], [R, e * 0.18], [R, e * 0.82], [R * 0.94, e], [R * 0.62, e], [R * 0.58, e * 0.8], [R * 0.58, e * 0.2], [R * 0.62, 0]], 0, e * i, 0, 38); a.cyl('inox', 0, e * i + e * 0.1, 0, R * 0.58, R * 0.58, e * 0.7, 30); });
  },
  tondeuse(a, { l, p, h }) {
    a.coussin('accent', 0, 0.09, p * 0.18, l * 0.82, 0.14, p * 0.4, 0.05); a.coussin('noir', 0, 0.22, p * 0.2, l * 0.42, 0.12, p * 0.24, 0.04); a.coussin('fibre', 0, 0.14, -p * 0.12, l * 0.62, 0.26, p * 0.26, 0.05);
    for (const s of deuxCotes) { a.cyl('noir', s * l * 0.43 - 0.02, 0.09, p * 0.36, 0.08, 0.08, 0.04, 22, false, 0, PI / 2); a.cyl('noir', s * l * 0.43 - 0.02, 0.11, 0.02, 0.1, 0.1, 0.04, 22, false, 0, PI / 2); a.tige('inox', [s * l * 0.34, 0.2, 0], [s * l * 0.34, h, -p * 0.48], 0.011); } a.tige('noir', [-l * 0.34, h, -p * 0.48], [l * 0.34, h, -p * 0.48], 0.015);
  },
  jardinage(a, { l, p, h }) {
    const z = -p / 2;
    a.boite('bois', 0, h - 0.2, z + 0.012, l, 0.08, 0.024);
    const T = [['rateau', 0], ['beche', 1], ['balai', 2], ['fourche', 3], ['pelle', 1]]; const n = min(5, max(3, floor(l / 0.2)));
    rangee(n, (i) => {
      const x = -l / 2 + (l * (i + 0.5)) / n; const g = T[i][1];
      a.boite('noir', x, h - 0.18, z + 0.035, 0.05, 0.03, 0.03); a.tige('bois', [x, 0.3, z + 0.06], [x, h - 0.03 - (i % 2) * 0.12, z + 0.06], 0.014, 0.013, 10);
      if (g === 0) { a.boite('accent', x, 0.28, z + 0.06, 0.17, 0.02, 0.02); rangee(8, (q) => a.tige('accent', [x - 0.08 + q * 0.023, 0.28, z + 0.06], [x - 0.08 + q * 0.023, 0.19, z + 0.075], 0.003, 0.003, 5)); } else if (g === 1) a.panneau('accent', [[x - 0.08, 0.3], [x - 0.08, 0.1], [x, 0.03], [x + 0.08, 0.1], [x + 0.08, 0.3]], z + 0.058, 0.004); else if (g === 2) { a.boite('fruit1', x, 0.25, z + 0.06, 0.16, 0.05, 0.05); a.coussin('fibre', x, 0.08, z + 0.06, 0.17, 0.18, 0.05, 0.01); } else { a.boite('accent', x, 0.27, z + 0.06, 0.14, 0.02, 0.014); rangee(4, (q) => a.tige('accent', [x - 0.063 + q * 0.042, 0.28, z + 0.06], [x - 0.063 + q * 0.042, 0.05, z + 0.06], 0.005, 0.002, 6)); }
    });
  },
  jerrican(a, { l, p, h }) { for (const [x, k, lot] of [[-l * 0.26, 1, 'accent'], [l * 0.26, 0.82, 'fruit1']]) { a.coussin(lot, x, 0, 0, l * 0.44, h * 0.82 * k, p, 0.03); a.tube(lot, [[x - l * 0.12, h * 0.8 * k, 0], [x - l * 0.1, h * 0.92 * k, 0], [x + l * 0.08, h * 0.92 * k, 0], [x + l * 0.1, h * 0.8 * k, 0]], 0.014, 14, 8); a.cyl('noir', x + l * 0.15, h * 0.8 * k, 0, 0.022, 0.022, 0.035, 16); } },
  extincteur(a, { l, h }) { const r = l * 0.36; a.tour('accent', [[r * 0.94, 0], [r, 0.02], [r, h * 0.66], [r * 0.7, h * 0.76], [r * 0.3, h * 0.8], [0, h * 0.8]], 0, 0, 0, 26); a.cyl('livre2', 0, h * 0.28, 0, r * 1.005, r * 1.005, h * 0.26, 26, true); a.boite('noir', 0, h * 0.8, 0, 0.03, h * 0.1, 0.03); a.boite('noir', 0.03, h * 0.93, 0, 0.12, 0.014, 0.022); a.tube('noir', [[0, h * 0.86, 0], [-r * 1.3, h * 0.78, 0], [-r * 1.25, h * 0.3, 0]], 0.011, 18, 8); },
  diable(a, { l, p, h }) {
    for (const s of deuxCotes) { a.tige('accent', [s * l * 0.3, 0.1, 0], [s * l * 0.3, h * 0.9, -p * 0.2], 0.013); a.tube('accent', [[s * l * 0.3, h * 0.9, -p * 0.2], [s * l * 0.3, h * 0.98, -p * 0.24], [s * l * 0.3, h, -p * 0.4]], 0.013, 10, 8); a.cyl('noir', s * l * 0.42 - 0.025, 0.12, -p * 0.12, 0.12, 0.12, 0.05, 26, false, 0, PI / 2); a.tige('noir', [s * l * 0.3, h, -p * 0.4], [s * l * 0.3, h, -p * 0.5], 0.017); }
    rangee(4, (i) => a.tige('accent', [-l * 0.3, h * (0.24 + i * 0.18), -p * 0.05 * (i + 0.6)], [l * 0.3, h * (0.24 + i * 0.18), -p * 0.05 * (i + 0.6)], 0.01)); a.boite('inox', 0, 0.02, p * 0.24, l * 0.74, 0.008, p * 0.46); a.tige('inox', [-l * 0.42, 0.12, -p * 0.12], [l * 0.42, 0.12, -p * 0.12], 0.012);
  },
  /** Planches et tasseaux rangés sur des bras muraux. */
  rackBois(a, { l, p, h }) {
    for (const s of [-0.36, 0, 0.36]) { a.boite('metal', s * l, 0, -p / 2 + 0.01, 0.04, h, 0.02); rangee(3, (i) => a.boite('metal', s * l, h * (0.06 + i * 0.33), 0, 0.028, 0.03, p)); }
    rangee(3, (i) => { const y = h * (0.06 + i * 0.33) + 0.03; if (i === 0) rangee(3, (q) => a.boite(['bois', 'plateau', 'bois'][q], (q - 1) * 0.05, y + q * 0.028, 0, l * [0.98, 0.9, 0.82][q], 0.027, p * 0.8)); else if (i === 1) rangee(5, (q) => a.boite(q % 2 ? 'plateau' : 'bois', (q % 3 - 1) * 0.06, y + (q > 2 ? 0.05 : 0), -p * 0.3 + (q % 3) * p * 0.24, l * (0.94 - q * 0.05), 0.048, 0.06)); else rangee(4, (q) => a.tige(['inox', 'livre2', 'inox', 'metal'][q], [-l * 0.46, y + 0.016, -p * 0.3 + q * p * 0.18], [l * (0.44 - q * 0.05), y + 0.016, -p * 0.3 + q * p * 0.18], 0.015, 0.015, 12)); });
  },
  borne(a, { l, p, h }) {
    a.coussin('carrosserie', 0, h * 0.42, -p * 0.12, l, h * 0.58, p * 0.7, 0.03); a.boite('noir', 0, h * 0.58, p * 0.232, l * 0.6, h * 0.26, 0.004); a.boite('lumiere', 0, h * 0.52, p * 0.234, l * 0.4, 0.008, 0.004); a.cyl('noir', 0, h * 0.45, p * 0.24, 0.035, 0.035, 0.03, 20, false, PI / 2);
    rangee(4, (i) => a.tore('noir', 0, h * 0.24 + i * 0.006, p * 0.1 + i * 0.018, h * 0.2, 0.011, 0, 30));
  },
  tapisAtelier(a, { l, p, h }) { const [n, m] = [round(l / 0.4), round(p / 0.4)]; rangee(n, (i) => rangee(m, (j) => { const [x, z] = [-l / 2 + (l * (i + 0.5)) / n, -p / 2 + (p * (j + 0.5)) / m]; a.boite((i + j) % 2 ? 'motif' : 'tapis', x, 0, z, l / n - 0.002, h, p / m - 0.002); })); },
  /** Petite citadine, pour vérifier la place dans le garage. Longueur le long de z, avant vers la pièce. */
  voiture(a, { l, p, h }) {
    const [w, L] = [l * 0.93, p];
    const R = h * 0.215;
    const [zAv, zAr] = [L * 0.315, -L * 0.3];
    // profil de caisse (z, y), avec les passages de roues
    const arche = (z) => { const r = R * 1.16; const t = []; rangee(9, (i) => { const k = (PI * i) / 8; t.push([z - cos(k) * r, R * 0.72 + sin(k) * r * 0.86]); }); return t; };
    const bas = h * 0.13;
    const caisse = [[-L * 0.49, h * 0.24], [-L * 0.47, bas], ...arche(zAr), ...arche(zAv), [L * 0.47, bas], [L * 0.495, h * 0.24], [L * 0.49, h * 0.42], [L * 0.45, h * 0.5], [L * 0.25, h * 0.585], [-L * 0.46, h * 0.62], [-L * 0.49, h * 0.5]];
    const cabine = [[L * 0.255, h * 0.575], [L * 0.09, h * 0.94], [L * 0.0, h * 0.99], [-L * 0.3, h * 0.985], [-L * 0.41, h * 0.93], [-L * 0.465, h * 0.61]];
    const cote = (pts, larg, lot) => a.dans(larg / 2, 0, 0, -PI / 2, () => a.panneau(lot, pts, 0, larg));
    cote(caisse, w, 'carrosserie');
    cote(cabine, w * 0.86, 'carrosserie');
    // vitrages
    const vitre = (pts, lot = 'vitro') => { for (const s of deuxCotes) a.dans(s * (w * 0.43 + 0.003) + (s > 0 ? 0 : 0.004), 0, 0, -PI / 2, () => a.panneau(lot, pts, 0, 0.004)); };
    vitre([[L * 0.205, h * 0.62], [L * 0.085, h * 0.89], [-L * 0.075, h * 0.92], [-L * 0.075, h * 0.62]]); vitre([[-L * 0.095, h * 0.62], [-L * 0.095, h * 0.92], [-L * 0.3, h * 0.915], [-L * 0.385, h * 0.86], [-L * 0.4, h * 0.65]]);
    const plan = (z0, y0, z1, y1, lw, lot) => { const [dz, dy] = [z1 - z0, y1 - y0]; const lg = Math.hypot(dz, dy); a.boite(lot, 0, (y0 + y1) / 2 - 0.002, (z0 + z1) / 2, lw, 0.004, lg, -Math.atan2(dy, dz)); };
    plan(L * 0.243, h * 0.61, L * 0.105, h * 0.915, w * 0.78, 'vitro'); plan(-L * 0.418, h * 0.915, -L * 0.462, h * 0.665, w * 0.74, 'vitro');
    // bas de caisse, feux, calandre, poignées
    a.boite('noir', 0, bas - 0.01, 0, w * 0.96, 0.05, L * 0.4); for (const s of deuxCotes) { a.coussin('noir', s * w * 0.25, h * 0.14, L * 0.487, w * 0.46, h * 0.1, 0.05, 0.015); a.coussin('noir', s * w * 0.25, h * 0.14, -L * 0.485, w * 0.46, h * 0.1, 0.05, 0.015); }
    a.boite('noir', 0, h * 0.3, L * 0.494, w * 0.5, h * 0.07, 0.012); a.boite('livre2', 0, h * 0.2, L * 0.503, w * 0.29, 0.1, 0.008); a.boite('livre2', 0, h * 0.4, -L * 0.492, w * 0.29, 0.1, 0.014);
    for (const s of deuxCotes) {
      a.coussin('verre', s * w * 0.375, h * 0.375, L * 0.477, w * 0.19, h * 0.095, 0.05, 0.02); a.coussin('literie', s * w * 0.37, h * 0.39, L * 0.474, w * 0.12, h * 0.06, 0.05, 0.02);
      a.coussin('fruit1', s * w * 0.42, h * 0.44, -L * 0.478, w * 0.12, h * 0.14, 0.04, 0.014); a.coussin('carrosserie', s * (w / 2 + 0.07), h * 0.6, L * 0.165, 0.14, 0.09, 0.09, 0.03);
      for (const z of [L * 0.035, -L * 0.2]) a.boite('noir', s * (w / 2 + 0.004), h * 0.53, z, 0.012, 0.018, 0.13); for (const z of [L * 0.19, -L * 0.085]) a.boite('noir', s * (w / 2 + 0.0005), h * 0.2, z, 0.002, h * 0.4, 0.005);
      for (const z of [zAv, zAr]) { a.dans(s * (w / 2 - 0.095), 0, z, s * (PI / 2), () => pneu(a, 0, R, 0, R, 0.19, 'inox')); a.cyl('noir', s * (w / 2 - 0.12) - 0.1, R, z, R * 1.12, R * 1.12, 0.2, 24, false, 0, PI / 2); }
    }
  },
  moto(a, { p }) {
    a.dans(0, 0, 0, PI / 2, () => {
      const k = p / 1.85; const R = 0.27 * k;
      for (const x of [-0.62 * k, 0.62 * k]) { a.tore('noir', x, R, 0, R - 0.05 * k, 0.05 * k, 0, 32); a.cyl('inox', x, R - 0.02, 0, R * 0.55, R * 0.55, 0.04, 26, false, PI / 2); }
      // scooter : tablier, plancher, coque et selle
      a.tube('accent', [[-0.62 * k, 0.6 * k, 0], [-0.5 * k, 0.3 * k, 0], [-0.1 * k, 0.24 * k, 0], [0.26 * k, 0.28 * k, 0], [0.4 * k, 0.7 * k, 0], [0.36 * k, 0.94 * k, 0]], 0.035 * k, 34, 10);
      a.coussin('accent', -0.46 * k, 0.32 * k, 0, 0.62 * k, 0.34 * k, 0.32 * k, 0.12); a.coussin('accent', 0.06 * k, 0.22 * k, 0, 0.5 * k, 0.07 * k, 0.34 * k, 0.03); a.coussin('accent', 0.4 * k, 0.3 * k, 0, 0.1 * k, 0.56 * k, 0.4 * k, 0.045, 0, 0, 0.16); a.coussin('accent', 0.62 * k, 0.44 * k, 0, 0.34 * k, 0.09 * k, 0.16 * k, 0.04);
      a.coussin('cuir2', -0.42 * k, 0.65 * k, 0, 0.68 * k, 0.11 * k, 0.28 * k, 0.05); a.tube('noir', [[0.3 * k, 0.98 * k, -0.33 * k], [0.36 * k, 0.99 * k, -0.18 * k], [0.36 * k, 0.96 * k, 0], [0.36 * k, 0.99 * k, 0.18 * k], [0.3 * k, 0.98 * k, 0.33 * k]], 0.014 * k, 18, 9); a.cyl('inox', 0.42 * k, 0.86 * k, 0, 0.075 * k, 0.07 * k, 0.05 * k, 24, false, 0, -PI / 2); a.cyl('literie', 0.47 * k, 0.862 * k, 0, 0.062 * k, 0.062 * k, 0.004, 24, false, 0, -PI / 2);
      for (const s of deuxCotes) { a.tige('noir', [0.34 * k, 0.99 * k, s * 0.24 * k], [0.28 * k, 1.12 * k, s * 0.3 * k], 0.006); a.cyl('inox', 0.27 * k, 1.12 * k, s * 0.3 * k, 0.045 * k, 0.045 * k, 0.012, 20, false, 0, PI / 2); }
      a.boite('fruit1', -0.8 * k, 0.5 * k, 0, 0.03, 0.06 * k, 0.12 * k); a.cyl('inox', -0.7 * k, 0.24 * k, 0.17 * k, 0.045 * k, 0.045 * k, 0.4 * k, 18, false, 0, -PI / 2);
    });
  },
  coffreRangement(a, { l, p, h }) { const t = h - 0.05; const k = a.mobile('couvercle', [0, t, -p / 2], () => { a.coussin('noir', 0, t, 0, l, 0.05, p, 0.016); }); if (!k) a.coussin('accent', 0, 0, 0, l - 0.02, t, p - 0.02, 0.02); else { for (const s of deuxCotes) { a.boite('accent', s * (l / 2 - 0.02), 0, 0, 0.02, t, p - 0.02); a.boite('accent', 0, 0, s * (p / 2 - 0.02), l - 0.04, t, 0.02); } a.boite('i-fumee', 0, 0.02, 0, l - 0.05, 0.006, p - 0.05); rangee(4, (i) => a.coussin(TEINTES[i], -l * 0.34 + i * l * 0.225, 0.03, 0, l * 0.2, t * 0.7, p * 0.7, 0.04)); } for (const s of deuxCotes) a.boite('inox', s * l * 0.28, t - 0.07, p / 2 - 0.004, 0.05, 0.08, 0.012); },
  lavabo(a, { l, p, h }) { a.plaque('inox', contour(l, p, 'arrondi', 28), h - 0.24, 0.24, 0.01); a.plaque('noir', contour(l * 0.84, p * 0.78, 'arrondi', 28), h, 0.001, 0); facade(a, 'inox', 0, 0.1, p * 0.2, l * 0.7, h - 0.36, 'lisse'); poignee(a, 'noir', l * 0.26, h - 0.4, p * 0.2 + 0.018, 'barre', 'v'); a.boite('inox', 0, 0, 0, l * 0.72, h - 0.25, p * 0.4); a.tube('inox', [[0, h, -p * 0.44], [0, h + 0.22, -p * 0.44], [0, h + 0.26, -p * 0.3], [0, h + 0.18, -p * 0.1]], 0.012, 20, 9); }
};
