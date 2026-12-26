/* Fabrication des meubles. Chaque fonction reçoit l'atelier « a », les dimensions
   choisies (l, p, h en mètres) et les options du modèle.
   Les noms de parties (bois, tissu, metal...) sont les matières que l'on peut changer. */

const { PI, max, min, round, cos, sin } = Math;
export const deuxCotes = [-1, 1];
export const rangee = (n, fn) => { for (let i = 0; i < n; i += 1) fn(i); };

/* ---------- morceaux communs ---------- */
export function pieds(a, lot, l, p, h, { style = 'droit', retrait = 0.04, r = 0.022 } = {}) {
  for (const x of deuxCotes) {
    for (const z of deuxCotes) {
      const [px, pz] = [x * (l / 2 - retrait), z * (p / 2 - retrait)];
      if (style === 'compas') a.tige(lot, [px - x * 0.05, h, pz - z * 0.05], [px, 0, pz], r, r * 0.62, 10);
      else if (style === 'carre') a.boite(lot, px, 0, pz, r * 2, h, r * 2);
      else a.cyl(lot, px, 0, pz, r * 0.75, r, h, 12);
    }
  }
}
function poignee(a, lot, x, y, z, style, sens) {
  if (style === 'aucune' || style === 'gorge') return;
  if (style === 'rainuree') barreRainuree(a, lot, x, y, z, sens);
  else if (style === 'bouton') a.cyl(lot, x, y - 0.012, z + 0.012, 0.013, 0.013, 0.024, 12, false, PI / 2);
  else if (sens === 'h') {
    a.boite(lot, x, y - 0.005, z + 0.022, 0.14, 0.01, 0.01);
    for (const s of deuxCotes) a.boite(lot, x + s * 0.06, y - 0.004, z + 0.01, 0.008, 0.008, 0.022);
  } else {
    a.boite(lot, x, y - 0.07, z + 0.022, 0.01, 0.14, 0.01);
    for (const s of deuxCotes) a.boite(lot, x, y + s * 0.06 - 0.004, z + 0.01, 0.008, 0.008, 0.022);
  }
}
/** Barre ronde finement rainurée, embouts lisses et rosaces. */
function barreRainuree(a, lot, x, y, z, sens, long = 0.17) {
  const P = (u, dy, dz) => (sens === 'h' ? [x + u, y + dy, z + dz] : [x + dy, y + u, z + dz]);
  const d = long / 2;
  const av = 0.032;
  a.tige(lot, P(-d, 0, av), P(d, 0, av), 0.0048, 0.0048, 10);
  rangee(9, (i) => {
    const t = (i / 9) * PI * 2;
    const [u, v] = [cos(t) * 0.0052, sin(t) * 0.0052];
    a.tige(lot, P(-d + 0.012, u, av + v), P(d - 0.012, u, av + v), 0.0014, 0.0014, 5);
  });
  for (const s of deuxCotes) {
    a.tige(lot, P(s * d * 0.72, 0, 0), P(s * d * 0.72, 0, av), 0.0038, 0.0038, 8);
    a.tige(lot, P(s * d * 0.72, 0, 0), P(s * d * 0.72, 0, 0.004), 0.0095, 0.0085, 16);
  }
}
/** Façade de porte ou de tiroir, centrée en x, posée sur z. */
function facade(a, lot, x, y, z, l, h, style = 'lisse', cadre = lot) {
  const j = 0.002;
  const [w, k] = [l - 2 * j, h - 2 * j];
  if (style === 'cadre' || style === 'cannage' || style === 'vitre') {
    const b = min(0.055, w * 0.22, k * 0.3);
    if (style === 'vitre') a.boite('verre', x, y + j + b, z + 0.007, w - 2 * b, k - 2 * b, 0.004);
    else a.boite(style === 'cannage' ? 'cannage' : lot, x, y + j + b, z + 0.005, w - 2 * b, k - 2 * b, 0.01);
    a.boite(cadre, x, y + j, z + 0.01, w, b, 0.02);
    a.boite(cadre, x, y + h - j - b, z + 0.01, w, b, 0.02);
    for (const s of deuxCotes) a.boite(cadre, x + s * (w / 2 - b / 2), y + j + b, z + 0.01, b, k - 2 * b, 0.02);
    if (style === 'vitre' && k > 0.5) a.boite(cadre, x, y + h / 2 - 0.01, z + 0.01, w - 2 * b, 0.02, 0.016);
  } else if (style === 'cannele') {
    a.boite(lot, x, y + j, z + 0.006, w, k, 0.012);
    const n = max(3, round(w / 0.035));
    rangee(n, (i) => a.cyl(lot, x - w / 2 + (w * (i + 0.5)) / n, y + j, z + 0.011, (w / n) * 0.48, (w / n) * 0.48, k, 6));
  } else if (style === 'gorge') {
    // prise de main en creux : une ombre en haut de la façade
    a.boite(lot, x, y + j, z + 0.01, w, k - 0.022, 0.02);
    a.boite('noir', x, y + h - j - 0.022, z + 0.003, w, 0.022, 0.006);
  } else a.boite(lot, x, y + j, z + 0.01, w, k, 0.02);
}

/* ---------- intérieurs, visibles une fois ouverts ---------- */
/** Boîte ouverte devant : fond, côtés, haut et bas d'épaisseur e. */
export function bacOuvert(a, lot, x, y, z0, z1, l, h, e = 0.008) {
  const [zc, p] = [(z0 + z1) / 2, z1 - z0];
  a.boite(lot, x, y, z0 + e / 2, l, h, e);
  for (const s of deuxCotes) a.boite(lot, x + s * (l / 2 - e / 2), y, zc, e, h, p);
  a.boite(lot, x, y, zc, l, e, p);
  a.boite(lot, x, y + h - e, zc, l, e, p);
}
function grille(a, x, y, z0, z1, l) {
  for (const s of deuxCotes) a.boite('i-inox', x + s * (l / 2 - 0.004), y, (z0 + z1) / 2, 0.006, 0.006, z1 - z0);
  const n = round((z1 - z0) / 0.03);
  rangee(n + 1, (i) => a.boite('i-inox', x, y, z0 + ((z1 - z0) * i) / n, l, 0.003, 0.003));
}
export const TEINTES = ['i-lin', 'i-bleu', 'i-blanc', 'i-rouge', 'i-vert', 'i-jaune', 'i-gris'];
function pile(a, x, y, z, r, n) { rangee(n, (i) => a.cyl('i-blanc', x, y + i * 0.011, z, r * 0.62, r, 0.012, 22)); }
function verreAPied(a, x, y, z, h = 0.11) { a.cyl('i-verre', x, y, z, 0.026, 0.033, h, 12); }
function casserole(a, x, y, z, r, h, lot = 'i-inox') {
  a.cyl(lot, x, y, z, r, r, h, 24);
  a.cyl(lot, x, y + h, z, r * 1.03, r * 0.9, 0.012, 24);
  a.cyl('i-noir', x, y + h + 0.012, z, 0.012, 0.016, 0.02, 10);
  for (const s of deuxCotes) a.tige(lot, [x + s * r * 0.95, y + h * 0.72, z], [x + s * (r + 0.035), y + h * 0.75, z], 0.006);
}
export function bouteille(a, x, y, z, lot, h = 0.26, r = 0.035) { a.tour(lot, [[r, 0], [r, h * 0.62], [r * 0.4, h * 0.78], [r * 0.4, h], [0, h]], x, y, z, 12); }
export function linge(a, x, y, z, l, n, k = 0) { rangee(n, (i) => a.coussin(TEINTES[(i + k) % 4], x, y + i * 0.045, z, l, 0.046, 0.26, 0.016)); }

/** Contenu d'un compartiment ouvert. c = { x, y, w, h, z0, z1 } ; k = ouverture. */
export const CONTENUS = {
  vaisselle(a, c, bois) {
    etages(a, c, bois, 0.3, (y, i, h) => {
      const z = (c.z0 + c.z1) / 2;
      if (i % 3 === 0) { pile(a, c.x - c.w * 0.24, y, z, min(0.12, c.w * 0.22, (c.z1 - c.z0) * 0.42), 7); pile(a, c.x + c.w * 0.24, y, z, min(0.085, c.w * 0.18), 5); } else if (i % 3 === 1) {
        const n = max(2, Math.floor(c.w / 0.085));
        rangee(n, (q) => rangee(2, (r) => verreAPied(a, c.x - c.w / 2 + (c.w * (q + 0.5)) / n, y, z - 0.045 + r * 0.09, min(0.12, h - 0.03))));
      } else { for (const s of deuxCotes) bol(a, c.x + s * c.w * 0.24, y, z, min(0.08, c.w * 0.18)); }
    });
  },
  cuisson(a, c, bois) {
    etages(a, c, bois, 0.4, (y, i) => {
      const z = (c.z0 + c.z1) / 2;
      const r = min(0.12, c.w * 0.2);
      if (i % 2) { rangee(3, (q) => a.boite(TEINTES[q + 3], c.x - c.w * 0.3 + q * c.w * 0.3, y, z, c.w * 0.2, 0.16 + (q % 2) * 0.05, 0.12)); } else {
        casserole(a, c.x - c.w * 0.24, y, z, r, r * 1.15);
        if (c.w > 0.4) casserole(a, c.x + c.w * 0.25, y, z, r * 0.8, r * 0.8, 'i-rouge');
      }
    });
  },
  epicerie(a, c, bois) {
    etages(a, c, bois, 0.32, (y, i) => {
      const n = max(2, Math.floor(c.w / 0.12));
      const z = (c.z0 + c.z1) / 2 + 0.05;
      rangee(n, (q) => {
        const x = c.x - c.w / 2 + (c.w * (q + 0.5)) / n;
        if ((q + i) % 3 === 0) { a.cyl(TEINTES[(q + i * 2) % 7], x, y + 0.002, z, 0.04, 0.04, 0.11, 14); a.cyl('i-verre', x, y, z, 0.044, 0.044, 0.16, 14); a.cyl('i-bois', x, y + 0.16, z, 0.045, 0.045, 0.018, 14); } else if ((q + i) % 3 === 1) a.boite(TEINTES[(q * 2 + i) % 7], x, y, z, 0.085, 0.2, 0.06);
        else bouteille(a, x, y, z, i % 2 ? 'i-vert' : 'i-jaune', 0.25);
      });
    });
  },
  linge(a, c, bois) {
    const z = (c.z0 + c.z1) / 2;
    if (c.h > 1.1) {
      const y = c.y + c.h - 0.09;
      a.tige('i-inox', [c.x - c.w / 2, y, z], [c.x + c.w / 2, y, z], 0.011);
      const n = max(3, Math.floor(c.w / 0.085));
      rangee(n, (i) => {
        const x = c.x - c.w / 2 + (c.w * (i + 0.5)) / n;
        const long = [0.72, 0.86, 0.66, 0.95, 0.78][i % 5] * min(1, (c.h - 0.4) / 1.1);
        a.tige('i-inox', [x, y, z], [x, y - 0.06, z], 0.0025);
        a.coussin(TEINTES[(i * 2) % 7], x, y - 0.06 - long, z, 0.036, long, min(0.4, (c.z1 - c.z0) * 0.8), 0.016);
      });
      for (const s of deuxCotes) linge(a, c.x + s * c.w * 0.24, c.y, z, min(0.32, c.w * 0.4), 3, s + 1);
      return;
    }
    etages(a, c, bois, 0.36, (y, i, h) => { const n = c.w > 0.5 ? 2 : 1; rangee(n, (q) => linge(a, c.x + (n > 1 ? (q - 0.5) * c.w * 0.48 : 0), y, z, min(0.34, (c.w / n) * 0.82), max(2, min(4, Math.floor((h - 0.05) / 0.05))), q + i)); });
  },
  divers(a, c, bois) {
    etages(a, c, bois, 0.34, (y, i, h) => {
      const z = (c.z0 + c.z1) / 2;
      const H = min(0.24, h - 0.04);
      const n = Math.floor((c.w * 0.5) / 0.032);
      rangee(n, (q) => a.boite(TEINTES[(q * 3 + i) % 7], c.x - c.w / 2 + 0.03 + q * 0.032, y, z, 0.027, H * (0.78 + ((q * 7) % 5) * 0.055), min(0.17, c.z1 - c.z0 - 0.04)));
      if (c.w > 0.3) { a.boite('i-lin', c.x + c.w * 0.25, y, z, c.w * 0.34, min(0.15, H), min(0.26, (c.z1 - c.z0) * 0.8)); a.boite('i-bois', c.x + c.w * 0.25, y + min(0.15, H), z, c.w * 0.35, 0.012, min(0.27, (c.z1 - c.z0) * 0.82)); }
    });
  },
  frigo(a, c) {
    bacOuvert(a, 'i-blanc', c.x, c.y, c.z0, c.z1, c.w, c.h, 0.018);
    a.boite('i-lueur', c.x, c.y + c.h - 0.024, c.z1 - 0.12, c.w * 0.5, 0.005, 0.05);
    const z = (c.z0 + c.z1) / 2;
    const w = c.w - 0.05;
    const bas = min(0.24, c.h * 0.24);
    for (const s of deuxCotes) {
      const x = c.x + s * w * 0.25;
      rangee(4, (i) => a.boule(['i-vert', 'i-rouge', 'i-jaune', 'i-vert'][(i + (s > 0 ? 1 : 0)) % 4], x - w * 0.12 + (i % 2) * w * 0.22, c.y + 0.07 + (i > 1 ? 0.05 : 0), z + (i % 3) * 0.05 - 0.03, 0.045, 0.042, 0.045, 10));
      bacOuvert(a, 'i-verre', x, c.y + 0.022, c.z0 + 0.03, c.z1 - 0.03, w * 0.48, bas - 0.04, 0.005);
      a.boite('i-verre', x, c.y + 0.022, c.z1 - 0.03, w * 0.48, bas - 0.04, 0.006);
    }
    const n = max(1, round((c.h - bas) / 0.3));
    rangee(n, (i) => {
      const y = c.y + bas + ((c.h - bas) * i) / n;
      a.boite('i-verre', c.x, y, z, w, 0.006, c.z1 - c.z0 - 0.05);
      a.boite('i-inox', c.x, y - 0.001, c.z1 - 0.03, w, 0.009, 0.008);
      const h = y + 0.007;
      if (i % 3 === 0) { a.boite('i-lin', c.x - w * 0.28, h, z, 0.12, 0.09, 0.18); a.cyl('i-rouge', c.x + w * 0.02, h, z, 0.05, 0.055, 0.1, 18); a.cyl('i-blanc', c.x + w * 0.3, h, z, 0.06, 0.07, 0.07, 18); } else if (i % 3 === 1) { bouteille(a, c.x - w * 0.34, h, z, 'i-vert', 0.23); a.boite('i-jaune', c.x - w * 0.02, h, z, 0.16, 0.06, 0.12); a.boite('i-bleu', c.x + w * 0.3, h, z, 0.09, 0.15, 0.09); } else { rangee(6, (q) => a.boule('i-lin', c.x - w * 0.3 + (q % 3) * 0.05, h + 0.028, z - 0.03 + (q > 2 ? 0.055 : 0), 0.021, 0.027, 0.021, 8)); casserole(a, c.x + w * 0.22, h, z, 0.085, 0.08, 'i-bleu'); }
    });
  },
  congel(a, c) {
    bacOuvert(a, 'i-blanc', c.x, c.y, c.z0, c.z1, c.w, c.h, 0.022);
    const n = max(2, round(c.h / 0.22));
    const h = (c.h - 0.05) / n;
    rangee(n, (i) => {
      const y = c.y + 0.026 + i * h;
      a.boite(TEINTES[(i * 2 + 1) % 7], c.x - c.w * 0.18, y + 0.01, c.z1 - 0.12, c.w * 0.36, h * 0.6, 0.1);
      a.boite(TEINTES[(i * 2 + 4) % 7], c.x + c.w * 0.22, y + 0.01, c.z1 - 0.12, c.w * 0.26, h * 0.5, 0.1);
      bacOuvert(a, 'i-verre', c.x, y, c.z0 + 0.03, c.z1 - 0.03, c.w - 0.06, h - 0.02, 0.005);
      a.boite('i-verre', c.x, y, c.z1 - 0.03, c.w - 0.06, h - 0.02, 0.008);
      a.boite('i-blanc', c.x, y + h - 0.05, c.z1 - 0.022, c.w * 0.4, 0.022, 0.012);
    });
  },
  lave(a, c, bois, k) {
    bacOuvert(a, 'i-inox', c.x, c.y, c.z0, c.z1, c.w, c.h, 0.012);
    const w = c.w - 0.06;
    const [p0, p1] = [c.z0 + 0.03, c.z1 - 0.04];
    // panier du bas : assiettes et couverts
    let g = k * 0.3;
    const y0 = c.y + 0.07;
    grille(a, c.x, y0, p0 + g, p1 + g, w);
    for (const s of deuxCotes) a.boite('i-inox', c.x + s * w / 2, y0 + 0.09, (p0 + p1) / 2 + g, 0.005, 0.005, p1 - p0);
    for (const z of [p0, p1]) a.boite('i-inox', c.x, y0 + 0.09, z + g, w, 0.005, 0.005);
    rangee(9, (i) => a.cyl('i-blanc', c.x - w * 0.12, y0 + 0.11, p0 + 0.05 + i * 0.04 + g, 0.105, 0.105, 0.007, 22, false, PI / 2 - 0.16));
    a.boite('i-gris', c.x + w * 0.36, y0 + 0.006, (p0 + p1) / 2 + g, w * 0.18, 0.1, 0.2);
    rangee(6, (i) => a.boite('i-inox', c.x + w * (0.31 + (i % 2) * 0.09), y0 + 0.08, (p0 + p1) / 2 - 0.07 + i * 0.028 + g, 0.01, 0.12, 0.003));
    // panier du haut : verres et bols
    g = k * 0.12;
    const y1 = c.y + c.h * 0.56;
    grille(a, c.x, y1, p0 + g, p1 + g, w);
    for (const s of deuxCotes) a.boite('i-inox', c.x + s * w / 2, y1 + 0.07, (p0 + p1) / 2 + g, 0.005, 0.005, p1 - p0);
    for (const z of [p0, p1]) a.boite('i-inox', c.x, y1 + 0.07, z + g, w, 0.005, 0.005);
    rangee(12, (i) => verreAPied(a, c.x - w * 0.38 + (i % 3) * 0.08, y1 + 0.008, p0 + 0.06 + Math.floor(i / 3) * 0.095 + g, 0.11));
    rangee(3, (i) => a.tour('i-bleu', [[0.065, 0], [0.05, 0.04], [0.025, 0.055], [0, 0.055]], c.x + w * 0.26, y1 + 0.008, p0 + 0.09 + i * 0.13 + g, 18));
  },
  rien() {},
  evier(a, c) {
    const z = c.z0 + 0.12;
    const y = c.y + c.h;
    a.tube('i-gris', [[c.x, y - 0.16, z + 0.1], [c.x, y - 0.32, z + 0.1], [c.x + 0.05, y - 0.38, z + 0.08], [c.x + 0.1, y - 0.3, z + 0.04], [c.x + 0.14, y - 0.3, z - 0.1]], 0.02, 22, 10);
    for (const s of deuxCotes) a.tube(s > 0 ? 'i-rouge' : 'i-bleu', [[c.x - 0.12 + s * 0.02, y - 0.02, z - 0.05], [c.x - 0.12 + s * 0.03, y - 0.3, z - 0.08], [c.x - 0.1 + s * 0.04, y - 0.42, z - 0.11]], 0.007, 14, 6);
    const n = c.w > 0.6 ? 2 : 1;
    rangee(n, (i) => { const x = c.x + c.w * (n > 1 ? 0.14 + i * 0.22 : 0.22); a.boite(i ? 'i-vert' : 'i-gris', x, c.y, c.z1 - 0.2, min(0.18, c.w * 0.3), min(0.34, c.h * 0.5), 0.26); a.boite('i-noir', x, c.y + min(0.34, c.h * 0.5), c.z1 - 0.2, min(0.185, c.w * 0.31), 0.014, 0.265); });
    rangee(3, (i) => bouteille(a, c.x - c.w * 0.38 + i * 0.085, c.y, c.z1 - 0.13 - (i % 2) * 0.07, ['i-blanc', 'i-bleu', 'i-jaune'][i], 0.24 + (i % 2) * 0.03, 0.034));
  }
};
function bol(a, x, y, z, r) { rangee(3, (i) => a.tour('i-lin', [[r * 0.4, 0], [r * 0.85, r * 0.45], [r, r * 0.8], [r * 0.93, r * 0.8], [r * 0.4, r * 0.12], [0, r * 0.1]], x, y + i * 0.022, z, 20)); }
/** Tablettes régulières ; fn garnit chaque niveau. */
export function etages(a, c, bois, pas, fn) {
  const n = max(1, round(c.h / pas));
  const h = c.h / n;
  rangee(n, (i) => {
    const y = c.y + i * h;
    if (i) a.boite(bois, c.x, y - 0.009, (c.z0 + c.z1) / 2 - 0.01, c.w, 0.018, c.z1 - c.z0 - 0.03);
    fn(y + (i ? 0.009 : 0), i, h - 0.018);
  });
}
/** Boîte d'un tiroir tiré, fixée derrière sa façade. */
export function boiteTiroir(a, bois, x, y, zf, l, h, p, genre) {
  const e = 0.012;
  const zc = zf - p / 2;
  a.boite(bois, x, y, zc, l, 0.01, p);
  for (const s of deuxCotes) a.boite(bois, x + s * (l / 2 - e / 2), y, zc, e, h, p);
  a.boite(bois, x, y, zf - p + e / 2, l, h, e);
  const [w, d] = [l - 0.05, p - 0.05];
  if (genre === 'linge') { const n = max(1, round(w / 0.3)); rangee(n, (i) => rangee(max(1, min(3, Math.floor(h / 0.05))), (q) => a.coussin(TEINTES[(i + q) % 4], x - w / 2 + (w * (i + 0.5)) / n, y + 0.012 + q * 0.042, zc, (w / n) * 0.88, 0.044, min(0.3, d), 0.016))); } else if (genre === 'divers' || h < 0.05) { a.boite('i-lin', x - w * 0.22, y + 0.012, zc, w * 0.4, min(0.03, h * 0.5), d * 0.6); a.boite('i-bleu', x + w * 0.24, y + 0.012, zc, w * 0.28, min(0.05, h * 0.6), d * 0.4); } else if (h < 0.16) {
    // couverts rangés par compartiments
    const n = max(3, round(w / 0.1));
    rangee(n + 1, (i) => a.boite('i-bois', x - w / 2 + (w * i) / n, y + 0.01, zc, 0.006, min(0.05, h * 0.7), d));
    rangee(n, (i) => rangee(3, (q) => a.boite(i % 4 === 3 ? 'i-bois' : 'i-inox', x - w / 2 + (w * (i + 0.27 + q * 0.23)) / n, y + 0.014, zc, 0.012, 0.004, d * 0.62)));
  } else {
    const r = min(0.12, w * 0.2, d * 0.32);
    const n = max(1, Math.floor(w / (r * 2.5)));
    rangee(n, (i) => casserole(a, x - w / 2 + (w * (i + 0.5)) / n, y + 0.012, zc, r * (i % 2 ? 0.82 : 1), min(h * 0.62, r * 1.2), ['i-inox', 'i-rouge', 'i-noir'][i % 3]));
  }
}
/** Rangements au dos d'une porte de réfrigérateur. */
function balconnets(a, x, y, z, l, h) {
  const n = max(1, Math.floor(h / 0.34));
  a.boite('i-blanc', x, y + 0.02, z - 0.006, l - 0.05, h - 0.04, 0.012);
  rangee(n, (i) => {
    const yy = y + 0.05 + (h * i) / n;
    a.boite('i-blanc', x, yy, z - 0.06, l - 0.09, 0.01, 0.1);
    a.boite('i-verre', x, yy, z - 0.108, l - 0.09, 0.09, 0.006);
    rangee(max(2, Math.floor(l / 0.14)), (q) => bouteille(a, x - l * 0.3 + q * 0.12, yy + 0.01, z - 0.058, ['i-vert', 'i-blanc', 'i-rouge', 'i-jaune'][(q + i) % 4], 0.2 + ((q + i) % 2) * 0.05, 0.032));
  });
}
/** Micro-ondes posé dans sa niche, avec sa propre porte. visible : la porte du meuble est ouverte. */
function microOndes(a, c, visible) {
  const [w, h, p] = [min(0.52, c.w - 0.03), min(0.31, c.h - 0.05), min(0.38, c.z1 - c.z0 - 0.04)];
  const zf = c.z1 - 0.03;
  const [wp, xp] = [w * 0.77, c.x - w / 2 + (w * 0.77) / 2];
  const ouvre = a.mobile('gauche', [c.x - w / 2, c.y, zf + 0.012], () => {
    if (!visible) return;
    a.boite('vitro', xp, c.y + 0.014, zf + 0.006, wp - 0.004, h - 0.004, 0.012);
    a.boite('i-noir', xp - w * 0.01, c.y + 0.06, zf + 0.0125, w * 0.58, h * 0.62, 0.001);
    a.boite('i-inox', c.x + w * 0.225, c.y + 0.05, zf + 0.022, 0.01, h - 0.08, 0.012);
  });
  if (!visible) return;
  const xb = c.x + w / 2 - (w - wp) / 2;
  a.boite('i-fumee', xb, c.y + 0.012, zf - p / 2, w - wp, h, p);
  if (ouvre) {
    bacOuvert(a, 'i-fumee', xp, c.y + 0.012, zf - p, zf, wp, h, 0.012);
    bacOuvert(a, 'i-blanc', xp, c.y + 0.024, zf - p + 0.012, zf - 0.002, wp - 0.024, h - 0.024, 0.01);
    a.cyl('i-verre', xp, c.y + 0.04, zf - p / 2, 0.13, 0.135, 0.008, 28);
    a.boite('i-lueur', xp + wp / 2 - 0.024, c.y + h * 0.6, zf - p / 2, 0.003, 0.04, 0.05);
    bol(a, xp, c.y + 0.048, zf - p / 2, 0.065);
  } else a.boite('i-fumee', xp, c.y + 0.012, zf - p / 2, wp, h, p);
  for (const s of deuxCotes) a.boite('i-noir', c.x + s * w * 0.4, c.y, zf - p / 2, 0.03, 0.014, p * 0.8);
  a.boite('i-lueur', c.x + w * 0.385, c.y + h * 0.82, zf + 0.0005, w * 0.13, 0.016, 0.001);
  rangee(6, (i) => a.boite('i-gris', c.x + w * (0.35 + (i % 2) * 0.07), c.y + h * (0.62 - Math.floor(i / 2) * 0.13), zf + 0.001, 0.022, 0.018, 0.002));
  a.cyl('i-inox', c.x + w * 0.385, c.y + h * 0.14, zf + 0.008, 0.02, 0.018, 0.016, 20, false, PI / 2);
}
/** Four ouvert : cavité sombre, deux grilles et sa lampe. */
function cavite(a, x, y, z1, l, h, p = 0.44) {
  bacOuvert(a, 'i-fumee', x, y, z1 - p, z1, l, h, 0.03);
  for (const t of [0.34, 0.66]) grille(a, x, y + h * t, z1 - p + 0.04, z1 - 0.02, l - 0.07);
  a.boite('i-lueur', x + l * 0.24, y + h - 0.034, z1 - p * 0.6, 0.05, 0.004, 0.05);
}

/** Meuble à caissons : buffets, commodes, chevets, cuisines, armoires...
    cols : colonnes [{ w, cases: [{ t: 'p'|'t'|'o'|'v', h }] }] (porte, tiroir, ouvert, vitre). */
export function caisson(a, l, p, h, o) {
  const {
    cols, style = 'lisse', assise = 'pieds', hp = 0.15, bois = 'bois', face = bois, dessus = bois, ep = 0.022,
    poi = 'barre', metal = 'metal', dedans = 'divers', debord = 0, tablettes = 0, sansDessus = false, sansHaut = false, piedStyle = 'compas', retraitSocle = 0.05
  } = o;
  const prise = (k) => (style === 'gorge' ? 'aucune' : k || poi);
  // joint d'ombre entre les façades de cuisine
  const ombre = (x, y, w, hh) => { if (face === 'facade' && bois !== 'bois' && style !== 'vitre') { const b = y - y0 < 0.01 ? 0.002 : 0; a.boite('joint', x, y + b, p / 2 - 0.0205, w, hh - b, 0.001); } };
  const barre = prise() === 'rainuree'; // barre horizontale, au bord de la façade
  const y0 = assise === 'suspendu' ? 0 : hp;
  if (assise === 'pieds') pieds(a, o.pied || metal, l, p, hp, { style: piedStyle, retrait: 0.06, r: 0.018 });
  else if (assise === 'socle') a.boite(o.socle || bois, 0, 0, -retraitSocle / 2, l - 0.004, hp, p - retraitSocle);
  const H = h - (sansDessus ? 0 : ep);
  if (!sansDessus) a.boite(dessus, 0, H, debord / 2, l + 0, ep, p + debord);
  const prof = p - 0.022;
  const zc = -0.011;
  a.boite(bois, 0, y0, zc, l, ep, prof);
  if (sansDessus && !sansHaut) a.boite(bois, 0, H - ep, zc, l, ep, prof);
  a.boite(bois, 0, y0, -p / 2 + 0.006, l, H - y0, 0.012);
  for (const s of deuxCotes) a.boite(bois, s * (l / 2 - ep / 2), y0, zc, ep, H - y0, prof);
  const total = cols.reduce((s, c) => s + (c.w || 1), 0);
  const zf = p / 2 - 0.02;
  let x = -l / 2;
  cols.forEach((c, i) => {
    const w = (l * (c.w || 1)) / total;
    if (i) a.boite(bois, x, y0, zc, ep * 0.8, H - y0, prof);
    const somme = c.cases.reduce((s, k) => s + (k.h || 1), 0);
    let y = H;
    c.cases.forEach((k, n) => {
      const hh = ((H - y0) * (k.h || 1)) / somme;
      y -= hh;
      const xc = x + w / 2;
      if (n) a.boite(bois, xc, y + hh - ep / 2, zc, w - ep, ep * 0.8, prof);
      if (k.t === 'o') {
        rangee(k.n || tablettes, (q) => a.boite(bois, xc, y + (hh * (q + 1)) / ((k.n || tablettes) + 1), zc, w - ep, ep * 0.8, prof - 0.02));
      } else if (k.t === 't') {
        const tire = a.mobile('tiroir', [xc, y, zf], (q) => {
          facade(a, face, xc, y, zf, w, hh, style === 'vitre' ? 'lisse' : style, o.cadre || face);
          if (barre) barreRainuree(a, metal, xc, y + hh - min(0.045, hh / 2), zf + 0.018, 'h', w > 0.9 ? 0.3 : 0.17);
          else poignee(a, metal, xc, y + hh * (hh > 0.24 ? 0.8 : 0.5), zf + 0.018, prise(k.poi), 'h');
          if (q) boiteTiroir(a, bois, xc, y + 0.016, zf, w - 0.05, max(0.03, hh - 0.055), min(prof - 0.03, 0.5), k.dedans || dedans);
        }, min(prof * 0.76, 0.42));
        if (!tire) ombre(xc, y, w, hh);
      } else {
        const nb = k.d || (w > 0.62 ? 2 : 1);
        let grand = 0;
        rangee(nb, (q) => {
          const lw = w / nb;
          const cx = x + lw * (q + 0.5);
          const cote = nb === 2 ? (q ? -1 : 1) : (k.g ? -1 : 1);
          const type = k.bascule || (cote > 0 ? 'gauche' : 'droite');
          const pivot = { bas: [cx, y + 0.002, zf], haut: [cx, y + hh, zf + 0.02] }[type] || [cx - (cote * lw) / 2, y, zf + 0.02];
          const ouvre = a.mobile(type, pivot, (d) => {
          facade(a, face, cx, y, zf, lw, hh, k.t === 'v' ? 'vitre' : style, o.cadre || face);
          if (d && k.dedans === 'frigo') balconnets(a, cx, y, zf, lw, hh);
          if (d && k.dedans === 'lave') { a.boite('i-inox', cx, y + 0.02, zf - 0.004, lw - 0.03, hh - 0.04, 0.008); a.boite('i-gris', cx - lw * 0.1, y + hh * 0.5, zf - 0.01, 0.16, 0.1, 0.006); a.cyl('i-noir', cx + lw * 0.16, y + hh * 0.55, zf - 0.01, 0.025, 0.025, 0.006, 16, false, PI / 2); }
          if (barre) {
            // en bas des façades hautes, en haut des façades basses
            const long = min(0.17, lw * 0.6);
            const enBas = o.haut || y > 0.8;
            barreRainuree(a, metal, k.centre ? cx : cx + cote * (lw / 2 - long / 2 - 0.03), enBas ? y + 0.045 : y + hh - 0.045, zf + 0.018, 'h', long);
            return;
          }
          const py = o.haut ? y + min(0.12, hh * 0.3) : (hh > 1.2 ? y + min(hh * 0.5, 1.02 - y) : y + hh - min(0.14, hh * 0.3));
          poignee(a, metal, cx + cote * (lw / 2 - 0.04), max(py, y + 0.05), zf + 0.018, prise(k.poi), 'v');
          });
          grand = max(grand, ouvre);
          if (!ouvre && k.t !== 'v') ombre(cx, y, lw, hh);
        });
        if (grand) CONTENUS[k.dedans || dedans](a, { x: xc, y: y + (n === c.cases.length - 1 ? ep : ep * 0.4), w: w - ep * 2, h: hh - ep * (n === c.cases.length - 1 ? 1.4 : 0.8) - (n ? 0 : ep), z0: -p / 2 + 0.014, z1: p / 2 - 0.028 }, bois, grand);
        if (k.t === 'v') rangee(2, (q) => a.boite(bois, xc, y + (hh * (q + 1)) / 3, zc, w - ep, 0.012, prof - 0.03));
      }
    });
    x += w;
  });
}

export function contour(l, p, forme, n = 40) {
  if (forme === 'rect') return [[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, p / 2], [-l / 2, p / 2]];
  const pts = [];
  rangee(n, (i) => {
    const t = (i / n) * PI * 2;
    if (forme === 'galet') {
      const r = 1 + 0.1 * sin(t * 2 + 0.6) + 0.05 * cos(t * 3);
      pts.push([(cos(t) * r * l) / 2.3, (sin(t) * r * p) / 2.3]);
    } else {
      // superellipse : ovale tendu ou coins arrondis
      const e = forme === 'arrondi' ? 0.42 : (forme === 'ovale' ? 0.82 : 1);
      pts.push([Math.sign(cos(t)) * Math.abs(cos(t)) ** e * l / 2, Math.sign(sin(t)) * Math.abs(sin(t)) ** e * p / 2]);
    }
  });
  return pts;
}

export function livres(a, x, y, z, l, h, graine = 1) {
  let q = 0;
  let s = graine * 7919;
  const suite = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  while (q < l - 0.02) {
    const e = 0.016 + suite() * 0.022;
    if (q + e > l) break;
    a.boite(['livre1', 'livre2', 'livre3'][Math.floor(suite() * 3)], x + q + e / 2, y, z, e - 0.002, h * (0.72 + suite() * 0.28), 0.15);
    q += e;
  }
}
function coussinDeco(a, lot, x, y, z, t, ry, rx = -0.35) {
  a.coussin(lot, x, y, z, t, t, 0.13, 0.06, rx, ry);
}

/* ---------- plantes ---------- */
export function pot(a, r, h, x = 0, y = 0, z = 0, lot = 'pot') {
  a.tour(lot, [[r * 0.72, 0], [r * 0.95, h * 0.6], [r, h], [r * 0.9, h], [r * 0.86, h * 0.86]], x, y, z, 20);
  a.cyl('terreau', x, y + h * 0.84, z, r * 0.87, r * 0.87, 0.01, 16);
}
function hasard(graine) {
  let s = graine * 48271 + 11;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
export const PLANTES = {
  olivier(a, l, h, x = 0, y = 0, z = 0) {
    const r = hasard(5);
    const grand = max(1, h / 1.15); // un grand sujet est aussi plus fourni
    const c = h * (grand > 1.2 ? 0.5 : 0.62);
    a.tube('tronc', [[x, y, z], [x + 0.02, y + c * 0.5, z - 0.02], [x - 0.02, y + c, z + 0.01]], 0.022, 8, 6);
    rangee(round(9 * grand), (i) => {
      const t = i * 2.4;
      const R = l * (0.22 + r() * 0.24);
      const fin = [x + cos(t) * R, y + c + (h - c) * (0.15 + r() * 0.75), z + sin(t) * R];
      a.tige('tronc', [x, y + c * (0.75 + r() * 0.25), z], fin, 0.008, 0.003, 5);
      rangee(26, () => {
        const k = 0.35 + r() * 0.75;
        const b = [x + (fin[0] - x) * k, y + c + (fin[1] - y - c) * k, z + (fin[2] - z) * k];
        const q = r() * 6.3;
        a.feuille('feuilleclaire', b, [cos(q), r() * 1.4 - 0.4, sin(q)], 0.075 * grand, 0.022 * grand, 0.05);
      });
    });
  },
  monstera(a, l, h, x = 0, y = 0, z = 0) {
    const r = hasard(3);
    rangee(13, (i) => {
      const t = i * 2.4;
      const e = 0.35 + (i / 13) * 0.65;
      const R = l * 0.36 * (1.2 - e * 0.5);
      const f = [x + cos(t) * R, y + h * e * 0.86, z + sin(t) * R];
      a.tube('feuille', [[x, y, z], [x + cos(t) * R * 0.35, y + h * e * 0.55, z + sin(t) * R * 0.35], f], 0.006, 6, 4);
      const g = l * (0.2 + r() * 0.1);
      a.feuille('feuille', f, [cos(t), 0.25, sin(t)], g * 1.35, g * 1.15, 0.4, true);
    });
  },
  palmier(a, l, h, x = 0, y = 0, z = 0) {
    rangee(11, (i) => {
      const t = i * 2.4;
      const e = 0.55 + ((i * 5) % 11) / 24;
      const R = l * 0.46;
      const P = (k) => [x + cos(t) * R * k ** 1.5, y + h * e * (k * 1.5 - k * k * 0.5), z + sin(t) * R * k ** 1.5];
      a.tube('feuille', [P(0), P(0.35), P(0.7), P(1)], 0.006, 6, 4);
      rangee(11, (j) => {
        const k = 0.36 + (j / 11) * 0.64;
        for (const s of deuxCotes) a.feuille('feuille', P(k), [cos(t) * 0.7 - s * sin(t), 0.15, sin(t) * 0.7 + s * cos(t)], 0.2 * (1.2 - k * 0.6), 0.024, 0.35);
      });
    });
  },
  sansevieria(a, l, h, x = 0, y = 0, z = 0) {
    rangee(11, (i) => {
      const t = i * 2.4;
      const R = l * 0.16 * Math.sqrt(i / 11);
      const k = 0.6 + ((i * 7) % 11) / 27;
      a.feuille(i % 3 ? 'feuille' : 'feuilleclaire', [x + cos(t) * R, y, z + sin(t) * R], [cos(t) * 0.16, 1, sin(t) * 0.16], h * k, 0.075, 0);
      a.feuille('feuille', [x + cos(t) * R, y, z + sin(t) * R], [cos(t + 1) * 0.12, 1, sin(t + 1) * 0.12], h * k * 0.8, 0.06, 0);
    });
  },
  cactus(a, l, h, x = 0, y = 0, z = 0) {
    a.cyl('feuille', x, y, z, l * 0.17, l * 0.15, h * 0.88, 10);
    a.boule('feuille', x, y + h * 0.88, z, l * 0.15, l * 0.15, l * 0.15, 10);
    for (const [s, k] of [[1, 0.42], [-1, 0.56]]) {
      a.tube('feuille', [[x, y + h * k, z], [x + s * l * 0.32, y + h * (k + 0.02), z], [x + s * l * 0.36, y + h * (k + 0.24), z]], l * 0.09, 8, 8);
      a.boule('feuille', x + s * l * 0.36, y + h * (k + 0.24), z, l * 0.09, l * 0.1, l * 0.09, 8);
    }
  },
  retombante(a, l, h, x = 0, y = 0, z = 0, chute = 0.6) {
    const r = hasard(9);
    rangee(12, (i) => {
      const t = i * 2.4;
      const R = l * (0.3 + r() * 0.16);
      const zz = z + max(sin(t) * R, -0.02);
      const bas = i % 2 ? chute * (0.4 + r() * 0.6) : 0.05;
      const P = [[x, y, z], [x + cos(t) * R * 0.6, y + h * 0.7, z + (zz - z) * 0.6], [x + cos(t) * R, y + h * 0.3, zz], [x + cos(t) * R * 1.05, y - bas, zz + 0.01]];
      a.tube('feuille', P, 0.003, 8, 3);
      const n = 5 + round(bas * 26);
      rangee(n, (j) => {
        const k = j / n;
        const q = j * 2.1;
        const b = k < 0.35 ? [x + cos(t) * R * k * 2.8, y + h * 0.7 * k * 2.8, z + (zz - z) * k * 2.8] : [x + cos(t) * R, y + h * 0.4 - (bas + h * 0.4) * ((k - 0.35) / 0.65), zz];
        a.feuille('feuille', b, [cos(q), 0.1, Math.abs(sin(q)) + 0.2], 0.062, 0.05, 0.4);
      });
    });
  },
  eucalyptus(a, l, h, x = 0, y = 0, z = 0) {
    rangee(7, (i) => {
      const t = i * 2.4;
      const f = [x + cos(t) * l * 0.38, y + h * (0.75 + (i % 3) * 0.12), z + sin(t) * l * 0.38];
      a.tige('tronc', [x, y, z], f, 0.004, 0.002, 4);
      rangee(9, (j) => {
        const k = 0.3 + (j / 9) * 0.72;
        const b = [x + (f[0] - x) * k, y + (f[1] - y) * k, z + (f[2] - z) * k];
        const q = j * 2.4 + i;
        a.feuille('feuilleclaire', b, [cos(q), 0.45, sin(q)], 0.055, 0.045, 0.1);
      });
    });
  },
  branches(a, l, h, x = 0, y = 0, z = 0) {
    const r = hasard(17);
    rangee(11, (i) => {
      const t = i * 2.4;
      const k = 0.16 + r() * 0.3;
      const f = [x + cos(t) * l * k, y + h * (0.62 + r() * 0.38), z + sin(t) * l * k];
      const m = [x + cos(t) * l * k * 0.3, y + h * 0.42, z + sin(t) * l * k * 0.3];
      a.tube('tronc', [[x, y, z], m, f], 0.0035, 6, 4);
      rangee(15, (j) => {
        const q = 0.12 + (j / 15) * 0.9;
        const b = [0, 1, 2].map((n) => m[n] + (f[n] - m[n]) * q);
        const s = j * 2.6 + i;
        a.feuille('feuille', b, [cos(s), 0.7, sin(s)], 0.07, 0.022, 0.08);
      });
    });
  },
  pampa(a, l, h, x = 0, y = 0, z = 0) {
    rangee(8, (i) => {
      const t = i * 2.4;
      const f = [x + cos(t) * l * 0.36, y + h * (0.8 + (i % 3) * 0.09), z + sin(t) * l * 0.36];
      a.tige('pampa', [x, y, z], f, 0.003, 0.002, 4);
      rangee(14, (j) => {
        const k = 0.58 + (j / 14) * 0.44;
        const q = j * 2.4;
        a.feuille('pampa', [x + (f[0] - x) * k, y + (f[1] - y) * k, z + (f[2] - z) * k], [cos(q) * 0.6, 0.9, sin(q) * 0.6], 0.075, 0.02, 0.2);
      });
    });
  }
};

/* ---------- robinetterie ---------- */
export function robinet(a, x, y, z, h = 0.2, avance = 0.15) {
  a.cyl('robinet', x, y, z, 0.022, 0.018, 0.03, 14);
  a.tube('robinet', [[x, y + 0.02, z], [x, y + h * 0.8, z], [x, y + h, z + avance * 0.4], [x, y + h * 0.95, z + avance * 0.9], [x, y + h * 0.78, z + avance]], 0.011, 18, 8);
  a.tige('robinet', [x + 0.02, y + 0.05, z], [x + 0.075, y + 0.075, z], 0.006);
}
function bac(a, lot, x, y, z, l, p, h, bord = 0.012) {
  // cuve ouverte dont le bord affleure en y
  a.boite(lot, x, y - h, z, l, bord, p);
  for (const s of deuxCotes) {
    a.boite(lot, x + s * (l / 2 - bord / 2), y - h, z, bord, h, p);
    a.boite(lot, x, y - h, z + s * (p / 2 - bord / 2), l, h, bord);
  }
  a.cyl('inox', x, y - h + bord, z, 0.022, 0.022, 0.003, 14);
}
/** Plan percé d'une ou plusieurs cuves rectangulaires. */
function planPerce(a, lot, l, p, y, e, trous) {
  let x = -l / 2;
  for (const t of trous) {
    const g = t.x - t.l / 2;
    a.boite(lot, (x + g) / 2, y, 0, g - x, e, p);
    const [z0, z1] = [t.z - t.p / 2, t.z + t.p / 2];
    a.boite(lot, t.x, y, (-p / 2 + z0) / 2, t.l, e, z0 + p / 2);
    a.boite(lot, t.x, y, (p / 2 + z1) / 2, t.l, e, p / 2 - z1);
    x = t.x + t.l / 2;
  }
  a.boite(lot, (x + l / 2) / 2, y, 0, l / 2 - x, e, p);
}

/** Fabrique un morceau dans un repère penché vers l'arrière. */
class Incline {
  constructor(a, x, z, angle) { Object.assign(this, { a, x, z, angle }); }

  fait(fn) { this.a.penche(this.x, 0.002, this.z, -this.angle, () => fn(this.a)); }
}
/** Rectangle dont les deux coins avant sont arrondis. */
function contourAvant(l, p, r, gauche = true, droite = true) {
  const pts = [[-l / 2, -p / 2], [l / 2, -p / 2]];
  if (droite) rangee(9, (i) => { const t = -(i / 8) * (PI / 2); pts.push([l / 2 - r + cos(t) * r, p / 2 - r - sin(t) * r]); }); else pts.push([l / 2, p / 2]);
  if (gauche) rangee(9, (i) => { const t = PI / 2 + (i / 8) * (PI / 2); pts.push([-l / 2 + r + cos(t) * r, p / 2 - r + sin(t) * r]); }); else pts.push([-l / 2, p / 2]);
  return pts;
}
/** Arche pleine ou creuse : points du contour, du bas gauche au bas droit. */
function archePts(l, h, y0 = 0) {
  const r = l / 2;
  const pts = [[-r, y0], [r, y0]];
  rangee(25, (i) => pts.push([cos((i / 24) * PI) * r, h - r + sin((i / 24) * PI) * r]));
  return pts;
}
function cintre(a, x, y, long, lot) {
  a.tube('metal', [[x, y, 0], [x, y - 0.03, 0.012], [x, y - 0.06, 0]], 0.002, 6, 4);
  a.coussin(lot, x, y - 0.07 - long, 0, 0.04, long, 0.36, 0.016);
}

/* ---------- modèles ---------- */
export const FABRIQUE = {
  canape(a, { l, p, h }, o) {
    const br = o.sansBras ? 0 : (o.bras || 0.18);
    const hp = o.hp ?? 0.1;
    const ass = 0.42;
    const r = o.rond ? 0.11 : 0.055;
    const dos = 0.24;
    const angle = o.angle || 0;
    const pc = angle ? 0.95 : p; // profondeur du corps principal
    const zc = -p / 2 + pc / 2;
    if (hp > 0.02) a.dans(0, 0, zc, 0, () => pieds(a, 'pied', l, pc, hp, { style: 'droit', retrait: 0.09, r: 0.022 }));
    a.coussin('tissu', 0, hp, zc, l, 0.2, pc, 0.04);
    a.coussin('tissu', 0, hp + 0.12, -p / 2 + dos / 2, l, h - hp - 0.17, dos, r);
    if (br) for (const s of deuxCotes) if (!(angle && s === angle)) a.coussin('tissu', s * (l / 2 - br / 2), hp + 0.05, zc, br, (o.hbras || 0.6) - hp - 0.05, pc, r);
    const place = l - (angle ? br : 2 * br);
    const x0 = -l / 2 + (angle === -1 ? 0 : br);
    // le nombre d'assises suit la largeur si on change beaucoup la taille
    let n = o.places || max(1, round(place / 0.75));
    if (place / n < 0.46 || (n > 1 && place / n > 1)) n = max(1, round(place / 0.7));
    const la = angle ? 0.95 : 0;
    const libre = place - la;
    const nn = angle ? max(1, round(libre / 0.75)) : n;
    const depart = angle === -1 ? x0 + la : x0;
    rangee(nn, (i) => {
      const w = libre / nn;
      const x = depart + w * (i + 0.5);
      a.coussin('tissu', x, ass - 0.14, zc + dos / 2, w - 0.008, 0.17, pc - dos + 0.01, r * 0.9);
      a.coussin('tissu', x, ass, -p / 2 + dos + 0.07, w - 0.02, h - ass + 0.02, 0.2, 0.08, -0.14);
    });
    if (angle) {
      const x = angle * (l / 2 - la / 2);
      a.coussin('tissu', x, hp, 0, la, 0.2, p, 0.04);
      a.coussin('tissu', x, ass - 0.14, dos / 2, la - 0.008, 0.17, p - dos, r * 0.9);
      a.coussin('tissu', x, ass, -p / 2 + dos + 0.07, la - 0.02, h - ass + 0.02, 0.2, 0.08, -0.14);
      if (hp > 0.02) for (const s of deuxCotes) a.cyl('pied', x + s * (la / 2 - 0.09), 0, p / 2 - 0.09, 0.016, 0.022, hp, 10);
    }
    if (o.deco !== false) {
      coussinDeco(a, 'coussin', -l / 2 + br + 0.24, ass + 0.02, -p / 2 + dos + 0.24, 0.42, 0.35);
      if (l > 1.5) coussinDeco(a, 'coussin', l / 2 - (angle === 1 ? 0.25 : br + 0.24), ass + 0.02, -p / 2 + dos + 0.24, 0.42, -0.35);
    }
  },
  convertible(a, d, o) {
    FABRIQUE.canape(a, d, { ...o, deco: true });
    a.boite('metal', 0, 0.13, d.p / 2 + 0.001, d.l * 0.5, 0.012, 0.004);
  },
  fauteuil(a, { l, p, h }, o) {
    if (o.style === 'boule') {
      const n = 11;
      a.cyl('tissu', 0, 0.04, 0.02, l * 0.4, l * 0.42, 0.3, 28);
      a.coussin('tissu', 0, 0.3, 0.05, l * 0.72, 0.16, p * 0.68, 0.075);
      rangee(n, (i) => {
        const t = PI * (0.02 + (0.96 * i) / (n - 1));
        a.coussin('tissu', cos(t) * (l / 2 - 0.1), 0.06, 0.06 - sin(t) * (p / 2 - 0.05), 0.2, h - 0.06 - (1 - sin(t)) * h * 0.22, 0.24, 0.095, 0, t + PI / 2);
      });
      return;
    }
    if (o.style === 'bois') {
      for (const s of deuxCotes) {
        const x = s * (l / 2 - 0.02);
        a.tige('bois', [x, 0, p / 2 - 0.06], [x, 0.6, p / 2 - 0.1], 0.016, 0.02);
        a.tige('bois', [x, 0, -p / 2 + 0.06], [x, 0.6, -p / 2 + 0.16], 0.016, 0.02);
        a.boite('bois', x, 0.6, 0.02, 0.055, 0.025, p - 0.16);
        a.tige('bois', [x, 0.33, p / 2 - 0.09], [x, 0.27, -p / 2 + 0.12], 0.014);
      }
      a.coussin('tissu', 0, 0.3, 0.02, l - 0.09, 0.15, p - 0.2, 0.05, 0.08);
      a.coussin('tissu', 0, 0.4, -p / 2 + 0.17, l - 0.09, h - 0.42, 0.15, 0.06, -0.28);
      return;
    }
    if (o.style === 'rotin') {
      pieds(a, 'metal', l * 0.75, p * 0.75, 0.32, { style: 'compas', r: 0.012 });
      a.tour('fibre', [[0.02, 0.3], [l * 0.33, 0.31], [l * 0.42, 0.4], [l * 0.44, 0.42]], 0, 0, 0.02, 24);
      const n = 13;
      rangee(n, (i) => {
        const t = PI * (-0.08 + (1.16 * i) / (n - 1));
        const hh = h - 0.38 - (1 - max(0, sin(t))) * h * 0.24;
        a.boite('fibre', cos(t) * l * 0.44, 0.38, 0.02 - sin(t) * p * 0.42, l * 0.135, hh, 0.014, 0.12 * sin(t), t + PI / 2);
      });
      a.coussin('tissu', 0, 0.39, 0.05, l * 0.66, 0.1, p * 0.62, 0.045);
      return;
    }
    FABRIQUE.canape(a, { l, p, h }, { ...o, places: 1, bras: 0.15, deco: false });
  },
  pouf(a, { l, p, h }, o) {
    if (o.style === 'cannele') {
      const n = 22;
      a.cyl('tissu', 0, 0.02, 0, l / 2 - 0.03, l / 2 - 0.03, h - 0.05, 28);
      rangee(n, (i) => a.cyl('tissu', cos((i / n) * PI * 2) * (l / 2 - 0.03), 0.02, sin((i / n) * PI * 2) * (p / 2 - 0.03), 0.045 * l / 0.5, 0.045 * l / 0.5, h - 0.07, 8));
      a.tour('tissu', [[0, h], [l * 0.36, h - 0.006], [l * 0.47, h - 0.04], [l * 0.48, h - 0.07]]);
    } else if (o.style === 'tresse') {
      a.tour('fibre', [[l * 0.36, 0], [l * 0.48, h * 0.2], [l * 0.5, h * 0.5], [l * 0.48, h * 0.8], [l * 0.36, h * 0.97], [0, h]]);
    } else a.coussin('tissu', 0, 0, 0, l, h, p, 0.07);
  },
  tableBasse(a, { l, p, h }, o) {
    if (o.style === 'cannelee') {
      const n = max(24, round((l * PI) / 0.055));
      a.cyl('bois', 0, 0, 0, l / 2 - 0.025, l / 2 - 0.025, h - 0.03, 36);
      rangee(n, (i) => a.cyl('bois', cos((i / n) * PI * 2) * (l / 2 - 0.028), 0, sin((i / n) * PI * 2) * (p / 2 - 0.028), 0.022, 0.022, h - 0.03, 6));
      a.plaque('plateau', contour(l, p, 'rond', 48), h - 0.03, 0.03);
    } else if (o.style === 'gigogne') {
      for (const [x, z, k, y] of [[-l * 0.15, -p * 0.05, 0.7, h], [l * 0.22, p * 0.12, 0.54, h * 0.76]]) {
        a.dans(x, 0, z, 0, () => {
          a.plaque('plateau', contour(l * k, l * k, 'rond', 40), y - 0.025, 0.025);
          rangee(3, (i) => a.tige('metal', [cos(i * 2.09) * l * k * 0.36, 0, sin(i * 2.09) * l * k * 0.36], [cos(i * 2.09) * l * k * 0.36, y - 0.02, sin(i * 2.09) * l * k * 0.36], 0.01));
          a.tore('metal', 0, 0.012, 0, l * k * 0.36, 0.008);
        });
      }
    } else if (o.style === 'galet') {
      a.plaque('plateau', contour(l, p, 'galet', 48), h - 0.045, 0.045, 0.012);
      for (const [x, z] of [[-0.24, -0.12], [0.25, -0.08], [0.02, 0.2]]) a.cyl('bois', x * l, 0, z * p, 0.05, 0.065, h - 0.045, 18);
    } else if (o.style === 'socles') {
      // dalle épaisse posée sur deux blocs décalés
      a.boite('plateau', 0, h - 0.085, 0, l, 0.085, p);
      for (const s of deuxCotes) a.boite('bois', s * l * 0.23, 0, s * p * 0.1, l * 0.32, h - 0.085, p * 0.62);
    } else if (o.style === 'tambour') {
      const r = l / 2;
      a.cyl('bois', 0, 0, 0, r * 0.84, r * 0.84, 0.06, 40);
      a.cyl('bois', 0, 0.06, 0, r, r, h - 0.06 - 0.018, 44);
      a.cyl('plateau', 0, h - 0.018, 0, r * 0.985, r * 0.985, 0.018, 44);
    } else if (o.style === 'pilier') {
      const r = l / 2;
      a.tour('plateau', [[r * 0.94, h - 0.075], [r, h - 0.06], [r, h - 0.012], [r * 0.985, h], [0, h]], 0, 0, 0, 44);
      a.cyl('plateau', 0, h - 0.077, 0, r * 0.94, r * 0.94, 0.003, 40);
      a.tour('bois', [[r * 0.56, 0], [r * 0.58, 0.02], [r * 0.5, h * 0.5], [r * 0.6, h - 0.075]], 0, 0, 0, 34);
    } else if (o.style === 'bobine') {
      const r = l / 2;
      a.tour('bois', [[r * 0.86, 0], [r * 0.9, 0.02], [r * 0.82, h * 0.12], [r * 0.56, h * 0.42], [r * 0.56, h * 0.55], [r * 0.86, h * 0.86], [r * 0.98, h - 0.03]], 0, 0, 0, 30);
      const n = 18;
      rangee(n, (i) => { const t = (i / n) * PI * 2; a.tube('bois', [[cos(t) * r * 0.84, 0.03, sin(t) * r * 0.84], [cos(t) * r * 0.58, h * 0.48, sin(t) * r * 0.58], [cos(t) * r * 0.9, h * 0.88, sin(t) * r * 0.9]], 0.011, 8, 5); });
      a.cyl('plateau', 0, h - 0.03, 0, r, r, 0.03, 32);
    } else if (o.style === 'bloc') {
      a.boite('bois', 0, h - 0.05, 0, l, 0.05, p);
      for (const s of deuxCotes) a.boite('bois', s * (l / 2 - 0.03), 0, 0, 0.06, h - 0.05, p);
      a.boite('bois', 0, 0.09, 0, l - 0.12, 0.03, p - 0.06);
    } else {
      a.plaque('plateau', contour(l, p, o.forme || 'rect'), h - 0.03, 0.03);
      pieds(a, 'bois', l * 0.86, p * 0.86, h - 0.03, { style: 'compas', r: 0.022 });
      if (o.tablette) a.boite('fibre', 0, h * 0.35, 0, l * 0.8, 0.018, p * 0.72);
    }
  },
  meuble(a, { l, p, h }, o) { caisson(a, l, p, h, o); },
  tele(a, { l, p, h }, o) {
    const y = o.pied ? 0.07 : 0;
    a.coussin('noir', 0, y, 0, l, h - y, min(p, 0.05), 0.008);
    a.boite('ecran', 0, y + 0.012, min(p, 0.05) / 2, l - 0.02, h - y - 0.026, 0.003);
    if (o.pied) for (const s of deuxCotes) a.tige('noir', [s * l * 0.32, 0.075, 0], [s * l * 0.36, 0.005, 0.1], 0.008), a.tige('noir', [s * l * 0.32, 0.075, 0], [s * l * 0.36, 0.005, -0.1], 0.008);
  },
  bibliotheque(a, { l, p, h }, o) {
    const n = max(2, round(h / 0.36));
    if (o.style === 'metal' || o.style === 'echelle') {
      const inc = o.style === 'echelle';
      for (const s of deuxCotes) {
        a.tige('metal', [s * (l / 2 - 0.012), 0, p / 2 - 0.012], [s * (l / 2 - 0.012), h, inc ? -p / 2 + 0.03 : p / 2 - 0.012], 0.011);
        a.tige('metal', [s * (l / 2 - 0.012), 0, -p / 2 + 0.012], [s * (l / 2 - 0.012), h, -p / 2 + 0.012], 0.011);
      }
      rangee(n, (i) => {
        const y = 0.1 + (i * (h - 0.16)) / (n - 1);
        const k = inc ? 1 - (y / h) * 0.6 : 1;
        a.boite('bois', 0, y, -p / 2 + (p * k) / 2, l - 0.02, 0.022, p * k - 0.01);
        if (o.garni && i < n - 1) garnir(a, i, y + 0.022, l, -p / 2 + (p * k) / 2);
      });
      return;
    }
    const c = max(1, round(l / (o.cube ? 0.38 : 0.8)));
    const cols = [];
    rangee(c, () => cols.push({ cases: Array.from({ length: n }, (_, i) => ({ t: o.bas && i === n - 1 ? 'p' : 'o', d: 1 })) }));
    caisson(a, l, p, h, { cols, assise: 'socle', hp: 0.05, face: 'facade', style: o.facade || 'lisse', poi: 'bouton' });
    if (o.garni) {
      const pas = (h - 0.07) / n;
      rangee(c, (k) => rangee(n - (o.bas ? 1 : 0), (i) => {
        const x = -l / 2 + (l / c) * (k + 0.5);
        a.dans(x, 0, 0, 0, () => garnir(a, i + k * 3, 0.05 + pas * (n - 1 - i) + 0.022, l / c, 0));
      }));
    }
  },
  etagereMurale(a, { l, p, h }, o) {
    const n = o.n || 1;
    rangee(n, (i) => {
      const y = n === 1 ? 0 : (i * (h - 0.035)) / (n - 1);
      a.boite('bois', 0, y, 0, l, 0.035, p);
      if (o.led) {
        a.boite('lumiere', 0, y - 0.004, -p / 2 + 0.03, l - 0.03, 0.005, 0.012);
        a.halo(0, y - 0.17, -p / 2 + 0.004, l - 0.02, 0.34);
        a.lampe(0, y - 0.08, 0.05, 0.35);
      }
      if (o.equerres) for (const s of deuxCotes) { a.boite('metal', s * l * 0.38, y - 0.13, -p / 2 + 0.006, 0.02, 0.13, 0.008); a.tige('metal', [s * l * 0.38, y - 0.12, -p / 2 + 0.01], [s * l * 0.38, y - 0.004, p * 0.25], 0.006); }
    });
    if (o.cube) { for (const s of deuxCotes) a.boite('bois', s * (l / 2 - 0.0175), 0, 0, 0.035, h, p); }
    if (o.garni) rangee(n, (i) => garnir(a, i * 2 + 1, (n === 1 ? 0 : (i * (h - 0.035)) / (n - 1)) + 0.035, l, 0, true));
  },

  /* cuisine */
  cuisineBas(a, { l, p, h }, o) {
    const e = o.sansPlan ? 0 : 0.038;
    const y = h - e;
    const profil = o.cols || [{ cases: [{ t: 'p' }] }];
    const face = o.facade || 'lisse';
    if (o.four) {
      caisson(a, l, p - 0.02, y, { cols: [{ cases: [{ t: 'o' }] }], assise: 'socle', hp: 0.1, bois: 'caisson', socle: 'facade', sansDessus: true });
      four(a, 0, 0.13, p / 2 - 0.032, l - 0.012, 0.6);
      facade(a, 'facade', 0, 0.73, p / 2 - 0.03, l, y - 0.73);
    } else {
      caisson(a, l, p - 0.02, y, { cols: profil, assise: 'socle', hp: 0.1, bois: 'caisson', face: 'facade', socle: 'facade', style: face, sansDessus: true, sansHaut: Boolean(o.evier), poi: o.poi || 'barre', dedans: o.evier ? 'evier' : 'cuisson' });
      if (o.lave) a.boite('noir', 0, y - 0.022, p / 2 - 0.028, l - 0.02, 0.012, 0.02);
    }
    if (o.sansPlan) return;
    if (o.evier) {
      const n = o.evier;
      const w = min(0.42, (l - 0.14) / n - 0.03);
      const trous = [];
      rangee(n, (i) => trous.push({ x: (i - (n - 1) / 2) * (w + 0.03), z: 0.02, l: w, p: 0.38 }));
      planPerce(a, 'plan', l, p, y, e, trous);
      for (const t of trous) bac(a, 'cuve', t.x, h - 0.001, t.z, t.l, t.p, 0.17);
      robinet(a, 0, h, -p / 2 + 0.06, 0.32, 0.2);
    } else a.boite('plan', 0, y, 0, l, e, p);
    if (o.plaque) {
      a.boite('vitro', 0, h, 0.01, min(l - 0.02, 0.59), 0.006, 0.5);
      for (const [x, z, r] of [[-0.14, 0.12, 0.09], [0.14, 0.12, 0.075], [-0.14, -0.12, 0.075], [0.14, -0.12, 0.09]]) a.tore('inox', x, h + 0.006, z + 0.01, r, 0.0012);
    }
  },
  cuisineAngle(a, { l, p, h }, o) {
    // module en L : dos et côté gauche contre les murs
    const q = 0.6;
    const y = h - 0.038;
    a.boite('caisson', -l / 2 + q / 2 - 0.01, 0.1, -p / 2 + q / 2 - 0.01, q - 0.02, y - 0.1, q - 0.02);
    a.boite('facade', (q - 0.05) / 2, 0, -p / 2 + (q - 0.05) / 2, l - q, 0.1, q - 0.07);
    const barre = o.poi === 'rainuree';
    // deux portes en équerre ; chacune cache la moitié du meuble
    const aile = (long, droite) => {
      const ouvre = a.mobile(droite ? 'droite' : 'gauche', [(droite ? 1 : -1) * (long / 2), 0.1, 0.02], () => {
        facade(a, 'facade', 0, 0.1, 0, long, y - 0.1, o.facade || 'lisse');
        if (droite && o.facade !== 'gorge') poignee(a, 'metal', -long / 2 + (barre ? 0.115 : 0.05), y - (barre ? 0.045 : 0.12), 0.02, o.poi || 'barre', barre ? 'h' : 'v');
      });
      if (!ouvre) { a.boite('caisson', 0, 0.1, -q / 2 + 0.01, long, y - 0.1, q - 0.04); return; }
      bacOuvert(a, 'caisson', 0, 0.1, -q + 0.03, -0.002, long, y - 0.1, 0.018);
      CONTENUS.cuisson(a, { x: 0, y: 0.12, w: long - 0.04, h: y - 0.14, z0: -q + 0.05, z1: -0.01 }, 'caisson');
    };
    a.dans(-l / 2 + q + (l - q) / 2, 0, -p / 2 + q - 0.03, 0, () => aile(l - q, true));
    a.dans(-l / 2 + q - 0.03, 0, -p / 2 + q + (p - q) / 2, PI / 2, () => aile(p - q, false));
    a.plaque('plan', [[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, -p / 2 + q], [-l / 2 + q, -p / 2 + q], [-l / 2 + q, p / 2], [-l / 2, p / 2]], y, 0.038, 0.002);
  },
  cuisineHaut(a, { l, p, h }, o) {
    if (o.ouvert) {
      caisson(a, l, p, h, { cols: [{ cases: [{ t: 'o', n: 1 }] }], assise: 'suspendu', bois: 'facade', sansDessus: true });
      garnir(a, 4, 0.022, l, 0, true);
      return;
    }
    caisson(a, l, p, h, { cols: o.cols || [{ cases: [{ t: o.vitre ? 'v' : 'p' }] }], assise: 'suspendu', bois: 'caisson', face: 'facade', style: o.facade || 'lisse', sansDessus: true, haut: true, poi: o.poi || 'barre', dedans: 'vaisselle' });
  },
  colonne(a, { l, p, h }, o) {
    if (o.four) {
      caisson(a, l, p, h, { poi: o.poi || 'barre', cols: [{ cases: [{ t: 'p', h: h - 1.62, d: 1 }, { t: 'o', h: 0.98 }, { t: 't', h: 0.54 }] }], assise: 'socle', hp: 0.1, bois: 'caisson', face: 'facade', socle: 'facade', style: o.facade || 'lisse', sansDessus: true, haut: true, dedans: 'cuisson' });
      four(a, 0, 0.67, p / 2 - 0.02, l - 0.012, 0.58);
      four(a, 0, 1.26, p / 2 - 0.02, l - 0.012, 0.35, true);
      return;
    }
    caisson(a, l, p, h, { poi: o.poi || 'barre', cols: [{ cases: o.cases || [{ t: 'p', h: 1, d: 1 }, { t: 'p', h: 1.5, d: 1 }] }], assise: 'socle', hp: 0.1, bois: o.cases && o.massif ? 'facade' : 'caisson', face: 'facade', socle: 'facade', style: o.facade || 'lisse', sansDessus: true, dedans: 'epicerie' });
  },
  /** Colonne four et micro-ondes, du sol au haut des meubles hauts. */
  colonneFours(a, { l, p, h }, o) {
    const k = (h - 0.1) / 2.232;
    const H = [0.502, 0.492, 0.593, 0.645];
    caisson(a, l, p, h, {
      cols: [{ cases: [{ t: 'p', h: H[0], d: 1 }, o.cache ? { t: 'p', h: H[1], d: 1, centre: true, bascule: 'haut', dedans: 'rien' } : { t: 'o', h: H[1] }, { t: 'o', h: H[2] }, { t: 'p', h: H[3], d: 1 }] }],
      assise: 'socle', hp: 0.1, bois: 'facade', face: 'facade', socle: 'facade', style: o.facade || 'lisse', sansDessus: true, poi: o.poi || 'barre', dedans: 'cuisson'
    });
    const z = p / 2 - 0.02;
    const w = l - 0.006;
    if (o.cache) {
      fourLisse(a, 0, 0.1 + H[3] * k + 0.002, z, w, H[2] * k - 0.004);
      // le micro-ondes se referme avec la porte du meuble, qui le cache
      const [libre, niche, i] = [a.ouverture, a.ouverture(1), a.mobiles.length];
      a.ouverture = (q) => (q === i ? min(libre(q), niche) : libre(q));
      microOndes(a, { x: 0, y: 0.1 + (H[3] + H[2]) * k + 0.01, w: l - 0.044, h: H[1] * k - 0.03, z0: -p / 2 + 0.014, z1: p / 2 - 0.028 }, niche > 0);
      a.ouverture = libre;
      return;
    }
    // four
    const y0 = 0.1 + H[3] * k + 0.002;
    const hf = H[2] * k - 0.004;
    const sf = hf * 0.8;
    a.boite('vitro', 0, y0 + sf, z + 0.01, w, hf - sf, 0.022);
    a.boite('inox', 0, y0 + sf, z + 0.0215, w, 0.003, 0.002);
    const porte = a.mobile('bas', [0, y0 + 0.004, z], () => {
      a.boite('vitro', 0, y0, z + 0.01, w, sf - 0.002, 0.022);
      a.boite('noir', 0, y0 + 0.06, z + 0.022, w * 0.78, hf * 0.58, 0.002);
      a.tige('inox', [-w * 0.4, y0 + hf * 0.75, z + 0.055], [w * 0.4, y0 + hf * 0.75, z + 0.055], 0.007);
      for (const s of deuxCotes) a.tige('inox', [s * w * 0.37, y0 + hf * 0.75, z + 0.02], [s * w * 0.37, y0 + hf * 0.75, z + 0.055], 0.005);
    });
    if (porte) cavite(a, 0, y0 + 0.004, z - 0.002, w - 0.004, sf - 0.006);
    for (const s of deuxCotes) {
      a.tige('inox', [s * w * 0.27, y0 + hf * 0.9, z + 0.02], [s * w * 0.27, y0 + hf * 0.9, z + 0.042], 0.017, 0.015, 18);
    }
    a.boite('lumiere', 0, y0 + hf * 0.885, z + 0.0215, 0.05, 0.012, 0.001);
    // micro-ondes et son cadre
    const y1 = 0.1 + (H[3] + H[2]) * k;
    const hm = H[1] * k;
    a.boite('facade', 0, y1 + 0.002, z + 0.01, w, 0.045, 0.02);
    a.boite('facade', 0, y1 + hm - 0.047, z + 0.01, w, 0.045, 0.02);
    const wp = w * 0.79;
    a.boite('vitro', wp / 2, y1 + 0.049, z + 0.01, w - wp - 0.002, hm - 0.098, 0.022);
    const micro = a.mobile('gauche', [-w / 2, y1 + 0.049, z + 0.02], () => {
      a.boite('vitro', -w / 2 + wp / 2, y1 + 0.049, z + 0.01, wp - 0.002, hm - 0.098, 0.022);
      a.boite('noir', -w * 0.09, y1 + 0.085, z + 0.022, w * 0.66, hm - 0.17, 0.002);
      a.boite('inox', w * 0.27, y1 + 0.085, z + 0.032, 0.008, hm - 0.17, 0.012);
    });
    if (micro) {
      bacOuvert(a, 'i-blanc', -w / 2 + wp / 2, y1 + 0.052, z - 0.36, z - 0.002, wp - 0.01, hm - 0.104, 0.025);
      a.cyl('i-verre', -w / 2 + wp / 2, y1 + 0.085, z - 0.18, 0.13, 0.135, 0.008, 28);
      a.boite('i-lueur', -w / 2 + wp - 0.036, y1 + hm * 0.6, z - 0.18, 0.004, 0.04, 0.05);
    }
    a.tige('inox', [w * 0.38, y1 + hm * 0.42, z + 0.02], [w * 0.38, y1 + hm * 0.42, z + 0.036], 0.017, 0.015, 18);
    a.boite('lumiere', w * 0.38, y1 + hm * 0.66, z + 0.0215, 0.045, 0.012, 0.001);
  },
  /** Niche ouverte à trois cases, fond foncé, garnie ou vide. */
  nicheHaute(a, { l, p, h }, o) {
    const e = 0.018;
    const n = 3;
    for (const s of deuxCotes) a.boite('facade', s * (l / 2 - e / 2), 0, 0, e, h, p);
    a.boite('fond', 0, e, -p / 2 + 0.006, l - 2 * e, h - 2 * e, 0.012);
    for (const s of deuxCotes) a.boite('fond', s * (l / 2 - e - 0.0015), e, -0.008, 0.003, h - 2 * e, p - 0.016);
    const pas = (h - e) / n;
    rangee(n + 1, (i) => a.boite('facade', 0, i * pas, i && i < n ? -0.006 : 0, l - 2 * e, e, i && i < n ? p - 0.012 : p));
    if (!o.garni) return;
    const [w, z] = [l - 2 * e, 0.02];
    livres(a, -w / 2 + 0.012, e, z, w * 0.62, min(0.21, pas * 0.85), 4);
    const r = min(0.055, w * 0.24);
    const y1 = pas + e;
    a.tour('ceramique', [[r * 0.6, 0], [r, r * 0.8], [r * 0.95, r * 1.4], [r * 0.5, r * 2], [r * 0.56, r * 2.3], [r * 0.46, r * 2.25]], w * 0.06, y1, z, 26);
    a.tube('ceramique', [[w * 0.06 + r * 0.5, y1 + r * 2.1, z], [w * 0.06 + r * 1.25, y1 + r * 1.8, z], [w * 0.06 + r * 0.95, y1 + r * 1.1, z]], 0.004, 10, 6);
    const y2 = 2 * pas + e;
    pot(a, r * 0.85, r * 1.5, 0, y2, z);
    PLANTES.retombante(a, w * 0.75, min(0.1, pas * 0.35), 0, y2 + r * 1.4, z, 0.07);
  },
  plaquePosee(a, { l, p, h }) {
    a.boite('vitro', 0, 0, 0, l, h, p);
    for (const [u, v, r] of [[-0.27, 0.24, 0.1], [-0.27, -0.24, 0.085], [0.27, 0.24, 0.085], [0.27, -0.24, 0.1]]) a.tore('inox', u * l, h, v * p, min(r, p * 0.21), 0.0009);
    rangee(5, (i) => a.boite('inox', -0.06 + i * 0.03, h - 0.0005, p / 2 - 0.03, 0.006, 0.001, 0.006));
  },
  fileur(a, { l, p, h }, o) {
    a.boite('facade', 0, 0, -0.004, l, h, p - 0.008);
    if (o.led) a.boite('lumiere', 0, -0.003, 0, l, 0.003, 0.01);
  },
  coffrageHaut(a, { l, p, h }) { a.boite('coffrage', 0, 0, 0, l, h, p); },
  /** Plan de travail d'un seul tenant, évier à égouttoir et mitigeur coudé. */
  planEvier(a, { l, p, h }, o) {
    const s = o.inverse ? -1 : 1;
    const w = min(1, l - 0.12);
    const c0 = max(-l / 2 + w / 2 + 0.06, -l * 0.115) * s;
    const t = { x: s * w * 0.215, l: w * 0.49, p: min(0.4, p - 0.18), z: 0.02 };
    planPerce(a, 'plan', l, p, 0, h, [{ ...t, x: c0 + t.x }]);
    a.dans(c0, 0, 0, 0, () => {
      planPerce(a, 'cuve', w, min(0.5, p - 0.08), h, 0.006, [t]);
      bac(a, 'cuve', t.x, h + 0.004, t.z, t.l, t.p, 0.19);
      rangee(7, (i) => a.boite('cuve', -s * w * (0.12 + i * 0.045), h + 0.006, 0.02, 0.007, 0.003, t.p * 0.86));
      const [x, z, y] = [-s * w * 0.067, -min(0.5, p - 0.08) / 2 + 0.05, h + 0.006];
      a.cyl('robinet', x, y, z, 0.024, 0.024, 0.012, 18);
      a.tige('robinet', [x, y, z], [x, y + 0.33, z], 0.0125, 0.0125, 14);
      a.boule('robinet', x, y + 0.33, z, 0.0125);
      a.tige('robinet', [x, y + 0.33, z], [x + s * 0.17, y + 0.33, z + 0.12], 0.0115, 0.0115, 14);
      a.boule('robinet', x + s * 0.17, y + 0.33, z + 0.12, 0.0115);
      a.tige('robinet', [x + s * 0.17, y + 0.33, z + 0.12], [x + s * 0.17, y + 0.295, z + 0.12], 0.0115, 0.0115, 14);
      a.tige('robinet', [x, y + 0.06, z], [x + s * 0.045, y + 0.06, z], 0.011, 0.011, 12);
      a.tige('robinet', [x + s * 0.04, y + 0.06, z], [x + s * 0.045, y + 0.14, z], 0.004, 0.004, 8);
    });
  },
  /** Péninsule : un bout contre le mur, casseroliers et plaque devant, coin repas derrière. */
  peninsule(a, { l, p, h }, o) {
    const s = o.mur || 1; // côté du mur
    const e = 0.038;
    const y = h - e;
    const [pc, avant] = [min(0.58, p * 0.65), 0.02];
    const bout = min(0.294, l * 0.12); // débord du plan au bout libre
    const fil = 0.05;
    const long = l - bout - fil - 0.016;
    const zc = p / 2 - avant - pc / 2;
    const n = max(1, round(long / 1.2));
    const cases = [{ t: 't', h: 1 }, { t: 't', h: 1.5 }, { t: 't', h: 1.5 }];
    const xc = s * (l / 2 - fil - long / 2);
    a.dans(xc, 0, zc, 0, () => caisson(a, long, pc, y, { cols: Array.from({ length: n }, () => ({ cases })), assise: 'socle', hp: 0.1, bois: 'facade', face: 'facade', socle: 'facade', style: o.facade || 'lisse', sansDessus: true, poi: o.poi || 'barre', dedans: 'cuisson' }));
    a.boite('facade', s * (l / 2 - fil / 2), 0, zc - 0.004, fil, y, pc - 0.008);
    a.boite('facade', s * (l / 2 - fil - long - 0.008), 0, zc, 0.016, y, pc);
    const zd = p / 2 - avant - pc; // dos des caissons
    a.boite('facade', xc, 0.05, zd - 0.008, long, y - 0.05, 0.016);
    a.boite('noir', xc, 0, zd - 0.007, long, 0.05, 0.014);
    // caisson arrière, sous la partie cuisson
    const arr = zd + p / 2 - 0.012;
    const la = min(1.15, l * 0.42);
    a.boite('facade', s * (l / 2 - la / 2), 0.05, zd - arr / 2, la, y - 0.05, arr);
    a.boite('noir', s * (l / 2 - la / 2), 0, zd - arr / 2 + 0.004, la - 0.008, 0.05, arr - 0.008);
    a.boite('plan', 0, y, 0, l, e, p);
    if (o.plaque) {
      const [w, q] = [min(0.78, l * 0.4), min(0.52, p - 0.12)];
      const [x, z] = [s * (l / 2 - fil - long / n / 2), p / 2 - 0.045 - q / 2];
      a.boite('vitro', x, h, z, w, 0.006, q);
      for (const [u, v, r] of [[-0.3, 0.24, 0.1], [-0.3, -0.24, 0.085], [0.3, 0.24, 0.085], [0.3, -0.24, 0.1]]) a.tore('inox', x + u * w * 0.9, h + 0.006, z + v * q, r, 0.0009);
    }
  },
  frigo(a, { l, p, h }, o) {
    const r = o.retro ? 0.06 : 0.012;
    a.boite('noir', 0, 0, -0.02, l - 0.04, 0.05, p - 0.08);
    const portes = o.americain ? [[-l / 4, 0.62, l / 2, h - 0.64], [l / 4, 0.62, l / 2, h - 0.64], [0, 0.05, l, 0.55]] : [[0, 0.7, l, h - 0.72], [0, 0.05, l, 0.63]];
    const degres = portes.map(([x, y, w, k], i) => {
      const type = o.americain ? ['gauche', 'droite', 'tiroir'][i] : 'gauche';
      return a.mobile(type, [type === 'droite' ? x + w / 2 : x - w / 2, y, p / 2 - 0.005], (d) => {
        a.coussin('carrosserie', x, y, p / 2 - 0.035, w - 0.008, k, 0.06, r);
        if (o.americain && i === 2) a.boite('metal', 0, y + k - 0.09, p / 2 + 0.01, l * 0.7, 0.018, 0.018);
        else a.boite('metal', o.americain ? (i ? 0.05 : -0.05) : l / 2 - 0.07, i && !o.americain ? y + k - 0.34 : y + 0.12, p / 2 + 0.012, 0.018, 0.3, 0.018);
        if (d && type === 'tiroir') boiteTiroir(a, 'i-blanc', x, y + 0.03, p / 2 - 0.066, w - 0.1, k - 0.2, p - 0.2, 'cuisson');
        else if (d && (o.americain || !i)) balconnets(a, x, y + 0.03, p / 2 - 0.066, w - 0.03, k - 0.06);
      }, p * 0.6);
    });
    if (!degres.some((d) => d)) a.coussin('carrosserie', 0, 0.03, -0.03, l, h - 0.03, p - 0.06, r);
    else {
      const [z0, z1, e] = [-p / 2, p / 2 - 0.066, 0.035];
      const sep = o.americain ? 0.6 : 0.68;
      bacOuvert(a, 'carrosserie', 0, 0.03, z0, z1, l, h - 0.03, e);
      a.boite('carrosserie', 0, sep - 0.02, (z0 + z1) / 2, l - 0.02, 0.04, z1 - z0);
      if (o.americain) {
        a.boite('carrosserie', 0, sep, (z0 + z1) / 2, 0.05, h - sep - 0.02, z1 - z0);
        for (const i of [0, 1]) if (degres[i]) CONTENUS[i ? 'frigo' : 'congel'](a, { x: (i - 0.5) * (l / 2 - 0.005), y: sep + 0.022, w: l / 2 - 0.07, h: h - sep - 0.06, z0: z0 + e, z1 });
      } else {
        if (degres[0]) CONTENUS.frigo(a, { x: 0, y: sep + 0.022, w: l - 2 * e, h: h - sep - 0.06, z0: z0 + e, z1 });
        if (degres[1]) CONTENUS.congel(a, { x: 0, y: 0.066, w: l - 2 * e, h: sep - 0.09, z0: z0 + e, z1 });
      }
    }
  },
  piano(a, { l, p, h }) {
    a.boite('noir', 0, 0, -0.02, l - 0.04, 0.09, p - 0.08);
    const [b0, b1] = [0.17, h - 0.19]; // hauteur des fours
    a.boite('carrosserie', 0, 0.09, -0.01, l, b0 - 0.09, p - 0.03);
    a.boite('carrosserie', 0, b1, -0.01, l, h - 0.02 - b1, p - 0.03);
    a.boite('noir', 0, h - 0.02, 0, l, 0.014, p);
    const n = l > 0.8 ? 2 : 1;
    rangee(n, (i) => {
      const w = l / n;
      const x = -l / 2 + w * (i + 0.5);
      const ouvre = a.mobile('bas', [x, b0 + 0.004, p / 2 - 0.025], () => {
        a.boite('carrosserie', x, b0 + 0.004, p / 2 - 0.017, w - 0.012, b1 - b0 - 0.008, 0.016);
        a.boite('ecran', x, b0 + 0.06, p / 2 - 0.009, w - 0.1, (b1 - b0) * 0.62, 0.002);
        a.tige('metal', [x - w / 2 + 0.07, b1 - 0.05, p / 2 + 0.02], [x + w / 2 - 0.07, b1 - 0.05, p / 2 + 0.02], 0.009);
        for (const s of deuxCotes) a.tige('metal', [x + s * (w / 2 - 0.09), b1 - 0.05, p / 2 - 0.01], [x + s * (w / 2 - 0.09), b1 - 0.05, p / 2 + 0.02], 0.006);
      });
      if (ouvre) { bacOuvert(a, 'carrosserie', x, b0, -p / 2 + 0.005, p / 2 - 0.025, w, b1 - b0, 0.02); cavite(a, x, b0 + 0.02, p / 2 - 0.027, w - 0.04, b1 - b0 - 0.04, p - 0.09); } else a.boite('carrosserie', x, b0, -0.01, w, b1 - b0, p - 0.03);
    });
    rangee(round(l / 0.13), (i) => a.cyl('metal', -l / 2 + 0.09 + i * 0.125, h - 0.12, p / 2 - 0.01, 0.017, 0.017, 0.03, 12, false, PI / 2));
    rangee(l > 0.8 ? 5 : 4, (i) => {
      const [x, z] = l > 0.8 ? [[-0.3, -0.14], [-0.3, 0.12], [0, 0], [0.3, -0.14], [0.3, 0.12]][i] : [[-0.14, -0.13], [-0.14, 0.12], [0.14, -0.13], [0.14, 0.12]][i];
      a.cyl('noir', x, h - 0.006, z, 0.05, 0.045, 0.012, 16);
      for (const t of [0, PI / 2]) a.boite('noir', x, h + 0.008, z, 0.2, 0.01, 0.012, 0, t);
    });
  },
  hotte(a, { l, p, h }, o) {
    if (o.style === 'cloche') {
      a.boite('bois', 0, 0, 0, l, 0.07, p);
      const k = 0.5;
      const P = [[-l / 2 + 0.02, 0.07], [l / 2 - 0.02, 0.07], [l * k / 2, h], [-l * k / 2, h]];
      a.panneau('hotte', P, -p / 2, p * 0.72);
    } else {
      a.coussin('metal', 0, 0, 0, l, 0.05, p, 0.006);
      a.boite('metal', 0, 0.05, -p / 2 + 0.14, 0.26, h - 0.05, 0.24);
    }
    a.boite('lumiere', 0, -0.002, 0.06, l * 0.4, 0.003, 0.03);
    a.lampe(0, -0.1, 0, 0.4);
  },
  ilot(a, { l, p, h }, o) {
    const pc = o.snack ? min(p - 0.3, 0.65) : p - 0.04;
    const zc = -p / 2 + 0.02 + pc / 2;
    const n = max(1, round(l / 0.6));
    a.dans(0, 0, zc, o.snack ? PI : 0, () => caisson(a, l - 0.06, pc, h - 0.04, { cols: Array.from({ length: n }, (_, i) => ({ cases: i % 2 ? [{ t: 't' }, { t: 't' }, { t: 't' }] : [{ t: 'p', d: 1 }] })), assise: 'socle', hp: 0.1, bois: 'facade', face: 'facade', socle: 'facade', style: o.facade || 'lisse', sansDessus: true, poi: o.poi || 'barre', dedans: 'cuisson' }));
    a.boite('plan', 0, h - 0.04, 0, l, 0.04, p);
    if (o.snack) for (const s of deuxCotes) a.boite('plan', s * (l / 2 - 0.02), 0, 0, 0.04, h - 0.04, p);
  },
  planTravail(a, { l, p, h }) { a.boite('plan', 0, 0, 0, l, h, p); },
  credence(a, { l, p, h }, o) {
    a.boite('mural', 0, 0, 0, l, h, min(p, 0.03));
    if (o.led) { a.halo(0, h - 0.2, 0.02, l, 0.4); a.lampe(0, h, 0.15, 0.4); }
  },
  desserte(a, { l, p, h }) {
    pieds(a, 'metal', l, p, h - 0.02, { style: 'carre', r: 0.01, retrait: 0.012 });
    for (const y of [0.12, h * 0.5]) a.boite('fibre', 0, y, 0, l - 0.02, 0.02, p - 0.02);
    a.boite('plan', 0, h - 0.03, 0, l, 0.03, p);
  },

  /* repas */
  table(a, { l, p, h }, o) {
    const e = 0.032;
    a.plaque('plateau', contour(l, p, o.forme || 'rect', 56), h - e, e, 0.005);
    const H = h - e;
    if (o.pied === 'tulipe') a.tour('structure', [[p * 0.3, 0], [p * 0.29, 0.015], [0.05, 0.12], [0.035, 0.4], [0.06, H - 0.06], [p * 0.2, H]]);
    else if (o.pied === 'fut') {
      const r = p * 0.24;
      for (const s of l > 1.6 ? deuxCotes : [0]) a.tour('structure', [[r * 1.12, 0], [r * 1.14, 0.02], [r, H * 0.35], [r * 0.98, H * 0.7], [r * 1.1, H]], s * l * 0.23, 0, 0, 40);
    } else if (o.pied === 'colonnes') {
      for (const s of l > 1.5 ? deuxCotes : [0]) {
        a.dans(s * l * 0.24, 0, 0, 0, () => {
          a.cyl('structure', 0, 0, 0, 0.17, 0.17, H, 26);
          rangee(16, (i) => a.cyl('structure', cos((i / 16) * PI * 2) * 0.165, 0, sin((i / 16) * PI * 2) * 0.165, 0.032, 0.032, H, 6));
        });
      }
    } else if (o.pied === 'treteau') {
      for (const s of deuxCotes) {
        const x = s * l * 0.36;
        for (const z of deuxCotes) a.tige('structure', [x, H, z * 0.06], [x, 0, z * p * 0.38], 0.022);
        a.boite('structure', x, H * 0.3, 0, 0.03, 0.03, p * 0.55);
        a.boite('structure', x, H - 0.05, 0, 0.05, 0.05, p * 0.8);
      }
    } else if (o.pied === 'u') {
      for (const s of deuxCotes) {
        const x = s * (l / 2 - 0.18);
        for (const z of deuxCotes) a.boite('structure', x, 0, z * (p / 2 - 0.1), 0.06, H, 0.02);
        a.boite('structure', x, 0, 0, 0.06, 0.02, p - 0.2);
        a.boite('structure', x, H - 0.02, 0, 0.06, 0.02, p - 0.2);
      }
    } else if (o.pied === 'croix') {
      for (const t of [PI / 4, -PI / 4]) a.dans(0, 0, 0, t, () => {
        a.tige('structure', [-p * 0.4, 0, 0], [p * 0.34, H, 0], 0.026);
        a.tige('structure', [p * 0.4, 0, 0], [-p * 0.34, H, 0], 0.026);
      });
    } else {
      pieds(a, 'structure', o.forme && o.forme !== 'rect' ? l * 0.78 : l, o.forme && o.forme !== 'rect' ? p * 0.8 : p, H, { style: o.pied || 'compas', r: 0.028, retrait: 0.07 });
      if (!o.forme || o.forme === 'rect') for (const s of deuxCotes) a.boite('structure', 0, H - 0.08, s * (p / 2 - 0.08), l - 0.18, 0.08, 0.02);
    }
  },
  chaise(a, { l, p, h }, o) {
    const s0 = o.hAssise || 0.45;
    const st = o.style || 'coque';
    if (o.pivot) {
      a.cyl('metal', 0, 0.08, 0, 0.028, 0.028, s0 - 0.12, 12);
      rangee(5, (i) => { const t = i * 1.2566; a.tige('metal', [0, 0.09, 0], [cos(t) * 0.27, 0.06, sin(t) * 0.27], 0.014); a.boule('noir', cos(t) * 0.27, 0.03, sin(t) * 0.27, 0.03, 0.03, 0.03, 8); });
    } else if (o.haut) {
      pieds(a, 'pied', l * 0.92, p * 0.88, s0 - 0.03, { style: 'compas', r: 0.015 });
      for (const z of deuxCotes) a.tige('pied', [-l * 0.38, 0.24, z * p * 0.36], [l * 0.38, 0.24, z * p * 0.36], 0.009);
      for (const x of deuxCotes) a.tige('pied', [x * l * 0.38, 0.24, -p * 0.36], [x * l * 0.38, 0.24, p * 0.36], 0.009);
    } else pieds(a, 'pied', l * 0.94, p * 0.9, s0 - 0.03, { style: 'compas', r: 0.018 });
    if (st === 'tabouret') { a.tour('assise', [[l * 0.4, s0 - 0.035], [l * 0.45, s0 - 0.02], [l * 0.43, s0], [0, s0 - 0.006]]); return; }
    if (st === 'coque') {
      a.coussin('tissu', 0, s0 - 0.06, 0.02, l * 0.92, 0.09, p * 0.86, 0.04);
      const n = 9;
      rangee(n, (i) => {
        const t = PI * (0.1 + (0.8 * i) / (n - 1));
        const hh = (h - s0) * (0.45 + 0.55 * sin(t));
        a.coussin('tissu', cos(t) * l * 0.43, s0 - 0.03, 0.03 - sin(t) * p * 0.43, l * 0.23, hh + 0.03, 0.055, 0.026, 0, t + PI / 2);
      });
    } else if (st === 'cannage' || st === 'bistrot') {
      const r = st === 'bistrot';
      if (r) a.cyl('assise', 0, s0 - 0.03, 0, l * 0.43, l * 0.44, 0.03, 26);
      else a.coussin('assise', 0, s0 - 0.03, 0.01, l * 0.94, 0.035, p * 0.9, 0.012);
      const arr = (k) => [[-l * 0.42, s0 - 0.03, -p * 0.36], [-l * 0.42 * k, h * 0.86, -p * 0.45], [0, h, -p * 0.47], [l * 0.42 * k, h * 0.86, -p * 0.45], [l * 0.42, s0 - 0.03, -p * 0.36]];
      a.tube('pied', arr(0.96), 0.013, 24, 8);
      if (r) a.tube('pied', arr(0.62).map((q) => [q[0] * 0.66, min(q[1], h - 0.09), q[2] + 0.005]), 0.009, 20, 7);
      else a.boite('fibre', 0, s0 + 0.12, -p * 0.44, l * 0.74, h - s0 - 0.2, 0.008, -0.06);
    } else if (st === 'barreaux') {
      a.coussin('assise', 0, s0 - 0.035, 0.01, l * 0.94, 0.035, p * 0.88, 0.014);
      const n = 6;
      rangee(n, (i) => { const x = -l * 0.36 + (l * 0.72 * i) / (n - 1); a.tige('pied', [x, s0, -p * 0.36], [x * 1.05, h - 0.03, -p * 0.46], 0.008); });
      a.tube('pied', [[-l * 0.44, h - 0.05, -p * 0.4], [0, h - 0.02, -p * 0.48], [l * 0.44, h - 0.05, -p * 0.4]], 0.02, 14, 8);
    } else if (st === 'bureau') {
      a.coussin('tissu', 0, s0 - 0.06, 0.02, l * 0.78, 0.09, p * 0.76, 0.04);
      a.coussin('tissu', 0, s0 + 0.14, -p * 0.36, l * 0.74, h - s0 - 0.14, 0.07, 0.034, -0.1);
      a.tube('metal', [[0, s0 - 0.05, 0], [0, s0 - 0.03, -p * 0.36], [0, s0 + 0.25, -p * 0.42]], 0.016, 12, 8);
      for (const s of deuxCotes) { a.tige('metal', [s * l * 0.38, s0 - 0.03, 0], [s * l * 0.44, s0 + 0.2, 0], 0.01); a.coussin('noir', s * l * 0.44, s0 + 0.19, 0.02, 0.05, 0.025, 0.24, 0.01); }
    } else {
      a.coussin('tissu', 0, s0 - 0.07, 0.02, l * 0.94, 0.1, p * 0.88, 0.04);
      a.coussin('tissu', 0, s0 + 0.04, -p * 0.4, l * 0.92, h - s0 - 0.04, 0.075, 0.035, -0.09);
    }
  },
  banc(a, { l, p, h }, o) {
    if (o.coffre) { caisson(a, l, p, h - 0.06, { cols: Array.from({ length: max(1, round(l / 0.5)) }, () => ({ cases: [{ t: o.ouvert ? 'o' : 't', n: 1 }] })), assise: 'socle', hp: 0.04, style: o.facade || 'lisse', face: 'facade' }); a.coussin('tissu', 0, h - 0.06, 0, l - 0.01, 0.06, p - 0.01, 0.025); return; }
    if (o.tissu) { a.coussin('tissu', 0, h - 0.14, 0, l, 0.14, p, 0.05); pieds(a, 'structure', l, p, h - 0.13, { style: 'compas', r: 0.018, retrait: 0.08 }); return; }
    a.boite('plateau', 0, h - 0.035, 0, l, 0.035, p);
    for (const s of deuxCotes) a.boite('structure', s * (l / 2 - 0.12), 0, 0, 0.05, h - 0.035, p * 0.82);
  },

  /* chambre */
  lit(a, { l, p, h }, o) {
    const m = 0.3; // hauteur du sommier
    const pt = 0.09;
    const L = p - pt;
    const zc = pt / 2;
    const tete = o.tete || 'tissu';
    const lt = o.large ? l : l;
    const lm = o.large ? l - o.large : l - 0.04;
    if (o.baldaquin) {
      for (const x of deuxCotes) for (const z of deuxCotes) a.boite('bois', x * (l / 2 - 0.025), 0, z * (p / 2 - 0.025), 0.05, h, 0.05);
      for (const s of deuxCotes) { a.boite('bois', 0, h - 0.05, s * (p / 2 - 0.025), l, 0.05, 0.05); a.boite('bois', s * (l / 2 - 0.025), h - 0.05, 0, 0.05, 0.05, p); }
    }
    const cadre = o.cadre || (tete === 'tissu' ? 'tissu' : 'bois');
    if (o.coffre) a.coussin(cadre, 0, 0.02, zc, lm + 0.03, m, L, 0.02);
    else { a.coussin(cadre, 0, 0.13, zc, lm + 0.03, m - 0.12, L, 0.02); pieds(a, 'bois', lm, L, 0.14, { retrait: 0.1, r: 0.025 }); }
    if (o.tiroirs) for (const s of deuxCotes) a.dans(s * (lm / 2 + 0.016), 0, zc, s * PI / 2, () => rangee(2, (i) => { const x = (i - 0.5) * (L * 0.46); a.mobile('tiroir', [x, 0, 0], (d) => { facade(a, 'bois', x, 0.05, -0.012, L * 0.45, m - 0.08); if (d) boiteTiroir(a, 'bois', x, 0.065, -0.012, L * 0.42, m - 0.13, 0.5, 'linge'); }, 0.42); }));
    const zt = -p / 2 + pt / 2;
    const ht = o.baldaquin ? 1.05 : h;
    if (tete === 'tissu') {
      if (o.capiton) { const n = max(3, round(lt / 0.2)); rangee(n, (i) => a.coussin('tissu', -lt / 2 + (lt / n) * (i + 0.5), 0.1, zt, lt / n, ht - 0.1, pt, 0.04)); } else a.coussin('tissu', 0, 0.05, zt, lt, ht - 0.05, pt, 0.04);
    } else if (tete === 'cannage') {
      a.boite('fibre', 0, 0.45, zt, lt - 0.1, ht - 0.52, 0.014);
      a.boite('bois', 0, ht - 0.06, zt, lt, 0.06, 0.045);
      a.boite('bois', 0, 0.38, zt, lt, 0.07, 0.045);
      for (const x of [-1, -0.33, 0.33, 1]) a.boite('bois', x * (lt / 2 - 0.025), x % 1 ? 0.38 : 0, zt, 0.05, ht - (x % 1 ? 0.38 : 0), 0.045);
    } else if (tete === 'cannele') {
      const n = round(lt / 0.05);
      a.boite('bois', 0, 0, zt - 0.02, lt, ht, 0.03);
      rangee(n, (i) => a.boite('bois', -lt / 2 + (lt / n) * (i + 0.5), 0, zt + 0.008, (lt / n) * 0.62, ht, 0.03));
    } else if (tete === 'arche') {
      const pts = [[-lt / 2, 0], [lt / 2, 0]];
      rangee(21, (i) => pts.push([cos((i / 20) * PI) * lt / 2, ht * 0.5 + sin((i / 20) * PI) * ht * 0.5]));
      a.panneau('bois', pts, zt - 0.02, 0.04);
    } else if (tete === 'planche') { a.boite('bois', 0, 0.12, zt, lt, ht - 0.12, 0.035); }
    // matelas et linge
    a.coussin('literie', 0, m, zc, lm - 0.02, 0.22, L - 0.03, 0.05);
    const y = m + 0.2;
    a.coussin('couette', 0, y - 0.13, zc + L * 0.14, lm + 0.05, 0.19, L * 0.71, 0.07);
    a.coussin('couette', 0, y + 0.03, zc - L * 0.17, lm + 0.03, 0.06, 0.24, 0.028);
    if (o.plaid !== false) a.coussin('plaid', 0, y - 0.1, zc + L * 0.3, lm + 0.075, 0.175, 0.5, 0.07);
    const n = lm > 1.2 ? 2 : 1;
    rangee(n, (i) => {
      const x = n === 1 ? 0 : (i - 0.5) * lm * 0.5;
      a.coussin('literie', x, y, zc - L / 2 + 0.26, min(0.66, lm * 0.46 + (n === 1 ? 0.2 : 0)), 0.15, 0.42, 0.07, 0.3);
      if (n === 2) a.coussin('coussin', x * 0.8, y + 0.04, zc - L / 2 + 0.43, 0.42, 0.13, 0.32, 0.06, 0.62);
    });
  },
  berceau(a, { l, p, h }) {
    for (const x of deuxCotes) for (const z of deuxCotes) a.boite('bois', x * (l / 2 - 0.02), 0, z * (p / 2 - 0.02), 0.04, h, 0.04);
    for (const z of deuxCotes) {
      for (const y of [0.25, h - 0.04]) a.boite('bois', 0, y, z * (p / 2 - 0.02), l - 0.06, 0.035, 0.022);
      const n = round(l / 0.09);
      rangee(n, (i) => a.cyl('bois', -l / 2 + 0.05 + ((l - 0.1) * i) / (n - 1), 0.27, z * (p / 2 - 0.02), 0.007, 0.007, h - 0.3, 6));
    }
    for (const x of deuxCotes) a.boite('bois', x * (l / 2 - 0.02), 0.25, 0, 0.02, h - 0.27, p - 0.06);
    a.coussin('literie', 0, 0.3, 0, l - 0.08, 0.12, p - 0.06, 0.04);
  },
  armoire(a, { l, p, h }, o) {
    if (o.coulissante) {
      caisson(a, l, p - 0.04, h, { cols: [{ cases: [{ t: 'o', n: 2 }] }], assise: 'socle', hp: 0.05 });
      const n = max(2, round(l / 0.9));
      let grand = 0;
      rangee(n, (i) => {
        grand = max(grand, a.mobile('coulisse', [0, 0, 0], () => {
          a.boite(o.miroir && i === n - 1 ? 'miroir' : 'facade', -l / 2 + (l / n) * (i + 0.5), 0.05, p / 2 - (i % 2 ? 0.012 : 0.034), l / n + 0.015, h - 0.08, 0.018);
          a.boite('metal', -l / 2 + (l / n) * (i + (i % 2 ? 0.05 : 0.95)), 0.85, p / 2 - (i % 2 ? 0.002 : 0.024), 0.014, 0.3, 0.004);
        }, ((i < n - 1 && i % 2 === 0 ? 1 : -1) * l * 0.94) / n));
      });
      if (grand) rangee(n, (i) => etages(a, { x: -l / 2 + (l / n) * (i + 0.5), y: 0.075, w: (l / n) * 0.86, h: h - 0.1, z0: -p / 2 + 0.03, z1: p / 2 - 0.08 }, 'bois', h / 3, (y, k, hh) => { if (k === i % 2) CONTENUS.divers(a, { x: -l / 2 + (l / n) * (i + 0.5), y, w: (l / n) * 0.8, h: min(hh, 0.33), z0: -p / 2 + 0.04, z1: p / 2 - 0.09 }, 'bois'); else linge(a, -l / 2 + (l / n) * (i + 0.5), y, 0, min(0.42, (l / n) * 0.6), 5, i + k); }));
      return;
    }
    if (o.dressing) {
      const n = max(1, round(l / 0.8));
      const cols = Array.from({ length: n }, (_, i) => ({ cases: i % 2 ? [{ t: 'o', h: 1.4, n: 3 }, { t: 't', h: 0.3 }, { t: 't', h: 0.3 }] : [{ t: 'o', h: 0.35 }, { t: 'o', h: 1.65 }] }));
      caisson(a, l, p, h, { cols, assise: 'socle', hp: 0.06, face: 'facade' });
      rangee(n, (i) => {
        const x = -l / 2 + (l / n) * (i + 0.5);
        if (!(i % 2)) {
          a.tige('metal', [x - l / n / 2 + 0.02, h * 0.78, 0], [x + l / n / 2 - 0.02, h * 0.78, 0], 0.012);
          rangee(7, (k) => a.coussin(['livre1', 'livre2', 'livre3'][k % 3], x - (l / n) * 0.34 + k * (l / n) * 0.11, h * 0.78 - (k % 2 ? 0.85 : 0.68), 0, 0.035, k % 2 ? 0.8 : 0.63, p * 0.62, 0.015));
        } else rangee(3, (k) => a.coussin(['livre3', 'livre1', 'coussin'][k], x - 0.08 + k * 0.06, h * (0.92 - k * 0.165) - 0.13, 0, 0.36, 0.12, 0.3, 0.03));
      });
      return;
    }
    const n = max(1, round(l / 0.9));
    caisson(a, l, p, h, { cols: Array.from({ length: n }, () => ({ cases: o.tiroir ? [{ t: 'p', h: 1.6 }, { t: 't', h: 0.32 }] : [{ t: 'p' }] })), assise: o.assise || 'socle', hp: o.assise === 'pieds' ? 0.14 : 0.06, style: o.facade || 'lisse', face: 'facade', poi: o.poi || 'barre', pied: 'bois', dedans: 'linge' });
  },
  portant(a, { l, p, h }) {
    for (const s of deuxCotes) {
      const x = s * (l / 2 - 0.03);
      a.tige('metal', [x, 0, p / 2 - 0.02], [x, h, 0], 0.013);
      a.tige('metal', [x, 0, -p / 2 + 0.02], [x, h, 0], 0.013);
    }
    a.tige('metal', [-l / 2 + 0.03, h, 0], [l / 2 - 0.03, h, 0], 0.013);
    a.boite('bois', 0, 0.16, 0, l - 0.08, 0.022, p * 0.8);
    rangee(6, (k) => a.coussin(['livre1', 'livre2', 'livre3'][k % 3], -l * 0.32 + k * l * 0.1, h - (k % 2 ? 1.05 : 0.8), 0, 0.035, k % 2 ? 0.98 : 0.73, 0.4, 0.015));
  },
  coiffeuse(a, { l, p, h }) {
    const t = 0.76;
    caisson(a, l, p, t, { cols: [{ cases: [{ t: 't' }] }, { cases: [{ t: 't' }] }], assise: 'pieds', hp: t - 0.16, pied: 'bois', face: 'facade', poi: 'bouton' });
    const r = min(l * 0.3, (h - t) / 2);
    a.cyl('miroir', 0, t + r - 0.004, -p / 2 + 0.05, r, r, 0.012, 36, false, PI / 2);
    a.tore('metal', 0, t + r, -p / 2 + 0.055, r, 0.009, 0, 36);
  },

  /* salle de bain */
  vasque(a, { l, p, h }, o) {
    const n = o.n || 1;
    const e = 0.05;
    const ht = o.posee ? h - 0.13 : h;
    const y0 = max(0.02, ht - (o.hm || 0.5));
    a.dans(0, y0, 0, 0, () => caisson(a, l, p, ht - y0 - e, { cols: Array.from({ length: n > 1 ? n : (l > 0.9 ? 2 : 1) }, () => ({ cases: Array.from({ length: o.tiroirs || 2 }, () => ({ t: 't', poi: 'aucune' })) })), assise: 'suspendu', style: o.facade || 'lisse', face: 'facade', bois: 'facade', sansDessus: true, sansHaut: !o.posee, dedans: 'linge' }));
    const trous = [];
    const w = min(0.48, l / n - 0.14);
    rangee(n, (i) => trous.push({ x: -l / 2 + (l / n) * (i + 0.5), z: 0.03, l: w, p: min(p - 0.17, 0.32) }));
    if (o.posee) {
      a.boite('plan', 0, ht - e, 0, l, e, p);
      for (const t of trous) {
        a.tour('ceramique', [[0.05, 0], [0.16, 0.02], [0.2, 0.13], [0.19, 0.13], [0.15, 0.035], [0, 0.028]], t.x, ht, 0.02, 28);
        robinet(a, t.x, ht, -p / 2 + 0.055, 0.27, 0.15);
      }
    } else {
      planPerce(a, 'plan', l, p, ht - e, e, trous);
      for (const t of trous) { bac(a, 'plan', t.x, ht - 0.001, t.z, t.l, t.p, 0.11); robinet(a, t.x, ht, -p / 2 + 0.05, 0.18, 0.13); }
    }
    if (o.led) { a.boite('lumiere', 0, y0 - 0.004, 0, l - 0.06, 0.004, 0.015); a.lampe(0, y0 - 0.1, 0.1, 0.3); }
    if (n === 1 && o.serviette) { a.tige('metal', [l / 2 + 0.03, ht - 0.12, -p * 0.3], [l / 2 + 0.03, ht - 0.12, p * 0.3], 0.007); a.coussin('coussin', l / 2 + 0.03, ht - 0.5, 0, 0.03, 0.39, 0.28, 0.012); }
  },
  laveMains(a, { l, p, h }) {
    const ouvre = a.mobile('gauche', [-l / 2 + 0.01, h - 0.62, p / 2 - 0.002], () => a.boite('facade', 0, h - 0.618, p / 2 - 0.01, l - 0.024, 0.494, 0.016));
    if (ouvre) { bacOuvert(a, 'facade', 0, h - 0.62, -p / 2 + 0.01, p / 2 - 0.02, l - 0.02, 0.5, 0.014); CONTENUS.linge(a, { x: 0, y: h - 0.604, w: l - 0.06, h: 0.32, z0: -p / 2 + 0.03, z1: p / 2 - 0.03 }, 'facade'); } else a.boite('facade', 0, h - 0.62, -0.01, l - 0.02, 0.5, p - 0.04);
    planPerce(a, 'ceramique', l, p, h - 0.12, 0.12, [{ x: -0.03, z: 0.01, l: l * 0.6, p: p - 0.09 }]);
    bac(a, 'ceramique', -0.03, h - 0.001, 0.01, l * 0.6, p - 0.09, 0.1);
    robinet(a, l / 2 - 0.06, h, 0, 0.15, 0.01);
    a.tige('robinet', [l / 2 - 0.06, h + 0.14, 0], [l / 2 - 0.19, h + 0.13, 0], 0.01);
  },
  wc(a, { l, p, h }, o) {
    const c = h > 0.9 ? 0.42 : (o.suspendu ? 0.41 : 0.42);
    const lg = min(0.54, p - (o.suspendu ? 0.16 : 0.2));
    const z1 = p / 2;
    const cuve = [];
    rangee(29, (i) => { const t = (i / 28) * PI; cuve.push([cos(t) * l * (o.suspendu ? 0.3 : 0.48), z1 - lg * 0.55 + sin(t) * lg * 0.55]); });
    const w = o.suspendu ? 0.18 : l * 0.48;
    const pts = [...cuve.map(([x, z]) => [(x / (l * (o.suspendu ? 0.3 : 0.48))) * w, z]), [-w, z1 - lg], [w, z1 - lg]];
    if (o.suspendu) {
      a.boite('coffrage', 0, 0, -p / 2 + 0.08, l, h, 0.16);
      a.boite('plan', 0, h, -p / 2 + 0.085, l + 0.01, 0.02, 0.18);
      a.boite('robinet', 0, h - 0.22, -p / 2 + 0.162, 0.22, 0.14, 0.008);
      for (const s of deuxCotes) a.cyl('blanc', s * 0.045, h - 0.17, -p / 2 + 0.167, 0.03, 0.03, 0.005, 18, false, PI / 2);
      cuvette(a, pts, z1 - lg, [[0.5, c - 0.33, 1], [0.72, c - 0.27, 1], [0.9, c - 0.16, 1], [1, c - 0.05, 1], [1, c, 1]]);
    } else {
      a.coussin('ceramique', 0, 0.4, -p / 2 + 0.095, l * 0.98, h - 0.4, 0.18, 0.03);
      a.cyl('robinet', 0, h, -p / 2 + 0.095, 0.025, 0.025, 0.008, 16);
      cuvette(a, pts, z1 - lg, [[0.66, 0, 0.72], [0.62, 0.05, 0.68], [0.62, 0.16, 0.68], [0.8, 0.27, 0.86], [0.98, 0.35, 1], [1, c, 1]]);
    }
    a.plaque('ceramique', pts.map(([x, z]) => [x * 1.02, z]), c + 0.004, 0.035, 0.012);
  },
  douche(a, { l, p, h }, o) {
    a.boite('receveur', 0, 0, 0, l, 0.03, p);
    a.boite('robinet', l * 0.3, 0.03, 0, 0.09, 0.003, 0.09);
    // paroi vitrée en façade ; ouverture d'un côté
    const lv = o.cabine ? l : l * 0.62;
    a.boite('verre', -l / 2 + lv / 2, 0.03, p / 2 - 0.02, lv, h - 0.04, 0.008);
    a.boite('metal', -l / 2 + lv / 2, h - 0.02, p / 2 - 0.02, lv, 0.02, 0.02);
    a.boite('metal', -l / 2 + 0.01, 0.03, p / 2 - 0.02, 0.02, h - 0.04, 0.02);
    if (o.verriere) { for (const y of [0.55, 1.1, 1.62]) a.boite('metal', -l / 2 + lv / 2, y, p / 2 - 0.02, lv, 0.016, 0.018); for (const k of [0.5, 1]) a.boite('metal', -l / 2 + lv * k - 0.01, 0.03, p / 2 - 0.02, 0.018, h - 0.04, 0.018); }
    if (o.cabine) { a.boite('verre', l / 2 - 0.02, 0.03, 0, 0.008, h - 0.04, p - 0.04); a.boite('metal', l / 2 - 0.02, h - 0.02, 0, 0.02, 0.02, p - 0.04); a.boite('metal', 0.1, 0.9, p / 2 + 0.005, 0.016, 0.25, 0.016); }
    // colonne de douche au fond
    const x = o.cabine ? 0 : -l / 2 + min(0.45, l * 0.35);
    const z = -p / 2 + 0.05;
    a.tige('robinet', [x, 1.0, z], [x, h - 0.12, z], 0.011);
    a.tube('robinet', [[x, h - 0.14, z], [x, h - 0.05, z + 0.03], [x, h - 0.04, z + 0.2], [x, h - 0.07, z + 0.32]], 0.011, 14, 8);
    a.cyl('robinet', x, h - 0.1, z + 0.32, 0.12, 0.12, 0.012, 28);
    a.cyl('robinet', x, 1.0, z, 0.022, 0.022, 0.26, 14, false, 0, PI / 2);
    a.tube('robinet', [[x + 0.03, 1.12, z + 0.01], [x + 0.16, 0.72, z + 0.05], [x + 0.17, 1.2, z + 0.04], [x + 0.03, 1.55, z + 0.05]], 0.007, 22, 6);
    a.cyl('robinet', x, 1.54, z + 0.055, 0.03, 0.045, 0.02, 16, false, 0.9);
  },
  baignoire(a, { l, p, h }, o) {
    if (o.ilot) {
      const pts = (k, q = 0) => contour(l * k - q, p * k - q, 'ovale', 40);
      const g = [[0.74, 0], [0.86, 0.12], [0.94, 0.28], [1, h]];
      for (let i = 0; i < 3; i += 1) paroi(a, 'ceramique', pts(g[i][0]), g[i][1], pts(g[i + 1][0]), g[i + 1][1], 1);
      paroi(a, 'ceramique', pts(1), h, pts(1, 0.06), h, 1, true);
      paroi(a, 'ceramique', pts(1, 0.06), h, pts(0.76), 0.14, -1);
      a.plaque('ceramique', pts(0.77), 0.1, 0.05, 0);
      a.tige('robinet', [l * 0.32, 0, -p / 2 - 0.05], [l * 0.32, h + 0.36, -p / 2 - 0.05], 0.014);
      a.tube('robinet', [[l * 0.32, h + 0.35, -p / 2 - 0.05], [l * 0.32, h + 0.42, -p / 2], [l * 0.32, h + 0.3, -p / 2 + 0.17]], 0.013, 12, 8);
      return;
    }
    a.boite('tablier', 0, 0, p / 2 - 0.012, l, h - 0.03, 0.024);
    for (const s of deuxCotes) a.boite('tablier', s * (l / 2 - 0.012), 0, 0, 0.024, h - 0.03, p);
    planPerce(a, 'ceramique', l, p, h - 0.03, 0.03, [{ x: 0, z: 0, l: l - 0.16, p: p - 0.16 }]);
    bac(a, 'ceramique', 0, h - 0.002, 0, l - 0.16, p - 0.16, 0.42);
    robinet(a, l / 2 - 0.05, h, 0, 0.16, 0.01);
    a.tige('robinet', [l / 2 - 0.05, h + 0.15, 0], [l / 2 - 0.2, h + 0.13, 0], 0.012);
  },
  secheServiette(a, { l, p, h }) {
    for (const s of deuxCotes) a.tige('metal', [s * (l / 2 - 0.02), 0, 0], [s * (l / 2 - 0.02), h, 0], 0.016);
    const n = round(h / 0.075);
    rangee(n, (i) => { if (i % 5 !== 4) a.tige('metal', [-l / 2 + 0.02, 0.05 + (i * (h - 0.1)) / (n - 1), 0.012], [l / 2 - 0.02, 0.05 + (i * (h - 0.1)) / (n - 1), 0.012], 0.01); });
    a.coussin('coussin', 0, h * 0.45, 0.035, l * 0.76, h * 0.36, min(p, 0.06), 0.02);
  },
  porteServiette(a, { l, p, h }, o) {
    a.tige('metal', [-l / 2, h - 0.03, p / 2 - 0.02], [l / 2, h - 0.03, p / 2 - 0.02], 0.008);
    for (const s of deuxCotes) a.tige('metal', [s * (l / 2 - 0.02), h - 0.03, -p / 2], [s * (l / 2 - 0.02), h - 0.03, p / 2 - 0.02], 0.008);
    if (o.rouleau) a.cyl('papier', 0, h - 0.085, p / 2 - 0.02, 0.052, 0.052, 0.1, 22, false, 0, PI / 2);
    else a.coussin('coussin', 0, 0, p / 2 - 0.02, l * 0.7, h - 0.02, 0.035, 0.014);
  },

  /* buanderie */
  laveLinge(a, { l, p, h }, o) {
    a.coussin('carrosserie', 0, 0, 0, l, h, p - 0.03, 0.012);
    const [y, z] = [h * 0.47, p / 2 - 0.012];
    const ouvre = a.mobile('gauche', [-0.2, y, z + 0.012], () => {
      a.tore('metal', 0, y, z, 0.185, 0.022, 0, 32);
      a.cyl('ecran', 0, y - 0.008, z, 0.17, 0.17, 0.016, 32, false, PI / 2);
    });
    if (ouvre) {
      // tambour : cercles de plus en plus sombres, puis un peu de linge
      const f = (p - 0.03) / 2;
      a.tore('i-gris', 0, y, f + 0.004, 0.172, 0.012, 0, 32);
      [[0.17, 'i-inox'], [0.135, 'i-gris'], [0.115, 'i-fumee'], [0.095, 'i-noir']].forEach(([r, lot], i) => a.cyl(lot, 0, y - 0.001 + i * 0.004, f + 0.001 + i * 0.0015, r, r, 0.002, 30, false, PI / 2));
      rangee(4, (i) => a.boule(TEINTES[i], -0.07 + i * 0.045, y - 0.095 + (i % 2) * 0.02, f + 0.01, 0.045, 0.035, 0.03, 10));
    }
    a.boite('noir', l * 0.12, h - 0.1, p / 2 - 0.014, 0.16, 0.05, 0.004);
    a.cyl('metal', -l * 0.14, h - 0.085, z, 0.026, 0.026, 0.025, 20, false, PI / 2);
    if (o.duo) a.dans(0, h, 0, 0, () => FABRIQUE.laveLinge(a, { l, p, h }, {}));
  },
  chauffeEau(a, { l, h }) {
    const r = l / 2;
    a.tour('carrosserie', [[0, 0], [r * 0.7, 0.015], [r * 0.96, 0.06], [r, 0.1], [r, h - 0.1], [r * 0.96, h - 0.06], [r * 0.7, h - 0.015], [0, h]], 0, 0, 0, 32);
    for (const s of deuxCotes) a.tige('metal', [s * 0.07, -0.16, 0], [s * 0.07, 0.03, 0], 0.01);
  },
  garde(a, { l, p, h }, o) {
    const n = o.n || max(3, round(h / 0.36));
    for (const s of deuxCotes) a.boite('bois', s * (l / 2 - 0.012), 0, 0, 0.024, h, p);
    rangee(n, (i) => {
      const y = (i * (h - 0.024)) / (n - 1);
      a.boite('bois', 0, y, 0, l - 0.03, 0.022, p - 0.01);
      if (i === n - 1) return;
      if (i < 2) { const k = max(1, round((l - 0.1) / 0.34)); rangee(k, (q) => panier(a, -l / 2 + 0.03 + ((l - 0.06) / k) * (q + 0.5), y + 0.024, 0, (l - 0.1) / k - 0.02, p * 0.8, 0.19)); } else {
        const k = round((l - 0.08) / 0.115);
        rangee(k, (q) => bocal(a, -l / 2 + 0.05 + ((l - 0.08) / k) * (q + 0.5), y + 0.024, (q % 2) * 0.04 - 0.01, 0.042, 0.13 + ((q * 3 + i) % 4) * 0.022, (q + i) % 3));
      }
    });
  },
  aspirateur(a, { h }) {
    a.boite('noir', 0, h * 0.55, -0.05, 0.09, 0.26, 0.05);
    a.tige('accent', [0, 0.07, 0.02], [0, h * 0.72, 0.02], 0.02);
    a.coussin('noir', 0, 0, 0.05, 0.24, 0.07, 0.12, 0.025);
    a.cyl('accent', 0, h * 0.72, 0.03, 0.055, 0.055, 0.2, 18);
    a.tube('noir', [[0, h * 0.74, -0.02], [0, h * 0.86, -0.07], [0, h * 0.95, 0]], 0.018, 10, 8);
  },

  /* bureau */
  bureau(a, { l, p, h }, o) {
    a.plaque('plateau', contour(l, p, o.forme || 'rect'), h - 0.028, 0.028);
    const H = h - 0.028;
    if (o.style === 'treteau') {
      for (const s of deuxCotes) {
        const x = s * (l / 2 - 0.22);
        for (const z of deuxCotes) for (const k of deuxCotes) a.tige('structure', [x + k * 0.02, H, z * p * 0.3], [x + k * 0.17, 0, z * p * 0.36], 0.014);
        a.boite('structure', x, H - 0.03, 0, 0.05, 0.03, p * 0.76);
        for (const k of deuxCotes) a.tige('structure', [x + k * 0.12, H * 0.32, -p * 0.34], [x + k * 0.12, H * 0.32, p * 0.34], 0.01);
      }
    } else if (o.style === 'assisdebout') {
      for (const s of deuxCotes) { a.boite('structure', s * (l / 2 - 0.25), 0, 0, 0.07, 0.03, p * 0.9); a.boite('structure', s * (l / 2 - 0.25), 0.03, 0, 0.07, H - 0.05, 0.05); a.boite('structure', s * (l / 2 - 0.25), H - 0.03, 0, 0.07, 0.03, p * 0.8); }
      a.boite('structure', 0, H - 0.04, 0, l - 0.5, 0.03, 0.05);
      a.boite('noir', l / 2 - 0.15, H - 0.018, p / 2 - 0.03, 0.1, 0.016, 0.03);
    } else if (o.style === 'caisson') {
      a.dans(l / 2 - 0.2, 0, 0, 0, () => caisson(a, 0.4, p - 0.04, H, { cols: [{ cases: [{ t: 't' }, { t: 't' }, { t: 't', h: 1.6 }] }], assise: 'socle', hp: 0.04, face: 'facade', bois: 'structure', sansDessus: true, style: o.facade || 'lisse' }));
      for (const z of deuxCotes) a.boite('structure', -l / 2 + 0.03, 0, z * (p / 2 - 0.04), 0.045, H, 0.045);
      a.boite('structure', -l / 2 + 0.03, H - 0.06, 0, 0.03, 0.06, p - 0.1);
    } else {
      pieds(a, 'structure', l, p, H, { style: 'compas', r: 0.022, retrait: 0.06 });
      if (o.tiroirs) a.dans(0, H - 0.1, 0, 0, () => caisson(a, l - 0.16, p - 0.06, 0.1, { cols: [{ cases: [{ t: 't' }] }, { cases: [{ t: 't' }] }], assise: 'suspendu', bois: 'structure', face: 'facade', sansDessus: true, poi: 'bouton', style: 'lisse' }));
    }
  },
  secretaire(a, { l, p, h }) {
    const y = 0.74;
    a.boite('plateau', 0, y, 0.0, l, 0.026, p);
    a.dans(0, y + 0.026, -p / 2 + 0.13, 0, () => caisson(a, l, 0.26, h - y - 0.026, { cols: [{ cases: [{ t: 'o' }] }, { cases: [{ t: 't' }, { t: 'o' }] }, { cases: [{ t: 'o' }] }], assise: 'suspendu', bois: 'structure', face: 'facade', poi: 'bouton', dessus: 'structure' }));
    pieds(a, 'structure', l, p, y, { style: 'compas', r: 0.02, retrait: 0.05 });
    livres(a, -l / 2 + 0.04, y + 0.05, -p / 2 + 0.13, l * 0.24, 0.2, 3);
  },
  ecran(a, { l, p, h }, o) {
    if (o.portable) {
      a.coussin('metal', 0, 0, p * 0.1, l, 0.016, p * 0.8, 0.006);
      a.boite('noir', 0, 0.016, p * 0.06, l * 0.86, 0.001, p * 0.34);
      a.dans(0, 0.012, -p * 0.28, 0, () => { a.boite('metal', 0, 0, -0.03, l, h - 0.012, 0.008, -0.24); a.boite('ecran', 0, 0.01, -0.024, l - 0.02, h - 0.03, 0.004, -0.24); });
      return;
    }
    a.coussin('metal', 0, 0, -0.02, 0.22, 0.012, 0.17, 0.004);
    a.boite('metal', 0, 0.01, -0.05, 0.045, h * 0.5, 0.012);
    a.coussin('noir', 0, h * 0.22, 0, l, h * 0.78, 0.028, 0.008);
    a.boite('ecran', 0, h * 0.22 + 0.01, 0.0145, l - 0.018, h * 0.78 - 0.02, 0.002);
    a.coussin('metal', 0, 0, p / 2 - 0.05, l * 0.6, 0.014, 0.11, 0.005);
  },

  /* entrée */
  patere(a, { l, p, h }, o) {
    a.boite('bois', 0, h * 0.45, -p / 2 + 0.01, l, h * 0.36, 0.02);
    if (o.tablette) a.boite('bois', 0, h - 0.025, 0, l, 0.025, p);
    const n = max(3, round(l / 0.17));
    rangee(n, (i) => { const x = -l / 2 + (l / n) * (i + 0.5); a.tige('metal', [x, h * 0.62, -p / 2 + 0.02], [x, h * 0.66, -p / 2 + 0.09], 0.007); a.boule('metal', x, h * 0.665, -p / 2 + 0.095, 0.015, 0.015, 0.015, 8); });
    if (o.garni) { a.coussin('coussin', -l / 2 + (l / n) * 0.5, h * 0.66 - 0.72, -p / 2 + 0.09, 0.3, 0.72, 0.1, 0.045); a.coussin('livre1', -l / 2 + (l / n) * 2.5, h * 0.66 - 0.55, -p / 2 + 0.09, 0.24, 0.55, 0.09, 0.04); }
  },
  porteManteau(a, { l, h }) {
    a.cyl('bois', 0, 0, 0, 0.02, 0.016, h, 12);
    rangee(4, (i) => { const t = i * PI / 2 + 0.4; a.tige('bois', [0, 0.28, 0], [cos(t) * l * 0.48, 0, sin(t) * l * 0.48], 0.014); a.tige('bois', [0, h - 0.24, 0], [cos(t) * l * 0.4, h - 0.08, sin(t) * l * 0.4], 0.011); a.tige('bois', [0, h - 0.55, 0], [cos(t + 0.7) * l * 0.28, h - 0.44, sin(t + 0.7) * l * 0.28], 0.009); });
  },

  /* luminaires */
  suspension(a, { l, h }, o) {
    const r = l / 2;
    const st = o.style;
    const ha = o.ha || l * 0.8; // hauteur de l'abat-jour
    a.cyl('metal', 0, h - 0.025, 0, 0.05, 0.05, 0.025, 20);
    if (o.barre) {
      const n = o.barre;
      const L = l;
      for (const s of deuxCotes) a.tige('noir', [s * L * 0.18, h - 0.01, 0], [s * L * 0.3, h * 0.62, 0], 0.003);
      a.tige(o.branche ? 'bois' : 'metal', [-L / 2, h * 0.62, 0], [L / 2, h * 0.62 + (o.branche ? 0.03 : 0), 0], o.branche ? 0.018 : 0.01, o.branche ? 0.012 : 0.01);
      rangee(n, (i) => {
        const x = -L / 2 + (L / n) * (i + 0.5);
        const w = min(0.13, (L / n) * 0.42);
        a.tige('noir', [x, h * 0.62, 0], [x, 0.18, 0], 0.003);
        a.voile('abat', x, 0, 0, w, w * 0.6, 0.18);
        a.boule('lumiere', x, 0.06, 0, 0.032);
        a.lampe(x, 0, 0, 0.6);
      });
      return;
    }
    a.tige('noir', [0, h - 0.01, 0], [0, min(ha, h), 0], 0.003);
    const y = 0;
    if (st === 'globe') { a.boule('verreabat', 0, r, 0, r, r, r, 22); a.cyl('metal', 0, 2 * r - 0.02, 0, 0.04, 0.03, 0.05, 16); } else if (st === 'boule') { a.boule('abat', 0, r, 0, r, r, r, 22); } else if (st === 'dome') { a.voile('abat', 0, y, 0, r, r * 0.25, ha * 0.9, 30); a.cyl('abat', 0, ha * 0.9, 0, r * 0.25, 0.02, ha * 0.1, 20); } else if (st === 'cloche') {
      const pr = [[r, 0], [r * 0.99, ha * 0.2], [r * 0.9, ha * 0.5], [r * 0.68, ha * 0.78], [r * 0.32, ha * 0.95], [0.03, ha]];
      a.tour('abat', pr, 0, y, 0, 30);
      a.tour('abat', pr.map(([q, v]) => [max(q - 0.006, 0.002), v - 0.004]).reverse(), 0, y, 0, 30);
      a.tore('abat', 0, 0.003, 0, r, 0.009);
    } else if (st === 'plateau') { const pr = [[r, 0], [r * 0.7, ha * 0.45], [r * 0.2, ha * 0.9], [0.03, ha]]; a.tour('abat', pr, 0, y, 0, 30); a.tour('abat', pr.map(([q, v]) => [q, v - 0.004]).reverse(), 0, y, 0, 30); } else if (st === 'anneaux') { for (const [k, q] of [[1, 0], [0.68, 0.13], [0.4, 0.24]]) { a.tore('metal', 0, q + 0.02, 0, r * k, 0.014); a.tore('lumiere', 0, q + 0.006, 0, r * k, 0.007); } for (const s of deuxCotes) a.tige('noir', [s * r, 0.02, 0], [0, h * 0.7, 0], 0.002); a.lampe(0, 0, 0, 1.2); return; } else a.voile('abat', 0, y, 0, r, r * 0.92, ha, 30);
    if (st !== 'boule') a.boule('lumiere', 0, st === 'globe' ? r : ha * 0.42, 0, min(0.045, r * 0.3));
    a.lampe(0, 0, 0, 1);
  },
  plafonnier(a, { l, p, h }, o) {
    const r = l / 2;
    if (o.style === 'rail') {
      a.boite('metal', 0, h - 0.03, 0, l, 0.03, 0.035);
      const n = max(2, round(l / 0.35));
      rangee(n, (i) => { const x = -l / 2 + (l / n) * (i + 0.5); a.cyl('metal', x, 0, 0.02, 0.032, 0.032, h - 0.045, 16, false, 0.35); a.cyl('lumiere', x, 0.0, 0.0, 0.025, 0.025, 0.004, 14, false, 0.35); });
      a.lampe(0, 0, 0.1, 1);
    } else if (o.style === 'spot') { a.tore('metal', 0, h - 0.004, 0, r * 0.84, r * 0.16); a.cyl('lumiere', 0, h - 0.006, 0, r * 0.75, r * 0.75, 0.005, 18); a.lampe(0, 0, 0, 0.6); } else if (o.style === 'tissu') { a.voile('abat', 0, 0, 0, r, r, h, 32); a.cyl('lumiere', 0, 0.012, 0, r * 0.96, r * 0.96, 0.004, 28); a.lampe(0, -0.05, 0, 1); } else { a.tour('verreabat', [[0, 0], [r * 0.6, h * 0.12], [r * 0.95, h * 0.55], [r, h - 0.02]], 0, 0, 0, 28); a.cyl('metal', 0, h - 0.025, 0, r, r, 0.025, 28); a.boule('lumiere', 0, h * 0.6, 0, 0.04); a.lampe(0, -0.05, 0, 1); }
  },
  lampadaire(a, { l, p, h }, o) {
    if (o.style === 'arc') {
      a.cyl('socle', -l / 2 + 0.16, 0, 0, 0.16, 0.16, 0.045, 28);
      const [x0, x1] = [-l / 2 + 0.16, l / 2 - 0.17];
      a.tube('metal', [[x0, 0.04, 0], [x0, h * 0.6, 0], [x0 + (x1 - x0) * 0.35, h * 0.96, 0], [x0 + (x1 - x0) * 0.75, h * 0.97, 0], [x1, h * 0.84, 0]], 0.012, 34, 8);
      a.voile('abat', x1, h * 0.84 - 0.18, 0, 0.17, 0.08, 0.18, 26);
      a.boule('lumiere', x1, h * 0.84 - 0.13, 0, 0.04);
      a.lampe(x1, h * 0.7, 0, 1);
      return;
    }
    const ra = min(l, p) / 2;
    const ha = ra * 1.15;
    if (o.style === 'trepied') rangee(3, (i) => { const t = i * 2.094 + 0.5; a.tige('structure', [cos(t) * 0.02, h - ha, sin(t) * 0.02], [cos(t) * ra * 0.98, 0, sin(t) * ra * 0.98], 0.014, 0.012); });
    else if (o.style === 'fibre') { a.tour('abat', [[ra * 0.75, 0], [ra * 0.95, h * 0.2], [ra * 0.9, h * 0.6], [ra * 0.55, h]], 0, 0, 0, 26); a.lampe(0, h * 0.5, 0, 0.8); return; } else { a.cyl('structure', 0, 0, 0, ra * 0.62, ra * 0.6, 0.025, 26); a.cyl('structure', 0, 0.02, 0, 0.011, 0.011, h - ha, 10); }
    a.voile('abat', 0, h - ha, 0, ra, ra * 0.8, ha, 28);
    a.boule('lumiere', 0, h - ha * 0.55, 0, 0.045);
    a.lampe(0, h - ha * 0.5, 0, 1);
  },
  lampePoser(a, { l, h }, o) {
    const r = l / 2;
    if (o.style === 'champignon') { a.tour('structure', [[r * 0.5, 0], [r * 0.36, 0.02], [r * 0.24, h * 0.55]], 0, 0, 0, 22); a.tour('abat', [[r, h * 0.52], [r * 0.95, h * 0.72], [r * 0.6, h * 0.95], [0, h]], 0, 0, 0, 28); a.cyl('lumiere', 0, h * 0.53, 0, r * 0.9, r * 0.9, 0.004, 24); } else if (o.style === 'boule') { a.cyl('structure', 0, 0, 0, r * 0.5, r * 0.5, 0.025, 22); a.boule('lumiere', 0, h - r, 0, r, r, r, 20); } else if (o.style === 'bureau') { a.cyl('metal', 0, 0, 0, r * 0.55, r * 0.55, 0.02, 22); a.tige('metal', [0, 0.02, 0], [-r * 0.45, h * 0.55, 0], 0.007); a.tige('metal', [-r * 0.45, h * 0.55, 0], [r * 0.4, h * 0.92, 0], 0.007); a.voile('metal', r * 0.5, h * 0.78, 0, 0.075, 0.03, h * 0.18, 20); a.boule('lumiere', r * 0.5, h * 0.82, 0, 0.025); } else {
      const k = o.style === 'fibre' ? 'abat' : 'structure';
      a.tour(k, [[r * 0.42, 0], [r * 0.62, h * 0.14], [r * 0.58, h * 0.34], [r * 0.2, h * 0.52], [r * 0.12, h * 0.6]], 0, 0, 0, 22);
      a.voile('abat', 0, h * 0.56, 0, r, r * 0.76, h * 0.44, 26);
      a.boule('lumiere', 0, h * 0.74, 0, 0.034);
    }
    a.lampe(0, h * 0.7, 0, 0.6);
  },
  applique(a, { l, p, h }, o) {
    a.cyl('metal', 0, h / 2 - 0.0, -p / 2 + 0.008, 0.045, 0.045, 0.016, 20, false, PI / 2);
    if (o.style === 'globe') { a.tige('metal', [0, h / 2, -p / 2], [0, h / 2, 0], 0.008); a.boule('lumiere', 0, h / 2, 0.01, l / 2, l / 2, l / 2, 18); } else if (o.style === 'demi') { a.tour('abat', [[0.02, 0], [l * 0.32, h * 0.3], [l * 0.5, h]], 0, 0, -p / 2 + 0.06, 22); a.cyl('lumiere', 0, h * 0.9, -p / 2 + 0.06, l * 0.4, l * 0.4, 0.004, 20); a.halo(0, h + 0.25, -p / 2 + 0.004, l * 1.3, 0.5, PI); } else if (o.style === 'tube') { a.cyl('metal', 0, 0, 0, l / 2, l / 2, h, 18); for (const s of [0, 1]) a.halo(0, s ? h + 0.22 : -0.22, -p / 2 + 0.004, l * 2.4, 0.44, s ? PI : 0); a.cyl('lumiere', 0, h, 0, l * 0.4, l * 0.4, 0.003, 16); } else { a.tige('metal', [0, h * 0.4, -p / 2], [0, h * 0.4, 0], 0.007); a.voile('abat', 0, h * 0.3, 0, l / 2, l * 0.36, h * 0.7, 24); a.boule('lumiere', 0, h * 0.6, 0, 0.032); }
    a.lampe(0, h / 2, 0.05, 0.6);
  },
  bandeau(a, { l, p, h }) {
    a.boite('laque', 0, h - 0.03, 0, l, 0.03, p);
    a.boite('lumiere', 0, h - 0.034, -p / 2 + 0.02, l - 0.02, 0.005, 0.012);
    a.halo(0, h - 0.36, -p / 2 + 0.005, l, 0.66);
    a.lampe(0, h - 0.15, 0.1, 1);
  },

  /* textiles */
  tapis(a, { l, p, h }, o) {
    const e = min(h, 0.03);
    a.plaque('tapis', contour(l, p, o.forme || 'rect', 48), 0, e, 0.003);
    if (o.bord) {
      if (o.forme === 'rond') for (const k of [0.94, 0.7]) a.tore('motif', 0, e, 0, (l / 2) * k, 0.006, PI / 2, 48);
      else for (const s of deuxCotes) { a.boite('motif', 0, e, s * (p / 2 - 0.06), l - 0.08, 0.002, 0.025); a.boite('motif', s * (l / 2 - 0.06), e, 0, 0.025, 0.002, p - 0.1); }
    }
    if (o.losange) {
      const n = max(2, round(l / 0.5));
      const m = max(2, round(p / 0.5));
      rangee(n, (i) => rangee(m, (j) => {
        const [x, z, w, d] = [-l / 2 + (l / n) * (i + 0.5), -p / 2 + (p / m) * (j + 0.5), l / n, p / m];
        const g = Math.hypot(w, d) / 2;
        for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) a.boite('motif', x + (sx * w) / 4, e, z + (sz * d) / 4, g, 0.002, 0.016, 0, Math.atan2(sx * sz * d, w));
      }));
    }
    if (o.rayures) { const n = round(p / 0.18); rangee(n, (i) => { if (i % 3 !== 1) a.boite('motif', 0, e, -p / 2 + (p / n) * (i + 0.5), l - 0.02, 0.002, i % 3 ? 0.03 : 0.07); }); }
    if (o.franges) for (const s of deuxCotes) { const n = round(p / 0.04); rangee(n, (i) => a.boite('tapis', s * (l / 2 + 0.03), 0, -p / 2 + (p / n) * (i + 0.5), 0.06, 0.008, 0.008)); }
  },
  rideau(a, { l, p, h }, o) {
    a.tige('metal', [-l / 2, h - 0.03, 0], [l / 2, h - 0.03, 0], 0.012);
    for (const s of deuxCotes) a.boule('metal', s * l / 2, h - 0.03, 0, 0.022, 0.022, 0.022, 10);
    const pan = (x0, x1, lot = 'tissu', dz = 0) => {
      const w = x1 - x0;
      const n = max(4, round(w / 0.055)) * 2;
      const pts = [];
      const ar = [];
      rangee(n + 1, (i) => {
        const x = x0 + (w * i) / n;
        const z = dz + (i % 2 ? 1 : -1) * min(lot === 'voile' ? 0.018 : 0.032, p * 0.35);
        pts.push([x, z]);
        ar.unshift([x, z - 0.006]);
      });
      a.plaque(lot, [...pts, ...ar], 0.01, h - 0.05, 0);
    };
    if (o.double) pan(-l / 2 + l * 0.18, l / 2 - l * 0.18, 'voile', -p * 0.32);
    if (o.un) pan(-l / 2 + 0.02, l / 2 - 0.02);
    else { const k = l * 0.23; pan(-l / 2 + 0.02, -l / 2 + k); pan(l / 2 - k, l / 2 - 0.02); }
  },
  store(a, { l, p, h }, o) {
    if (o.style === 'venitien') { const n = round(h / 0.045); a.boite('bois', 0, h - 0.04, 0, l, 0.04, 0.05); rangee(n - 1, (i) => a.boite('bois', 0, (i * (h - 0.05)) / (n - 1), 0, l - 0.01, 0.003, 0.045, 0.5)); for (const s of deuxCotes) a.boite('coussin', s * l * 0.32, 0, 0.022, 0.018, h - 0.04, 0.002); return; }
    if (o.style === 'bateau') { const n = 4; rangee(n, (i) => a.coussin('tissu', 0, i * (h / n) - (i ? 0.02 : 0), 0.012 * (n - i) - 0.02, l, h / n + 0.03, 0.02, 0.009)); return; }
    a.cyl('metal', 0, h - 0.045 - l / 2 + 0.02, 0, 0.022, 0.022, l, 14, false, 0, PI / 2);
    a.boite('tissu', 0, 0.02, 0, l - 0.03, h - 0.05, 0.003);
    a.boite('metal', 0, 0, 0, l - 0.03, 0.022, 0.012);
  },
  coussins(a, { l, h }, o) { rangee(o.n || 1, (i) => a.coussin(i % 2 ? 'motif' : 'coussin', (i - ((o.n || 1) - 1) / 2) * l * 0.42, 0, i * 0.05, h, h, 0.14, 0.06, -0.25, (i % 2 ? -0.2 : 0.15))); },
  plaid(a, { l, p, h }) { a.coussin('tissu', 0, 0, 0, l, h, p, min(h / 2 - 0.002, 0.03)); a.coussin('tissu', 0.01, h * 0.5, 0.01, l - 0.03, h * 0.55, p - 0.04, 0.02); },

  /* plantes et déco */
  plante(a, { l, h }, o) {
    const hp = o.hp ?? min(h * 0.25, 0.36);
    const r = min(l * 0.34, hp * 0.62 + 0.03);
    if (o.panier) panierRond(a, 0, 0, 0, r * 1.05, hp); else pot(a, r, hp);
    PLANTES[o.type](a, l, h - hp * 0.85, 0, hp * 0.85, 0, o.chute);
  },
  potGrand(a, { l, h }, o) {
    const hp = h * 0.24;
    const r = min(l * 0.24, hp * 0.52);
    a.tour('pot', [[r * 0.66, 0], [r * 0.94, hp * 0.22], [r * 1.08, hp * 0.58], [r, hp * 0.88], [r * 0.9, hp], [r * 0.78, hp], [r * 0.76, hp * 0.9]], 0, 0, 0, 30);
    a.cyl('terreau', 0, hp * 0.88, 0, r * 0.78, r * 0.78, 0.01, 20);
    PLANTES[o.type](a, l, h - hp * 0.88, 0, hp * 0.88, 0);
  },
  planteSuspendue(a, { l, h }) {
    const y = h * 0.42;
    pot(a, l * 0.3, l * 0.42, 0, y, 0);
    rangee(3, (i) => a.tige('fibre', [cos(i * 2.09) * l * 0.29, y + l * 0.42, sin(i * 2.09) * l * 0.29], [0, h, 0], 0.004));
    PLANTES.retombante(a, l, 0.16, 0, y + l * 0.38, 0, y * 0.95);
  },
  vase(a, { l, h }, o) {
    const r = l / 2;
    const F = {
      bouteille: [[r * 0.7, 0], [r, h * 0.22], [r * 0.9, h * 0.5], [r * 0.34, h * 0.72], [r * 0.3, h * 0.92], [r * 0.4, h], [r * 0.3, h * 0.98]],
      boule: [[r * 0.5, 0], [r * 0.95, h * 0.3], [r, h * 0.5], [r * 0.8, h * 0.8], [r * 0.42, h * 0.94], [r * 0.5, h], [r * 0.38, h * 0.97]],
      amphore: [[r * 0.45, 0], [r * 0.6, h * 0.06], [r * 0.95, h * 0.45], [r * 0.85, h * 0.68], [r * 0.4, h * 0.82], [r * 0.55, h], [r * 0.44, h * 0.97]],
      cylindre: [[r * 0.9, 0], [r * 0.9, h], [r * 0.8, h], [r * 0.78, h * 0.6]]
    };
    const hv = o.fleurs ? h * 0.42 : h;
    a.tour('pot', F[o.forme || 'bouteille'].map(([q, y]) => [q * (o.fleurs ? 0.62 : 1), (y / h) * hv]), 0, 0, 0, 26);
    if (o.forme === 'amphore') for (const s of deuxCotes) a.tube('pot', [[s * r * 0.42, hv * 0.92, 0], [s * r * 0.95, hv * 0.9, 0], [s * r * 0.85, hv * 0.62, 0]], 0.011, 10, 7);
    if (o.fleurs) PLANTES[o.fleurs](a, l, h - hv * 0.7, 0, hv * 0.7, 0);
    if (o.eau) a.cyl('verre', 0, 0.01, 0, r * 0.5, r * 0.5, hv * 0.4, 20);
  },
  cadrePose(a, { l, p, h }, o) {
    // légèrement incliné, appuyé contre ce qui se trouve derrière
    const t = Math.asin(min(0.9, max(0, p - 0.03) / h)) * 0.9;
    const liste = o.duo ? [[-l * 0.2, l * 0.6, h, 0], [l * 0.24, l * 0.5, h * 0.72, 0.028]] : [[0, l, h, 0]];
    liste.forEach(([x, w, k, dz], i) => {
      const b = new Incline(a, x, -p / 2 + 0.014 + p * 0.62 + dz * 0.5, t);
      if (o.miroir) b.fait((q) => FABRIQUE.miroir(q, { l: w, p: 0.024, h: k }, { forme: o.miroir }));
      else b.fait((q) => FABRIQUE.tableau(q, { l: w, p: 0.024, h: k }, { dessin: (o.dessins || ['arches'])[i] }));
    });
  },
  tableau(a, { l, p, h }, o) {
    const n = o.n || 1;
    const w = n === 1 ? l : (l - 0.05 * (n - 1)) / n;
    rangee(n, (i) => {
      const x = n === 1 ? 0 : -l / 2 + w / 2 + i * (w + 0.05);
      const b = 0.018;
      a.boite('cadre', x, 0, 0, w, b, 0.022);
      a.boite('cadre', x, h - b, 0, w, b, 0.022);
      for (const s of deuxCotes) a.boite('cadre', x + s * (w / 2 - b / 2), 0, 0, b, h, 0.022);
      a.boite('fond', x, b, -0.004, w - 2 * b, h - 2 * b, 0.008);
      const m = min(w, h) * 0.12;
      a.dans(x, h / 2, 0.0006, 0, () => oeuvre(a, (o.dessins || [o.dessin || 'arches'])[i % (o.dessins || [1]).length] || 'arches', w - 2 * m, h - 2 * m));
    });
  },
  miroir(a, { l, p, h }, o) {
    const f = o.forme || 'rond';
    const b = o.led ? 0 : (o.epais || 0.02);
    let pts;
    if (f === 'rect') pts = contour(l, h, 'rect').map(([x, y]) => [x, y + h / 2]);
    else if (f === 'arche') { pts = [[-l / 2, 0], [l / 2, 0]]; rangee(25, (i) => pts.push([cos((i / 24) * PI) * l / 2, h - l / 2 + sin((i / 24) * PI) * l / 2])); } else pts = contour(l, h, f === 'galet' ? 'galet' : 'rond', 44).map(([x, y]) => [x, y + h / 2]);
    const cx = 0;
    const cy = h / 2;
    const int = pts.map(([x, y]) => [cx + (x - cx) * (1 - (2 * b) / l), cy + (y - cy) * (1 - (2 * b) / h)]);
    if (o.led) { const g = pts.map(([x, y]) => [x * 1.04, cy + (y - cy) * 1.04]); a.panneau('lumiere', g, -p / 2, 0.012); a.panneau('miroir', pts, -p / 2 + 0.014, 0.012); a.lampe(0, h / 2, 0.15, 0.8); } else { a.panneau('cadre', pts, -p / 2, 0.024); a.panneau('miroir', int, -p / 2 + 0.02, 0.006); }
    if (f === 'soleil') rangee(28, (i) => { const t = (i / 28) * PI * 2; a.tige('cadre', [cos(t) * l * 0.36, cy + sin(t) * l * 0.36, 0], [cos(t) * l * (i % 2 ? 0.5 : 0.44), cy + sin(t) * l * (i % 2 ? 0.5 : 0.44), 0], 0.006, 0.003, 5); });
    if (o.pose) a.tige('cadre', [0, h * 0.8, -p / 2], [0, 0, -p / 2 - 0.02], 0.008);
  },
  soleil(a, { l, p, h }) {
    const r = l * 0.27;
    a.cyl('miroir', 0, h / 2 - 0.004, 0, r, r, 0.01, 36, false, PI / 2);
    a.tore('cadre', 0, h / 2, 0.002, r, 0.014, 0, 36);
    rangee(36, (i) => { const t = (i / 36) * PI * 2; const k = i % 2 ? 0.5 : 0.41; a.tige('cadre', [cos(t) * r, h / 2 + sin(t) * r, 0], [cos(t) * l * k, h / 2 + sin(t) * l * k, 0], 0.006, 0.003, 5); });
  },
  bougies(a, { l }, o) {
    const n = o.n || 3;
    rangee(n, (i) => { const x = n === 1 ? 0 : (i - (n - 1) / 2) * (l / n); const k = [0.09, 0.14, 0.11][i % 3]; a.cyl('pot', x, 0, (i % 2) * 0.04, 0.034, 0.034, k, 20); a.cyl('literie', x, k, (i % 2) * 0.04, 0.028, 0.028, 0.004, 16); a.boule('lumiere', x, k + 0.02, (i % 2) * 0.04, 0.006, 0.014, 0.006, 8); });
    a.lampe(0, 0.2, 0, 0.25);
  },
  livres(a, { l, h }, o) { if (o.pile) rangee(4, (i) => a.boite(['livre1', 'livre2', 'livre3', 'livre1'][i], (i % 2) * 0.01, (i * h) / 4, 0, l - i * 0.015, h / 4 - 0.002, l * 0.72 - i * 0.012, 0, (i % 3) * 0.08)); else livres(a, -l / 2, 0, 0, l, h, 4); },
  panier(a, { l, p, h }, o) { if (o.rond) panierRond(a, 0, 0, 0, l / 2, h, true); else panier(a, 0, 0, 0, l, p, h); if (o.plaid) a.coussin('tissu', 0, h * 0.72, 0, l * 0.7, h * 0.36, l * 0.55, 0.05); },
  horloge(a, { l, h }) {
    const r = l / 2;
    a.cyl('cadre', 0, h / 2 - 0.012, 0, r, r, 0.024, 36, false, PI / 2);
    a.cyl('fond', 0, h / 2 - 0.013, 0.001, r * 0.92, r * 0.92, 0.026, 36, false, PI / 2);
    rangee(12, (i) => { const t = (i / 12) * PI * 2; a.boite('noir', cos(t) * r * 0.78, h / 2 + sin(t) * r * 0.78 - 0.004, 0.015, i % 3 ? 0.008 : 0.02, 0.006, 0.002, 0, 0, t); });
    a.tige('noir', [0, h / 2, 0.017], [r * 0.35, h / 2 + r * 0.3, 0.017], 0.005);
    a.tige('noir', [0, h / 2, 0.018], [-r * 0.1, h / 2 + r * 0.68, 0.018], 0.004);
  },
  plateau(a, { l, p, h }) {
    a.plaque('bois', contour(l, p, 'rond', 36), 0, 0.02);
    a.tore('bois', 0, 0.025, 0, l * 0.48, 0.012);
    a.tour('pot', [[0.03, 0], [0.045, 0.05], [0.025, 0.12], [0.03, 0.14]], -l * 0.18, 0.02, 0, 18);
    a.cyl('literie', l * 0.16, 0.02, 0.03, 0.035, 0.035, min(h, 0.09), 18);
    a.boite('livre1', 0.02, 0.02, -p * 0.22, l * 0.4, 0.02, p * 0.28);
  },
  objet(a, { l, p, h }, o) {
    if (o.style === 'arche') { for (const k of [1, 0.66]) { const pts = []; const [w, i] = [(l / 2) * k, (l / 2) * (k - 0.2)]; rangee(21, (q) => pts.push([cos((q / 20) * PI) * w, h * k - w + sin((q / 20) * PI) * w])); pts.push([-w, 0], [-i, 0]); rangee(21, (q) => pts.push([-cos((q / 20) * PI) * i, h * k - w + sin((q / 20) * PI) * i])); pts.push([i, 0], [w, 0]); a.panneau(k === 1 ? 'pot' : 'motif', pts, -p / 2, p); } } else { a.tore('pot', 0, h * 0.62, 0, l * 0.36, l * 0.12, 0, 26); a.boite('pot', 0, 0, 0, l * 0.55, h * 0.2, p); }
  },
  fruits(a, { l, h }) {
    a.tour('pot', [[l * 0.2, 0], [l * 0.42, h * 0.35], [l * 0.5, h * 0.6], [l * 0.47, h * 0.6], [l * 0.36, h * 0.3], [0, h * 0.14]], 0, 0, 0, 26);
    rangee(6, (i) => a.boule(i % 2 ? 'fruit1' : 'fruit2', cos(i * 1.05) * l * 0.22, h * 0.55, sin(i * 1.05) * l * 0.22, l * 0.13));
    a.boule('fruit1', 0, h * 0.75, 0, l * 0.13);
  },
  vaisselle(a, { l }) { rangee(4, (i) => a.tour('pot', [[l * 0.12, 0], [l * 0.3, 0.012], [l * 0.32, 0.02], [0, 0.006]], -l * 0.18, i * 0.013, 0, 24)); rangee(3, (i) => a.tour('ceramique', [[0.022, 0], [0.036, 0.03], [0.038, 0.08], [0.034, 0.08], [0.03, 0.02]], l * 0.2 + (i % 2) * 0.09, 0, (i - 1) * 0.08, 18)); },
  /* pièces inspirées des images du tableau de la maison */
  meubleLed(a, { l, p, h }, o) {
    caisson(a, l, p, h, { cols: Array.from({ length: max(2, round(l / 0.6)) }, () => ({ cases: [{ t: 'p', d: 1 }] })), assise: 'suspendu', face: 'facade', bois: 'facade', dessus: 'bois', poi: 'aucune', style: o.facade || 'gorge' });
    a.boite('lumiere', 0, -0.004, -p / 2 + 0.03, l - 0.08, 0.004, 0.014);
    a.halo(0, -0.16, -p / 2 + 0.004, l - 0.04, 0.3);
    a.lampe(0, -0.08, 0.1, 0.5);
  },
  meubleArrondi(a, { l, p, h }, o) {
    const r = min(p * 0.72, 0.3);
    const y0 = o.suspendu ? 0 : 0.05;
    if (!o.suspendu) a.plaque('facade', contourAvant(l - 0.08, p - 0.05, r * 0.8), 0, 0.05, 0);
    a.plaque('bois', contourAvant(l, p, r), h - 0.028, 0.028);
    const n = max(2, round((l - 2 * r) / 0.45));
    const w = (l - 2 * r) / n;
    const hc = h - y0 - 0.028;
    const degres = Array.from({ length: n }, (_, i) => {
      const x = -l / 2 + r + w * (i + 0.5);
      return a.mobile(i % 2 ? 'droite' : 'gauche', [x + (i % 2 ? 1 : -1) * (w / 2), y0, p / 2 - 0.002], () => a.boite('facade', x, y0 + 0.004, p / 2 - 0.009, w - 0.004, hc - 0.008, 0.014));
    });
    if (!degres.some((d) => d)) a.plaque('facade', contourAvant(l - 0.012, p - 0.006, r), y0, hc, 0);
    else {
      for (const s of deuxCotes) a.dans(s * (l / 2 - r / 2 - 0.003), 0, 0, 0, () => a.plaque('facade', contourAvant(r - 0.006, p - 0.006, r - 0.008, s < 0, s > 0), y0, hc, 0));
      rangee(n, (i) => {
        const x = -l / 2 + r + w * (i + 0.5);
        if (!degres[i]) { a.boite('facade', x, y0, -0.01, w, hc, p - 0.02); return; }
        bacOuvert(a, 'facade', x, y0, -p / 2 + 0.003, p / 2 - 0.018, w, hc, 0.014);
        CONTENUS.divers(a, { x, y: y0 + 0.016, w: w - 0.04, h: hc - 0.034, z0: -p / 2 + 0.02, z1: p / 2 - 0.03 }, 'facade');
      });
    }
    rangee(n + 1, (i) => a.boite('noir', -l / 2 + r + w * i, y0 + 0.012, p / 2 - 0.0125, 0.003, h - y0 - 0.05, 0.02));
  },
  nicheArche(a, { l, p, h }, o) {
    const e = 0.035;
    const dehors = archePts(l, h);
    const dedans = archePts(l - 2 * e, h - e, e);
    a.panneau('fond', dedans, -p / 2, 0.01);
    const anneau = [dehors[1], ...dehors.slice(2), dehors[0]];
    const creux = [dedans[1], ...dedans.slice(2), dedans[0]];
    for (let i = 0; i < anneau.length - 1; i += 1) a.panneau('bois', [anneau[i], anneau[i + 1], creux[i + 1], creux[i]], -p / 2, p);
    a.boite('bois', 0, 0, 0, l, e, p);
    const n = o.n || 3;
    rangee(n, (i) => {
      const y = e + (i * (h - l * 0.55)) / n;
      if (i) a.boite('bois', 0, y - 0.022, 0, l - 2 * e, 0.022, p - 0.01);
      const haut = e + ((i + 1) * (h - l * 0.55)) / n - 0.03;
      a.boite('lumiere', 0, i === n - 1 ? h - l * 0.32 : haut, -p / 2 + 0.03, l * 0.5, 0.004, 0.01);
      a.halo(0, (i === n - 1 ? h - l * 0.32 : haut) - 0.12, -p / 2 + 0.012, l - 2 * e - 0.02, 0.24);
      const f = [[[0.05, 0], [0.09, 0.07], [0.08, 0.13], [0.03, 0.17], [0.04, 0.19]], [[0.04, 0], [0.1, 0.06], [0.1, 0.1], [0.035, 0.15], [0.045, 0.17]], [[0.035, 0], [0.07, 0.09], [0.04, 0.2], [0.028, 0.26], [0.036, 0.28]]][i % 3];
      a.tour('pot', f, i % 2 ? 0.03 : -0.02, y, 0.01, 22);
    });
    a.lampe(0, h * 0.6, 0.12, 0.5);
  },
  barreSon(a, { l, p, h }) { a.coussin('noir', 0, 0, 0, l, h, p, min(h, p) * 0.42); a.boite('metal', l * 0.4, h * 0.45, p / 2 - 0.001, 0.02, 0.004, 0.002); },
  grandPouf(a, { l, p, h }) {
    a.boite('noir', 0, 0, 0, l - 0.12, 0.03, p - 0.12);
    a.coussin('tissu', 0, 0.02, 0, l, h * 0.56, p, 0.07);
    a.coussin('tissu', 0, h * 0.5, 0, l - 0.01, h * 0.5, p - 0.01, 0.09);
    a.coussin('plaid', l * 0.18, h * 0.985, 0, l * 0.34, 0.014, p * 0.98, 0.006);
  },
  bougieVerre(a, { l, h }) {
    const r = l / 2;
    a.cyl('literie', 0, 0.006, 0, r * 0.86, r * 0.86, h * 0.55, 22);
    a.voile('verreabat', 0, 0, 0, r * 0.94, r, h, 24);
    a.boule('lumiere', 0, h * 0.55 + 0.02, 0, 0.006, 0.016, 0.006, 8);
    a.lampe(0, h, 0, 0.25);
  },
  plateauBougie(a, { l, p, h }) {
    a.plaque('bois', contour(l, p, 'rond', 36), 0, 0.012);
    a.tore('bois', 0, 0.02, 0, l * 0.485, 0.011);
    a.dans(-l * 0.16, 0.012, 0.02, 0, () => FABRIQUE.bougieVerre(a, { l: 0.09, p: 0.09, h: min(h, 0.11) }));
    a.dans(l * 0.18, 0.012, -0.02, 0, () => { a.tour('pot', [[0.03, 0], [0.05, 0.03], [0.045, 0.06], [0.036, 0.06]], 0, 0, 0, 18); PLANTES.branches(a, l * 0.5, h * 0.8, 0, 0.05, 0); });
  },
  ilotCascade(a, { l, p, h }, o) {
    const e = 0.06;
    const pc = o.bar ? p - 0.32 : p - 0.04;
    const zc = o.bar ? -p / 2 + 0.02 + pc / 2 : 0;
    const n = max(2, round(l / 0.6));
    a.dans(0, 0, zc, o.bar ? PI : 0, () => caisson(a, l - 2 * e, pc, h - e, { cols: Array.from({ length: n }, () => ({ cases: [{ t: 'p', d: 1 }] })), assise: 'socle', hp: 0.08, bois: 'facade', face: 'facade', socle: 'facade', style: o.facade || 'lisse', poi: 'aucune', sansDessus: true, sansHaut: Boolean(o.evier), dedans: 'cuisson' }));
    for (const s of deuxCotes) a.boite('plan', s * (l / 2 - e / 2), 0, 0, e, h - e, p);
    if (o.evier) {
      const t = { x: l * 0.2, z: 0, l: 0.5, p: min(0.4, p - 0.3) };
      planPerce(a, 'plan', l, p, h - e, e, [t]);
      bac(a, 'cuve', t.x, h - 0.001, t.z, t.l, t.p, 0.18);
      a.dans(t.x, 0, -t.p / 2 - 0.05, 0, () => robinet(a, 0, h, 0, 0.42, 0.2));
    } else a.boite('plan', 0, h - e, 0, l, e, p);
    if (o.bar) {
      a.boite('lumiere', 0, h - e - 0.005, p / 2 - 0.3, l - 2 * e - 0.04, 0.005, 0.014);
      a.halo(0, h - e - 0.2, zc + pc / 2 + 0.008, l - 2 * e - 0.04, 0.38);
      a.lampe(0, h - 0.2, p / 2 - 0.1, 0.5);
    }
  },
  coupe(a, { l, h }) { a.tour('pot', [[l * 0.18, 0], [l * 0.34, h * 0.2], [l * 0.47, h * 0.6], [l * 0.5, h], [l * 0.475, h], [l * 0.43, h * 0.6], [l * 0.3, h * 0.26], [0, h * 0.14]], 0, 0, 0, 34); },
  trioVases(a, { l, h }) {
    const F = [[[0.5, 0], [0.95, 0.3], [0.8, 0.62], [0.3, 0.84], [0.34, 1], [0.24, 0.97]], [[0.6, 0], [1, 0.4], [0.85, 0.75], [0.36, 0.95], [0.4, 1], [0.3, 0.96]], [[0.7, 0], [1, 0.5], [0.7, 0.95], [0.5, 1], [0.4, 0.95]]];
    [[-l * 0.27, h, l * 0.2, 0], [l * 0.08, h * 0.62, l * 0.19, 0.03], [l * 0.36, h * 0.36, l * 0.13, -0.02]].forEach(([x, k, r, z], i) => a.tour(i === 1 ? 'motif' : 'pot', F[i].map(([q, y]) => [q * r, y * k]), x, 0, z, 26));
  },
  planches(a, { l, p, h }) {
    [[-l * 0.16, l * 0.62, h * 0.86, 0.0, 'bois'], [l * 0.18, l * 0.6, h * 0.7, 0.03, 'assise']].forEach(([x, w, k, z, lot], i) => new Incline(a, x, -p / 2 + 0.05 + z, 0.13).fait((q) => {
      const pts = i ? contour(w, k * 0.86, 'rond', 34).map(([u, v]) => [u, v + k * 0.43]) : contour(w, k * 0.84, 'arrondi', 34).map(([u, v]) => [u, v + k * 0.42]);
      q.panneau(lot, pts, 0, 0.018);
      q.boite(lot, 0, k * 0.78, 0.009, 0.045, k * 0.22, 0.018);
    }));
  },
  douchette(a, { h }) {
    a.cyl('robinet', 0, h * 0.8, -0.028, 0.028, 0.028, 0.012, 18, false, PI / 2);
    a.tige('robinet', [0, h * 0.72, 0.005], [0, h * 0.97, 0.005], 0.011);
    a.cyl('robinet', 0, h * 0.93, 0.016, 0.02, 0.016, 0.03, 16, false, PI / 2);
    a.tube('robinet', [[0, h * 0.72, 0.005], [0.02, h * 0.3, 0.01], [0.06, h * 0.04, 0.005], [0.1, h * 0.25, 0], [0.1, h * 0.5, -0.03]], 0.006, 26, 6);
    a.cyl('robinet', 0.1, h * 0.5 - 0.01, -0.03, 0.02, 0.02, 0.02, 14, false, PI / 2);
  },
  brosse(a, { l, h }) { a.cyl('metal', 0, 0, 0, l / 2, l / 2, h * 0.36, 24); a.cyl('metal', 0, h * 0.36, 0, l * 0.46, l * 0.2, 0.012, 24); a.tige('metal', [0, h * 0.36, 0], [0, h, 0], 0.006); a.boule('metal', 0, h - 0.01, 0, 0.012); },
  planVasque(a, { l, p, h }, o) {
    const ht = h - 0.14;
    const e = 0.08;
    a.boite('plan', 0, ht - e, 0, l, e, p);
    if (o.bas) a.boite('plan', 0, 0.3, 0, l, 0.04, p * 0.86);
    const x = o.centre ? 0 : l * 0.18;
    a.tour('ceramique', [[0.07, 0], [0.15, 0.025], [0.21, 0.1], [0.225, 0.14], [0.21, 0.14], [0.19, 0.1], [0.13, 0.035], [0, 0.026]], x, ht, 0.02, 34);
    robinet(a, x, ht, -p / 2 + 0.05, 0.3, 0.15);
    a.dans(x - 0.32, ht, -0.04, 0, () => { a.cyl('livre2', 0, 0, 0, 0.032, 0.032, 0.12, 18); a.tige('metal', [0, 0.12, 0], [0, 0.165, 0], 0.005); a.tige('metal', [0, 0.162, 0], [0, 0.158, 0.035], 0.004); });
    if (o.bas) { rangee(3, (i) => a.coussin('coussin', -l * 0.2, 0.34 + i * 0.055, 0, 0.34, 0.055, 0.24, 0.022)); panier(a, l * 0.22, 0.34, 0, 0.3, 0.22, 0.17); }
    a.boite('lumiere', 0, ht - e - 0.004, -p / 2 + 0.04, l - 0.1, 0.004, 0.012);
    a.halo(0, ht - e - 0.2, -p / 2 + 0.004, l - 0.06, 0.38);
    a.lampe(0, ht - 0.2, 0.1, 0.4);
  },
  statue(a, { l, h }) {
    const r = l / 2;
    a.boite('bois', 0, 0, 0, l * 0.86, h * 0.07, l * 0.5);
    const y = h * 0.07;
    // jambes croisées, buste, bras, tête et chignon
    for (const s of deuxCotes) { a.boule('pot', s * r * 0.52, y + h * 0.09, r * 0.16, r * 0.5, h * 0.09, r * 0.32, 16); a.tube('pot', [[s * r * 0.42, y + h * 0.5, 0], [s * r * 0.62, y + h * 0.33, r * 0.1], [s * r * 0.12, y + h * 0.2, r * 0.4]], r * 0.12, 12, 8); }
    a.tour('pot', [[r * 0.5, 0], [r * 0.52, h * 0.1], [r * 0.38, h * 0.26], [r * 0.46, h * 0.44], [r * 0.4, h * 0.52], [r * 0.15, h * 0.56], [r * 0.14, h * 0.6]], 0, y, 0, 22);
    a.boule('pot', 0, h * 0.77, 0.004, r * 0.27, h * 0.115, r * 0.27, 18);
    a.boule('pot', 0, h * 0.89, -0.004, r * 0.16, h * 0.05, r * 0.16, 14);
    a.boule('pot', 0, h * 0.95, -0.004, r * 0.07, h * 0.04, r * 0.07, 10);
  },
  relief(a, { l, p, h }) {
    a.boite('assise', 0, 0, -p / 2 + 0.006, l, h, 0.012);
    const b = 0.022;
    for (const s of deuxCotes) { a.boite('bois', s * (l / 2 - b / 2), 0, 0, b, h, p); a.boite('bois', 0, s > 0 ? h - b : 0, 0, l, b, p); }
    const n = max(3, round(l / 0.13));
    const m = max(4, round(h / 0.11));
    rangee(m, (j) => rangee(n, (i) => {
      const [w, k] = [(l - 2 * b) / n, (h - 2 * b) / m];
      const [x, y] = [-l / 2 + b + w * (i + 0.5), b + k * (j + 0.5)];
      const s = (i + j) % 2 ? 1 : -1;
      const pts = [];
      rangee(9, (q) => { const t = q / 8; pts.push([x + s * (t - 0.5) * w * 0.94, y + (t - 0.5) * k * 0.9 + sin(t * PI) * k * 0.3]); });
      rangee(7, (q) => { const t = 1 - (q + 1) / 8; pts.push([x + s * (t - 0.5) * w * 0.94, y + (t - 0.5) * k * 0.9 - sin(t * PI) * k * 0.3]); });
      a.panneau('bois', pts, -p / 2 + 0.012, p * 0.4);
    }));
  },
  buanderie(a, { l, p, h }) {
    a.boite('plan', 0, h - 0.04, 0, l, 0.04, p);
    const n = max(2, round(l / 0.45));
    a.dans(0, h - 0.04 - 0.24, 0, 0, () => caisson(a, l, p - 0.02, 0.24, { cols: Array.from({ length: max(1, round(l / 0.8)) }, () => ({ cases: [{ t: 't' }] })), assise: 'suspendu', bois: 'facade', face: 'facade', poi: 'aucune', style: 'gorge', sansDessus: true, dedans: 'linge' }));
    for (const s of deuxCotes) a.boite('facade', s * (l / 2 - 0.012), 0, -0.01, 0.024, h - 0.28, p - 0.02);
    a.boite('facade', 0, 0, -0.01, l - 0.05, 0.08, p - 0.02);
    a.boite('facade', 0, 0.08, -p / 2 + 0.006, l - 0.05, h - 0.36, 0.012);
    rangee(n, (i) => panier(a, -l / 2 + 0.03 + ((l - 0.06) / n) * (i + 0.5), 0.082, 0.01, (l - 0.06) / n - 0.04, p - 0.12, min(0.34, h * 0.38)));
  },
  tringle(a, { l, p, h }, o) {
    const y = h - 0.02;
    for (const s of deuxCotes) { a.tige('metal', [s * (l / 2 - 0.02), y, -p / 2], [s * (l / 2 - 0.02), y, 0], 0.008); a.cyl('metal', s * (l / 2 - 0.02), y - 0.006, -p / 2 + 0.006, 0.022, 0.022, 0.012, 16, false, PI / 2); }
    a.tige('metal', [-l / 2, y, 0], [l / 2, y, 0], 0.01);
    if (o.garni) rangee(5, (i) => cintre(a, -l * 0.3 + i * l * 0.12, y, h * [0.7, 0.62, 0.74, 0.58, 0.68][i] - 0.08, ['livre2', 'livre1', 'livre2', 'livre3', 'livre2'][i]));
  },
  placardMesure(a, { l, p, h }, o) {
    a.boite('noir', 0, 0, p / 2 - 0.0235, l - 0.01, 0.05, 0.004);
    const n = max(2, round(l / 0.45));
    const w = l / n;
    const degres = Array.from({ length: n }, (_, i) => {
      const x = -l / 2 + w * (i + 0.5);
      const type = i % 2 ? 'droite' : 'gauche';
      return a.mobile(type, [x + (i % 2 ? 1 : -1) * (w / 2), 0, p / 2 - 0.002], () => {
      if (o.lames) { const m = max(2, round(w / 0.11)); rangee(m, (q) => a.boite('facade', x - w / 2 + 0.002 + ((w - 0.004) / m) * (q + 0.5), 0.055, p / 2 - 0.012, (w - 0.004) / m - 0.004, h - 0.06, 0.02)); } else a.boite('facade', x, 0.055, p / 2 - 0.012, w - 0.004, h - 0.06, 0.02);
      if (!o.lames) a.boite('metal', x + (i % 2 ? -1 : 1) * (w / 2 - 0.022), h * 0.3, p / 2 + 0.004, 0.014, h * 0.42, 0.014);
      });
    });
    if (!degres.some((d) => d)) a.boite('facade', 0, 0, -0.012, l, h, p - 0.024);
    else {
      bacOuvert(a, 'facade', 0, 0.05, -p / 2, p / 2 - 0.024, l, h - 0.05, 0.02);
      a.boite('facade', 0, 0, -0.03, l, 0.05, p - 0.06);
      // un compartiment par paire de portes
      for (let i = 0; i < n; i += 2) {
        const large = i + 1 < n ? 2 : 1;
        const x = -l / 2 + w * (i + large / 2);
        if (i) a.boite('facade', x - (w * large) / 2, 0.05, -0.012, 0.02, h - 0.06, p - 0.03);
        if (degres[i] || degres[i + 1]) CONTENUS[(i / 2) % 2 ? 'divers' : 'linge'](a, { x, y: 0.072, w: w * large - 0.05, h: h - 0.1, z0: -p / 2 + 0.03, z1: p / 2 - 0.04 }, 'facade');
      }
    }
  },
  biblioLed(a, { l, p, h }) {
    const c = max(1, round(l / 0.7));
    const n = max(3, round(h / 0.36));
    caisson(a, l, p, h, { cols: Array.from({ length: c }, () => ({ cases: Array.from({ length: n }, () => ({ t: 'o' })) })), assise: 'socle', hp: 0.05 });
    const pas = (h - 0.022 - 0.05) / n;
    rangee(c, (k) => rangee(n, (i) => {
      const x = -l / 2 + (l / c) * (k + 0.5);
      const y = 0.05 + pas * (i + 1) - 0.014;
      a.boite('lumiere', x, y, p / 2 - 0.05, l / c - 0.06, 0.004, 0.01);
      a.halo(x, y - pas * 0.45, -p / 2 + 0.014, l / c - 0.05, pas * 0.86);
      a.dans(x, 0, 0, 0, () => garnir(a, i + k * 3 + 1, 0.05 + pas * i + 0.022, l / c, 0));
    }));
    a.lampe(0, h * 0.55, 0.15, 0.7);
  },
  bureauArrondi(a, { l, p, h }) {
    const H = h - 0.045;
    a.plaque('plateau', contourAvant(l, p, p * 0.42), H, 0.045);
    // caisson galbé à droite, joue pleine à gauche
    a.dans(l / 2 - 0.29, 0, 0, 0, () => {
      a.plaque('facade', contourAvant(0.52, p - 0.08, p * 0.34), 0.03, H - 0.03, 0);
      a.plaque('noir', contourAvant(0.48, p - 0.12, p * 0.3), 0, 0.03, 0);
      a.boite('noir', -0.02, H * 0.52, p / 2 - 0.0425, 0.36, 0.003, 0.004);
    });
    a.dans(-l / 2 + 0.12, 0, 0, 0, () => a.plaque('structure', contourAvant(0.12, p - 0.1, 0.055), 0, H, 0));
  },
  bureauPlein(a, { l, p, h }) {
    a.boite('plateau', 0, h - 0.05, 0, l, 0.05, p);
    for (const s of deuxCotes) a.boite('structure', s * (l / 2 - 0.025), 0, 0, 0.05, h - 0.05, p);
    a.boite('structure', 0, h * 0.35, -p / 2 + 0.02, l - 0.1, h * 0.6 - 0.05, 0.02);
    a.dans(l / 2 - 0.29, h - 0.05 - 0.13, 0, 0, () => caisson(a, 0.46, p - 0.06, 0.13, { cols: [{ cases: [{ t: 't' }] }], assise: 'suspendu', bois: 'structure', face: 'facade', sansDessus: true, poi: 'aucune', style: 'gorge' }));
  },
  persan(a, { l, p, h }) {
    const e = min(h, 0.03);
    a.plaque('tapis', contour(l, p, 'rect'), 0, e, 0.003);
    const cadre = (lot, k, q, w) => { for (const s of deuxCotes) { a.boite(lot, 0, e, s * (p / 2 - q), l - 2 * q + w, 0.0012 * k, w); a.boite(lot, s * (l / 2 - q), e, 0, w, 0.0012 * k, p - 2 * q); } };
    cadre('motif', 1, 0.05, 0.03);
    cadre('motif2', 1, 0.14, 0.09);
    cadre('motif', 1, 0.22, 0.02);
    const fleur = (x, z, r, lot, n = 8) => { rangee(n, (i) => { const t = (i / n) * PI * 2; a.dans(x + cos(t) * r * 0.55, e, z + sin(t) * r * 0.55, -t, () => a.plaque(lot, contour(r * 0.86, r * 0.34, 'rond', 10), 0, 0.0025, 0)); }); a.cyl(lot === 'motif' ? 'motif2' : 'motif', x, e, z, r * 0.22, r * 0.22, 0.0034, 12); };
    // bordure de petites fleurs, médaillon central et semis
    const nx = max(4, round((l - 0.28) / 0.24));
    const nz = max(3, round((p - 0.28) / 0.24));
    rangee(nx + 1, (i) => { for (const s of deuxCotes) fleur(-(l - 0.28) / 2 + ((l - 0.28) * i) / nx, s * (p / 2 - 0.14), 0.045, 'motif', 5); });
    rangee(nz - 1, (i) => { for (const s of deuxCotes) fleur(s * (l / 2 - 0.14), -(p - 0.28) / 2 + ((p - 0.28) * (i + 1)) / nz, 0.045, 'motif', 5); });
    const k = min(l, p);
    a.plaque('motif2', contour(k * 0.62, k * 0.44, 'rond', 36), e, 0.0015, 0);
    fleur(0, 0, k * 0.17, 'motif', 12);
    for (const s of deuxCotes) for (const q of deuxCotes) { fleur(s * l * 0.29, q * p * 0.2, k * 0.075, 'motif', 7); fleur(s * l * 0.17, q * p * 0.29, k * 0.05, 'motif2', 6); fleur(s * l * 0.35, 0, k * 0.055, 'motif2', 6); }
  },
  galerie(a, { l, p, h }) {
    const T = [[0, 0.42, 0.3, 0.58, 'arches'], [0.33, 0.55, 0.3, 0.45, 'formes'], [0.66, 0.36, 0.34, 0.64, 'feuille'], [0.02, 0, 0.36, 0.38, 'soleil'], [0.41, 0, 0.22, 0.5, 'lignes'], [0.67, 0.02, 0.28, 0.3, 'formes']];
    for (const [x, y, w, k, d] of T) a.dans(-l / 2 + (x + w / 2) * l, y * h, 0, 0, () => FABRIQUE.tableau(a, { l: w * l, p, h: k * h }, { dessin: d }));
  },
  verriere(a, { l, p, h }, o) {
    a.boite('miroir', 0, 0.01, -p / 2 + 0.008, l - 0.02, h - 0.02, 0.006);
    const b = 0.022;
    const [n, m] = [o.nx || 3, o.ny || 4];
    rangee(n + 1, (i) => a.boite('cadre', -l / 2 + b / 2 + ((l - b) * i) / n, 0, 0, i % n ? b * 0.7 : b, h, p));
    rangee(m + 1, (j) => a.boite('cadre', 0, ((h - b) * j) / m, 0, l, j % m ? b * 0.7 : b, p));
  },
  bancGarni(a, { l, p, h }) {
    FABRIQUE.banc(a, { l, p, h }, { tissu: true });
    a.coussin('plaid', l * 0.2, h - 0.004, 0, l * 0.34, 0.016, p + 0.03, 0.007);
    a.boite('plaid', l * 0.2, h - 0.24, p / 2 + 0.012, l * 0.34, 0.25, 0.012);
    rangee(14, (i) => a.boite('plaid', l * 0.2 - l * 0.165 + (i * l * 0.33) / 13, h - 0.29, p / 2 + 0.012, 0.005, 0.05, 0.005));
    a.dans(-l * 0.2, h + 0.002, 0, 0, () => FABRIQUE.plateauBougie(a, { l: 0.32, p: 0.32, h: 0.16 }));
  },
  lanterne(a, { l, h }) {
    const r = l / 2;
    const k = l * 1.35;
    a.cyl('metal', 0, h - 0.025, 0, 0.05, 0.05, 0.025, 20);
    a.tige('noir', [0, h - 0.01, 0], [0, k, 0], 0.003);
    const F = [[0.55, 0], [0.92, 0.22], [1, 0.45], [0.86, 0.72], [0.42, 0.93], [0.24, 1]];
    const n = 22;
    rangee(n, (i) => { const t = (i / n) * PI * 2; a.tube('abat', F.map(([q, y]) => [cos(t) * q * r, y * k, sin(t) * q * r]), 0.0045, 12, 5); });
    for (const [q, y] of F) a.tore('abat', 0, y * k, 0, q * r, 0.006, PI / 2, 26);
    a.boule('lumiere', 0, k * 0.5, 0, 0.045);
    a.tige('metal', [0, k * 0.55, 0], [0, k, 0], 0.012);
    a.lampe(0, k * 0.4, 0, 1);
  },
  poubelle(a, { l, h }) { a.cyl('metal', 0, 0, 0, l / 2, l / 2, h - 0.05, 28); a.tour('metal', [[l / 2, h - 0.05], [l * 0.47, h - 0.012], [0, h]], 0, 0, 0, 28); a.boite('noir', 0, 0.01, l / 2, 0.09, 0.02, 0.05); }
};

/* ---------- garnitures ---------- */
function paroi(a, lot, bas, y0, haut, y1, sens, plat = false) {
  // bande entre deux contours de même nombre de points
  const n = bas.length;
  const cz = haut.reduce((s, q) => s + q[1], 0) / n;
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const P = [[bas[i][0], y0, bas[i][1]], [bas[j][0], y0, bas[j][1]], [haut[j][0], y1, haut[j][1]], [haut[i][0], y1, haut[i][1]]];
    a.facette(lot, P, plat ? [0, 1, 0] : [((haut[i][0] + haut[j][0]) / 2) * sens, 0.05, ((haut[i][1] + haut[j][1]) / 2 - cz) * sens]);
  }
}
/** Cuvette lisse : contours empilés [échelle en x, hauteur, échelle en z]. */
function cuvette(a, pts, z0, etages) {
  const c = etages.map(([k, , q]) => pts.map(([x, z]) => [x * k, z0 + (z - z0) * q]));
  for (let e = 0; e < etages.length - 1; e += 1) paroi(a, 'ceramique', c[e], etages[e][1], c[e + 1], etages[e + 1][1], 1);
  a.plaque('ceramique', c[0], etages[0][1], 0.02, 0);
}
/** Four tout en verre : afficheur en haut, hublot éclairé et ses grilles. */
function fourLisse(a, x, y, z, l, h) {
  const s = h * 0.82; // le bandeau du haut reste fixe
  a.boite('vitro', x, y + s, z + 0.01, l, h - s, 0.022);
  a.boite('lumiere', x, y + h * 0.89, z + 0.0212, 0.045, 0.01, 0.001);
  const ouvre = a.mobile('bas', [x, y + 0.004, z], () => porteFour(a, x, y, z, l, h, s));
  if (ouvre) cavite(a, x, y + 0.004, z - 0.002, l - 0.01, s - 0.006);
}
function porteFour(a, x, y, z, l, h, s) {
  a.boite('vitro', x, y, z + 0.01, l, s - 0.002, 0.022);
  const [w, k, b] = [l * 0.62, h * 0.4, y + h * 0.2];
  a.boite('noir', x, b, z + 0.0214, w, k, 0.001);
  a.boite('lumiere', x, b + k - 0.012, z + 0.022, w * 0.9, 0.004, 0.001);
  for (const t of [0.34, 0.62]) {
    a.boite('inox', x, b + k * t, z + 0.022, w * 0.94, 0.003, 0.001);
    rangee(13, (i) => a.boite('inox', x - w * 0.44 + (w * 0.88 * i) / 12, b + k * t - 0.012, z + 0.0219, 0.0016, 0.012, 0.001));
  }
}
function four(a, x, y, z, l, h, micro = false) {
  const s = micro ? 0 : 0.105;
  if (s) a.boite('vitro', x, y + h - s, z, l, s, 0.02);
  a.boite('metal', x, y + h - (micro ? 0.05 : 0.1), z + 0.012, l, micro ? 0.004 : 0.006, 0.004);
  const ouvre = a.mobile('bas', [x, y + 0.004, z - 0.01], () => {
    a.boite('vitro', x, y, z, l, h - s - 0.002, 0.02);
    a.tige('metal', [x - l * 0.4, y + h - (micro ? 0.08 : 0.14), z + 0.035], [x + l * 0.4, y + h - (micro ? 0.08 : 0.14), z + 0.035], 0.007);
  });
  if (ouvre) cavite(a, x, y + 0.004, z - 0.012, l - 0.006, h - s - 0.006);
}
export function panier(a, x, y, z, l, p, h) {
  a.boite('fibre', x, y, z, l, 0.01, p);
  for (const s of deuxCotes) { a.boite('fibre', x, y, z + s * (p / 2 - 0.006), l, h, 0.012); a.boite('fibre', x + s * (l / 2 - 0.006), y, z, 0.012, h, p); }
}
function panierRond(a, x, y, z, r, h, anses = false) {
  a.voile('fibre', x, y, z, r * 0.86, r, h, 24);
  a.cyl('fibre', x, y, z, r * 0.86, r * 0.86, 0.01, 24);
  a.tore('fibre', x, y + h, z, r, 0.009);
  if (anses) for (const s of deuxCotes) a.tube('fibre', [[x + s * r, y + h * 0.88, z - 0.05], [x + s * (r + 0.03), y + h + 0.05, z], [x + s * r, y + h * 0.88, z + 0.05]], 0.008, 10, 6);
}
function bocal(a, x, y, z, r, h, k) {
  a.cyl(['livre1', 'literie', 'livre3'][k], x, y + 0.004, z, r * 0.92, r * 0.92, h * 0.68, 12);
  a.cyl('verre', x, y, z, r, r, h - 0.02, 12);
  a.cyl('couvercle', x, y + h - 0.02, z, r * 1.02, r * 1.02, 0.02, 12);
}
/** Quelques objets posés sur une étagère. */
function garnir(a, i, y, l, z, sobre = false) {
  const k = i % 4;
  if (k === 0) { livres(a, -l / 2 + 0.05, y, z, min(l * 0.42, 0.4), 0.22, i + 2); if (l > 0.6) vasePetit(a, l * 0.26, y, z); } else if (k === 1) { a.dans(-l * 0.28, y, z, 0, () => { pot(a, 0.06, 0.1); PLANTES.retombante(a, 0.24, 0.1, 0, 0.09, 0, sobre ? 0.22 : 0.16); }); if (l > 0.6) livres(a, l * 0.08, y, z, min(l * 0.3, 0.3), 0.2, i + 5); } else if (k === 2) { panier(a, l > 0.6 ? -l * 0.2 : 0, y, z, min(0.32, l * 0.7), 0.2, 0.16); if (l > 0.6) vasePetit(a, l * 0.22, y, z); } else { vasePetit(a, -l * 0.24, y, z); a.boite('livre2', l * 0.12, y, z, 0.24, 0.025, 0.17); a.boite('livre3', l * 0.12, y + 0.026, z, 0.21, 0.022, 0.15); }
}
export function vasePetit(a, x, y, z) { a.tour('pot', [[0.03, 0], [0.055, 0.05], [0.05, 0.1], [0.022, 0.15], [0.028, 0.17]], x, y, z, 18); }

/** Œuvres abstraites originales : formes simples en aplats. */
function oeuvre(a, nom, l, h) {
  const disque = (lot, x, y, r, z, t0 = 0, t1 = PI * 2) => { const pts = t1 - t0 < 6 ? [[x, y]] : []; rangee(29, (i) => pts.push([x + cos(t0 + ((t1 - t0) * i) / 28) * r, y + sin(t0 + ((t1 - t0) * i) / 28) * r])); if (t1 - t0 >= 6) pts.pop(); a.panneau(lot, pts, z, 0.0015); };
  const m = min(l, h);
  if (nom === 'arches') {
    rangee(3, (i) => { const r = m * (0.42 - i * 0.13); const pts = [[r, -h * 0.42], [r, 0]]; rangee(19, (q) => pts.push([cos((q / 18) * PI) * r, sin((q / 18) * PI) * r])); pts.push([-r, -h * 0.42]); a.panneau(['motif', 'fond', 'motif2'][i], pts, i * 0.002, 0.0015); });
    disque('motif2', 0, h * 0.38, m * 0.09, 0.001);
  } else if (nom === 'feuille') {
    disque('motif2', l * 0.12, h * 0.22, m * 0.26, 0);
    a.boite('motif', 0, -h * 0.46, 0.003, 0.006, h * 0.86, 0.002);
    rangee(9, (i) => { const y = -h * 0.3 + i * h * 0.075; const k = m * (0.36 - i * 0.02); for (const s of deuxCotes) a.panneau('motif', [[0, y], [s * k * 0.45, y + k * 0.42], [s * k, y + k * 0.62], [s * k * 0.62, y + k * 0.2]], 0.002, 0.002); });
  } else if (nom === 'rameau') {
    a.tube('motif', [[-l * 0.04, -h * 0.46, 0.002], [l * 0.03, -h * 0.05, 0.002], [-l * 0.01, h * 0.42, 0.002]], 0.0025, 18, 5);
    rangee(7, (i) => { const y = -h * 0.26 + i * h * 0.1; for (const s of deuxCotes) { const k = m * (0.34 - i * 0.022); a.panneau('motif', [[0, y], [s * k * 0.35, y + k * 0.5], [s * k * 0.9, y + k * 0.78], [s * k * 0.8, y + k * 0.36], [s * k * 0.4, y + k * 0.06]], 0.002, 0.002); } });
  } else if (nom === 'soleil') {
    disque('motif', 0, h * 0.18, m * 0.27, 0.001);
    rangee(3, (i) => { const pts = [[-l / 2, -h / 2], [l / 2, -h / 2]]; rangee(15, (q) => pts.push([l / 2 - (l * q) / 14, -h * (0.02 + i * 0.13) + sin((q / 14) * PI * (1.4 + i * 0.5) + i) * h * 0.05])); a.panneau(['motif2', 'motif', 'cadre'][i], pts, 0.003 + i * 0.002, 0.0015); });
  } else if (nom === 'formes') {
    a.panneau('motif2', contour(l * 0.72, h * 0.42, 'galet', 30).map(([x, y]) => [x - l * 0.06, y + h * 0.17]), 0.001, 0.0015);
    a.panneau('motif', contour(l * 0.5, h * 0.46, 'galet', 30).map(([x, y]) => [x + l * 0.1, y - h * 0.14]), 0.003, 0.0015);
    disque('cadre', -l * 0.2, -h * 0.22, m * 0.08, 0.005);
  } else {
    // lignes : portrait imaginaire réduit à quelques traits courbes
    a.tube('noir', [[-l * 0.3, -h * 0.35, 0.003], [-l * 0.1, h * 0.1, 0.003], [l * 0.18, h * 0.3, 0.003], [l * 0.25, h * 0.02, 0.003], [-l * 0.02, -h * 0.1, 0.003], [l * 0.1, -h * 0.35, 0.003]], 0.003, 40, 5);
    disque('motif', l * 0.14, h * 0.12, m * 0.2, 0);
  }
}
