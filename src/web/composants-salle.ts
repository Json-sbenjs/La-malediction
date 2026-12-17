// Morceaux d'écran partagés par « Salle sur mesure » (generateur.ts) et « Modifier la salle » (ajustement.ts),
// pour que les deux écrans se ressemblent : ligne d'un rôle avec son compteur − / +, aperçu du plan,
// comparaison avec la composition conseillée.
import {
  ROLES,
  ecartAvecConseillee,
  positionPupitre,
  tauxAConfirmer,
  villageGagneConseille,
  type Composition,
  type EcartRole,
  type Plan,
  type RoleId,
} from '../engine';
import { densite } from './densite';
import { SI_PAS_D_IMAGE } from './images';

/** Ordre d'affichage des rôles dans les compteurs de composition. */
export const ORDRE_ROLES: RoleId[] = [
  'spectre', 'pelerin', 'oracle', 'protecteur', 'sainte', 'courtisane', 'instinct', 'vipere',
  'main-noire', 'anatheme', 'adepte', 'usurpateur', 'trinite',
  'devoue', 'augure', 'inquisiteur', 'medium', 'enchanteur', 'sacrifie', 'bourreau', 'doubles',
  'originel', 'maudit', 'sectaire', 'envouteur', 'necromancien',
];

export function echapper(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function bouton(texte: string, attrs: string, classe = ''): string {
  return `<button type="button" class="${classe}" ${attrs}>${texte}</button>`;
}

/**
 * Ligne d'un rôle : vignette, nom, compteur − / + et nombre de cartes.
 * `prefixe` donne les attributs des boutons : `data-<prefixe>-moins="role"` et `data-<prefixe>-plus="role"`.
 */
export function ligneRole(prefixe: string, role: RoleId, n: number, plusPossible: boolean): string {
  const def = ROLES[role];
  // La Trinité va par 3 et les Doubles par 2 : le groupe entier ou rien.
  const pas = role === 'trinite' || role === 'doubles' ? def.cartes : 1;
  return `
    <li class="ligne-role camp-${def.camp}">
      <img class="vignette" src="${import.meta.env.BASE_URL}roles/${role}.webp" alt="" ${SI_PAS_D_IMAGE}>
      <span class="nom-role">${echapper(def.nom)}</span>
      <span class="compteur">
        ${bouton('−', `data-${prefixe}-moins="${role}" data-pas="${pas}" aria-label="Un ${echapper(def.nom)} de moins" ${n === 0 ? 'disabled' : ''}`, 'rond')}
        <strong>${n}</strong>
        ${bouton('+', `data-${prefixe}-plus="${role}" data-pas="${pas}" aria-label="Un ${echapper(def.nom)} de plus" ${plusPossible ? '' : 'disabled'}`, 'rond')}
      </span>
      <span class="max">/ ${def.cartes}</span>
    </li>`;
}

/**
 * Aperçu du plan : sièges touchables (`data-<prefixe>-siege`) et déplaçables par appui long.
 * `choisi` = siège touché en premier pour un échange de rôles.
 */
export function apercuSalle(prefixe: string, plan: Plan, choisi: number | null): string {
  const sieges = plan.sieges
    .map(
      (s) => `
      <button type="button" class="siege actif camp-${ROLES[s.role].camp} ${choisi === s.numero ? 'choisi' : ''}"
        data-${prefixe}-siege="${s.numero}" data-deplacable="${s.numero}" style="--x:${s.position.x};--y:${s.position.y}">
        <img class="vignette" src="${import.meta.env.BASE_URL}roles/${s.role}.webp" alt="" draggable="false" ${SI_PAS_D_IMAGE}>
        <span class="num">${s.numero}</span>
        <span class="role">${echapper(ROLES[s.role].nom)}</span>
      </button>`,
    )
    .join('');
  return `<section class="salle ${densite(plan.nbJoueurs)}" aria-label="Aperçu de la salle">${pupitreMJ(plan, true)}${sieges}</section>`;
}

/**
 * Pupitre du MJ : point de repère fixe de la salle, une photo de pupitre vue du dessus dans un petit carré
 * (public/salle/pupitre-mj.webp). Carré, il ne se confond pas avec les sièges.
 * `deplacable` : dans « Salle sur mesure » et « Modifier la salle », on le place par appui long comme un siège.
 */
export function pupitreMJ(plan: Plan, deplacable: boolean): string {
  const { x, y } = positionPupitre(plan);
  return `
      <div class="pupitre" role="img" aria-label="Pupitre du MJ" title="Pupitre du MJ"
        ${deplacable ? 'data-deplacable="pupitre"' : ''} style="--x:${x};--y:${y}">
        <img src="${import.meta.env.BASE_URL}salle/pupitre-mj.webp" alt="" draggable="false">
      </div>`;
}

/** « Pèlerin ×2 » ou « Alpha » : un rôle et un nombre de cartes, dans l'ordre des compteurs. */
function listeRoles(ecarts: EcartRole[], nombre: (e: EcartRole) => number): string {
  return ecarts
    .sort((a, b) => ORDRE_ROLES.indexOf(a.role) - ORDRE_ROLES.indexOf(b.role))
    .map((e) => `${echapper(ROLES[e.role].nom)}${nombre(e) > 1 ? ` ×${nombre(e)}` : ''}`)
    .join(', ');
}

/**
 * Aide à l'équilibre (simulation de décembre 2026, docs/compositions.md) : compare la composition choisie
 * à la composition conseillée pour ce nombre de joueurs et dit ce qui change.
 * L'appli informe : le MJ choisit les rôles avec les compteurs − / +, ou met tout d'un coup avec « Composition conseillée ».
 * Rien n'est affiché s'il n'y a pas de composition conseillée à ce nombre de joueurs.
 */
export function aideEquilibre(composition: Composition, nbJoueurs: number): string {
  const ecarts = ecartAvecConseillee(composition, nbJoueurs);
  const taux = villageGagneConseille(nbJoueurs);
  if (ecarts === null || taux === null) return '';
  // Taux mesuré avec l'ancienne carte Alpha : on le donne comme une estimation.
  const part = `${tauxAConfirmer(nbJoueurs) ? 'environ ' : ''}${taux} %`;
  if (ecarts.length === 0) {
    return `<p class="equilibre ok">Composition conseillée pour ${nbJoueurs} joueurs :
      testée en simulation, le village gagne ${part} des parties.</p>`;
  }
  const enTrop = ecarts.filter((e) => e.actuels > e.conseilles);
  const manquants = ecarts.filter((e) => e.actuels < e.conseilles);
  return `<div class="equilibre attention">
      <p>Écart avec la composition conseillée pour ${nbJoueurs} joueurs (le village y gagne ${part} des parties en simulation) :</p>
      <ul>
        ${enTrop.length > 0 ? `<li>en trop : ${listeRoles(enTrop, (e) => e.actuels - e.conseilles)}</li>` : ''}
        ${manquants.length > 0 ? `<li>manquants : ${listeRoles(manquants, (e) => e.conseilles - e.actuels)}</li>` : ''}
      </ul>
    </div>`;
}
