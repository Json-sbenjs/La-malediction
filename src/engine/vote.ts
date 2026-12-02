// Le jour : élection de l'Alpha si besoin, puis vote du village
// (Alpha ×2, marque de l'Inquisiteur, voix des morts, morts qui votent les jours pairs, Sacrifié, second vote du Bourreau).
import { sauterBourreauMort, tuer } from './mort';
import { debutDeNuit } from './nuit';
import { nomJoueur, trouverJoueur, verifierCible, vivants } from './outils';
import type { Action, Etape, EtatPartie, JoueurId } from './types';

type PhaseJour = Extract<EtatPartie['phase'], { type: 'jour' }>;

function alphaVivant(etat: EtatPartie): JoueurId | null {
  if (etat.alpha === null) return null;
  return trouverJoueur(etat, etat.alpha).vivant ? etat.alpha : null;
}

function morts(etat: EtatPartie): JoueurId[] {
  return etat.joueurs.filter((j) => !j.vivant).map((j) => j.id);
}

/**
 * Les morts votent les jours pairs (2, 4, 6…), 1 voix chacun, contre un vivant.
 * Les jours impairs (1, 3, 5…), ils parlent mais ne votent pas.
 */
export function mortsVotent(numero: number): boolean {
  return numero > 0 && numero % 2 === 0;
}

/** Qui vote aujourd'hui : les vivants, plus les morts un jour pair. */
export function votantsDuJour(etat: EtatPartie): JoueurId[] {
  const ids = vivants(etat).map((j) => j.id);
  const jourPair = etat.phase.type === 'jour' && mortsVotent(etat.phase.numero);
  return jourPair ? [...ids, ...morts(etat)] : ids;
}

export function etapeJour(etat: EtatPartie, phase: PhaseJour): Etape {
  const ids = vivants(etat).map((j) => j.id);
  const alpha = alphaVivant(etat);
  if (alpha === null) {
    return { type: 'election-alpha', numero: phase.numero, candidats: ids };
  }
  // On ne vote que contre un vivant, même quand les morts votent.
  return { type: 'vote', numero: phase.numero, votants: votantsDuJour(etat), ciblesPossibles: ids, alpha };
}

/**
 * Voix déjà posées avant le vote : la marque de l'Inquisiteur et la voix des morts (event des morts),
 * une voix chacune. Elles s'ajoutent si elles visent le même joueur.
 */
function voixDeDepart(etat: EtatPartie, ids: JoueurId[]): Record<JoueurId, number> {
  const compte: Record<JoueurId, number> = {};
  for (const id of [etat.marque, etat.voixMorts ?? null]) {
    if (id !== null && ids.includes(id)) compte[id] = (compte[id] ?? 0) + 1;
  }
  return compte;
}

export interface ResultatVote {
  /** Nombre de voix par joueur visé. */
  compte: Record<JoueurId, number>;
  /** Joueur éliminé, ou null en cas d'égalité ou sans vote. */
  elimine: JoueurId | null;
}

/**
 * Compte les voix : `votes[votant] = cible` (null = abstention).
 * La voix de l'Alpha compte double. Le joueur marqué par l'Inquisiteur part avec une voix,
 * celui visé par la voix des morts aussi.
 * Les jours pairs, les morts votent aussi (1 voix chacun).
 * Égalité en tête → personne n'est éliminé.
 */
export function compterVotes(etat: EtatPartie, votes: Record<JoueurId, JoueurId | null>): ResultatVote {
  const ids = vivants(etat).map((j) => j.id);
  const votants = votantsDuJour(etat);
  const alpha = alphaVivant(etat);
  const compte = voixDeDepart(etat, ids);

  for (const [cle, cible] of Object.entries(votes)) {
    const votant = Number(cle);
    if (!votants.includes(votant)) throw new Error(`Le siège ${votant} ne peut pas voter`);
    if (cible === null) continue;
    verifierCible(ids, cible, `Le siège ${votant}`);
    compte[cible] = (compte[cible] ?? 0) + (votant === alpha ? 2 : 1);
  }

  const max = Math.max(0, ...Object.values(compte));
  const enTete = Object.keys(compte)
    .map(Number)
    .filter((id) => compte[id] === max);
  return { compte, elimine: max > 0 && enTete.length === 1 ? enTete[0] : null };
}

/**
 * Vote à main levée : le MJ compte les mains levées contre chaque joueur et les saisit d'un coup
 * (`mains[cible] = nombre de mains`), au lieu de dire qui a voté pour qui.
 * - L'Alpha lève la main comme les autres (sa main est dans le compte) ; `voteAlpha` dit contre qui :
 *   on y ajoute 1 voix pour que sa voix compte double.
 * - Le joueur marqué par l'Inquisiteur part avec une voix (comme au vote voix par voix).
 * - Il ne peut pas y avoir plus de mains que de votants (les morts comptent les jours pairs).
 * Égalité en tête → personne n'est éliminé.
 */
export function compterMainsLevees(
  etat: EtatPartie,
  mains: Record<JoueurId, number>,
  voteAlpha: JoueurId | null,
): ResultatVote {
  const ids = vivants(etat).map((j) => j.id);
  const votants = votantsDuJour(etat);
  const compte = voixDeDepart(etat, ids);

  let total = 0;
  for (const [cle, nombre] of Object.entries(mains)) {
    const cible = Number(cle);
    if (!Number.isInteger(nombre) || nombre < 0) throw new Error(`Nombre de mains invalide contre le siège ${cible}`);
    if (nombre === 0) continue;
    verifierCible(ids, cible, 'Le village');
    compte[cible] = (compte[cible] ?? 0) + nombre;
    total += nombre;
  }
  if (total > votants.length) {
    throw new Error(`${total} mains levées pour ${votants.length} votants`);
  }
  if (voteAlpha !== null) {
    if (alphaVivant(etat) === null) throw new Error("Il n'y a pas d'Alpha en vie");
    if (!(mains[voteAlpha] > 0)) throw new Error("L'Alpha a levé la main : compte-la contre ce joueur");
    compte[voteAlpha] += 1;
  }

  const max = Math.max(0, ...Object.values(compte));
  const enTete = Object.keys(compte)
    .map(Number)
    .filter((id) => compte[id] === max);
  return { compte, elimine: max > 0 && enTete.length === 1 ? enTete[0] : null };
}

export function appliquerJour(etat: EtatPartie, phase: PhaseJour, action: Action): EtatPartie {
  const etape = etapeJour(etat, phase);

  if (etape.type === 'election-alpha') {
    // Jour 0 : on peut repousser l'élection au premier jour (« Élire plus tard »).
    if (phase.numero === 0 && action.type === 'passer') {
      return { ...debutDeNuit(etat, 1), infoMJ: "Pas d'Alpha pour l'instant : élection au premier jour" };
    }
    if (action.type !== 'elire-alpha') throw new Error("Il faut d'abord élire l'Alpha");
    verifierCible(etape.candidats, action.cible, 'Le village');
    const info = `${nomJoueur(trouverJoueur(etat, action.cible))} est élu Alpha`;
    // Jour 0 : l'élection faite, la partie commence par la première nuit.
    if (phase.numero === 0) return { ...debutDeNuit({ ...etat, alpha: action.cible }, 1), infoMJ: info };
    return { ...etat, alpha: action.cible, infoMJ: info };
  }

  let elimine: JoueurId | null;
  switch (action.type) {
    case 'vote':
      elimine = compterVotes(etat, action.votes).elimine;
      break;
    case 'vote-main-levee':
      elimine = compterMainsLevees(etat, action.mains, action.voteAlpha).elimine;
      break;
    case 'eliminer':
      verifierCible(
        vivants(etat).map((j) => j.id),
        action.cible,
        'Le village',
      );
      elimine = action.cible;
      break;
    case 'passer':
      elimine = null;
      break;
    default:
      throw new Error("C'est l'heure du vote du village");
  }

  let suivant: EtatPartie = structuredClone(etat);
  // La marque et la voix des morts ne valent que pour le premier vote.
  suivant.marque = null;
  suivant.voixMorts = null;
  suivant.infoMJ =
    elimine === null
      ? "Personne n'est éliminé par le vote"
      : `Le village condamne ${nomJoueur(trouverJoueur(suivant, elimine))}`;

  if (elimine !== null) {
    // Le Sacrifié peut mourir à la place du condamné : on lui demande avant de tuer.
    const sacrifie = vivants(suivant).find(
      (j) => j.role === 'sacrifie' && !j.memoire.pouvoirUtilise && j.id !== elimine,
    );
    if (sacrifie) suivant.decisions.push({ type: 'sacrifice', sacrifie: sacrifie.id, condamne: elimine });
    else {
      tuer(suivant, elimine);
      suivant.infoMJ = `Le village élimine ${nomJoueur(trouverJoueur(suivant, elimine))}`;
    }
  }

  // Le Bourreau peut déclencher un second vote : on reste au jour en attendant sa réponse.
  const bourreau = vivants(suivant).find((j) => j.role === 'bourreau' && !j.memoire.pouvoirUtilise);
  if (bourreau) {
    suivant.decisions.push({ type: 'bourreau', bourreau: bourreau.id, numero: phase.numero });
    return sauterBourreauMort(suivant);
  }
  const info = suivant.infoMJ;
  return { ...debutDeNuit(suivant, phase.numero + 1), infoMJ: info };
}
