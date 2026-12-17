// Écran « Modifier la salle » : le groupe annoncé à 15 arrive à 13 ou à 16.
// Il ressemble à l'écran « Salle sur mesure » (mêmes compteurs de rôles, même aperçu du plan),
// mais part de la salle choisie : on ne retire ou n'ajoute que ce qui change, les autres sièges restent en place.
// « Valider la salle » enregistre les changements : la salle modifiée remplace la salle de base (remplacerSalle).
// Le nom de la salle se change aussi ici (champ « Nom de la salle »), et la forme de la salle
// (mêmes modèles que « Salle sur mesure ») replace les sièges d'un coup.
// Les règles (limites, cartes disponibles, plan valide) sont dans src/engine/ajustement.ts.
import {
  FORMES,
  MAX_JOUEURS,
  MIN_JOUEURS,
  ajouterRole,
  appliquerComposition,
  cartesRestantes,
  compositionConseillee,
  compterRoles,
  deplacerPupitre,
  deplacerSiege,
  disposerSelonForme,
  echangerRoles,
  equilibreSpectres,
  melangerRoles,
  retirerRole,
  tailleGroupe,
  validerPlan,
  type Forme,
  type Plan,
  type RoleId,
} from '../engine';
import { ORDRE_ROLES, aideEquilibre, apercuSalle, bouton, echapper, ligneRole } from './composants-salle';
import { icone } from './images';

export interface EtatAjustement {
  /** Salle de base, telle qu'elle était avant toute modification (elle sera remplacée à la validation). */
  prevu: Plan;
  /** Salle en cours de modification. */
  plan: Plan;
  /** Nom de la salle tel que tapé par le MJ (au départ, celui de la salle de base). */
  nom: string;
  /** Nombre de joueurs voulu : il faut autant de rôles. */
  nbVise: number;
  /**
   * Forme de salle choisie (null = sièges placés comme dans la salle de base, ou à la main).
   * Tant qu'une forme est choisie, ajouter ou retirer des sièges les replace selon cette forme.
   */
  forme: Forme | null;
  /** Premier siège touché pour un échange de rôles. */
  siegeChoisi: number | null;
  /** Prénoms qui suivent les sièges (retirer le siège 7 fait remonter ceux des sièges 8, 9…). */
  prenoms: string[];
  /** Prénoms d'avant toute modification, remis avec « Annuler les changements ». */
  prenomsPrevus: string[];
  erreur: string | null;
}

export function nouvelAjustement(prevu: Plan, prenoms: string[]): EtatAjustement {
  return {
    prevu,
    plan: structuredClone(prevu),
    nom: prevu.salle,
    nbVise: prevu.nbJoueurs,
    forme: null,
    siegeChoisi: null,
    prenoms: [...prenoms],
    prenomsPrevus: [...prenoms],
    erreur: null,
  };
}

/** Le plan est prêt à être validé : autant de rôles que de joueurs, et jouable. */
export function ajustementPret(a: EtatAjustement): boolean {
  return a.plan.nbJoueurs === a.nbVise && validerPlan(a.plan).length === 0;
}

export function ecranAjustement(a: EtatAjustement): string {
  const { plan } = a;
  const total = plan.nbJoueurs;
  const juste = total === a.nbVise;
  const compte = compterRoles(plan);
  const { actuels, conseilles } = equilibreSpectres({ ...plan, nbJoueurs: a.nbVise });
  const erreurs = juste ? validerPlan(plan) : [];
  const pret = ajustementPret(a);
  const ecart = a.nbVise - a.prevu.nbJoueurs;

  const lignes = ORDRE_ROLES.map((r) => {
    const taille = tailleGroupe(r);
    const plusPossible = cartesRestantes(plan, r) >= taille && total + taille <= MAX_JOUEURS;
    return ligneRole('aj', r, compte[r] ?? 0, plusPossible);
  }).join('');

  return `
    <header class="barre">
      <span class="phase">${icone('modifier')} Modifier la salle</span>
      ${bouton('Annuler', 'data-aj-fermer', 'discret')}
    </header>
    <main class="generateur">
      <section class="carte">
        <h2>Nom de la salle</h2>
        <input class="champ" data-aj-salle value="${echapper(a.nom)}" placeholder="ex. Salle des fêtes" autocomplete="off" aria-label="Nom de la salle">
        <p class="max">Actuellement « ${echapper(a.prevu.salle)} » à ${a.prevu.nbJoueurs} joueurs</p>

        <h2>Nombre de joueurs</h2>
        <div class="compteur grand">
          ${bouton('−', `data-aj-nb="-1" aria-label="Un joueur de moins" ${a.nbVise <= MIN_JOUEURS ? 'disabled' : ''}`, 'rond')}
          <strong>${a.nbVise}</strong>
          ${bouton('+', `data-aj-nb="1" aria-label="Un joueur de plus" ${a.nbVise >= MAX_JOUEURS ? 'disabled' : ''}`, 'rond')}
          <span class="max">${ecart === 0 ? 'comme prévu' : `${ecart > 0 ? '+' : ''}${ecart} par rapport au plan`}</span>
        </div>

        <h2>Forme de la salle</h2>
        <div class="choix-ligne">${FORMES.map((f) =>
          bouton(f.nom, `data-aj-forme="${f.id}"`, f.id === a.forme ? 'actif' : ''),
        ).join('')}</div>
        <p class="max">${
          a.forme
            ? 'Les sièges suivent cette forme, même si tu ajoutes ou retires des joueurs. Déplacer un siège à la main la quitte.'
            : 'Choisis une forme pour replacer tous les sièges d\'un coup (siège 1 en haut à gauche) : chaque siège garde son rôle.'
        }</p>
      </section>

      <section class="carte">
        <h2>Rôles <span class="${juste ? 'ok' : 'attention'}">${total} / ${a.nbVise}</span></h2>
        <p class="${conseilles === null || actuels === conseilles ? 'max' : 'attention'}">
          Spectres : ${actuels}${conseilles === null ? '' : ` — conseillé pour ${a.nbVise} joueurs : ${conseilles}`}
        </p>
        ${aideEquilibre(compte, a.nbVise)}
        ${bouton('Composition conseillée', `data-aj-conseil ${compositionConseillee(a.nbVise) ? '' : 'disabled'}`)}
        <p class="max">« Composition conseillée » met d'un coup les rôles conseillés pour ${a.nbVise} joueurs, sans bouger les sièges gardés.
          « − » retire le siège de ce rôle qui a le plus grand numéro ; « + » ajoute un siège à une place libre.</p>
        <ul class="roles">${lignes}</ul>
      </section>

      <section class="carte">
        <h2>Plan de la salle</h2>
        <p>Touche deux sièges pour échanger leurs rôles. Reste appuyé sur un siège ou sur le pupitre du MJ (le carré) pour le déplacer et le placer comme dans la vraie salle.</p>
        ${apercuSalle('aj', plan, a.siegeChoisi)}
        <div class="choix-ligne">
          ${bouton('Mélanger les rôles', 'data-aj-melanger')}
          ${bouton('Annuler les changements', 'data-aj-reinitialiser', 'discret')}
        </div>
      </section>

      ${juste ? '' : `<p class="attention">Il faut autant de rôles que de joueurs : ${total < a.nbVise ? 'ajoute' : 'retire'} ${Math.abs(a.nbVise - total)} rôle${Math.abs(a.nbVise - total) > 1 ? 's' : ''}.</p>`}
      ${erreurs.length > 0 ? `<ul class="attention">${erreurs.map((e) => `<li>${echapper(e)}</li>`).join('')}</ul>` : ''}
      ${a.erreur ? `<p class="erreur">${echapper(a.erreur)}</p>` : ''}
      <div class="choix-ligne">
        ${bouton('Valider la salle', `data-aj-valider ${pret ? '' : 'disabled'}`, 'principal')}
      </div>
      <p class="max">Valider enregistre les changements : « ${echapper(a.prevu.salle)} » à ${a.prevu.nbJoueurs} joueurs
        ${a.plan.nbJoueurs === a.prevu.nbJoueurs ? 'est mise à jour' : `est remplacée par la salle à ${a.plan.nbJoueurs} joueurs`}${
          a.nom.trim() && a.nom.trim() !== a.prevu.salle ? ` et renommée « ${echapper(a.nom.trim())} »` : ''
        }.</p>
    </main>`;
}

export type ResultatAjustement = { type: 'fermer' } | { type: 'valider' } | null;

/** Traite un clic sur l'écran « Modifier la salle ». Modifie `a`. */
export function clicAjustement(a: EtatAjustement, d: DOMStringMap): ResultatAjustement {
  a.erreur = null;
  try {
    if (d.ajFermer !== undefined) return { type: 'fermer' };
    if (d.ajValider !== undefined && ajustementPret(a)) {
      if (!a.nom.trim()) {
        a.erreur = 'Donne un nom à la salle';
        return null;
      }
      a.plan = { ...a.plan, salle: a.nom.trim() };
      return { type: 'valider' };
    }

    if (d.ajNb !== undefined) {
      a.nbVise = Math.min(MAX_JOUEURS, Math.max(MIN_JOUEURS, a.nbVise + Number(d.ajNb)));
    } else if (d.ajMoins !== undefined) {
      const { plan, retires } = retirerRole(a.plan, d.ajMoins as RoleId);
      for (const numero of retires) a.prenoms.splice(numero - 1, 1);
      a.plan = plan;
      a.siegeChoisi = null;
    } else if (d.ajPlus !== undefined) {
      a.plan = ajouterRole(a.plan, d.ajPlus as RoleId);
      a.siegeChoisi = null;
    } else if (d.ajSiege !== undefined) {
      const n = Number(d.ajSiege);
      if (a.siegeChoisi === null) a.siegeChoisi = n;
      else {
        if (a.siegeChoisi !== n) a.plan = echangerRoles(a.plan, a.siegeChoisi, n);
        a.siegeChoisi = null;
      }
    } else if (d.ajConseil !== undefined) {
      const compo = compositionConseillee(a.nbVise);
      if (compo) {
        const { plan, retires } = appliquerComposition(a.plan, compo);
        for (const numero of retires) a.prenoms.splice(numero - 1, 1);
        a.plan = plan;
        a.siegeChoisi = null;
      }
    } else if (d.ajForme !== undefined) {
      a.forme = d.ajForme as Forme;
      a.siegeChoisi = null;
    } else if (d.ajMelanger !== undefined) {
      a.plan = melangerRoles(a.plan);
      a.siegeChoisi = null;
    } else if (d.ajReinitialiser !== undefined) {
      a.plan = structuredClone(a.prevu);
      a.nom = a.prevu.salle;
      a.nbVise = a.prevu.nbJoueurs;
      a.forme = null;
      a.prenoms = [...a.prenomsPrevus];
      a.siegeChoisi = null;
    }
    // Une forme est choisie : les sièges la suivent (nouvelle forme, siège ajouté ou retiré).
    if (a.forme && (d.ajForme !== undefined || d.ajMoins !== undefined || d.ajPlus !== undefined || d.ajConseil !== undefined)) {
      a.plan = disposerSelonForme(a.plan, a.forme);
    }
  } catch (e) {
    a.erreur = e instanceof Error ? e.message : String(e);
  }
  return null;
}

/** Le MJ a lâché un siège à un nouvel endroit. */
export function deplacerDansAjustement(a: EtatAjustement, numero: number, position: { x: number; y: number }): void {
  a.plan = deplacerSiege(a.plan, numero, position);
  a.forme = null; // placé à la main : les sièges ne suivent plus la forme
}

/** Le MJ a lâché le pupitre à un nouvel endroit. */
export function deplacerPupitreDansAjustement(a: EtatAjustement, position: { x: number; y: number }): void {
  a.plan = deplacerPupitre(a.plan, position);
  a.forme = null; // sinon le prochain siège ajouté remettrait le pupitre à sa place par défaut
}
