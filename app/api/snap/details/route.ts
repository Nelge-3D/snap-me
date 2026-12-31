import { generateDetails } from "@/lib/gemma";
import { Limiteur, REGLES_PHRASES, adresseClient, reponseRefus } from "@/lib/limite";
import type { Level } from "@/lib/types";
import { MAX_CORPS_PHRASES, jetonValide, lireJson } from "@/lib/validation";

// Appel 2 (texte seul, pas d'image) : tâche plus simple pour le modèle, donc
// nettement plus rapide que l'appel vision. 300s par prudence.
export const maxDuration = 300;

const VALID_LEVELS: Level[] = ["present", "past", "future"];

const limiteur = new Limiteur(REGLES_PHRASES);

export async function POST(request: Request) {
  const body = await lireJson(request, MAX_CORPS_PHRASES);
  if (!body || typeof body.objectEn !== "string" || typeof body.objectFr !== "string") {
    return Response.json({ error: "Demande invalide." }, { status: 400 });
  }

  const { objectEn, objectFr } = body as { objectEn: string; objectFr: string };
  const secret = process.env.GEMINI_API_KEY;
  if (!secret || !jetonValide(body.jeton, objectEn, objectFr, secret)) {
    return Response.json(
      { error: "Cette photo a expiré. Reprends une photo pour continuer." },
      { status: 403 }
    );
  }

  const verdict = limiteur.demander(adresseClient(request.headers));
  if (!verdict.ok) return reponseRefus(verdict);

  const level: Level = VALID_LEVELS.includes(body.level as Level)
    ? (body.level as Level)
    : "present";

  try {
    const result = await generateDetails(objectEn, objectFr, level);
    return Response.json(result);
  } catch (err) {
    console.error("Gemma call failed (details):", err);
    return Response.json(
      { error: "Google ne répond pas pour le moment. Réessaie dans une minute." },
      { status: 502 }
    );
  }
}
