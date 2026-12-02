// Event des morts : le MJ donne un pouvoir aux morts avec le bouton « Event » (docs/deroule-partie.md § 8).
// - La nuit : les morts se réveillent tout de suite, avant le rôle qui devait jouer ; ce rôle joue juste après.
// - Le jour : les morts se réveilleront en premier la nuit suivante.
// Ils désignent un vivant à protéger (cette nuit), à tuer (au matin) ou contre qui mettre une voix (vote du lendemain).
import { nomJoueur, trouverJoueur, vivants } from './outils';
import type { Action, Etape, EtatPartie, PouvoirMorts } from './types';

/** L'event se lance la nuit ou le jour (pas pendant l'explication ni en fin de partie), s'il y a au moins un mort. */
export function peutLancerEvenement(etat: EtatPartie): boolean {
  const phase = etat.phase.type;
  return (phase === 'nuit' || phase === 'jour') && etat.joueurs.some((j) => !j.vivant);
}

/** Les morts jouent maintenant : la nuit, dès qu'un event est en attente (avant le rôle suivant). */
export function mortsAuReveil(etat: EtatPartie): boolean {
  return etat.phase.type === 'nuit' && (etat.evenementMorts ?? null) !== null;
}

/** Lancer l'event (ou remplacer celui prévu), ou le retirer s'il a été lancé par erreur. */
export function changerEvenement(etat: EtatPartie, action: Action): EtatPartie {
  if (action.type === 'annuler-evenement-morts') {
    if (!etat.evenementMorts) throw new Error("Pas d'event des morts prévu");
    return { ...etat, evenementMorts: null, infoMJ: 'Event des morts retiré' };
  }
  if (action.type !== 'evenement-morts') throw new Error("Action inattendue pour l'event des morts");
  if (!peutLancerEvenement(etat)) throw new Error("L'event des morts demande au moins un mort, la nuit ou le jour");
  const quand =
    etat.phase.type === 'nuit'
      ? 'Les morts se réveillent maintenant, avant le rôle suivant'
      : 'Les morts se réveilleront en premier la nuit prochaine';
  return { ...etat, evenementMorts: action.pouvoir, infoMJ: `Event des morts (${NOM_POUVOIR[action.pouvoir]}) : ${quand}` };
}

const NOM_POUVOIR: Record<PouvoirMorts, string> = {
  proteger: 'protéger',
  tuer: 'tuer',
  voix: 'voix contre un joueur',
};

export function etapeMorts(etat: EtatPartie, pouvoir: PouvoirMorts): Etape {
  return {
    type: 'reveil-morts',
    pouvoir,
    morts: etat.joueurs.filter((j) => !j.vivant).map((j) => j.id),
    // Les morts ne visent que les vivants.
    ciblesPossibles: vivants(etat).map((j) => j.id),
  };
}

/** Les morts désignent leur cible (ou ne font rien). L'event est alors terminé ; la nuit reprend où elle en était. */
export function appliquerMorts(etat: EtatPartie, action: Action): EtatPartie {
  const pouvoir = etat.evenementMorts;
  if (!pouvoir) throw new Error("Pas d'event des morts en cours");
  if (action.type !== 'morts-agir' && action.type !== 'passer') {
    throw new Error("C'est au tour des morts : ils jouent avant le rôle suivant");
  }

  const suivant: EtatPartie = structuredClone(etat);
  suivant.evenementMorts = null;
  const cible = action.type === 'morts-agir' ? action.cible : null;
  if (cible === null) {
    suivant.infoMJ = 'Les morts ne font rien';
    return suivant;
  }
  if (!vivants(etat).some((j) => j.id === cible)) {
    throw new Error(`Les morts ne peuvent pas viser le siège ${cible} : ils ne visent que des vivants`);
  }
  const joueur = trouverJoueur(suivant, cible);
  const qui = nomJoueur(joueur);

  switch (pouvoir) {
    case 'proteger':
      joueur.statuts.protege = true;
      suivant.infoMJ = `Les morts protègent ${qui} cette nuit`;
      break;
    case 'tuer':
      suivant.victimeMorts = cible;
      suivant.infoMJ = `Les morts veulent tuer ${qui} : il mourra au matin, sauf s'il est protégé`;
      break;
    case 'voix':
      suivant.voixMorts = cible;
      suivant.infoMJ = `Les morts mettent une voix contre ${qui} au prochain vote (à annoncer au matin)`;
      break;
  }
  return suivant;
}
