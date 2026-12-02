// Garde-fou : l'appli installée marche sans réseau dès la première ouverture.
// Le service worker compilé (dist/sw.js) doit lister TOUS les fichiers de l'appli,
// y compris le code et les polices dont le nom change à chaque compilation.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MARQUE_CACHE, MARQUE_FICHIERS, listerFichiers, remplirServiceWorker } from '../../outils/hors-ligne';

const RACINE = join(import.meta.dirname, '../..');

describe('remplirServiceWorker', () => {
  const source = `${MARQUE_FICHIERS}\n${MARQUE_CACHE}\n`;

  it('écrit la racine puis chaque fichier, et un nom de cache propre à la version', () => {
    const resultat = remplirServiceWorker(source, ['assets/index-abc.js', 'index.html'], '123abc');
    expect(resultat).toContain('const FICHIERS = ["./","./assets/index-abc.js","./index.html"];');
    expect(resultat).toContain("const CACHE = 'malediction-123abc';");
  });

  it("refuse un service worker sans les marques (sinon l'appli ne marcherait plus hors ligne)", () => {
    expect(() => remplirServiceWorker('const FICHIERS = [];', [], 'x')).toThrow(/marques/);
  });

  it('public/sw.js contient bien les deux marques', () => {
    const sw = readFileSync(join(RACINE, 'public/sw.js'), 'utf8');
    expect(sw).toContain(MARQUE_FICHIERS);
    expect(sw).toContain(MARQUE_CACHE);
  });

  it('public/sw.js retrouve la copie même si le serveur répond « Vary: Origin » (vite preview)', () => {
    const sw = readFileSync(join(RACINE, 'public/sw.js'), 'utf8');
    expect(sw).toContain('ignoreVary: true');
  });
});

describe('service worker compilé', () => {
  let dossier = '';
  let sw = '';
  let fichiers: string[] = [];

  beforeAll(async () => {
    dossier = mkdtempSync(join(tmpdir(), 'malediction-build-'));
    await build({ root: RACINE, logLevel: 'silent', build: { outDir: dossier, emptyOutDir: true } });
    sw = readFileSync(join(dossier, 'sw.js'), 'utf8');
    fichiers = listerFichiers(dossier);
  }, 60_000);

  afterAll(() => rmSync(dossier, { recursive: true, force: true }));

  it("garde le code, le CSS et les polices de l'appli dès l'installation", () => {
    const essentiels = fichiers.filter((f) => /^assets\/.*\.(js|css|woff2)$/.test(f));
    expect(essentiels.some((f) => f.endsWith('.js'))).toBe(true);
    expect(essentiels.some((f) => f.endsWith('.css'))).toBe(true);
    for (const f of essentiels) expect(sw).toContain(`"./${f}"`);
  });

  it("garde chaque fichier compilé (page, icônes, illustrations), sauf le service worker et les crédits", () => {
    for (const f of fichiers) expect(sw).toContain(`"./${f}"`);
    expect(sw).toContain('"./"');
    expect(sw).not.toContain('"./sw.js"');
    expect(sw).not.toMatch(/CREDITS\.md/);
  });

  it('a un nom de cache propre à cette version', () => {
    expect(sw).not.toContain('malediction-dev');
    expect(sw).toMatch(/const CACHE = 'malediction-[0-9a-f]{12}';/);
  });
});
