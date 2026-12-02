// Service worker : l'appli continue de marcher sans réseau (salle sans Wi-Fi).
//
// À l'installation, on garde sur l'appareil TOUS les fichiers de l'appli : page, code, CSS, polices,
// icônes, illustrations. L'appli marche donc hors ligne dès la première ouverture.
// Ensuite : réseau d'abord, et on met la copie à jour ; sans réseau, on sert la copie.
//
// Les deux lignes marquées « rempli à la compilation » sont remplacées par `npm run build`
// (outils/hors-ligne.ts) : liste des fichiers de dist/ et nom du cache propre à cette version.
// Rien à mettre à jour à la main quand on ajoute une image ou une icône.
const FICHIERS = []; // rempli à la compilation
const CACHE = 'malediction-dev'; // rempli à la compilation

self.addEventListener('install', (e) => {
  // cache: 'reload' : on prend les fichiers sur le serveur, pas une vieille copie du navigateur.
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request)
      .then((reponse) => {
        const copie = reponse.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copie));
        return reponse;
      })
      // ignoreVary : certains serveurs (vite preview) répondent « Vary: Origin ». Le code de l'appli,
      // chargé avec un en-tête Origin, ne retrouverait alors pas la copie gardée à l'installation.
      .catch(() =>
        caches
          .match(e.request, { ignoreVary: true })
          .then((r) => r ?? (e.request.mode === 'navigate' ? caches.match('./index.html', { ignoreVary: true }) : undefined)),
      ),
  );
});
