// Garde-fou : la salle est dessinée à 712 × 713 pt (sa taille sur l'iPad 8 en paysage) et agrandie ou réduite
// d'un bloc sur les autres écrans par --echelle-salle (src/web/echelle-salle.ts). Elle a ainsi le même aspect
// sur PC et sur tablette, et la même taille dans la partie, « Salle sur mesure » et « Modifier la salle »
// (docs/tablette.md). La taille réelle à l'écran se mesure avec outils/mise-en-page-ipad.mjs ;
// ce test vérifie que le CSS ne s'en écarte pas.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SALLE } from '../../src/web/echelle-salle';

const CSS = readFileSync(join(import.meta.dirname, '../../src/web/style.css'), 'utf8');

/** Les règles CSS dont le sélecteur vise une salle (`.salle` seule, pas `.salle .siege` ni `.salle.dense .siege`). */
function reglesDeLaSalle(): { selecteur: string; corps: string }[] {
  return [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selecteur, corps]) => ({ selecteur: selecteur.replace(/\/\*[\s\S]*?\*\//g, '').trim(), corps }))
    .filter(({ selecteur }) => selecteur.split(',').some((s) => /\.salle(\.[\w-]+)*\s*$/.test(s.trim())));
}

describe('taille de la salle', () => {
  it('712 × 713 pt à l\'échelle 1, dans le CSS comme dans le calcul de l\'échelle', () => {
    expect(SALLE).toEqual({ largeur: 712, hauteur: 713 });
    expect(CSS).toMatch(/--salle-largeur:\s*712px;/);
    expect(CSS).toMatch(/--salle-hauteur:\s*713px;/);
  });

  it('la règle .salle garde sa taille et s\'agrandit d\'un bloc avec --echelle-salle', () => {
    const salle = reglesDeLaSalle().find(({ selecteur }) => selecteur === '.salle');
    expect(salle?.corps).toMatch(/width:\s*var\(--salle-largeur\);/);
    expect(salle?.corps).toMatch(/height:\s*var\(--salle-hauteur\);/);
    expect(salle?.corps).toMatch(/zoom:\s*var\(--echelle-salle,\s*1\);/);
  });

  it("aucun écran ne change la taille de la salle autrement (ni largeur, ni hauteur, ni zoom)", () => {
    const fautives = reglesDeLaSalle()
      .filter(({ selecteur }) => selecteur !== '.salle')
      .filter(({ corps }) => /(^|[;\s])(width|height|max-width|max-height|min-width|min-height|aspect-ratio|zoom|transform|scale)\s*:/.test(corps))
      .map(({ selecteur }) => selecteur);
    expect(fautives).toEqual([]);
  });
});
