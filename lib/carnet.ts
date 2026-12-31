import type { Exercise, Snap } from "./types";

const simplifier = (texte: string) =>
  texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

/** Recherche en anglais ou en français, sans tenir compte des accents. */
export function chercher(snaps: Snap[], recherche: string, favorisSeuls = false): Snap[] {
  const voulu = simplifier(recherche);
  return snaps.filter(
    (s) => (!favorisSeuls || s.favori) && [s.objectEn, s.objectFr].some((mot) => simplifier(mot).includes(voulu))
  );
}

export type Revision = { exercice: Exercise; mot: string };

/** Tire au hasard des exercices déjà rencontrés, sans doublon. */
export function tirerRevision(snaps: Snap[], nombre: number, hasard: () => number = Math.random): Revision[] {
  const vus = new Set<string>();
  const tous = snaps
    .flatMap((s) => s.exercises.map((exercice) => ({ exercice, mot: s.objectEn })))
    .filter(({ exercice }) => !vus.has(exercice.prompt) && vus.add(exercice.prompt));
  for (let i = tous.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [tous[i], tous[j]] = [tous[j], tous[i]];
  }
  return tous.slice(0, nombre);
}
