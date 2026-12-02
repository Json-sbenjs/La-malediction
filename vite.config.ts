import { defineConfig } from 'vite';
import { horsLigne } from './outils/hors-ligne';

export default defineConfig({
  // Chemins relatifs : l'appli marche à la racine comme dans un sous-dossier (GitHub Pages).
  base: './',
  // Écrit dans dist/sw.js la liste des fichiers à garder hors ligne dès l'installation.
  plugins: [horsLigne()],
});
