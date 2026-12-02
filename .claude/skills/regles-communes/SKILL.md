---
name: regles-communes
description: Règles obligatoires pour TOUS les projets de code de Benj (jeux, applis, sites) — à charger avant de créer une branche, d'ouvrir une PR, de toucher à l'interface (front) ou d'ajouter une image ou un son. Pas d'emoji dans le front (vraies images libres de droits), PR rédigées avec des gitmoji, branches nommées d'après ce qu'elles font, aucune image ni aucun son généré (on importe par lien ou dans le dépôt).
---

# Règles communes à tous les projets

Ces quatre règles s'appliquent à **tous les projets**, présents et à venir. Elles passent avant les habitudes par défaut de Claude. Si une consigne du projet (CLAUDE.md) les contredit, le signaler et demander avant d'agir.

## 1. Pas d'emoji dans le front

Aucun emoji dans ce qui s'affiche à l'écran : HTML, composants, CSS (`content: "…"`), textes de l'interface, manifeste, titres d'onglet, notifications.

- À la place : une **vraie image libre de droits**, rangée dans le dépôt (par ex. `public/icones/`) ou chargée par un lien stable.
- Sources conseillées (vérifier la licence à chaque fois) :
  - Pictogrammes : game-icons.net (CC BY 3.0, style gravure, idéal pour les jeux), Lucide (ISC), Tabler Icons (MIT), Phosphor (MIT), Heroicons (MIT). Les paquets npm `@iconify-json/<collection>` donnent les SVG d'origine.
  - Photos et illustrations : Wikimedia Commons (CC0 / CC BY), Unsplash, Pexels (licences propres au site), Openverse.
- Interdit aussi : les « emoji en image » (Twemoji, OpenMoji, Noto Emoji…). Ce sont toujours des emoji.
- Les caractères typographiques restent permis : flèches (→), signe moins (−), croix de multiplication (×), guillemets, puces.
- Les emoji restent permis **hors du front** : PR, commits, issues (voir règle 2).
- Une icône utile au sens (état, bouton sans texte) a un texte alternatif (`alt` ou `aria-label`) ; une icône décorative est cachée aux lecteurs d'écran (`aria-hidden="true"` ou `alt=""`).
- Mettre un **garde-fou automatique** : un test qui échoue si un emoji apparaît dans le front (regex `\p{Extended_Pictographic}` et `U+FE0F`).

## 2. Les PR se lisent avec des gitmoji

Chaque PR utilise les **gitmoji** (https://gitmoji.dev) pour qu'on comprenne d'un coup d'œil ce qu'elle fait.

- **Titre** : `<gitmoji> Phrase courte en français` — ex. `✨ Vote à main levée`, `🐛 La Sainte ne gâche plus la potion`.
- **Corps** : chaque ligne de changement commence par son gitmoji, rangée sous les sections du modèle de PR du dépôt (`.github/pull_request_template.md`). En créer un s'il n'existe pas.
- Gitmoji courants :

| Gitmoji | Sens |
| --- | --- |
| ✨ | nouvelle fonctionnalité |
| 🐛 | correction de bug |
| ♻️ | refonte du code sans changer le comportement |
| 💄 | interface, style |
| 🍱 | ajout ou mise à jour d'images, de sons, de polices |
| 📝 | documentation |
| ✅ | tests |
| 🔧 | configuration |
| 👷 | CI (workflows GitHub) |
| ⚡️ | performance |
| ♿️ | accessibilité |
| 🔥 | suppression de code ou de fichiers |
| 🚚 | déplacement ou renommage |
| 🚨 | correction d'avertissements (lint, typage) |

- Les messages de **commit** peuvent aussi commencer par un gitmoji (conseillé, pas obligatoire).

## 3. Une branche porte le nom de ce qu'elle fait

Format : `<type>/<ce-que-fait-la-branche>`, en minuscules, mots en français séparés par des tirets, sans accents.

- Types : `feat` (fonctionnalité), `fix` (bug), `refactor`, `docs`, `test`, `style` (interface), `perf`, `ci`, `chore` (outillage, règles, ménage).
- Exemples : `feat/vote-main-levee`, `fix/potion-sainte-gachee`, `chore/icones-libres`.
- Interdits : noms aléatoires ou génériques (`claude/serene-franklin-wwnz0m`, `patch-1`, `dev`, `test`, `ma-branche`).
- Si l'outil impose un nom automatique (session Claude Code dans le cloud, bouton « nouvelle branche » de GitHub), **créer la branche bien nommée avant le premier push** et pousser dessus : `git checkout -b <type>/<description>`, puis `git push -u origin <type>/<description>`. Le dire dans la réponse.
- Une branche = un sujet. Si le travail change de sujet, nouvelle branche.

## 4. On ne génère ni image ni son : on les importe

Claude ne crée aucune image ni aucun son, sous aucune forme :

- pas d'outil de génération (Canva `generate-image`, Figma `generate_image` / `generate_vector_illustration`, modèles Weave, synthèse vocale, musique ou bruitage par IA) ;
- pas d'illustration ou d'icône dessinée à la main en SVG, ni de son fabriqué par code (Web Audio qui synthétise un bruitage, par ex.). Les formes d'interface simples en CSS (bordures, dégradés, ombres) restent permises.

On **importe** à la place :

- **dans le dépôt** : le fichier d'origine, dans un dossier dédié (`public/icones/`, `public/sons/`, `asset/`…), avec un nom en français qui dit à quoi il sert ;
- **ou par un lien** stable (CDN, Wikimedia, site de l'auteur), si la licence le permet.

Dans les deux cas, ajouter un fichier `CREDITS.md` dans le dossier : source (lien), auteur, licence, fichier d'origine, emploi dans l'appli. Le fichier peut être converti (format, taille, compression) mais pas redessiné.

Si aucune image ou aucun son libre ne convient : **demander à l'utilisateur** (il peut fournir ses propres fichiers), ne pas en fabriquer.

## Appliquer les règles à un projet

1. Chercher les emoji du front : `grep -rnP '\p{Extended_Pictographic}|\x{FE0F}' src/ index.html public/*.webmanifest` (adapter les dossiers) ou le test garde-fou.
2. Remplacer chaque emoji par une icône libre importée dans le dépôt, avec ses crédits. Penser au cache hors ligne (service worker) si le projet en a un.
3. Ajouter le test garde-fou « pas d'emoji dans le front ».
4. Ajouter `.github/pull_request_template.md` avec des sections en gitmoji, et un contrôle en CI du nom de branche et du titre de PR (workflow sur `pull_request`).
5. Citer ce skill dans le `CLAUDE.md` du projet (section « Règles communes ») et dans le README si le projet en a un.
6. Lancer les tests et le build, puis vérifier à l'écran que les icônes s'affichent (thème clair et sombre si le projet en a deux).
