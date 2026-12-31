import { identifyObject } from "@/lib/gemma";
import { Limiteur, REGLES_PHOTO, adresseClient, reponseRefus } from "@/lib/limite";
import { MAX_CORPS_PHOTO, creerJeton, lireJson, photoValide } from "@/lib/validation";

// Appel 1 (identification seule) : quelques dizaines de tokens de sortie,
// donc nettement plus rapide qu'une réponse complète. 300s par prudence,
// mais la mesure réelle est loggée côté serveur ([gemma] identify: ...ms).
export const maxDuration = 300;

const limiteur = new Limiteur(REGLES_PHOTO);

export async function POST(request: Request) {
  const body = await lireJson(request, MAX_CORPS_PHOTO);
  if (!body || !photoValide(body.imageBase64, body.mimeType)) {
    return Response.json(
      { error: "Photo invalide ou trop lourde. Essaie avec une autre photo." },
      { status: 400 }
    );
  }

  // Après les contrôles : une demande invalide ne coûte rien à Google, elle
  // ne doit pas consommer la part des autres visiteurs.
  const verdict = limiteur.demander(adresseClient(request.headers));
  if (!verdict.ok) return reponseRefus(verdict);

  try {
    const result = await identifyObject(
      body.imageBase64 as string,
      body.mimeType as string
    );

    if (result.objectEn === "unknown") {
      return Response.json(
        {
          error:
            "Aucun objet reconnu. Réessaie avec un seul objet bien visible.",
        },
        { status: 422 }
      );
    }

    const jeton = creerJeton(
      result.objectEn,
      result.objectFr,
      process.env.GEMINI_API_KEY ?? ""
    );
    return Response.json({ ...result, jeton });
  } catch (err) {
    console.error("Gemma call failed (identify):", err);
    return Response.json(
      { error: "Google ne répond pas pour le moment. Réessaie dans une minute." },
      { status: 502 }
    );
  }
}
