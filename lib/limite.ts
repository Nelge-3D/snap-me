// Limites côté serveur : elles protègent la clé Google. Le quota de 10 photos
// par jour vit dans le navigateur, donc n'importe qui peut le contourner.
//
// Les compteurs sont en mémoire : chaque instance du serveur a les siens et ils
// repartent de zéro à chaque redémarrage. C'est un garde-fou, pas un décompte exact.

export type Regles = {
  parMinute: number; // par adresse IP
  parJour: number; // par adresse IP
  totalParMinute: number; // tous visiteurs confondus
};

// Une classe ou un réseau mobile partage souvent une seule adresse IP : les
// limites par adresse laissent donc passer plusieurs élèves à la fois.
export const REGLES_PHOTO: Regles = { parMinute: 10, parJour: 100, totalParMinute: 12 };
// Un peu plus large que les photos, pour le bouton « Réessayer ».
export const REGLES_PHRASES: Regles = { parMinute: 15, parJour: 150, totalParMinute: 15 };

export type Verdict = { ok: true } | { ok: false; raison: "adresse" | "total"; attendreSecondes: number };

const MINUTE = 60_000;
const JOUR = 86_400_000;

export class Limiteur {
  private readonly regles: Regles;
  private minute = -1;
  private jour = -1;
  private total = 0;
  private minuteParCle = new Map<string, number>();
  private jourParCle = new Map<string, number>();

  constructor(regles: Regles) {
    this.regles = regles;
  }

  /** Compte une demande, sauf si elle est refusée. */
  demander(cle: string, maintenant = Date.now()): Verdict {
    const minute = Math.floor(maintenant / MINUTE);
    const jour = Math.floor(maintenant / JOUR);
    // Vider à chaque nouvelle période évite aussi que la mémoire grossisse.
    if (minute !== this.minute) {
      this.minute = minute;
      this.total = 0;
      this.minuteParCle.clear();
    }
    if (jour !== this.jour) {
      this.jour = jour;
      this.jourParCle.clear();
    }

    const finMinute = Math.ceil(((minute + 1) * MINUTE - maintenant) / 1000);
    const finJour = Math.ceil(((jour + 1) * JOUR - maintenant) / 1000);
    const dansMinute = this.minuteParCle.get(cle) ?? 0;
    const dansJour = this.jourParCle.get(cle) ?? 0;

    if (dansJour >= this.regles.parJour) return { ok: false, raison: "adresse", attendreSecondes: finJour };
    if (dansMinute >= this.regles.parMinute) return { ok: false, raison: "adresse", attendreSecondes: finMinute };
    if (this.total >= this.regles.totalParMinute) return { ok: false, raison: "total", attendreSecondes: finMinute };

    this.total += 1;
    this.minuteParCle.set(cle, dansMinute + 1);
    this.jourParCle.set(cle, dansJour + 1);
    return { ok: true };
  }
}

/** Sur Vercel, ces en-têtes sont écrits par la plateforme, pas par le visiteur. */
export function adresseClient(headers: Headers): string {
  return headers.get("x-real-ip")?.trim() || headers.get("x-forwarded-for")?.split(",")[0].trim() || "inconnue";
}

export function reponseRefus(verdict: Extract<Verdict, { ok: false }>): Response {
  const error =
    verdict.raison === "total"
      ? "Beaucoup de monde utilise Snap Me en ce moment. Réessaie dans une minute."
      : verdict.attendreSecondes > 60
        ? "Limite du jour atteinte sur cette connexion. Reviens demain !"
        : "Trop de demandes d'un coup. Réessaie dans une minute.";
  return Response.json({ error }, { status: 429, headers: { "Retry-After": String(verdict.attendreSecondes) } });
}
