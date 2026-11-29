import { describe, expect, it } from 'vitest';
import { appliquer, etapeSuivante, spectreParmi } from '../../src/engine';
import { PLAN_COMPLET, jouerJusquA, jouerNuit, nouvellePartie } from './aides';

// PLAN_COMPLET : 1 Courtisane, 2 Protecteur, 3 Oracle, 4 Instinct, 5-6 Spectres,
// 7 Sainte, 8 Vipère, 9 Main Noire, 10-12 Pèlerins.

describe('la Sainte ne gâche pas sa potion', () => {
  it('victime protégée par le Protecteur : rien à sauver, la potion est gardée', () => {
    let etat = jouerJusquA(nouvellePartie(PLAN_COMPLET), 'sainte', {
      protecteur: { type: 'protecteur-proteger', cible: 10 },
      spectre: { type: 'spectres-attaquer', cible: 10 },
    });
    expect(etapeSuivante(etat)).toMatchObject({ type: 'reveil', role: 'sainte', ciblesPossibles: [] });
    expect(() => appliquer(etat, { type: 'sainte-sauver', utiliser: true })).toThrow(/gâchée/);
    etat = appliquer(etat, { type: 'sainte-sauver', utiliser: false });
    expect(etat.joueurs[6].memoire.pouvoirUtilise).toBe(false);
  });

  it('victime non protégée : la Sainte peut la sauver', () => {
    let etat = jouerJusquA(nouvellePartie(PLAN_COMPLET), 'sainte', {
      protecteur: { type: 'protecteur-proteger', cible: 11 },
      spectre: { type: 'spectres-attaquer', cible: 10 },
    });
    expect(etapeSuivante(etat)).toMatchObject({ role: 'sainte', ciblesPossibles: [10] });
    etat = appliquer(etat, { type: 'sainte-sauver', utiliser: true });
    expect(etat.joueurs[6].memoire.pouvoirUtilise).toBe(true);
    expect(etapeSuivante(jouerNuit(etat))).toMatchObject({ type: 'resolution-nuit', morts: [] });
  });
});

describe("l'Instinct", () => {
  it('spectreParmi dit si au moins un des 3 est un Spectre', () => {
    const etat = nouvellePartie(PLAN_COMPLET);
    expect(spectreParmi(etat, [1, 5, 10])).toBe(true);
    expect(spectreParmi(etat, [1, 2, 10])).toBe(false);
  });

  it('un joueur transformé en Spectre compte comme Spectre', () => {
    const etat = nouvellePartie(PLAN_COMPLET);
    etat.joueurs[9].camp = 'spectres';
    expect(spectreParmi(etat, [1, 2, 10])).toBe(true);
  });
});
