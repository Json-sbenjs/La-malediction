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

## La salle fait 712 × 713 pt sur tous les appareils (13/12/2026)

Avant, seule la partie en paysage sur l'iPad (appli installée) avait une salle de 712 × 713 pt. Mesure faite
sur la partie, « Salle sur mesure » et « Modifier la salle » :

| Écran | Avant (partie / sur mesure et modifier) | Après |
|---|---|---|
| iPad 8 paysage, appli installée | 712 × 713 / 712 × 713 | 712 × 713 |
| iPad 8 paysage, Safari | 712 × 643 / 712 × 643 | 712 × 713 |
| iPad 8 portrait (appli et Safari) | 778 × 584 / 746 × 560 | 712 × 713 |
| PC 1280 × 720 | 844 × 633 / 836 × 627 | 712 × 713 |
| PC et grands iPad (1366 de large) | 930 × 698 / 836 × 627 | 712 × 713 |
| PC 1920 × 1080 | 1484 × 1113 / 836 × 627 | 712 × 713 |
| Téléphone (390 de large) | 358 × 269 / 326 × 245 | 358 × 359 (trop étroit : même proportion, plus petite) |

La salle a maintenant **la même taille partout** et dans les trois écrans : 712 × 713 pt (jetons CSS `--salle-largeur`
et `--salle-hauteur`, règle `.salle` dans `style.css`). Le MJ place les sièges sur le plan tel qu'il le verra en jouant,
quel que soit l'appareil où la salle a été créée ou modifiée, et les sièges ont la même taille partout.
Seule exception : un écran trop étroit pour 712 pt (téléphone, fenêtre étroite sur PC) ; la salle rétrécit alors en gardant
sa proportion 712 / 713. Le test `tests/regles/taille-salle.test.ts` vérifie que le CSS garde cette taille.

Mise en page autour de la salle :
- **De 900 à 1199 pt de large** (iPad 8 en paysage) : panneau de 320 pt, écart de 16 pt, illustration de 200 pt
  (1080 = 2 × 16 de marges + 712 + 16 + 320).
- **1200 pt et plus** (PC, grands iPad) : panneau de 380 pt, illustration de 240 pt ; la salle et le panneau sont centrés.
- **Moins de 900 pt** (portrait) : le panneau passe sous la salle, à la même largeur (712 pt).
- Le panneau reste à l'écran à côté de la salle (900 pt et plus) et défile dans sa colonne s'il est trop long.
- Si l'écran est moins haut que la salle et la barre du haut (Safari en paysage, iPad avec la barre d'état), la page défile un peu.

Il faut iPadOS 15.4 ou plus récent (unité `svh`).

Tailles des sièges (largeur × hauteur, en pt), les mêmes sur tous les appareils :

| Joueurs | Salle 712 × 713 |
|---|---|
| 8 à 10 | 89 × 81 |
| 11 à 15 | 68 × 73 |
| 16 à 25 | 53 × 49 |
| 26 à 30 | 44 × 40 |

## Reste à régler

- **Largeur des sièges à 26 joueurs et plus** (44 pt en paysage, 48 en portrait) : elle est limitée par les rangées
  horizontales (bas du U, haut et bas du rectangle), où les sièges se touchent déjà. Bien viser le centre du siège.
- **Coins du U à 30 joueurs** : en paysage, les sièges 9-10-11 et 20-21-22 se touchent de 2 pt (en portrait,
  le tour de table aussi : 5-6, 11-12, 20-21, 26-27). Ça vient des positions calculées par `disposer()`
  (`src/engine/generateur.ts`), pas de la taille de l'écran ; on peut les écarter à la main dans
  « Salle sur mesure » (appui long puis glisser).
- **Portrait** : depuis que la salle fait 713 pt de haut partout, le panneau commence plus bas et le bouton Valider
  sort de l'écran (vers 1115 pt la nuit, 1181 pendant l'explication, pour 1080 visibles) : il faut faire défiler.
  Jouer en paysage (façon conseillée) évite ça.
- **Barre d'état de l'appli installée** (20 pt, non simulée par Chromium) : en paysage, la page défile d'environ 20 pt
  pour voir le bas de la salle.
