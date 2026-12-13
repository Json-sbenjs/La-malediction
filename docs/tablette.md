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

## Ce que le test a montré (13/12/2026) et les dimensions retenues

| Problème mesuré | Avant | Correction | Après |
|---|---|---|---|
| **Portrait** : le panneau passe sous la salle, le bouton Valider sort de l'écran | Valider à 1176–1274 pt pour 1080 visibles : il faut défiler à chaque étape | Sous 900 pt de large, l'illustration du rôle devient une vignette de **104 pt** à côté de son nom ; panneau à 16 pt de marge | Valider à 985–1052 pt : visible sans défiler |
| **Paysage** : salle petite, sièges trop étroits à 26 joueurs et plus | salle 644 × 483 pt, siège 40 pt de large à 30 joueurs | De 900 à 1199 pt de large : panneau de **320 pt** (au lieu de 380), écart de 16 pt, illustration de **200 pt** (au lieu de 240) | salle 712 × 534 pt, siège **44 pt** à 30 joueurs ; Valider visible même pendant l'explication |
| **Appli installée** : l'heure et la batterie recouvrent la barre du haut | marge du haut sans la barre d'état | Toutes les marges du haut ajoutent `env(safe-area-inset-top)` (jeton CSS `--haut-ecran`) | la barre du haut commence sous la barre d'état |
| **Paysage** : place perdue sous la salle (près de 180 pt vides en bas de l'écran) | salle au format 4:3, 712 × 534 pt | En paysage seulement (900 à 1199 pt de large) : l'écran de partie tient pile dans l'écran et **la salle descend jusqu'en bas** ; le panneau défile dans sa colonne s'il est trop long | salle **712 × 713 pt** (643 pt de haut dans Safari) |
| **Paysage, 16 joueurs et plus** : sièges bas, légende tassée | siège 53 × 42 (20 joueurs), 44 × 34 (30 joueurs), légende 11 px | La hauteur gagnée agrandit les sièges : légende en **12 px**, lignes moins collées | siège **53 × 49** (20 joueurs), **44 × 40** (30 joueurs) |

Au-delà de 1200 pt (PC, grands iPad), rien ne change : panneau de 380 pt, illustration de 240 pt, salle en 4:3.
Le portrait garde la salle en 4:3.

En paysage, la salle n'est plus en 4:3 : le plan s'étire en hauteur, et les sièges gardent leurs places relatives
(en % de la salle). « Salle sur mesure » et « Modifier la salle » montrent la salle **à la même taille que pendant la partie**
(712 × 713 pt dans l'appli installée, 712 × 643 dans Safari), avec les mêmes sièges : on place les sièges sur le plan
tel que le MJ le verra en jouant. La taille est calculée dans `style.css` à partir de l'écran (panneau de 320 pt,
barre du haut de 65 pt, marges de 16 pt) : si l'une de ces mesures change, changer aussi ce calcul.
Il faut iPadOS 15.4 ou plus récent (sélecteur `:has()` et unité `svh`).

Tailles des sièges sur l'iPad après correction (largeur × hauteur, en pt) :

| Joueurs | Portrait (salle 778 × 584) | Paysage (salle 712 × 713) |
|---|---|---|
| 8 à 10 | 97 × 84 | 89 × 81 |
| 11 à 15 | 74 × 75 | 68 × 73 |
| 16 à 25 | 57 × 44 | 53 × 49 |
| 26 à 30 | 48 × 35 | 44 × 40 |

## Reste à régler

- **Largeur des sièges à 26 joueurs et plus** (44 pt en paysage, 48 en portrait) : elle est limitée par les rangées
  horizontales (bas du U, haut et bas du rectangle), où les sièges se touchent déjà. Bien viser le centre du siège.
- **Coins du U à 30 joueurs** : en paysage, les sièges 9-10-11 et 20-21-22 se touchent de 2 pt (en portrait,
  le tour de table aussi : 5-6, 11-12, 20-21, 26-27). Ça vient des positions calculées par `disposer()`
  (`src/engine/generateur.ts`), pas de la taille de l'écran ; on peut les écarter à la main dans
  « Salle sur mesure » (appui long puis glisser).
- **Safari non installée** : en portrait, le bouton Valider de la nuit d'explication dépasse encore d'environ 40 pt.
  Installer l'appli sur l'écran d'accueil règle ça.
