// Échelle de la salle selon l'écran (src/web/echelle-salle.ts, docs/tablette.md) :
// 712 × 713 pt sur l'iPad 8 en paysage, dans l'appli comme dans Safari ; ailleurs, la même salle à l'échelle.
import { describe, expect, it } from 'vitest';
import { SALLE, echelleSalle } from '../../src/web/echelle-salle';

const taille = (echelle: number) => ({
  largeur: Math.round(SALLE.largeur * echelle),
  hauteur: Math.round(SALLE.hauteur * echelle),
});

describe('échelle de la salle', () => {
  it("iPad 8 en paysage, appli installée : 712 × 713 (échelle 1), même avec la barre d'état", () => {
    expect(echelleSalle(1080, 810)).toBe(1);
    expect(echelleSalle(1080, 810, 20)).toBe(1);
  });

  it('iPad 8 en paysage, Safari (moins haut) : 712 × 713 aussi', () => {
    expect(echelleSalle(1080, 740)).toBe(1);
  });

  it('PC 1920 × 1080 : plus grande, et tient en hauteur sous la barre du haut', () => {
    const e = echelleSalle(1920, 1080);
    expect(e).toBeGreaterThan(1);
    expect(taille(e).hauteur).toBeLessThanOrEqual(1080 - 65 - 2 * 16);
    expect(taille(e).largeur).toBeLessThanOrEqual(1920 - 380 - 24 - 2 * 16);
  });

  it('PC 1366 × 768 : plus petite que sur l\'iPad, pour tenir en hauteur', () => {
    const e = echelleSalle(1366, 768);
    expect(e).toBeLessThan(1);
    expect(taille(e).hauteur).toBeLessThanOrEqual(768 - 65 - 2 * 16);
  });

  it('portrait et téléphone : la largeur de l\'écran, marges comprises', () => {
    expect(taille(echelleSalle(810, 1080)).largeur).toBe(810 - 4 * 16);
    expect(taille(echelleSalle(390, 844)).largeur).toBe(390 - 4 * 16);
  });

  it('la proportion 712 / 713 ne change jamais', () => {
    for (const [l, h] of [[1920, 1080], [1366, 768], [810, 1080], [390, 844]]) {
      const e = echelleSalle(l, h);
      expect((SALLE.largeur * e) / (SALLE.hauteur * e)).toBeCloseTo(712 / 713, 10);
    }
  });
});
