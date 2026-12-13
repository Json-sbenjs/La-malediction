// Générateur de salle sur mesure : composition conseillée, disposition des sièges, tirage des rôles.
import { MAX_JOUEURS, MIN_JOUEURS, validerPlan, type Plan, type Siege } from './plans';
import { arrondirPosition, endroitLePlusLibre } from './pupitre';
import { ROLES } from './roles';
import type { RoleId } from './types';

export type Composition = Partial<Record<RoleId, number>>;

/** Forme de la salle : tour de table, table rectangulaire, tables en U, deux rangées face à face. */
export type Forme = 'ovale' | 'rectangle' | 'u' | 'rangees';

export const FORMES: { id: Forme; nom: string }[] = [
  { id: 'ovale', nom: 'Tour de table' },
  { id: 'rectangle', nom: 'Table rectangulaire' },
  { id: 'u', nom: 'Tables en U' },
  { id: 'rangees', nom: 'Deux rangées face à face' },
];

/** Nombre total de cartes disponibles : le plus grand plan possible avec les rôles codés. */
export function maxJoueursPossible(): number {
  return Math.min(
    MAX_JOUEURS,
    Object.values(ROLES)
      .filter((r) => !r.jamaisDistribue)
      .reduce((total, r) => total + r.cartes, 0),
  );
}

export function totalComposition(compo: Composition): number {
  return Object.values(compo).reduce((total, n) => total + (n ?? 0), 0);
}

// Rôles simples d'abord (Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué),
// pas de camp solo ni de rôle qui change de camp.
const BASE_13: Composition = { oracle: 1, protecteur: 1, sainte: 1, vipere: 1, 'main-noire': 1, devoue: 1 };
const GRANDE_TABLE: Composition = {
  ...BASE_13, courtisane: 1, instinct: 1, sacrifie: 1, bourreau: 1, enchanteur: 1,
};

/**
 * Compositions conseillées pour des joueurs DÉBUTANTS, de 8 à 30 joueurs.
 * Trouvées par simulation (bots débutants sur le vrai moteur, décembre 2026) :
 * pour chaque taille, la composition la plus simple où le village gagne entre 45 et 55 %
 * (validée sur 10 000 parties). Détail et méthode : docs/compositions.md.
 * Décembre 2026 : l'Alpha n'est plus une carte (c'est un statut élu). Sa carte est devenue un Pèlerin,
 * ou, quand les 10 Pèlerins sont déjà pris (27 à 30), l'Instinct ou la Courtisane. Pas encore re-simulé.
 */
const COMPOSITIONS_DEBUTANTS: Record<number, Composition> = {
  8: { spectre: 2, oracle: 1, protecteur: 1, sainte: 1, vipere: 1, 'main-noire': 1, pelerin: 1 },
  9: { spectre: 2, oracle: 1, protecteur: 1, sainte: 1, vipere: 1, 'main-noire': 1, pelerin: 2 },
  10: { spectre: 2, oracle: 1, protecteur: 1, sainte: 1, pelerin: 5 },
  11: { spectre: 2, oracle: 1, sainte: 1, vipere: 1, 'main-noire': 1, pelerin: 5 },
  12: { spectre: 2, oracle: 1, protecteur: 1, vipere: 1, 'main-noire': 1, pelerin: 6 },
  13: { spectre: 3, ...BASE_13, instinct: 1, pelerin: 3 },
  14: { spectre: 3, ...BASE_13, instinct: 1, pelerin: 4 },
  15: { spectre: 3, ...BASE_13, pelerin: 6 },
  16: { spectre: 3, oracle: 1, protecteur: 1, vipere: 1, 'main-noire': 1, devoue: 1, courtisane: 1, instinct: 1, pelerin: 6 },
  17: { spectre: 4, ...BASE_13, instinct: 1, pelerin: 6 },
  18: { spectre: 4, ...BASE_13, courtisane: 1, instinct: 1, pelerin: 6 },
  19: { spectre: 3, ...BASE_13, courtisane: 1, instinct: 1, sacrifie: 1, pelerin: 7 },
  20: { spectre: 3, ...GRANDE_TABLE, sainte: undefined, pelerin: 7 },
  21: { spectre: 3, ...GRANDE_TABLE, sainte: undefined, usurpateur: 1, pelerin: 7 },
  22: { spectre: 4, ...GRANDE_TABLE, pelerin: 7 },
  23: { spectre: 4, ...GRANDE_TABLE, usurpateur: 1, pelerin: 7 },
  24: { spectre: 4, ...GRANDE_TABLE, usurpateur: 1, inquisiteur: 1, pelerin: 7 },
  25: { spectre: 4, ...GRANDE_TABLE, sainte: undefined, usurpateur: 1, inquisiteur: 1, medium: 1, augure: 1, pelerin: 7 },
  // De 26 à 30 : la boîte a 6 Spectres et 10 Pèlerins.
  26: { spectre: 5, ...GRANDE_TABLE, instinct: undefined, usurpateur: 1, pelerin: 10 },
  27: { spectre: 5, ...GRANDE_TABLE, usurpateur: 1, pelerin: 10 },
  28: { spectre: 5, ...GRANDE_TABLE, sainte: undefined, usurpateur: 1, inquisiteur: 1, medium: 1, pelerin: 10 },
  29: { spectre: 6, ...GRANDE_TABLE, usurpateur: 1, inquisiteur: 1, pelerin: 10 },
  30: { spectre: 6, ...GRANDE_TABLE, usurpateur: 1, inquisiteur: 1, medium: 1, pelerin: 10 },
};

/**
 * Part des parties gagnées par le village (en %) avec la composition conseillée,
 * chez les bots débutants (validation sur 10 000 parties, docs/compositions.md).
 * Affichée au MJ pour qu'il sache que la composition a été testée.
 */
const VILLAGE_GAGNE: Record<number, number> = {
  8: 46, 9: 51, 10: 48, 11: 48, 12: 51, 13: 51, 14: 48, 15: 52, 16: 46, 17: 51, 18: 48, 19: 50,
  20: 50, 21: 52, 22: 50, 23: 49, 24: 52, 25: 51, 26: 49, 27: 53, 28: 52, 29: 49, 30: 53,
};

/**
 * Tailles où la carte Alpha a été remplacée (Pèlerin, Instinct ou Courtisane) depuis la simulation :
 * le taux de VILLAGE_GAGNE est celui d'avant, il reste à confirmer en re-simulant (docs/compositions.md, * et **).
 */
const TAUX_A_CONFIRMER = new Set([13, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);

/** Plus grand nombre de joueurs qui a une composition conseillée (au-delà, le MJ compose lui-même). Aujourd'hui : 30. */
export const MAX_COMPOSITION_CONSEILLEE = Math.max(...Object.keys(COMPOSITIONS_DEBUTANTS).map(Number));

/**
 * Composition conseillée pour un nombre de joueurs (tableau COMPOSITIONS_DEBUTANTS).
 * Le MJ peut ensuite la modifier.
 * Renvoie `null` s'il n'y en a pas pour ce nombre de joueurs (aujourd'hui, toutes les tailles en ont une).
 * Lève une erreur hors des limites du jeu (moins de 8 ou plus de 30).
 */
export function compositionConseillee(nbJoueurs: number): Composition | null {
  if (nbJoueurs < MIN_JOUEURS || nbJoueurs > maxJoueursPossible()) {
    throw new Error(`Entre ${MIN_JOUEURS} et ${maxJoueursPossible()} joueurs avec les rôles disponibles`);
  }
  const compo = COMPOSITIONS_DEBUTANTS[nbJoueurs];
  if (!compo) return null;
  // Copie sans les rôles retirés (undefined) : l'appelant peut la modifier sans toucher au tableau.
  return Object.fromEntries(Object.entries(compo).filter(([, n]) => n)) as Composition;
}

/** Points d'un chemin, en coordonnées réelles (la salle fait 4 × 3). */
type Point = { x: number; y: number };

const CHEMINS: Record<'rectangle' | 'u', { points: Point[]; ferme: boolean }> = {
  rectangle: {
    points: [{ x: 0.5, y: 0.45 }, { x: 3.5, y: 0.45 }, { x: 3.5, y: 2.55 }, { x: 0.5, y: 2.55 }],
    ferme: true,
  },
  // Les angles du U sont coupés en biais : deux sièges ne se retrouvent pas coin contre coin.
  u: {
    points: [
      { x: 0.3, y: 0.3 }, { x: 0.3, y: 2.45 }, { x: 0.55, y: 2.7 },
      { x: 3.45, y: 2.7 }, { x: 3.7, y: 2.45 }, { x: 3.7, y: 0.3 },
    ],
    ferme: false,
  },
};

/** Répartit n points à égale distance le long d'une ligne brisée. */
function lelongDe(points: Point[], ferme: boolean, n: number): Point[] {
  const segments = points.map((p, i) => [p, points[(i + 1) % points.length]] as const);
  if (!ferme) segments.pop();
  const longueurs = segments.map(([a, b]) => Math.hypot(b.x - a.x, b.y - a.y));
  const total = longueurs.reduce((s, l) => s + l, 0);
  const pas = ferme ? total / n : total / Math.max(1, n - 1);

  return Array.from({ length: n }, (_, i) => {
    let d = i * pas;
    for (let s = 0; s < segments.length; s++) {
      if (d <= longueurs[s] || s === segments.length - 1) {
        const [a, b] = segments[s];
        const t = longueurs[s] === 0 ? 0 : Math.min(1, d / longueurs[s]);
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      d -= longueurs[s];
    }
    return points[0];
  });
}

/** L'ovale du tour de table, approché par 120 points (en partant du haut). */
function ellipse(): Point[] {
  return Array.from({ length: 120 }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / 120;
    return { x: 2 + 1.78 * Math.cos(angle), y: 1.5 + 1.28 * Math.sin(angle) };
  });
}

// Deux rangées face à face (en % du plan) : deux colonnes proches du centre, les joueurs se font face,
// le pupitre du MJ en bout de table, en bas. Repris des salles « univ lorraine » (10) et « Partie CEGEE » (16).
const RANGEES = {
  gauche: 39,
  droite: 61,
  /** D'habitude, les sièges tiennent entre y = 0 et y = 88 : en dessous, la place du pupitre. */
  hauteur: 88,
  /**
   * Salle pleine (à partir de 27 joueurs) : les colonnes descendent jusqu'en bas (y = 100) et le pupitre
   * se glisse entre elles, pour garder au moins `ecartMin` entre deux sièges d'une colonne.
   */
  hauteurMax: 100,
  /** Écart minimal entre deux sièges d'une colonne : ils ne se touchent pas, sur l'iPad comme sur PC. */
  ecartMin: 7.2,
  /** Écart maximal entre deux sièges d'une colonne, pour qu'ils restent groupés comme autour d'une table. */
  ecartMax: 18,
  pupitre: { x: 50, y: 98 },
};

/**
 * Deux rangées face à face. Siège 1 en haut à gauche ; on fait le tour de la table :
 * on descend la colonne de gauche, puis on remonte celle de droite.
 * Nombre impair : la colonne de gauche a un siège de plus, seul au bout côté MJ.
 */
function enRangees(n: number): Siege['position'][] {
  const lignes = Math.ceil(n / 2);
  const aDroite = n - lignes;
  const intervalles = Math.max(1, lignes - 1);
  const hauteur = RANGEES.hauteur / intervalles >= RANGEES.ecartMin ? RANGEES.hauteur : RANGEES.hauteurMax;
  const ecart = Math.min(RANGEES.ecartMax, hauteur / intervalles);
  const haut = (hauteur - (lignes - 1) * ecart) / 2; // groupe centré dans la hauteur
  const y = (ligne: number) => Math.round((haut + ligne * ecart) * 10) / 10;
  const gauche = Array.from({ length: lignes }, (_, i) => ({ x: RANGEES.gauche, y: y(i) }));
  const droite = Array.from({ length: aDroite }, (_, i) => ({ x: RANGEES.droite, y: y(aDroite - 1 - i) }));
  return [...gauche, ...droite];
}

/**
 * Positions des sièges (en % du plan), siège 1 en haut à gauche, puis tout autour de la table
 * (sens des aiguilles d'une montre pour le tour de table et la table rectangulaire ;
 * on descend à gauche puis on remonte à droite pour les tables en U et les deux rangées).
 */
export function disposer(forme: Forme, n: number): Siege['position'][] {
  if (forme === 'rangees') return enRangees(n);
  const reels =
    forme === 'ovale'
      ? lelongDe(ellipse(), true, n) // même distance entre deux sièges tout autour
      : lelongDe(CHEMINS[forme].points, CHEMINS[forme].ferme, n);

  return reels.map((p) => ({ x: Math.round((p.x / 4) * 1000) / 10, y: Math.round((p.y / 3) * 1000) / 10 }));
}

/**
 * Place du pupitre du MJ quand on crée la salle (le MJ peut ensuite le déplacer).
 * Deux rangées : en bout de table, en bas au milieu. Autres formes : l'endroit le plus libre
 * (le centre du tour de table et de la table rectangulaire, l'intérieur du U).
 */
export function pupitreParDefaut(forme: Forme, positions: Siege['position'][]): Siege['position'] {
  return forme === 'rangees' ? { ...RANGEES.pupitre } : endroitLePlusLibre(positions);
}

/** Mélange de Fisher-Yates. `alea` renvoie un nombre dans [0, 1[ (Math.random par défaut). */
export function melanger<T>(liste: T[], alea: () => number = Math.random): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

export interface OptionsGenerateur {
  salle: string;
  forme: Forme;
  composition: Composition;
  /** Pour des tirages reproductibles dans les tests. */
  alea?: () => number;
  /**
   * Positions déjà placées à la main (dans l'ordre des sièges) : on les garde
   * au lieu de la disposition de la forme, si le nombre de sièges n'a pas changé.
   */
  positions?: Siege['position'][];
  /** Pupitre du MJ déjà placé à la main. Sinon, il se met à l'endroit le plus libre (centre de la table). */
  pupitre?: Siege['position'];
}

/** Crée un plan : un siège par carte, les rôles tirés au hasard sur les sièges. */
export function genererPlan({ salle, forme, composition, alea, positions: gardees, pupitre }: OptionsGenerateur): Plan {
  const nom = salle.trim();
  if (!nom) throw new Error('Donne un nom à la salle');

  const roles = (Object.entries(composition) as [RoleId, number][]).flatMap(([role, nb]) =>
    Array.from({ length: nb }, () => role),
  );
  const tires = melanger(roles, alea);
  const positions = gardees?.length === tires.length ? gardees : disposer(forme, tires.length);

  const plan: Plan = {
    id: `${nom}-${tires.length}`,
    salle: nom,
    nbJoueurs: tires.length,
    sieges: tires.map((role, i) => ({ numero: i + 1, role, position: positions[i] })),
    pupitre: pupitre ?? pupitreParDefaut(forme, positions),
  };
  const erreurs = validerPlan(plan);
  if (erreurs.length > 0) throw new Error(erreurs.join(' ; '));
  return plan;
}

/** Échange les rôles de deux sièges (retouche à la main après le tirage). */
export function echangerRoles(plan: Plan, a: number, b: number): Plan {
  const roleA = plan.sieges.find((s) => s.numero === a)?.role;
  const roleB = plan.sieges.find((s) => s.numero === b)?.role;
  if (!roleA || !roleB) throw new Error('Siège inconnu');
  return {
    ...plan,
    sieges: plan.sieges.map((s) =>
      s.numero === a ? { ...s, role: roleB } : s.numero === b ? { ...s, role: roleA } : s,
    ),
  };
}

/**
 * Déplace un siège sur le plan (le MJ le fait glisser pour suivre la vraie salle).
 * La position est en % du plan, gardée dans le plan (0 à 100) et arrondie au dixième.
 */
export function deplacerSiege(plan: Plan, numero: number, position: Siege['position']): Plan {
  if (!plan.sieges.some((s) => s.numero === numero)) throw new Error('Siège inconnu');
  const nouvelle = arrondirPosition(position);
  return {
    ...plan,
    sieges: plan.sieges.map((s) => (s.numero === numero ? { ...s, position: nouvelle } : s)),
  };
}

/**
 * Part des parties gagnées par le village (en %) avec la composition conseillée pour ce nombre de joueurs,
 * chez les bots débutants. `null` si ce nombre de joueurs n'a pas de composition conseillée ou est hors limites.
 */
export function villageGagneConseille(nbJoueurs: number): number | null {
  return VILLAGE_GAGNE[nbJoueurs] ?? null;
}

/** Le taux de cette taille a été mesuré avec l'ancienne carte Alpha : c'est une estimation à re-simuler. */
export function tauxAConfirmer(nbJoueurs: number): boolean {
  return TAUX_A_CONFIRMER.has(nbJoueurs);
}

/** Un rôle dont le nombre diffère entre la composition choisie et la composition conseillée. */
export interface EcartRole {
  role: RoleId;
  /** Nombre dans la composition choisie par le MJ. */
  actuels: number;
  /** Nombre dans la composition conseillée. */
  conseilles: number;
}

/**
 * Écart entre une composition et la composition conseillée pour ce nombre de joueurs :
 * les rôles en trop (actuels > conseilles) et ceux qui manquent (actuels < conseilles).
 * Liste vide : c'est exactement la composition conseillée.
 * `null` : pas de composition conseillée à ce nombre de joueurs (ou nombre hors limites).
 * L'appli s'en sert pour informer le MJ, jamais pour choisir les rôles à sa place.
 */
export function ecartAvecConseillee(composition: Composition, nbJoueurs: number): EcartRole[] | null {
  let conseillee: Composition | null;
  try {
    conseillee = compositionConseillee(nbJoueurs);
  } catch {
    return null; // nombre de joueurs hors des limites
  }
  if (!conseillee) return null;
  const roles = new Set([...Object.keys(composition), ...Object.keys(conseillee)] as RoleId[]);
  const ecarts: EcartRole[] = [];
  for (const role of roles) {
    const actuels = composition[role] ?? 0;
    const conseilles = conseillee[role] ?? 0;
    if (actuels !== conseilles) ecarts.push({ role, actuels, conseilles });
  }
  return ecarts;
}
