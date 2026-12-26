# Aménager ma maison

App web pour aménager une maison en 3D, pensée pour l'iPad et utilisable au doigt.
Site 100 % statique : pas de serveur, pas de clé API, pas d'étape de build.

## État du projet

- [x] Étape 1 : analyse du plan
- [x] Étape 2 : maison vide (murs, ouvertures, escalier, navigation, dimensions modifiables)
- [ ] Étape 3 : finitions, puis catalogue de meubles
- [ ] Étape 4 : tests complets

## Utiliser l'app

| Vue | Gestes |
| --- | --- |
| Dessus | Toucher une pièce pour la modifier, tirer les poignées orange pour bouger un mur, pincer pour zoomer |
| 3D | Un doigt pour tourner, deux doigts pour zoomer et déplacer |
| Visite | Glisser pour regarder, toucher le sol ou utiliser la manette pour avancer |

Une fois une pièce choisie en vue Dessus, touche une de ses portes ou fenêtres pour la régler.
Le menu Projet (en haut à gauche) sert à importer, exporter, enregistrer des versions et créer une image.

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
index.html               page unique
manifest.webmanifest     installation sur l'écran d'accueil
assets/css/app.css       styles
assets/js/main.js        démarrage et sauvegarde automatique
assets/js/etat.js        projet ouvert, sélection, annuler / rétablir
assets/js/plan.js        géométrie : pièces, murs, ouvertures, escalier
assets/js/scene.js       construction de la maison en 3D
assets/js/vue.js         caméras, gestes, visite, image
assets/js/ui.js          barre, panneau de réglages, fenêtre Projet
assets/js/schema.js      contrôle des fichiers importés
assets/js/stockage.js    IndexedDB
assets/js/demo.js        maison fictive
assets/vendor/three/     Three.js r188 et OrbitControls, réunis en un fichier (licence MIT)
assets/fonts/            Bricolage Grotesque (licence OFL)
```

## Format d'un projet

Les murs sont posés sur des axes nommés (`axes.x`, `axes.y`, en mètres). Une pièce indique les axes qui la bordent.
Deux pièces qui partagent un axe partagent donc le même mur, y compris d'un niveau à l'autre.
