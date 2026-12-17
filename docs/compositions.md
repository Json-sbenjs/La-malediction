# Compositions conseillées (joueurs débutants)

`compositionConseillee(n)` (`src/engine/generateur.ts`) propose une composition fixe pour chaque taille de 8 à 30 joueurs.
Le MJ peut toujours la modifier dans « Salle sur mesure ».

## Dans l'appli

- **Salle sur mesure** : chaque nombre de joueurs part de sa composition conseillée. Sous les compteurs de rôles, l'appli dit
  si la composition choisie est la conseillée (avec la part des parties gagnées par le village en simulation),
  ou ce qui est **en trop** et ce qui **manque** par rapport à elle. Le bouton « Composition conseillée » la remet.
- **Salle « Démo »** (écran de choix) : une salle par nombre de joueurs de 8 à 30, **déjà à la composition conseillée**
  (`src/web/plans-demo.ts`, rôles tirés avec un hasard fixe). Le MJ peut lancer une partie sans rien composer.
- **Modifier la salle** : même aide, pour le nombre de joueurs visé (ex. salle prévue à 15, groupe à 13, on a retiré l'Inquisiteur et le Médium :
  « en trop : L'Instinct ; manquants : La Sainte »). Le MJ retire ou ajoute les rôles avec − / +, ou touche **« Composition conseillée »**
  pour mettre d'un coup les rôles conseillés (les rôles en trop sont retirés, les manquants ajoutés à des places libres, les autres sièges ne bougent pas).
- Moteur : `compositionConseillee(n)`, `villageGagneConseille(n)` et `ecartAvecConseillee(composition, n)` dans `src/engine/generateur.ts` ;
  `appliquerComposition(plan, composition)` dans `src/engine/ajustement.ts` ;
  affichage : `aideEquilibre` dans `src/web/composants-salle.ts`. Les taux affichés sont ceux de la colonne « Village gagne » du tableau ci-dessous :
  si on refait la recherche, changer les deux (code et tableau) ensemble.
- Tous les taux affichés ont été mesurés avec la composition actuelle : l'appli ne dit jamais « environ ». Si on change une composition sans re-simuler,
  ajouter la taille dans `TAUX_A_CONFIRMER` (l'appli dira alors « environ »).

Si une taille n'avait pas de composition dans le tableau, `compositionConseillee(n)` renverrait `null`. Dans ce cas, il n'y aurait pas de salle « Démo » à cette taille, les boutons « Composition conseillée » seraient grisés et le MJ composerait lui-même. Aujourd'hui, toutes les tailles en ont une.

## D'où viennent ces compositions

Elles ont été trouvées par simulation en décembre 2026, sur le moteur où l'Alpha est un statut élu (plus une carte) :
- des **bots débutants** jouent sur le vrai moteur. Ils soupçonnent ceux qui parlent peu, suivent la foule au vote et votent parfois blanc. L'Oracle ose rarement parler ;
- 9 132 compositions ont été essayées de 8 à 30 joueurs (300 parties chacune), les meilleures de chaque taille rejouées sur 4 000 parties ;
- pour chaque taille, parmi celles où le village gagne **entre 46 et 54 %**, on a gardé celle qui a **le moins de Pèlerins** (le plus de rôles), puis, à égalité, les rôles les plus simples ;
- chaque composition retenue a été revalidée sur 10 000 parties avec d'autres tirages.

Règles de choix :
- **le plus de rôles possible** : un Pèlerin simple n'est ajouté que quand les rôles ne suffisent plus à équilibrer ;
- au moins 2 Spectres ;
- **pas de camp solo** : Trinité, Doubles, Sectaire, Envoûteur, Nécromancien, Maudit ;
- **pas de rôle qui change de camp** : Anathème, Adepte.

La recherche précédente gardait la composition **la plus simple** (par exemple à 12 joueurs : 2 Spectres, Oracle, Sainte et 8 Pèlerins).
Avec autant de Pèlerins sans pouvoir, beaucoup de joueurs n'ont rien à faire de la partie : on préfère désormais des rôles.

## Le tableau

Rôles du village, du plus simple au plus compliqué : Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct,
Sacrifié, Bourreau, Enchanteur, Usurpateur, Inquisiteur, Médium, Augure.

| Joueurs | Spectres | Rôles | Pèlerins | Village gagne (bots) | Nuits en moyenne |
|---|---|---|---|---|---|
| 8 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué | 0 | 47 % | 3.6 |
| 9 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct | 0 | 50 % | 3.9 |
| 10 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Sacrifié, Bourreau | 0 | 46 % | 4.3 |
| 11 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Sacrifié, Bourreau, Enchanteur | 0 | 49 % | 4.6 |
| 12 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Instinct, Sacrifié, Bourreau, Enchanteur | 0 | 50 % | 5.1 |
| 13 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Sacrifié, Bourreau, Enchanteur, Usurpateur | 0 | 51 % | 5.6 |
| 14 | 2 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Instinct, Sacrifié, Bourreau, Enchanteur, Usurpateur | 0 | 54 % | 6.0 |
| 15 | 2 | les 15 rôles du village sauf Sainte et Augure | 0 | 50 % | 6.0 |
| 16 | 2 | les 15 rôles du village sauf Protecteur | 0 | 48 % | 6.5 |
| 17 | 2 | les 15 rôles du village sauf Protecteur | 1 | 52 % | 6.9 |
| 18 | 3 | Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, Courtisane, Sacrifié, Bourreau, Enchanteur | 5 | 48 % | 7.8 |
| 19 | 3 | les 15 rôles du village | 1 | 47 % | 8.4 |
| 20 | 3 | les 15 rôles du village | 2 | 49 % | 8.8 |
| 21 | 3 | les 15 rôles du village | 3 | 53 % | 9.2 |
| 22 | 3 | les 15 rôles du village sauf Sainte | 5 | 50 % | 9.2 |
| 23 | 3 | les 15 rôles du village sauf Protecteur | 6 | 51 % | 9.6 |
| 24 | 4 | les 15 rôles du village | 5 | 48 % | 10.6 |
| 25 | 4 | les 15 rôles du village | 6 | 52 % | 10.9 |
| 26 | 5 | les 15 rôles du village | 6 | 44 % ⚠️ | 11.5 |
| 27 | 5 | les 15 rôles du village | 7 | 49 % | 11.9 |
| 28 | 5 | les 15 rôles du village sauf Courtisane | 9 | 52 % | 12.3 |
| 29 | 5 | les 15 rôles du village sauf Sainte | 10 | 50 % | 12.3 |
| 30 | 6 | les 15 rôles du village | 9 | 49 % | 13.1 |

⚠️ À 26 joueurs, la validation donne 44 %, un peu sous la cible : c'est la seule taille hors de 45 à 55 %. À re-chercher.

## Les cartes de la boîte

Pour jouer jusqu'à 30, la boîte a **6 Spectres et 10 Pèlerins** (au départ 4 et 6 ; décembre 2026). Les autres rôles ont toujours le même nombre de cartes.
Jusqu'à 16 joueurs, les compositions n'ont **aucun Pèlerin**. À partir de 19 joueurs, tous les rôles du village (ou presque) sont pris et on complète avec des Pèlerins.
Celle de 30 joueurs prend les 6 Spectres, les 15 rôles du village et 9 Pèlerins.

## Limites

- Ce sont des **bots**, pas des humains. Ces compositions sont un point de départ à confirmer en vraie partie.
- Dès 15 joueurs, les compositions prennent le **Médium**, et dès 16 l'**Augure** : ce sont les rôles les plus durs de la liste pour un débutant.
  Une recherche sans ces deux rôles est prévue ; elle pourrait remettre un ou deux Pèlerins à leur place.
- Les bots se servent peu du Médium et de l'Augure. Avec des humains, le village pourrait être un peu plus fort.
- De 26 à 30 joueurs, une partie dure en moyenne 11 à 13 nuits chez les bots. C'est long : à surveiller en vraie partie.
- Le nombre de Spectres ne monte pas toujours avec la taille : c'est voulu. De 8 à 17 joueurs, 2 Spectres suffisent face à beaucoup de rôles.
- Pour refaire la recherche, l'outil est hors du dépôt (`cockpit-lab/simulation/equilibrage/bots/chercher-compos.mjs`). Si les règles changent, il faut la relancer.
