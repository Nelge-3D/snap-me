import { SpeakButton } from "@/components/SpeakButton";
import type { Snap } from "@/lib/types";

const majuscule = (mot: string) => mot.charAt(0).toUpperCase() + mot.slice(1);

/** Le mot, sa traduction et sa prononciation : l'écran « Résultat » et le détail du carnet. */
export function CarteMot({ mot }: { mot: Pick<Snap, "objectEn" | "objectFr" | "ipa"> }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="break-words text-4xl font-extrabold tracking-tight">{majuscule(mot.objectEn)}</h2>
        <p className="mt-0.5 text-2xl font-medium text-muted">{majuscule(mot.objectFr)}</p>
        <p className="ipa mt-1 text-lg text-muted">{mot.ipa}</p>
      </div>
      <SpeakButton text={mot.objectEn} texteVisible />
    </div>
  );
}

export function Exemple({ phrase }: { phrase: { en: string; fr: string } }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-surface p-4">
      <div className="min-w-0 flex-1">
        <p className="font-bold">{phrase.en}</p>
        <p className="mt-0.5 text-sm text-muted">{phrase.fr}</p>
      </div>
      <SpeakButton text={phrase.en} />
    </div>
  );
}

export { majuscule };
