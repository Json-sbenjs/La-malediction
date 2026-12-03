# Compositions conseillées (joueurs débutants)

`compositionConseillee(n)` (`src/engine/generateur.ts`) propose une composition fixe pour chaque taille de 8 à 25 joueurs.
Le MJ peut toujours la modifier dans « Salle sur mesure ».

**De 26 à 30 joueurs, il n'y a pas encore de composition conseillée** : `compositionConseillee(n)` renvoie `null`.
Dans « Salle sur mesure », le bouton « Composition conseillée » est grisé ; l'appli garde les rôles déjà choisis et le MJ complète lui-même.
Les compositions pour 26 à 30 viendront d'une nouvelle recherche par simulation : on les ajoutera au tableau `COMPOSITIONS_DEBUTANTS` et ici.

## D'où viennent ces compositions

Elles ont été trouvées par simulation en décembre 2026 :
- des **bots débutants** jouent sur le vrai moteur. Ils soupçonnent ceux qui parlent peu, suivent la foule au vote et votent parfois blanc. L'Oracle ose rarement parler ;
- environ 3 200 compositions ont été essayées ;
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
| 13 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct, Alpha | 2 | 51 % |
| 14 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct | 4 | 48 % |
| 15 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué | 6 | 52 % |
| 16 | 3 | Oracle, Protecteur, Vipère, Main Noire, Dévoué, Courtisane, Instinct | 6 | 46 % |
| 17 | 4 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct, Alpha | 5 | 51 % |
| 18 | 4 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct | 6 | 48 % |
| 19 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Alpha, Sacrifié | 6 | 50 % |
| 20 | 3 | Oracle, Protecteur, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Alpha, Sacrifié, Bourreau, Enchanteur | 6 | 50 % |
| 21 | 3 | les mêmes que 20, avec l'Usurpateur | 6 | 52 % |
| 22 | 4 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Alpha, Sacrifié, Bourreau, Enchanteur | 6 | 50 % |
| 23 | 4 | les mêmes que 22, avec l'Usurpateur | 6 | 49 % |
| 24 | 4 | les mêmes que 23, avec l'Inquisiteur | 6 | 52 % |
| 25 | 4 | les mêmes que 24, sans la Sainte, avec le Médium et l'Augure | 6 | 51 % |

## Les cartes de la boîte

Pour jouer jusqu'à 30, la boîte a **6 Spectres et 10 Pèlerins** (au départ 4 et 6 ; décembre 2026). Les autres rôles ont toujours le même nombre de cartes.
Avec ces cartes, on peut aller jusqu'à 30 joueurs sans camp solo ni rôle qui change de camp (6 Spectres, 10 Pèlerins et 14 des 16 rôles simples).
Les compositions de 8 à 25 n'ont pas changé : elles ne prennent jamais plus de 4 Spectres ni plus de 6 Pèlerins.

## Limites

- Ce sont des **bots**, pas des humains. Ces compositions sont un point de départ à confirmer en vraie partie.
- À 25 joueurs, les bots se servent peu du Médium et de l'Augure. Avec des humains, le village pourrait être un peu plus fort.
- Le nombre de Spectres ne monte pas toujours avec la taille : c'est voulu. À 19, 20 et 21 joueurs, il y a 3 Spectres, avec moins de rôles protecteurs et une Sainte en moins à 20 et 21.
- Pour refaire la recherche, l'outil est hors du dépôt (`cockpit-lab/simulation/equilibrage/bots/chercher-compos.mjs`). Si les règles changent, il faut la relancer.
