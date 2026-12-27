/* Matières et revêtements. Toutes les textures sont dessinées par le code :
   aucune image à charger. Les textures grises sont teintées par la couleur choisie. */
import * as THREE from '../vendor/three/three.min.js';

export const NEUTRES = [
  ['#ffffff', 'Blanc'], ['#f7f3ec', 'Blanc cassé'], ['#efe6d8', 'Crème'], ['#e3d3bd', 'Sable'],
  ['#cdb597', 'Beige'], ['#ab947c', 'Taupe clair'], ['#8a7460', 'Taupe'], ['#c8744a', 'Terracotta'],
  ['#a94f2c', 'Terre cuite'], ['#e2b094', 'Pêche'], ['#d9b1a4', 'Rose poudré'], ['#b9bd9b', 'Sauge'],
  ['#7d8a6a', 'Olive'], ['#46564a', 'Vert forêt'], ['#a3b4b8', 'Bleu gris'], ['#3f5560', 'Bleu nuit'],
  ['#959a97', 'Gris'], ['#3a3c3c', 'Anthracite']
];
const BOIS = [['#e3c9a3', 'Bois clair'], ['#cfa878', 'Chêne'], ['#b78a5a', 'Chêne doré'], ['#8d6240', 'Noyer'], ['#5d3f2b', 'Bois foncé'], ['#efe4d2', 'Bois blanchi'], ['#a89682', 'Bois grisé'], ['#2f2b28', 'Bois noir']];
const METAUX = [['#c79a55', 'Laiton'], ['#26282a', 'Noir'], ['#c3c7c8', 'Inox'], ['#b8754f', 'Cuivre'], ['#f3f3f0', 'Blanc'], ['#7b6a55', 'Bronze'], ['#ab8747', 'Laiton vieilli']];
const TISSUS = [['#eee5d6', 'Écru'], ['#dccbb2', 'Ficelle'], ['#bda88d', 'Beige'], ['#8f7b68', 'Taupe'], ['#c06a40', 'Terracotta'], ['#dba489', 'Pêche'], ['#a3aa86', 'Sauge'], ['#56664f', 'Vert forêt'], ['#4a5d68', 'Bleu nuit'], ['#9b9d9b', 'Gris'], ['#3d3e3f', 'Anthracite'], ['#fbf8f2', 'Blanc']];
const PIERRES = [['#e6d9c4', 'Travertin'], ['#f4f1ec', 'Blanc'], ['#c9bfb0', 'Grège'], ['#9c9a95', 'Gris'], ['#3b3a3a', 'Noir'], ['#c98a63', 'Terracotta'], ['#7f8f7f', 'Vert']];
const FIBRES = [['#d3b283', 'Naturel'], ['#b98f5c', 'Miel'], ['#e7d9bf', 'Clair'], ['#7c5a3a', 'Brun'], ['#2f2b28', 'Noir']];

/** taille : largeur couverte par le motif, en mètres. */
export const MATIERES = {
  laque: { nom: 'Laqué mat', palette: NEUTRES },
  ultramat: { nom: 'Ultra-mat', palette: [['#d6ccbd', 'Sable fin'], ['#f1eee8', 'Blanc'], ['#c4b7a6', 'Cachemire'], ['#a99e92', 'Gris pierre'], ['#8e8f8b', 'Gris'], ['#9aa38c', 'Sauge'], ['#6f7f86', 'Bleu gris'], ['#a8674c', 'Terre'], ['#3a3b3b', 'Noir']] },
  bois: { nom: 'Bois', palette: BOIS, dessin: 'bois', taille: 1.2 },
  lin: { nom: 'Lin', palette: TISSUS, dessin: 'lin', taille: 0.25 },
  boucle: { nom: 'Bouclette', palette: TISSUS, dessin: 'boucle', taille: 0.3 },
  velours: { nom: 'Velours', palette: TISSUS, brillant: 0.12 },
  cuir: { nom: 'Cuir', palette: [['#a5653a', 'Cognac'], ['#6b432b', 'Brun'], ['#2c2826', 'Noir'], ['#d8c3a5', 'Crème'], ['#8c4a2f', 'Acajou']], brillant: 0.25 },
  cannage: { nom: 'Cannage', palette: FIBRES, dessin: 'cannage', taille: 0.12 },
  rotin: { nom: 'Rotin', palette: FIBRES, dessin: 'rotin', taille: 0.12 },
  jute: { nom: 'Jute', palette: FIBRES, dessin: 'jute', taille: 0.2 },
  metal: { nom: 'Métal', palette: METAUX, reflet: 0.75 },
  pierre: { nom: 'Pierre', palette: PIERRES, dessin: 'pierre', taille: 1.4 },
  marbre: { nom: 'Marbre', palette: PIERRES, dessin: 'marbre', taille: 1.6, brillant: 0.3 },
  limestone: { nom: 'Limestone', palette: [['#b7b0a7', 'Grège'], ['#c9bba6', 'Sable'], ['#a9a8a6', 'Gris'], ['#dcd4c7', 'Clair'], ['#8b7f72', 'Taupe']], dessin: 'limestone', taille: 1.5, clair: 1.62 },
  calcaire: { nom: 'Pierre sable', palette: [['#c0b09b', 'Sable'], ['#b3a899', 'Grège'], ['#d8cbb6', 'Clair'], ['#94836f', 'Taupe']], dessin: 'calcaire', taille: 1.6, clair: 1.62 },
  terrazzo: { nom: 'Terrazzo', palette: PIERRES, dessin: 'terrazzo', taille: 0.8 },
  beton: { nom: 'Béton', palette: [['#b9b5ae', 'Clair'], ['#8f8c87', 'Moyen'], ['#5c5b59', 'Foncé'], ['#d6cbbb', 'Sable']], dessin: 'beton', taille: 1.6 },
  ceramique: { nom: 'Céramique', palette: NEUTRES, brillant: 0.45 },
  terre: { nom: 'Terre cuite', palette: [['#b9653f', 'Terracotta'], ['#d99a78', 'Rosé'], ['#ead8c3', 'Écru'], ['#6f4a38', 'Brun']], dessin: 'beton', taille: 0.8 },
  zellige: { nom: 'Zellige', palette: NEUTRES, dessin: 'zellige', taille: 0.4, brillant: 0.4 },
  miroir: { nom: 'Miroir', palette: [['#dfe7e8', 'Clair'], ['#c9b79a', 'Bronze']], reflet: 0.62 },
  verre: { nom: 'Verre', palette: [['#e4f0f0', 'Clair'], ['#c9a377', 'Ambré'], ['#8a9a90', 'Fumé']], transparent: 0.32 },
  parement: { nom: 'Parement', palette: [['#d8c7ad', 'Pierre claire'], ['#f1ebe0', 'Blanc'], ['#b9a58b', 'Sable'], ['#9a948a', 'Gris'], ['#6d6660', 'Ardoise'], ['#b98a66', 'Ocre']], dessin: 'parement', taille: 1.2 },
  brique: { nom: 'Brique', palette: [['#a9593b', 'Rouge'], ['#c98a63', 'Rosée'], ['#efe6d8', 'Blanchie'], ['#8a7460', 'Taupe'], ['#4a4644', 'Noire']], dessin: 'brique', taille: 0.88 },
  verrelaque: { nom: 'Verre laqué', palette: [['#17191b', 'Noir'], ['#f3f3f0', 'Blanc'], ['#8a8f90', 'Gris'], ['#4a3b31', 'Brun']], brillant: 0.12 },
  papier: { nom: 'Papier', palette: NEUTRES },
  feuillage: { nom: 'Feuillage', palette: [['#5f7d4a', 'Vert'], ['#8fa585', 'Vert clair'], ['#46603c', 'Vert foncé'], ['#a7b77a', 'Vert tendre'], ['#6f8f8a', 'Bleuté'], ['#dcc6a0', 'Séché'], ['#b9804f', 'Automne'], ['#8a4b52', 'Pourpre'], ['#d9a0a4', 'Rose'], ['#f1ece0', 'Blanc']], double: true },
  lumiere: { nom: 'Lumière', palette: [['#fff3d6', 'Blanc chaud'], ['#ffffff', 'Blanc neutre'], ['#dcecff', 'Blanc froid'], ['#ffd08a', 'Ambre'], ['#ffb48a', 'Corail'], ['#f3b6d0', 'Rose'], ['#b9c8ff', 'Bleu'], ['#bfe8c6', 'Vert'], ['#8f6bff', 'Violet'], ['#3b4dff', 'Bleu nuit'], ['#22c7e8', 'Turquoise'], ['#ff2f8e', 'Magenta'], ['#ff3b30', 'Rouge'], ['#ff7a2f', 'Orange'], ['#ffc42e', 'Jaune']], allume: true }
};
/** Choix proposés selon l'usage d'une partie du meuble. */
export const USAGES = {
  bois: ['bois', 'laque', 'rotin', 'metal'],
  structure: ['bois', 'laque', 'metal', 'rotin'],
  facade: ['bois', 'laque', 'ultramat', 'cannage', 'metal'],
  tissu: ['lin', 'boucle', 'velours', 'cuir'],
  plateau: ['bois', 'pierre', 'limestone', 'calcaire', 'marbre', 'terrazzo', 'beton', 'laque', 'metal', 'verre'],
  plan: ['bois', 'pierre', 'limestone', 'calcaire', 'marbre', 'terrazzo', 'beton', 'laque', 'metal'],
  metal: ['metal', 'laque', 'bois'],
  robinet: ['metal'],
  poignee: ['metal', 'laque', 'bois', 'ceramique'],
  fibre: ['jute', 'rotin', 'cannage', 'lin'],
  tapis: ['jute', 'boucle', 'lin'],
  abat: ['rotin', 'lin', 'papier', 'metal', 'laque', 'verre', 'terre'],
  pot: ['terre', 'ceramique', 'beton', 'jute', 'rotin'],
  ceramique: ['ceramique', 'pierre', 'terre', 'beton'],
  mural: ['zellige', 'ceramique', 'marbre', 'pierre', 'limestone', 'calcaire', 'parement', 'brique', 'beton', 'terrazzo', 'laque', 'bois', 'metal'],
  voile: ['verre', 'lin'],
  papier: ['papier'],
  menuiserie: ['laque', 'bois', 'metal'],
  porte: ['laque', 'bois', 'ultramat', 'metal'],
  panneau: ['laque', 'bois', 'ultramat', 'cannage', 'rotin', 'lin', 'velours', 'cuir', 'metal', 'miroir', 'verre'],
  marche: ['bois', 'laque', 'pierre', 'limestone', 'calcaire', 'marbre', 'terrazzo', 'beton', 'ceramique', 'terre'],
  tapismarche: ['boucle', 'jute', 'lin', 'velours'],
  electro: ['verrelaque', 'metal', 'laque'],
  objet: ['laque', 'bois', 'lin', 'metal'],
  feuillage: ['feuillage'],
  lumiere: ['lumiere'],
  miroir: ['miroir'],
  vitre: ['verre']
};

/* ---------- dessins ---------- */
function toile(l, h = l) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  return [c, c.getContext('2d')];
}
function alea(graine) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
const gris = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
function grain(g, l, h, n, force, r) {
  for (let i = 0; i < n; i += 1) {
    g.fillStyle = r() > 0.5 ? gris(255, force * r()) : gris(60, force * r());
    g.fillRect(r() * l, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}
function veines(g, x, y, l, h, r, n = 14) {
  g.save();
  g.beginPath();
  g.rect(x, y, l, h);
  g.clip();
  for (let i = 0; i < n; i += 1) {
    const yy = y + r() * h;
    g.strokeStyle = gris(90, 0.05 + r() * 0.13);
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath();
    g.moveTo(x, yy);
    g.bezierCurveTo(x + l * 0.3, yy + (r() - 0.5) * 12, x + l * 0.7, yy + (r() - 0.5) * 12, x + l, yy + (r() - 0.5) * 6);
    g.stroke();
  }
  g.restore();
}

const DESSINS = {
  bois() {
    const [c, g] = toile(512, 256);
    const r = alea(7);
    g.fillStyle = gris(243);
    g.fillRect(0, 0, 512, 256);
    // fil du bois horizontal, raccord aux bords
    for (let i = 0; i < 90; i += 1) {
      const y = r() * 256;
      const a = (r() - 0.5) * 14;
      g.strokeStyle = gris(90, 0.04 + r() * 0.13);
      g.lineWidth = 0.5 + r() * 2;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + a, 340, y - a, 512, y);
      g.stroke();
    }
    return c;
  },
  lin() {
    const [c, g] = toile(128);
    const r = alea(3);
    g.fillStyle = gris(238);
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) {
      g.fillStyle = gris(r() > 0.5 ? 255 : 150, 0.12 + r() * 0.12);
      g.fillRect(i, 0, 1, 128);
      g.fillStyle = gris(r() > 0.5 ? 255 : 150, 0.12 + r() * 0.12);
      g.fillRect(0, i, 128, 1);
    }
    return c;
  },
  boucle() {
    const [c, g] = toile(256);
    const r = alea(11);
    g.fillStyle = gris(225);
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i += 1) {
      const [x, y] = [r() * 256, r() * 256];
      for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
        g.strokeStyle = gris(i % 3 ? 255 : 130, 0.35);
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x + dx, y + dy, 4 + (i % 5), i, i + 4);
        g.stroke();
      }
    }
    return c;
  },
  cannage() {
    const [c, g] = toile(128);
    g.fillStyle = gris(120);
    g.fillRect(0, 0, 128, 128);
    g.lineCap = 'butt';
    const trait = (x0, y0, x1, y1, l, v) => {
      g.strokeStyle = gris(v);
      g.lineWidth = l;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    };
    for (let i = -1; i <= 4; i += 1) {
      const k = i * 32;
      trait(k + 10, 0, k + 10, 128, 5, 236);
      trait(k + 20, 0, k + 20, 128, 5, 246);
      trait(0, k + 10, 128, k + 10, 5, 240);
      trait(0, k + 20, 128, k + 20, 5, 250);
    }
    for (let i = -4; i <= 8; i += 1) {
      const k = i * 32;
      trait(k - 1, 0, k + 127, 128, 4, 225);
      trait(k - 1, 128, k + 127, 0, 4, 232);
    }
    return c;
  },
  rotin() {
    const [c, g] = toile(128);
    g.fillStyle = gris(140);
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        const px = x * 32 + (y % 2) * 16;
        for (const q of [px, px - 128]) {
          const d = g.createLinearGradient(0, y * 16, 0, y * 16 + 15);
          d.addColorStop(0, gris(190));
          d.addColorStop(0.4, gris(255));
          d.addColorStop(1, gris(165));
          g.fillStyle = d;
          g.beginPath();
          g.ellipse(q + 16, y * 16 + 8, 16.5, 7, 0, 0, 7);
          g.fill();
        }
      }
    }
    return c;
  },
  jute() {
    const [c, g] = toile(128);
    const r = alea(5);
    g.fillStyle = gris(150);
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        g.fillStyle = gris(200 + Math.floor(r() * 55));
        g.save();
        g.translate(x * 8 + 4, y * 8 + 4);
        g.rotate((x + y) % 2 ? 0.7 : -0.7);
        g.fillRect(-4.5, -2.2, 9, 4.4);
        g.restore();
      }
    }
    return c;
  },
  pierre() {
    const [c, g] = toile(256);
    const r = alea(17);
    g.fillStyle = gris(246);
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i += 1) {
      const y = r() * 256;
      g.strokeStyle = gris(r() > 0.5 ? 255 : 160, 0.16);
      g.lineWidth = 2 + r() * 9;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(80, y + 8, 170, y - 8, 256, y);
      g.stroke();
    }
    for (let i = 0; i < 130; i += 1) {
      g.fillStyle = gris(120, 0.25);
      g.beginPath();
      g.ellipse(r() * 256, r() * 256, 1 + r() * 4, 0.6 + r(), 0, 0, 7);
      g.fill();
    }
    return c;
  },
  marbre() {
    const [c, g] = toile(512);
    const r = alea(23);
    g.fillStyle = gris(250);
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i += 1) {
      const y = r() * 512;
      const d = 60 + r() * 120;
      for (const o of [-512, 0, 512]) {
        g.strokeStyle = gris(110, 0.05 + r() * 0.2);
        g.lineWidth = 0.7 + r() * 3.5;
        g.beginPath();
        g.moveTo(0, y + o);
        g.bezierCurveTo(130, y + o + d, 260, y + o - d * 0.6, 512, y + o);
        g.stroke();
      }
    }
    return c;
  },
  calcaire() {
    // pierre nuagée : grain serré et bandes en biais, qui se répètent sans raccord
    const T = 512;
    const [c, g] = toile(T);
    const r = alea(53);
    g.fillStyle = gris(203);
    g.fillRect(0, 0, T, T);
    g.lineCap = 'round';
    const w = (Math.PI * 2) / T;
    for (let i = 0; i < 13000; i += 1) {
      const [x, y] = [r() * T, r() * T];
      const bande = Math.sin(w * (2 * x + 2 * y) + 1.6 * Math.sin(w * (x - 2 * y))) * 0.6 + Math.sin(w * (5 * x + 4 * y) + 2 * Math.sin(w * 3 * x)) * 0.4;
      const l = 2 + r() * 9;
      const a = -0.75 + (r() - 0.5) * 1.5;
      g.strokeStyle = gris(Math.max(120, Math.min(255, Math.floor(203 + bande * 34 + (r() - 0.5) * 64))), 0.16 + r() * 0.2);
      g.lineWidth = 1 + r() * 4;
      for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
        if (x + dx < -20 || x + dx > T + 20 || y + dy < -20 || y + dy > T + 20) continue;
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l);
        g.stroke();
      }
    }
    return c;
  },
  limestone() {
    // calcaire veiné : nuages gris, éclats clairs et fines fissures blanches ; le motif se répète sans raccord
    const T = 768;
    const [c, g] = toile(T);
    const r = alea(41);
    g.fillStyle = gris(203);
    g.fillRect(0, 0, T, T);
    const partout = (fn) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
    for (let i = 0; i < 120; i += 1) {
      const [x, y, t, v, q] = [r() * T, r() * T, 26 + r() * 90, r() > 0.5 ? 236 : 158, 0.1 + r() * 0.16];
      partout(() => {
        const d = g.createRadialGradient(x, y, 0, x, y, t);
        d.addColorStop(0, gris(v, q));
        d.addColorStop(1, gris(v, 0));
        g.fillStyle = d;
        g.fillRect(x - t, y - t, 2 * t, 2 * t);
      });
    }
    for (let i = 0; i < 46; i += 1) {
      const [x, y, t] = [r() * T, r() * T, 5 + r() * 20];
      const pts = Array.from({ length: 7 }, (_, k) => { const s = t * (0.5 + r() * 0.7); return [x + Math.cos(k * 0.9) * s * 1.5, y + Math.sin(k * 0.9) * s]; });
      g.fillStyle = gris(r() > 0.4 ? 240 : 160, 0.14 + r() * 0.2);
      partout(() => { g.beginPath(); for (const q of pts) g.lineTo(...q); g.fill(); });
    }
    const veine = (x, y, dir, n, l, ton, force) => {
      const pts = [[x, y]];
      let a = dir;
      for (let k = 0; k < n; k += 1) {
        a += (r() - 0.5) * 1.1 + (dir - a) * 0.25;
        const pas = 9 + r() * 17;
        x += Math.cos(a) * pas;
        y += Math.sin(a) * pas;
        pts.push([x, y]);
        if (l > 1 && r() > 0.8) veine(x, y, a + (r() > 0.5 ? 0.9 : -0.9), Math.ceil(n * 0.4), l * 0.55, ton, force * 0.85);
      }
      g.lineJoin = 'round';
      partout(() => {
        for (let k = 1; k < pts.length; k += 1) {
          g.strokeStyle = gris(ton, force * (0.55 + 0.45 * Math.sin(k * 1.7) ** 2));
          g.lineWidth = l * (0.55 + 0.6 * Math.sin(k * 0.9 + n) ** 2);
          g.beginPath();
          g.moveTo(...pts[k - 1]);
          g.lineTo(...pts[k]);
          g.stroke();
        }
      });
    };
    for (let i = 0; i < 26; i += 1) veine(r() * T, r() * T, r() * 6.3, 10 + Math.floor(r() * 12), 0.8, 130, 0.3);
    for (let i = 0; i < 20; i += 1) veine(r() * T, r() * T, 0.35 + r() * 0.9 + (r() > 0.65 ? 1.5 : 0), 12 + Math.floor(r() * 16), 1.3 + r() * 2.4, 255, 0.8);
    return c;
  },
  terrazzo() {
    const [c, g] = toile(256);
    const r = alea(29);
    g.fillStyle = gris(248);
    g.fillRect(0, 0, 256, 256);
    const tons = ['#c98a63', '#8f8a80', '#d8c2a2', '#6f7a6d', '#b9b2a6', '#ffffff'];
    for (let i = 0; i < 260; i += 1) {
      g.fillStyle = tons[Math.floor(r() * tons.length)];
      const [x, y, t, a] = [r() * 256, r() * 256, 1.5 + r() * 5, r() * 6];
      for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
        g.beginPath();
        for (let k = 0; k < 5; k += 1) {
          const q = a + k * 1.256;
          const s = t * (0.7 + ((k * 7) % 5) / 8);
          g.lineTo(x + dx + Math.cos(q) * s, y + dy + Math.sin(q) * s);
        }
        g.fill();
      }
    }
    return c;
  },
  beton() {
    const [c, g] = toile(256);
    const r = alea(31);
    g.fillStyle = gris(240);
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i += 1) {
      const [x, y, t] = [r() * 256, r() * 256, 20 + r() * 50];
      const v = r() > 0.5 ? 255 : 170;
      for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
        const d = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, t);
        d.addColorStop(0, gris(v, 0.14));
        d.addColorStop(1, gris(v, 0));
        g.fillStyle = d;
        g.fillRect(x + dx - t, y + dy - t, 2 * t, 2 * t);
      }
    }
    grain(g, 256, 256, 1500, 0.1, r);
    return c;
  },
  parement() {
    const [c, g] = toile(512);
    const r = alea(43);
    g.fillStyle = gris(120);
    g.fillRect(0, 0, 512, 512);
    let y = 0;
    const rangs = [38, 52, 30, 46, 40, 56, 34, 48, 44, 36, 50, 38];
    for (const h of rangs) {
      const depart = r() * 90;
      let x = -depart;
      const l0 = [];
      while (x < 512 - depart - 40) { const l = 60 + r() * 110; l0.push(l); x += l; }
      l0.push(Math.max(20, 512 - depart - x));
      x = -depart;
      for (const l of l0) {
        const v = 200 + r() * 52;
        const d = g.createLinearGradient(0, y, 0, y + h);
        d.addColorStop(0, gris(Math.min(255, v + 10)));
        d.addColorStop(0.75, gris(v));
        d.addColorStop(1, gris(v - 34));
        const taches = [r() * l, r() * h, r() * l, r() * h];
        for (const q of [x, x + 512]) {
          g.fillStyle = d;
          g.beginPath();
          g.roundRect(q + 1.5, y + 1.5, l - 3, h - 3, 5);
          g.fill();
          g.fillStyle = gris(90, 0.1);
          g.beginPath();
          g.ellipse(q + taches[0], y + taches[1], 12, 5, 0.3, 0, 7);
          g.ellipse(q + taches[2], y + taches[3], 8, 4, -0.4, 0, 7);
          g.fill();
        }
        x += l;
      }
      y += h;
    }
    grain(g, 512, 512, 5000, 0.14, r);
    return c;
  },
  brique() {
    const [c, g] = toile(512);
    const r = alea(47);
    g.fillStyle = gris(228);
    g.fillRect(0, 0, 512, 512);
    const [w, h] = [128, 42.667];
    for (let j = 0; j < 12; j += 1) for (let i = 0; i < 4; i += 1) {
      const v = 165 + r() * 75;
      const x = i * w + (j % 2) * (w / 2);
      for (const q of [x, x - 512]) {
        g.fillStyle = gris(v);
        g.fillRect(q + 3, j * h + 3, w - 6, h - 6);
        g.fillStyle = gris(255, 0.12);
        g.fillRect(q + 3, j * h + 3, w - 6, 3);
        g.fillStyle = gris(0, 0.12);
        g.fillRect(q + 3, j * h + h - 7, w - 6, 4);
      }
    }
    grain(g, 512, 512, 6000, 0.16, r);
    return c;
  },
  zellige() {
    const [c, g] = toile(256);
    const r = alea(37);
    g.fillStyle = gris(205);
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        const v = 215 + r() * 40;
        const d = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64);
        d.addColorStop(0, gris(Math.min(255, v + 14)));
        d.addColorStop(1, gris(v - 14));
        g.fillStyle = d;
        g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
      }
    }
    return c;
  }
};

/* ---------- revêtements des murs et des sols ---------- */
const MURS_MOTIFS = {
  peinture: { nom: 'Peinture', motifs: { mate: 'Mate', chaux: 'Effet chaux' }, c: '#f7f3ec' },
  papier: { nom: 'Papier peint', motifs: { rayures: 'Rayures', feuillage: 'Feuillage', arches: 'Arches', gouttes: 'Gouttes', lignes: 'Lignes fines' }, c: '#efe6d8', c2: '#c8744a' },
  lambris: { nom: 'Lambris', motifs: { planches: 'Planches', tasseaux: 'Tasseaux', soubassement: 'Soubassement' }, c: '#e3c9a3', c2: '#f7f3ec' },
  carrelage: { nom: 'Carrelage', motifs: { metro: 'Métro', carre: 'Carré', zellige: 'Zellige', grand: 'Grand format', hexagone: 'Hexagone', ciment: 'Carreau de ciment', ecailles: 'Écailles' }, c: '#efe6d8', c2: '#c8744a' },
  mineral: { nom: 'Pierre et brique', motifs: { parement: 'Parement', brique: 'Brique', travertin: 'Travertin', beton: 'Béton' }, c: '#d8c7ad' }
};
const SOLS_MOTIFS = {
  parquet: { nom: 'Parquet', motifs: { lames: 'Lames', chevron: 'Point de Hongrie', batons: 'Bâtons rompus', damier: 'Damier' }, c: '#cfa878' },
  carrelage: { nom: 'Carrelage', motifs: { grand: 'Grand format', carre: 'Carré', hexagone: 'Hexagone', tomette: 'Tomette', ciment: 'Carreau de ciment', rosace: 'Rosace', damier: 'Damier' }, c: '#e3d3bd', c2: '#a94f2c' },
  beton: { nom: 'Béton', motifs: { cire: 'Ciré', brut: 'Brut' }, c: '#b9b5ae' },
  moquette: { nom: 'Moquette', motifs: { rase: 'Rase', boucle: 'Bouclée', chine: 'Chinée' }, c: '#cdb597' }
};
export const REVETEMENTS = { mur: MURS_MOTIFS, sol: SOLS_MOTIFS };
/** Motifs qui utilisent une deuxième couleur. */
const DEUX_COULEURS = new Set(['rayures', 'feuillage', 'arches', 'gouttes', 'lignes', 'soubassement', 'ciment', 'rosace']);
export function bicolore(t, motif) {
  return DEUX_COULEURS.has(motif) || (t === 'carrelage' && motif === 'damier');
}
export const PALETTE_BOIS = BOIS;

/** Taille d'origine d'un carreau, en mètres : [largeur, hauteur]. */
const CARREAUX = {
  mur: { metro: [0.2, 0.1], carre: [0.1, 0.1], zellige: [0.1, 0.1], grand: [1.2, 0.6], hexagone: [0.19, 0.22], ciment: [0.2, 0.2], ecailles: [0.14, 0.14] },
  sol: { grand: [0.6, 0.6], carre: [0.3, 0.3], hexagone: [0.19, 0.22], tomette: [0.173, 0.2], ciment: [0.2, 0.2], rosace: [0.2, 0.2], damier: [0.3, 0.3] }
};
/** Taille d'un carreau du revêtement, ou null s'il n'est pas fait de carreaux. */
export function tailleCarreau(quoi, f) {
  const base = f.t === 'carrelage' ? CARREAUX[quoi][f.motif] : (f.t === 'parquet' && f.motif === 'damier' ? [0.45, 0.45] : null);
  if (!base) return null;
  const k = f.k ? f.k / base[0] : 1;
  return [base[0] * k, base[1] * k];
}
const echelle = (quoi, f) => {
  const t = f.k && tailleCarreau(quoi, { ...f, k: 0 });
  return t ? f.k / t[0] : 1;
};

function hexa(g, l, h, cote, fond, joint, r) {
  const w = Math.sqrt(3) * cote;
  g.fillStyle = joint;
  g.fillRect(0, 0, l, h);
  for (let j = -1; j * 1.5 * cote < h + cote * 2; j += 1) {
    for (let i = -1; i * w < l + w; i += 1) {
      const cx = i * w + (j % 2 ? w / 2 : 0);
      const cy = j * 1.5 * cote;
      const v = r ? r(((i % Math.round(l / w)) + 9) * 13 + ((j % Math.round(h / (1.5 * cote))) + 9) * 7) : 0;
      g.fillStyle = fond;
      g.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        g.lineTo(cx + Math.cos(a) * (cote - 1.4), cy + Math.sin(a) * (cote - 1.4));
      }
      g.fill();
      if (v) { g.fillStyle = gris(v > 0.5 ? 255 : 0, 0.05); g.fill(); }
    }
  }
}
function carreaux(g, l, h, nx, ny, c, joint, decale = 0, force = 0.05) {
  const r = alea(nx * 31 + ny);
  g.fillStyle = joint;
  g.fillRect(0, 0, l, h);
  const w = l / nx;
  const k = h / ny;
  for (let j = 0; j < ny; j += 1) {
    for (let i = 0; i < nx; i += 1) {
      const x = i * w + (j % 2) * decale * w;
      const v = r();
      for (const q of [x, x - l]) {
        g.fillStyle = c;
        g.fillRect(q + 1.2, j * k + 1.2, w - 2.4, k - 2.4);
        g.fillStyle = gris(v > 0.5 ? 255 : 0, force * Math.abs(v - 0.5) * 2);
        g.fillRect(q + 1.2, j * k + 1.2, w - 2.4, k - 2.4);
      }
    }
  }
}
function motifCiment(g, t, c, c2, rosace) {
  g.fillStyle = c;
  g.fillRect(0, 0, t, t);
  g.fillStyle = c2;
  g.strokeStyle = c2;
  const m = t / 2;
  g.lineWidth = t * 0.035;
  for (const [x, y] of [[0, 0], [t, 0], [0, t], [t, t]]) {
    g.beginPath();
    g.arc(x, y, t * 0.3, 0, 7);
    g.stroke();
    g.beginPath();
    g.arc(x, y, t * 0.12, 0, 7);
    g.fill();
  }
  const n = rosace ? 8 : 4;
  for (let i = 0; i < n; i += 1) {
    g.save();
    g.translate(m, m);
    g.rotate((i * Math.PI * 2) / n);
    g.beginPath();
    g.moveTo(0, -t * 0.05);
    g.quadraticCurveTo(t * (rosace ? 0.09 : 0.15), -t * 0.2, 0, -t * (rosace ? 0.33 : 0.4));
    g.quadraticCurveTo(-t * (rosace ? 0.09 : 0.15), -t * 0.2, 0, -t * 0.05);
    g.fill();
    g.restore();
  }
  g.fillStyle = c;
  g.beginPath();
  g.arc(m, m, t * 0.045, 0, 7);
  g.fill();
  g.strokeStyle = gris(0, 0.14);
  g.lineWidth = 1.5;
  g.strokeRect(0, 0, t, t);
}
function lame(g, x, y, l, h, c, r, sens = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(sens);
  g.fillStyle = c;
  g.fillRect(0, 0, l, h);
  const v = r();
  g.fillStyle = gris(v > 0.5 ? 255 : 40, Math.abs(v - 0.5) * 0.22);
  g.fillRect(0, 0, l, h);
  veines(g, 0, 0, l, h, r, 5);
  g.strokeStyle = gris(40, 0.32);
  g.lineWidth = 1.2;
  g.strokeRect(0, 0, l, h);
  g.restore();
}

/** Renvoie [canvas, largeur couverte, hauteur couverte] ou null pour un aplat. */
function dessinerRevetement(quoi, t, motif, c, c2) {
  const r = alea(41);
  if (quoi === 'mur' && t === 'peinture') return motif === 'chaux' ? [DESSINS.beton(), 2.2, 2.2, true] : null;
  if (t === 'papier') {
    const [k, g] = toile(256);
    g.fillStyle = c;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = c2;
    g.strokeStyle = c2;
    if (motif === 'rayures') {
      for (let i = 0; i < 4; i += 1) g.fillRect(i * 64, 0, 26, 256);
      return [k, 0.4, 0.4];
    }
    if (motif === 'lignes') {
      g.lineWidth = 2;
      for (let i = 0; i < 8; i += 1) { g.beginPath(); g.moveTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16, 256); g.stroke(); }
      return [k, 0.3, 0.3];
    }
    if (motif === 'gouttes') {
      for (let j = 0; j < 4; j += 1) {
        for (let i = 0; i < 4; i += 1) {
          const x = i * 64 + 16 + (j % 2) * 32;
          const y = j * 64 + 32;
          g.beginPath();
          g.moveTo(x, y - 14);
          g.quadraticCurveTo(x + 13, y + 8, x, y + 10);
          g.quadraticCurveTo(x - 13, y + 8, x, y - 14);
          g.fill();
        }
      }
      return [k, 0.36, 0.36];
    }
    if (motif === 'arches') {
      g.lineWidth = 6;
      for (let j = 0; j < 2; j += 1) {
        for (let i = -1; i < 3; i += 1) {
          const x = i * 128 + 64 + (j % 2) * 64;
          const y = j * 128 + 118;
          for (const a of [54, 38, 22]) {
            g.beginPath();
            g.moveTo(x - a, y);
            g.lineTo(x - a, y - 46);
            g.arc(x, y - 46, a, Math.PI, 0);
            g.lineTo(x + a, y);
            g.stroke();
          }
        }
      }
      return [k, 0.5, 0.5];
    }
    // feuillage : tiges et feuilles, raccord vertical
    for (const [x, s] of [[64, 1], [192, -1]]) {
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 14 * s, 85, x - 14 * s, 170, x, 256);
      g.stroke();
      for (let i = 0; i < 8; i += 1) {
        const y = i * 32 + (s > 0 ? 8 : 24);
        for (const d of [-1, 1]) {
          for (const o of [0, -256, 256]) {
            g.save();
            g.translate(x + Math.sin((y / 256) * Math.PI * 2) * 7 * s, y + o);
            g.rotate(d * 0.95);
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(d * 15, -20, 0, -46);
            g.quadraticCurveTo(-d * 7, -22, 0, 0);
            g.fill();
            g.restore();
          }
        }
      }
    }
    return [k, 0.62, 0.62];
  }
  if (t === 'lambris') {
    if (motif === 'soubassement') {
      // un seul motif sur 3 m de haut : boiserie en bas, peinture au-dessus
      const [k, g] = toile(128, 512);
      const m = (v) => 512 - (v * 512) / 3;
      g.fillStyle = c2;
      g.fillRect(0, 0, 128, 512);
      g.fillStyle = c;
      g.fillRect(0, m(1.02), 128, 512);
      g.fillStyle = gris(255, 0.35);
      g.fillRect(0, m(1.05), 128, 4);
      g.fillStyle = gris(0, 0.28);
      g.fillRect(0, m(1.0), 128, 2);
      for (let i = 0; i < 4; i += 1) {
        g.fillStyle = gris(0, 0.24);
        g.fillRect(i * 32, m(1.0), 1.6, 200);
        g.fillStyle = gris(255, 0.25);
        g.fillRect(i * 32 + 2, m(1.0), 1.4, 200);
      }
      return [k, 0.4, 3];
    }
    const [k, g] = toile(256);
    if (motif === 'tasseaux') {
      g.fillStyle = '#2b2723';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i += 1) {
        const d = g.createLinearGradient(i * 32, 0, i * 32 + 22, 0);
        d.addColorStop(0, gris(255, 0.18));
        d.addColorStop(0.5, gris(255, 0));
        d.addColorStop(1, gris(0, 0.22));
        g.fillStyle = c;
        g.fillRect(i * 32 + 2, 0, 21, 256);
        g.fillStyle = d;
        g.fillRect(i * 32 + 2, 0, 21, 256);
      }
      return [k, 0.32, 0.32];
    }
    for (let i = 0; i < 4; i += 1) {
      g.save();
      g.translate(i * 64, 256);
      g.rotate(-Math.PI / 2);
      g.fillStyle = c;
      g.fillRect(0, 0, 256, 64);
      const v = r();
      g.fillStyle = gris(v > 0.5 ? 255 : 40, Math.abs(v - 0.5) * 0.12);
      g.fillRect(0, 0, 256, 64);
      for (let q = 0; q < 6; q += 1) {
        const y = 6 + r() * 52;
        g.strokeStyle = gris(80, 0.07 + r() * 0.08);
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(85, y + 5, 170, y - 5, 256, y);
        g.stroke();
      }
      g.fillStyle = gris(30, 0.4);
      g.fillRect(0, 0, 256, 2.5);
      g.restore();
    }
    return [k, 0.5, 1];
  }
  if (t === 'mineral') {
    const taille = { parement: 1.2, brique: 0.88, travertin: 1.4, beton: 1.8 }[motif];
    return [DESSINS[motif === 'travertin' ? 'pierre' : motif](), taille, taille, true];
  }
  if (t === 'carrelage') {
    const joint = '#cfc8bc';
    if (motif === 'ecailles') {
      // chaque rang recouvre celui du dessous ; raccord tous les deux rangs
      const [k, g] = toile(256);
      g.fillStyle = c;
      g.fillRect(0, 0, 256, 256);
      for (let j = 5; j >= -2; j -= 1) for (let i = -1; i < 3; i += 1) {
        const [x, y] = [i * 128 + 64 + (((j % 2) + 2) % 2) * 64, j * 64];
        const v = alea((((i + (((j % 2) + 2) % 2 ? 1 : 0)) % 2) + 2) * 7 + (((j % 4) + 4) % 4) * 31 + 3)();
        g.beginPath();
        g.arc(x, y, 63, 0, Math.PI);
        g.lineTo(x - 63, y - 64);
        g.lineTo(x + 63, y - 64);
        g.closePath();
        g.fillStyle = c;
        g.fill();
        g.fillStyle = gris(v > 0.5 ? 255 : 0, Math.abs(v - 0.5) * 0.16);
        g.fill();
        g.strokeStyle = 'rgba(120,108,92,.5)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(x, y, 63, 0, Math.PI);
        g.stroke();
      }
      return [k, 0.28, 0.28];
    }
    if (motif === 'ciment' || motif === 'rosace') {
      const [k, g] = toile(256);
      motifCiment(g, 256, c, c2, motif === 'rosace');
      return [k, 0.2, 0.2];
    }
    if (motif === 'metro') { const [k, g] = toile(256); carreaux(g, 256, 256, 2, 4, c, joint, 0.5, 0.09); return [k, 0.4, 0.4]; }
    if (motif === 'zellige') { const [k, g] = toile(256); carreaux(g, 256, 256, 4, 4, c, joint, 0, 0.15); return [k, 0.4, 0.4]; }
    if (motif === 'hexagone' || motif === 'tomette') {
      const cote = 32;
      const w = Math.round(Math.sqrt(3) * cote * 4);
      const [k, g] = toile(w, cote * 6);
      hexa(g, w, cote * 6, cote, c, motif === 'tomette' ? '#d8c6b2' : joint, (n) => ((n * 37) % 100) / 100);
      const m = motif === 'tomette' ? 0.1 : 0.11;
      return [k, Math.sqrt(3) * m * 4, m * 6];
    }
    if (motif === 'damier') {
      const [k, g] = toile(256);
      g.fillStyle = c;
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = c2;
      g.fillRect(0, 0, 128, 128);
      g.fillRect(128, 128, 128, 128);
      g.strokeStyle = gris(0, 0.2);
      g.strokeRect(0, 0, 128, 128);
      g.strokeRect(128, 128, 128, 128);
      return [k, 0.6, 0.6];
    }
    if (motif === 'grand') {
      const [k, g] = toile(512);
      if (quoi === 'mur') carreaux(g, 512, 512, 1, 2, c, joint, 0, 0.05);
      else carreaux(g, 512, 512, 2, 2, c, joint, 0, 0.06);
      grain(g, 512, 512, 900, 0.05, r);
      return [k, 1.2, 1.2];
    }
    const [k, g] = toile(256);
    carreaux(g, 256, 256, 4, 4, c, joint, 0, 0.09);
    return quoi === 'mur' ? [k, 0.4, 0.4] : [k, 1.2, 1.2];
  }
  if (t === 'parquet') {
    if (motif === 'chevron') {
      const [k, g] = toile(512);
      for (const cote of [0, 1]) {
        g.save();
        g.beginPath();
        g.rect(cote * 256, 0, 256, 512);
        g.clip();
        const q = alea(53 + cote);
        for (let i = -5; i < 9; i += 1) {
          const v = alea(((i + 8) % 8) * 17 + 3 + cote);
          const y = i * 64;
          g.save();
          g.beginPath();
          const [x0, x1] = [cote * 256, cote * 256 + 256];
          const [y0, y1] = cote ? [y + 256, y] : [y, y + 256];
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
          g.lineTo(x1, y1 + 64);
          g.lineTo(x0, y0 + 64);
          g.closePath();
          g.fillStyle = c;
          g.fill();
          const u = v();
          g.fillStyle = gris(u > 0.5 ? 255 : 40, Math.abs(u - 0.5) * 0.22);
          g.fill();
          g.clip();
          for (let n = 0; n < 5; n += 1) {
            const d = v() * 64;
            g.strokeStyle = gris(80, 0.06 + q() * 0.1);
            g.beginPath();
            g.moveTo(x0, y0 + d);
            g.lineTo(x1, y1 + d);
            g.stroke();
          }
          g.restore();
          g.strokeStyle = gris(40, 0.34);
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
          g.stroke();
        }
        g.restore();
        g.fillStyle = gris(40, 0.34);
        g.fillRect(cote * 256, 0, 1.4, 512);
      }
      return [k, 0.9, 0.9];
    }
    if (motif === 'batons') {
      // lames 1 x 4 en escalier ; le motif se répète tous les 8 carrés
      const [k, g] = toile(512);
      const u = 64;
      for (let i = -8; i < 8; i += 1) {
        const germe = ((i % 8) + 8) % 8;
        for (let n = -1; n < 3; n += 1) {
          lame(g, (i + 8 * n) * u, i * u, 4 * u, u, c, alea(germe * 29 + 5));
          lame(g, (i + 8 * n) * u, i * u, 4 * u, u, c, alea(germe * 31 + 11), Math.PI / 2);
        }
      }
      return [k, 0.8, 0.8];
    }
    if (motif === 'damier') {
      const [k, g] = toile(512);
      for (let j = 0; j < 2; j += 1) {
        for (let i = 0; i < 2; i += 1) {
          for (let n = 0; n < 4; n += 1) {
            if ((i + j) % 2) lame(g, i * 256, j * 256 + n * 64, 256, 64, c, r);
            else {
              g.save();
              g.translate(i * 256 + (n + 1) * 64, j * 256);
              g.rotate(Math.PI / 2);
              lame(g, 0, 0, 256, 64, c, r);
              g.restore();
            }
          }
        }
      }
      return [k, 0.9, 0.9];
    }
    const [k, g] = toile(1024, 512);
    for (let j = 0; j < 6; j += 1) {
      const d = [0, 420, 190, 640, 310, 800][j];
      const s = [600, 424];
      let x = d - 1024;
      const germes = [71 + j * 3, 95 + j * 5];
      for (let n = 0; n < 4; n += 1) {
        lame(g, x, j * (512 / 6), s[n % 2], 512 / 6, c, alea(germes[n % 2]));
        x += s[n % 2];
      }
    }
    return [k, 2, 1];
  }
  if (t === 'beton') return [DESSINS.beton(), motif === 'brut' ? 1.4 : 3, motif === 'brut' ? 1.4 : 3, true];
  if (t === 'moquette') {
    if (motif === 'boucle') return [DESSINS.boucle(), 0.35, 0.35, true];
    if (motif === 'rase') return [DESSINS.lin(), 0.2, 0.2, true];
    const [k, g] = toile(256);
    g.fillStyle = gris(235);
    g.fillRect(0, 0, 256, 256);
    grain(g, 256, 256, 14000, 0.5, r);
    return [k, 0.5, 0.5, true];
  }
  return null;
}

/* ---------- cache ---------- */
const textures = new Map();
const materiaux = new Map();
let reflets = null;

function texture(cle, canvas, l, h) {
  let t = textures.get(cle);
  if (!t) {
    t = new THREE.CanvasTexture(canvas());
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / l, 1 / h);
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    textures.set(cle, t);
  }
  return t;
}

/** Matériau d'une partie de meuble : { m: matière, c: couleur }. */
export function matiere(choix) {
  const def = MATIERES[choix.m] || MATIERES.laque;
  const cle = `m/${choix.m}/${choix.c}`;
  let mat = materiaux.get(cle);
  if (mat) return mat;
  if (def.allume) {
    mat = new THREE.MeshBasicMaterial({ color: choix.c });
    materiaux.set(cle, mat);
    return mat;
  }
  const options = { color: def.clair ? new THREE.Color(choix.c).multiplyScalar(def.clair) : choix.c };
  if (def.double) options.side = THREE.DoubleSide;
  if (def.dessin) options.map = texture(`d/${def.dessin}/${def.taille}`, DESSINS[def.dessin], def.taille, def.dessin === 'bois' ? def.taille / 2 : def.taille);
  if (def.transparent) Object.assign(options, { transparent: true, opacity: def.transparent, depthWrite: false, side: THREE.DoubleSide });
  if (def.reflet || def.brillant) {
    Object.assign(options, { envMap: reflets, reflectivity: def.reflet || def.brillant, combine: choix.m === 'metal' ? THREE.MultiplyOperation : (def.reflet ? THREE.MixOperation : THREE.AddOperation) });
    if (def.brillant) options.reflectivity = def.brillant * 0.3;
    if (choix.m === 'metal') options.reflectivity = 0.6;
  }
  mat = new THREE.MeshLambertMaterial(options);
  materiaux.set(cle, mat);
  return mat;
}
const SPECIAUX = {
  halo: () => {
    const [c, g] = toile(4, 64);
    const d = g.createLinearGradient(0, 0, 0, 64);
    d.addColorStop(0, 'rgba(255,214,150,.62)');
    d.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 4, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  },
  joint: () => new THREE.MeshLambertMaterial({ color: '#6a6158' }),
  // intérieurs de meubles : visibles seulement quand ils sont ouverts
  'i-blanc': () => new THREE.MeshLambertMaterial({ color: '#f4f4f1' }),
  'i-gris': () => new THREE.MeshLambertMaterial({ color: '#9a9d9c' }),
  'i-noir': () => new THREE.MeshLambertMaterial({ color: '#1c1e1f' }),
  'i-fumee': () => new THREE.MeshLambertMaterial({ color: '#33373a' }),
  'i-inox': () => new THREE.MeshLambertMaterial({ color: '#c3c7c8', envMap: reflets, reflectivity: 0.5, combine: THREE.MultiplyOperation }),
  'i-verre': () => new THREE.MeshLambertMaterial({ color: '#dfeef0', transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }),
  'i-lueur': () => new THREE.MeshBasicMaterial({ color: '#fff3d6' }),
  'i-vert': () => new THREE.MeshLambertMaterial({ color: '#7f9a56' }),
  'i-rouge': () => new THREE.MeshLambertMaterial({ color: '#b9503a' }),
  'i-jaune': () => new THREE.MeshLambertMaterial({ color: '#dcb35c' }),
  'i-bleu': () => new THREE.MeshLambertMaterial({ color: '#5b7683' }),
  'i-lin': () => new THREE.MeshLambertMaterial({ color: '#d9c8ae' }),
  'i-bois': () => new THREE.MeshLambertMaterial({ color: '#b98f60' }),
  terreau: () => new THREE.MeshLambertMaterial({ color: '#4a382b' }),
  ecran: () => new THREE.MeshLambertMaterial({ color: '#15181a', envMap: reflets, reflectivity: 0.1 })
};
export function special(nom) {
  const cle = `s/${nom}`;
  let m = materiaux.get(cle);
  if (!m) {
    m = SPECIAUX[nom]();
    materiaux.set(cle, m);
  }
  return m;
}
export const estSpecial = (nom) => Object.hasOwn(SPECIAUX, nom);

/** Matériau d'un mur ou d'un sol : { t: type, motif, c, c2 }. */
export function revetement(quoi, f) {
  const c2 = bicolore(f.t, f.motif) ? f.c2 : '';
  const e = echelle(quoi, f);
  const cle = `r/${quoi}/${f.t}/${f.motif}/${f.c}/${c2}/${e.toFixed(4)}`;
  let mat = materiaux.get(cle);
  if (mat) return mat;
  const d = dessinerRevetement(quoi, f.t, f.motif, f.c, f.c2 || f.c);
  if (!d) mat = new THREE.MeshLambertMaterial({ color: f.c });
  else mat = new THREE.MeshLambertMaterial({ color: d[3] ? f.c : '#ffffff', map: texture(cle, () => d[0], d[1] * e, d[2] * e) });
  materiaux.set(cle, mat);
  return mat;
}
/** Petit aperçu d'un revêtement pour les boutons. */
export function apercuRevetement(quoi, f, taille = 88) {
  const [k, g] = toile(taille);
  const d = dessinerRevetement(quoi, f.t, f.motif, f.c, f.c2 || f.c);
  g.fillStyle = f.c;
  g.fillRect(0, 0, taille, taille);
  if (d) {
    const etendue = Math.min(quoi === 'sol' ? 0.9 : 0.6, Math.max(d[1], 0.4));
    const px = taille / etendue;
    if (d[3]) g.globalCompositeOperation = 'multiply';
    if (f.motif === 'soubassement') g.drawImage(d[0], 0, 240, 128, 200, 0, 0, taille, taille);
    else for (let y = 0; y < taille; y += d[2] * px) for (let x = 0; x < taille; x += d[1] * px) g.drawImage(d[0], x, y, d[1] * px + 0.5, d[2] * px + 0.5);
  }
  return k;
}

/** Libère les matières qui ne servent plus. */
export function purger(utilises) {
  if (materiaux.size < 140) return;
  for (const [cle, m] of materiaux) {
    if (cle.startsWith('s/') || utilises.has(m)) continue;
    if (cle.startsWith('r/') && m.map) { textures.delete(cle); m.map.dispose(); }
    m.dispose();
    materiaux.delete(cle);
  }
}

/** Nom lisible d'un choix, pour la liste des éléments. */
export function decrire(choix) {
  const def = MATIERES[choix.m];
  if (!def) return choix.c;
  const p = def.palette.find(([c]) => c === choix.c);
  return `${def.nom} ${p ? p[1].toLowerCase() : choix.c}`;
}
export function decrireRevetement(quoi, f) {
  const def = REVETEMENTS[quoi][f.t];
  const nom = (c) => {
    const p = [...NEUTRES, ...BOIS].find(([h]) => h === c);
    return p ? p[1].toLowerCase() : c;
  };
  const base = `${def.nom}, ${def.motifs[f.motif].toLowerCase()}, ${nom(f.c)}`;
  const t = tailleCarreau(quoi, f);
  const cm = (v) => Math.round(v * 100);
  return `${base}${bicolore(f.t, f.motif) ? ` et ${nom(f.c2)}` : ''}${t ? `, carreaux de ${cm(t[0])} × ${cm(t[1])} cm` : ''}`;
}

/** Décor flou réfléchi par les métaux et les miroirs. */
export function creerReflets() {
  const [c, g] = toile(256, 128);
  const d = g.createLinearGradient(0, 0, 0, 128);
  for (const [k, v] of [[0, '#fffdf8'], [0.42, '#f1e9dc'], [0.52, '#c4b49f'], [0.62, '#8c7b68'], [1, '#5e5246']]) d.addColorStop(k, v);
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,.9)';
  for (const [x, l] of [[30, 26], [120, 40], [205, 22]]) g.fillRect(x, 26, l, 32);
  g.fillStyle = 'rgba(80,66,54,.35)';
  for (const x of [80, 180, 240]) g.fillRect(x, 30, 12, 40);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  reflets = t;
}
