// Garde-fou : la salle fait 712 × 713 pt sur tous les appareils, pendant la partie comme dans
// « Salle sur mesure » et « Modifier la salle » (docs/tablette.md). Le MJ place les sièges sur le plan
// tel qu'il le verra en jouant, quel que soit l'appareil où la salle a été créée.
// La taille réelle à l'écran se mesure avec outils/mise-en-page-ipad.mjs ; ce test vérifie que le CSS ne s'en écarte pas.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CSS = readFileSync(join(import.meta.dirname, '../../src/web/style.css'), 'utf8');

/** Les règles CSS dont le sélecteur vise une salle (`.salle` seule, pas `.salle .siege` ni `.salle.dense .siege`). */
function reglesDeLaSalle(): { selecteur: string; corps: string }[] {
  return [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selecteur, corps]) => ({ selecteur: selecteur.replace(/\/\*[\s\S]*?\*\//g, '').trim(), corps }))
    .filter(({ selecteur }) => selecteur.split(',').some((s) => /\.salle(\.[\w-]+)*\s*$/.test(s.trim())));
}

describe('taille de la salle', () => {
  it('712 × 713 pt, la même partout', () => {
    expect(CSS).toMatch(/--salle-largeur:\s*712px;/);
    expect(CSS).toMatch(/--salle-hauteur:\s*713px;/);
  });

  it('la règle .salle garde la largeur et la proportion 712 / 713', () => {
    const salle = reglesDeLaSalle().find(({ selecteur }) => selecteur === '.salle');
    expect(salle?.corps).toMatch(/width:\s*min\(var\(--salle-largeur\),\s*100%\);/);
    expect(salle?.corps).toMatch(/aspect-ratio:\s*712 \/ 713;/);
  });

  it("aucun écran ne change la taille de la salle (ni largeur, ni hauteur, ni proportion)", () => {
    const fautives = reglesDeLaSalle()
      .filter(({ selecteur }) => selecteur !== '.salle')
      .filter(({ corps }) => /(^|[;\s])(width|height|max-width|max-height|min-width|min-height|aspect-ratio)\s*:/.test(corps))
      .map(({ selecteur }) => selecteur);
    expect(fautives).toEqual([]);
  });
});
