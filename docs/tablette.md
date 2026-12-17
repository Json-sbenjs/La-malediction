# La tablette du MJ : iPad 8e génération

L'appli est réglée pour l'iPad du MJ : **iPad 8e génération** (2020, modèle MYL92NF/A, Wi-Fi 32 Go).

| | |
|---|---|
| Écran | 10,2", 2160 × 1620 pixels, 264 ppp |
| Zone CSS (×2) | **810 × 1080 pt** en portrait, **1080 × 810 pt** en paysage |
| Barre d'état | 20 pt en haut (iPad à bouton d'accueil). Appli installée : elle passe **par-dessus** la page |
| Safari (non installée) | environ 70 pt de moins en hauteur (barre d'état + onglets / adresse) |

Façon conseillée de jouer : **appli installée** (écran d'accueil), **en paysage**.

## Comment on teste

Le script `outils/mise-en-page-ipad.mjs` ouvre l'appli dans Chromium aux dimensions de l'iPad
(portrait et paysage, appli installée et Safari) et mesure, de 8 à 30 joueurs et pour les trois formes de salle :
taille de la salle et des sièges, chevauchements, bouton principal visible sans défiler, textes sous 14 px,
cibles tactiles sous 44 pt.

```bash
npm run dev
```

```bash
node outils/mise-en-page-ipad.mjs captures-ipad
```

Il faut Playwright et Chromium (`npm i --no-save playwright && npx playwright install chromium`).
Ça ne remplace pas un essai sur le vrai iPad (polices, barre d'état, Safari) : le faire à chaque gros changement d'écran.

## Premier réglage pour l'iPad 8 (13/12/2026)

Historique : pour la taille de la salle, la section suivante remplace ce tableau.

| Problème mesuré | Avant | Correction | Après |
|---|---|---|---|
| **Portrait** : le panneau passe sous la salle, le bouton Valider sort de l'écran | Valider à 1176–1274 pt pour 1080 visibles : il faut défiler à chaque étape | Sous 900 pt de large, l'illustration du rôle devient une vignette de **104 pt** à côté de son nom ; panneau à 16 pt de marge | Valider à 985–1052 pt : visible sans défiler |
| **Paysage** : salle petite, sièges trop étroits à 26 joueurs et plus | salle 644 × 483 pt, siège 40 pt de large à 30 joueurs | De 900 à 1199 pt de large : panneau de **320 pt** (au lieu de 380), écart de 16 pt, illustration de **200 pt** (au lieu de 240) | salle 712 × 534 pt, siège **44 pt** à 30 joueurs ; Valider visible même pendant l'explication |
| **Appli installée** : l'heure et la batterie recouvrent la barre du haut | marge du haut sans la barre d'état | Toutes les marges du haut ajoutent `env(safe-area-inset-top)` (jeton CSS `--haut-ecran`) | la barre du haut commence sous la barre d'état |
| **Paysage** : place perdue sous la salle (près de 180 pt vides en bas de l'écran) | salle au format 4:3, 712 × 534 pt | En paysage seulement (900 à 1199 pt de large) : l'écran de partie tient pile dans l'écran et **la salle descend jusqu'en bas** ; le panneau défile dans sa colonne s'il est trop long | salle **712 × 713 pt** (643 pt de haut dans Safari) |
| **Paysage, 16 joueurs et plus** : sièges bas, légende tassée | siège 53 × 42 (20 joueurs), 44 × 34 (30 joueurs), légende 11 px | La hauteur gagnée agrandit les sièges : légende en **12 px**, lignes moins collées | siège **53 × 49** (20 joueurs), **44 × 40** (30 joueurs) |

## La même salle sur tous les appareils, à l'échelle (13/12/2026)

Avant, la salle changeait de taille **et d'aspect** selon l'appareil et l'écran (sièges et textes de tailles différentes,
salle en 4:3 ou étirée) : une salle préparée sur PC ne se voyait pas comme sur la tablette.

Maintenant la salle est **dessinée une seule fois, à 712 × 713 pt** (jetons CSS `--salle-largeur` et `--salle-hauteur`) :
sa taille sur l'iPad 8 en paysage. Sur les autres écrans, elle est **agrandie ou réduite d'un bloc** (sièges, textes,
vignettes, pupitre) par `zoom: var(--echelle-salle)` dans `.salle`. Le plan a donc le même aspect sur PC et sur tablette,
seulement plus grand ou plus petit, et la même taille dans « Salle sur mesure », « Modifier la salle » et la partie.

L'échelle est calculée d'après l'écran par `echelleSalle` (`src/web/echelle-salle.ts`), au chargement et à chaque
changement de taille (rotation, fenêtre) :

| Écran | Règle | Salle (pt) | Siège 8 joueurs / 30 joueurs |
|---|---|---|---|
| iPad 8 paysage, appli installée | largeur libre à côté du panneau (1080 − 320 − 16 − 2 × 16) | **712 × 713** (échelle 1) | 89 × 81 / 44 × 40 |
| iPad 8 paysage, Safari | même règle : la hauteur ne réduit pas la salle | **712 × 713** (la page défile de 70 pt) | 89 × 81 / 44 × 40 |
| iPad 8 portrait | largeur de l'écran moins les marges (4 × 16) | 746 × 747 | 93 × 85 / 46 × 42 |
| iPad Pro 12,9" paysage (1366 × 1024) | la plus grande qui tient en largeur et en hauteur | 926 × 927 | 115 × 104 / 57 × 51 |
| PC 1920 × 1080 | idem | 982 × 983 | 122 × 110 / 61 × 54 |
| PC 1366 × 768 | idem | 670 × 671 | 84 × 74 / 41 × 36 |
| PC 1280 × 720 | idem | 622 × 623 | 78 × 69 / 38 × 34 |
| Téléphone (390 de large) | largeur de l'écran moins les marges | 326 × 327 | 41 × 37 / 20 × 19 |

Mise en page autour de la salle :
- **De 900 à 1199 pt de large** (iPad 8 en paysage) : panneau de 320 pt, écart de 16 pt, illustration de 200 pt.
- **1200 pt et plus** (PC, grands iPad) : panneau de 380 pt, écart de 24 pt, illustration de 240 pt ; salle et panneau centrés,
  marge du bas de 16 pt : la salle tient pile sous la barre du haut, sans faire défiler.
- **Moins de 900 pt** (portrait, téléphone) : le panneau passe sous la salle, à la même largeur.
- Le panneau reste à l'écran à côté de la salle (900 pt et plus) et défile dans sa colonne s'il est trop long.
- « Salle sur mesure » et « Modifier la salle » s'élargissent au-delà de 900 pt si la salle est plus grande (grand écran).
- Les mesures de la mise en page (panneau, écart, barre du haut de 65 pt, marges) sont reprises dans `echelle-salle.ts` :
  si l'une change dans `style.css`, la changer aussi là.
- Le glisser-déposer des sièges et du pupitre tombe juste à toutes les échelles : `versPlan` (`src/web/deplacement.ts`) part de la
  position du siège à la saisie et ajoute le trajet du doigt, rapporté à la taille affichée de la salle (`SALLE` × `--echelle-salle`).
  Il ne mesure pas la salle avec `getBoundingClientRect` : Safari sur iPad la mesure mal quand elle est zoomée (échelle ≠ 1,
  donc en portrait), et le siège partait tout en haut sans pouvoir redescendre.

Garde-fous : `tests/regles/taille-salle.test.ts` (le CSS garde 712 × 713 et l'échelle) et
`tests/regles/echelle-salle.test.ts` (échelle 1 sur l'iPad 8 en paysage, appli et Safari ; proportion inchangée ailleurs).

Il faut iPadOS 15.4 ou plus récent (unité `svh`) ; `zoom` est reconnu par Safari, Chrome, Edge et Firefox 126+.

## Reste à régler

- **Largeur des sièges à 26 joueurs et plus** (44 pt en paysage, 48 en portrait) : elle est limitée par les rangées
  horizontales (bas du U, haut et bas du rectangle), où les sièges se touchent déjà. Bien viser le centre du siège.
- **Coins du U à 30 joueurs** : en paysage, les sièges 9-10-11 et 20-21-22 se touchent de 2 pt (en portrait,
  le tour de table aussi : 5-6, 11-12, 20-21, 26-27). Ça vient des positions calculées par `disposer()`
  (`src/engine/generateur.ts`), pas de la taille de l'écran ; on peut les écarter à la main dans
  « Salle sur mesure » (appui long puis glisser).
- **Portrait** : la salle est plus haute qu'en 4:3 (747 pt), le panneau commence plus bas et le bouton Valider
  sort de l'écran : il faut faire défiler. Jouer en paysage (façon conseillée) évite ça.
- **iPad 8 en paysage** : la salle garde 712 × 713 même quand la hauteur manque ; la page défile d'environ 70 pt dans Safari
  et d'environ 20 pt dans l'appli installée (barre d'état, non simulée par Chromium) pour voir le bas de la salle.
