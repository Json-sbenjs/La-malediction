// Pupitre du MJ : point de repère fixe sur le plan de la salle (docs/salles.md, « Le pupitre du MJ »).
import { describe, expect, it } from 'vitest';
import { ajouterSiege, placeLibre, retirerSiege } from '../../src/engine/ajustement';
import { compositionConseillee, genererPlan, type Forme } from '../../src/engine/generateur';
import { decoderPlan, encoderPlan } from '../../src/engine/partage';
import { validerPlan } from '../../src/engine/plans';
import { deplacerPupitre, endroitLePlusLibre, positionPupitre } from '../../src/engine/pupitre';
import { planDeTest } from './aides';

function salle(forme: Forme = 'ovale', nb = 12) {
  return genererPlan({ salle: 'Salle des fêtes', forme, composition: compositionConseillee(nb)!, alea: () => 0.3 });
}

describe('pupitre du MJ', () => {
  it.each(['ovale', 'rectangle'] as const)('se met au centre de la table (%s)', (forme) => {
    expect(salle(forme).pupitre).toEqual({ x: 50, y: 50 });
  });

  it('dans les tables en U, se met à l’intérieur du U, loin de tous les sièges', () => {
    const plan = salle('u');
    const pupitre = plan.pupitre!;
    const plusProche = Math.min(...plan.sieges.map((s) => Math.hypot(s.position.x - pupitre.x, s.position.y - pupitre.y)));
    expect(plusProche).toBeGreaterThan(25);
  });

  it('se déplace à la main, borné au plan et arrondi au dixième, sans toucher aux sièges', () => {
    const plan = salle();
    const deplace = deplacerPupitre(plan, { x: 12.345, y: 120 });
    expect(deplace.pupitre).toEqual({ x: 12.3, y: 100 });
    expect(deplace.sieges).toEqual(plan.sieges);
  });

  it('reste à sa place quand on tire à nouveau les rôles', () => {
    const pupitre = { x: 10, y: 90 };
    const plan = genererPlan({ salle: 'Clown', forme: 'ovale', composition: compositionConseillee(10)!, pupitre });
    expect(plan.pupitre).toEqual(pupitre);
  });

  it('salle d’avant le pupitre : il se met à l’endroit le plus libre', () => {
    const plan = planDeTest(['spectre', 'spectre', 'pelerin', 'pelerin', 'pelerin', 'pelerin', 'pelerin', 'pelerin']);
    plan.sieges.forEach((s, i) => (s.position = { x: 10 + i, y: 10 }));
    expect(plan.pupitre).toBeUndefined();
    expect(positionPupitre(plan)).toEqual(endroitLePlusLibre(plan.sieges.map((s) => s.position)));
    expect(positionPupitre(plan)).toEqual({ x: 95, y: 95 });
  });

  it('un siège ajouté ne se pose pas sur le pupitre', () => {
    const plan = deplacerPupitre(salle(), { x: 50, y: 50 });
    expect(placeLibre(plan)).not.toEqual({ x: 50, y: 50 });
    const ajoute = ajouterSiege(plan, 'pelerin');
    const nouveau = ajoute.sieges[ajoute.sieges.length - 1].position;
    expect(Math.hypot(nouveau.x - 50, nouveau.y - 50)).toBeGreaterThan(10);
  });

  it('reste en place quand on ajoute ou retire un siège', () => {
    const plan = deplacerPupitre(salle(), { x: 20, y: 30 });
    expect(retirerSiege(plan, 3).pupitre).toEqual({ x: 20, y: 30 });
    expect(ajouterSiege(plan, 'pelerin').pupitre).toEqual({ x: 20, y: 30 });
  });

  it('un pupitre hors du plan rend le plan invalide', () => {
    expect(validerPlan({ ...salle(), pupitre: { x: 50, y: 101 } })).toContain('pupitre du MJ : position hors du plan');
  });

  describe('partage (QR code)', () => {
    it('le pupitre déplacé voyage avec la salle', () => {
      const plan = deplacerPupitre(salle(), { x: 33.3, y: 4.5 });
      expect(decoderPlan(encoderPlan(plan)).pupitre).toEqual({ x: 33.3, y: 4.5 });
    });

    it('un lien d’avant le pupitre reste lisible (pupitre à l’endroit le plus libre)', () => {
      const { pupitre: _, ...sansPupitre } = salle();
      const recu = decoderPlan(encoderPlan(sansPupitre));
      expect(recu.pupitre).toBeUndefined();
      expect(positionPupitre(recu)).toEqual({ x: 50, y: 50 });
    });

    it('refuse un pupitre illisible', () => {
      const contenu = { v: 1, s: 'Salle', r: salle().sieges.map((s) => s.role), p: salle().sieges.flatMap(() => [500, 500]), m: ['a'] };
      const code = btoa(JSON.stringify(contenu)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      expect(() => decoderPlan(code)).toThrow(/pupitre/);
    });
  });
});
