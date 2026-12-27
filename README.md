# Maison 3D

**[Ouvrir le site](https://jujusgrtn.github.io/maison-3D/)**

## Pourquoi ce site

Ma sœur rénove sa maison. Entre les murs à repeindre, les sols à changer et les meubles à choisir, c'est difficile d'imaginer le résultat à partir d'un plan et de quelques photos.

J'ai donc créé rapidement ce site, avec l'aide de Claude (Anthropic), pour qu'elle puisse se projeter : tester une couleur, poser un canapé, puis se promener dans la pièce pour voir ce que ça donne avant de se décider.

## Comment je l'ai construit

1. **Partir du réel.** Elle m'a donné un plan dessiné à la main, avec la surface de chaque pièce, et des photos de la maison. Ils ont servi à reconstruire les deux niveaux en 3D : murs, portes, fenêtres, escalier.
2. **Commencer par une maison vide.** Il fallait d'abord que les volumes soient justes. Les dimensions restent modifiables, parce que le plan de départ est approximatif.
3. **Suivre son style.** Elle m'a envoyé des images d'inspiration : tons crème et terracotta, bois clair, rotin, lin, laiton, plantes, puis son tableau d'idées. Les finitions et la sélection de meubles viennent de là.
4. **La laisser choisir.** Tout peut être changé, annulé et enregistré en plusieurs versions, pour comparer sans rien perdre.

## La maison du site est une démo

La maison qui s'affiche à l'ouverture est **inventée**. Elle sert à montrer l'app, et chacun peut l'essayer.

Les plans de la vraie maison sont dans un fichier à part, que ma sœur garde et importe elle-même. Ce fichier n'est ni dans ce dépôt, ni sur le site : avec le lien seul, personne ne peut voir sa maison. Une fois importée, elle reste enregistrée sur son appareil et n'est envoyée nulle part.

## Ce qu'on peut faire

- **Voir la maison** du dessus, en 3D ou en visite pièce par pièce, de jour ou le soir avec les lampes allumées.
- **Modifier le plan :** taille des pièces, hauteur sous plafond, portes et fenêtres.
- **Fermer les portes** d'un geste pour aménager une pièce, et choisir pour chacune son modèle, ses moulures, ses matières et son ouverture : battante, double, coulissante ou à galandage.
- **Choisir les finitions** de chaque pièce : peinture, papier peint, lambris, carrelage, parquet, béton, moquette, plinthes, portes, poignées, robinetterie, façades, poignées de placard et plans de travail. Les fenêtres peuvent être à battants, coulissantes ou à galandage, et s'ouvrir d'un geste. Une porte, une fenêtre ou la cheminée se règlent aussi en les touchant. La taille des carreaux se règle au centimètre. Dix ambiances toutes prêtes servent de point de départ.
- **Meubler** avec une sélection de plus de 480 modèles dans le style de ses inspirations, dont on peut changer la taille, la couleur et la matière. Ce ne sont pas des meubles de marque : on leur donne les dimensions de ceux repérés en magasin.
- **Placer précisément :** chaque meuble se tourne à l'angle voulu et se pose au sol, sur un autre meuble ou à une hauteur choisie, comme un lave-linge sur un socle. Des modèles d'angle se calent dans les coins.
- **Aménager les placards :** portes battantes, coulissantes ou pliantes, avec leur modèle, leur couleur et leurs poignées, et intérieurs au choix (penderie, étagères, tiroirs, chaussures). En visite, les portes des placards et des meubles s'ouvrent.
- **Régler la douche** (côté de la vitre, receveur) et **habiller l'escalier** (marches, contremarches, garde-corps, rampe, tapis, éclairage).
- **Équiper le garage** en atelier de bricolage : établis, panneaux à outils, rangements, machines, vélos, voiture.
- **Changer l'ambiance le soir :** des projecteurs colorés éclairent vraiment le mur, avec l'ombre des plantes et des meubles. Couleurs, taille du cercle et inclinaison se règlent.
- **Sélectionner facilement** chaque élément d'une pièce avec les calques : on peut aussi le masquer ou le bloquer.
- **Transformer la cheminée :** forme de la hotte, pierre, parement, brique, béton, couleurs, et cadres posés sur la poutre ou accrochés à la hotte.
- **Verrouiller un meuble** une fois sa place trouvée : il ne bouge plus.
- **Réorganiser une pièce :** une fois les meubles choisis, l'app propose plusieurs dispositions qui laissent les passages libres. On les essaie d'un doigt et on garde celle qu'on préfère.
- **Voir à travers un mur :** en 3D ou en visite, un mur touché devient transparent quelques secondes.
- **Garder une trace :** plusieurs versions, une image, la liste des éléments choisis et les surfaces de murs et de sols.
- **Visiter en vidéo :** l'app parcourt la maison toute seule, et la visite peut être enregistrée dans un fichier vidéo.

## Comment s'en servir

Le site est pensé pour l'iPad et utilisable au doigt. Il fonctionne aussi sur ordinateur.

1. Ouvrir le site. La maison de démo s'affiche.
2. Pour ouvrir une vraie maison, toucher le nom du projet en haut à gauche, puis **Importer un projet**, et choisir son fichier JSON.
3. Choisir une pièce, puis passer par les onglets **Finitions** et **Meubles**.
4. Toucher un meuble pour le sélectionner, le faire glisser pour le déplacer, tirer sur ses poignées pour changer sa taille. La petite barre sert à le tourner, le régler, le dupliquer ou le supprimer. Quand un élément est difficile à attraper, le bouton **Calques** donne la liste de tout ce que contient la pièce : on touche un nom pour le sélectionner, l'œil pour le masquer, le cadenas pour le bloquer.

| Vue | Gestes |
| --- | --- |
| Dessus | Un doigt pour déplacer la vue, deux pour zoomer |
| 3D | Un doigt pour tourner, deux pour zoomer et déplacer |
| Visite | Glisser pour regarder, toucher le sol ou utiliser la manette pour avancer, toucher une porte ou un tiroir pour l'ouvrir |

Sur iPad, **Partager > Sur l'écran d'accueil** permet de l'ouvrir en plein écran, comme une app.

Rien n'est synchronisé entre deux appareils, et le navigateur peut effacer les données d'un site longtemps inutilisé. Il vaut mieux utiliser **Exporter en JSON** de temps en temps.

## Côté technique

Site statique en HTML, CSS et JavaScript, sans serveur, sans compte, sans outil de suivi et sans étape de build. La 3D utilise [Three.js](https://threejs.org), inclus dans le projet. Les meubles et les motifs sont dessinés par le code, sans modèle ni image à télécharger.

Pour le lancer sur un ordinateur, utiliser l'extension Live Server de VS Code, ou :

```sh
python3 -m http.server 8000
```

puis ouvrir `http://localhost:8000`. Un double-clic sur `index.html` ne suffit pas.

```
index.html           la page
assets/css/          les styles
assets/js/           le code
  plan.js, scene.js          murs, ouvertures, escalier
  finitions.js, matieres.js  revêtements et matières
  catalogue.js, meubles.js,
  meubles-plus.js, meubles-angle.js,
  meubles-atelier.js         modèles et fabrication des meubles
  projections.js             images des projecteurs d'ambiance
  agencement.js              recherche de dispositions
  vue.js                     caméras, gestes, visite
  film.js                    parcours de la visite en vidéo
  ui.js, panneau-*.js        interface (plan, portes, finitions, escalier, meubles, calques, film, liste)
  demo.js                    maison fictive
assets/vendor/       Three.js
assets/fonts/        police Bricolage Grotesque
```

Les fichiers sont appelés avec un numéro de version (`?v=18`). Il change à chaque mise à jour du site, pour que le navigateur ne mélange pas anciens et nouveaux fichiers.

## Crédits

- [Three.js](https://threejs.org), licence MIT
- Bricolage Grotesque, licence OFL
