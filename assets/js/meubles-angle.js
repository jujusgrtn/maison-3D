/* Meubles d'angle et socles. Le coin du mur est toujours derrière à gauche : (-l/2, -p/2). */
import {
  PLANTES, TEINTES, boiteTiroir, bouteille, caisson, contour, deuxCotes, facade, livres, panier, poignee, pot, rangee, robinet, vasePetit
} from './meubles.js?v=18';

const { PI, atan2, cos, floor, hypot, max, min, round, sin } = Math;
const HABITS = ['livre1', 'livre2', 'livre3', 'coussin'];

/** Contour à pan coupé ; q : largeur des petits côtés, e : retrait. */
const pan = (l, p, q, e = 0) => [[-l / 2 + e, -p / 2 + e], [l / 2 - e, -p / 2 + e], [l / 2 - e, -p / 2 + q - e * 0.42], [-l / 2 + q - e * 0.42, p / 2 - e], [-l / 2 + e, p / 2 - e]];
/** Quart de rond, l'angle droit dans le coin. */
function quart(l, p, e = 0) {
  const pts = [[-l / 2 + e, -p / 2 + e]];
  rangee(19, (i) => { const t = (PI / 2) * (i / 18); pts.push([-l / 2 + e + cos(t) * (l - 2 * e), -p / 2 + e + sin(t) * (p - 2 * e)]); });
  return pts;
}
/** Équerre : deux ailes de profondeurs q (le long du dos) et r (le long du côté gauche). */
const equerre = (l, p, q, r = q) => [[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, -p / 2 + q], [-l / 2 + r, -p / 2 + q], [-l / 2 + r, p / 2], [-l / 2, p / 2]];

/** Exécute fn devant le pan coupé : x le long de la façade, z vers la pièce ; w : largeur de la façade. */
function facadePan(a, l, p, q, fn) {
  const w = hypot(l - q, p - q);
  a.dans((-l / 2 + q + l / 2) / 2, 0, (-p / 2 + q + p / 2) / 2, atan2(p - q, l - q), () => fn(w));
}
/** Corps à pan coupé : fond, petits côtés, dessus et dessous. */
function corpsPan(a, l, p, y0, y1, q, { bois = 'bois', dessus = bois, tablettes = 0, e = 0.02 } = {}) {
  a.plaque(bois, pan(l, p, q, 0.004), y0, e, 0);
  a.plaque(dessus, pan(l, p, q), y1 - e, e, 0.002);
  a.boite(bois, 0, y0, -p / 2 + 0.006, l - 0.008, y1 - y0 - e, 0.012);
  a.boite(bois, -l / 2 + 0.006, y0, 0, 0.012, y1 - y0 - e, p - 0.008);
  a.boite(bois, l / 2 - e / 2, y0, -p / 2 + q / 2, e, y1 - y0 - e, q);
  a.boite(bois, -l / 2 + q / 2, y0, p / 2 - e / 2, q, y1 - y0 - e, e);
  rangee(tablettes, (i) => a.plaque(bois, pan(l, p, q, 0.022), y0 + ((y1 - y0) * (i + 1)) / (tablettes + 1) - 0.008, 0.016, 0));
}
/** Objets variés, posés vers le coin. */
function deco(a, l, p, y, i, h) {
  const k = min(l, p);
  const [x, z] = [-l / 2 + k * 0.42, -p / 2 + k * 0.42];
  if (i % 4 === 0) a.dans(x, y, z, 0, () => { pot(a, k * 0.13, k * 0.2); PLANTES.retombante(a, k * 0.5, k * 0.24, 0, k * 0.19, 0.01, min(0.24, h * 0.7)); });
  else if (i % 4 === 1) { livres(a, -l / 2 + 0.05, y, -p / 2 + 0.1, k * 0.52, min(0.22, h - 0.05), i + 2); a.boule('pot', -l / 2 + k * 0.2, y + 0.045, -p / 2 + k * 0.52, 0.045); } else if (i % 4 === 2) { rangee(3, (q) => a.boite(HABITS[q], x, y + q * 0.024, z, k * 0.44 - q * 0.02, 0.023, k * 0.32 - q * 0.015, 0, PI / 4)); vasePetit(a, x, y + 0.072, z); } else { a.tour('pot', [[k * 0.09, 0], [k * 0.14, 0.05], [k * 0.13, 0.1], [k * 0.05, 0.16], [k * 0.06, 0.18], [0, 0.18]], x, y, z, 22); a.cyl('literie', x + k * 0.22, y, z - k * 0.1, 0.03, 0.03, 0.08, 16); }
}
/** Vêtements sur une tringle, le long de x. */
function penderie(a, x0, x1, y, z, long, prof) {
  a.tige('metal', [x0, y, z], [x1, y, z], 0.012, 0.012, 12);
  const n = max(3, floor((x1 - x0) / 0.09));
  rangee(n, (i) => {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    const h = [0.8, 0.95, 0.72, 1, 0.86][i % 5] * long;
    a.tige('metal', [x, y, z], [x, y - 0.05, z], 0.002);
    a.coussin(HABITS[(i * 3 + floor(i / 2)) % 4], x, y - 0.05 - h, z, 0.036, h, prof, 0.016);
  });
}
function piles(a, x, y, z, w, n, k) { rangee(n, (i) => a.coussin(HABITS[(i + k) % 4], x, y + i * 0.046, z, w, 0.047, 0.28, 0.016)); }

export const FABRIQUE_ANGLE = {
  /** Étagère en quart de rond, posée au sol ou suspendue. */
  quartRond(a, { l, p, h }, o) {
    const n = o.n || 5;
    const e = 0.022;
    rangee(n, (i) => {
      const y = o.mural ? ((h - e) * i) / max(1, n - 1) : 0.06 + ((h - e - 0.06) * i) / (n - 1);
      a.plaque('bois', quart(l, p), y, e, 0.002);
      const suite = ((h - 0.06) / (n - 1)) - e;
      if (i < n - 1 || o.mural || h < 1.2) deco(a, l, p, y + e, i + (o.k || 0), o.mural && i === n - 1 ? 0.25 : suite);
    });
    if (o.mural) return;
    if (o.metal) for (const [x, z] of [[-l / 2 + 0.02, -p / 2 + 0.02], [l / 2 - 0.02, -p / 2 + 0.02], [-l / 2 + 0.02, p / 2 - 0.02], [-l / 2 + l * 0.7, -p / 2 + p * 0.7]]) a.tige('metal', [x, 0, z], [x, h, z], 0.009, 0.009, 12);
    else { a.boite('bois', 0, 0, -p / 2 + 0.008, l, h, 0.016); a.boite('bois', -l / 2 + 0.008, 0, 0, 0.016, h, p); a.plaque('bois', quart(l, p, 0.02), 0, 0.06, 0); }
  },
  /** Meuble à pan coupé : portes, tiroirs, vitrine ou niche. */
  panCoupe(a, { l, p, h }, o) {
    const q = min(l, p) * (o.q || 0.46);
    const y0 = o.assise === 'suspendu' ? 0 : (o.hp || 0.08);
    if (o.assise === 'pieds') {
      for (const [x, z] of [[-l / 2 + 0.06, -p / 2 + 0.06], [l / 2 - 0.06, -p / 2 + 0.06], [-l / 2 + 0.06, p / 2 - 0.06], [l / 2 - 0.08, -p / 2 + q - 0.07], [-l / 2 + q - 0.07, p / 2 - 0.08]]) a.cyl('pied', x, 0, z, 0.012, 0.018, y0, 14);
    } else if (y0) a.plaque(o.socle || 'bois', pan(l, p, q, 0.035), 0, y0, 0);
    const bois = o.bois || 'bois';
    const etages = o.tablettes ?? max(1, round((h - y0) / 0.4) - 1);
    const haut = o.niche ? y0 + (h - y0) * (1 - o.niche) : h;
    corpsPan(a, l, p, y0, h, q, { bois, dessus: o.plan || bois, tablettes: 0 });
    if (o.niche) { a.plaque(bois, pan(l, p, q, 0.012), haut - 0.01, 0.02, 0); deco(a, l, p, haut + 0.01, o.k || 1, h - haut); }
    const H = haut - y0;
    let vu = o.vitre ? 1 : 0;
    facadePan(a, l, p, q, (w) => {
      if (o.tiroirs) {
        const n = o.tiroirs;
        rangee(n, (i) => {
          const [y, hh] = [y0 + 0.012 + ((H - 0.024) * i) / n, (H - 0.024) / n];
          a.mobile('tiroir', [0, y, 0], (k) => {
            facade(a, 'facade', 0, y, -0.012, w, hh, o.facade || 'lisse');
            poignee(a, 'metal', 0, y + hh * 0.62, 0.006, o.poi || 'barre', 'h');
            if (k) boiteTiroir(a, bois, 0, y + 0.014, -0.012, w - 0.1, hh * 0.6, min(0.42, p * 0.45), o.dedans || 'divers');
          }, min(0.36, p * 0.4));
        });
        return;
      }
      const nb = w > 0.66 ? 2 : 1;
      rangee(nb, (i) => {
        const lw = w / nb;
        const cx = -w / 2 + lw * (i + 0.5);
        const cote = nb === 2 ? (i ? -1 : 1) : 1;
        const k = a.mobile(cote > 0 ? 'gauche' : 'droite', [cx - (cote * lw) / 2, y0, 0], () => {
          facade(a, 'facade', cx, y0 + 0.012, -0.012, lw, H - 0.024, o.vitre ? 'vitre' : (o.facade || 'lisse'));
          poignee(a, 'metal', cx + cote * (lw / 2 - 0.045), H > 1.2 ? 1.02 : (o.assise === 'suspendu' ? y0 + 0.14 : haut - 0.16), 0.006, o.poi || 'barre', 'v');
        });
        vu = max(vu, k);
      });
    });
    if (!vu) return;
    if (o.dressing) {
      a.plaque(bois, pan(l, p, q, 0.022), y0 + H - 0.38, 0.018, 0);
      a.dans(-l * 0.06, 0, -p * 0.06, PI / 4, () => { penderie(a, -l * 0.42, l * 0.42, y0 + H - 0.46, 0, min(1.05, H - 0.9), 0.4); piles(a, -l * 0.14, y0 + H - 0.36, 0, 0.32, 4, 1); piles(a, l * 0.2, y0 + 0.02, 0, 0.3, 3, 2); });
      return;
    }
    rangee(etages, (i) => a.plaque(o.vitre ? 'verre' : bois, pan(l, p, q, 0.022), y0 + (H * (i + 1)) / (etages + 1) - 0.007, 0.014, 0));
    rangee(etages + 1, (i) => {
      const y = y0 + (H * i) / (etages + 1) + 0.021;
      const hh = H / (etages + 1) - 0.03;
      const k = min(l, p);
      if (o.dedans === 'epicerie') rangee(5, (r) => bouteille(a, -l / 2 + k * (0.16 + (r % 3) * 0.19), y, -p / 2 + k * (0.18 + floor(r / 3) * 0.2 + (r % 3 === 2 ? 0 : 0.03)), TEINTES[(r + i * 2) % 7], min(0.26, hh), 0.034));
      else if (o.dedans === 'linge') a.dans(-l * 0.1, 0, -p * 0.1, PI / 4, () => rangee(k > 0.6 ? 2 : 1, (r) => piles(a, k > 0.6 ? (r - 0.5) * k * 0.4 : 0, y, 0, min(0.32, k * 0.4), max(2, min(4, floor(hh / 0.05))), r + i)));
      else if (o.dedans === 'vaisselle') a.dans(-l * 0.1, 0, -p * 0.1, PI / 4, () => rangee(3, (r) => { const x = (r - 1) * k * 0.3; if ((i + r) % 2) rangee(5, (s) => a.cyl('blanc', x, y + s * 0.012, 0, k * 0.075, k * 0.12, 0.013, 20)); else a.tour('pot', [[k * 0.05, 0], [k * 0.08, 0.04], [k * 0.09, 0.1], [k * 0.05, 0.15], [0, 0.15]], x, y, 0, 18); }));
      else deco(a, l, p, y, i + (o.k || 0), hh);
    });
  },
  /** Bibliothèque en équerre, garnie. */
  bibliothequeAngle(a, { l, p, h }, o) {
    const q = min(0.34, min(l, p) * 0.4);
    const e = 0.024;
    const n = max(2, round(h / 0.37));
    const pas = (h - 0.06 - e) / n;
    a.plaque('bois', equerre(l, p, q), 0, 0.06, 0);
    rangee(n + 1, (i) => a.plaque('bois', equerre(l, p, q), 0.06 + pas * i, e, 0.001));
    a.boite('bois', 0, 0.06, -p / 2 + 0.005, l, h - 0.06, 0.01);
    a.boite('bois', -l / 2 + 0.005, 0.06, 0, 0.01, h - 0.06, p);
    a.boite('bois', l / 2 - e / 2, 0.06, -p / 2 + q / 2, e, h - 0.06, q);
    a.boite('bois', -l / 2 + q / 2, 0.06, p / 2 - e / 2, q, h - 0.06, e);
    const ailes = [[l - q, (fn) => a.dans(-l / 2 + q + (l - q) / 2, 0, -p / 2 + q / 2, 0, fn)], [p - q, (fn) => a.dans(-l / 2 + q / 2, 0, -p / 2 + q + (p - q) / 2, PI / 2, fn)]];
    ailes.forEach(([long, dans], s) => dans(() => {
      const m = max(1, round(long / 0.62));
      rangee(m, (r) => {
        const w = long / m;
        const x = -long / 2 + w * (r + 0.5);
        if (r) a.boite('bois', x - w / 2, 0.06, 0, e * 0.8, h - 0.06, q - 0.01);
        rangee(n, (i) => {
          const y = 0.06 + pas * i + e;
          const g = (i * 2 + r + s * 3) % 5;
          if (o.vide) return;
          if (o.bocaux) {
            const c = floor((w - 0.08) / 0.12);
            if (g % 2 === 0) rangee(c, (t) => { const xx = x - w / 2 + 0.05 + ((w - 0.1) * (t + 0.5)) / c; const hh = [0.15, 0.11, 0.18][(t + i) % 3]; a.cyl(HABITS[(t * 2 + i) % 3], xx, y + 0.002, 0.03, 0.04, 0.04, hh * 0.66, 14); a.cyl('verre', xx, y, 0.03, 0.044, 0.044, hh, 14); a.cyl('couvercle', xx, y + hh, 0.03, 0.045, 0.045, 0.018, 14); });
            else panier(a, x, y, 0.01, w - 0.1, q - 0.08, pas * 0.58);
            return;
          }
          if (g === 0 || g === 3) livres(a, x - w / 2 + 0.03, y, 0, w * 0.86, min(0.26, pas - e - 0.03), i * 3 + r + s + 1);
          else if (g === 1) { livres(a, x - w / 2 + 0.03, y, 0, w * 0.4, min(0.24, pas - e - 0.03), i + r + 5); a.dans(x + w * 0.2, y, 0.02, 0, () => { pot(a, 0.055, 0.09); PLANTES.retombante(a, 0.26, 0.1, 0, 0.085, 0.01, 0.2); }); } else if (g === 2) panier(a, x, y, 0, w - 0.08, q - 0.07, pas * 0.56);
          else { rangee(3, (t) => a.boite(HABITS[t], x - w * 0.16, y + t * 0.026, 0.02, 0.26 - t * 0.02, 0.025, 0.19 - t * 0.015)); vasePetit(a, x + w * 0.22, y, 0.02); }
        });
      });
    }));
  },
  /** Dressing ouvert en équerre : deux penderies et des étagères. */
  dressingAngle(a, { l, p, h }, o) {
    const q = min(0.55, min(l, p) * 0.45);
    const e = 0.022;
    a.plaque('bois', equerre(l, p, q), 0, 0.07, 0);
    a.plaque('bois', equerre(l, p, q), h - e, e, 0.001);
    a.plaque('bois', equerre(l, p, q), h - 0.4, e, 0.001);
    a.boite('bois', 0, 0.07, -p / 2 + 0.005, l, h - 0.07, 0.01);
    a.boite('bois', -l / 2 + 0.005, 0.07, 0, 0.01, h - 0.07, p);
    a.boite('bois', l / 2 - e / 2, 0.07, -p / 2 + q / 2, e, h - 0.07, q);
    a.boite('bois', -l / 2 + q / 2, 0.07, p / 2 - e / 2, q, h - 0.07, e);
    const etag = 0.42; // colonne d'étagères au bout de l'aile du fond
    const xe = l / 2 - etag;
    a.boite('bois', xe, 0.07, -p / 2 + q / 2, e, h - 0.47, q - 0.01);
    rangee(3, (i) => a.mobile('tiroir', [xe + etag / 2, 0.09 + i * 0.2, -p / 2 + q], (k) => {
      facade(a, 'facade', xe + etag / 2 - 0.002, 0.09 + i * 0.2, -p / 2 + q - 0.02, etag - e - 0.004, 0.2, 'lisse');
      poignee(a, 'metal', xe + etag / 2, 0.2 + i * 0.2, -p / 2 + q - 0.002, 'barre', 'h');
      if (k) boiteTiroir(a, 'bois', xe + etag / 2, 0.1 + i * 0.2, -p / 2 + q - 0.02, etag - 0.08, 0.13, q - 0.08, 'linge');
    }, 0.36));
    a.boite('bois', xe + etag / 2, 0.69, -p / 2 + q / 2, etag - e, 0.018, q - 0.01);
    const m = max(1, round((h - 1.12) / 0.33));
    rangee(m, (i) => { const y = 0.708 + ((h - 1.11) * i) / m; if (i) a.boite('bois', xe + etag / 2, y - 0.018, -p / 2 + q / 2, etag - e, 0.018, q - 0.01); if (!o.vide) piles(a, xe + etag / 2, y, -p / 2 + q / 2, 0.32, 3, i); });
    if (o.vide) { a.tige('metal', [-l / 2 + 0.02, h - 0.48, -p / 2 + q / 2], [xe, h - 0.48, -p / 2 + q / 2], 0.012); a.tige('metal', [-l / 2 + q / 2, h - 0.48, -p / 2 + q * 0.6], [-l / 2 + q / 2, h - 0.48, p / 2 - e], 0.012); return; }
    penderie(a, -l / 2 + 0.06, xe - 0.01, h - 0.48, -p / 2 + q / 2, min(1.1, h - 0.8), min(0.44, q - 0.08));
    a.dans(-l / 2 + q / 2, 0, -p / 2 + q + (p - q) / 2, PI / 2, () => penderie(a, -(p - q) / 2 + 0.03, (p - q) / 2 - 0.06, h - 0.48, 0, min(0.95, h - 0.9), min(0.44, q - 0.08)));
    rangee(max(1, floor((p - q) / 0.3)), (i) => { for (const s of deuxCotes) a.coussin(HABITS[i % 3], -l / 2 + q * 0.62, 0.07, -p / 2 + q + 0.12 + i * 0.28 + s * 0.045, 0.24, 0.075, 0.075, 0.03); });
    a.boite('livre2', -l * 0.2, h - 0.378, -p / 2 + q / 2, 0.36, 0.2, 0.32); a.boite('livre3', l * 0.14, h - 0.378, -p / 2 + q / 2, 0.3, 0.16, 0.3);
    if (o.led) { a.boite('lumiere', 0, h - 0.402, -p / 2 + q - 0.03, l - 0.1, 0.004, 0.012); a.lampe(0, h - 0.6, 0, 0.5); }
  },
  /** Banquette de repas en équerre, avec coussins. */
  banquetteAngle(a, { l, p, h }) {
    const q = min(0.5, min(l, p) * 0.45);
    const s = 0.4;
    a.plaque('noir', equerre(l - 0.02, p - 0.02, q - 0.05), 0, 0.05, 0);
    a.plaque('facade', equerre(l, p, q), 0.05, s - 0.05, 0.001);
    const m = round(l / 0.42);
    rangee(m - 1, (i) => { const x = -l / 2 + q + ((l - q) * i) / (m - 1); if (i) a.boite('noir', x, 0.06, -p / 2 + q + 0.0006, 0.004, s - 0.07, 0.001); });
    a.boite('facade', 0, s, -p / 2 + 0.02, l, h - s, 0.04);
    a.boite('facade', -l / 2 + 0.02, s, 0, 0.04, h - s, p);
    a.coussin('tissu', q / 2, s, -p / 2 + q / 2 + 0.02, l - q - 0.01, 0.07, q - 0.05, 0.025);
    a.coussin('tissu', -l / 2 + q / 2 + 0.02, s, 0, q - 0.05, 0.07, p - 0.02, 0.025);
    // dossiers matelassés
    const [n1, n2] = [max(2, round((l - 0.1) / 0.42)), max(2, round((p - 0.18) / 0.42))];
    rangee(n1, (i) => a.coussin('tissu', -l / 2 + 0.06 + ((l - 0.1) * (i + 0.5)) / n1, s + 0.075, -p / 2 + 0.075, (l - 0.1) / n1 - 0.008, h - s - 0.085, 0.075, 0.028));
    rangee(n2, (i) => a.coussin('tissu', -l / 2 + 0.075, s + 0.075, -p / 2 + 0.13 + ((p - 0.17) * (i + 0.5)) / n2, 0.075, h - s - 0.085, (p - 0.17) / n2 - 0.008, 0.028));
    a.coussin('coussin', -l / 2 + 0.3, s + 0.07, -p / 2 + 0.2, 0.42, 0.4, 0.12, 0.055, -0.25, 0.7);
    a.coussin('plaid', l / 2 - 0.3, s + 0.07, -p / 2 + 0.2, 0.4, 0.36, 0.12, 0.055, -0.3, -0.12);
    a.coussin('coussin', -l / 2 + 0.2, s + 0.07, p / 2 - 0.3, 0.38, 0.36, 0.12, 0.055, -0.3, 1.45);
  },
  /** Meuble vasque à pan coupé. */
  vasqueAngle(a, { l, p, h }, o) {
    const q = min(l, p) * 0.5;
    const y = h - 0.1;
    corpsPan(a, l, p, o.suspendu ? 0.32 : 0.1, y, q, { bois: 'facade' });
    if (!o.suspendu) a.plaque('facade', pan(l, p, q, 0.04), 0, 0.1, 0);
    a.plaque('plan', pan(l, p, q), y, 0.03, 0.002);
    const [x, z, r] = [-l / 2 + l * 0.47, -p / 2 + p * 0.47, min(l, p) * 0.26];
    a.tour('ceramique', [[r * 0.4, 0], [r * 0.8, 0.02], [r * 0.98, 0.07], [r, 0.1], [r * 0.93, 0.1], [r * 0.86, 0.06], [r * 0.6, 0.02], [0, 0.014]], x, y + 0.03, z, 34);
    a.cyl('metal', x, y + 0.045, z, 0.018, 0.018, 0.003, 14);
    a.dans(-l / 2 + 0.11, 0, -p / 2 + 0.11, PI / 4, () => robinet(a, 0, y + 0.03, 0, 0.2, 0.15));
    let k = 0;
    facadePan(a, l, p, q, (w) => { k = a.mobile('gauche', [-w / 2, 0, 0], () => { const y0 = o.suspendu ? 0.32 : 0.1; facade(a, 'facade', 0, y0 + 0.01, -0.012, w, y - y0 - 0.02, o.facade || 'cannele'); poignee(a, 'metal', w / 2 - 0.045, y - 0.14, 0.006, 'barre', 'v'); }); });
    if (k) rangee(3, (i) => bouteille(a, -l / 2 + 0.14 + i * 0.09, (o.suspendu ? 0.34 : 0.12), -p / 2 + 0.2 + (i % 2) * 0.08, TEINTES[i], 0.2, 0.032));
  },
  laveMainsAngle(a, { l, p, h }) {
    a.plaque('plan', quart(l, p), h - 0.14, 0.03, 0.002);
    const [x, z, r] = [-l / 2 + l * 0.45, -p / 2 + p * 0.45, min(l, p) * 0.34];
    a.tour('ceramique', [[r * 0.45, 0], [r * 0.85, 0.02], [r, 0.11], [r * 0.92, 0.11], [r * 0.78, 0.03], [0, 0.018]], x, h - 0.11, z, 30);
    a.dans(-l / 2 + 0.07, 0, -p / 2 + 0.07, PI / 4, () => robinet(a, 0, h - 0.11, 0, 0.2, 0.09));
    a.tige('robinet', [x, h - 0.14, z], [x, h - 0.32, z], 0.014, 0.014, 14); a.cyl('robinet', x, h - 0.4, z, 0.026, 0.026, 0.09, 18);
    a.tige('robinet', [x, h - 0.36, z], [-l / 2, h - 0.36, z], 0.012);
  },
  /** Baignoire d'angle à façade arrondie. */
  baignoireAngle(a, { l, p, h }) {
    const bord = (e = 0) => {
      const pts = [[-l / 2 + e, -p / 2 + e], [l / 2 - e, -p / 2 + e]];
      const [ax, az] = [l * 0.5 - e, -p / 2 + p * 0.42];
      const [bx, bz] = [-l / 2 + l * 0.42, p * 0.5 - e];
      rangee(15, (i) => { const t = i / 14; const c = [l * 0.36 - e * 0.8, p * 0.36 - e * 0.8]; pts.push([(1 - t) ** 2 * ax + 2 * t * (1 - t) * c[0] * 1.12 + t * t * bx, (1 - t) ** 2 * az + 2 * t * (1 - t) * c[1] * 1.12 + t * t * bz]); });
      pts.push([-l / 2 + e, p / 2 - e]);
      return pts;
    };
    a.plaque('tablier', bord(0.02), 0, h - 0.04, 0.002);
    // plage percée d'une cuve ovale, en biais
    a.plaque('ceramique', bord(), h - 0.04, 0.03, 0.006);
    a.dans(-l * 0.06, 0, -p * 0.06, PI / 4, () => {
      const [cl, cp] = [min(l, p) * 1.02, min(l, p) * 0.58];
      a.plaque('ceramique', contour(cl + 0.05, cp + 0.05, 'ovale', 44), h - 0.012, 0.02, 0.006);
      a.plaque('blanc', contour(cl - 0.02, cp - 0.02, 'ovale', 44), h + 0.0065, 0.002, 0);
      a.plaque('verre', contour(cl - 0.03, cp - 0.03, 'ovale', 44), h + 0.0085, 0.002, 0);
      a.cyl('robinet', cl * 0.34, h + 0.0105, 0, 0.026, 0.026, 0.003, 18);
    });
    a.dans(-l / 2 + 0.14, h - 0.01, -p / 2 + 0.14, PI / 4, () => { robinet(a, 0, 0, 0, 0.2, 0.17); for (const s of deuxCotes) a.cyl('robinet', s * 0.1, 0, 0, 0.02, 0.022, 0.05, 18); });
    a.dans(l / 2 - 0.16, h - 0.01, -p / 2 + 0.13, 0, () => { bouteille(a, 0, 0, 0, 'livre2', 0.17, 0.028); bouteille(a, -0.08, 0, 0.01, 'livre1', 0.14, 0.026); });
    rangee(3, (i) => a.coussin(['coussin', 'literie', 'plaid'][i], -l / 2 + 0.17, h - 0.01 + i * 0.045, p / 2 - 0.2, 0.2, 0.046, 0.28, 0.018));
  },
  /** Bureau en pan coupé, écran possible dans le coin. */
  bureauPan(a, { l, p, h }) {
    const q = min(0.5, min(l, p) * 0.52);
    const e = 0.03;
    a.plaque('plateau', pan(l, p, q), h - e, e, 0.003);
    for (const [x, z] of [[-l / 2 + 0.05, -p / 2 + 0.05], [l / 2 - 0.05, -p / 2 + 0.05], [l / 2 - 0.05, -p / 2 + q - 0.06], [-l / 2 + 0.05, p / 2 - 0.05], [-l / 2 + q - 0.06, p / 2 - 0.05]]) a.boite('structure', x, 0, z, 0.036, h - e, 0.036);
    a.boite('structure', 0, h - e - 0.06, -p / 2 + 0.05, l - 0.12, 0.06, 0.02); a.boite('structure', -l / 2 + 0.05, h - e - 0.06, 0, 0.02, 0.06, p - 0.12);
    facadePan(a, l, p, q, (w) => a.mobile('tiroir', [0, h - 0.13, -0.05], (k) => { facade(a, 'facade', 0, h - 0.13, -0.05, w * 0.62, 0.09, 'lisse'); poignee(a, 'metal', 0, h - 0.085, -0.03, 'bouton', 'h'); if (k) boiteTiroir(a, 'bois', 0, h - 0.122, -0.05, w * 0.58, 0.06, 0.32, 'divers'); }, 0.26));
  },
  /** Socle à tiroir ou à niche, pour surélever une machine. */
  socleMachine(a, { l, p, h }, o) {
    const n = max(1, round(l / 0.68));
    caisson(a, l, p, h, { cols: Array.from({ length: n }, () => ({ cases: [o.niche ? { t: 'o', n: 0 } : { t: 't' }] })), assise: 'socle', hp: 0.04, face: 'facade', bois: 'facade', dessus: 'plan', ep: 0.03, dedans: 'linge' });
    if (o.niche) rangee(n, (i) => panier(a, -l / 2 + (l / n) * (i + 0.5), 0.075, 0, l / n - 0.12, p - 0.12, (h - 0.12) * 0.72));
    for (const s of deuxCotes) a.boite('noir', 0, h, s * (p / 2 - 0.05), l - 0.08, 0.004, 0.02);
  },
  /** Estrade basse, à carreler ou en bois. */
  estrade(a, { l, p, h }) {
    a.boite('mural', 0, 0, 0, l - 0.01, h - 0.025, p - 0.01);
    a.boite('plan', 0, h - 0.025, 0, l, 0.025, p);
  },
  /** Cloison basse, tablettes d'angle... : tablette seule en quart de rond. */
  tabletteAngle(a, { l, p, h }) { a.plaque('bois', quart(l, p), 0, h, 0.002); }
};
