# Pictogrammes de l'interface

Les fichiers de ce dossier viennent de **game-icons.net** (https://game-icons.net),
icônes de Lorc, Delapouite et des contributeurs du projet,
sous licence **CC BY 3.0** (https://creativecommons.org/licenses/by/3.0/).
Récupérées via le paquet npm `@iconify-json/game-icons` (v1.2.4), sans modification du dessin.

| Fichier | Icône d'origine | Emploi |
| --- | --- | --- |
| `couronne.svg` | crown | Alpha |
| `protege.svg` | shield | joueur protégé |
| `occupe.svg` | night-sleep | joueur occupé (Courtisane) |
| `marque.svg` | feather | marqué par l'Inquisiteur |
| `enrole.svg` | crossed-chains | enrôlé par le Sectaire |
| `charme.svg` | musical-notes | charmé par l'Envoûteur |
| `mort.svg` | dead-head | joueur mort |
| `bougie.svg` | candle-light | vote des morts, event des morts (voix contre) |
| `victime-morts.svg` | plain-dagger | event des morts : joueur à tuer |
| `parchemin.svg` | scroll-unfurled | nuit d'explication |
| `lune.svg` | moon | nuit |
| `soleil.svg` | sun | jour |
| `fin.svg` | checkered-flag | fin de partie |
| `main-levee.svg` | open-palm | vote à main levée |
| `voix-par-voix.svg` | pointing | vote voix par voix |
| `modifier.svg` | quill-ink | modifier la salle |
| `sur-mesure.svg` | hammer-nails | salle sur mesure |
| `scanner.svg` | photo-camera | scanner une salle |
| `oui.svg` | thumb-up | Instinct : un Spectre parmi les 3 |
| `non.svg` | cross-mark | Instinct : aucun Spectre |
| `annuler.svg` | anticlockwise-rotation | annuler la dernière action |
| `info.svg` | info | info secrète du MJ |
| `son-actif.svg` | speaker | son allumé (bouton pour couper le son) |
| `son-coupe.svg` | speaker-off | son coupé (bouton pour remettre le son) |
| `musique.svg` | lyre | choisir sa musique de fond |

Pour ajouter un pictogramme : choisir une icône sur game-icons.net, copier son SVG ici
(nom en français), l'ajouter au type `NomIcone` (`src/web/images.ts`), au cache de
`public/sw.js` et à ce tableau.
