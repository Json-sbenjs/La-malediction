// Échelle de la salle : la même salle sur tous les appareils, agrandie ou réduite d'un bloc.
//
// La salle est dessinée une seule fois, à 712 × 713 pt : la taille qu'elle a sur l'iPad 8 du MJ en paysage
// (appli installée comme dans Safari). Sur les autres écrans, elle est agrandie ou réduite en entier
// (sièges, textes, vignettes, pupitre) par `zoom: var(--echelle-salle)` dans style.css : le plan a le même
// aspect sur PC et sur tablette, et il a la même taille dans « Salle sur mesure », « Modifier la salle »
// et pendant la partie. Voir docs/tablette.md.

/** Taille de la salle à l'échelle 1 (iPad 8 en paysage), en pt. Doit rester égale à --salle-largeur / --salle-hauteur. */
export const SALLE = { largeur: 712, hauteur: 713 } as const;

// Mesures de la mise en page, à garder d'accord avec style.css (.partie, .panneau, .barre, .generateur, .carte).
/** Marge de l'écran (gauche, droite, haut, bas). */
const MARGE = 16;
/** Barre du haut : bouton de 48 + marges de 2 × 8 + filet de 1. */
const BARRE = 65;
/** Tablette en paysage (900 à 1199 pt de large) : panneau de 320, écart de 16. */
const TABLETTE = { panneau: 320, ecart: 16 };
/** PC et grands écrans (1200 pt et plus) : panneau de 380, écart de 24. */
const GRAND_ECRAN = { panneau: 380, ecart: 24 };

/**
 * Échelle de la salle pour un écran de `largeur` × `hauteur` (en pt CSS), `hautEcran` = barre d'état de l'iPad.
 * - De 900 à 1199 pt de large (iPad 8 en paysage) : la salle prend la largeur libre à côté du panneau,
 *   soit 712 pt (échelle 1) sur l'iPad 8, dans l'appli comme dans Safari (où la page défile un peu).
 * - 1200 pt et plus (PC, grands iPad) : la plus grande salle qui tient à la fois en largeur à côté du panneau
 *   et en hauteur sous la barre du haut.
 * - Moins de 900 pt (portrait, téléphone) : la salle prend la largeur de l'écran, panneau dessous.
 */
export function echelleSalle(largeur: number, hauteur: number, hautEcran = 0): number {
  if (largeur < 900) {
    // Écran du générateur : marges de la page et de la carte (2 × 16 de chaque côté).
    return (largeur - 4 * MARGE) / SALLE.largeur;
  }
  const { panneau, ecart } = largeur < 1200 ? TABLETTE : GRAND_ECRAN;
  const parLaLargeur = (largeur - panneau - ecart - 2 * MARGE) / SALLE.largeur;
  if (largeur < 1200) return parLaLargeur;
  const parLaHauteur = (hauteur - hautEcran - BARRE - 2 * MARGE) / SALLE.hauteur;
  return Math.min(parLaLargeur, parLaHauteur);
}

/** Hauteur de la barre d'état de l'iPad (env(safe-area-inset-top), lue dans --haut-ecran). */
function hautEcran(): number {
  const sonde = document.createElement('div');
  sonde.style.cssText = 'position:absolute;visibility:hidden;height:var(--haut-ecran)';
  document.body.append(sonde);
  const h = sonde.getBoundingClientRect().height;
  sonde.remove();
  return h;
}

/** Calcule l'échelle de la salle pour l'écran et la tient à jour quand il change (rotation, fenêtre redimensionnée). */
export function suivreEchelleSalle(): void {
  const appliquer = () => {
    const echelle = echelleSalle(window.innerWidth, window.innerHeight, hautEcran());
    document.documentElement.style.setProperty('--echelle-salle', String(Math.round(echelle * 10000) / 10000));
  };
  appliquer();
  window.addEventListener('resize', appliquer);
}
