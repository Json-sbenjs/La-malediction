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
  pupitreParDefaut,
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
      if (nb === 26) continue; // seule exception connue, vérifiée juste en dessous
      expect(taux).toBeGreaterThanOrEqual(45);
      expect(taux).toBeLessThanOrEqual(55);
    }
    // 26 joueurs : 44 % à la validation, un peu sous la cible : à re-chercher (docs/compositions.md).
    expect(villageGagneConseille(26)).toBe(44);
    expect(villageGagneConseille(12)).toBe(50); // docs/compositions.md
    expect(villageGagneConseille(7)).toBeNull();
    expect(villageGagneConseille(31)).toBeNull();
  });

  it('tous les taux ont été mesurés avec la composition actuelle : aucun « environ »', () => {
    const aConfirmer = Array.from({ length: 23 }, (_, i) => i + 8).filter(tauxAConfirmer);
    expect(aConfirmer).toEqual([]);
  });

  it('la composition conseillée elle-même : aucun écart', () => {
    for (let nb = 8; nb <= 30; nb++) expect(ecartAvecConseillee(compositionConseillee(nb)!, nb)).toEqual([]);
  });

  it('salle à 15 réduite à 13 : rôles en trop et rôles manquants', () => {
    // On a retiré l'Inquisiteur et le Médium de la composition conseillée à 15.
    const compo = { ...compositionConseillee(15)! };
    delete compo.inquisiteur;
    delete compo.medium;
    const ecarts = ecartAvecConseillee(compo, 13)!;
    // À 13 : pas d'Instinct, mais la Sainte (l'Alpha n'est pas une carte).
    expect(ecarts).toEqual(
      expect.arrayContaining([
        { role: 'instinct', actuels: 1, conseilles: 0 },
        { role: 'sainte', actuels: 0, conseilles: 1 },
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

  it('30 joueurs : tous les Spectres et tous les rôles du village, 9 Pèlerins', () => {
    const compo = compositionConseillee(30)!;
    expect(compo.spectre).toBe(ROLES.spectre.cartes);
    expect(compo.pelerin).toBe(9);
    expect(Object.keys(compo)).toHaveLength(17); // Spectre, Pèlerin et les 15 rôles du village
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

  it('8 joueurs : 2 Spectres, Oracle, Protecteur, Sainte, Vipère, Main Noire, Dévoué, aucun Pèlerin', () => {
    expect(compositionConseillee(8)!).toEqual({
      spectre: 2, oracle: 1, protecteur: 1, sainte: 1, vipere: 1, 'main-noire': 1, devoue: 1,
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

  it('le plus de rôles possible : aucun Pèlerin jusqu’à 16 joueurs', () => {
    for (let nb = 8; nb <= 16; nb++) expect(compositionConseillee(nb)!.pelerin).toBeUndefined();
  });

  it('le résultat est une copie : le modifier ne change pas la composition suivante', () => {
    const compo = compositionConseillee(12)!;
    compo.spectre = 4;
    expect(compositionConseillee(12)!.spectre).toBe(2);
  });
});

describe('disposition', () => {
  it.each<Forme>(['ovale', 'rectangle', 'u', 'rangees'])('%s : n sièges dans le plan, pas deux au même endroit', (forme) => {
    for (const n of [8, 15, 24, 30]) {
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

describe('deux rangées face à face', () => {
  // Disposition des salles « univ lorraine » (10) et « Partie CEGEE » (16) : deux colonnes de sièges
  // proches l'une de l'autre, les joueurs face à face, le pupitre du MJ en bout de table, en bas.
  it('deux colonnes, à gauche (x = 39) et à droite (x = 61) du centre', () => {
    for (const n of [8, 10, 16, 23, 30]) {
      const xs = new Set(disposer('rangees', n).map((p) => p.x));
      expect([...xs].sort()).toEqual([39, 61]);
    }
  });

  it('on fait le tour de la table : 1 en haut à gauche, on descend la colonne de gauche, on remonte celle de droite', () => {
    const pos = disposer('rangees', 10);
    const gauche = pos.slice(0, 5);
    const droite = pos.slice(5);
    expect(gauche.every((p) => p.x === 39)).toBe(true);
    expect(droite.every((p) => p.x === 61)).toBe(true);
    expect(gauche.map((p) => p.y)).toEqual([...gauche.map((p) => p.y)].sort((a, b) => a - b)); // descend
    expect(droite.map((p) => p.y)).toEqual([...droite.map((p) => p.y)].sort((a, b) => b - a)); // remonte
    // Face à face : le siège 1 est en face du 10, le 5 en face du 6.
    expect(pos[0].y).toBe(pos[9].y);
    expect(pos[4].y).toBe(pos[5].y);
  });

  it("nombre impair : la colonne de gauche a un siège de plus, seul au bout côté MJ", () => {
    const pos = disposer('rangees', 15);
    expect(pos.filter((p) => p.x === 39)).toHaveLength(8);
    expect(pos.filter((p) => p.x === 61)).toHaveLength(7);
    const plusBasADroite = Math.max(...pos.filter((p) => p.x === 61).map((p) => p.y));
    expect(pos[7].y).toBeGreaterThan(plusBasADroite);
  });

  it('assez de place entre deux sièges d’une colonne pour qu’ils ne se touchent pas, même à 30', () => {
    for (let n = 8; n <= 30; n++) {
      const ys = disposer('rangees', n).filter((p) => p.x === 39).map((p) => p.y);
      const ecarts = ys.slice(1).map((y, i) => Math.round((y - ys[i]) * 10) / 10); // positions au dixième
      expect(Math.min(...ecarts)).toBeGreaterThanOrEqual(7.1);
    }
  });

  it('le pupitre est sous les sièges quand il y a la place ; salle pleine, il se glisse entre les deux colonnes', () => {
    const plusBas = (n: number) => Math.max(...disposer('rangees', n).map((p) => p.y));
    expect(plusBas(16)).toBeLessThanOrEqual(88);
    expect(plusBas(26)).toBeLessThanOrEqual(88);
    expect(plusBas(30)).toBe(100);
  });

  it('le pupitre du MJ se met en bout de table, en bas au milieu', () => {
    const plan = genererPlan({ salle: 'CEGEE', forme: 'rangees', composition: compositionConseillee(16)!, alea: graine(2) });
    expect(plan.pupitre).toEqual({ x: 50, y: 98 });
    expect(pupitreParDefaut('rangees', disposer('rangees', 16))).toEqual({ x: 50, y: 98 });
    expect(validerPlan(plan)).toEqual([]);
  });

  it('les autres formes gardent le pupitre à l’endroit le plus libre', () => {
    expect(pupitreParDefaut('ovale', disposer('ovale', 12))).toEqual({ x: 50, y: 50 });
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
