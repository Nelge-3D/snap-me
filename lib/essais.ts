// Que faire quand Google ne répond pas. Mesuré le 31 décembre 2026, sans
// nouvel essai : 14 appels à Gemma sur 33 ont échoué en HTTP 503.

/** true si un autre essai peut réussir : surcharge, quota, délai, réseau ou réponse illisible. */
export function vautUnAutreEssai(err: unknown): boolean {
  const e = (err ?? {}) as { status?: unknown; message?: unknown };
  const code = typeof e.status === "number" ? e.status : Number(String(e.message ?? "").match(/"code"\s*:\s*(\d+)/)?.[1]);
  // 429 : le quota est compté par modèle, le suivant peut donc répondre.
  // Les autres codes 4xx (clé ou demande refusée) échoueraient pareil.
  return Number.isFinite(code) ? code >= 500 || code === 429 : true;
}

export type Etape<M> = { modele: M; pauseAvantMs: number };

const dormir = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Essaie chaque étape dans l'ordre et renvoie la première réponse, avec le modèle qui l'a donnée. */
export async function avecSecours<M, T>(
  etapes: Etape<M>[],
  appel: (modele: M) => Promise<T>,
  attendre: (ms: number) => Promise<void> = dormir
): Promise<{ resultat: T; modele: M }> {
  let derniere: unknown = new Error("Aucune étape");
  for (const { modele, pauseAvantMs } of etapes) {
    // Un peu de hasard, pour que tous les visiteurs ne réessaient pas au même instant.
    if (pauseAvantMs > 0) await attendre(pauseAvantMs * (1 + Math.random() * 0.3));
    try {
      return { resultat: await appel(modele), modele };
    } catch (err) {
      if (!vautUnAutreEssai(err)) throw err;
      derniere = err;
    }
  }
  throw derniere;
}
