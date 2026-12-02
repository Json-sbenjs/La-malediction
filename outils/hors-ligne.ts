// Hors ligne dès l'installation.
//
// Le service worker (public/sw.js) doit garder sur l'appareil TOUT ce dont l'appli a besoin
// dès la première ouverture : la page, mais aussi le code (assets/index-<hash>.js), le CSS et les polices.
// Les noms de ces fichiers changent à chaque compilation : on ne peut pas les écrire à la main.
// Ce plugin Vite les liste après la compilation et les écrit dans dist/sw.js.
//
// Outil de compilation (Node) : il n'est jamais chargé par l'appli, le moteur reste pur.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';

/** Ligne de public/sw.js remplacée à la compilation par la liste des fichiers. */
export const MARQUE_FICHIERS = 'const FICHIERS = []; // rempli à la compilation';
/** Ligne de public/sw.js remplacée à la compilation par le nom du cache de cette version. */
export const MARQUE_CACHE = "const CACHE = 'malediction-dev'; // rempli à la compilation";

/** Fichiers à ne pas garder hors ligne : le service worker lui-même et les crédits. */
function aIgnorer(chemin: string): boolean {
  return chemin === 'sw.js' || chemin.endsWith('.md');
}

/** Tous les fichiers d'un dossier, en chemins relatifs avec des « / » (ex. « assets/index-abc.js »). */
export function listerFichiers(dossier: string): string[] {
  return readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((entree) => entree.isFile())
    .map((entree) => relative(dossier, join(entree.parentPath, entree.name)).split(sep).join('/'))
    .filter((chemin) => !aIgnorer(chemin))
    .sort();
}

/**
 * Écrit dans le code du service worker la liste des fichiers à garder et le nom du cache.
 * La racine « ./ » est ajoutée : c'est l'adresse qu'ouvre l'appli installée.
 */
export function remplirServiceWorker(source: string, fichiers: string[], version: string): string {
  if (!source.includes(MARQUE_FICHIERS) || !source.includes(MARQUE_CACHE)) {
    throw new Error('public/sw.js : marques de compilation introuvables (voir outils/hors-ligne.ts).');
  }
  const liste = ['./', ...fichiers.map((f) => `./${f}`)];
  return source
    .replace(MARQUE_FICHIERS, `const FICHIERS = ${JSON.stringify(liste)};`)
    .replace(MARQUE_CACHE, `const CACHE = 'malediction-${version}';`);
}

/** Empreinte courte du contenu des fichiers : elle change dès qu'un fichier change. */
export function empreinte(dossier: string, fichiers: string[]): string {
  const hash = createHash('sha256');
  for (const fichier of fichiers) {
    hash.update(fichier);
    hash.update(readFileSync(join(dossier, fichier)));
  }
  return hash.digest('hex').slice(0, 12);
}

/** Plugin Vite : après la compilation, remplit dist/sw.js. */
export function horsLigne(): Plugin {
  let dossierDeSortie = 'dist';
  return {
    name: 'malediction-hors-ligne',
    apply: 'build',
    configResolved(config) {
      dossierDeSortie = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const cheminSw = join(dossierDeSortie, 'sw.js');
      const fichiers = listerFichiers(dossierDeSortie);
      const source = readFileSync(cheminSw, 'utf8');
      writeFileSync(cheminSw, remplirServiceWorker(source, fichiers, empreinte(dossierDeSortie, fichiers)));
    },
  };
}
