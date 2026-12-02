// Garde-fou des règles communes (skill « regles-communes ») :
// pas d'emoji dans l'interface, seulement de vraies images libres de droits rangées dans le dépôt.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RACINE = join(import.meta.dirname, '../..');

/** Un emoji : pictogramme Unicode (sauf © ® ™) ou sélecteur de variante emoji (U+FE0F). */
const EMOJI = /(?![©®™])\p{Extended_Pictographic}|\u{FE0F}/u;

/** Tout ce qui finit à l'écran : l'interface web, la page et le manifeste. */
const FICHIERS_DU_FRONT = [
  ...readdirSync(join(RACINE, 'src/web')).map((f) => `src/web/${f}`),
  'index.html',
  'public/manifest.webmanifest',
];

describe("pas d'emoji dans l'interface", () => {
  it.each(FICHIERS_DU_FRONT)('%s ne contient aucun emoji', (fichier) => {
    const lignes = readFileSync(join(RACINE, fichier), 'utf8').split('\n');
    const fautives = lignes
      .map((ligne, i) => ({ numero: i + 1, ligne }))
      .filter(({ ligne }) => EMOJI.test(ligne))
      .map(({ numero, ligne }) => `${fichier}:${numero} ${ligne.trim()}`);
    expect(fautives, 'Remplacer chaque emoji par une icône de public/icones (voir icone() dans src/web/images.ts)').toEqual([]);
  });
});

describe('pictogrammes rangés dans le dépôt', () => {
  const svg = readdirSync(join(RACINE, 'public/icones')).filter((f) => f.endsWith('.svg'));
  const serviceWorker = readFileSync(join(RACINE, 'public/sw.js'), 'utf8');
  const credits = readFileSync(join(RACINE, 'public/icones/CREDITS.md'), 'utf8');

  it.each(svg)('%s est gardé hors ligne (sw.js) et crédité (CREDITS.md)', (fichier) => {
    expect(serviceWorker).toContain(`'./icones/${fichier}'`);
    expect(credits).toContain(`\`${fichier}\``);
  });
});
