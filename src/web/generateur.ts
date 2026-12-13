// Écran « salle sur mesure » : le MJ choisit le nombre de joueurs, la forme et les rôles,
// l'appli tire les rôles sur les sièges, il peut retoucher puis enregistrer.
import {
  FORMES,
  MAX_COMPOSITION_CONSEILLEE,
  MIN_JOUEURS,
  ROLES,
  compositionConseillee,
  deplacerPupitre,
  deplacerSiege,
  echangerRoles,
  genererPlan,
  maxJoueursPossible,
  totalComposition,
  type Composition,
  type Forme,
  type Plan,
  type RoleId,
} from '../engine';
import { ORDRE_ROLES, aideEquilibre, apercuSalle, bouton, echapper, ligneRole } from './composants-salle';
import { icone } from './images';

export interface EtatGenerateur {
  salle: string;
  nbJoueurs: number;
  forme: Forme;
  composition: Composition;
  plan: Plan | null;
  /**
   * Positions des sièges déplacés à la main (dans l'ordre des sièges).
   * Un nouveau tirage les garde ; changer la forme ou le nombre de joueurs les oublie.
   */
  positions: Plan['sieges'][number]['position'][] | null;
  /** Pupitre du MJ déplacé à la main : gardé comme les sièges (null = place par défaut). */
  pupitre: Plan['sieges'][number]['position'] | null;
  /** Premier siège touché pour un échange de rôles. */
  siegeChoisi: number | null;
  erreur: string | null;
}

export function nouveauGenerateur(): EtatGenerateur {
  return {
    salle: '',
    nbJoueurs: 10,
    forme: 'ovale',
    composition: compositionConseillee(10) ?? {},
    plan: null,
    positions: null,
    pupitre: null,
    siegeChoisi: null,
    erreur: null,
  };
}

export function ecranGenerateur(g: EtatGenerateur): string {
  const total = totalComposition(g.composition);
  const juste = total === g.nbJoueurs;
  const max = maxJoueursPossible();
  const conseilDispo = compositionConseillee(g.nbJoueurs) !== null;

  return `
    <header class="barre">
      <span class="phase">${icone('sur-mesure')} Salle sur mesure</span>
      ${bouton('Annuler', 'data-gen-fermer', 'discret')}
    </header>
    <main class="generateur">
      <section class="carte">
        <h2>Nom de la salle</h2>
        <input class="champ" data-gen-salle value="${echapper(g.salle)}" placeholder="ex. Salle des fêtes" autocomplete="off">

        <h2>Nombre de joueurs</h2>
        <div class="compteur grand">
          ${bouton('−', `data-gen-nb="-1" ${g.nbJoueurs <= MIN_JOUEURS ? 'disabled' : ''}`, 'rond')}
          <strong>${g.nbJoueurs}</strong>
          ${bouton('+', `data-gen-nb="1" ${g.nbJoueurs >= max ? 'disabled' : ''}`, 'rond')}
          <span class="max">de ${MIN_JOUEURS} à ${max}</span>
        </div>

        <h2>Forme de la salle</h2>
        <div class="choix-ligne">${FORMES.map((f) =>
          bouton(f.nom, `data-gen-forme="${f.id}"`, f.id === g.forme ? 'actif' : ''),
        ).join('')}</div>
      </section>

      <section class="carte">
        <h2>Rôles <span class="${juste ? 'ok' : 'attention'}">${total} / ${g.nbJoueurs}</span></h2>
        <ul class="roles">${ORDRE_ROLES.map((r) => {
          const n = g.composition[r] ?? 0;
          const pas = r === 'trinite' || r === 'doubles' ? ROLES[r].cartes : 1;
          return ligneRole('gen', r, n, n + pas <= ROLES[r].cartes);
        }).join('')}</ul>
        ${aideEquilibre(g.composition, g.nbJoueurs)}
        ${bouton('Composition conseillée', `data-gen-conseil ${conseilDispo ? '' : 'disabled'}`)}
        ${
          conseilDispo
            ? ''
            : `<p class="max">Pas encore de composition conseillée au-delà de ${MAX_COMPOSITION_CONSEILLEE} joueurs : choisis les rôles toi-même.</p>`
        }
      </section>

      <section class="carte">
        <h2>Tirage des rôles sur les sièges</h2>
        ${bouton(g.plan ? 'Mélanger à nouveau' : 'Tirer les rôles', `data-gen-tirer ${juste ? '' : 'disabled'}`, 'principal')}
        ${juste ? '' : `<p class="attention">Il faut autant de rôles que de joueurs.</p>`}
        ${
          g.plan
            ? `<p>Touche deux sièges pour échanger leurs rôles. Reste appuyé sur un siège ou sur le pupitre du MJ (le carré) pour le déplacer et le placer comme dans la vraie salle.</p>
               ${apercuSalle('gen', g.plan, g.siegeChoisi)}`
            : ''
        }
      </section>

      ${g.erreur ? `<p class="erreur">${echapper(g.erreur)}</p>` : ''}
      ${bouton('Enregistrer la salle', `data-gen-enregistrer ${g.plan ? '' : 'disabled'}`, 'principal')}
    </main>`;
}

export type ResultatClic = { type: 'fermer' } | { type: 'enregistrer'; plan: Plan } | null;

/** Traite un clic sur l'écran du générateur. Modifie `g`. */
export function clicGenerateur(g: EtatGenerateur, d: DOMStringMap): ResultatClic {
  g.erreur = null;
  const pas = Number(d.pas ?? 1);

  if (d.genFermer !== undefined) return { type: 'fermer' };

  if (d.genNb !== undefined) {
    g.nbJoueurs = Math.min(maxJoueursPossible(), Math.max(MIN_JOUEURS, g.nbJoueurs + Number(d.genNb)));
    // Chaque taille repart de sa composition conseillée (équilibrée par simulation, docs/compositions.md).
    // S'il n'y en avait pas, on garderait les rôles déjà choisis et le MJ compléterait.
    g.composition = compositionConseillee(g.nbJoueurs) ?? g.composition;
    g.plan = null;
    g.positions = null;
    g.pupitre = null;
  } else if (d.genForme !== undefined) {
    g.forme = d.genForme as Forme;
    g.positions = null; // nouvelle forme : on repart de sa disposition
    g.pupitre = null;
    if (g.plan) g.plan = tirer(g);
  } else if (d.genPlus !== undefined) {
    const role = d.genPlus as RoleId;
    g.composition = { ...g.composition, [role]: (g.composition[role] ?? 0) + pas };
    g.plan = null;
  } else if (d.genMoins !== undefined) {
    const role = d.genMoins as RoleId;
    g.composition = { ...g.composition, [role]: Math.max(0, (g.composition[role] ?? 0) - pas) };
    g.plan = null;
  } else if (d.genConseil !== undefined) {
    g.composition = compositionConseillee(g.nbJoueurs) ?? g.composition;
    g.plan = null;
  } else if (d.genTirer !== undefined) {
    g.plan = tirer(g);
    g.siegeChoisi = null;
  } else if (d.genSiege !== undefined && g.plan) {
    const n = Number(d.genSiege);
    if (g.siegeChoisi === null) g.siegeChoisi = n;
    else {
      if (g.siegeChoisi !== n) g.plan = echangerRoles(g.plan, g.siegeChoisi, n);
      g.siegeChoisi = null;
    }
  } else if (d.genEnregistrer !== undefined && g.plan) {
    if (!g.salle.trim()) {
      g.erreur = 'Donne un nom à la salle';
      return null;
    }
    const nom = g.salle.trim();
    return { type: 'enregistrer', plan: { ...g.plan, salle: nom, id: `${nom}-${g.plan.nbJoueurs}` } };
  }
  return null;
}

/** Tire les rôles ; on garde un nom provisoire tant que la salle n'est pas nommée. */
function tirer(g: EtatGenerateur): Plan | null {
  try {
    return genererPlan({
      salle: g.salle.trim() || 'Sans nom',
      forme: g.forme,
      composition: g.composition,
      positions: g.positions ?? undefined,
      pupitre: g.pupitre ?? undefined,
    });
  } catch (e) {
    g.erreur = e instanceof Error ? e.message : String(e);
    return null;
  }
}

/** Le MJ a lâché un siège à un nouvel endroit : on le garde pour les prochains tirages. */
export function deplacerDansGenerateur(g: EtatGenerateur, numero: number, position: { x: number; y: number }): void {
  if (!g.plan) return;
  g.plan = deplacerSiege(g.plan, numero, position);
  g.positions = g.plan.sieges.map((s) => s.position);
}

/** Le MJ a lâché le pupitre à un nouvel endroit : on le garde pour les prochains tirages. */
export function deplacerPupitreDansGenerateur(g: EtatGenerateur, position: { x: number; y: number }): void {
  if (!g.plan) return;
  g.plan = deplacerPupitre(g.plan, position);
  g.pupitre = g.plan.pupitre ?? null;
}
