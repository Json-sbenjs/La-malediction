// Générateur de salle et ajustement avant la partie : rester appuyé sur un siège (ou sur le pupitre du MJ),
// puis le faire glisser pour le placer comme dans la vraie salle. Un appui court reste un simple toucher
// (échange de rôles dans le générateur, choix du siège dans l'ajustement).

import { SALLE } from './echelle-salle';

/** Durée d'appui avant de pouvoir déplacer un siège (ms). */
const APPUI_LONG = 350;
/** Si le doigt bouge plus que ça avant la fin de l'appui long, ce n'est pas un déplacement. */
const TOLERANCE = 10;

/** Taille de la salle à l'écran (pt), d'après son échelle (--echelle-salle, voir echelle-salle.ts). */
function tailleSalleAffichee(): { largeur: number; hauteur: number } {
  const echelle = Number(getComputedStyle(document.documentElement).getPropertyValue('--echelle-salle')) || 1;
  return { largeur: SALLE.largeur * echelle, hauteur: SALLE.hauteur * echelle };
}

/**
 * Nouvelle position du plan (0 à 100) quand le doigt a bougé de (dx, dy) pt depuis la saisie.
 * On part de la position du siège au moment de la saisie et on ajoute le déplacement du doigt :
 * on ne mesure pas la salle avec getBoundingClientRect, que Safari sur iPad calcule mal quand la salle est
 * agrandie par `zoom` (échelle ≠ 1, donc en portrait) : le siège partait tout en haut et ne descendait plus.
 * Le placement des sièges dans style.css (.siege) est
 *   left = 4 % + x × 0,92 %   et   top = 8 % + y × 0,84 %
 * donc 1 % de la salle vaut 1 / 0,92 en x et 1 / 0,84 en y.
 */
export function versPlan(
  depart: { x: number; y: number },
  dx: number,
  dy: number,
  salle: { largeur: number; hauteur: number },
): { x: number; y: number } {
  const borne = (v: number) => Math.min(100, Math.max(0, v));
  return {
    x: borne(depart.x + (dx / salle.largeur) * 100 / 0.92),
    y: borne(depart.y + (dy / salle.hauteur) * 100 / 0.84),
  };
}

/** Après un lâcher, le clic qui le suit (s'il arrive) n'est pas un échange de rôles. */
const DELAI_CLIC_APRES_LACHER = 300;
let ignorerClicJusqua = 0;

/**
 * Vrai pour le clic qui suit juste un déplacement : il ne doit pas compter comme un échange de rôles.
 * Le navigateur n'envoie pas toujours ce clic (l'élément saisi est redessiné au lâcher) :
 * on ne l'attend donc que peu de temps, sinon le vrai clic suivant serait perdu.
 */
export function clicApresDeplacement(): boolean {
  const resultat = performance.now() < ignorerClicJusqua;
  ignorerClicJusqua = 0;
  return resultat;
}

/** Ce qu'on déplace : un siège (son numéro) ou le pupitre du MJ. */
export type CibleDeplacement = number | 'pupitre';

/**
 * Active le déplacement des éléments marqués `data-deplacable` dans `racine` :
 * `data-deplacable="<numéro du siège>"` pour un siège, `data-deplacable="pupitre"` pour le pupitre du MJ.
 * `deplace` reçoit la cible et sa nouvelle position quand on la lâche
 * (null si le geste est interrompu : il suffit alors de réafficher).
 */
export function activerDeplacement(
  racine: HTMLElement,
  deplace: (cible: CibleDeplacement, position: { x: number; y: number } | null) => void,
): void {
  racine.addEventListener('pointerdown', (evt) => {
    const siege = (evt.target as HTMLElement).closest<HTMLElement>('[data-deplacable]');
    const salle = siege?.closest<HTMLElement>('.salle');
    if (!siege || !salle || evt.button !== 0) return;

    const depart = { x: evt.clientX, y: evt.clientY };
    let saisi = false;
    let position: { x: number; y: number } | null = null;
    // Position du siège au moment de la saisie (ses --x / --y), et doigt à ce moment-là.
    let origine = { x: 50, y: 50 };
    let doigt = depart;
    let dernier = depart; // dernière position du doigt connue avant la saisie

    const minuterie = window.setTimeout(() => {
      saisi = true;
      origine = {
        x: Number(siege.style.getPropertyValue('--x') || 50),
        y: Number(siege.style.getPropertyValue('--y') || 50),
      };
      doigt = dernier;
      siege.classList.add('saisi');
      siege.setPointerCapture(evt.pointerId);
    }, APPUI_LONG);

    const bouger = (e: PointerEvent) => {
      if (e.pointerId !== evt.pointerId) return;
      if (!saisi) {
        dernier = { x: e.clientX, y: e.clientY };
        if (Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > TOLERANCE) finir(false);
        return;
      }
      e.preventDefault();
      position = versPlan(origine, e.clientX - doigt.x, e.clientY - doigt.y, tailleSalleAffichee());
      siege.style.setProperty('--x', String(position.x));
      siege.style.setProperty('--y', String(position.y));
    };

    const finir = (valider: boolean) => {
      window.clearTimeout(minuterie);
      racine.removeEventListener('pointermove', bouger);
      racine.removeEventListener('pointerup', lacher);
      racine.removeEventListener('pointercancel', annuler);
      if (!saisi) return;
      siege.classList.remove('saisi');
      ignorerClicJusqua = performance.now() + DELAI_CLIC_APRES_LACHER; // le clic qui suit le lâcher n'est pas un échange de rôles
      const cible = siege.dataset.deplacable === 'pupitre' ? 'pupitre' : Number(siege.dataset.deplacable);
      deplace(cible, valider ? position : null);
    };
    const lacher = (e: PointerEvent) => e.pointerId === evt.pointerId && finir(true);
    const annuler = (e: PointerEvent) => e.pointerId === evt.pointerId && finir(false);

    racine.addEventListener('pointermove', bouger);
    racine.addEventListener('pointerup', lacher);
    racine.addEventListener('pointercancel', annuler);
  });

  // Appui long sur iPad : pas de menu contextuel ni de loupe sur les sièges (et le pupitre) déplaçables.
  racine.addEventListener('contextmenu', (evt) => {
    if ((evt.target as HTMLElement).closest('[data-deplacable]')) evt.preventDefault();
  });
}
