# Aménager ma maison

App web pour aménager une maison en 3D, pensée pour l'iPad et utilisable au doigt.
Site 100 % statique : pas de serveur, pas de clé API, pas d'étape de build.

## Ce que fait l'app

- **Plan :** dimensions des pièces, hauteur sous plafond, portes et fenêtres modifiables.
- **Finitions, pièce par pièce :** murs (peinture, papier peint, lambris, carrelage), sols (parquet, carrelage, béton, moquette), plafonds, plinthes, portes, poignées, fenêtres, interrupteurs, robinetterie, façades et plans de travail. Des ambiances prêtes servent de point de départ.
- **Meubles :** 255 modèles, avec dimensions, couleurs et matières modifiables.
- **Liste :** éléments choisis et surfaces utiles, à copier ou à exporter pour un tableur.
- **Projet :** annuler / rétablir, versions enregistrées, image, export et import en JSON.

## Utiliser l'app

| Vue | Gestes |
| --- | --- |
| Dessus | Toucher une pièce pour la choisir, tirer les poignées orange (onglet Plan) pour bouger un mur, pincer pour zoomer |
| 3D | Un doigt pour tourner, deux doigts pour zoomer et déplacer |
| Visite | Glisser pour regarder, toucher le sol ou utiliser la manette pour avancer, bouton lune pour l'ambiance du soir |

**Meubles :** choisis une pièce, puis touche une image du catalogue pour ajouter le meuble. Dans la maison, touche un meuble pour le choisir, puis glisse-le.
La petite barre permet de le tourner (un appui : quart de tour ; en glissant : angle libre), le régler, le dupliquer ou le supprimer.

Au clavier : flèches pour déplacer, Suppr pour supprimer, Ctrl/Cmd + Z pour annuler.

## Mettre en ligne avec GitHub Pages

1. Dépose tout le contenu de ce dossier à la racine du dépôt.
2. Dans **Settings > Pages**, choisis **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
3. Ouvre l'adresse indiquée sur l'iPad, puis **Partager > Sur l'écran d'accueil** pour l'avoir en plein écran.

L'app installée et l'onglet Safari n'ont pas forcément le même stockage : choisis l'un des deux et importe ton projet dedans.

## Tester sur un ordinateur

Un double-clic sur `index.html` ne suffit pas, car les navigateurs bloquent les modules JavaScript ouverts depuis un fichier.
Utilise l'extension Live Server de VS Code, ou :

```sh
python3 -m http.server 8000
```

puis ouvre `http://localhost:8000`.

## Vie privée

- La maison fournie dans le code (`assets/js/demo.js`) est fictive.
- Le vrai projet est un fichier `maison.json`, importé depuis l'app et ignoré par Git, comme le dossier `prive/`.
- Les données sont enregistrées dans IndexedDB, sur l'appareil. La règle `connect-src 'none'` de `index.html` interdit à l'app d'envoyer des requêtes de données.
- Aucun outil de suivi, aucune ressource chargée depuis un autre site.

Safari peut effacer les données d'un site longtemps inutilisé : exporte ton projet en JSON de temps en temps.

## Organisation

```
index.html                        page unique
manifest.webmanifest              installation sur l'écran d'accueil
assets/css/app.css                styles
assets/js/main.js                 démarrage et sauvegarde automatique
assets/js/etat.js                 projet ouvert, sélection, annuler / rétablir
assets/js/schema.js               contrôle des fichiers importés
assets/js/stockage.js             IndexedDB
assets/js/fichiers.js             téléchargements
assets/js/demo.js                 maison fictive

assets/js/plan.js                 géométrie : pièces, murs, ouvertures, escalier
assets/js/scene.js                construction de la maison en 3D
assets/js/finitions.js            choix proposés et ambiances
assets/js/matieres.js             matières et motifs, dessinés par le code

assets/js/catalogue.js            liste des modèles, dimensions et matières de départ
assets/js/meubles.js              fabrication des meubles en 3D
assets/js/atelier.js              formes de base et fusion par matière
assets/js/placement.js            aimantation aux murs et aux voisins, place libre
assets/js/mobilier.js             affichage des meubles
assets/js/vignettes.js            images du catalogue

assets/js/vue.js                  caméras, gestes, visite, éclairage, image
assets/js/ui.js                   barre, onglets, réglages du plan, fenêtre Projet
assets/js/champs.js               champs réutilisés par les panneaux
assets/js/panneau-finitions.js    onglet Finitions
assets/js/panneau-meubles.js      onglet Meubles et fiche d'un meuble
assets/js/panneau-liste.js        onglet Liste

assets/vendor/three/              Three.js r188 et OrbitControls, réunis en un fichier (licence MIT)
assets/fonts/                     Bricolage Grotesque (licence OFL)
```

Pour ajouter un modèle, il suffit souvent d'une ligne dans `catalogue.js` : une fabrique existante, des dimensions et des matières.

## Format d'un projet

Les murs sont posés sur des axes nommés (`axes.x`, `axes.y`, en mètres). Une pièce indique les axes qui la bordent.
Deux pièces qui partagent un axe partagent donc le même mur, y compris d'un niveau à l'autre.
