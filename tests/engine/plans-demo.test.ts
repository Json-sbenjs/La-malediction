import { describe, expect, it } from 'vitest';
import { compositionConseillee, ecartAvecConseillee } from '../../src/engine/generateur';
import { MAX_JOUEURS, MIN_JOUEURS, compterRoles, validerPlan } from '../../src/engine/plans';
import { PLANS_DEMO } from '../../src/web/plans-demo';

describe('plans de démonstration', () => {
  it.each(PLANS_DEMO.map((p) => [p.id, p] as const))('%s est valide', (_, plan) => {
    expect(validerPlan(plan)).toEqual([]);
  });

  it('une salle Démo pour chaque nombre de joueurs de 8 à 30', () => {
    expect(PLANS_DEMO.map((p) => p.nbJoueurs)).toEqual(
      Array.from({ length: MAX_JOUEURS - MIN_JOUEURS + 1 }, (_, i) => MIN_JOUEURS + i),
    );
    expect(new Set(PLANS_DEMO.map((p) => p.salle))).toEqual(new Set(['Démo']));
  });

  it.each(PLANS_DEMO.map((p) => [p.nbJoueurs, p] as const))(
    'à %i joueurs, la démo a directement la composition conseillée',
    (n, plan) => {
      expect(compositionConseillee(n)).not.toBeNull();
      expect(ecartAvecConseillee(compterRoles(plan), n)).toEqual([]);
    },
  );
});
