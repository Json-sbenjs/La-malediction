// Types de base du moteur de La Malédiction.
// Règle d'or : ce fichier (et tout src/engine/) reste en TypeScript pur,
// sans fs, readline, process ni DOM, pour tourner aussi sur l'iPad.

/**
 * Identifiant d'un rôle : les 27 cartes du jeu.
 * Le Revenant n'est jamais distribué : il naît de la résurrection du Nécromancien.
 * L'Alpha n'est pas un rôle mais un statut : le village l'élit (voir `EtatPartie.alpha`).
 */
export type RoleId =
  | 'spectre'
  | 'pelerin'
  | 'oracle'
  | 'protecteur'
  | 'courtisane'
  | 'instinct'
  | 'sainte'
  | 'vipere'
  | 'main-noire'
  | 'anatheme'
  | 'adepte'
  | 'usurpateur'
  | 'trinite'
  | 'devoue'
  | 'augure'
  | 'inquisiteur'
  | 'medium'
  | 'enchanteur'
  | 'originel'
  | 'maudit'
  | 'sacrifie'
  | 'bourreau'
  | 'doubles'
  | 'sectaire'
  | 'envouteur'
  | 'necromancien'
  | 'revenant';

/**
 * Camp avec lequel un joueur peut gagner.
 * Le camp d'un joueur peut changer en cours de partie
 * (Anathème dont le modèle meurt, Adepte héritant d'un Spectre, victime de l'Originel,
 * Trinité ou Doubles qui se dissolvent à la 1re mort).
 * Trinité et Doubles : groupes solitaires qui deviennent Pèlerins.
 * Maudit, Sectaire, Envoûteur, Nécromancien (+ son Revenant) : solitaires.
 */
export type Camp =
  | 'pelerins'
  | 'spectres'
  | 'trinite'
  | 'doubles'
  | 'maudit'
  | 'sectaire'
  | 'envouteur'
  | 'necromancien';

/** Numéro du siège = identifiant du joueur (le rôle est lié au siège). */
export type JoueurId = number;

/** États temporaires ou durables posés sur un joueur. */
export interface Statuts {
  /** Occupé par la Courtisane : ne se réveille pas cette nuit. */
  occupe: boolean;
  /** Protégé par le Protecteur cette nuit. */
  protege: boolean;
  /** Enrôlé par le Sectaire (durable, jusqu'à la mort du Sectaire). */
  enrole: boolean;
  /** Charmé par l'Envoûteur (durable). */
  charme: boolean;
}

/** Ce que le rôle d'un joueur doit retenir d'une nuit à l'autre. */
export interface Memoire {
  /** Pouvoir à usage unique déjà utilisé (Sainte, Vipère, Usurpateur, Enchanteur, Originel…). */
  pouvoirUtilise: boolean;
  /** Pouvoir perdu définitivement (Instinct qui rate). */
  pouvoirPerdu: boolean;
  /** Dernière cible et sa nuit : interdit de viser la même deux nuits de suite (Protecteur, Courtisane). */
  derniereCible: { nuit: number; cible: JoueurId } | null;
  /** Joueur lié : modèle de l'Anathème, mentor de l'Adepte. */
  lien: JoueurId | null;
}

export interface Joueur {
  id: JoueurId;
  /** Prénom facultatif saisi par le MJ. */
  nom: string | null;
  role: RoleId;
  camp: Camp;
  vivant: boolean;
  /** Rôle connu de tous (révélé à la mort, etc.). */
  revele: boolean;
  statuts: Statuts;
  memoire: Memoire;
}

/**
 * Pouvoir que le MJ donne aux morts avec le bouton « Event » (nuit ou jour) :
 * - proteger : un joueur est protégé cette nuit (comme par le Protecteur) ;
 * - tuer : un joueur meurt au matin (sauf s'il est protégé) ;
 * - voix : une voix contre un joueur au vote du lendemain, annoncée au matin.
 */
export type PouvoirMorts = 'proteger' | 'tuer' | 'voix';

/**
 * Où en est la partie. Union discriminée sur `type`.
 * Déroulé : nuit d'explication → jour 0 (élection de l'Alpha) → nuit 1 → jour 1 → nuit 2…
 * `etape` = position dans l'ordre de réveil (voir premiere-nuit.ts et nuit.ts).
 */
export type Phase =
  /** Nuit d'explication : présentation des rôles, reconnaissances, modèle et mentor. Personne ne meurt. */
  | { type: 'explication'; etape: number }
  | { type: 'nuit'; numero: number; etape: number }
  /** Jour 0 : juste l'élection de l'Alpha, avant la première nuit. */
  | { type: 'jour'; numero: number }
  /** gagnants = null : tout le monde est mort, personne ne gagne. */
  | { type: 'fin'; gagnants: Camp | null };

/**
 * Choix que le MJ doit faire suite à une mort, avant de continuer la partie.
 * Elles sont traitées dans l'ordre (file d'attente).
 */
export type Decision =
  | { type: 'usurpateur'; usurpateur: JoueurId; mort: JoueurId }
  | { type: 'main-noire'; tireur: JoueurId }
  | { type: 'alpha-successeur'; ancien: JoueurId }
  /** Le Sacrifié peut mourir à la place du condamné du vote. */
  | { type: 'sacrifice'; sacrifie: JoueurId; condamne: JoueurId }
  /** Le Bourreau peut déclencher un second vote ce jour-là (toujours en dernier dans la file). */
  | { type: 'bourreau'; bourreau: JoueurId; numero: number };

export interface EtatPartie {
  /** Identifiant du plan de salle utilisé. */
  planId: string;
  joueurs: Joueur[];
  phase: Phase;
  /** Joueur qui porte l'Alpha (vote compté double), s'il y en a un. */
  alpha: JoueurId | null;
  /** Victime désignée par les Spectres pendant la nuit en cours. */
  victimeSpectres: JoueurId | null;
  /** La Sainte a utilisé sa potion de guérison cette nuit. */
  sauveeParSainte: boolean;
  /** Joueur empoisonné par la Vipère cette nuit. */
  empoisonne: JoueurId | null;
  /** L'Enchanteur a endormi les Spectres cette nuit. */
  enchantement: boolean;
  /** Victime des Spectres transformée en Spectre par l'Originel cette nuit. */
  infecte: JoueurId | null;
  /** Spectre éliminé par le Maudit cette nuit. */
  victimeMaudit: JoueurId | null;
  /** Joueur marqué par l'Inquisiteur : une voix contre lui au vote du lendemain. */
  marque: JoueurId | null;
  /** L'Augure vue par les Spectres cette nuit : elle meurt au matin, rien ne la sauve. */
  augureVue: JoueurId | null;
  /**
   * Event des morts en attente (bouton « Event ») : les morts se réveillent avant le prochain rôle de la nuit,
   * ou en premier la nuit suivante si l'event est lancé le jour. null = pas d'event.
   */
  evenementMorts: PouvoirMorts | null;
  /** Joueur que les morts ont choisi de tuer cette nuit (il meurt au matin, sauf s'il est protégé). */
  victimeMorts: JoueurId | null;
  /** Joueur contre qui les morts ont mis une voix : une voix contre lui au vote du lendemain. */
  voixMorts: JoueurId | null;
  /** Choix en attente suite à des morts (prioritaires sur tout le reste). */
  decisions: Decision[];
  /** Info à transmettre en secret par le MJ (résultat de l'Oracle, de l'Instinct…). */
  infoMJ: string | null;
}

/** Ce que le MJ doit faire maintenant. Renvoyé par `etapeSuivante(etat)`. */
export type Etape =
  /**
   * Nuit d'explication, un rôle de la partie à la fois (rang = sa place, total = nombre de rôles en jeu).
   * - presentation : le MJ explique le rôle, puis « passer » ;
   * - reconnaissance : les `acteurs` se réveillent et se reconnaissent (Spectres, Doubles, Trinité), puis « passer » ;
   * - choix : l'acteur désigne une cible (modèle de l'Anathème, mentor de l'Adepte).
   */
  | {
      type: 'explication';
      role: RoleId;
      nombre: number;
      rang: number;
      total: number;
      mode: 'presentation' | 'reconnaissance' | 'choix';
      acteurs: JoueurId[];
      ciblesPossibles: JoueurId[];
    }
  | {
      type: 'reveil';
      role: RoleId;
      /** Joueurs de ce rôle qui peuvent agir (vivants, pas occupés, pouvoir dispo). */
      acteurs: JoueurId[];
      /** Joueurs qu'ils ont le droit de viser. */
      ciblesPossibles: JoueurId[];
    }
  /**
   * Event des morts : ils se réveillent (avant le rôle qui devait jouer) et désignent un vivant
   * à protéger, à tuer ou contre qui mettre une voix.
   */
  | { type: 'reveil-morts'; pouvoir: PouvoirMorts; morts: JoueurId[]; ciblesPossibles: JoueurId[] }
  /** Fin de nuit : le MJ voit qui meurt, puis valide avec `passer`. */
  | { type: 'resolution-nuit'; numero: number; morts: JoueurId[] }
  /** Un choix lié à une mort ou au vote (Usurpateur, Main Noire, Alpha, Sacrifié, Bourreau). */
  | { type: 'decision'; decision: Decision; ciblesPossibles: JoueurId[] }
  | { type: 'election-alpha'; numero: number; candidats: JoueurId[] }
  | { type: 'vote'; numero: number; votants: JoueurId[]; ciblesPossibles: JoueurId[]; alpha: JoueurId }
  | { type: 'fin'; gagnants: Camp | null };

/**
 * Ce que le MJ peut faire. Union discriminée sur `type` :
 * `appliquer(etat, action)` fera un `switch (action.type)`.
 * Liste de départ, à compléter avec nuit.ts / vote.ts / mort.ts.
 */
export type Action =
  // Nuit
  | { type: 'courtisane-occuper'; cible: JoueurId }
  | { type: 'protecteur-proteger'; cible: JoueurId }
  | { type: 'oracle-voir'; cible: JoueurId }
  | { type: 'instinct-designer'; cibles: [JoueurId, JoueurId, JoueurId] }
  | { type: 'spectres-attaquer'; cible: JoueurId | null }
  | { type: 'sainte-sauver'; utiliser: boolean }
  | { type: 'vipere-empoisonner'; cible: JoueurId | null }
  | { type: 'inquisiteur-marquer'; cible: JoueurId }
  /** Le MJ dit si l'Augure a été vue par les Spectres pendant qu'elle espionnait. */
  | { type: 'augure-vue'; vue: boolean }
  | { type: 'enchanteur-enchanter'; utiliser: boolean }
  | { type: 'originel-infecter'; utiliser: boolean }
  | { type: 'maudit-devorer'; cible: JoueurId | null }
  | { type: 'sectaire-enroler'; cible: JoueurId }
  | { type: 'envouteur-charmer'; cibles: JoueurId[] }
  | { type: 'necromancien-ressusciter'; cible: JoueurId | null }
  // Première nuit
  | { type: 'anatheme-choisir-modele'; cible: JoueurId }
  /** Sauter toute la nuit d'explication (sans reconnaissances ni choix de modèle / mentor). */
  | { type: 'passer-explication' }
  | { type: 'adepte-choisir-mentor'; cible: JoueurId }
  // Jour
  | { type: 'elire-alpha'; cible: JoueurId }
  | { type: 'vote'; votes: Record<JoueurId, JoueurId | null> }
  /**
   * Vote à main levée : nombre de mains levées contre chaque joueur (l'Alpha compris),
   * et le joueur contre qui l'Alpha a levé la main (sa voix compte double), ou null.
   */
  | { type: 'vote-main-levee'; mains: Record<JoueurId, number>; voteAlpha: JoueurId | null }
  /** Vote rapide : le MJ désigne directement le joueur éliminé, sans saisir chaque voix. */
  | { type: 'eliminer'; cible: JoueurId }
  // Effets à la mort
  | { type: 'main-noire-tirer'; cible: JoueurId }
  | { type: 'alpha-successeur'; cible: JoueurId }
  | { type: 'usurpateur-remplacer'; cible: JoueurId | null }
  | { type: 'sacrifice'; accepter: boolean }
  | { type: 'second-vote'; accepter: boolean }
  // Event des morts (bouton « Event », la nuit comme le jour)
  /** Lancer l'event : les morts joueront tout de suite (la nuit) ou en premier la nuit suivante (le jour). */
  | { type: 'evenement-morts'; pouvoir: PouvoirMorts }
  /** Retirer l'event prévu (lancé par erreur), tant que les morts n'ont pas joué. */
  | { type: 'annuler-evenement-morts' }
  /** Les morts désignent leur cible (null = ils ne font rien). */
  | { type: 'morts-agir'; cible: JoueurId | null }
  // Général : ne rien faire, ou valider l'étape (ex. résolution de la nuit)
  | { type: 'passer' };
