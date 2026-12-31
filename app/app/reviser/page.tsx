"use client";

import { useState, useSyncExternalStore } from "react";
import { ExerciseCard } from "@/components/ExerciseCard";
import { SnappyMascot } from "@/components/SnappyMascot";
import { tirerRevision, type Revision } from "@/lib/carnet";
import { jouerSon } from "@/lib/sons";
import { getSnapsServerSnapshot, getSnapsSnapshot, subscribeProgress } from "@/lib/storage";

const PAR_SERIE = 5;
const BOUTON =
  "flex min-h-14 w-full items-center justify-center rounded-2xl bg-accent px-6 text-lg font-bold text-accent-foreground shadow-md shadow-accent/20 transition hover:brightness-105 active:scale-[0.98]";

export default function Reviser() {
  const snaps = useSyncExternalStore(subscribeProgress, getSnapsSnapshot, getSnapsServerSnapshot);
  const [serie, setSerie] = useState<Revision[]>([]);
  const [position, setPosition] = useState(0);
  const [justes, setJustes] = useState(0);
  const [repondu, setRepondu] = useState(false);

  const possible = snaps.some((s) => s.exercises.length > 0);
  const fini = serie.length > 0 && position >= serie.length;
  const enCours = serie.length > 0 && !fini;

  function commencer() {
    void jouerSon("tap");
    setSerie(tirerRevision(snaps, PAR_SERIE));
    setPosition(0);
    setJustes(0);
    setRepondu(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-32 pt-6 lg:max-w-2xl lg:pb-12 lg:pt-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Réviser</h1>

      {enCours ? (
        <div className="mt-6 flex flex-col gap-5">
          <ExerciseCard
            key={position}
            exercise={serie[position].exercice}
            numero={position + 1}
            total={serie.length}
            onAnswer={(correct) => {
              setRepondu(true);
              if (correct) setJustes((n) => n + 1);
            }}
          />
          {repondu && (
            <button
              type="button"
              className={BOUTON}
              onClick={() => {
                setPosition((p) => p + 1);
                setRepondu(false);
              }}
            >
              {position + 1 < serie.length ? "Continuer" : "Voir le résultat"}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
          <SnappyMascot
            key={fini ? "fini" : "debut"}
            mood={!fini ? "neutral" : justes === serie.length ? "celebrate" : "encourage"}
            size={150}
            eclats={!fini || justes === serie.length}
          />
          <p role="status" className="mt-2 text-2xl font-extrabold">
            {fini ? `${justes} sur ${serie.length}` : possible ? "Prêt à t'entraîner ?" : "Rien à réviser pour l'instant"}
          </p>
          <p className="max-w-xs text-muted">
            {fini
              ? justes === serie.length
                ? "Tout est juste, bravo !"
                : "Continue, ça rentre petit à petit."
              : possible
                ? `Jusqu'à ${PAR_SERIE} exercices tirés de ton carnet, même sans Internet une fois la page ouverte.`
                : "Prends une première photo : ses exercices arriveront ici."}
          </p>
          {possible && (
            <button type="button" onClick={commencer} className={`${BOUTON} mt-4 max-w-xs`}>
              {fini ? "Refaire une série" : "Commencer"}
            </button>
          )}
          {possible && !fini && <p className="text-sm text-muted">Réviser ne donne pas d&apos;XP : l&apos;XP vient des nouveaux mots.</p>}
        </div>
      )}
    </main>
  );
}
