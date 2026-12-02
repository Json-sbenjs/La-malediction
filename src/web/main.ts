// Interface tablette du MJ. Elle n'a aucune règle du jeu :
// elle affiche `etapeSuivante(etat)` et renvoie les choix du MJ à `appliquer(etat, action)`.
import {
  PLANS,
  ROLES,
  appliquer,
  choisirPlan,
  compterMainsLevees,
  compterVotes,
  mortsVotent,
  creerPartie,
  etapeSuivante,
  nombresDeJoueurs,
  nomJoueur,
  peutLancerEvenement,
  sallesDisponibles,
  type Action,
  type Camp,
  type Etape,
  type EtatPartie,
  type Joueur,
  type JoueurId,
  type Historique,
  type PouvoirMorts,
  type Plan,
  type RoleId,
  annuler,
  decoderPlan,
  memoriser,
  remplacerSalle,
  spectreParmi,
  PARAM_PARTAGE,
} from '../engine';
import { POUVOIRS_MORTS, consigneReveil, modeSaisie } from './consignes';
import {
  clicGenerateur,
  deplacerDansGenerateur,
  ecranGenerateur,
  nouveauGenerateur,
  type EtatGenerateur,
} from './generateur';
import { activerDeplacement, clicApresDeplacement } from './deplacement';
import {
  clicAjustement,
  deplacerDansAjustement,
  ecranAjustement,
  nouvelAjustement,
  type EtatAjustement,
} from './ajustement';
import { densite } from './densite';
import { SI_PAS_D_IMAGE, icone } from './images';
import { arreterScan, demarrerScan, ecranPartage, ecranScanner, lienDePartage } from './partage';
import { PLANS_DEMO } from './plans-demo';
import {
  basculerMuet,
  choisirMorceau,
  choisirMusiquePerso,
  debloquerAudio,
  definirAmbiance,
  definirMusique,
  jouerEffet,
  jouerLot,
  lesReglages,
  nombreDeSonsDemandes,
  reglerVolume,
} from './sons';
import { MORCEAUX } from './sons-catalogue';
import { ambianceDe, musiqueDe, sonDeLEtape, sonsDebutPartie, sonsDuChangement } from './sons-evenements';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/700.css';
import '@fontsource/uncial-antiqua/400.css';
import './style.css';

const CLE_SAUVEGARDE = 'malediction:partie';
const CLE_PLANS = 'malediction:plans';
/** Plans du code remplacés par une salle modifiée (« Modifier la salle ») : on ne les montre plus. */
const CLE_PLANS_REMPLACES = 'malediction:plans-remplaces';

/** Salles créées avec le générateur (ou modifiées), gardées dans le navigateur. */
let plansPerso: Plan[] = lirePlansPerso();
/** Identifiants des plans du code remplacés par une salle modifiée. */
let plansRemplaces: string[] = lireListe(CLE_PLANS_REMPLACES);

function lireListe(cle: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(cle) ?? '[]') as string[];
  } catch {
    return [];
  }
}

function lirePlansPerso(): Plan[] {
  try {
    return JSON.parse(localStorage.getItem(CLE_PLANS) ?? '[]') as Plan[];
  } catch {
    return [];
  }
}

function ecrirePlansPerso(): void {
  try {
    localStorage.setItem(CLE_PLANS, JSON.stringify(plansPerso));
    localStorage.setItem(CLE_PLANS_REMPLACES, JSON.stringify(plansRemplaces));
  } catch {
    // Stockage indisponible : la salle reste disponible jusqu'à la fermeture.
  }
}

/**
 * Plans saisis dans le code (ou de démo s'il n'y en a pas), puis les salles sur mesure.
 * Une salle sur mesure enregistrée sous le même nom et le même nombre de joueurs remplace le plan du code,
 * et un plan du code modifié (« Modifier la salle ») n'est plus montré.
 */
function tousLesPlans(): Plan[] {
  const code = (PLANS.length > 0 ? PLANS : PLANS_DEMO).filter(
    (p) => !estPerso(p.salle, p.nbJoueurs) && !plansRemplaces.includes(p.id),
  );
  return [...code, ...plansPerso];
}

function estPerso(salle: string, nb: number): boolean {
  return plansPerso.some((p) => p.salle === salle && p.nbJoueurs === nb);
}

/** Ajoute (ou remplace) une salle sur mesure et la sélectionne sur l'écran de choix. */
function ajouterPlanPerso(plan: Plan): void {
  plansPerso = [...plansPerso.filter((p) => p.id !== plan.id), plan];
  ecrirePlansPerso();
  ui.salle = plan.salle;
  ui.nbJoueurs = plan.nbJoueurs;
  ui.prenoms = [];
}

/** Ajoute la salle d'un lien de partage (QR code scanné ou lien collé). Renvoie false si le lien est mauvais. */
function importerSalle(texte: string): boolean {
  try {
    const plan = decoderPlan(texte);
    const remplace = plansPerso.some((p) => p.id === plan.id);
    ajouterPlanPerso(plan);
    ui.info = `Salle « ${plan.salle} » à ${plan.nbJoueurs} joueurs ${remplace ? 'mise à jour' : 'ajoutée'}.`;
    ui.erreur = null;
    jouerEffet('ui_succes');
    return true;
  } catch (e) {
    ui.erreur = e instanceof Error ? e.message : String(e);
    jouerEffet('ui_erreur');
    return false;
  }
}

// ─── État de l'interface ──────────────────────────────────────────────

interface Ui {
  etat: EtatPartie | null;
  /** Plan de la partie en cours (positions des sièges). */
  plan: Plan | null;
  // Écran de choix
  salle: string;
  nbJoueurs: number;
  prenoms: string[];
  // Saisie en cours
  selection: JoueurId[];
  votes: Record<JoueurId, JoueurId | null>;
  votant: JoueurId | null;
  erreur: string | null;
  /** Écran du générateur ouvert (null = fermé). */
  generateur: EtatGenerateur | null;
  /** Résultat montré en plein écran au joueur qui vient d'agir (null = rien à montrer). */
  revelation: Revelation | null;
  /** États d'avant chaque action, pour « Annuler ». */
  historique: Historique;
  /** Salle montrée en QR code pour la partager (null = écran fermé). */
  partage: Plan | null;
  /** Écran « Scanner une salle » ouvert. */
  scanner: boolean;
  /** La caméra a été refusée : on ne la relance pas, il reste le lien à coller. */
  cameraEnPanne: boolean;
  /** Message de réussite sur l'écran de choix ou de partage (salle ajoutée, lien copié). */
  info: string | null;
  /** Écran « Modifier la salle » ouvert (null = fermé). */
  modifSalle: EtatAjustement | null;
  /** Saisie du vote : à main levée (nombre de mains par joueur) ou voix par voix (qui vote contre qui). */
  modeVote: 'mains' | 'voix';
  /** Vote à main levée : nombre de mains levées contre chaque joueur. */
  mains: Record<JoueurId, number>;
  /** Vote à main levée : joueur contre qui l'Alpha a levé la main (sa voix compte double). */
  voteAlpha: JoueurId | null;
  /** Vote à main levée : joueur touché, dont on saisit les mains. */
  cibleMains: JoueurId | null;
  /** Écran « Event des morts » ouvert (les 3 pouvoirs en grand). */
  menuMorts: boolean;
}

/**
 * Ce qu'on montre en grand au joueur, tablette tournée vers lui :
 * - Oracle : le rôle du joueur désigné ;
 * - Instinct : un pouce levé s'il y a au moins un Spectre parmi les 3, une croix sinon.
 */
type Revelation =
  | { type: 'oracle'; cible: JoueurId }
  | { type: 'instinct'; cibles: JoueurId[]; spectre: boolean };

const ui: Ui = {
  etat: null,
  plan: null,
  generateur: null,
  revelation: null,
  historique: [],
  partage: null,
  scanner: false,
  cameraEnPanne: false,
  info: null,
  modifSalle: null,
  modeVote: 'mains',
  mains: {},
  voteAlpha: null,
  cibleMains: null,
  menuMorts: false,
  salle: sallesDisponibles(tousLesPlans())[0] ?? '',
  nbJoueurs: 0,
  prenoms: [],
  selection: [],
  votes: {},
  votant: null,
  erreur: null,
};
ui.nbJoueurs = nombresDeJoueurs(ui.salle, tousLesPlans())[0] ?? 0;

function sauvegarder(): void {
  try {
    if (ui.etat && ui.plan) {
      localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify({ etat: ui.etat, plan: ui.plan, historique: ui.historique }));
    }
    else localStorage.removeItem(CLE_SAUVEGARDE);
  } catch {
    // Stockage indisponible (navigation privée…) : tant pis, la partie reste en mémoire.
  }
}

function restaurer(): void {
  try {
    const brut = localStorage.getItem(CLE_SAUVEGARDE);
    if (!brut) return;
    const { etat, plan, historique } = JSON.parse(brut) as { etat: EtatPartie; plan: Plan; historique?: Historique };
    ui.etat = completer(etat);
    ui.plan = plan;
    ui.historique = (historique ?? []).map(completer);
  } catch {
    // Sauvegarde illisible : on repart de zéro.
  }
}

/** Partie sauvegardée avant l'event des morts : on ajoute les champs qui manquent. */
function completer(etat: EtatPartie): EtatPartie {
  return {
    ...etat,
    evenementMorts: etat.evenementMorts ?? null,
    victimeMorts: etat.victimeMorts ?? null,
    voixMorts: etat.voixMorts ?? null,
  };
}

/** Remet à zéro la saisie (sélection, votes) entre deux étapes. */
function viderSaisie(): void {
  ui.selection = [];
  ui.votes = {};
  ui.votant = null;
  ui.mains = {};
  ui.voteAlpha = null;
  ui.cibleMains = null;
  ui.erreur = null;
}

/** Revient à l'état d'avant la dernière action du MJ. */
function annulerDerniereAction(): void {
  const retour = annuler(ui.historique);
  if (!retour) return;
  ui.etat = retour.etat;
  ui.historique = retour.historique;
  ui.revelation = null;
  ui.menuMorts = false;
  viderSaisie();
  sauvegarder();
  jouerEffet('ui_annuler');
  afficher();
}

function jouer(action: Action): void {
  if (!ui.etat) return;
  try {
    const avant = ui.etat;
    ui.etat = appliquer(avant, action);
    // Résultat à montrer en grand, calculé sur l'état d'avant (celui où l'Instinct a désigné).
    const revelation: Revelation | null =
      action.type === 'oracle-voir'
        ? { type: 'oracle', cible: action.cible }
        : action.type === 'instinct-designer'
          ? { type: 'instinct', cibles: action.cibles, spectre: spectreParmi(avant, action.cibles) }
          : null;
    ui.historique = memoriser(ui.historique, avant);
    viderSaisie();
    sauvegarder();
    // L'Oracle ou l'Instinct a désigné : on montre le résultat en grand pour le lui faire voir.
    if (revelation) ui.revelation = revelation;
    // Sons : transition, morts, réveil du rôle suivant… ou au moins « validé ».
    const lot = sonsDuChangement(avant, action, ui.etat);
    if (lot.length > 0) jouerLot(lot);
    else jouerEffet('ui_valider');
  } catch (e) {
    ui.erreur = e instanceof Error ? e.message : String(e);
    jouerEffet('ui_erreur');
  }
  afficher();
}

// ─── Outils d'affichage ───────────────────────────────────────────────

const app = document.querySelector<HTMLDivElement>('#app')!;

function echapper(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Illustration d'un rôle (cartes du jeu, dans public/roles). */
function image(role: string): string {
  return `${import.meta.env.BASE_URL}roles/${role}.webp`;
}

function illustration(role: string, alt: string): string {
  return `<img class="illustration" src="${image(role)}" alt="${echapper(alt)}" ${SI_PAS_D_IMAGE}>`;
}

/** Camp de départ d'un rôle, pour l'écran de présentation. */
const NOM_CAMP_ROLE: Record<Camp, string> = {
  pelerins: 'Pèlerins',
  spectres: 'Spectres',
  trinite: 'Solitaire, puis Pèlerins',
  doubles: 'Solitaire, puis Pèlerins',
  maudit: 'Solitaire',
  sectaire: 'Solitaire',
  envouteur: 'Solitaire',
  necromancien: 'Solitaire',
};

const VICTOIRE: Record<Camp, string> = {
  pelerins: 'Victoire des Pèlerins',
  spectres: 'Victoire des Spectres',
  trinite: 'Victoire de la Trinité',
  doubles: 'Victoire des Doubles',
  maudit: 'Victoire du Maudit',
  sectaire: 'Victoire du Sectaire',
  envouteur: "Victoire de l'Envoûteur",
  necromancien: 'Victoire du Nécromancien',
};
/** Carte affichée en fin de partie pour le camp gagnant. */
const IMAGE_CAMP: Record<Camp, string> = {
  pelerins: 'pelerin',
  spectres: 'spectre',
  trinite: 'trinite',
  doubles: 'doubles',
  maudit: 'maudit',
  sectaire: 'sectaire',
  envouteur: 'envouteur',
  necromancien: 'necromancien',
};

function nom(id: JoueurId): string {
  const j = ui.etat?.joueurs.find((x) => x.id === id);
  return echapper(j ? nomJoueur(j) : `siège ${id}`);
}

function bouton(texte: string, attrs: string, classe = ''): string {
  return `<button type="button" class="${classe}" ${attrs}>${texte}</button>`;
}

/** La partie est dans la nuit d'explication (avant la première nuit). */
function enExplication(): boolean {
  return ui.etat?.phase.type === 'explication';
}

function titrePhase(etat: EtatPartie): string {
  const p = etat.phase;
  if (p.type === 'explication') return `${icone('parchemin')} Nuit d'explication`;
  if (p.type === 'nuit') return `${icone('lune')} ${p.numero === 1 ? 'Première nuit' : `Nuit ${p.numero}`}`;
  if (p.type === 'jour') return `${icone('soleil')} ${p.numero === 0 ? "Élection de l'Alpha" : `Jour ${p.numero}`}`;
  return `${icone('fin')} Fin de partie`;
}

/** Sièges que le MJ peut toucher à cette étape. */
function siegesActifs(etape: Etape): JoueurId[] {
  switch (etape.type) {
    case 'explication':
      return etape.ciblesPossibles;
    case 'reveil':
      return modeSaisie(etape.role, enExplication()).type === 'cibles' ? etape.ciblesPossibles : [];
    case 'decision':
    case 'reveil-morts':
      return etape.ciblesPossibles;
    case 'election-alpha':
      return etape.candidats;
    case 'vote':
      if (ui.modeVote === 'mains') return etape.ciblesPossibles;
      return ui.votant === null ? etape.votants : etape.ciblesPossibles;
    default:
      return [];
  }
}

function nombreACocher(etape: Etape): number {
  if (etape.type === 'reveil') {
    const mode = modeSaisie(etape.role, enExplication());
    return mode.type === 'cibles' ? Math.min(mode.nombre, etape.ciblesPossibles.length) : 0;
  }
  return 1;
}

// ─── Écran 1 : choix du plan ──────────────────────────────────────────

function ecranChoix(): string {
  const plans = tousLesPlans();
  const salles = sallesDisponibles(plans);
  const nombres = nombresDeJoueurs(ui.salle, plans);
  const champsPrenoms = Array.from({ length: ui.nbJoueurs }, (_, i) => {
    const valeur = echapper(ui.prenoms[i] ?? '');
    return `<label class="prenom"><span>${i + 1}</span><input data-prenom="${i}" value="${valeur}" placeholder="Prénom (facultatif)" autocomplete="off"></label>`;
  }).join('');

  return `
    <main class="choix">
      <header class="entete">
        <img class="blason" src="${import.meta.env.BASE_URL}blason.webp" alt="Blason de la Malédiction des Spectres">
        <h1>La Malédiction des Spectres</h1>
        <p class="sous-titre">Assistant du maître du jeu</p>
      </header>
      ${PLANS.length === 0 && plansPerso.length === 0 ? '<p class="note">Plans de démonstration : crée ta salle avec « Salle sur mesure ».</p>' : ''}
      <section class="carte">
        <h2>Salle</h2>
        <div class="choix-ligne">${salles
          .map((s) => bouton(echapper(s), `data-salle="${echapper(s)}"`, s === ui.salle ? 'actif' : ''))
          .join('')}</div>
        <h2>Nombre de joueurs</h2>
        <div class="choix-ligne">${nombres
          .map((n) => bouton(String(n), `data-nb="${n}"`, n === ui.nbJoueurs ? 'actif' : ''))
          .join('')}</div>
        <div class="choix-ligne">
          ${ui.nbJoueurs > 0 ? bouton(`${icone('modifier')} Modifier la salle (joueurs en plus ou en moins)`, 'data-modifier-salle') : ''}
          ${bouton(`${icone('sur-mesure')} Salle sur mesure`, 'data-ouvrir-generateur')}
          ${bouton(`${icone('scanner')} Scanner une salle`, 'data-scanner')}
          ${estPerso(ui.salle, ui.nbJoueurs) ? bouton('Partager (QR code)', 'data-partager') : ''}
          ${estPerso(ui.salle, ui.nbJoueurs) ? bouton('Supprimer ce plan', 'data-supprimer-plan', 'discret') : ''}
        </div>
      </section>
      ${ui.info ? `<p class="info">${echapper(ui.info)}</p>` : ''}
      ${ui.nbJoueurs > 0 ? `<section class="carte"><h2>Prénoms</h2><div class="prenoms">${champsPrenoms}</div></section>` : ''}
      ${ui.erreur ? `<p class="erreur">${echapper(ui.erreur)}</p>` : ''}
      ${bouton(`Commencer la partie${ui.nbJoueurs > 0 ? ` à ${ui.nbJoueurs}` : ''}`, 'data-commencer', 'principal')}
      ${carteSons()}
    </main>`;
}

/** Réglages du son : trois volumes et la musique de fond du MJ. */
function carteSons(): string {
  const r = lesReglages();
  const curseur = (canal: 'musique' | 'ambiance' | 'effets', titre: string) => `
    <label class="volume">
      <span>${titre}</span>
      <input type="range" min="0" max="100" step="5" value="${r[canal]}" data-volume="${canal}" aria-label="Volume : ${titre}">
    </label>`;
  return `
    <section class="carte sons">
      <h2>Sons</h2>
      ${curseur('musique', 'Musique')}
      ${curseur('ambiance', 'Ambiance nuit / jour')}
      ${curseur('effets', 'Effets et réveils')}
      <h2>Musique de fond</h2>
      <div class="choix-ligne">${MORCEAUX.map((m) =>
        bouton(echapper(m.titre), `data-morceau="${m.id}"`, !r.musiquePerso && r.morceau === m.id ? 'actif' : ''),
      ).join('')}</div>
      <p class="note">${
        r.musiquePerso
          ? `Ta musique : <strong>${echapper(r.musiquePerso)}</strong>`
          : "Quatre musiques sombres au choix, jouées hors partie et la nuit (le jour, seulement l'ambiance). Tu peux aussi mettre un fichier de la tablette (MP3, M4A…) : il reste sur cet appareil."
      }</p>
      <div class="choix-ligne">
        <label class="bouton-fichier">${icone('musique')} Choisir ma musique<input type="file" accept="audio/*" data-musique-fichier hidden></label>
      </div>
      <p class="credits-sons">Musiques : « Creepy Hallow », « Evil Incoming » et « Burt's Requiem » (freepd.com, domaine
        public), « Haunted Houses » de HoliznaCC0 (CC0). Sons : « Oculus Audio Pack 01 » d'Oculus VR, LLC, sous licence CC BY 4.0, et sons libres CC0 de
        Freesound, OpenGameArt, Kenney et Meta (liste dans CREDITS.md).</p>
    </section>`;
}

// ─── Écran 2 : la partie ──────────────────────────────────────────────

function siege(j: Joueur, etape: Etape, actifs: JoueurId[], compte: Record<JoueurId, number>): string {
  const pos = ui.plan?.sieges.find((s) => s.numero === j.id)?.position ?? { x: 50, y: 50 };
  const etat = ui.etat!;
  const acteur =
    ((etape.type === 'reveil' || etape.type === 'explication') && etape.acteurs.includes(j.id)) ||
    (etape.type === 'reveil-morts' && etape.morts.includes(j.id));
  const classes = [
    'siege',
    `camp-${j.camp}`,
    j.vivant ? '' : 'mort',
    actifs.includes(j.id) ? 'actif' : '',
    ui.selection.includes(j.id) || ui.votant === j.id || ui.cibleMains === j.id ? 'choisi' : '',
    acteur ? 'acteur' : '',
  ].join(' ');
  const badges = [
    etat.alpha === j.id ? icone('couronne', 'Alpha') : '',
    j.statuts.protege ? icone('protege', 'protégé') : '',
    j.statuts.occupe ? icone('occupe', 'occupé') : '',
    etat.marque === j.id ? icone('marque', "marqué par l'Inquisiteur") : '',
    etat.victimeMorts === j.id ? icone('victime-morts', 'visé par les morts') : '',
    etat.voixMorts === j.id ? icone('bougie', 'voix des morts contre lui') : '',
    j.statuts.enrole ? icone('enrole', 'enrôlé') : '',
    j.statuts.charme ? icone('charme', 'charmé') : '',
    j.vivant ? '' : icone('mort', 'mort'),
  ].join('');
  const vote = ui.votes[j.id];
  const infoVote = [
    vote !== undefined && vote !== null ? `<span class="fleche">→ ${vote}</span>` : '',
    compte[j.id] ? `<span class="voix">${compte[j.id]} voix</span>` : '',
  ].join('');

  return `
    <button type="button" class="${classes}" data-siege="${j.id}" style="--x:${pos.x};--y:${pos.y}"
      ${actifs.includes(j.id) || etape.type === 'vote' ? '' : 'tabindex="-1"'}>
      <img class="vignette" src="${image(j.role)}" alt="" ${SI_PAS_D_IMAGE}>
      <span class="num">${j.id}</span>
      <span class="nom">${echapper(j.nom ?? '')}</span>
      <span class="role">${echapper(ROLES[j.role].nom)}</span>
      <span class="badges">${badges}</span>
      ${infoVote}
    </button>`;
}

function nbVotesSaisis(): number {
  return Object.values(ui.votes).filter((v) => v !== null).length;
}

function totalMains(): number {
  return Object.values(ui.mains).reduce((total, n) => total + n, 0);
}

/** Vote voix par voix : toucher un votant, puis le joueur qu'il vise. */
function saisieVoixParVoix(): string {
  return `
    <p class="consigne">Touche un votant, puis le joueur qu'il vise. La voix de l'Alpha ${icone('couronne')} compte double.</p>
    <p>${
      ui.votant === null
        ? 'Touche un votant, ou directement le joueur à éliminer.'
        : `${nom(ui.votant)} vote contre… (touche-le à nouveau pour annuler)`
    }</p>
    ${
      ui.votant === null
        ? ''
        : `<div class="raccourci">
             <p>Vote rapide : pas besoin de saisir les voix.</p>
             ${bouton(`Éliminer directement ${nom(ui.votant)}`, `data-eliminer="${ui.votant}"`)}
           </div>`
    }`;
}

/** Nombres proposés d'un seul toucher pour les mains levées contre un joueur. */
const MAINS_RAPIDES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Vote à main levée : toucher un joueur, puis dire combien de mains se lèvent contre lui. */
function saisieMainsLevees(etape: Extract<Etape, { type: 'vote' }>): string {
  const nbVotants = etape.votants.length;
  const total = totalMains();
  const cible = ui.cibleMains;
  const alpha = etape.alpha;
  let saisie = '<p>Touche le joueur visé sur le plan, puis le nombre de mains levées contre lui.</p>';
  if (cible !== null) {
    const n = ui.mains[cible] ?? 0;
    const plein = total >= nbVotants;
    saisie = `
      <div class="mains">
        <p>Mains levées contre <strong>${nom(cible)}</strong> :</p>
        <div class="compteur grand">
          ${bouton('−', `data-mains-pas="-1" aria-label="Une main de moins" ${n === 0 ? 'disabled' : ''}`, 'rond')}
          <strong>${n}</strong>
          ${bouton('+', `data-mains-pas="1" aria-label="Une main de plus" ${plein ? 'disabled' : ''}`, 'rond')}
        </div>
        <div class="choix-ligne nombres">${MAINS_RAPIDES.filter((k) => k <= nbVotants)
          .map((k) => bouton(String(k), `data-mains="${k}" ${k - n > nbVotants - total ? 'disabled' : ''}`, k === n ? 'actif' : ''))
          .join('')}</div>
        ${bouton(
          `${icone('couronne')} L'Alpha (${nom(alpha)}) a levé la main contre ${nom(cible)}`,
          `data-vote-alpha="${cible}" aria-pressed="${ui.voteAlpha === cible}" ${n === 0 ? 'disabled' : ''}`,
          ui.voteAlpha === cible ? 'actif' : '',
        )}
        <div class="raccourci">
          <p>Vote rapide : pas besoin de compter.</p>
          ${bouton(`Éliminer directement ${nom(cible)}`, `data-eliminer="${cible}"`)}
        </div>
      </div>`;
  }
  return `
    <p class="consigne">Compte les mains levées contre chaque joueur. La voix de l'Alpha ${icone('couronne')} compte double : dis contre qui il a levé la main.</p>
    ${saisie}
    <p class="max">Mains comptées : ${total} sur ${nbVotants} votants.</p>`;
}

/** Erreur de saisie du vote en cours (trop de mains…), affichée sans bloquer l'écran. */
let erreurVote: string | null = null;

/**
 * Pourquoi la Sainte n'a personne à sauver (texte pour le MJ seul) :
 * pas d'attaque, victime protégée, ou Augure vue qui mourra quoi qu'il arrive.
 */
function sansVictimeASauver(etat: EtatPartie): string {
  const victime = etat.victimeSpectres;
  if (victime === null) return 'Pas de victime cette nuit.';
  if (etat.augureVue === victime) {
    return `La victime (${nom(victime)}) est l'Augure vue : rien ne peut la sauver. Ne montre personne, la potion est gardée.`;
  }
  return `La victime (${nom(victime)}) est protégée : elle ne mourra pas. Ne montre personne, la potion est gardée.`;
}

function panneau(etape: Etape, compte: Record<JoueurId, number>): string {
  const etat = ui.etat!;
  const choisis = ui.selection.map(nom).join(', ') || '—';
  const valider = (pret: boolean) => bouton('Valider', `data-valider ${pret ? '' : 'disabled'}`, 'principal');

  switch (etape.type) {
    case 'explication': {
      const def = ROLES[etape.role];
      const camp = def.campVariable && def.camp === 'pelerins' ? 'Variable' : NOM_CAMP_ROLE[def.camp];
      const contexte = {
        explication: true,
        augure: false,
        maudit: etat.joueurs.some((j) => j.role === 'maudit'),
      };
      // Pour la meute (Spectre, Originel ou Maudit qui lance la reconnaissance), la consigne des Spectres.
      const consigne =
        etape.mode === 'reconnaissance' && ['spectre', 'originel', 'maudit'].includes(etape.role)
          ? consigneReveil('spectre', contexte)
          : etape.mode === 'presentation'
            ? 'Explique ce rôle à la table.'
            : consigneReveil(etape.role, contexte);
      const qui = etape.acteurs.length > 0 ? `<p class="qui">${etape.acteurs.length > 1 ? 'Joueurs' : 'Joueur'} : ${etape.acteurs.map(nom).join(', ')}</p>` : '';
      const saisie =
        etape.mode === 'choix'
          ? `<p>Touche un siège sur le plan. Choix : <strong>${choisis}</strong></p>
             <div class="boutons">${valider(ui.selection.length === 1)}</div>`
          : `<div class="boutons">${bouton(
              etape.mode === 'reconnaissance' ? 'Reconnaissance faite' : etape.rang === etape.total ? 'Terminer' : 'Rôle suivant',
              'data-passer',
              'principal',
            )}</div>`;
      return `
        <p class="progression">Rôle ${etape.rang} sur ${etape.total}</p>
        ${illustration(etape.role, def.nom)}
        <h2 class="titre-role">${echapper(def.nom)}${etape.nombre > 1 ? ` <span class="nombre">× ${etape.nombre}</span>` : ''}</h2>
        <p class="camp-role">${camp}</p>
        <p class="regle">${echapper(def.description)}</p>
        <p class="consigne">${consigne}</p>
        ${qui}
        ${saisie}`;
    }
    case 'reveil': {
      const contexte = {
        explication: etat.phase.type === 'explication',
        augure: etat.joueurs.some((j) => j.vivant && j.role === 'augure'),
        maudit: etat.joueurs.some((j) => j.vivant && j.role === 'maudit'),
      };
      const mode = modeSaisie(etape.role, enExplication());
      const nombre = nombreACocher(etape);
      const qui = etape.acteurs.map(nom).join(', ');
      let saisie = '';
      if (mode.type === 'aucune') {
        saisie = `<div class="boutons">${bouton(mode.bouton, 'data-passer', 'principal')}</div>`;
      } else if (mode.type === 'sainte') {
        const victime = etape.ciblesPossibles[0];
        saisie =
          victime === undefined
            ? `<p>${sansVictimeASauver(etat)}</p><div class="boutons">${bouton('Continuer', 'data-sainte="non"', 'principal')}</div>`
            : `<p>Victime : <strong>${nom(victime)}</strong></p>
               <div class="boutons">
                 ${bouton('Sauver la victime', 'data-sainte="oui"', 'principal')}
                 ${bouton('Ne pas utiliser la potion', 'data-sainte="non"')}
               </div>`;
      } else if (mode.type === 'oui-non') {
        const victime = etape.role === 'originel' ? etape.ciblesPossibles[0] : undefined;
        saisie = `
          ${victime === undefined ? '' : `<p>Victime : <strong>${nom(victime)}</strong></p>`}
          <div class="boutons">
            ${bouton(echapper(mode.oui.texte), 'data-oui-non="oui"', 'principal')}
            ${bouton(echapper(mode.non.texte), 'data-oui-non="non"')}
          </div>`;
      } else {
        const pret = nombre > 0 && ui.selection.length === nombre;
        const consigneSaisie =
          nombre === 0 ? 'Personne à désigner.' : `Touche ${nombre === 1 ? 'un siège' : `${nombre} sièges`} sur le plan.`;
        saisie = `
          <p>${consigneSaisie} Choix : <strong>${choisis}</strong></p>
          <div class="boutons">
            ${valider(pret)}
            ${mode.passer ? bouton(echapper(mode.passer.texte), 'data-passer-role') : ''}
          </div>`;
      }
      return `
        ${illustration(etape.role, ROLES[etape.role].nom)}
        <h2 class="titre-role">${echapper(ROLES[etape.role].nom)}</h2>
        <p class="consigne">${consigneReveil(etape.role, contexte)}</p>
        <p class="qui">${etape.acteurs.length > 1 ? 'Joueurs' : 'Joueur'} : ${qui}</p>
        ${saisie}`;
    }

    case 'reveil-morts': {
      const pouvoir = POUVOIRS_MORTS[etape.pouvoir];
      return `
        <p class="progression">Event des morts</p>
        <div class="signe-morts">${icone(pouvoir.icone)}</div>
        <h2 class="titre-role">Les morts · ${pouvoir.titre}</h2>
        <p class="consigne">${pouvoir.consigne}</p>
        <p class="qui">Morts : ${etape.morts.map(nom).join(', ')}</p>
        <p>Touche un vivant sur le plan. Choix : <strong>${choisis}</strong></p>
        <div class="boutons">
          ${valider(ui.selection.length === 1)}
          ${bouton('Les morts ne font rien', 'data-passer')}
        </div>
        <p class="note">Ensuite : ${apresLesMorts(etat)}.</p>`;
    }

    case 'resolution-nuit':
      return `
        <h2>Fin de la nuit</h2>
        <p class="consigne">${
          etape.morts.length === 0
            ? "Personne n'est mort cette nuit."
            : `Mort${etape.morts.length > 1 ? 's' : ''} de la nuit : <strong>${etape.morts.map(nom).join(', ')}</strong>`
        }</p>
        ${
          etat.voixMorts !== null
            ? `<p>${icone('bougie')} À annoncer au matin : les morts mettent une voix contre <strong>${nom(etat.voixMorts)}</strong> au vote.</p>`
            : ''
        }
        <div class="boutons">${bouton('Le village se réveille', 'data-passer', 'principal')}</div>`;

    case 'decision': {
      const d = etape.decision;
      if (d.type === 'usurpateur') {
        return `
          ${illustration('usurpateur', "L'Usurpateur")}
          <h2 class="titre-role">L'Usurpateur</h2>
          <p class="consigne">${nom(d.mort)} va mourir. ${nom(d.usurpateur)} veut-il prendre son rôle (${echapper(
            ROLES[etat.joueurs.find((j) => j.id === d.mort)!.role].nom,
          )}) ?</p>
          <div class="boutons">
            ${bouton('Il prend le rôle', `data-usurper="${d.mort}"`, 'principal')}
            ${bouton('Il refuse', 'data-passer')}
          </div>`;
      }
      if (d.type === 'sacrifice') {
        return `
          ${illustration('sacrifie', 'Le Sacrifié')}
          <h2 class="titre-role">Le Sacrifié</h2>
          <p class="consigne">Le village condamne ${nom(d.condamne)}. Le Sacrifié (${nom(
            d.sacrifie,
          )}) se manifeste-t-il pour mourir à sa place ?</p>
          <div class="boutons">
            ${bouton('Il se sacrifie', 'data-sacrifice="oui"', 'principal')}
            ${bouton('Non', 'data-sacrifice="non"')}
          </div>`;
      }
      if (d.type === 'bourreau') {
        return `
          ${illustration('bourreau', 'Le Bourreau')}
          <h2 class="titre-role">Le Bourreau</h2>
          <p class="consigne">Le Bourreau (${nom(d.bourreau)}) a-t-il fait le signe pour un second vote ? (une seule fois)</p>
          <div class="boutons">
            ${bouton('Second vote', 'data-second-vote="oui"', 'principal')}
            ${bouton('Non, la nuit tombe', 'data-second-vote="non"')}
          </div>`;
      }
      const titre = d.type === 'main-noire' ? 'La Main Noire' : "Successeur de l'Alpha";
      const texte =
        d.type === 'main-noire'
          ? `${nom(d.tireur)} meurt : la Main Noire élimine un joueur de son choix.`
          : `L'Alpha ${nom(d.ancien)} est mort : il désigne son successeur.`;
      return `
        ${illustration(d.type === 'main-noire' ? 'main-noire' : 'alpha', titre)}
        <h2 class="titre-role">${titre}</h2>
        <p class="consigne">${texte}</p>
        <p>Choix : <strong>${choisis}</strong></p>
        <div class="boutons">
          ${valider(ui.selection.length === 1)}
          ${bouton(d.type === 'main-noire' ? 'Ne tire pas' : 'Pas de successeur', 'data-passer')}
        </div>`;
    }

    case 'election-alpha':
      return `
        ${illustration('alpha', "L'Alpha")}
        <h2 class="titre-role">Élection de l'Alpha</h2>
        <p class="consigne">Le village élit son Alpha, le maire : son vote comptera double.${
          etape.numero === 0 ? ' Ensuite, la partie commence par la première nuit.' : ''
        }</p>
        <p>Élu : <strong>${choisis}</strong></p>
        <div class="boutons">
          ${valider(ui.selection.length === 1)}
          ${etape.numero === 0 ? bouton('Élire plus tard', 'data-passer') : ''}
        </div>`;

    case 'vote': {
      const classement = Object.entries(compte)
        .sort((a, b) => b[1] - a[1])
        .map(([id, n]) => `<li>${nom(Number(id))} : ${n} voix</li>`)
        .join('');
      const rappels = `
        ${
          etat.marque !== null && etat.joueurs.some((j) => j.id === etat.marque && j.vivant)
            ? `<p>${icone('marque')} Marque de l'Inquisiteur : ${nom(etat.marque)} part avec une voix contre lui.</p>`
            : ''
        }
        ${
          etat.voixMorts !== null && etat.joueurs.some((j) => j.id === etat.voixMorts && j.vivant)
            ? `<p>${icone('bougie')} Voix des morts : ${nom(etat.voixMorts)} part avec une voix contre lui.</p>`
            : ''
        }
        ${
          !etat.joueurs.some((j) => !j.vivant)
            ? ''
            : mortsVotent(etape.numero)
              ? `<p>${icone('bougie')} Jour pair : les morts votent aussi (1 voix chacun)${
                  ui.modeVote === 'mains' ? ', compte leurs mains' : ', touche-les comme les vivants'
                }.</p>`
              : `<p>${icone('bougie')} Jour impair : les morts peuvent parler, mais ne votent pas.</p>`
        }
        ${
          etat.joueurs.some((j) => j.vivant && j.statuts.enrole)
            ? `<p>${icone('enrole')} Les enrôlés doivent voter comme le Sectaire.</p>`
            : ''
        }`;
      const modes = `
        <div class="choix-ligne" role="group" aria-label="Façon de saisir le vote">
          ${bouton(`${icone('main-levee')} Main levée`, 'data-mode-vote="mains"', ui.modeVote === 'mains' ? 'actif' : '')}
          ${bouton(`${icone('voix-par-voix')} Voix par voix`, 'data-mode-vote="voix"', ui.modeVote === 'voix' ? 'actif' : '')}
        </div>`;
      return `
        <h2>Vote du village</h2>
        ${modes}
        ${ui.modeVote === 'mains' ? saisieMainsLevees(etape) : saisieVoixParVoix()}
        ${rappels}
        ${classement ? `<ul class="classement">${classement}</ul>` : ''}
        ${erreurVote ? `<p class="attention">${echapper(erreurVote)}</p>` : ''}
        <div class="boutons">
          ${
            ui.modeVote === 'mains'
              ? bouton(
                  `Valider le vote (${totalMains()} mains)`,
                  `data-voter-mains ${totalMains() === 0 || erreurVote ? 'disabled' : ''}`,
                  'principal',
                )
              : bouton(
                  `Valider le vote (${nbVotesSaisis()})`,
                  `data-voter ${nbVotesSaisis() === 0 ? 'disabled' : ''}`,
                  'principal',
                )
          }
          ${bouton('Personne n\'est éliminé', 'data-passer')}
        </div>`;
    }

    case 'fin':
      return `
        ${
          etape.gagnants === null
            ? `<img class="blason-fin" src="${import.meta.env.BASE_URL}blason.webp" alt="">`
            : illustration(IMAGE_CAMP[etape.gagnants], VICTOIRE[etape.gagnants])
        }
        <h2 class="titre-role">Fin de la partie</h2>
        <p class="victoire ${etape.gagnants ?? ''}">${
          etape.gagnants === null ? 'Personne ne gagne' : VICTOIRE[etape.gagnants]
        }</p>
        <div class="boutons">${bouton('Nouvelle partie', 'data-nouvelle', 'principal')}</div>`;
  }
}

/** Plein écran pour montrer au joueur le résultat de son pouvoir (Oracle ou Instinct). */
function ecranRevelation(r: Revelation): string {
  return r.type === 'oracle' ? revelationOracle(r.cible) : revelationInstinct(r.cibles, r.spectre);
}

/** L'Instinct : pouce levé s'il y a un Spectre parmi les 3, grande croix sinon (il perd alors son pouvoir). */
function revelationInstinct(cibles: JoueurId[], spectre: boolean): string {
  return `
    <main class="revelation instinct ${spectre ? 'oui' : 'non'}" aria-label="Résultat à montrer à l'Instinct">
      <p class="revelation-qui">${cibles.map(nom).join(' · ')}</p>
      <div class="revelation-signe">${spectre ? icone('oui', 'Oui') : icone('non', 'Non')}</div>
      <h1 class="revelation-role">${spectre ? 'Il y a un Spectre parmi eux' : 'Aucun Spectre parmi eux'}</h1>
      ${spectre ? '' : "<p class=\"revelation-qui\">L'Instinct perd son pouvoir.</p>"}
      ${bouton('Continuer', 'data-fin-revelation', 'discret')}
    </main>`;
}

/** L'Oracle : le rôle du joueur qu'il a désigné. */
function revelationOracle(id: JoueurId): string {
  const joueur = ui.etat!.joueurs.find((j) => j.id === id)!;
  const role = ROLES[joueur.role];
  return `
    <main class="revelation" aria-label="Rôle à montrer à l'Oracle">
      <p class="revelation-qui">${nom(id)}</p>
      <img class="revelation-carte" src="${image(joueur.role)}" alt="" ${SI_PAS_D_IMAGE}>
      <h1 class="revelation-role">${echapper(role.nom)}</h1>
      ${bouton('Continuer', 'data-fin-revelation', 'discret')}
    </main>`;
}

/** Ce qui se passe une fois que les morts ont joué : le rôle qui devait jouer, ou la fin de la nuit. */
function apresLesMorts(etat: EtatPartie): string {
  const suite = etapeSuivante({ ...etat, evenementMorts: null });
  if (suite.type === 'reveil') return `${echapper(ROLES[suite.role].nom)} joue (c'était son tour)`;
  if (suite.type === 'resolution-nuit') return 'fin de la nuit';
  return 'la partie reprend';
}

/**
 * Écran « Event des morts » : les 3 pouvoirs en grand, et « Annuler » si on l'a ouvert par erreur.
 * La nuit, les morts jouent tout de suite (avant le rôle en cours) ; le jour, en premier la nuit suivante.
 */
function ecranMenuMorts(): string {
  const etat = ui.etat!;
  const prevu = etat.evenementMorts;
  const quand =
    etat.phase.type === 'nuit'
      ? `Les morts se réveillent tout de suite. Ensuite : ${apresLesMorts(etat)}.`
      : 'Les morts se réveilleront en premier la nuit prochaine.';
  const pouvoirs = (Object.keys(POUVOIRS_MORTS) as PouvoirMorts[])
    .map((p) => {
      const def = POUVOIRS_MORTS[p];
      return bouton(
        `<span class="icone-pouvoir">${icone(def.icone)}</span>
         <span class="titre-pouvoir">${def.titre}</span>
         <span class="effet-pouvoir">${def.effet}</span>`,
        `data-pouvoir-morts="${p}" aria-pressed="${prevu === p}"`,
        `pouvoir-morts ${prevu === p ? 'actif' : ''}`,
      );
    })
    .join('');
  // Même mise en page que la révélation de l'Oracle et de l'Instinct : plein écran, centré, bouton discret en bas.
  return `
    <main class="revelation menu-morts" aria-label="Event des morts">
      <p class="revelation-qui">${quand}</p>
      <div class="pouvoirs-morts">${pouvoirs}</div>
      <h1 class="revelation-role">Event des morts</h1>
      ${prevu ? `<p class="revelation-qui">Event déjà prévu : ${POUVOIRS_MORTS[prevu].titre}. Un autre choix le remplace.</p>` : ''}
      <div class="boutons">
        ${bouton('Annuler', 'data-fermer-menu-morts', 'discret')}
        ${prevu ? bouton("Retirer l'event prévu", 'data-retirer-event-morts', 'discret') : ''}
      </div>
    </main>`;
}

function ecranPartie(): string {
  const etat = ui.etat!;
  const etape = etapeSuivante(etat);
  const actifs = siegesActifs(etape);
  let compte: Record<JoueurId, number> = {};
  erreurVote = null;
  if (etape.type === 'vote') {
    try {
      compte =
        ui.modeVote === 'mains'
          ? compterMainsLevees(etat, ui.mains, ui.voteAlpha).compte
          : compterVotes(etat, ui.votes).compte;
    } catch (e) {
      // Saisie incomplète ou impossible : pas de compte, on dit pourquoi (vote à main levée).
      if (ui.modeVote === 'mains') erreurVote = e instanceof Error ? e.message : String(e);
    }
  }

  return `
    <header class="barre">
      <span class="gauche-barre">
        <span class="phase">${titrePhase(etat)}</span>
        ${
          etat.phase.type === 'nuit' || etat.phase.type === 'jour'
            ? bouton(
                `Event${etat.evenementMorts ? ' (prévu)' : ''}`,
                `data-event-morts ${peutLancerEvenement(etat) ? '' : 'disabled title="Il faut au moins un mort"'}`,
                'discret',
              )
            : ''
        }
      </span>
      <span class="actions-barre">
        ${bouton(lesReglages().muet ? icone('son-coupe') : icone('son-actif'), `data-muet aria-label="${lesReglages().muet ? 'Remettre le son' : 'Couper le son'}"`, 'discret')}
        ${bouton(`${icone('annuler')} Annuler`, `data-annuler ${ui.historique.length === 0 ? 'disabled' : ''}`, 'discret')}
        ${etat.phase.type === 'explication' ? bouton("Passer l'explication", 'data-passer-explication', 'discret') : ''}
        ${bouton('Quitter', 'data-quitter', 'discret')}
      </span>
    </header>
    <main class="partie">
      <section class="salle ${densite(etat.joueurs.length)}" aria-label="Plan de la salle">
        ${etat.joueurs.map((j) => siege(j, etape, actifs, compte)).join('')}
      </section>
      <section class="panneau">
        ${panneau(etape, compte)}
        ${
          etat.evenementMorts && etat.phase.type === 'jour'
            ? `<p class="note">${icone('bougie')} Event des morts prévu (${POUVOIRS_MORTS[etat.evenementMorts].titre}) : ils se réveilleront en premier la nuit prochaine.</p>`
            : ''
        }
        ${etat.infoMJ ? `<p class="info">${icone('info')} ${echapper(etat.infoMJ)}</p>` : ''}
        ${ui.erreur ? `<p class="erreur">${echapper(ui.erreur)}</p>` : ''}
      </section>
    </main>`;
}

/** Thème de la charte : Nuit pendant les réveils et hors partie, Jour du matin à la nuit suivante. */
function themeVoulu(): 'nuit' | 'jour' {
  const phase = ui.generateur || ui.modifSalle ? null : ui.etat?.phase.type;
  return phase === 'jour' || phase === 'fin' ? 'jour' : 'nuit';
}

const moinsDAnimations = window.matchMedia('(prefers-reduced-motion: reduce)');

function afficher(): void {
  if (!ui.scanner) arreterScan();
  app.innerHTML = ui.generateur
    ? ecranGenerateur(ui.generateur)
    : ui.modifSalle
      ? ecranAjustement(ui.modifSalle)
    : ui.partage
      ? ecranPartage(ui.partage, ui.info)
    : ui.scanner
      ? ecranScanner(ui.erreur)
    : ui.etat && ui.menuMorts
      ? ecranMenuMorts()
    : ui.etat && ui.revelation !== null
      ? ecranRevelation(ui.revelation)
      : ui.etat
        ? ecranPartie()
        : ecranChoix();

  definirAmbiance(ui.generateur || ui.partage || ui.scanner ? null : ambianceDe(ui.etat));
  definirMusique(musiqueDe(ui.etat));

  // Bascule nuit / jour : fondu de 600 ms (le fond de page change en douceur via le CSS).
  const theme = themeVoulu();
  const racine = document.documentElement;
  if (racine.dataset.theme !== theme) {
    const premiereFois = racine.dataset.theme === undefined;
    racine.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'jour' ? '#16130e' : '#0d1113');
    if (!premiereFois && !moinsDAnimations.matches) {
      app.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' });
    }
  }

  // Scanner : la caméra se (re)lance dans la vidéo qu'on vient d'afficher.
  const video = app.querySelector<HTMLVideoElement>('video.camera');
  if (ui.scanner && video && !ui.cameraEnPanne) {
    void demarrerScan(
      video,
      (texte) => {
        if (importerSalle(texte)) ui.scanner = false;
        afficher();
      },
      (message) => {
        ui.cameraEnPanne = true;
        ui.erreur = message;
        afficher();
      },
    );
  }
}

// ─── Clics ────────────────────────────────────────────────────────────

function toucherSiege(id: JoueurId): void {
  const etape = etapeSuivante(ui.etat!);
  if (etape.type === 'vote' && ui.modeVote === 'mains') {
    if (!etape.ciblesPossibles.includes(id)) return;
    ui.cibleMains = ui.cibleMains === id ? null : id;
    return;
  }
  if (etape.type === 'vote') {
    if (ui.votant === null) {
      if (!etape.votants.includes(id)) return;
      if (ui.votes[id] !== undefined) {
        delete ui.votes[id]; // re-toucher un votant annule son vote
        jouerEffet('ui_deselection');
      } else {
        ui.votant = id;
        jouerEffet('ui_selection');
      }
    } else if (id === ui.votant) {
      ui.votant = null;
      jouerEffet('ui_deselection');
    } else if (etape.ciblesPossibles.includes(id)) {
      ui.votes[ui.votant] = id;
      ui.votant = null;
      jouerEffet('ui_voix');
    }
    return;
  }
  if (!siegesActifs(etape).includes(id)) return;
  const max = nombreACocher(etape);
  if (ui.selection.includes(id)) {
    ui.selection = ui.selection.filter((x) => x !== id);
    jouerEffet('ui_deselection');
  } else if (max === 1 || ui.selection.length < max) {
    ui.selection = max === 1 ? [id] : [...ui.selection, id];
    jouerEffet('ui_selection');
  } else {
    jouerEffet('ui_erreur'); // déjà assez de joueurs choisis
  }
}

function valider(): void {
  const etape = etapeSuivante(ui.etat!);
  const [cible] = ui.selection;
  switch (etape.type) {
    case 'explication':
      if (etape.role === 'anatheme') jouer({ type: 'anatheme-choisir-modele', cible });
      if (etape.role === 'adepte') jouer({ type: 'adepte-choisir-mentor', cible });
      return;
    case 'reveil': {
      const mode = modeSaisie(etape.role, enExplication());
      if (mode.type === 'cibles') jouer(mode.action(ui.selection));
      return;
    }
    case 'decision':
      if (etape.decision.type === 'main-noire') jouer({ type: 'main-noire-tirer', cible });
      if (etape.decision.type === 'alpha-successeur') jouer({ type: 'alpha-successeur', cible });
      return;
    case 'election-alpha':
      jouer({ type: 'elire-alpha', cible });
      return;
    case 'reveil-morts':
      jouer({ type: 'morts-agir', cible });
      return;
  }
}

/**
 * « Valider la salle » : les changements sont enregistrés et la salle modifiée remplace la salle de base
 * (ex. « Clown » à 15 devient « Clown » à 13). Elle est sélectionnée sur l'écran de choix.
 * Renvoie false si le MJ refuse d'écraser une autre salle du même nom (on reste dans l'écran).
 */
function finirModifSalle(a: EtatAjustement): boolean {
  const ancienne = a.prevu;
  const nb = a.plan.nbJoueurs;
  const autre = nb !== ancienne.nbJoueurs && tousLesPlans().some((p) => p.salle === ancienne.salle && p.nbJoueurs === nb);
  if (autre && !confirm(`Il existe déjà une salle « ${ancienne.salle} » à ${nb} joueurs. La remplacer par celle-ci ?`)) {
    return false;
  }
  // Plans du code (ancienne salle, ou autre salle écrasée) : on les cache, ils ne s'effacent pas.
  for (const p of PLANS.length > 0 ? PLANS : PLANS_DEMO) {
    const touche = p.salle === ancienne.salle && (p.nbJoueurs === ancienne.nbJoueurs || p.nbJoueurs === nb);
    if (touche && !plansRemplaces.includes(p.id)) plansRemplaces = [...plansRemplaces, p.id];
  }
  plansPerso = remplacerSalle(plansPerso, ancienne, a.plan);
  ecrirePlansPerso();
  ui.salle = ancienne.salle;
  ui.nbJoueurs = nb;
  ui.prenoms = a.prenoms;
  ui.info =
    nb === ancienne.nbJoueurs
      ? `Salle « ${ancienne.salle} » enregistrée.`
      : `Salle « ${ancienne.salle} » enregistrée à ${nb} joueurs (au lieu de ${ancienne.nbJoueurs}).`;
  ui.modifSalle = null;
  return true;
}

app.addEventListener('click', (evt) => {
  debloquerAudio(); // le premier geste du MJ autorise le son (musique, ambiance)
  if (clicApresDeplacement()) return; // fin d'un glisser de siège, pas un clic
  const el = (evt.target as HTMLElement).closest<HTMLElement>('button');
  if (!el || el.hasAttribute('disabled')) return;
  // Chaque bouton fait un son : le sien s'il en a un, sinon le clic.
  const sonsAvant = nombreDeSonsDemandes();
  traiterClic(el);
  if (nombreDeSonsDemandes() === sonsAvant) jouerEffet('ui_clic');
});

function traiterClic(el: HTMLElement): void {
  const d = el.dataset;

  if (d.annuler !== undefined) return annulerDerniereAction();
  if (d.muet !== undefined) {
    basculerMuet();
    return afficher();
  }
  if (d.morceau !== undefined) {
    const morceau = MORCEAUX.find((m) => m.id === d.morceau);
    if (morceau) void choisirMorceau(morceau.id).then(afficher);
    jouerEffet('ui_selection');
    return;
  }

  // Event des morts : ouvrir l'écran des 3 pouvoirs, en choisir un, ou revenir en arrière.
  if (d.eventMorts !== undefined && ui.etat) {
    ui.menuMorts = true;
    ui.erreur = null;
    return afficher();
  }
  if (d.fermerMenuMorts !== undefined) {
    ui.menuMorts = false;
    return afficher();
  }
  if (d.pouvoirMorts !== undefined) {
    ui.menuMorts = false;
    return jouer({ type: 'evenement-morts', pouvoir: d.pouvoirMorts as PouvoirMorts });
  }
  if (d.retirerEventMorts !== undefined) {
    ui.menuMorts = false;
    return jouer({ type: 'annuler-evenement-morts' });
  }

  // Révélation à l'Oracle : seul le bouton Continuer la ferme.
  if (d.finRevelation !== undefined) {
    ui.revelation = null;
    // Le rôle suivant se réveille maintenant que l'Oracle a vu la carte.
    const suivant = ui.etat ? sonDeLEtape(etapeSuivante(ui.etat)) : null;
    if (suivant) jouerLot([{ son: suivant, delai: 0 }]);
    return afficher();
  }

  // Partage d'une salle (QR code) et scanner
  if (d.partager !== undefined) {
    ui.partage = plansPerso.find((p) => p.salle === ui.salle && p.nbJoueurs === ui.nbJoueurs) ?? null;
    ui.info = null;
    return afficher();
  }
  if (d.fermerPartage !== undefined) {
    ui.partage = null;
    ui.info = null;
    return afficher();
  }
  if (d.copierLien !== undefined && ui.partage) {
    const lien = lienDePartage(ui.partage);
    navigator.clipboard
      ?.writeText(lien)
      .then(() => {
        ui.info = 'Lien copié : envoie-le à la tablette (message, mail…).';
        jouerEffet('ui_succes');
      })
      .catch(() => {
        ui.info = `Copie impossible. Le lien : ${lien}`;
        jouerEffet('ui_erreur');
      })
      .finally(afficher);
    return;
  }
  if (d.scanner !== undefined) {
    ui.scanner = true;
    ui.cameraEnPanne = false;
    ui.erreur = null;
    ui.info = null;
    return afficher();
  }
  if (d.fermerScanner !== undefined) {
    ui.scanner = false;
    ui.erreur = null;
    return afficher();
  }
  if (d.importerLien !== undefined) {
    const lien = app.querySelector<HTMLInputElement>('[data-lien-salle]')?.value ?? '';
    if (importerSalle(lien)) ui.scanner = false;
    return afficher();
  }

  // Modifier la salle (joueurs en plus ou en moins)
  if (ui.modifSalle) {
    const modif = ui.modifSalle;
    const resultat = clicAjustement(modif, d);
    if (resultat?.type === 'fermer') ui.modifSalle = null;
    if (resultat?.type === 'valider') finirModifSalle(modif);
    return afficher();
  }

  // Générateur de salle
  if (ui.generateur) {
    if (d.genTirer !== undefined) jouerEffet('ui_tirage');
    const resultat = clicGenerateur(ui.generateur, d);
    if (resultat?.type === 'enregistrer') {
      ajouterPlanPerso(resultat.plan);
      jouerEffet('ui_succes');
    }
    if (resultat) ui.generateur = null;
    return afficher();
  }

  // Écran de choix
  if (!ui.etat) ui.info = null;
  if (d.ouvrirGenerateur !== undefined) {
    ui.generateur = nouveauGenerateur();
  } else if (d.supprimerPlan !== undefined) {
    if (!confirm(`Supprimer le plan « ${ui.salle} » à ${ui.nbJoueurs} joueurs ?`)) return;
    plansPerso = plansPerso.filter((p) => !(p.salle === ui.salle && p.nbJoueurs === ui.nbJoueurs));
    ecrirePlansPerso();
    ui.salle = sallesDisponibles(tousLesPlans())[0] ?? '';
    ui.nbJoueurs = nombresDeJoueurs(ui.salle, tousLesPlans())[0] ?? 0;
  } else if (d.salle !== undefined) {
    ui.salle = d.salle;
    ui.nbJoueurs = nombresDeJoueurs(ui.salle, tousLesPlans())[0] ?? 0;
    jouerEffet('ui_selection');
  } else if (d.nb !== undefined) {
    ui.nbJoueurs = Number(d.nb);
    jouerEffet('ui_selection');
  } else if (d.modifierSalle !== undefined) {
    try {
      ui.modifSalle = nouvelAjustement(choisirPlan(ui.salle, ui.nbJoueurs, tousLesPlans()), ui.prenoms);
    } catch (e) {
      ui.erreur = e instanceof Error ? e.message : String(e);
    }
  } else if (d.commencer !== undefined) {
    try {
      const plan = choisirPlan(ui.salle, ui.nbJoueurs, tousLesPlans());
      const prenoms = Array.from({ length: plan.nbJoueurs }, (_, i) => ui.prenoms[i] || null);
      ui.etat = creerPartie(plan, prenoms);
      ui.plan = plan;
      ui.historique = [];
      viderSaisie();
      sauvegarder();
      jouerLot(sonsDebutPartie(ui.etat));
      void garderEcranAllume();
    } catch (e) {
      ui.erreur = e instanceof Error ? e.message : String(e);
      jouerEffet('ui_erreur');
    }
  }
  // Partie
  else if (d.siege !== undefined) {
    toucherSiege(Number(d.siege));
  } else if (d.valider !== undefined) {
    return valider();
  } else if (d.passer !== undefined) {
    return jouer({ type: 'passer' });
  } else if (d.passerRole !== undefined) {
    const etape = etapeSuivante(ui.etat!);
    if (etape.type === 'reveil') {
      const mode = modeSaisie(etape.role, enExplication());
      if (mode.type === 'cibles' && mode.passer) return jouer(mode.passer.action);
    }
  } else if (d.sainte !== undefined) {
    return jouer({ type: 'sainte-sauver', utiliser: d.sainte === 'oui' });
  } else if (d.usurper !== undefined) {
    return jouer({ type: 'usurpateur-remplacer', cible: Number(d.usurper) });
  } else if (d.passerExplication !== undefined) {
    const sansChoix = ui.etat!.joueurs.some(
      (j) => (j.role === 'anatheme' || j.role === 'adepte') && j.memoire.lien === null,
    );
    const message =
      "Passer toute la nuit d'explication ?" +
      (sansChoix ? "\nL'Anathème et l'Adepte qui n'ont pas encore choisi joueront sans modèle ni mentor." : '');
    if (!confirm(message)) return;
    return jouer({ type: 'passer-explication' });
  } else if (d.ouiNon !== undefined) {
    const etape = etapeSuivante(ui.etat!);
    if (etape.type === 'reveil') {
      const mode = modeSaisie(etape.role, enExplication());
      if (mode.type === 'oui-non') return jouer(d.ouiNon === 'oui' ? mode.oui.action : mode.non.action);
    }
  } else if (d.sacrifice !== undefined) {
    return jouer({ type: 'sacrifice', accepter: d.sacrifice === 'oui' });
  } else if (d.secondVote !== undefined) {
    return jouer({ type: 'second-vote', accepter: d.secondVote === 'oui' });
  } else if (d.eliminer !== undefined) {
    return jouer({ type: 'eliminer', cible: Number(d.eliminer) });
  } else if (d.voter !== undefined) {
    return jouer({ type: 'vote', votes: ui.votes });
  } else if (d.voterMains !== undefined) {
    return jouer({ type: 'vote-main-levee', mains: ui.mains, voteAlpha: ui.voteAlpha });
  } else if (d.modeVote !== undefined) {
    // Changer de façon de saisir repart d'une saisie vide (les deux ne se mélangent pas).
    ui.modeVote = d.modeVote === 'voix' ? 'voix' : 'mains';
    viderSaisie();
  } else if ((d.mains !== undefined || d.mainsPas !== undefined) && ui.cibleMains !== null) {
    const cible = ui.cibleMains;
    const avant = ui.mains[cible] ?? 0;
    const n = Math.max(0, d.mains !== undefined ? Number(d.mains) : avant + Number(d.mainsPas));
    ui.mains = { ...ui.mains, [cible]: n };
    if (n === 0) delete ui.mains[cible];
    if (n === 0 && ui.voteAlpha === cible) ui.voteAlpha = null;
  } else if (d.voteAlpha !== undefined) {
    const cible = Number(d.voteAlpha);
    ui.voteAlpha = ui.voteAlpha === cible ? null : cible;
  } else if (d.quitter !== undefined) {
    if (!confirm('Abandonner la partie en cours ?')) return;
    ui.menuMorts = false;
    ui.etat = null;
    ui.plan = null;
    ui.historique = [];
    viderSaisie();
    sauvegarder();
  } else if (d.nouvelle !== undefined) {
    ui.etat = null;
    ui.plan = null;
    ui.historique = [];
    viderSaisie();
    sauvegarder();
  }
  afficher();
}

// Générateur et « Modifier la salle » : appui long sur un siège puis glisser pour le placer.
activerDeplacement(app, (numero, position) => {
  if (position && ui.generateur) {
    deplacerDansGenerateur(ui.generateur, numero, position);
    jouerEffet('ui_glisser');
  } else if (position && ui.modifSalle) {
    deplacerDansAjustement(ui.modifSalle, numero, position);
    jouerEffet('ui_glisser');
  }
  afficher();
});

app.addEventListener('input', (evt) => {
  const el = evt.target as HTMLInputElement;
  if (el.dataset.prenom !== undefined) ui.prenoms[Number(el.dataset.prenom)] = el.value;
  if (el.dataset.genSalle !== undefined && ui.generateur) ui.generateur.salle = el.value;
  // Volumes : réglés en direct pendant qu'on glisse le curseur (sans redessiner l'écran).
  const canal = el.dataset.volume;
  if (canal === 'musique' || canal === 'ambiance' || canal === 'effets') {
    debloquerAudio();
    reglerVolume(canal, Number(el.value));
  }
});

app.addEventListener('change', (evt) => {
  const el = evt.target as HTMLInputElement;
  // Curseur des effets relâché : un son pour entendre le nouveau volume.
  if (el.dataset.volume === 'effets') jouerEffet('ui_valider');
  if (el.dataset.musiqueFichier !== undefined && el.files?.[0]) {
    debloquerAudio();
    choisirMusiquePerso(el.files[0])
      .then(() => jouerEffet('ui_succes'))
      .catch(() => {
        ui.erreur = "Impossible de garder cette musique sur l'appareil (stockage plein ou refusé).";
        jouerEffet('ui_erreur');
      })
      .finally(afficher);
  }
});

// ─── Tablette : écran allumé, appli installable et hors ligne ─────────

/** Empêche l'iPad de se mettre en veille pendant la partie (si le navigateur le permet). */
async function garderEcranAllume(): Promise<void> {
  try {
    if (ui.etat && document.visibilityState === 'visible' && 'wakeLock' in navigator) {
      await navigator.wakeLock.request('screen');
    }
  } catch {
    // Refusé (batterie faible…) : pas grave.
  }
}
document.addEventListener('visibilitychange', () => void garderEcranAllume());

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // Pas de service worker : l'appli marche, mais pas hors ligne.
  });
}

/** Lien de partage ouvert directement (QR code scanné avec l'appareil photo) : on ajoute la salle. */
function importerDepuisLien(): void {
  if (!new RegExp(`[#?&]${PARAM_PARTAGE}=`).test(location.hash)) return;
  importerSalle(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
}

restaurer();
importerDepuisLien();
afficher();
void garderEcranAllume();
