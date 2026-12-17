# Salles sur mesure : créer, placer, partager

Une **salle** est un plan préparé à l'avance : un nom, un nombre de joueurs, et pour chaque siège un rôle et une position sur le plan. Les joueurs s'assoient où ils veulent ; le rôle est lié au siège.

## Créer une salle (écran « Salle sur mesure »)

1. Nom de la salle, nombre de joueurs (8 à 30), forme : tour de table, table rectangulaire, tables en U ou deux rangées face à face.
   Le siège 1 est toujours en haut à gauche, puis on fait le tour de la table.

   **Deux rangées face à face** (reprise des salles « univ lorraine » à 10 et « Partie CEGEE » à 16) : deux colonnes de sièges
   proches du centre (x = 39 et x = 61), les joueurs face à face, le pupitre du MJ en bout de table, en bas au milieu.
   On descend la colonne de gauche (1, 2, 3…) puis on remonte celle de droite : le siège 1 est en face du dernier.
   Nombre impair : la colonne de gauche a un siège de plus, seul au bout côté MJ.
   Les sièges restent groupés (écart de 18 % au plus) et tiennent au-dessus du pupitre ; à partir de 27 joueurs, les colonnes
   descendent jusqu'en bas et le pupitre se glisse entre elles, pour que deux sièges ne se touchent pas (`enRangees` dans `src/engine/generateur.ts`).
2. Composition des rôles (conseillée au départ, modifiable). Les compositions conseillées sont pensées pour des débutants et équilibrées par simulation : voir `compositions.md`.
   Sous les compteurs, l'appli dit si c'est la composition conseillée (et la part des parties gagnées par le village en simulation), sinon ce qui est en trop et ce qui manque.
   L'**Alpha** n'apparaît pas dans la liste, ni ici ni dans « Modifier la salle » : c'est un statut élu par le village, pas une carte.
   Une salle enregistrée ou partagée avant ce changement qui avait un siège « Alpha » le reçoit en Pèlerin
   (ou en rôle simple encore libre si les 10 Pèlerins sont pris) : `sansCarteAlpha` dans `src/engine/plans.ts`.
3. « Tirer les rôles » : les rôles sont tirés au hasard sur les sièges, disposés selon la forme.
4. Retouches :
   - **Toucher deux sièges** échange leurs rôles.
   - **Rester appuyé sur un siège** (environ 1/3 de seconde) puis le faire glisser le **déplace** : on le place comme dans la vraie salle. Le siège saisi est entouré d'`or-vif`.
   - Le **pupitre du MJ** (le petit carré) se déplace de la même façon : voir « Le pupitre du MJ » plus bas.
5. « Enregistrer la salle » : elle est gardée dans l'appareil (`localStorage`, clé `malediction:plans`).

Règles des positions :
- Une position est en % du plan (0 à 100), arrondie au dixième (`deplacerSiege` dans `src/engine/generateur.ts`).
- « Mélanger à nouveau » tire de nouveaux rôles **sans bouger** les sièges déplacés à la main.
- Changer la **forme** ou le **nombre de joueurs** oublie les déplacements : on repart de la disposition de la forme.
- La correspondance entre position et écran est la même partout (`.siege` dans `style.css`, et `versPlan` dans `src/web/deplacement.ts` qui fait l'inverse).
- La salle est la **même sur tous les appareils, à l'échelle** : 712 × 713 pt sur l'iPad 8 en paysage, agrandie ou réduite
  d'un bloc ailleurs (sièges et textes compris), et de la même taille dans « Salle sur mesure », « Modifier la salle »
  et pendant la partie. Une salle créée sur PC a le même aspect sur l'iPad (détail dans `tablette.md`).

## Le pupitre du MJ (point de repère)

Dans la vraie salle, le MJ a un pupitre. Sur le plan, il est montré par une **photo de pupitre vue du dessus, dans un petit carré**
(`public/salle/pupitre-mj.webp`, crédits dans `public/salle/CREDITS.md`) : c'est le point de repère fixe qui permet au MJ
de se situer d'un coup d'œil (« je suis ici, le siège 1 est là »). Carré à angles droits et cadre clair, il ne se confond pas avec les sièges.

- Il ne joue aucun rôle dans la partie : ce n'est qu'une position sur le plan (`pupitre` du `Plan`, en % comme les sièges).
- Place par défaut : l'endroit du plan le plus éloigné de tous les sièges, soit le centre du tour de table ou de la table
  rectangulaire, l'intérieur des tables en U (`endroitLePlusLibre` dans `src/engine/pupitre.ts`) ; pour les deux rangées
  face à face, en bout de table, en bas au milieu (`pupitreParDefaut` dans `src/engine/generateur.ts`).
- On le **déplace** dans « Salle sur mesure » et « Modifier la salle » : rester appuyé dessus puis le faire glisser (`deplacerPupitre`).
  « Mélanger à nouveau » le laisse en place ; changer la forme ou le nombre de joueurs le remet à sa place par défaut.
- Pendant la partie, il est affiché au même endroit mais ne se déplace pas. S'il chevauche un siège, il passe **au-dessus** :
  le repère reste visible.
- Un siège ajouté (« Modifier la salle », « + ») ne se pose pas sur le pupitre (`placeLibre`).
- Les salles enregistrées avant le pupitre n'en ont pas : il s'affiche à sa place par défaut, et il est gardé dès qu'on le déplace.

## Modifier une salle

Si le groupe n'a pas le nombre prévu, pas besoin de recréer une salle : écran de choix → « ✏️ Modifier la salle ».
Même écran que « Salle sur mesure », mais on part de la salle choisie : on peut changer son **nom**, on règle le nombre de joueurs,
on peut choisir une **forme de salle** (mêmes modèles que « Salle sur mesure ») pour replacer tous les sièges d'un coup, chacun gardant son rôle
(tant qu'elle est choisie, les sièges ajoutés ou retirés la suivent ; un déplacement à la main la quitte),
puis les rôles avec − / + jusqu'à avoir autant de rôles que de joueurs (détail dans `deroule-partie.md`, § 1).
L'appli montre l'écart avec la composition conseillée pour le nouveau nombre de joueurs (rôles en trop, rôles manquants) : le MJ s'en sert pour choisir quoi retirer ou ajouter,
ou touche **« Composition conseillée »** pour mettre d'un coup les rôles conseillés (les sièges gardés ne bougent pas).

« Valider la salle » **enregistre les changements et remplace la salle de base** : « Clown » à 15 devient « Clown » à 13
(la salle à 15 n'apparaît plus). Si le MJ l'a renommée « Chapiteau », c'est « Chapiteau » à 13 qui la remplace.
S'il existait déjà une salle de ce nom à 13 joueurs, l'appli demande avant de l'écraser.
La salle modifiée est une salle sur mesure comme les autres : on peut la partager par QR code ou la modifier à nouveau.

## Partager une salle (QR code)

Les salles sont gardées par appareil. Pour passer une salle d'un appareil à un autre (ex. créée sur PC, jouée sur l'iPad) :

1. Sur l'appareil qui a la salle : écran de choix → sélectionner la salle → **« Partager (QR code) »**.
2. Sur la tablette : ouvrir l'appli → **« Scanner une salle »** → viser le QR code. La salle est ajoutée et sélectionnée.

Autres façons de recevoir la salle :
- **Copier le lien** sur le PC, l'envoyer à la tablette (message, mail) et le coller dans « Scanner une salle ».
- Scanner le QR code avec l'appareil photo de la tablette : le lien s'ouvre dans le **navigateur**. Sur iPad, l'appli installée sur l'écran d'accueil a son propre stockage : la salle n'y apparaît pas. Il faut donc scanner **depuis l'appli**.

Si une salle du même nom et du même nombre de joueurs existe déjà sur la tablette, elle est **remplacée** (message « mise à jour »).

### Format du lien

`https://<adresse de l'appli>/#salle=<code>`, où `<code>` est le plan en JSON compact, encodé en base64 « pour les liens » (`src/engine/partage.ts`) :

```json
{ "v": 1, "s": "Salle Clown", "r": ["spectre", "pelerin", "…"], "p": [123, 456, "…"], "m": [500, 500] }
```

- `v` : version du format (à augmenter si on change ce contenu).
- `s` : nom de la salle ; `r` : rôle de chaque siège dans l'ordre des numéros ; `p` : x puis y de chaque siège, en dixièmes de %.
- `m` : x puis y du pupitre du MJ, en dixièmes de %. **Facultatif** : un lien d'avant le pupitre (sans `m`) reste lisible,
  le pupitre se met alors à sa place par défaut. C'est pour ça que la version reste à 1.
- À l'import, le plan est vérifié avec `validerPlan` : un lien abîmé ou une salle impossible est refusé avec un message clair.
- À 30 joueurs, le lien fait moins de 1 000 caractères : le QR code reste lisible à l'écran.

Le QR code est foncé sur clair (modules `fond` sur parchemin `encre`) pour que tous les appareils photo le lisent. La caméra demande l'autorisation de l'appareil et ne marche qu'en HTTPS (GitHub Pages) ou sur `localhost`.

Bibliothèques : `qrcode-generator` (création du QR code) et `jsqr` (lecture par la caméra), incluses dans l'appli pour marcher hors ligne.
