// Plans de DÉMONSTRATION, pour lancer une partie sans avoir créé de salle.
// Une salle « Démo » par nombre de joueurs (8 à 30), toujours avec la composition conseillée
// (docs/compositions.md) : choisir « Démo » et un nombre de joueurs donne directement les bons rôles.
// Les rôles sont tirés sur les sièges avec un hasard fixe : la démo est la même à chaque ouverture.
import { MAX_JOUEURS, MIN_JOUEURS, compositionConseillee, genererPlan, type Plan } from '../engine';

/** Hasard reproductible (générateur congruentiel), pour que la démo ne change pas d'une ouverture à l'autre. */
function hasardFixe(graine: number): () => number {
  let x = graine;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

function planDemo(nbJoueurs: number): Plan | null {
  const composition = compositionConseillee(nbJoueurs);
  if (!composition) return null;
  const plan = genererPlan({ salle: 'Démo', forme: 'ovale', composition, alea: hasardFixe(nbJoueurs) });
  return { ...plan, id: `demo-${nbJoueurs}` };
}

export const PLANS_DEMO: Plan[] = Array.from({ length: MAX_JOUEURS - MIN_JOUEURS + 1 }, (_, i) =>
  planDemo(MIN_JOUEURS + i),
).filter((p): p is Plan => p !== null);
