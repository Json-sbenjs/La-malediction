// Chronomètre du vote du village (src/web/chrono.ts, docs/deroule-partie.md § 6).
import { describe, expect, it } from 'vitest';
import { basculerChrono, enMarche, formaterDuree, nouveauChrono, tempsEcoule } from '../../src/web/chrono';

describe('chronomètre du vote', () => {
  it('part arrêté, à 0:00', () => {
    const c = nouveauChrono();
    expect(enMarche(c)).toBe(false);
    expect(tempsEcoule(c, 99_000)).toBe(0);
  });

  it('compte le temps une fois lancé', () => {
    const c = basculerChrono(nouveauChrono(), 1_000);
    expect(enMarche(c)).toBe(true);
    expect(tempsEcoule(c, 46_000)).toBe(45_000);
  });

  it("arrêté, il ne bouge plus ; relancé, il reprend où il s'était arrêté", () => {
    let c = basculerChrono(nouveauChrono(), 0);
    c = basculerChrono(c, 30_000); // arrêt à 30 s
    expect(enMarche(c)).toBe(false);
    expect(tempsEcoule(c, 90_000)).toBe(30_000);
    c = basculerChrono(c, 100_000); // reprise
    expect(tempsEcoule(c, 110_000)).toBe(40_000);
  });

  it('affiche minutes:secondes, et les heures au-delà', () => {
    expect(formaterDuree(0)).toBe('0:00');
    expect(formaterDuree(7_900)).toBe('0:07');
    expect(formaterDuree(165_000)).toBe('2:45');
    expect(formaterDuree(3_723_000)).toBe('1:02:03');
  });
});
