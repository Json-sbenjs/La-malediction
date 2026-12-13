// Test de mise en page sur l'iPad du MJ : iPad 8e génération (modèle MYL92NF/A).
// Écran 10,2", 2160 × 1620 pixels à ×2 → 810 × 1080 points CSS en portrait, 1080 × 810 en paysage.
// Mesures et choix qui en découlent : docs/tablette.md.
//
// Lancer (deux terminaux) :
//   npm run dev
//   node outils/mise-en-page-ipad.mjs captures-ipad
// Il faut Playwright et Chromium : npm i --no-save playwright && npx playwright install chromium
// Le script écrit une capture par écran et rapport.json dans le dossier donné, et affiche un résumé.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';

const OUT = process.argv[2] ?? 'captures-ipad';
fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.ADRESSE ?? 'http://localhost:5173/';

// Zones visibles. PWA installée (écran d'accueil) : tout l'écran, barre d'état de 20 pt par-dessus.
// Safari : on retire la barre d'état + la barre d'onglets/adresse (~50 pt).
const FORMATS = {
  'pwa-portrait': { width: 810, height: 1080 },
  'pwa-paysage': { width: 1080, height: 810 },
  'safari-portrait': { width: 810, height: 1010 },
  'safari-paysage': { width: 1080, height: 740 },
};

const browser = await chromium.launch();
const rapport = [];

async function mesurer(page, nom) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(50);
  const m = await page.evaluate(() => {
    const vh = innerHeight;
    const r = (el) => el.getBoundingClientRect();
    const sieges = [...document.querySelectorAll('.salle .siege')].map((s) => r(s));
    let chevauchements = 0;
    for (let i = 0; i < sieges.length; i++)
      for (let j = i + 1; j < sieges.length; j++) {
        const a = sieges[i], b = sieges[j];
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix > 1 && iy > 1) chevauchements++;
      }
    const salle = document.querySelector('.salle');
    const panneau = document.querySelector('.panneau');
    const principal = document.querySelector('.panneau button.principal, .panneau button[data-valider]');
    const petitsTextes = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 14 && el.offsetParent) petitsTextes.add(`${el.className || el.tagName}:${fs}px`);
    }
    const petitesCibles = [...document.querySelectorAll('button, input, .siege.actif')]
      .filter((b) => b.offsetParent)
      .map((b) => ({ t: (b.getAttribute('aria-label') || b.textContent || b.className).replace(/\s+/g,' ').trim().slice(0, 18), w: r(b).width, h: r(b).height }))
      .filter((b) => b.w < 44 || b.h < 44)
      .map((b) => `${b.t} ${Math.round(b.w)}×${Math.round(b.h)}`);
    const sieges0 = sieges[0];
    const s0 = document.querySelector('.salle .siege');
    return {
      salle: salle && `${Math.round(r(salle).width)}×${Math.round(r(salle).height)} (haut ${Math.round(r(salle).top)})`,
      siege: sieges0 && `${Math.round(sieges0.width)}×${Math.round(sieges0.height)}`,
      policeSiege: s0 && getComputedStyle(s0).fontSize,
      vignette: s0?.querySelector('.vignette') && Math.round(r(s0.querySelector('.vignette')).width) + 'px',
      chevauchements,
      siegesHorsSalle: salle ? sieges.filter((s) => s.left < r(salle).left || s.right > r(salle).right || s.top < r(salle).top || s.bottom > r(salle).bottom).length : 0,
      panneauHaut: panneau && Math.round(r(panneau).top),
      boutonPrincipalVisible: principal ? r(principal).bottom <= vh : null,
      boutonPrincipalBas: principal && Math.round(r(principal).bottom),
      hauteurPage: document.documentElement.scrollHeight,
      hauteurVue: vh,
      petitsTextes: [...petitsTextes].slice(0, 8),
      petitesCibles: petitesCibles.slice(0, 8),
    };
  });
  rapport.push({ nom, ...m });
  await page.screenshot({ path: `${OUT}/${nom}.png` });
}

async function nouvellePage(format, plansPerso) {
  const ctx = await browser.newContext({ viewport: FORMATS[format], deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept());
  await page.goto(URL);
  if (plansPerso) {
    await page.evaluate(async (formes) => {
      const g = await import('/src/engine/generateur.ts');
      const plans = [];
      for (const [forme, n] of formes) {
        const p = g.genererPlan({ salle: `Test ${forme}`, forme, composition: g.compositionConseillee(n), alea: () => 0.42 });
        plans.push(p);
      }
      localStorage.setItem('malediction:plans', JSON.stringify(plans));
    }, plansPerso);
    await page.reload();
  }
  await page.waitForTimeout(300);
  return { ctx, page };
}

async function commencer(page, salle, nb) {
  await page.click(`[data-salle="${salle}"]`);
  await page.click(`[data-nb="${nb}"]`);
  await page.click('[data-commencer]');
  await page.waitForTimeout(150);
}

const PARTIES = [
  ['Démo', 8], ['Démo', 15],
  ['Test ovale', 20], ['Test rectangle', 20], ['Test u', 20],
  ['Test ovale', 30], ['Test rectangle', 30], ['Test u', 30],
];
const PERSO = [['ovale', 20], ['rectangle', 20], ['u', 20], ['ovale', 30], ['rectangle', 30], ['u', 30]];

for (const format of Object.keys(FORMATS)) {
  // Accueil
  {
    const { ctx, page } = await nouvellePage(format);
    await page.click('[data-salle="Démo"]');
    await page.click('[data-nb="10"]');
    await mesurer(page, `${format}__accueil`);
    await ctx.close();
  }
  for (const [salle, nb] of PARTIES) {
    if (format.startsWith('safari') && !(nb === 8 || (nb === 30 && salle === 'Test u'))) continue;
    const { ctx, page } = await nouvellePage(format, PERSO);
    await commencer(page, salle, nb);
    const tag = `${format}__${salle.replace(/\s/g, '-')}-${nb}`;
    await mesurer(page, `${tag}__explication`);
    const passer = page.locator('[data-passer-explication]');
    if (await passer.count()) { await passer.click(); await page.waitForTimeout(150); }
    await mesurer(page, `${tag}__nuit`);
    await ctx.close();
  }
}

fs.writeFileSync(`${OUT}/rapport.json`, JSON.stringify(rapport, null, 2));
await browser.close();
console.log(rapport.map((r) => `${r.nom}\n  salle ${r.salle} | siège ${r.siege} police ${r.policeSiege} vign ${r.vignette} | chev ${r.chevauchements} hors ${r.siegesHorsSalle} | panneau haut ${r.panneauHaut} | bouton visible ${r.boutonPrincipalVisible} (${r.boutonPrincipalBas}/${r.hauteurVue}) | page ${r.hauteurPage}\n  petits textes: ${r.petitsTextes.join(', ')}\n  petites cibles: ${r.petitesCibles.join(', ')}`).join('\n'));
