// Images des cartes (public/roles) et du blason (public/blason.webp).

/** Rôle sans illustration (rôle futur) : on montre le blason à la place, comme le veut la charte. */
export const SI_PAS_D_IMAGE = `onerror="this.onerror=null;this.src='${import.meta.env.BASE_URL}blason.webp'"`;

/**
 * Pictogrammes de l'interface (public/icones/<nom>.svg).
 * Ce sont de vraies images libres de droits (game-icons.net, CC BY 3.0, voir public/icones/CREDITS.md) :
 * pas d'emoji dans l'interface.
 */
export type NomIcone =
  | 'couronne' | 'protege' | 'occupe' | 'marque' | 'enrole' | 'charme' | 'mort' | 'victime-morts'
  | 'bougie' | 'parchemin' | 'lune' | 'soleil' | 'fin'
  | 'main-levee' | 'voix-par-voix' | 'modifier' | 'sur-mesure' | 'scanner'
  | 'oui' | 'non' | 'annuler' | 'info' | 'son-actif' | 'son-coupe' | 'musique';

/**
 * Une icône teintée par la couleur du texte (masque CSS, classe `.icone`).
 * Avec un `libelle`, elle est lue par VoiceOver ; sans, elle est décorative.
 */
export function icone(nom: NomIcone, libelle = ''): string {
  const accessibilite = libelle ? `role="img" aria-label="${libelle}"` : 'aria-hidden="true"';
  // Le masque est posé en ligne : une URL relative s'y lit depuis la page (dans style.css, elle se lirait depuis assets/).
  const url = `url('${import.meta.env.BASE_URL}icones/${nom}.svg')`;
  return `<span class="icone" style="-webkit-mask-image:${url};mask-image:${url}" ${accessibilite}></span>`;
}
