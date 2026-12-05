// Pupitre du MJ : le point de repère fixe de la salle.
// Dans la vraie salle, le MJ a un pupitre ; sur le plan, il est dessiné à sa place (un carré, vu du dessus)
// pour que le MJ se repère d'un coup d'œil : « je suis ici, le siège 1 est là ».
// Il ne joue aucun rôle dans la partie : il n'est qu'une position sur le plan.
import type { Plan, Siege } from './plans';

type Position = Siege['position'];

/**
 * L'endroit du plan le plus éloigné de tous ces points (grille de 5 en 5 %).
 * Au tour de table ou à la table rectangulaire, c'est le centre ; dans les tables en U, l'intérieur du U.
 */
export function endroitLePlusLibre(points: Position[]): Position {
  let meilleur = { x: 50, y: 50 };
  let distanceMax = -1;
  for (let x = 5; x <= 95; x += 5) {
    for (let y = 5; y <= 95; y += 5) {
      const proche = Math.min(...points.map((p) => Math.hypot(p.x - x, p.y - y)));
      if (proche > distanceMax) {
        distanceMax = proche;
        meilleur = { x, y };
      }
    }
  }
  return meilleur;
}

/**
 * Position du pupitre sur le plan.
 * Les salles créées avant le pupitre n'en ont pas : il se met alors à l'endroit le plus libre.
 */
export function positionPupitre(plan: Plan): Position {
  return plan.pupitre ?? endroitLePlusLibre(plan.sieges.map((s) => s.position));
}

/** Position bornée au plan (0 à 100) et arrondie au dixième, comme celle des sièges. */
export function arrondirPosition(position: Position): Position {
  const borne = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10;
  return { x: borne(position.x), y: borne(position.y) };
}

/** Déplace le pupitre (le MJ le fait glisser pour suivre la vraie salle). */
export function deplacerPupitre(plan: Plan, position: Position): Plan {
  return { ...plan, pupitre: arrondirPosition(position) };
}
