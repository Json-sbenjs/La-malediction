// Event des morts (bouton « Event », docs/deroule-partie.md § 8) : les morts protègent, tuent
// ou mettent une voix contre un joueur. La nuit ils jouent tout de suite, le jour ils jouent en premier la nuit suivante.
import { describe, expect, it } from 'vitest';
import {
  annuler,
  appliquer,
  compterMainsLevees,
  compterVotes,
  etapeSuivante,
  memoriser,
  peutLancerEvenement,
  type EtatPartie,
  type RoleId,
} from '../../src/engine';
import { finirNuit, jouerJusquA, jouerNuit, nouvellePartie, planDeTest } from './aides';

const pelerins = (n: number): RoleId[] => Array.from({ length: n }, () => 'pelerin');

// 1 Courtisane, 2 Protecteur, 3 Oracle, 4-5 Spectres, 6 Sainte, 7-12 Pèlerins
const PLAN = planDeTest(['courtisane', 'protecteur', 'oracle', 'spectre', 'spectre', 'sainte', ...pelerins(6)]);

/** Jour 1, Alpha = siège 3, avec un mort (siège 12, tué par les Spectres). */
function auJour1(): EtatPartie {
  return finirNuit(nouvellePartie(PLAN, [], { alpha: 3 }), { spectre: { type: 'spectres-attaquer', cible: 12 } });
}

/** Nuit 2 qui commence (personne n'est éliminé au jour 1). */
function aLaNuit2(): EtatPartie {
  return appliquer(auJour1(), { type: 'passer' });
}

describe('event des morts : quand le lancer', () => {
  it("pas sans mort : ni pendant l'explication, ni à la première nuit", () => {
    const nuit1 = nouvellePartie(PLAN);
    expect(peutLancerEvenement(nuit1)).toBe(false);
    expect(() => appliquer(nuit1, { type: 'evenement-morts', pouvoir: 'tuer' })).toThrow(/au moins un mort/);
  });

  it('la nuit comme le jour, dès qu’il y a un mort', () => {
    expect(peutLancerEvenement(auJour1())).toBe(true);
    expect(peutLancerEvenement(aLaNuit2())).toBe(true);
  });
});

describe("event lancé la nuit : il passe en priorité, le rôle en cours joue juste après", () => {
  it('les morts se réveillent avant le rôle qui devait jouer', () => {
    const etat = jouerJusquA(aLaNuit2(), 'spectre');
    expect(etapeSuivante(etat)).toMatchObject({ type: 'reveil', role: 'spectre' });

    const avecEvent = appliquer(etat, { type: 'evenement-morts', pouvoir: 'proteger' });
    expect(etapeSuivante(avecEvent)).toMatchObject({ type: 'reveil-morts', pouvoir: 'proteger', morts: [12] });

    const apres = appliquer(avecEvent, { type: 'morts-agir', cible: 7 });
    expect(etapeSuivante(apres)).toMatchObject({ type: 'reveil', role: 'spectre' }); // les Spectres reprennent
  });

  it('les morts ne visent que des vivants', () => {
    const etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    const etape = etapeSuivante(etat);
    expect(etape.type === 'reveil-morts' && etape.ciblesPossibles).not.toContain(12);
    expect(() => appliquer(etat, { type: 'morts-agir', cible: 12 })).toThrow(/ne peuvent pas viser/);
  });

  it("pendant leur réveil, on ne peut pas jouer l'action d'un autre rôle", () => {
    const etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    expect(() => appliquer(etat, { type: 'courtisane-occuper', cible: 7 })).toThrow(/tour des morts/);
  });

  it('ils peuvent ne rien faire : la nuit reprend', () => {
    const etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    const apres = appliquer(etat, { type: 'passer' });
    expect(apres.evenementMorts).toBeNull();
    expect(etapeSuivante(apres)).toMatchObject({ type: 'reveil', role: 'courtisane' });
  });

  it("lancé au moment de la fin de nuit, il passe avant la résolution", () => {
    const fin = jouerNuit(aLaNuit2());
    expect(etapeSuivante(fin).type).toBe('resolution-nuit');
    const etat = appliquer(fin, { type: 'evenement-morts', pouvoir: 'tuer' });
    expect(etapeSuivante(etat).type).toBe('reveil-morts');
    expect(etapeSuivante(appliquer(etat, { type: 'morts-agir', cible: 8 }))).toMatchObject({
      type: 'resolution-nuit',
      morts: [8],
    });
  });
});

describe('event lancé le jour : les morts se réveillent en premier la nuit suivante', () => {
  it('rien ne change pendant le jour', () => {
    const etat = appliquer(auJour1(), { type: 'evenement-morts', pouvoir: 'voix' });
    expect(etapeSuivante(etat).type).toBe('vote');
  });

  it('la nuit suivante commence par les morts, puis le premier rôle', () => {
    let etat = appliquer(auJour1(), { type: 'evenement-morts', pouvoir: 'proteger' });
    etat = appliquer(etat, { type: 'passer' }); // personne n'est éliminé : nuit 2
    expect(etat.phase).toMatchObject({ type: 'nuit', numero: 2 });
    expect(etapeSuivante(etat)).toMatchObject({ type: 'reveil-morts', pouvoir: 'proteger' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 7 });
    expect(etapeSuivante(etat)).toMatchObject({ type: 'reveil', role: 'courtisane' });
    expect(etat.joueurs[6].statuts.protege).toBe(true);
  });
});

describe('revenir en arrière', () => {
  it("l'event prévu se retire tant que les morts n'ont pas joué", () => {
    const etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    const retire = appliquer(etat, { type: 'annuler-evenement-morts' });
    expect(retire.evenementMorts).toBeNull();
    expect(etapeSuivante(retire)).toMatchObject({ type: 'reveil', role: 'courtisane' });
  });

  it("« Annuler » (historique) revient à l'état d'avant l'event", () => {
    const avant = aLaNuit2();
    const apres = appliquer(avant, { type: 'evenement-morts', pouvoir: 'tuer' });
    expect(annuler(memoriser([], avant))?.etat).toBe(avant);
    expect(apres.evenementMorts).toBe('tuer');
  });

  it("on peut changer d'avis : un nouvel event remplace celui prévu", () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    etat = appliquer(etat, { type: 'evenement-morts', pouvoir: 'voix' });
    expect(etapeSuivante(etat)).toMatchObject({ type: 'reveil-morts', pouvoir: 'voix' });
  });
});

describe('les trois pouvoirs', () => {
  it('protéger : la victime des Spectres ne meurt pas', () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'proteger' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 7 });
    etat = finirNuit(etat, { spectre: { type: 'spectres-attaquer', cible: 7 } });
    expect(etat.joueurs[6].vivant).toBe(true);
  });

  it('protéger : la Sainte ne gâche pas sa potion sur une victime protégée par les morts', () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'proteger' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 7 });
    etat = jouerJusquA(etat, 'sainte', { spectre: { type: 'spectres-attaquer', cible: 7 } });
    expect(etapeSuivante(etat)).toMatchObject({ role: 'sainte', ciblesPossibles: [] });
  });

  it('tuer : la cible meurt au matin, et ses effets de mort se déclenchent', () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 8 });
    expect(etat.victimeMorts).toBe(8);
    etat = finirNuit(etat);
    expect(etat.joueurs[7].vivant).toBe(false);
    expect(etat.joueurs[7].revele).toBe(true);
  });

  it('tuer : la protection du Protecteur la sauve', () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 8 });
    etat = finirNuit(etat, { protecteur: { type: 'protecteur-proteger', cible: 8 } });
    expect(etat.joueurs[7].vivant).toBe(true);
  });

  it('tuer : la Sainte ne la sauve pas (elle ne sauve que la victime des Spectres)', () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'tuer' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 8 });
    etat = jouerJusquA(etat, 'sainte');
    expect(etapeSuivante(etat)).toMatchObject({ role: 'sainte', ciblesPossibles: [] });
  });

  it('voix : annoncée au matin, une voix contre le joueur au vote du jour', () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'voix' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 9 });
    etat = finirNuit(etat);
    expect(etat.phase).toMatchObject({ type: 'jour', numero: 2 });
    expect(etat.infoMJ).toMatch(/voix contre siège 9/);
    expect(compterVotes(etat, {}).compte[9]).toBe(1);
    expect(compterMainsLevees(etat, {}, null).compte[9]).toBe(1);
  });

  it("voix : elle s'ajoute à la marque de l'Inquisiteur sur le même joueur", () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'voix' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 9 });
    etat = finirNuit(etat);
    etat = { ...etat, marque: 9 };
    expect(compterVotes(etat, { 7: 9 }).compte[9]).toBe(3);
  });

  it('voix : elle ne vaut que pour le premier vote du jour', () => {
    let etat = appliquer(aLaNuit2(), { type: 'evenement-morts', pouvoir: 'voix' });
    etat = appliquer(etat, { type: 'morts-agir', cible: 9 });
    etat = finirNuit(etat);
    etat = appliquer(etat, { type: 'passer' });
    expect(etat.voixMorts).toBeNull();
  });
});
