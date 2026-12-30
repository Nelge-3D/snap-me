// Nouveaux essais quand le service de Google est surchargé. Mesuré le
// 31 décembre 2026 : 14 appels sur 33 ont échoué en HTTP 503.

/** true pour une surcharge, une panne du serveur, un délai dépassé ou un problème réseau. */
export function estPassagere(err: unknown): boolean {
  const e = (err ?? {}) as { status?: unknown; message?: unknown };
  const code = typeof e.status === "number" ? e.status : Number(String(e.message ?? "").match(/"code"\s*:\s*(\d+)/)?.[1]);
  // 429 = quota épuisé : insister ne ferait que l'aggraver.
  return Number.isFinite(code) ? code >= 500 : true;
}

const dormir = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Essaie une fois, puis une fois de plus après chaque pause. */
export async function avecEssais<T>(
  appel: () => Promise<T>,
  pausesMs: number[] = [1000, 3000],
  attendre: (ms: number) => Promise<void> = dormir
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await appel();
    } catch (err) {
      if (i >= pausesMs.length || !estPassagere(err)) throw err;
      // Un peu de hasard, pour que tous les visiteurs ne réessaient pas au même instant.
      await attendre(pausesMs[i] * (1 + Math.random() * 0.3));
    }
  }
}
