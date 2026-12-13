// Chronomètre du vote du village : le MJ le lance et l'arrête à la main pour cadrer la discussion.
// Aucune règle du jeu ici : c'est un outil de l'interface. Ce fichier ne touche pas au DOM
// (main.ts l'affiche et le fait avancer), pour pouvoir le tester.

/** Temps déjà compté pendant les périodes arrêtées, et début de la période en cours (null = arrêté). */
export interface Chrono {
  cumulMs: number;
  departMs: number | null;
}

export function nouveauChrono(): Chrono {
  return { cumulMs: 0, departMs: null };
}

export function enMarche(c: Chrono): boolean {
  return c.departMs !== null;
}

/** Temps écoulé, en millisecondes, à l'instant `maintenant`. */
export function tempsEcoule(c: Chrono, maintenant: number): number {
  return c.cumulMs + (c.departMs === null ? 0 : Math.max(0, maintenant - c.departMs));
}

/** Lance le chrono s'il est arrêté, l'arrête (sans le remettre à zéro) s'il tourne. */
export function basculerChrono(c: Chrono, maintenant: number): Chrono {
  return c.departMs === null
    ? { cumulMs: c.cumulMs, departMs: maintenant }
    : { cumulMs: tempsEcoule(c, maintenant), departMs: null };
}

/** Durée lisible : « 0:07 », « 2:45 », « 1:02:03 » au-delà d'une heure. */
export function formaterDuree(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const heures = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secondes = String(total % 60).padStart(2, '0');
  return heures > 0 ? `${heures}:${String(minutes).padStart(2, '0')}:${secondes}` : `${minutes}:${secondes}`;
}
