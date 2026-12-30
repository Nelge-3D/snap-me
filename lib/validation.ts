// Contrôles faits avant tout appel à Google. Serveur uniquement.
import { createHmac, timingSafeEqual } from "node:crypto";

// L'application envoie des photos de 512 px, soit quelques dizaines de Ko.
const MAX_BASE64 = 700_000; // environ 500 Ko d'image
export const MAX_CORPS_PHOTO = MAX_BASE64 + 1_000;
export const MAX_CORPS_PHRASES = 2_000;

const TYPES_ACCEPTES = ["image/jpeg", "image/png", "image/webp"];

export function photoValide(imageBase64: unknown, mimeType: unknown): boolean {
  return (
    typeof imageBase64 === "string" &&
    typeof mimeType === "string" &&
    TYPES_ACCEPTES.includes(mimeType) &&
    imageBase64.length > 0 &&
    imageBase64.length <= MAX_BASE64 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)
  );
}

/** Lit un corps JSON sans jamais garder plus de `max` octets. Renvoie null si trop gros ou invalide. */
export async function lireJson(request: Request, max: number): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length") ?? 0) > max || !request.body) return null;
  const reader = request.body.getReader();
  const morceaux: Uint8Array[] = [];
  let taille = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    taille += value.byteLength;
    if (taille > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    morceaux.push(value);
  }
  try {
    const json: unknown = JSON.parse(Buffer.concat(morceaux).toString("utf8"));
    return json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// Le jeton prouve que le mot vient bien d'une photo analysée par Snap Me. Sans
// lui, la route des phrases accepterait n'importe quel texte et servirait
// d'accès gratuit au modèle.
const DUREE_JETON_MS = 60 * 60_000;

function signer(objectEn: string, objectFr: string, expire: number, secret: string): string {
  return createHmac("sha256", secret)
    .update(JSON.stringify(["snapme-phrases-v1", objectEn, objectFr, expire]))
    .digest("base64url");
}

export function creerJeton(objectEn: string, objectFr: string, secret: string, maintenant = Date.now()): string {
  const expire = maintenant + DUREE_JETON_MS;
  return `${expire}.${signer(objectEn, objectFr, expire, secret)}`;
}

export function jetonValide(jeton: unknown, objectEn: string, objectFr: string, secret: string, maintenant = Date.now()): boolean {
  if (typeof jeton !== "string") return false;
  const [expireTexte, signature, ...reste] = jeton.split(".");
  const expire = Number(expireTexte);
  if (reste.length > 0 || !signature || !Number.isSafeInteger(expire) || expire < maintenant) return false;
  const attendue = Buffer.from(signer(objectEn, objectFr, expire, secret));
  const recue = Buffer.from(signature);
  return attendue.length === recue.length && timingSafeEqual(attendue, recue);
}
