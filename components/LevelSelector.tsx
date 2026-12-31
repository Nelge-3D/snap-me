"use client";

import { Barre } from "@/components/Barre";
import { Icone, type NomIcone } from "@/components/Icons";
import type { Level } from "@/lib/types";
import { LEVEL_THRESHOLDS, isLevelUnlocked, setLevel } from "@/lib/storage";

const NIVEAUX: { value: Level; label: string; icone: NomIcone }[] = [
  { value: "present", label: "Présent", icone: "livre" },
  { value: "past", label: "Passé", icone: "horloge" },
  { value: "future", label: "Futur", icone: "avance" },
];

/** Temps utilisé pour les prochaines phrases. Les barres montrent l'XP réel. */
export function LevelSelector({ current, xp }: { current: Level; xp: number }) {
  return (
    <div className="grid w-full grid-cols-3 gap-2.5">
      {NIVEAUX.map(({ value, label, icone }) => {
        const ouvert = isLevelUnlocked(value, xp);
        const choisi = value === current;
        const seuil = LEVEL_THRESHOLDS[value];
        return (
          <button
            key={value}
            type="button"
            disabled={!ouvert}
            aria-pressed={choisi}
            onClick={() => setLevel(value)}
            className={`flex flex-col items-start rounded-2xl border-2 p-3 text-left transition active:scale-[0.98] ${
              choisi ? "border-accent bg-accent-soft-strong" : "border-transparent bg-accent-soft enabled:hover:border-accent/40"
            }`}
          >
            <Icone nom={ouvert ? icone : "cadenas"} className={`h-6 w-6 ${ouvert ? "text-accent" : "text-muted"}`} />
            <span className="mt-1.5 text-sm font-bold sm:text-base">{label}</span>
            <span className="text-xs text-muted">{choisi ? "Choisi" : ouvert ? "Débloqué" : `${xp}/${seuil} XP`}</span>
            <Barre valeur={ouvert ? 1 : xp} max={ouvert ? 1 : seuil} nom={`${label} : progression`} className="mt-2 !h-1.5 w-full" />
          </button>
        );
      })}
    </div>
  );
}
