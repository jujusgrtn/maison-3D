/* Maison de démonstration, entièrement fictive. */
const o = (id, piece, cote, pos, type, largeur, hauteur, allege, plus) => ({
  id, piece, cote, pos, type, largeur, hauteur, allege, gonds: 'debut', sens: 'piece', ...plus
});

export const DEMO = {
  format: 'amenagement-maison',
  version: 1,
  nom: 'Maison de démo',
  axes: {
    x: { ouest: 0, a: 3.4, b: 4.4, est: 8.6 },
    y: { nord: 0, palier: 1.3, repas: 3.2, bain: 4.3, sud: 6.5 }
  },
  niveaux: [
    {
      id: 'rdc',
      nom: 'RDC',
      hauteur: 2.5,
      pieces: [
        { id: 'cuisine', nom: 'Cuisine', type: 'cuisine', x: ['ouest', 'a'], y: ['nord', 'repas'] },
        { id: 'entree', nom: 'Entrée', type: 'entree', x: ['ouest', 'a'], y: ['repas', 'sud'] },
        { id: 'passage', nom: 'Passage', type: 'couloir', x: ['a', 'b'], y: ['nord', 'palier'] },
        { id: 'escalier-bas', nom: 'Escalier', type: 'escalier', x: ['a', 'b'], y: ['palier', 'sud'] },
        { id: 'sejour', nom: 'Séjour', type: 'salon', x: ['b', 'est'], y: ['nord', 'sud'] }
      ],
      ouvertures: [
        o('d1', 'entree', 'O', 1.6, 'entree', 0.9, 2.1, 0),
        o('d2', 'cuisine', 'S', 2.4, 'arche', 1.1, 2.2, 0),
        o('d3', 'cuisine', 'E', 0.6, 'passage', 0.9, 2.1, 0),
        o('d4', 'sejour', 'O', 0.6, 'passage', 0.9, 2.1, 0),
        o('d5', 'entree', 'E', 2.55, 'passage', 0.9, 2.1, 0),
        o('d6', 'cuisine', 'N', 1.6, 'fenetre', 1.4, 1.1, 1.05),
        o('d7', 'sejour', 'E', 2, 'portefenetre', 1.8, 2.15, 0),
        o('d8', 'sejour', 'S', 2, 'fenetre', 1.4, 1.25, 0.9)
      ],
      objets: [],
      meubles: []
    },
    {
      id: 'etage',
      nom: 'Étage',
      hauteur: 2.5,
      pieces: [
        { id: 'palier', nom: 'Palier', type: 'couloir', x: ['ouest', 'est'], y: ['nord', 'palier'] },
        { id: 'chambre-ouest', nom: 'Chambre ouest', type: 'chambre', x: ['ouest', 'a'], y: ['palier', 'sud'] },
        { id: 'escalier-haut', nom: 'Escalier', type: 'escalier', x: ['a', 'b'], y: ['palier', 'sud'] },
        { id: 'chambre-est', nom: 'Chambre est', type: 'chambre', x: ['b', 'est'], y: ['palier', 'bain'] },
        { id: 'bain', nom: 'Salle d\u2019eau', type: 'bain', x: ['b', 'est'], y: ['bain', 'sud'] }
      ],
      ouvertures: [
        o('e1', 'chambre-ouest', 'N', 2.4, 'porte', 0.8, 2.05, 0),
        o('e2', 'chambre-est', 'N', 0.8, 'porte', 0.8, 2.05, 0),
        o('e3', 'bain', 'N', 3.3, 'porte', 0.75, 2.05, 0),
        o('e4', 'escalier-haut', 'N', 0.45, 'passage', 0.86, 2.5, 0),
        o('e5', 'chambre-ouest', 'S', 1.6, 'fenetre', 1.4, 1.25, 0.9),
        o('e6', 'chambre-est', 'E', 1.4, 'fenetre', 1.2, 1.25, 0.9),
        o('e7', 'bain', 'E', 1, 'fenetre', 0.7, 0.8, 1.3),
        o('e8', 'palier', 'N', 3.8, 'fenetre', 1, 1.1, 1)
      ],
      objets: [],
      meubles: []
    }
  ],
  escaliers: [{ id: 'esc', bas: 'escalier-bas', haut: 'escalier-haut', sens: 'S', virage: null, fin: null }]
};
