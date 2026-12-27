/* Suite des meubles : salle de bain, bureau, cellier, intérieurs de placard et projecteurs d'ambiance. */
import {
  CONTENUS, FABRIQUE, PLANTES, TEINTES, bacOuvert, boiteTiroir, bouteille, caisson, contour, deuxCotes, etages, linge, livres, panier, pieds, pot, rangee, robinet, vasePetit
} from './meubles.js?v=18';

const { PI, max, min, round, floor, cos, sin } = Math;
const HABITS = ['livre1', 'livre2', 'livre3', 'coussin'];

/* ---------- petits objets ---------- */
function flacon(a, lot, x, y, z, r, h, pompe = true) {
  a.tour(lot, [[r * 0.96, 0], [r, 0.006], [r, h * 0.72], [r * 0.5, h * 0.82], [r * 0.42, h * 0.86], [0, h * 0.86]], x, y, z, 18);
  a.cyl('noir', x, y + h * 0.86, z, r * 0.42, r * 0.42, h * 0.07, 12);
  if (pompe) { a.tige('noir', [x, y + h * 0.9, z], [x, y + h * 1.04, z], 0.003); a.boite('noir', x + 0.014, y + h * 1.02, z, 0.042, 0.008, 0.012); }
}
/** Serviette ou vêtement posé sur une barre. */
function drap(a, lot, x, y, z, l, long, e = 0.02) {
  for (const s of deuxCotes) a.coussin(lot, x, y - long * (s > 0 ? 1 : 0.82), z + s * 0.014, l, long * (s > 0 ? 1 : 0.82) + 0.012, e, e * 0.45);
  a.coussin(lot, x, y - 0.012, z, l, 0.026, 0.046, 0.012);
}
/** Vêtement sur cintre, vu par la tranche. */
function habit(a, lot, x, y, z, long, large = 0.42) {
  a.tige('metal', [x, y, z], [x, y - 0.05, z], 0.002);
  a.coussin(lot, x, y - 0.05 - long, z, 0.036, long, large, 0.016);
}
function chaussures(a, x, y, z, lot, pente = 0) {
  for (const s of deuxCotes) a.dans(x + s * 0.05, y, z, 0, () => a.penche(0, 0, 0, pente, () => {
    a.coussin(lot, 0, 0.012, 0, 0.078, 0.05, 0.25, 0.024);
    a.coussin(lot, 0, 0.04, -0.075, 0.07, 0.06, 0.1, 0.026);
    a.coussin('noir', 0, 0, 0.002, 0.082, 0.016, 0.256, 0.007);
  }));
}
function boite(a, lot, x, y, z, l, h, p) {
  a.boite(lot, x, y, z, l, h - 0.03, p);
  a.boite(lot, x, y + h - 0.032, z, l + 0.008, 0.032, p + 0.008);
  a.boite('metal', x, y + h * 0.42, z + p / 2 + 0.001, 0.06, 0.03, 0.002);
}

/* ---------- aménagement de placard ---------- */
/** Zones d'une colonne, de haut en bas : e étagère, p penderie, t tiroirs, c chaussures, b paniers. */
function zone(a, k, c, i, garni) {
  const z = (c.z0 + c.z1) / 2;
  const p = c.z1 - c.z0;
  if (k.t === 'e') {
    const n = k.n || 1;
    const h = c.h / n;
    rangee(n, (q) => {
      const y = c.y + q * h;
      if (q) a.boite('bois', c.x, y - 0.009, z, c.w, 0.018, p);
      if (!garni) return;
      const g = (q + i + (k.g || 0)) % 4;
      const m = max(1, floor(c.w / 0.4));
      if (g === 3 && h > 0.2) rangee(m, (r) => boite(a, HABITS[(r + q + 1) % 3], c.x - c.w / 2 + (c.w * (r + 0.5)) / m, y + 0.001, z + 0.02, min(0.34, (c.w / m) * 0.86), min(0.22, h - 0.05), min(0.36, p * 0.8)));
      else rangee(m, (r) => rangee(max(2, min(5, floor((h - 0.08) / 0.05))), (u) => a.coussin(HABITS[(u + r + q) % 4], c.x - c.w / 2 + (c.w * (r + 0.5)) / m, y + u * 0.046, z + 0.03, min(0.33, (c.w / m) * 0.84), 0.047, min(0.3, p * 0.7), 0.016)));
    });
  } else if (k.t === 'p') {
    const y = c.y + c.h - 0.07;
    a.tige('metal', [c.x - c.w / 2, y, z], [c.x + c.w / 2, y, z], 0.012, 0.012, 14);
    if (!garni) return;
    const n = max(3, floor(c.w / 0.085));
    const libre = c.h - 0.18;
    rangee(n, (q) => habit(a, HABITS[(q * 3 + floor(q / 2)) % 4], c.x - c.w / 2 + (c.w * (q + 0.6)) / (n + 0.4), y, z, min(libre, [0.68, 0.82, 0.62, 0.94, 0.74][q % 5] * (c.h > 1.35 ? 1.12 : 1)), min(0.46, p * 0.86)));
    if (c.h > 1.45) rangee(max(1, floor(c.w / 0.3)), (q) => chaussures(a, c.x - c.w / 2 + 0.16 + q * 0.3, c.y, z + 0.06, HABITS[(q + 1) % 3]));
  } else if (k.t === 't') {
    const n = k.n || 3;
    const h = c.h / n;
    rangee(n, (q) => {
      const y = c.y + q * h;
      a.mobile('tiroir', [c.x, y, c.z1], (d) => {
        a.boite('facade', c.x, y + 0.002, c.z1 - 0.01, c.w - 0.004, h - 0.004, 0.02);
        a.boite('metal', c.x, y + h - 0.036, c.z1 + 0.012, 0.13, 0.009, 0.01);
        for (const s of deuxCotes) a.boite('metal', c.x + s * 0.055, y + h - 0.035, c.z1 + 0.004, 0.007, 0.007, 0.016);
        if (d) boiteTiroir(a, 'bois', c.x, y + 0.014, c.z1 - 0.02, c.w - 0.03, h - 0.05, p - 0.04, 'linge');
      }, min(0.38, p * 0.72));
    });
    a.boite('bois', c.x, c.y + c.h - 0.004, z, c.w, 0.018, p);
  } else if (k.t === 'c') {
    const n = k.n || 3;
    const h = c.h / n;
    rangee(n, (q) => a.penche(c.x, c.y + q * h + 0.05, z, 0.3, () => {
      a.boite('bois', 0, 0, 0, c.w, 0.016, p * 0.8);
      a.tige('metal', [-c.w / 2, 0.035, p * 0.36], [c.w / 2, 0.035, p * 0.36], 0.005);
      if (garni) rangee(max(1, floor(c.w / 0.24)), (r) => { const m = max(1, floor(c.w / 0.24)); chaussures(a, -c.w / 2 + (c.w * (r + 0.5)) / m, 0.016, 0, HABITS[(r + q) % 3]); });
    }));
  } else if (k.t === 'b') {
    const n = k.n || 2;
    const h = c.h / n;
    rangee(n, (q) => {
      const y = c.y + q * h;
      a.mobile('tiroir', [c.x, y, c.z1], () => {
        panier(a, c.x, y + 0.02, z + 0.01, c.w - 0.03, p - 0.05, h * 0.68);
        if (garni) rangee(3, (r) => a.coussin(HABITS[(r + q) % 4], c.x - c.w * 0.26 + r * c.w * 0.26, y + h * 0.36, z, c.w * 0.25, h * 0.34, p * 0.6, 0.03));
      }, min(0.36, p * 0.7));
      for (const s of deuxCotes) a.boite('metal', c.x + s * (c.w / 2 - 0.006), y + h * 0.68, z, 0.012, 0.012, p);
    });
  }
}

/* ---------- modèles ---------- */
export const FABRIQUE_PLUS = {
  amenagement(a, { l, p, h }, o) {
    const e = 0.02;
    const total = o.cols.reduce((s, c) => s + (c.w || 1), 0);
    a.boite('bois', 0, 0, -p / 2 + 0.004, l, h, 0.008);
    for (const s of deuxCotes) a.boite('bois', s * (l / 2 - e / 2), 0, 0, e, h, p);
    a.boite('bois', 0, h - e, 0, l, e, p);
    a.boite('bois', 0, 0, -0.01, l, 0.05, p - 0.04);
    let x = -l / 2;
    o.cols.forEach((c, i) => {
      const w = (l * (c.w || 1)) / total;
      if (i) a.boite('bois', x, 0.05, 0, e, h - 0.07, p);
      const somme = c.z.reduce((s, k) => s + k.h, 0);
      let y = h - e;
      c.z.forEach((k, q) => {
        const hh = ((h - e - 0.05) * k.h) / somme;
        y -= hh;
        if (q) a.boite('bois', x + w / 2, y + hh - e / 2, 0, w - e, e, p);
        zone(a, k, { x: x + w / 2, y: y + (q < c.z.length - 1 ? e / 2 : 0), w: w - e - 0.004, h: hh - e, z0: -p / 2 + 0.012, z1: p / 2 - 0.004 }, i + q, o.garni !== false);
      });
      x += w;
    });
    if (o.led) for (const s of deuxCotes) { a.boite('lumiere', s * (l / 2 - e - 0.005), 0.1, p / 2 - 0.03, 0.006, h - 0.2, 0.01); a.lampe(s * l * 0.3, h * 0.6, 0.1, 0.3); }
  },
  tablettePlacard(a, { l, p, h }, o) {
    a.boite('bois', 0, 0, 0, l, h, p);
    if (o.garni) rangee(max(1, floor(l / 0.42)), (i) => { const n = max(1, floor(l / 0.42)); const x = -l / 2 + (l * (i + 0.5)) / n; if (i % 2) boite(a, HABITS[i % 3], x, h, 0.01, 0.32, 0.2, min(0.36, p * 0.8)); else rangee(4, (u) => a.coussin(HABITS[(u + i) % 4], x, h + u * 0.046, 0.02, 0.32, 0.047, min(0.3, p * 0.7), 0.016)); });
  },
  boites(a, { l, p, h }, o) { const n = o.n || 3; rangee(n, (i) => boite(a, HABITS[i % 3], 0, (h / n) * i, 0, l - i * 0.02, h / n - 0.004, p - i * 0.015)); },
  valises(a, { l, p, h }) {
    [[-l * 0.14, l * 0.68, h, 'livre1', 0], [l * 0.24, l * 0.5, h * 0.72, 'livre3', 0.04]].forEach(([x, w, k, lot, z], i) => {
      const e = p * (i ? 0.38 : 0.46);
      const zz = i ? p / 2 - e / 2 : -p / 2 + e / 2;
      a.coussin(lot, x, 0.03, zz + z * 0, w, k - 0.1, e, 0.035);
      for (const s of deuxCotes) { a.boite('noir', x + s * w * 0.34, 0, zz, 0.03, 0.035, e * 0.7); a.tige('metal', [x + s * w * 0.17, k - 0.08, zz], [x + s * w * 0.17, k - 0.01, zz], 0.005); }
      a.tige('noir', [x - w * 0.17, k - 0.01, zz], [x + w * 0.17, k - 0.01, zz], 0.009);
      rangee(3, (q) => a.boite('metal', x - w * 0.25 + q * w * 0.25, 0.08, zz + e / 2 + 0.001, 0.008, k - 0.2, 0.002));
    });
  },

  /* salle de bain */
  /** Douche : côté de la vitre, receveur et colonne au choix. */
  douche(a, { l, p, h }, o) {
    const vitre = o.vitre || 'gauche';
    const [gx, dx, zd, zf] = [-l / 2, l / 2, -p / 2, p / 2];
    const y = { plat: 0.03, sureleve: 0.13, caniveau: 0.006, lattes: 0.045 }[o.receveur] ?? 0.03;
    if (o.receveur === 'caniveau') {
      // le sol de la pièce continue ; on ne pose qu'une grille le long du mur
      a.boite('inox', 0, y, zd + 0.1, l * 0.72, 0.004, 0.07);
      rangee(round(l * 26), (i) => a.boite('noir', -l * 0.35 + (l * 0.7 * (i + 0.5)) / round(l * 26), y + 0.0035, zd + 0.1, 0.012, 0.001, 0.05));
    } else if (o.receveur === 'lattes') {
      a.boite('receveur', 0, 0, 0, l, 0.012, p);
      const n = round(p / 0.062);
      rangee(n, (i) => a.boite('bois', 0, 0.024, zd + 0.03 + ((p - 0.06) * (i + 0.5)) / n, l - 0.06, 0.021, ((p - 0.06) / n) * 0.8));
      for (const x of [-0.36, 0, 0.36]) a.boite('bois', x * l, 0.012, 0, 0.04, 0.012, p - 0.08);
    } else {
      // receveur à rebord : cuvette légèrement creuse et bonde
      const b = 0.045;
      a.boite('receveur', 0, 0, 0, l, y - 0.012, p);
      for (const s of deuxCotes) { a.boite('receveur', s * (l / 2 - b / 2), y - 0.012, 0, b, 0.012, p); a.boite('receveur', 0, y - 0.012, s * (p / 2 - b / 2), l - 2 * b, 0.012, b); }
      if (o.receveur === 'sureleve') a.boite('noir', 0, y - 0.022, zf + 0.0005, l - 0.02, 0.003, 0.001);
      a.cyl('inox', l * 0.3, y - 0.012, 0, 0.052, 0.052, 0.005, 26); a.cyl('noir', l * 0.3, y - 0.0068, 0, 0.034, 0.034, 0.0005, 20);
    }
    /* un pan de verre entre deux points, le long de x ou de z */
    const pan = (x0, z0, x1, z1, libre = 0) => {
      const [w, enX] = [max(Math.abs(x1 - x0), Math.abs(z1 - z0)), z0 === z1];
      a.dans((x0 + x1) / 2, 0, (z0 + z1) / 2, enX ? 0 : PI / 2, () => {
        const ht = h - y - 0.01;
        if (o.style === 'cannelee') { const n = round(w / 0.03); a.boite('verre', 0, y, 0, w, ht, 0.006); rangee(n, (i) => a.cyl('verre', -w / 2 + (w * (i + 0.5)) / n, y, 0, 0.013, 0.013, ht, 7)); } else a.boite('verre', 0, y, 0, w, ht, 0.008);
        a.boite('metal', 0, h - 0.02, 0, w, 0.02, 0.02);
        a.boite('metal', 0, y, 0, w, 0.012, 0.02);
        for (const s of deuxCotes) if (o.style === 'verriere' || s !== libre) a.boite('metal', s * (w / 2 - 0.008), y, 0, 0.016, ht, 0.02);
        if (o.style === 'verriere') { for (const k of [0.27, 0.54, 0.8]) a.boite('metal', 0, y + ht * k, 0, w, 0.016, 0.018); const n = max(1, round(w / 0.45)); rangee(n - 1, (i) => a.boite('metal', -w / 2 + (w * (i + 1)) / n, y, 0, 0.016, ht, 0.018)); }
      });
    };
    const lv = l * 0.62;
    const f = zf - 0.02;
    if (['gauche', 'angleg'].includes(vitre)) pan(gx, f, gx + lv, f, 1);
    if (['droite', 'angled'].includes(vitre)) pan(dx - lv, f, dx, f, -1);
    if (['cotegauche', 'angleg', 'cabineg'].includes(vitre)) pan(gx + 0.02, zd, gx + 0.02, f, vitre === 'cotegauche' ? -1 : 0);
    if (['cotedroit', 'angled', 'cabined'].includes(vitre)) pan(dx - 0.02, zd, dx - 0.02, f, vitre === 'cotedroit' ? -1 : 0);
    if (['ferme', 'cabineg', 'cabined'].includes(vitre)) {
      // façade fixe et porte battante
      const [w, s] = [min(0.78, l * 0.62), vitre === 'cabineg' ? 1 : -1];
      if (l - w > 0.05) pan(s > 0 ? gx : gx + w, f, s > 0 ? dx - w : dx, f);
      const x0 = s > 0 ? dx : gx;
      const c = x0 - s * (w / 2);
      a.mobile(s > 0 ? 'droite' : 'gauche', [x0, 0, f], () => {
        a.boite('verre', c, y + 0.01, f, w - 0.012, h - y - 0.03, 0.008);
        for (const k of [0.16, 0.84]) a.boite('metal', x0 - s * 0.03, y + (h - y) * k, f, 0.06, 0.05, 0.022);
        a.boite('metal', x0 - s * (w - 0.06), 0.92, f + 0.035, 0.014, 0.28, 0.014);
        for (const k of [0.94, 1.17]) a.boite('metal', x0 - s * (w - 0.06), k, f + 0.018, 0.012, 0.012, 0.036);
      });
    }
    /* colonne de douche sur le mur choisi */
    const colonne = () => {
      const z = 0.05;
      a.tige('robinet', [0, 1.0, z], [0, h - 0.12, z], 0.011);
      a.tube('robinet', [[0, h - 0.14, z], [0, h - 0.05, z + 0.03], [0, h - 0.04, z + 0.2], [0, h - 0.07, z + 0.32]], 0.011, 14, 8);
      a.cyl('robinet', 0, h - 0.1, z + 0.32, 0.12, 0.12, 0.012, 28);
      a.cyl('robinet', 0, 1.0, z, 0.022, 0.022, 0.26, 14, false, 0, PI / 2);
      a.tube('robinet', [[0.03, 1.12, z + 0.01], [0.16, 0.72, z + 0.05], [0.17, 1.2, z + 0.04], [0.03, 1.55, z + 0.05]], 0.007, 22, 6);
      a.cyl('robinet', 0, 1.54, z + 0.055, 0.03, 0.045, 0.02, 16, false, 0.9);
    };
    const mur = o.colonne || 'fond';
    if (mur === 'gauche') a.dans(gx, 0, zd + p * 0.45, PI / 2, colonne);
    else if (mur === 'droite') a.dans(dx, 0, zd + p * 0.45, -PI / 2, colonne);
    else a.dans(l < 1.1 ? 0 : (vitre === 'droite' ? dx - min(0.45, l * 0.35) : gx + min(0.45, l * 0.35)), 0, zd, 0, colonne);
  },
  vasqueColonne(a, { l, p, h }) {
    const r = min(l, p) / 2;
    a.tour('ceramique', [[r * 0.8, 0], [r * 0.78, 0.02], [r * 0.62, 0.1], [r * 0.6, h * 0.62], [r * 0.74, h * 0.8], [r, h * 0.92], [r, h], [r * 0.9, h], [r * 0.78, h - 0.05], [r * 0.4, h - 0.12], [0, h - 0.125]], 0, 0, 0.02, 44);
    a.cyl('metal', 0, h - 0.124, 0.02, 0.024, 0.024, 0.004, 16);
    a.dans(0, 0, 0, 0, () => robinet(a, 0, h - 0.002, -r + 0.055, 0.24, 0.15));
  },
  armoireToilette(a, { l, p, h }, o) {
    const n = max(1, round(l / 0.42));
    caisson(a, l, p, h, { cols: Array.from({ length: n }, () => ({ cases: [{ t: 'p', d: 1 }] })), assise: 'suspendu', bois: 'bois', face: 'miroir', poi: 'aucune', sansDessus: true, dedans: 'soin' });
    if (o.led) { a.boite('lumiere', 0, h, p / 2 - 0.05, l - 0.04, 0.012, 0.03); a.halo(0, h + 0.17, -p / 2 + 0.004, l, 0.32, PI); a.lampe(0, h, p / 2 + 0.1, 0.8); }
  },
  colonneDouche(a, { l, p, h }) {
    const z = -p / 2 + 0.035;
    a.cyl('robinet', 0, 0.12, z, 0.026, 0.026, 0.3, 18, false, 0, PI / 2);
    for (const s of deuxCotes) { a.cyl('robinet', s * 0.17, 0.12 + 0.13, z, 0.03, 0.03, 0.045, 18, false, 0, PI / 2); a.cyl('robinet', s * 0.075, 0.27 - 0.03, -p / 2 + 0.008, 0.03, 0.03, 0.012, 18, false, PI / 2); }
    a.tige('robinet', [0, 0.28, z], [0, h - 0.1, z], 0.011, 0.011, 14);
    a.tube('robinet', [[0, h - 0.12, z], [0, h - 0.02, z + 0.02], [0, h - 0.01, z + 0.16], [0, h - 0.02, p / 2 - 0.14]], 0.011, 18, 10);
    a.cyl('robinet', 0, h - 0.055, p / 2 - 0.14, min(0.14, l * 0.45), min(0.14, l * 0.45), 0.012, 34);
    a.tube('robinet', [[0.03, 0.27, z + 0.02], [0.15, -0.02, z + 0.05], [0.17, 0.5, z + 0.05], [0.04, 0.86, z + 0.05]], 0.007, 26, 7);
    a.cyl('robinet', 0.02, 0.82, z + 0.05, 0.018, 0.022, 0.14, 14);
    a.cyl('robinet', 0.02, 0.95, z + 0.068, 0.045, 0.04, 0.02, 20, false, 1.1);
    a.boite('robinet', 0, 0.285, z + 0.02, min(0.3, l), 0.01, 0.1);
    flacon(a, 'verreabat', -0.07, 0.295, z + 0.03, 0.024, 0.15);
  },
  paroiCannelee(a, { l, p, h }) {
    const n = round(l / 0.028);
    a.boite('verre', 0, 0.012, 0, l - 0.02, h - 0.03, 0.006);
    rangee(n, (i) => a.cyl('verre', -l / 2 + 0.014 + ((l - 0.028) * i) / (n - 1), 0.014, 0, 0.0125, 0.0125, h - 0.034, 7));
    a.boite('metal', 0, 0, 0, l, 0.016, max(p, 0.02));
    a.boite('metal', 0, h - 0.018, 0, l, 0.018, max(p, 0.02));
    a.boite('metal', -l / 2 + 0.008, 0, 0, 0.016, h, max(p, 0.02));
  },
  echelleServiettes(a, { l, p, h }) {
    const P = (x, t) => [x, h * t, p / 2 - 0.02 - (p - 0.04) * t];
    for (const s of deuxCotes) a.tige('bois', P(s * (l / 2 - 0.02), 0), P(s * (l / 2 - 0.02), 1), 0.018, 0.016, 14);
    rangee(5, (i) => a.tige('bois', P(-l / 2 + 0.02, 0.16 + i * 0.19), P(l / 2 - 0.02, 0.16 + i * 0.19), 0.013, 0.013, 12));
    [[4, 'coussin', 0.52, 0.02], [2, 'plaid', 0.4, -0.02], [1, 'literie', 0.24, 0.03]].forEach(([i, lot, long, dx]) => { const q = P(dx, 0.16 + i * 0.19); drap(a, lot, q[0], q[1] + 0.016, q[2], l * 0.68, long); });
  },
  peignoir(a, { l, p, h }) {
    a.cyl('metal', 0, h - 0.06, -p / 2 + 0.006, 0.026, 0.026, 0.012, 18, false, PI / 2);
    a.tige('metal', [0, h - 0.054, -p / 2], [0, h - 0.04, -p / 2 + 0.07], 0.007);
    const z = -p / 2 + 0.075;
    a.coussin('coussin', 0, 0, z, l * 0.62, h - 0.12, 0.085, 0.04);
    a.coussin('coussin', 0, h - 0.3, z, l * 0.46, 0.24, 0.1, 0.045);
    for (const s of deuxCotes) { a.coussin('coussin', s * l * 0.35, h * 0.36, z - 0.005, l * 0.19, h * 0.48, 0.08, 0.036, 0, 0, s * 0.12); a.coussin('plaid', s * l * 0.045, h * 0.42, z + 0.05, 0.05, h * 0.46, 0.02, 0.009, 0, 0, s * 0.1); }
    a.coussin('plaid', 0, h * 0.44, z + 0.004, l * 0.64, 0.05, 0.1, 0.012);
    a.coussin('plaid', l * 0.05, h * 0.16, z + 0.054, 0.04, h * 0.3, 0.012, 0.005);
  },
  tabouretLattes(a, { l, p, h }) {
    const n = max(4, round(l / 0.055));
    rangee(n, (i) => a.boite('bois', -l / 2 + (l / n) * (i + 0.5), h - 0.024, 0, (l / n) * 0.8, 0.024, p));
    for (const s of deuxCotes) { a.boite('bois', 0, h - 0.06, s * (p / 2 - 0.045), l - 0.04, 0.036, 0.024); a.boite('bois', 0, 0.12, s * (p / 2 - 0.045), l - 0.06, 0.024, 0.02); }
    pieds(a, 'bois', l, p, h - 0.024, { style: 'carre', r: 0.016, retrait: 0.045 });
  },
  flacons(a, { l, p, h }) {
    a.plaque('plateau', contour(l, p, 'ovale', 40), 0, 0.014, 0.004);
    flacon(a, 'verreabat', -l * 0.27, 0.014, 0, 0.033, h - 0.03);
    flacon(a, 'verreabat', 0, 0.014, -0.008, 0.03, h * 0.84);
    a.tour('pot', [[0.036, 0], [0.04, 0.01], [0.04, 0.06], [0.034, 0.06], [0.034, 0.02], [0, 0.02]], l * 0.27, 0.014, 0, 22);
    a.cyl('literie', l * 0.27, 0.04, 0, 0.031, 0.031, 0.026, 18);
  },
  gobelet(a, { l, h }) {
    const r = l / 2;
    a.tour('pot', [[r * 0.8, 0], [r * 0.9, 0.008], [r * 0.9, h * 0.52], [r * 0.78, h * 0.52], [r * 0.76, 0.012], [0, 0.012]], 0, 0, 0, 24);
    [[-0.3, 0.1, 'bois'], [0.35, -0.2, 'accent']].forEach(([x, z, lot]) => { a.tige(lot, [x * r * 0.5, 0.02, z * r], [x * r * 1.5, h * 0.88, z * r * 1.6], 0.0045); a.boite('literie', x * r * 1.55, h * 0.86, z * r * 1.6, 0.011, h * 0.13, 0.014); });
  },
  serviettesRoulees(a, { l, p, h }) {
    panier(a, 0, 0, 0, l, p, h * 0.62);
    rangee(3, (i) => rangee(2, (q) => { const [x, z] = [-l * 0.3 + i * l * 0.3, -p * 0.2 + q * p * 0.4]; a.cyl(['coussin', 'literie', 'plaid'][(i + q) % 3], x, 0.02, z, l * 0.135, l * 0.135, h - 0.03 - ((i + q) % 2) * 0.03, 20); a.tore(['coussin', 'literie', 'plaid'][(i + q) % 3], x, h - 0.012 - ((i + q) % 2) * 0.03, z, l * 0.07, 0.008, PI / 2, 20); }));
  },
  pontBaignoire(a, { l, p, h }) {
    const n = 4;
    rangee(n, (i) => a.boite('bois', 0, 0, -p / 2 + (p / n) * (i + 0.5), l, 0.018, (p / n) * 0.84));
    for (const s of deuxCotes) a.boite('bois', s * l * 0.36, -0.014, 0, 0.03, 0.014, p);
    a.boite('livre1', -l * 0.2, 0.018, 0, 0.16, 0.02, p * 0.86); a.boite('literie', -l * 0.2, 0.021, 0.003, 0.152, 0.014, p * 0.86);
    a.tour('verreabat', [[0.034, 0], [0.036, 0.075], [0.032, 0.075], [0.03, 0.006], [0, 0.006]], l * 0.1, 0.018, 0, 20);
    a.cyl('literie', l * 0.1, 0.026, 0, 0.029, 0.029, 0.034, 18); a.boule('lumiere', l * 0.1, 0.07, 0, 0.005, 0.01, 0.005, 8);
    a.coussin('coussin', l * 0.29, 0.018, 0, 0.13, min(h, 0.06), p * 0.8, 0.02);
  },
  etagereDouche(a, { l, p, h }) {
    for (const y of [0, h * 0.62]) {
      for (const [z, k] of [[-p / 2 + 0.006, 0.02], [p / 2 - 0.006, 0.045]]) { a.tige('metal', [-l / 2, y + k, z], [l / 2, y + k, z], 0.004); a.tige('metal', [-l / 2, y, z], [l / 2, y, z], 0.004); }
      rangee(9, (i) => a.tige('metal', [-l / 2 + (l * i) / 8, y, -p / 2 + 0.006], [-l / 2 + (l * i) / 8, y, p / 2 - 0.006], 0.0025, 0.0025, 6));
    }
    for (const s of deuxCotes) a.tige('metal', [s * l * 0.42, 0, -p / 2 + 0.006], [s * l * 0.42, h, -p / 2 + 0.006], 0.005);
    flacon(a, 'verreabat', -l * 0.26, 0.004, 0, 0.032, 0.2); flacon(a, 'pot', 0, 0.004, 0, 0.034, 0.17); a.cyl('literie', l * 0.27, 0.004, 0, 0.04, 0.04, 0.05, 20);
    a.coussin('coussin', -l * 0.15, h * 0.62 + 0.004, 0, 0.13, 0.05, 0.08, 0.02); flacon(a, 'pot', l * 0.22, h * 0.62 + 0.004, 0, 0.026, 0.12, false);
  },
  miroirBras(a, { l, p, h }) {
    const r = min(h, l * 0.62) / 2;
    a.cyl('metal', -l / 2 + 0.03, h / 2 - 0.006, -p / 2 + 0.006, 0.03, 0.03, 0.012, 20, false, PI / 2);
    a.tige('metal', [-l / 2 + 0.03, h / 2, -p / 2], [l * 0.05, h / 2, -p * 0.1], 0.006); a.tige('metal', [l * 0.05, h / 2, -p * 0.1], [l / 2 - r, h / 2, p / 2 - 0.03], 0.006);
    a.boule('metal', l * 0.05, h / 2, -p * 0.1, 0.01);
    a.cyl('metal', l / 2 - r, h / 2 - 0.007, p / 2 - 0.015, r, r, 0.014, 40, false, PI / 2); a.cyl('miroir', l / 2 - r, h / 2 - 0.001, p / 2 - 0.007, r * 0.93, r * 0.93, 0.003, 40, false, PI / 2);
  },
  nicheDouche(a, { l, p, h }, o) {
    const e = 0.03;
    a.boite('mural', 0, 0, -p / 2 + 0.006, l, h, 0.012);
    for (const s of deuxCotes) a.boite('mural', s * (l / 2 - e / 2), 0, 0, e, h, p);
    for (const y of [0, h - e]) a.boite('mural', 0, y, 0, l - 2 * e, e, p);
    a.boite('plan', 0, h * 0.5, 0, l - 2 * e, 0.018, p);
    if (o.led) { a.boite('lumiere', 0, h - e - 0.006, -p / 2 + 0.03, l - 2 * e, 0.005, 0.012); a.halo(0, h * 0.75, -p / 2 + 0.014, l - 2 * e, h * 0.42); a.lampe(0, h * 0.8, p / 2, 0.3); }
    flacon(a, 'verreabat', -l * 0.26, e, 0, 0.03, min(0.19, h * 0.36)); flacon(a, 'pot', -l * 0.04, e, 0, 0.03, min(0.16, h * 0.32)); a.coussin('coussin', l * 0.25, e, 0, 0.12, 0.06, 0.08, 0.02);
    a.dans(-l * 0.18, h * 0.5 + 0.018, 0, 0, () => { pot(a, 0.035, 0.06); PLANTES.retombante(a, 0.16, 0.06, 0, 0.055, 0.01, 0.12); }); a.cyl('literie', l * 0.2, h * 0.5 + 0.018, 0, 0.035, 0.035, 0.08, 18);
  },

  /* bureau */
  bureauAngle(a, { l, p, h }, o) {
    // plan en L : dos contre le mur, retour à gauche
    const q = min(0.62, p * 0.5);
    const e = 0.032;
    a.plaque('plateau', [[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, -p / 2 + q], [-l / 2 + q, -p / 2 + q], [-l / 2 + q, p / 2], [-l / 2, p / 2]], h - e, e, 0.003);
    a.dans(l / 2 - 0.23, 0, -p / 2 + q / 2, 0, () => caisson(a, 0.42, q - 0.05, h - e, { cols: [{ cases: [{ t: 't' }, { t: 't' }, { t: 't', h: 1.6 }] }], assise: 'socle', hp: 0.04, face: 'facade', bois: 'facade', poi: o.poi || 'barre', sansDessus: true }));
    for (const [x, z] of [[-l / 2 + 0.05, p / 2 - 0.05], [-l / 2 + q - 0.05, p / 2 - 0.05], [-l / 2 + 0.05, -p / 2 + 0.05]]) a.boite('structure', x, 0, z, 0.04, h - e, 0.04);
    a.boite('structure', -l / 2 + q / 2, h - e - 0.05, p / 2 - 0.05, q - 0.1, 0.05, 0.025);
  },
  bureauDouble(a, { l, p, h }) {
    const e = 0.034;
    a.boite('plateau', 0, h - e, 0, l, e, p);
    a.dans(0, 0, 0, 0, () => caisson(a, 0.46, p - 0.06, h - e, { cols: [{ cases: [{ t: 't' }, { t: 't' }, { t: 't', h: 1.6 }] }], assise: 'socle', hp: 0.04, face: 'facade', bois: 'facade', sansDessus: true }));
    for (const s of deuxCotes) { for (const z of deuxCotes) a.boite('structure', s * (l / 2 - 0.05), 0, z * (p / 2 - 0.05), 0.04, h - e, 0.04); a.boite('structure', s * (l / 2 - 0.05), 0.03, 0, 0.04, 0.03, p - 0.14); a.boite('structure', s * l * 0.27, h - e - 0.045, -p / 2 + 0.06, l * 0.4, 0.045, 0.022); }
  },
  bureauRabat(a, { l, p, h }) {
    // secrétaire mural : l'abattant devient le plan de travail
    const e = 0.02;
    bacOuvert(a, 'bois', 0, 0, -p / 2, p / 2 - 0.022, l, h, e);
    const k = a.mobile('bas', [0, 0.004, p / 2 - 0.02], () => { a.boite('facade', 0, 0.002, p / 2 - 0.01, l - 0.004, h - 0.004, 0.02); a.boite('metal', 0, h - 0.07, p / 2 + 0.008, 0.14, 0.01, 0.014); });
    if (!k) return;
    a.boite('bois', 0, h * 0.62, -0.01, l - 2 * e, 0.016, p - 0.05);
    a.boite('bois', l * 0.12, e, -0.01, 0.016, h * 0.62 - e, p - 0.05);
    livres(a, -l / 2 + 0.05, h * 0.62 + 0.016, -0.02, l * 0.42, min(0.2, h * 0.3), 3);
    vasePetit(a, l * 0.3, h * 0.62 + 0.016, -0.01);
    a.boite('livre2', -l * 0.2, e, -0.02, 0.24, 0.026, 0.17); a.boite('livre3', -l * 0.2, e + 0.026, -0.02, 0.2, 0.022, 0.15);
    a.cyl('pot', l * 0.3, e, -0.01, 0.036, 0.04, 0.1, 20); rangee(4, (i) => a.tige(['noir', 'accent', 'bois', 'metal'][i], [l * 0.3 + (i - 1.5) * 0.012, e + 0.02, -0.01], [l * 0.3 + (i - 1.5) * 0.024, e + 0.17, -0.01 + (i % 2) * 0.02], 0.0035));
    for (const s of deuxCotes) a.tige('metal', [s * (l / 2 - 0.03), h * 0.62, p / 2 - 0.03], [s * (l / 2 - 0.03), 0.03 + h * 0.62 * (1 - k), p / 2 + h * 0.6 * k], 0.003);
  },
  doubleEcran(a, { l, p, h }) {
    a.boite('metal', 0, 0, -p / 2 + 0.07, 0.2, 0.012, 0.13); a.tige('metal', [0, 0.01, -p / 2 + 0.06], [0, h * 0.62, -p / 2 + 0.06], 0.016);
    const w = l * 0.49;
    for (const s of deuxCotes) a.dans(s * w * 0.5, h - w * 0.58, -p / 2 + 0.12, -s * 0.14, () => {
      a.tige('metal', [-s * w * 0.5, w * 0.24, -0.05], [0, w * 0.28, -0.01], 0.009);
      a.boite('metal', 0, 0, 0, w, w * 0.58, 0.018); a.boite('ecran', 0, 0.006, 0.0095, w - 0.012, w * 0.58 - 0.012, 0.002);
      rangee(3, (i) => a.boite(['livre1', 'livre3', 'livre2'][i], -w * 0.24 + (i % 2) * w * 0.3, w * (0.4 - i * 0.12), 0.011, w * [0.36, 0.28, 0.42][i], w * 0.07, 0.001));
    });
    a.coussin('noir', -l * 0.05, 0, p / 2 - 0.09, 0.4, 0.016, 0.13, 0.006); a.coussin('noir', l * 0.27, 0, p / 2 - 0.09, 0.06, 0.028, 0.1, 0.013);
  },
  imprimante(a, { l, p, h }) {
    a.coussin('carrosserie', 0, 0, 0, l, h * 0.86, p * 0.92, 0.022); a.coussin('carrosserie', 0, h * 0.8, -p * 0.05, l * 0.98, h * 0.2, p * 0.8, 0.02);
    a.boite('noir', 0, h * 0.24, p * 0.46 - 0.002, l * 0.72, h * 0.2, 0.008); a.boite('literie', 0, h * 0.26, p * 0.44, l * 0.5, 0.004, p * 0.24); a.boite('noir', 0, h * 0.23, p * 0.44, l * 0.6, 0.006, p * 0.16);
    a.boite('ecran', -l * 0.28, h * 0.6, p * 0.46 + 0.001, 0.09, 0.045, 0.004); a.cyl('lumiere', l * 0.34, h * 0.64, p * 0.46 + 0.001, 0.007, 0.007, 0.004, 12, false, PI / 2);
  },
  lampeArchitecte(a, { l, h }) {
    a.cyl('metal', -l * 0.24, 0, 0, 0.085, 0.085, 0.022, 30);
    const [A, B, C] = [[-l * 0.24, 0.022, 0], [-l * 0.42, h * 0.58, 0], [l * 0.24, h * 0.92, 0]];
    for (const z of [-0.012, 0.012]) { a.tige('metal', [A[0], A[1], z], [B[0], B[1], z], 0.005); a.tige('metal', [B[0], B[1], z], [C[0], C[1], z], 0.005); }
    for (const q of [A, B, C]) a.cyl('metal', q[0], q[1] - 0.014, 0, 0.014, 0.014, 0.034, 14, false, PI / 2);
    a.dans(C[0], C[1], 0, 0, () => { a.voile('abat', l * 0.08, -h * 0.17, 0, 0.082, 0.034, h * 0.17, 26); a.boule('lumiere', l * 0.08, -h * 0.1, 0, 0.026); });
    a.lampe(C[0] + l * 0.08, C[1] - h * 0.24, 0, 0.8);
  },
  lampeBanquier(a, { l, p, h }) {
    a.plaque('metal', contour(l * 0.62, p * 0.9, 'arrondi', 36), 0, 0.018, 0.006); a.tour('metal', [[0.03, 0], [0.012, 0.03], [0.009, h * 0.5], [0.016, h * 0.56], [0.009, h * 0.62], [0.009, h * 0.86]], 0, 0.018, 0, 18);
    const n = 13;
    rangee(n, (i) => { const t0 = PI * (i / n); const t1 = PI * ((i + 1) / n); const r = p * 0.46; const P = (t, x) => [x, h - r * 0.8 + sin(t) * r * 0.8, cos(t) * r]; a.facette('abat', [P(t0, -l / 2), P(t0, l / 2), P(t1, l / 2), P(t1, -l / 2)], [0, sin((t0 + t1) / 2), cos((t0 + t1) / 2)]); a.facette('lumiere', [P(t0, -l / 2), P(t0, l / 2), P(t1, l / 2), P(t1, -l / 2)].map(([x, y, z]) => [x * 0.98, y - 0.004, z * 0.97]), [0, -sin((t0 + t1) / 2), -cos((t0 + t1) / 2)]); });
    a.tige('metal', [0.05, h * 0.62, 0], [0.05, h * 0.44, 0], 0.0015); a.boule('metal', 0.05, h * 0.43, 0, 0.006); a.lampe(0, h * 0.5, 0.05, 0.7);
  },
  organiseur(a, { l, p, h }) {
    a.boite('bois', 0, 0, 0, l, 0.014, p);
    for (const s of deuxCotes) a.boite('bois', s * (l / 2 - 0.005), 0, 0, 0.01, 0.045, p);
    a.cyl('pot', -l * 0.33, 0.014, 0, 0.034, 0.038, h * 0.5, 22); rangee(6, (i) => a.tige(['noir', 'accent', 'bois', 'metal', 'livre1', 'livre3'][i], [-l * 0.33 + cos(i) * 0.012, 0.03, sin(i) * 0.012], [-l * 0.33 + cos(i) * 0.034, h * (0.86 + (i % 3) * 0.07), sin(i) * 0.03], 0.0036));
    ['livre1', 'livre2', 'livre3'].forEach((k, i) => a.boite(k, l * 0.04, 0.014 + i * 0.017, 0, 0.15 - i * 0.012, 0.016, p * 0.86 - i * 0.012));
    a.dans(l * 0.36, 0.014, 0, 0, () => { pot(a, 0.036, 0.06); PLANTES.sansevieria(a, 0.11, h * 0.55, 0, 0.055, 0); });
  },
  panneauPerfore(a, { l, p, h }) {
    const z = -p / 2;
    a.boite('bois', 0, 0, z + 0.009, l, h, 0.018);
    const [nx, ny] = [round(l / 0.075), round(h / 0.075)];
    rangee(nx, (i) => rangee(ny, (j) => a.cyl('noir', -l / 2 + (l / nx) * (i + 0.5), (h / ny) * (j + 0.5), z + 0.0185, 0.006, 0.006, 0.001, 8, false, PI / 2)));
    const tab = (x, y, w) => { a.boite('assise', x, y, z + 0.018 + 0.06, w, 0.014, 0.12); return y + 0.014; };
    let y = tab(-l * 0.2, h * 0.52, l * 0.46); livres(a, -l * 0.41, y, z + 0.08, l * 0.22, h * 0.24, 6); vasePetit(a, -l * 0.08, y, z + 0.08);
    y = tab(l * 0.25, h * 0.3, l * 0.36); a.dans(l * 0.18, y, z + 0.08, 0, () => { pot(a, 0.04, 0.065); PLANTES.retombante(a, 0.2, 0.08, 0, 0.06, 0.01, h * 0.24); }); a.cyl('pot', l * 0.34, y, z + 0.08, 0.03, 0.034, 0.09, 18);
    rangee(3, (i) => { const x = -l * 0.36 + i * l * 0.1; a.tige('metal', [x, h * 0.4, z + 0.018], [x, h * 0.4, z + 0.05], 0.004); a.boite(['noir', 'metal', 'accent'][i], x, h * 0.4 - [0.2, 0.16, 0.18][i] * min(1, h), z + 0.036, 0.022, [0.2, 0.16, 0.18][i] * min(1, h), 0.008); });
    a.boite('literie', l * 0.26, h * 0.66, z + 0.02, l * 0.2, h * 0.24, 0.002); a.boite('livre1', l * 0.4, h * 0.72, z + 0.02, l * 0.1, h * 0.14, 0.002);
  },
  tableauLiege(a, { l, p, h }, o) {
    const b = 0.02;
    a.boite(o.blanc ? 'literie' : 'fibre', 0, b, -p / 2 + 0.006, l - 2 * b, h - 2 * b, 0.012);
    for (const y of [0, h - b]) a.boite('cadre', 0, y, 0, l, b, p);
    for (const s of deuxCotes) a.boite('cadre', s * (l / 2 - b / 2), b, 0, b, h - 2 * b, p);
    const z = -p / 2 + 0.014;
    if (o.blanc) {
      // planning du mois
      const [w, k] = [l - 0.1, h - 0.16];
      rangee(8, (i) => a.boite('noir', -w / 2 + (w * i) / 7, 0.05, z, 0.002, k, 0.001)); rangee(6, (i) => a.boite('noir', 0, 0.05 + (k * i) / 5, z, w, 0.002, 0.001));
      rangee(9, (i) => a.boite(['livre1', 'livre3', 'accent'][i % 3], -w / 2 + (w * ((i * 3) % 7) + w * 0.5) / 7, 0.05 + (k * ((i * 2) % 5) + k * 0.3) / 5, z, w / 7 - 0.02, k / 14, 0.001)); a.boite('noir', -w * 0.32, h - 0.09, z, w * 0.3, 0.02, 0.001);
      return;
    }
    [[-0.28, 0.5, 0.24, 0.34, 'literie', 0.03], [0.02, 0.56, 0.2, 0.28, 'livre1', -0.05], [0.29, 0.44, 0.24, 0.36, 'livre2', 0.02], [-0.18, 0.1, 0.3, 0.3, 'livre3', -0.02], [0.18, 0.1, 0.26, 0.26, 'literie', 0.05]].forEach(([x, y, w, k, lot, r]) => { a.boite(lot, x * l, y * h, z, w * l, k * h, 0.0015, 0, 0, r); a.boule('accent', x * l, y * h + k * h * 0.92, z + 0.006, 0.007, 0.007, 0.007, 8); });
  },
  rangeRevues(a, { l, p, h }) {
    const n = 3;
    rangee(n, (i) => {
      const [w, x] = [l / n - 0.008, -l / 2 + (l / n) * (i + 0.5)];
      const lot = ['livre1', 'bois', 'livre3'][i];
      const profil = [[-p / 2, 0], [p / 2, 0], [p / 2, h * 0.42], [p * 0.1, h], [-p / 2, h]];
      for (const s of deuxCotes) a.dans(x + s * (w / 2 - 0.004), 0, 0, -PI / 2, () => a.panneau(lot, profil, -0.002, 0.005));
      a.boite(lot, x, 0, p / 2 - 0.003, w, h * 0.42, 0.006); a.boite(lot, x, 0, -p / 2 + 0.003, w, h, 0.006);
      rangee(4, (q) => a.boite(['literie', 'livre2', 'livre1', 'literie'][q], x - w * 0.3 + q * w * 0.2, 0.006, -p * 0.04, w * 0.15, h * (0.86 + (q % 2) * 0.06), p * 0.78));
    });
  },
  corbeille(a, { l, h }) { const r = l / 2; a.voile('fibre', 0, 0, 0, r * 0.76, r, h, 30); a.cyl('fibre', 0, 0.003, 0, r * 0.76, r * 0.76, 0.008, 30); a.tore('metal', 0, h, 0, r, 0.006); rangee(5, (i) => a.boule('literie', cos(i * 2.4) * r * 0.36, h * 0.4 + i * 0.012, sin(i * 2.4) * r * 0.36, 0.045, 0.04, 0.045, 7)); },
  rehausse(a, { l, p, h }) { a.boite('bois', 0, h - 0.02, 0, l, 0.02, p); for (const s of deuxCotes) a.boite('bois', s * (l / 2 - 0.03), 0, 0, 0.02, h - 0.02, p); a.mobile('tiroir', [0, 0, p / 2], (d) => { a.boite('facade', 0, 0.006, p / 2 - 0.02, l - 0.1, h - 0.034, 0.014); a.boule('metal', 0, h * 0.42, p / 2 - 0.006, 0.009); if (d) boiteTiroir(a, 'bois', 0, 0.01, p / 2 - 0.028, l - 0.12, h - 0.05, p - 0.06, 'cuisson'); }, p * 0.5); },
  casque(a, { l, p, h }) {
    a.cyl('bois', 0, 0, 0, l * 0.36, l * 0.36, 0.018, 30); a.tige('bois', [0, 0.018, 0], [0, h * 0.9, 0], 0.011); a.coussin('bois', 0, h * 0.88, 0, l * 0.4, 0.024, 0.05, 0.01);
    const pts = []; rangee(17, (i) => { const t = PI * (i / 16); pts.push([cos(t) * l * 0.42, h * 0.56 + sin(t) * h * 0.4, 0]); }); a.tube('noir', pts, 0.009, 30, 8);
    for (const s of deuxCotes) { a.cyl('noir', s * l * 0.41, h * 0.46 - 0.012, 0, 0.042, 0.042, 0.026, 24, false, 0, PI / 2); a.cyl('cuir2', s * l * 0.35, h * 0.46 - 0.012, 0, 0.04, 0.036, 0.024, 24, false, 0, PI / 2); }
  },
  caissonRoulettes(a, { l, p, h }) {
    a.dans(0, 0.06, 0, 0, () => caisson(a, l, p, h - 0.12, { cols: [{ cases: [{ t: 't' }, { t: 't', h: 1.7 }] }], assise: 'suspendu', face: 'facade', bois: 'facade', poi: 'barre' }));
    a.coussin('tissu', 0, h - 0.062, 0, l, 0.062, p, 0.024);
    for (const x of deuxCotes) for (const z of deuxCotes) { a.cyl('noir', x * (l / 2 - 0.05), 0.014, z * (p / 2 - 0.05), 0.024, 0.024, 0.022, 16, false, 0, PI / 2); a.boite('metal', x * (l / 2 - 0.05), 0.045, z * (p / 2 - 0.05), 0.03, 0.016, 0.03); }
  },

  /* cellier */
  caveVin(a, { l, p, h }) {
    const e = 0.03;
    bacOuvert(a, 'carrosserie', 0, 0.04, -p / 2, p / 2 - 0.03, l, h - 0.04, e); a.boite('noir', 0, 0, -0.02, l - 0.04, 0.04, p - 0.1);
    a.boite('lumiere', 0, h - e - 0.008, p / 2 - 0.09, l * 0.6, 0.005, 0.02); a.lampe(0, h * 0.7, p / 2, 0.25);
    const n = max(3, round((h - 0.12) / 0.12)); const m = max(3, floor((l - 2 * e) / 0.092));
    rangee(n, (i) => {
      const y = 0.08 + ((h - 0.14) * i) / n;
      a.boite('bois', 0, y - 0.006, p / 2 - 0.05, l - 2 * e, 0.022, 0.018); a.boite('metal', 0, y, -0.02, l - 2 * e, 0.004, p - 0.12);
      rangee(m, (q) => { const x = -((l - 2 * e) / 2) + ((l - 2 * e) * (q + 0.5)) / m; a.cyl('noir', x, y + 0.04 - 0.14 + 0.006, -0.04, 0.037, 0.037, 0.28, 14, false, PI / 2); a.cyl(['livre1', 'livre2', 'livre3'][(q + i) % 3], x, y + 0.006, p / 2 - 0.09, 0.0155, 0.0155, 0.08, 12, false, PI / 2); });
    });
    a.mobile('gauche', [-l / 2, 0.04, p / 2], () => {
      const b = 0.045;
      for (const s of deuxCotes) a.boite('carrosserie', s * (l / 2 - b / 2), 0.042, p / 2 - 0.014, b, h - 0.044, 0.026);
      for (const y of [0.042, h - b]) a.boite('carrosserie', 0, y, p / 2 - 0.014, l - 2 * b, b, 0.026);
      a.boite('verre', 0, 0.042 + b, p / 2 - 0.014, l - 2 * b, h - 0.044 - 2 * b, 0.006); a.boite('metal', l / 2 - 0.022, h * 0.36, p / 2 + 0.022, 0.012, h * 0.3, 0.014);
      for (const y of [h * 0.38, h * 0.62]) a.boite('metal', l / 2 - 0.022, y, p / 2 + 0.008, 0.01, 0.012, 0.02);
    });
  },
  congelateur(a, { l, p, h }) {
    const t = h - 0.07;
    a.boite('noir', 0, 0, 0, l - 0.04, 0.04, p - 0.06);
    const k = a.mobile('couvercle', [0, t, -p / 2], () => { a.coussin('carrosserie', 0, t, 0, l, 0.07, p, 0.016); a.boite('metal', 0, t + 0.02, p / 2 + 0.006, l * 0.24, 0.022, 0.014); });
    if (!k) a.coussin('carrosserie', 0, 0.04, 0, l, t - 0.042, p, 0.014);
    else {
      const e = 0.05;
      for (const s of deuxCotes) a.boite('carrosserie', s * (l / 2 - e / 2), 0.04, 0, e, t - 0.04, p);
      for (const s of deuxCotes) a.boite('carrosserie', 0, 0.04, s * (p / 2 - e / 2), l - 2 * e, t - 0.04, e);
      a.boite('i-blanc', 0, 0.12, 0, l - 2 * e, 0.01, p - 2 * e);
      const n = max(2, floor((l - 0.1) / 0.24));
      rangee(n, (i) => rangee(2, (q) => { const x = -l / 2 + e + ((l - 2 * e) * (i + 0.5)) / n; const z = (q - 0.5) * (p - 0.12) * 0.48; a.coussin(TEINTES[(i * 2 + q) % 7], x, 0.13, z, ((l - 0.1) / n) * 0.86, t - 0.3 + ((i + q) % 2) * 0.05, (p - 0.12) * 0.42, 0.03); }));
      a.boite('i-inox', 0, t - 0.03, 0, l - 2 * e, 0.004, 0.004);
    }
    a.boite('noir', l * 0.36, h * 0.16, p / 2 + 0.001, 0.12, 0.05, 0.004); a.cyl('lumiere', l * 0.33, h * 0.185, p / 2 + 0.003, 0.005, 0.005, 0.003, 10, false, PI / 2);
  },
  armoireMenage(a, { l, p, h }, o) { caisson(a, l, p, h, { cols: [{ cases: [{ t: 'p', d: l > 0.7 ? 2 : 1 }] }], assise: 'socle', hp: 0.06, face: 'facade', bois: 'bois', style: o.facade || 'lisse', poi: 'barre', dedans: 'menage' }); },
  etendoir(a, { l, p, h }, o) {
    if (o.mural) {
      a.boite('bois', 0, h - 0.07, -p / 2 + 0.012, l, 0.07, 0.024);
      const n = 6;
      for (const s of deuxCotes) a.tige('metal', [s * (l / 2 - 0.04), h - 0.035, -p / 2 + 0.02], [s * (l / 2 - 0.04), h - 0.035, p / 2 - 0.01], 0.007);
      rangee(n, (i) => a.tige('metal', [-l / 2 + 0.04, h - 0.035, -p / 2 + 0.08 + ((p - 0.1) * i) / (n - 1)], [l / 2 - 0.04, h - 0.035, -p / 2 + 0.08 + ((p - 0.1) * i) / (n - 1)], 0.005));
      drap(a, 'coussin', -l * 0.22, h - 0.028, -p / 2 + 0.08 + (p - 0.1) * 0.8, l * 0.36, h - 0.08); drap(a, 'literie', l * 0.2, h - 0.028, -p / 2 + 0.08 + (p - 0.1) * 0.4, l * 0.4, h * 0.7); drap(a, 'plaid', l * 0.02, h - 0.028, -p / 2 + 0.08 + (p - 0.1) * 0.6, l * 0.16, h * 0.55);
      return;
    }
    const y = h - 0.02;
    for (const s of deuxCotes) {
      a.tige('metal', [s * l * 0.32, 0.012, -p / 2 + 0.03], [s * l * 0.32, y, p / 2 - 0.05], 0.009); a.tige('metal', [s * l * 0.3, 0.012, p / 2 - 0.03], [s * l * 0.3, y, -p / 2 + 0.05], 0.009);
      a.tige('metal', [s * l / 2, y + 0.0, -p / 2 + 0.03], [s * l / 2, y, p / 2 - 0.03], 0.007);
    }
    for (const s of deuxCotes) { a.tige('metal', [-l / 2, y, s * (p / 2 - 0.03)], [l / 2, y, s * (p / 2 - 0.03)], 0.007); a.tige('metal', [-l * 0.32, 0.012, s * (p / 2 - 0.03)], [l * 0.32, 0.012, s * (p / 2 - 0.03)], 0.009); }
    rangee(7, (i) => { const z = -p / 2 + 0.07 + ((p - 0.14) * i) / 6; a.tige('metal', [-l / 2, y, z], [l / 2, y, z], 0.003, 0.003, 6); });
    [[-0.3, 0, 'coussin', 0.62, 0.24], [0.04, 1, 'literie', 0.5, 0.3], [0.33, 4, 'livre3', 0.44, 0.2], [-0.1, 5, 'plaid', 0.55, 0.26], [-0.34, 4, 'livre1', 0.36, 0.16], [0.28, 6, 'literie', 0.6, 0.28]].forEach(([x, i, lot, long, w]) => drap(a, lot, x * l, y + 0.006, -p / 2 + 0.07 + ((p - 0.14) * i) / 6, w * l, long * h, 0.014));
  },
  tableRepasser(a, { l, p, h }) {
    const pts = [[-l / 2, -p / 2], [l * 0.16, -p / 2]]; rangee(13, (i) => { const t = -PI / 2 + (PI * i) / 12; pts.push([l * 0.16 + cos(t) * l * 0.34, sin(t) * p * 0.5 * (1 - 0.35 * cos(t))]); }); pts.push([-l / 2, p / 2]);
    a.plaque('tissu', pts, h - 0.035, 0.035, 0.012);
    for (const s of deuxCotes) { a.tige('metal', [-l * 0.36, 0.012, s * p * 0.36], [l * 0.22, h - 0.035, s * p * 0.22], 0.011); a.tige('metal', [l * 0.3, 0.012, s * p * 0.3], [-l * 0.3, h - 0.035, s * p * 0.24], 0.011); }
    a.tige('metal', [-l * 0.36, 0.012, -p * 0.42], [-l * 0.36, 0.012, p * 0.42], 0.011); a.tige('metal', [l * 0.3, 0.012, -p * 0.36], [l * 0.3, 0.012, p * 0.36], 0.011);
    // fer posé sur son talon
    a.dans(-l * 0.36, h, 0, 0, () => { a.boite('metal', 0, 0, 0, 0.012, 0.2, 0.1); a.coussin('accent', 0.045, 0.01, 0, 0.075, 0.17, 0.09, 0.03); a.tube('noir', [[0.07, 0.04, 0], [0.13, 0.05, 0], [0.13, 0.14, 0], [0.08, 0.16, 0]], 0.012, 16, 8); });
    a.coussin('coussin', l * 0.08, h, 0.01, l * 0.26, 0.05, p * 0.62, 0.016);
  },
  bacsTri(a, { l, p, h }, o) {
    const n = o.n || 3;
    const w = l / n;
    rangee(n, (i) => {
      const x = -l / 2 + w * (i + 0.5);
      const lot = ['livre1', 'livre3', 'livre2'][i % 3];
      const t = h - 0.05;
      const k = a.mobile('couvercle', [x, t, -p / 2 + 0.01], () => { a.coussin(lot, x, t, 0, w - 0.014, 0.05, p, 0.018); a.boite('noir', x, t + 0.012, p / 2 + 0.002, w * 0.3, 0.018, 0.01); });
      if (k) { for (const s of deuxCotes) { a.boite(lot, x + s * (w / 2 - 0.018), 0, 0, 0.016, t, p - 0.02); a.boite(lot, x, 0, s * (p / 2 - 0.018), w - 0.03, t, 0.016); } a.boite('i-fumee', x, t * 0.5, 0, w - 0.05, 0.006, p - 0.05); rangee(4, (q) => a.coussin(TEINTES[(q * 2 + i) % 7], x + (q % 2 - 0.5) * w * 0.4, t * 0.5, (floor(q / 2) - 0.5) * p * 0.4, w * 0.36, t * 0.24, p * 0.34, 0.03)); } else a.coussin(lot, x, 0, 0, w - 0.02, t - 0.002, p - 0.02, 0.02);
      a.cyl('literie', x, t * 0.55, p / 2 - 0.0095, 0.045, 0.045, 0.002, 26, false, PI / 2); a.tore(lot, x, t * 0.55, p / 2 - 0.007, 0.022, 0.004, 0, 20);
    });
  },
  casierBouteilles(a, { l, p, h }) {
    const m = max(2, round(l / 0.13)); const n = max(2, round(h / 0.13)); const [w, k, e] = [l / m, h / n, 0.014];
    rangee(m + 1, (i) => a.boite('bois', -l / 2 + e / 2 + ((l - e) * i) / m, 0, 0, e, h, p)); rangee(n + 1, (i) => a.boite('bois', 0, ((h - e) * i) / n, 0, l, e, p));
    rangee(m, (i) => rangee(n, (j) => { if ((i * 5 + j * 3) % 4 === 0) return; const [x, y] = [-l / 2 + w * (i + 0.5), k * j + e + 0.04]; a.cyl(['noir', 'verreabat'][(i + j) % 2], x, y - p * 0.36, -p * 0.08, 0.037, 0.037, p * 0.72, 14, false, PI / 2); a.cyl('noir', x, y - 0.035, p * 0.34, 0.015, 0.015, 0.07, 12, false, PI / 2); a.cyl(['livre1', 'livre2', 'livre3'][(i + j) % 3], x, y - 0.012, p * 0.4, 0.0165, 0.0165, 0.03, 12, false, PI / 2); }));
  },
  etagereBocaux(a, { l, p, h }) {
    const n = 3;
    for (const s of deuxCotes) a.boite('metal', s * l * 0.44, 0, -p / 2 + 0.006, 0.016, h - 0.1, 0.01);
    rangee(n, (i) => {
      const y = ((h - 0.24) * i) / (n - 1);
      a.boite('bois', 0, y, 0, l, 0.026, p); a.tige('metal', [-l / 2, y + 0.06, p / 2 - 0.006], [l / 2, y + 0.06, p / 2 - 0.006], 0.003); for (const s of deuxCotes) a.tige('metal', [s * (l / 2 - 0.004), y + 0.026, p / 2 - 0.006], [s * (l / 2 - 0.004), y + 0.06, p / 2 - 0.006], 0.003);
      const m = floor(l / 0.12);
      rangee(m, (q) => { const x = -l / 2 + (l * (q + 0.5)) / m; const k = [0.16, 0.12, 0.19, 0.14][(q + i) % 4]; const r = 0.042; a.cyl(['livre1', 'literie', 'livre3', 'livre2'][(q * 3 + i) % 4], x, y + 0.028, -0.004, r * 0.92, r * 0.92, k * 0.66, 14); a.cyl('verre', x, y + 0.026, -0.004, r, r, k, 14); a.cyl('couvercle', x, y + 0.026 + k, -0.004, r * 1.02, r * 1.02, 0.018, 14); });
    });
  },
  rangeBalais(a, { l, p, h }) {
    const z = -p / 2;
    a.boite('bois', 0, h - 0.14, z + 0.01, l, 0.06, 0.02);
    const outil = (x, fn) => { a.boite('metal', x, h - 0.125, z + 0.03, 0.03, 0.03, 0.02); fn(x); };
    outil(-l * 0.34, (x) => { a.tige('bois', [x, 0.2, z + 0.045], [x, h, z + 0.045], 0.011); a.boite('bois', x, 0.16, z + 0.05, 0.26, 0.04, 0.05); a.coussin('fibre', x, 0, z + 0.05, 0.27, 0.17, 0.05, 0.01); });
    outil(0, (x) => { a.tige('metal', [x, 0.16, z + 0.045], [x, h - 0.02, z + 0.045], 0.01); a.boite('noir', x, 0.13, z + 0.05, 0.2, 0.025, 0.06); a.coussin('literie', x, 0, z + 0.05, 0.22, 0.14, 0.06, 0.02); });
    outil(l * 0.32, (x) => { a.tige('metal', [x, h * 0.62, z + 0.04], [x, h - 0.1, z + 0.04], 0.006); a.boite('accent', x, h * 0.42, z + 0.04, 0.2, h * 0.2, 0.012); a.boite('accent', x, h * 0.42, z + 0.065, 0.2, 0.012, 0.06); for (const s of deuxCotes) a.boite('accent', x + s * 0.1, h * 0.42, z + 0.06, 0.006, h * 0.14, 0.05); a.boite('bois', x + 0.02, h * 0.5, z + 0.075, 0.024, h * 0.2, 0.02); a.coussin('fibre', x + 0.02, h * 0.43, z + 0.075, 0.07, h * 0.08, 0.03, 0.008); });
  },
  lessive(a, { l, p, h }) {
    a.boite('bois', 0, 0, 0, l, 0.012, p); for (const s of deuxCotes) { a.boite('bois', s * (l / 2 - 0.005), 0, 0, 0.01, 0.04, p); a.boite('bois', 0, 0, s * (p / 2 - 0.005), l, 0.04, 0.01); }
    a.coussin('pot', -l * 0.3, 0.012, 0, 0.13, h * 0.74, 0.085, 0.025); a.tube('pot', [[-l * 0.3 + 0.02, h * 0.78, 0], [-l * 0.3 + 0.07, h * 0.8, 0], [-l * 0.3 + 0.075, h * 0.56, 0], [-l * 0.3 + 0.05, h * 0.5, 0]], 0.012, 16, 8); a.cyl('accent', -l * 0.3 - 0.025, h * 0.74, 0, 0.026, 0.024, 0.05, 18);
    a.cyl('literie', 0, 0.014, 0, 0.05, 0.05, h * 0.36, 20); a.cyl('verre', 0, 0.012, 0, 0.055, 0.055, h * 0.56, 20); a.cyl('couvercle', 0, 0.012 + h * 0.56, 0, 0.057, 0.057, 0.022, 20);
    flacon(a, 'verreabat', l * 0.2, 0.012, 0, 0.032, h * 0.8, false); a.boite('noir', l * 0.2 + 0.014, h * 0.76, 0, 0.07, 0.024, 0.02); a.boite('noir', l * 0.2 + 0.03, h * 0.68, 0, 0.008, 0.05, 0.012);
    rangee(3, (i) => a.coussin(['coussin', 'plaid', 'literie'][i], l * 0.38, 0.012 + i * 0.024, 0, 0.09, 0.025, p * 0.7, 0.009));
  },
  caisses(a, { l, p, h }, o) {
    const n = o.n || 3; const k = h / n;
    rangee(n, (i) => a.dans(0, k * i, 0, i % 2 ? 0.03 : -0.02, () => {
      const [w, d] = [l * 0.97, p * 0.96]; const b = k * 0.24;
      for (const q of [0.06, 0.38, 0.7]) { for (const s of deuxCotes) { a.boite('bois', 0, k * q, s * (d / 2 - 0.006), w, b, 0.012); a.boite('bois', s * (w / 2 - 0.006), k * q, 0, 0.012, b, d - 0.024); } }
      for (const s of deuxCotes) for (const z of deuxCotes) a.boite('bois', s * (w / 2 - 0.024), 0, z * (d / 2 - 0.022), 0.024, k * 0.97, 0.022);
      a.boite('bois', 0, k * 0.04, 0, w - 0.02, 0.01, d - 0.02);
      if (i === n - 1) rangee(12, (q) => a.boule(['fruit1', 'fruit2', 'livre1'][q % 3], -w * 0.36 + (q % 4) * w * 0.24, k * 0.62 + (q % 2) * 0.02, -d * 0.28 + floor(q / 4) * d * 0.28, 0.048, 0.044, 0.048, 10));
      else rangee(5, (q) => bouteille(a, -w * 0.36 + q * w * 0.18, k * 0.05, (q % 2 - 0.5) * d * 0.3, ['i-vert', 'i-jaune', 'i-blanc'][q % 3], k * 0.8, 0.033));
    }));
  },
  escabeau(a, { l, p, h }) {
    const n = max(2, round(h / 0.26));
    for (const s of deuxCotes) { a.tige('structure', [s * (l / 2 - 0.02), 0, p / 2 - 0.02], [s * (l / 2 - 0.05), h - 0.02, -0.02], 0.015, 0.015, 10); a.tige('structure', [s * (l / 2 - 0.03), 0, -p / 2 + 0.02], [s * (l / 2 - 0.06), h - 0.06, -0.03], 0.012, 0.012, 10); }
    rangee(n, (i) => { const t = (i + 1) / n; a.boite('bois', 0, h * t - 0.024, (p / 2 - 0.02) * (1 - t) - 0.02 * t, l - 0.06 - t * 0.05, 0.024, i === n - 1 ? 0.24 : 0.13); });
    a.tige('structure', [-l / 2 + 0.04, h * 0.3, -p * 0.36], [l / 2 - 0.04, h * 0.3, -p * 0.36], 0.008);
  },
  chariotPaniers(a, { l, p, h }) {
    const n = 3;
    for (const x of deuxCotes) for (const z of deuxCotes) { a.tige('metal', [x * (l / 2 - 0.012), 0.06, z * (p / 2 - 0.012)], [x * (l / 2 - 0.012), h, z * (p / 2 - 0.012)], 0.009); a.cyl('noir', x * (l / 2 - 0.012), 0.004, z * (p / 2 - 0.012), 0.026, 0.026, 0.022, 14, false, 0, PI / 2); }
    rangee(n, (i) => { const k = (h - 0.12) / n; const y = 0.08 + k * i; panier(a, 0, y, 0, l - 0.04, p - 0.04, k * 0.62); rangee(3, (q) => a.coussin(['coussin', 'literie', 'plaid', 'livre3'][(q + i) % 4], -l * 0.24 + q * l * 0.24, y + k * 0.34, (q % 2) * 0.04 - 0.02, l * 0.27, k * 0.36, p * 0.6, 0.04)); });
    for (const s of deuxCotes) a.tige('metal', [-l / 2 + 0.012, h, s * (p / 2 - 0.012)], [l / 2 - 0.012, h, s * (p / 2 - 0.012)], 0.009);
  },
  colonneLinge(a, { l, p, h }, o) {
    // habillage : machine en bas, niche à panier, placard au-dessus
    const [hm, wm] = [0.86, min(0.62, l - 0.05)];
    for (const s of deuxCotes) a.boite('facade', s * (l / 2 - 0.011), 0, 0, 0.022, h, p);
    a.boite('plan', 0, hm + 0.02, 0, l - 0.044, 0.026, p); a.boite('facade', 0, 0, -p / 2 + 0.006, l - 0.044, h, 0.012);
    a.dans(0, 0, -0.01, 0, () => FABRIQUE.laveLinge(a, { l: wm - 0.02, p: p - 0.04, h: hm }, {}));
    const y = hm + 0.046; const niche = min(0.36, (h - y) * 0.36);
    panier(a, -l * 0.02, y, 0, l * 0.6, p * 0.62, niche * 0.6); a.coussin('coussin', -l * 0.02, y + niche * 0.36, 0, l * 0.5, niche * 0.34, p * 0.46, 0.05);
    a.dans(0, y + niche, 0, 0, () => caisson(a, l - 0.044, p, h - y - niche, { cols: [{ cases: [{ t: 'p', d: 2 }] }], assise: 'suspendu', bois: 'facade', face: 'facade', haut: true, sansDessus: true, poi: 'barre', style: o.facade || 'lisse', dedans: 'menage' }));
  },

  /* projecteurs d'ambiance */
  projecteur(a, { l, p, h }, o) {
    const reg = { a: 24, i: 8, f: 1, ...(o.halo || {}) };
    if (o.style === 'dome') {
      const r = min(l, p) / 2;
      a.cyl('structure', 0, 0, 0, r * 0.9, r, h * 0.34, 40); a.tore('metal', 0, h * 0.34, 0, r * 0.98, 0.004, PI / 2, 40);
      a.tour('projcentre', Array.from({ length: 11 }, (_, i) => [cos((i / 20) * PI) * r * 0.94, h * 0.34 + sin((i / 20) * PI) * h * 0.62]), 0, 0, 0, 36); rangee(16, (i) => a.boule(i % 3 ? 'projtour' : 'projbord', cos(i * 2.4) * r * 0.66, h * (0.7 + (i % 4) * 0.05), sin(i * 2.4) * r * 0.66, r * 0.07, r * 0.07, r * 0.07, 8));
      a.projette(0, h + 0.02, 0, [0, 1, sin((reg.i * PI) / 180)], { ...reg, a: min(58, reg.a * 2.2), motif: o.motif });
      return;
    }
    const tete = min(l, p) * (o.style === 'trepied' ? 0.25 : 0.5);
    const y = h - tete;
    if (o.style === 'trepied') {
      // pieds souples en perles, rotule, comme un petit trépied photo
      rangee(3, (i) => { const t = PI / 2 + (i * PI * 2) / 3 + PI; const n = 8; const q = y - tete - 0.02; rangee(n, (k) => { const u = (k + 0.4) / n; a.boule('structure', cos(t) * l * 0.46 * u ** 1.15, q * (1 - u) + 0.012, sin(t) * p * 0.46 * u ** 1.15, 0.0125, 0.0145, 0.0125, 10); }); a.boule('metal', cos(t) * l * 0.47, 0.009, sin(t) * p * 0.47, 0.011, 0.009, 0.011, 10); });
      a.cyl('structure', 0, y - tete - 0.035, 0, 0.022, 0.017, 0.022, 18); a.boule('structure', 0, y - tete - 0.004, 0, 0.012); a.tige('metal', [0, y - tete, 0], [0, y, 0], 0.005); a.cyl('structure', 0.022, y - tete - 0.02, 0, 0.007, 0.007, 0.016, 12, false, 0, PI / 2);
      a.tube('noir', [[0, y, -0.02], [-l * 0.16, y * 0.6, -0.05], [-l * 0.34, y * 0.16, -0.03], [-l * 0.46, 0.004, 0.02]], 0.0026, 22, 6);
    } else if (o.style === 'pied') {
      a.cyl('structure', 0, 0, 0, l * 0.5, l * 0.5, 0.018, 36); a.tige('structure', [0, 0.018, 0], [0, y - tete * 0.4, 0], 0.009, 0.009, 14); a.boule('metal', 0, y - tete * 0.4, 0, 0.014);
      for (const s of deuxCotes) a.tige('structure', [0, y - tete * 0.4, 0], [s * tete * 0.98, y, 0], 0.005);
    } else {
      a.cyl('structure', 0, 0, 0, l * 0.3, l * 0.34, 0.014, 34); for (const s of deuxCotes) a.tube('structure', [[s * l * 0.1, 0.01, 0], [s * tete * 1.1, y * 0.5, 0], [s * tete * 1.02, y, 0]], 0.0055, 14, 8);
    }
    const [r, e] = [tete, o.style === 'pied' ? 0.06 : 0.05];
    a.penche(0, y, 0, (-reg.i * PI) / 180, () => {
      a.cyl('structure', 0, -e / 2, 0, r * 0.94, r, e, 34, false, PI / 2); a.tore('metal', 0, 0, e / 2, r * 0.96, 0.004, 0, 34);
      [['projtour', 0.9, 0], ['projbord', 0.76, 0.0015], ['projcentre', 0.6, 0.003]].forEach(([lot, k, z]) => a.cyl(lot, 0, -0.001, e / 2 + z + 0.001, r * k, r * k, 0.002, 34, false, PI / 2));
      a.projette(0, 0, e / 2 + 0.012, [0, 0, 1], { ...reg, motif: o.motif });
    });
  }
};

/* contenus propres à ces meubles */
CONTENUS.soin = (a, c, bois) => etages(a, c, bois, 0.22, (y, i) => { const n = max(2, floor(c.w / 0.075)); const z = (c.z0 + c.z1) / 2; rangee(n, (q) => { const x = c.x - c.w / 2 + (c.w * (q + 0.5)) / n; if ((q + i) % 3 === 2) a.cyl('i-blanc', x, y, z, 0.027, 0.027, 0.04, 16); else bouteille(a, x, y, z, ['i-lin', 'i-jaune', 'i-bleu', 'i-blanc'][(q + i * 2) % 4], 0.13 + ((q + i) % 2) * 0.03, 0.021); }); });
CONTENUS.menage = (a, c, bois) => {
  const z = (c.z0 + c.z1) / 2;
  if (c.h < 1.2) { CONTENUS.epicerie(a, c, bois); return; }
  // balai d'un côté, tablettes de l'autre
  const x0 = c.x - c.w * 0.3;
  a.tige('i-bois', [x0, c.y + 0.12, z], [x0, c.y + min(1.35, c.h - 0.1), z], 0.011); a.boite('i-bois', x0, c.y + 0.1, z, c.w * 0.3, 0.035, 0.05); a.coussin('i-lin', x0, c.y, z, c.w * 0.31, 0.11, 0.05, 0.01);
  a.cyl('i-bleu', x0, c.y + 0.002, c.z1 - 0.12, 0.085, 0.105, 0.2, 22);
  a.boite(bois, c.x + c.w * 0.02, c.y, z, 0.016, c.h - 0.02, c.z1 - c.z0 - 0.04);
  etages(a, { ...c, x: c.x + c.w * 0.27, w: c.w * 0.44 }, bois, 0.34, (y, i, h) => { if (i % 3 === 2) { linge(a, c.x + c.w * 0.27, y, z, c.w * 0.34, 4, i); return; } const n = max(2, floor((c.w * 0.44) / 0.1)); rangee(n, (q) => bouteille(a, c.x + c.w * 0.05 + (c.w * 0.44 * (q + 0.5)) / n, y, z, TEINTES[(q + i * 2) % 7], min(0.26, h - 0.04), 0.036)); });
};
