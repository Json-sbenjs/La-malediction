# Déroulé d'une partie

Ce document reprend le diagramme de flux du FigJam **malediction**
(https://www.figma.com/board/xRPHkwHb3IT2knM3Vhf3ff, section « diagrame de flux »).
Le FigJam, ce document et le code (`src/engine/`) doivent dire la même chose.

Déroulé : **mise en place → nuit d'explication → élection de l'Alpha (jour 0) → nuit 1 → jour 1 → nuit 2 → …**
La victoire est vérifiée après chaque action du MJ qui peut tuer quelqu'un (fin de nuit, vote, effets de mort).
À toute étape, le MJ peut **annuler sa dernière action** (bouton « Annuler », `historique.ts`) : la partie revient exactement à l'état d'avant, jusqu'à 100 actions en arrière.
La nuit comme le jour, le bouton **« Event »** donne un pouvoir aux morts (§ 8).

## 1. Mise en place — `mise-en-place.ts`, `generateur.ts`, `ajustement.ts`

1. Le MJ choisit la salle et le nombre de joueurs, ce qui charge un **plan de salle** (un rôle par siège).
   La salle **« Démo »** existe pour chaque nombre de joueurs de 8 à 30, **directement avec la composition conseillée** (`src/web/plans-demo.ts`) :
   on peut créer une partie sans préparer de salle.
   Il peut aussi utiliser la **salle sur mesure** : composition conseillée, forme de la salle (tour de table, table rectangulaire, U) et tirage des rôles.
   **Modifier la salle** (le groupe annoncé à 15 arrive à 13 ou à 16) : bouton « ✏️ Modifier la salle » sur l'écran de choix.
   L'écran ressemble à « Salle sur mesure » (mêmes compteurs et même aperçu, `src/web/composants-salle.ts`), mais part de la salle choisie :
   - **Nom de la salle** : prérempli avec le nom actuel, modifiable (vide, « Valider » refuse : « Donne un nom à la salle ») ;
   - **Nombre de joueurs** (− / +, de 8 à 30) ;
   - **Forme de la salle** : les mêmes modèles que « Salle sur mesure » (tour de table, table rectangulaire, U, deux rangées).
     En choisir une replace tous les sièges d'un coup (siège 1 en haut à gauche), chacun garde son numéro et son rôle,
     le pupitre revient à sa place par défaut (`disposerSelonForme`). Tant qu'une forme est choisie, ajouter ou retirer des joueurs
     replace les sièges selon elle ; déplacer un siège ou le pupitre à la main la quitte. Au départ, aucune forme : les places de la salle de base ;
   - **Rôles `total / joueurs`** : « − » retire le siège de ce rôle qui a le plus grand numéro (les sièges suivants sont renumérotés, les prénoms suivent),
     « + » ajoute un siège de ce rôle à une place libre. La Trinité et les Doubles s'ajoutent et se retirent en entier ;
   - **Plan** : toucher deux sièges échange leurs rôles, l'appui long déplace un siège, « Mélanger les rôles » retire les rôles sans bouger les sièges.
   L'appli affiche les Spectres conseillés pour ce nombre de joueurs, puis l'écart avec la composition conseillée :
   rôles en trop et rôles manquants (de 8 à 30, voir `compositions.md`).
   Le bouton **« Composition conseillée »** met d'un coup les rôles conseillés pour le nombre de joueurs voulu (`appliquerComposition`) :
   il retire les rôles en trop (comme « − ») et ajoute les manquants à des places libres (comme « + ») ; les sièges gardés ne bougent pas.
   Sans ce bouton, l'appli ne choisit jamais à la place du MJ quel rôle enlever ou ajouter.
   « Valider la salle » n'est possible qu'avec autant de rôles que de joueurs et un plan valide (`validerPlan`).
   **Valider enregistre les changements et remplace la salle de base** (`remplacerSalle`) : « Clown » à 15 devient « Clown » à 13,
   la salle à 15 n'apparaît plus et celle à 13 est sélectionnée. Renommée « Chapiteau », elle devient « Chapiteau » à 13 et « Clown » à 15 disparaît.
   Si une autre salle du même nom (le nouveau) et du même nombre de joueurs existait déjà, l'appli demande avant de l'écraser.
   Un plan écrit dans le code n'est pas effacé : il est caché (`localStorage`, clé `malediction:plans-remplaces`) et la salle modifiée prend sa place.
   « Annuler les changements » (dans l'écran) ou « Annuler » (en haut) ne touchent pas à la salle de base.
2. Prénoms des joueurs : facultatifs.
3. Si le **Dévoué** est en jeu, le MJ montre sa carte à tout le monde.
4. Personne n'est **Alpha** au départ : c'est un statut, pas un rôle (il n'a pas de carte et ne se pose pas sur un siège). Le village l'élit.

## 2. Nuit d'explication — `premiere-nuit.ts`

Le MJ passe **un rôle à la fois**, et **seulement les rôles en jeu**, dans l'ordre où ils agiront. Personne ne meurt.

| Ordre | Rôles | Ce qui se passe |
| --- | --- | --- |
| 1 | la meute : Spectre, Originel, Maudit (le premier présent) | toute la meute se réveille et se reconnaît (le Maudit fait semblant d'en être) |
| 2 | Doubles, Trinité | les membres se réveillent et se reconnaissent |
| 3 | Anathème, Adepte | choisissent en secret leur modèle ou leur mentor (choix obligatoire) |
| 4 | rôles de la nuit, dans l'ordre de la Nuit Type (§ 3) | le MJ explique le rôle |
| 5 | Pèlerin, Dévoué, Main Noire, Usurpateur, Sacrifié, Bourreau | rôles sans réveil (le jour, les morts) : le MJ les explique |

- Pour un groupe d'habitués, le bouton **« passer toute l'explication »** saute la nuit d'explication : pas de reconnaissance, pas de modèle ni de mentor.
- À la fin : **élection de l'Alpha** (jour 0), qu'on peut repousser au jour 1 (« élire plus tard »). L'Alpha est toujours élu, jamais donné d'office.

## 3. Nuit Type — `nuit.ts`

Seuls les rôles en jeu sont appelés. Pour chaque rôle, dans cet ordre : **si en vie → si occupé → condition propre → action**.
Un rôle sans joueur qui peut agir (mort, occupé, pouvoir perdu ou déjà utilisé) est sauté.

| Rang | Rôle | Condition propre | Action |
| --- | --- | --- | --- |
| 10 | Courtisane | — | occupe un joueur (pas le même deux nuits de suite) |
| 20 | Protecteur | — | protège un joueur (pas le même deux nuits de suite) |
| 30 | Oracle | — | voit le rôle d'un joueur |
| 33 | Médium | au moins un mort | pointe un mort puis un vivant ; le mort mime |
| 36 | Inquisiteur | — | marque un joueur : une voix contre lui au vote du lendemain |
| 40 | Instinct | pouvoir pas perdu | désigne 3 joueurs ; le MJ lui montre en grand un pouce levé s'il y a au moins un Spectre parmi eux, une croix sinon (il perd alors son pouvoir) |
| 45 | Enchanteur | sort pas utilisé, veut l'utiliser | endort les Spectres (ni Spectres, ni Originel, ni Maudit cette nuit) |
| 50 | Spectres | pas endormis | désignent une victime |
| 52 | Originel | sort pas utilisé, il y a une victime | transforme la victime en Spectre au lieu de la tuer |
| 55 | Maudit | nuit paire, pas endormi | peut tuer un Spectre |
| 57 | Augure | pas occupée, Spectres pas endormis | elle a espionné pendant le réveil des Spectres ; le MJ dit si elle a été vue : si oui, elle meurt au matin, en plus de la victime, et rien ne la sauve (ni protection ni Sainte) |
| 60 | Sainte | sort pas utilisé, il y a une victime qui va vraiment mourir | sauve la victime des Spectres. Pas de potion gâchée : une victime protégée par le Protecteur, ou l'Augure vue, ne lui est pas proposée (le MJ ne lui montre personne, la potion est gardée) |
| 70 | Vipère | sort pas utilisé | empoisonne un joueur |
| 80 | Sectaire | — | enrôle un joueur non enrôlé ; le MJ lui montre le Sectaire |
| 85 | Envoûteur | — | charme 2 joueurs |
| 90 | Nécromancien | sort pas utilisé, au moins un mort | ressuscite un mort en Revenant ; le MJ lui montre le Nécromancien |

Un enrôlé ne peut jamais viser le Sectaire avec son pouvoir.

Après le choix de l'**Oracle** et de l'**Instinct**, l'appli affiche le résultat en plein écran pour que le MJ tourne la tablette vers le joueur : le rôle désigné pour l'Oracle, un 👍 ou une ✕ pour l'Instinct.

## 4. Fin de nuit — `resolution-nuit.ts`

- La victime des Spectres meurt, sauf si elle est protégée ou sauvée par la Sainte.
- Le Spectre visé par le Maudit meurt, sauf s'il est protégé.
- L'empoisonné meurt (la protection ne bloque pas le poison).
- La cible de l'event des morts « Tuer » meurt, sauf si elle est protégée (§ 8). Si les morts ont mis une « Voix contre », le MJ l'annonce.
- L'Augure vue par les Spectres meurt (ni la protection ni la Sainte ne la sauvent).
- La victime de l'Originel devient Spectre en secret, sauf si elle est protégée.
- Puis : effets de mort (§ 5) et test de victoire.

## 5. Effets de mort — `mort.ts`

À chaque mort, le rôle est révélé, puis :

1. **Automatique** : la Trinité ou les Doubles se dissolvent (les survivants passent Pèlerins) ; si le Sectaire meurt, ses enrôlés sont libérés ; l'**Anathème** dont le modèle meurt passe Spectre ; l'**Adepte** dont le mentor meurt prend son rôle et son camp, avec les pouvoirs remis à neuf.
2. **Usurpateur en premier** (s'il est en vie et n'a pas encore servi) : il peut prendre le rôle du mort. S'il le prend, l'effet de mort de ce rôle ne se déclenche pas.
3. **Main Noire** (si l'Usurpateur n'a pas pris son rôle) : elle emporte un joueur.
4. **Alpha** : s'il meurt, il désigne son successeur (ou le village réélit).

## 6. Jour — `vote.ts`

1. Annonce des morts (rôles révélés) et de la marque de l'Inquisiteur.
2. S'il n'y a pas d'Alpha en vie : élection de l'Alpha.
3. **Les morts** :
   - **jours pairs** (2, 4, 6…) : ils **votent**, 1 voix chacun, uniquement contre un vivant (second vote du Bourreau compris) ;
   - **jours impairs** (1, 3, 5…) : ils **parlent** pendant la discussion, mais ne votent pas.
4. Discussion, puis **vote du village** : l'Alpha compte double, le joueur marqué part avec une voix, une égalité en tête n'élimine personne.
   Deux façons de saisir le vote (boutons en haut du panneau) :
   - **à main levée** (par défaut, `compterMainsLevees`) : le MJ touche un joueur et lui met directement le nombre de mains levées (boutons 0 à 10, ou − / +), puis passe au suivant.
     L'Alpha lève la main comme les autres : le MJ indique contre qui (« L'Alpha a levé la main contre… », avec la couronne), ce qui ajoute 1 voix (sa voix compte double).
     Il ne peut pas y avoir plus de mains que de votants (les morts comptent les jours pairs) ;
   - **voix par voix** (`compterVotes`) : le MJ touche un votant, puis le joueur qu'il vise.
   Le MJ peut aussi faire un **vote rapide** (il désigne directement l'éliminé).
   **Chronomètre** (outil du MJ, sans effet sur les règles) : en bas du panneau, sous le bandeau d'info (loin des boutons du vote, pour éviter les mauvais clics),
   le MJ le lance et l'arrête à la main (« Lancer » / « Arrêter » / « Reprendre », « Remettre à zéro » quand il est arrêté).
   Il repart de zéro à chaque nouveau vote (`src/web/chrono.ts`).
5. **Sacrifié** : il peut mourir à la place du condamné (une fois).
6. Effets de mort du condamné (§ 5), puis test de victoire.
7. **Bourreau** : une fois dans la partie, il peut déclencher un second vote le même jour.
8. Sinon, on passe à la nuit suivante.

## 7. Victoire — `victoire.ts`

- **Sectaire** : en vie, et tous les autres vivants sont enrôlés.
- **Envoûteur** : en vie, et tous les autres vivants sont charmés.
- Sinon, un camp gagne quand tous les vivants en font partie : Pèlerins, Spectres, Trinité ou Doubles encore soudées, Maudit (seul survivant), Nécromancien (seul ou avec son Revenant ; le Revenant seul ne gagne pas).
- Tout le monde mort : personne ne gagne.

## 8. Event des morts — `evenement-morts.ts`

Les morts continuent de jouer : le MJ peut leur donner un pouvoir à tout moment de la nuit ou du jour.

- **Bouton « Event »** : dans la barre du haut, à gauche, **juste après le titre Nuit / Jour**, dans le même style que « Annuler » et « Quitter » (sans emoji). Il reste loin de « Annuler » (à droite) pour éviter les fausses manipulations.
  Visible la nuit et le jour (pas pendant la nuit d'explication), actif dès qu'il y a **au moins un mort**.
- Il ouvre un écran plein avec les **3 pouvoirs en grand** :

| Pouvoir | Effet |
| --- | --- |
| 🛡️ Protéger | un vivant est protégé cette nuit, comme par le Protecteur (attaque des Spectres, Maudit, Originel, tuer des morts ; pas le poison ni l'Augure vue). La Sainte ne gâche pas sa potion sur lui |
| 🗡️ Tuer | un vivant meurt au matin, sauf s'il est protégé. La Sainte ne le sauve pas (elle ne sauve que la victime des Spectres). Ses effets de mort s'appliquent (§ 5) |
| 🕯️ Voix contre | un vivant aura une voix contre lui au vote du lendemain (comme la marque de l'Inquisiteur, les deux s'ajoutent). Il le sait dès le matin : le MJ l'annonce à la fin de la nuit |

- L'écran a la même mise en page que le résultat de l'Oracle et de l'Instinct (plein écran, centré). **« Annuler »** (même style que « Annuler » et « Quitter » de la barre, sans emoji) ferme l'écran sans rien changer (ouvert par erreur). Un event prévu peut aussi être **retiré** (« Retirer l'event prévu ») ou **remplacé** par un autre choix tant que les morts n'ont pas joué, et « Annuler » revient en arrière comme pour toute action.
- **La nuit** : l'event devient **prioritaire**. Les morts se réveillent tout de suite et désignent un vivant ; puis le rôle qui devait jouer joue juste après (ou la fin de nuit si c'était la fin).
- **Le jour** : rien ne change pendant le jour ; **les morts se réveillent en premier la nuit suivante**, avant la Courtisane.
- Les morts ne visent que des vivants. Ils peuvent aussi « ne rien faire ».
- Pas de limite au nombre d'events dans la partie : c'est le MJ qui décide quand il en lance un.

## Écarts encore ouverts

- **FigJam à mettre à jour** (bloqué par la limite d'appels Figma du forfait Starter) : nuit d'explication rôle par rôle, ordre de la Nuit Type ci-dessus, Nécromancien confirmé (à placer après l'Envoûteur), bloc « si l'Oracle en vie » de l'Originel à renommer, Sainte qui « sauve la victime », bloc de l'Adepte (« mentor » et non « modèle »), Usurpateur avant les autres effets, successeur de l'Alpha, Sacrifié, Bourreau, vote rapide, dissolution Trinité / Doubles, Sectaire, test de victoire après la nuit, sections « architecture du code » et « planning » à jour.
- **FigJam, aussi** : la Sainte qui n'a pas de victime à sauver si elle est protégée ou si c'est l'Augure vue (rang 60), l'écran plein de l'Instinct (rang 40).
- **FigJam, aussi** : l'Alpha n'est plus une carte (mise en place, nuit d'explication et tableau des rôles : 0 carte, statut élu).
- **FigJam, aussi** : l'écran « Modifier la salle » avant le lancement (§ 1) et le vote à main levée (§ 6).
- **FigJam, aussi** : la question « l'Augure a-t-elle été vue ? » (rang 57) et les morts (ils votent les jours pairs, parlent les jours impairs).
- **FigJam, aussi** : l'event des morts (§ 8) : bouton « Event », les 3 pouvoirs, priorité la nuit, réveil en premier la nuit suivante quand il est lancé le jour.
