// Écran « Modifier la salle » : forme de la salle (src/web/ajustement.ts, docs/salles.md).
import { describe, expect, it } from 'vitest';
import { disposer } from '../../src/engine/generateur';
import { clicAjustement, deplacerDansAjustement, nouvelAjustement } from '../../src/web/ajustement';
import { PLAN_COMPLET } from '../engine/aides';

const positions = (a: ReturnType<typeof nouvelAjustement>) => a.plan.sieges.map((s) => s.position);

describe('Modifier la salle : forme de la salle', () => {
  it('au départ, aucune forme : les sièges restent comme dans la salle de base', () => {
    const a = nouvelAjustement(PLAN_COMPLET, []);
    expect(a.forme).toBeNull();
    expect(a.plan.sieges).toEqual(PLAN_COMPLET.sieges);
  });

  it('choisir une forme replace les sièges selon cette forme', () => {
    const a = nouvelAjustement(PLAN_COMPLET, []);
    clicAjustement(a, { ajForme: 'rangees' });
    expect(a.forme).toBe('rangees');
    expect(positions(a)).toEqual(disposer('rangees', 12));
  });

  it('avec une forme choisie, ajouter ou retirer un joueur replace tout selon la forme', () => {
    const a = nouvelAjustement(PLAN_COMPLET, []);
    clicAjustement(a, { ajForme: 'ovale' });
    clicAjustement(a, { ajPlus: 'medium' });
    expect(positions(a)).toEqual(disposer('ovale', 13));
    clicAjustement(a, { ajMoins: 'pelerin' });
    clicAjustement(a, { ajMoins: 'pelerin' });
    expect(positions(a)).toEqual(disposer('ovale', 11));
  });

  it('déplacer un siège à la main quitte la forme', () => {
    const a = nouvelAjustement(PLAN_COMPLET, []);
    clicAjustement(a, { ajForme: 'u' });
    deplacerDansAjustement(a, 1, { x: 10, y: 10 });
    expect(a.forme).toBeNull();
    clicAjustement(a, { ajPlus: 'medium' });
    expect(a.plan.sieges[0].position).toEqual({ x: 10, y: 10 }); // le siège déplacé reste où le MJ l'a mis
  });

  it('« Annuler les changements » remet les places de la salle de base', () => {
    const a = nouvelAjustement(PLAN_COMPLET, []);
    clicAjustement(a, { ajForme: 'rectangle' });
    clicAjustement(a, { ajReinitialiser: '' });
    expect(a.forme).toBeNull();
    expect(a.plan.sieges).toEqual(PLAN_COMPLET.sieges);
  });
});
