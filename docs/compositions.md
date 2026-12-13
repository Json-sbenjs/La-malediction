# Compositions conseillées (joueurs débutants)

`compositionConseillee(n)` (`src/engine/generateur.ts`) propose une composition fixe pour chaque taille de 8 à 30 joueurs.
Le MJ peut toujours la modifier dans « Salle sur mesure ».

## Dans l'appli

- **Salle sur mesure** : chaque nombre de joueurs part de sa composition conseillée. Sous les compteurs de rôles, l'appli dit
  si la composition choisie est la conseillée (avec la part des parties gagnées par le village en simulation),
  ou ce qui est **en trop** et ce qui **manque** par rapport à elle. Le bouton « Composition conseillée » la remet.
- **Modifier la salle** : même aide, pour le nombre de joueurs visé (ex. salle prévue à 15, groupe à 13, on a retiré 2 Pèlerins :
  « en trop : Pèlerin ; manquants : L'Instinct »). L'appli **informe seulement** : c'est le MJ qui retire ou ajoute les rôles avec − / +.
- Moteur : `compositionConseillee(n)`, `villageGagneConseille(n)` et `ecartAvecConseillee(composition, n)` dans `src/engine/generateur.ts` ;
  affichage : `aideEquilibre` dans `src/web/composants-salle.ts`. Les taux affichés sont ceux de la colonne « Village gagne » du tableau ci-dessous :
  si on refait la recherche, changer les deux (code et tableau) ensemble.
- Pour les tailles marquées \* ou \*\* (taux mesuré avec l'ancienne carte Alpha), l'appli dit « environ » (`tauxAConfirmer`).
  Après une nouvelle simulation, les retirer de `TAUX_A_CONFIRMER`.

Si une taille n'avait pas de composition dans le tableau, `compositionConseillee(n)` renverrait `null`. Dans ce cas, le bouton « Composition conseillée » serait grisé et le MJ composerait lui-même. Aujourd'hui, toutes les tailles en ont une.

## D'où viennent ces compositions

Elles ont été trouvées par simulation en décembre 2026 :
- des **bots débutants** jouent sur le vrai moteur. Ils soupçonnent ceux qui parlent peu, suivent la foule au vote et votent parfois blanc. L'Oracle ose rarement parler ;
- environ 3 200 compositions ont été essayées de 8 à 25 joueurs, et environ 1 000 de 26 à 30 (avec 6 Spectres et 10 Pèlerins dans la boîte) ;
- pour chaque taille, on a gardé **la plus simple** où le village gagne **entre 45 et 55 %** ;
- chaque composition retenue a été revalidée sur 10 000 parties avec ce moteur.

Règles de choix :
- les rôles simples d'abord : Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué ;
- **pas de camp solo** : Trinité, Doubles, Sectaire, Envoûteur, Nécromancien, Maudit ;
- **pas de rôle qui change de camp** : Anathème, Adepte.

Avant ce changement, la formule était « 1 Spectre pour 4,5 joueurs ». Le village gagnait seulement 31 à 39 % des parties à 12, 13 et entre 16 et 20 joueurs, et jusqu'à 68 % à 25 joueurs.

## Le tableau

| Joueurs | Spectres | Rôles | Pèlerins | Village gagne (bots) |
|---|---|---|---|---|
| 8 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire | 1 | 46 % |
| 9 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire | 2 | 51 % |
| 10 | 2 | Oracle, Protecteur, Sainte | 5 | 48 % |
| 11 | 2 | Oracle, Sainte, Vipère, Main Noire | 5 | 48 % |
| 12 | 2 | Oracle, Protecteur, Vipère, Main Noire | 6 | 51 % |
| 13 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct | 3 | 51 % * |
| 14 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct | 4 | 48 % |
| 15 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué | 6 | 52 % |
| 16 | 3 | Oracle, Protecteur, Vipère, Main Noire, Dévoué, Courtisane, Instinct | 6 | 46 % |
| 17 | 4 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct | 6 | 51 % * |
| 18 | 4 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct | 6 | 48 % |
| 19 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Sacrifié | 7 | 50 % * |
| 20 | 3 | Oracle, Protecteur, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Sacrifié, Bourreau, Enchanteur | 7 | 50 % * |
| 21 | 3 | les mêmes que 20, avec l'Usurpateur | 7 | 52 % * |
| 22 | 4 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Sacrifié, Bourreau, Enchanteur | 7 | 50 % * |
| 23 | 4 | les mêmes que 22, avec l'Usurpateur | 7 | 49 % * |
| 24 | 4 | les mêmes que 23, avec l'Inquisiteur | 7 | 52 % * |
| 25 | 4 | les mêmes que 24, sans la Sainte, avec le Médium et l'Augure | 7 | 51 % * |
| 26 | 5 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Sacrifié, Bourreau, Enchanteur, Usurpateur | 10 | 49 % * |
| 27 | 5 | les mêmes que 26, avec l'Instinct | 10 | 53 % ** |
| 28 | 5 | Oracle, Protecteur, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Sacrifié, Bourreau, Enchanteur, Usurpateur, Inquisiteur, Médium | 10 | 52 % ** |
| 29 | 6 | les mêmes que 27, avec l'Inquisiteur | 10 | 49 % ** |
| 30 | 6 | les mêmes que 29, avec le Médium | 10 | 53 % ** |

\* L'Alpha n'est plus une carte (décembre 2026) : c'est un statut, élu par le village. La carte « Alpha » de ces compositions
est devenue un **Pèlerin**. Le taux est celui de la simulation faite avec la carte Alpha : il n'a pas été recalculé. L'écart devrait être faible,
car dans les deux cas le village a un Alpha (d'office avant, élu maintenant), mais il reste à confirmer.

\*\* Même chose, mais les 10 Pèlerins de la boîte étaient déjà pris : la carte Alpha est devenue l'**Instinct** (27, 29, 30)
ou la **Courtisane** (28), deux rôles simples de la grande table. Ces compositions sont **à re-simuler** : le taux affiché est l'ancien.

De 26 à 30, les taux viennent d'une validation faite avec d'autres tirages que la recherche : à 27 joueurs, la recherche donnait 52 % et cette validation 53 %. L'écart entre les deux reste dans le hasard.

## Les cartes de la boîte

Pour jouer jusqu'à 30, la boîte a **6 Spectres et 10 Pèlerins** (au départ 4 et 6 ; décembre 2026). Les autres rôles ont toujours le même nombre de cartes.
Avec ces cartes, on peut aller jusqu'à 30 joueurs sans camp solo ni rôle qui change de camp (6 Spectres, 10 Pèlerins et 14 des 15 rôles simples ; l'Alpha n'est pas une carte).
De 8 à 25, les compositions ne prennent jamais plus de 4 Spectres ni plus de 7 Pèlerins. Celle de 30 joueurs prend toutes les cartes Spectre et Pèlerin.

## Limites

- Ce sont des **bots**, pas des humains. Ces compositions sont un point de départ à confirmer en vraie partie.
- À 25, 28 et 30 joueurs, les bots se servent peu du Médium (et de l'Augure à 25). Avec des humains, le village pourrait être un peu plus fort.
- De 26 à 30 joueurs, une partie dure en moyenne 11 à 13 nuits chez les bots. C'est long : à surveiller en vraie partie.
- Le nombre de Spectres ne monte pas toujours avec la taille : c'est voulu. À 19, 20 et 21 joueurs, il y a 3 Spectres, avec moins de rôles protecteurs et une Sainte en moins à 20 et 21.
- Pour refaire la recherche, l'outil est hors du dépôt (`cockpit-lab/simulation/equilibrage/bots/chercher-compos.mjs`). Si les règles changent, il faut la relancer.
