import { describe, expect, it } from 'vitest';
import {
  ajouterRole,
  ajouterSiege,
  appliquerComposition,
  cartesRestantes,
  changerRole,
  compositionConseillee,
  disposerSelonForme,
  creerPartie,
  ecartAvecConseillee,
  equilibreSpectres,
  melangerRoles,
  placeLibre,
  remplacerSalle,
  retirerRole,
  retirerSiege,
  validerPlan,
  compterRoles,
} from '../../src/engine';
import { disposer, pupitreParDefaut } from '../../src/engine/generateur';
import { PLAN_COMPLET, planDeTest } from './aides';

// PLAN_COMPLET (12) : 1 Courtisane, 2 Protecteur, 3 Oracle, 4 Instinct, 5-6 Spectres,
// 7 Sainte, 8 Vipère, 9 Main Noire, 10-12 Pèlerins.

describe('ajuster une salle avant de lancer la partie', () => {
  it('retirer un siège : les suivants sont renumérotés et gardent leur place', () => {
    const plan = {
      ...PLAN_COMPLET,
      sieges: PLAN_COMPLET.sieges.map((s) => ({ ...s, position: { x: s.numero * 5, y: 10 } })),
    };
    const ajuste = retirerSiege(plan, 4);
    expect(ajuste.nbJoueurs).toBe(11);
    expect(ajuste.id).toBe('Test-11');
    expect(ajuste.sieges.map((s) => s.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(ajuste.sieges[3]).toEqual({ numero: 4, role: 'spectre', position: { x: 25, y: 10 } });
    expect(ajuste.sieges.some((s) => s.role === 'instinct')).toBe(false);
    expect(validerPlan(ajuste)).toEqual([]);
    expect(PLAN_COMPLET.nbJoueurs).toBe(12); // le plan d'origine n'est pas modifié
  });

  it('15 joueurs prévus, 13 présents : on retire deux sièges et la partie se lance', () => {
    const plan15 = planDeTest([
      'spectre', 'spectre', 'spectre', 'oracle', 'protecteur', 'sainte', 'vipere',
      'pelerin', 'pelerin', 'pelerin', 'pelerin', 'pelerin', 'courtisane', 'instinct', 'main-noire',
    ]);
    const plan13 = retirerSiege(retirerSiege(plan15, 15), 9);
    expect(plan13.nbJoueurs).toBe(13);
    expect(creerPartie(plan13).joueurs).toHaveLength(13);
  });

  it('pas moins de 8 joueurs', () => {
    const plan8 = planDeTest(['spectre', 'spectre', 'oracle', 'pelerin', 'pelerin', 'pelerin', 'pelerin', 'pelerin']);
    expect(() => retirerSiege(plan8, 1)).toThrow(/au moins 8/);
    expect(() => retirerSiege(PLAN_COMPLET, 99)).toThrow(/inconnu/);
  });

  it('ajouter un siège : numéro suivant, rôle choisi, place libre', () => {
    const ajuste = ajouterSiege(PLAN_COMPLET, 'pelerin');
    expect(ajuste.nbJoueurs).toBe(13);
    expect(ajuste.id).toBe('Test-13');
    expect(ajuste.sieges[12]).toMatchObject({ numero: 13, role: 'pelerin' });
    expect(validerPlan(ajuste)).toEqual([]);
  });

  it("ajouter : pas un rôle dont toutes les cartes sont posées, ni le Revenant", () => {
    expect(cartesRestantes(PLAN_COMPLET, 'oracle')).toBe(0);
    expect(() => ajouterSiege(PLAN_COMPLET, 'oracle')).toThrow(/déjà posées/);
    expect(() => ajouterSiege(PLAN_COMPLET, 'revenant')).toThrow(/ne se pose pas/);
  });

  it('pas plus de 30 joueurs', () => {
    let plan = PLAN_COMPLET;
    const roles = [
      ...Array<'pelerin'>(7).fill('pelerin'), ...Array<'spectre'>(4).fill('spectre'),
      'augure', 'medium', 'inquisiteur', 'enchanteur', 'sacrifie', 'bourreau', 'devoue',
    ] as const;
    for (const role of roles) plan = ajouterSiege(plan, role);
    expect(plan.nbJoueurs).toBe(30);
    expect(validerPlan(plan)).toEqual([]);
    expect(() => ajouterSiege(plan, 'adepte')).toThrow(/30 joueurs au maximum/);
  });

  it('la place libre est loin des sièges existants', () => {
    const plan = planDeTest(['spectre', 'spectre', 'pelerin', 'pelerin', 'pelerin', 'pelerin', 'pelerin', 'pelerin']);
    plan.sieges.forEach((s, i) => (s.position = { x: 10 + i, y: 10 }));
    const place = placeLibre(plan);
    expect(Math.hypot(place.x - 10, place.y - 10)).toBeGreaterThan(80);
  });

  it("changer le rôle d'un siège", () => {
    const ajuste = changerRole(PLAN_COMPLET, 6, 'pelerin');
    expect(ajuste.sieges[5].role).toBe('pelerin');
    expect(changerRole(PLAN_COMPLET, 6, 'spectre')).toBe(PLAN_COMPLET); // même rôle : rien ne change
    expect(() => changerRole(PLAN_COMPLET, 10, 'oracle')).toThrow(/déjà posées/);
  });

  it('un plan à moitié ajusté est refusé au lancement (Trinité incomplète)', () => {
    const plan = planDeTest(['spectre', 'spectre', 'trinite', 'trinite', 'trinite', 'pelerin', 'pelerin', 'pelerin', 'pelerin']);
    const ajuste = retirerSiege(plan, 5);
    expect(validerPlan(ajuste)).toContain('La Trinité : il faut 3 membres');
    expect(() => creerPartie(ajuste)).toThrow(/Trinité/);
  });

  it('aide à l’équilibre : Spectres prévus et conseillés', () => {
    // À 12 joueurs débutants, on conseille 2 Spectres (docs/compositions.md).
    expect(equilibreSpectres(PLAN_COMPLET)).toEqual({ actuels: 2, conseilles: 2 });
    // À 18, on en conseille 3 : un plan à 2 Spectres est signalé.
    expect(equilibreSpectres({ ...PLAN_COMPLET, nbJoueurs: 18 })).toEqual({ actuels: 2, conseilles: 3 });
    // De 26 à 30 aussi (5 ou 6 Spectres).
    expect(equilibreSpectres({ ...PLAN_COMPLET, nbJoueurs: 28 })).toEqual({ actuels: 2, conseilles: 5 });
    expect(equilibreSpectres({ ...PLAN_COMPLET, nbJoueurs: 30 })).toEqual({ actuels: 2, conseilles: 6 });
  });
});

describe('modifier la salle rôle par rôle (comme la salle sur mesure)', () => {
  it('« − » sur un rôle retire son siège qui a le plus grand numéro', () => {
    const { plan, retires } = retirerRole(PLAN_COMPLET, 'pelerin');
    expect(retires).toEqual([12]);
    expect(plan.nbJoueurs).toBe(11);
    expect(plan.sieges.filter((s) => s.role === 'pelerin')).toHaveLength(2);
    expect(() => retirerRole(PLAN_COMPLET, 'medium')).toThrow(/Aucun siège/);
  });

  it('« − » sur la Trinité retire les 3 membres', () => {
    const plan = planDeTest(['spectre', 'trinite', 'pelerin', 'trinite', 'pelerin', 'trinite', 'pelerin', 'pelerin', 'pelerin', 'spectre', 'oracle']);
    const { plan: ajuste, retires } = retirerRole(plan, 'trinite');
    expect(retires).toEqual([6, 4, 2]);
    expect(ajuste.nbJoueurs).toBe(8);
    expect(validerPlan(ajuste)).toEqual([]);
  });

  it('« + » ajoute un siège, ou tout le groupe des Doubles', () => {
    expect(ajouterRole(PLAN_COMPLET, 'medium').sieges[12]).toMatchObject({ numero: 13, role: 'medium' });
    const avecDoubles = ajouterRole(PLAN_COMPLET, 'doubles');
    expect(avecDoubles.nbJoueurs).toBe(14);
    expect(validerPlan(avecDoubles)).toEqual([]);
    expect(() => ajouterRole(PLAN_COMPLET, 'oracle')).toThrow(/déjà posées/);
  });

  it('mélanger les rôles garde les sièges à leur place', () => {
    const plan = {
      ...PLAN_COMPLET,
      sieges: PLAN_COMPLET.sieges.map((s) => ({ ...s, position: { x: s.numero, y: 1 } })),
    };
    const melange = melangerRoles(plan, () => 0);
    expect(melange.sieges.map((s) => s.position)).toEqual(plan.sieges.map((s) => s.position));
    expect(melange.sieges.map((s) => s.role).sort()).toEqual(plan.sieges.map((s) => s.role).sort());
    expect(melange.sieges.map((s) => s.role)).not.toEqual(plan.sieges.map((s) => s.role));
  });
});

describe('valider la salle modifiée : elle remplace la salle de base', () => {
  const salle15 = { ...ajouterRole(ajouterRole(ajouterRole(PLAN_COMPLET, 'pelerin'), 'medium'), 'augure'), salle: 'Clown', id: 'Clown-15' };
  const autre = { ...PLAN_COMPLET, salle: 'Grange', id: 'Grange-12' };

  it('15 → 13 : la salle à 15 disparaît, celle à 13 la remplace', () => {
    const modifiee = retirerRole(retirerRole(salle15, 'augure').plan, 'medium').plan;
    const apres = remplacerSalle([autre, salle15], salle15, modifiee);
    expect(apres.map((p) => p.id)).toEqual(['Grange-12', 'Clown-13']);
    expect(apres[1]).toMatchObject({ salle: 'Clown', nbJoueurs: 13 });
  });

  it('même nombre de joueurs (rôles échangés) : la salle est simplement mise à jour', () => {
    const modifiee = melangerRoles(salle15, () => 0);
    const apres = remplacerSalle([salle15], salle15, modifiee);
    expect(apres).toHaveLength(1);
    expect(apres[0].sieges).toEqual(modifiee.sieges);
  });

  it('une salle du même nom au nouveau nombre de joueurs est écrasée', () => {
    const clown13 = { ...retirerRole(retirerRole(salle15, 'augure').plan, 'pelerin').plan, id: 'Clown-13' };
    const modifiee = retirerRole(retirerRole(salle15, 'augure').plan, 'medium').plan;
    const apres = remplacerSalle([clown13, salle15], salle15, modifiee);
    expect(apres.map((p) => p.id)).toEqual(['Clown-13']);
    expect(apres[0].sieges).toEqual(modifiee.sieges);
  });

  it('renommer la salle : elle prend le nouveau nom, l\'ancienne disparaît', () => {
    const modifiee = { ...retirerRole(retirerRole(salle15, 'augure').plan, 'medium').plan, salle: '  Chapiteau ' };
    const apres = remplacerSalle([autre, salle15], salle15, modifiee);
    expect(apres.map((p) => p.id)).toEqual(['Grange-12', 'Chapiteau-13']);
    expect(apres[1]).toMatchObject({ salle: 'Chapiteau', nbJoueurs: 13 });
  });

  it('renommer sans changer le nombre de joueurs : la salle est simplement renommée', () => {
    const apres = remplacerSalle([salle15], salle15, { ...salle15, salle: 'Chapiteau' });
    expect(apres.map((p) => p.id)).toEqual(['Chapiteau-15']);
  });

  it('renommer vers une salle qui existe déjà à ce nombre de joueurs : elle est écrasée', () => {
    // salle15 moins 3 rôles = 12 joueurs, comme la « Grange » à 12.
    const a12 = retirerRole(retirerRole(retirerRole(salle15, 'augure').plan, 'medium').plan, 'pelerin').plan;
    const apres = remplacerSalle([autre, salle15], salle15, { ...a12, salle: 'Grange' });
    expect(apres.map((p) => p.id)).toEqual(['Grange-12']);
    expect(apres[0].sieges).toEqual(a12.sieges);
  });

  it('nom vide : on garde l\'ancien nom', () => {
    const apres = remplacerSalle([salle15], salle15, { ...salle15, salle: '   ' });
    expect(apres.map((p) => p.id)).toEqual(['Clown-15']);
  });
});

describe('« Composition conseillée » dans Modifier la salle', () => {
  // Salle à 10 de la capture du 17/12/2026 : 2 Spectres, 2 Pèlerins, Oracle, Protecteur, Sainte, Courtisane, Doubles ×2.
  const base10 = planDeTest([
    'spectre', 'pelerin', 'oracle', 'doubles', 'protecteur',
    'spectre', 'sainte', 'courtisane', 'pelerin', 'doubles',
  ]);
  const salle10 = { ...base10, sieges: base10.sieges.map((s) => ({ ...s, position: { x: s.numero * 8, y: 20 } })) };

  it('met d\'un coup les rôles conseillés pour 10 joueurs', () => {
    const { plan } = appliquerComposition(salle10, compositionConseillee(10)!);
    expect(plan.nbJoueurs).toBe(10);
    expect(ecartAvecConseillee(compterRoles(plan), 10)).toEqual([]);
    expect(validerPlan(plan)).toEqual([]);
  });

  it('les sièges dont le rôle est conseillé gardent leur place et leur rôle', () => {
    const { plan } = appliquerComposition(salle10, compositionConseillee(10)!);
    const gardes = ['spectre', 'oracle', 'protecteur', 'sainte'];
    for (const s of salle10.sieges.filter((s) => gardes.includes(s.role))) {
      expect(plan.sieges.some((p) => p.role === s.role && p.position.x === s.position.x && p.position.y === s.position.y)).toBe(true);
    }
  });

  it('change aussi le nombre de joueurs : 10 → 13 et 10 → 8', () => {
    const a13 = appliquerComposition(salle10, compositionConseillee(13)!).plan;
    expect(a13.nbJoueurs).toBe(13);
    expect(ecartAvecConseillee(compterRoles(a13), 13)).toEqual([]);
    const a8 = appliquerComposition(salle10, compositionConseillee(8)!).plan;
    expect(a8.nbJoueurs).toBe(8);
    expect(ecartAvecConseillee(compterRoles(a8), 8)).toEqual([]);
  });

  it('à 8 joueurs, ne passe jamais sous 8 en cours de route', () => {
    const salle8 = planDeTest(['spectre', 'spectre', 'pelerin', 'pelerin', 'pelerin', 'oracle', 'protecteur', 'sainte']);
    const { plan } = appliquerComposition(salle8, compositionConseillee(8)!);
    expect(ecartAvecConseillee(compterRoles(plan), 8)).toEqual([]);
  });

  it('donne les sièges retirés, pour décaler les prénoms', () => {
    const { retires } = appliquerComposition(salle10, compositionConseillee(10)!);
    expect(retires.length).toBe(5); // 2 Pèlerins, la Courtisane et les 2 Doubles
  });

  it('salle déjà conseillée : rien ne change', () => {
    const { plan, retires } = appliquerComposition(salle10, compositionConseillee(10)!);
    const encore = appliquerComposition(plan, compositionConseillee(10)!);
    expect(encore.plan).toEqual(plan);
    expect(encore.retires).toEqual([]);
    expect(retires.length).toBeGreaterThan(0);
  });
});

describe('forme de la salle dans Modifier la salle', () => {
  const salle = {
    ...PLAN_COMPLET,
    sieges: PLAN_COMPLET.sieges.map((s) => ({ ...s, position: { x: 3 * s.numero, y: 7 } })),
    pupitre: { x: 90, y: 90 },
  };

  it.each(['ovale', 'rectangle', 'u', 'rangees'] as const)('%s : sièges replacés selon la forme, rôles gardés', (forme) => {
    const plan = disposerSelonForme(salle, forme);
    const positions = disposer(forme, 12);
    expect(plan.sieges.map((s) => s.numero)).toEqual(salle.sieges.map((s) => s.numero));
    expect(plan.sieges.map((s) => s.role)).toEqual(salle.sieges.map((s) => s.role));
    expect(plan.sieges.map((s) => s.position)).toEqual(positions);
    expect(plan.pupitre).toEqual(pupitreParDefaut(forme, positions));
    expect(validerPlan(plan)).toEqual([]);
  });

  it('le plan d\'origine ne bouge pas', () => {
    disposerSelonForme(salle, 'u');
    expect(salle.sieges[0].position).toEqual({ x: 3, y: 7 });
  });
});
