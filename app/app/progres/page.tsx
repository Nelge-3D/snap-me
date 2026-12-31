"use client";

import { useSyncExternalStore } from "react";
import { Icone, type NomIcone } from "@/components/Icons";
import { LevelSelector } from "@/components/LevelSelector";
import { SnappyMessage } from "@/components/SnappyMascot";
import { ReglageSons } from "@/components/Sons";
import {
  getLevelServerSnapshot,
  getLevelSnapshot,
  getSnapsServerSnapshot,
  getSnapsSnapshot,
  getXpServerSnapshot,
  getXpSnapshot,
  prochainNiveau,
  subscribeProgress,
} from "@/lib/storage";

const NOM_TEMPS = { present: "le présent", past: "le passé", future: "le futur" };

export default function Progres() {
  const xp = useSyncExternalStore(subscribeProgress, getXpSnapshot, getXpServerSnapshot);
  const level = useSyncExternalStore(subscribeProgress, getLevelSnapshot, getLevelServerSnapshot);
  const snaps = useSyncExternalStore(subscribeProgress, getSnapsSnapshot, getSnapsServerSnapshot);
  const suivant = prochainNiveau(xp);

  const chiffres: { icone: NomIcone; valeur: number; nom: string }[] = [
    { icone: "eclair", valeur: xp, nom: "XP gagnés" },
    { icone: "carnet", valeur: snaps.length, nom: "mots au carnet" },
    { icone: "coeur", valeur: snaps.filter((s) => s.favori).length, nom: "favoris" },
  ];

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-32 pt-6 lg:max-w-3xl lg:pb-12 lg:pt-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Progrès</h1>
      <SnappyMessage
        className="mt-5"
        size={84}
        mood={suivant ? "neutral" : "levelup"}
        titre={suivant ? `Encore ${suivant.manque} XP pour débloquer ${NOM_TEMPS[suivant.level]}` : "Tu as débloqué tous les temps !"}
      >
        {suivant ? "Chaque exercice réussi sur une nouvelle photo rapporte 10 XP." : "Continue à agrandir ton carnet."}
      </SnappyMessage>

      <dl className="mt-5 grid grid-cols-3 gap-2.5">
        {chiffres.map((c) => (
          <div key={c.nom} className="flex flex-col rounded-2xl bg-surface p-4">
            <Icone nom={c.icone} plein className="h-6 w-6 text-second" />
            <dd className="order-1 mt-2 text-3xl font-extrabold">{c.valeur}</dd>
            <dt className="order-2 text-sm text-muted">{c.nom}</dt>
          </div>
        ))}
      </dl>

      <h2 className="mb-1 mt-8 text-xl font-extrabold tracking-tight">Grammaire</h2>
      <p className="mb-3 text-sm text-muted">Choisis le temps de tes prochaines phrases.</p>
      <LevelSelector current={level} xp={xp} />

      <h2 className="mb-3 mt-8 text-xl font-extrabold tracking-tight">Réglages</h2>
      <ReglageSons />

      <p className="mt-8 text-sm text-muted">Ta progression est gardée dans ce navigateur, sur cet appareil.</p>
    </main>
  );
}
