import { describe, expect, it } from 'vitest';
import {
  MAX_COMPOSITION_CONSEILLEE,
  compositionConseillee,
  disposer,
  ecartAvecConseillee,
  echangerRoles,
  genererPlan,
  maxJoueursPossible,
  melanger,
  totalComposition,
  tauxAConfirmer,
  villageGagneConseille,
  type Forme,
} from '../../src/engine/generateur';
import { validerPlan } from '../../src/engine/plans';
import { ROLES } from '../../src/engine/roles';
import type { RoleId } from '../../src/engine/types';

/** Générateur pseudo-aléatoire reproductible (pour des tests stables). */
function graine(n: number): () => number {
  let x = n;
  return () => {
    x = (x * 1103515245 + 12345) % 2 ** 31;
    return x / 2 ** 31;
  };
}

describe('équilibre testé par simulation', () => {
  it('chaque composition conseillée a son taux de victoire du village, entre 45 et 55 %', () => {
    for (let nb = 8; nb <= 30; nb++) {
      const taux = villageGagneConseille(nb);
      expect(taux).not.toBeNull();
      expect(taux).toBeGreaterThanOrEqual(45);
      expect(taux).toBeLessThanOrEqual(55);
    }
    expect(villageGagneConseille(12)).toBe(51); // docs/compositions.md
    expect(villageGagneConseille(7)).toBeNull();
    expect(villageGagneConseille(31)).toBeNull();
  });

  it('taux à confirmer là où la carte Alpha a été remplacée (pas encore re-simulé)', () => {
    const aConfirmer = Array.from({ length: 23 }, (_, i) => i + 8).filter(tauxAConfirmer);
    expect(aConfirmer).toEqual([13, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
  });

  it('la composition conseillée elle-même : aucun écart', () => {
    for (let nb = 8; nb <= 30; nb++) expect(ecartAvecConseillee(compositionConseillee(nb)!, nb)).toEqual([]);
  });

  it('salle à 15 réduite à 13 : rôles en trop et rôles manquants', () => {
    // On a retiré 2 Pèlerins de la composition conseillée à 15.
    const compo = { ...compositionConseillee(15)!, pelerin: 4 };
    const ecarts = ecartAvecConseillee(compo, 13)!;
    // À 13 : 3 Spectres, les 6 rôles simples, Instinct et 3 Pèlerins (l'Alpha n'est pas une carte).
    expect(ecarts).toEqual(
      expect.arrayContaining([
        { role: 'pelerin', actuels: 4, conseilles: 3 },
        { role: 'instinct', actuels: 0, conseilles: 1 },
      ]),
    );
    expect(ecarts).toHaveLength(2);
  });

  it('hors des limites : pas de comparaison possible', () => {
    expect(ecartAvecConseillee({ spectre: 2, pelerin: 5 }, 7)).toBeNull();
  });
});

describe('composition conseillée', () => {
  it('on joue de 8 à 30 joueurs', () => {
    expect(maxJoueursPossible()).toBe(30);
    expect(() => compositionConseillee(7)).toThrow();
    expect(() => compositionConseillee(31)).toThrow();
  });

  it('une composition conseillée pour chaque taille, de 8 à 30 joueurs', () => {
    expect(MAX_COMPOSITION_CONSEILLEE).toBe(30);
    for (let nb = 8; nb <= 30; nb++) expect(compositionConseillee(nb)).not.toBeNull();
  });

  it('30 joueurs : toutes les cartes Spectre et Pèlerin de la boîte', () => {
    const compo = compositionConseillee(30)!;
    expect(compo.spectre).toBe(ROLES.spectre.cartes);
    expect(compo.pelerin).toBe(ROLES.pelerin.cartes);
  });

  it.each(Array.from({ length: 23 }, (_, i) => i + 8))('%i joueurs : bon total, cartes respectées', (nb) => {
    const compo = compositionConseillee(nb)!;
    expect(totalComposition(compo)).toBe(nb);
    for (const [role, n] of Object.entries(compo) as [RoleId, number][]) {
      expect(n).toBeLessThanOrEqual(ROLES[role].cartes);
    }
    expect(compo.spectre).toBeGreaterThanOrEqual(2);
    if (compo.trinite !== undefined) expect(compo.trinite).toBe(3);
    if (compo.doubles !== undefined) expect(compo.doubles).toBe(2);
    expect(compo.revenant).toBeUndefined();
  });

  it('8 joueurs : 2 Spectres, Oracle, Protecteur, Sainte, Vipère, Main Noire, 1 Pèlerin', () => {
    expect(compositionConseillee(8)!).toEqual({
      spectre: 2, oracle: 1, protecteur: 1, sainte: 1, vipere: 1, 'main-noire': 1, pelerin: 1,
    });
  });

  it.each(Array.from({ length: 23 }, (_, i) => i + 8))('%i joueurs : débutants, pas de camp solo ni de rôle à bascule', (nb) => {
    const compo = compositionConseillee(nb)!;
    for (const role of ['trinite', 'doubles', 'sectaire', 'envouteur', 'necromancien', 'maudit', 'anatheme', 'adepte'] as RoleId[]) {
      expect(compo[role]).toBeUndefined();
    }
    expect(compo.oracle).toBe(1);
    // L'Alpha est un statut élu par le village, jamais une carte de la composition.
    expect('alpha' in compo).toBe(false);
    expect(Object.values(compo).every((n) => n !== undefined && n > 0)).toBe(true);
  });

  it('le résultat est une copie : le modifier ne change pas la composition suivante', () => {
    const compo = compositionConseillee(12)!;
    compo.spectre = 4;
    expect(compositionConseillee(12)!.spectre).toBe(2);
  });
});

describe('disposition', () => {
  it.each<Forme>(['ovale', 'rectangle', 'u'])('%s : n sièges dans le plan, pas deux au même endroit', (forme) => {
    for (const n of [8, 15, 24]) {
      const pos = disposer(forme, n);
      expect(pos).toHaveLength(n);
      for (const p of pos) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(100);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(100);
      }
      expect(new Set(pos.map((p) => `${p.x};${p.y}`)).size).toBe(n);
    }
  });
});

describe('genererPlan', () => {
  it('crée un plan valide avec les bons rôles', () => {
    const composition = compositionConseillee(12)!;
    const plan = genererPlan({ salle: 'Grenier', forme: 'u', composition, alea: graine(1) });
    expect(plan.id).toBe('Grenier-12');
    expect(plan.nbJoueurs).toBe(12);
    expect(validerPlan(plan)).toEqual([]);
    const compte: Record<string, number> = {};
    for (const s of plan.sieges) compte[s.role] = (compte[s.role] ?? 0) + 1;
    expect(compte).toEqual(composition);
  });

  it('le tirage dépend du hasard, mais est reproductible', () => {
    const options = { salle: 'A', forme: 'ovale' as const, composition: compositionConseillee(15)! };
    const roles = (g: number) => genererPlan({ ...options, alea: graine(g) }).sieges.map((s) => s.role);
    expect(roles(1)).toEqual(roles(1));
    expect(roles(1)).not.toEqual(roles(2));
  });

  it('refuse une composition injouable ou une salle sans nom', () => {
    expect(() => genererPlan({ salle: 'A', forme: 'ovale', composition: { pelerin: 6, oracle: 1, sainte: 1 } })).toThrow(
      /Spectre/,
    );
    expect(() => genererPlan({ salle: ' ', forme: 'ovale', composition: compositionConseillee(8)! })).toThrow(/nom/);
  });

  it('on peut échanger deux rôles à la main', () => {
    const plan = genererPlan({ salle: 'A', forme: 'ovale', composition: compositionConseillee(8)!, alea: graine(3) });
    const [a, b] = [plan.sieges[0].role, plan.sieges[1].role];
    const modifie = echangerRoles(plan, 1, 2);
    expect([modifie.sieges[0].role, modifie.sieges[1].role]).toEqual([b, a]);
    expect(plan.sieges[0].role).toBe(a); // l'original ne bouge pas
  });
});

it('melanger garde les mêmes éléments', () => {
  expect(melanger([1, 2, 3, 4, 5], graine(7)).sort()).toEqual([1, 2, 3, 4, 5]);
});
