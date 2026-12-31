"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Barre } from "@/components/Barre";
import { CarteMot, Exemple, majuscule } from "@/components/CarteMot";
import { Icone } from "@/components/Icons";
import { SnappyMascot, SnappyMessage } from "@/components/SnappyMascot";
import { SpeakButton } from "@/components/SpeakButton";
import { chercher } from "@/lib/carnet";
import {
  MAX_STORED_SNAPS,
  deleteSnapFromHistory,
  getSnapsServerSnapshot,
  getSnapsSnapshot,
  subscribeProgress,
  toggleFavori,
} from "@/lib/storage";

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Le mot ouvert est dans l'adresse (#id) : le bouton Retour du téléphone
// ramène à la liste, et l'accueil peut ouvrir un mot précis.
function abonnerAdresse(listener: () => void): () => void {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
const lireAdresse = () => window.location.hash.slice(1);

export default function Carnet() {
  const snaps = useSyncExternalStore(subscribeProgress, getSnapsSnapshot, getSnapsServerSnapshot);
  const selectedId = useSyncExternalStore(abonnerAdresse, lireAdresse, () => "");
  const [recherche, setRecherche] = useState("");
  const [favorisSeuls, setFavorisSeuls] = useState(false);

  const selected = snaps.find((s) => s.id === selectedId) ?? null;
  const visibles = chercher(snaps, recherche, favorisSeuls);

  if (selected) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-32 pt-4 lg:max-w-5xl lg:pb-12 lg:pt-8">
        <header className="flex items-center justify-between">
          <a href="#" aria-label="Retour au carnet" className="-ml-3 flex h-12 w-12 items-center justify-center rounded-full hover:bg-surface">
            <Icone nom="retour" />
          </a>
          <h1 className="text-lg font-bold">Carnet</h1>
          <button
            type="button"
            onClick={() => toggleFavori(selected.id)}
            aria-pressed={!!selected.favori}
            aria-label={selected.favori ? "Retirer des favoris" : "Ajouter aux favoris"}
            className="-mr-3 flex h-12 w-12 items-center justify-center rounded-full hover:bg-surface"
          >
            <Icone nom="coeur" plein={selected.favori} className={`h-7 w-7 ${selected.favori ? "text-accent" : ""}`} />
          </button>
        </header>
        <div className="mt-2 grid gap-6 lg:grid-cols-2 lg:gap-10">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selected.imageDataUrl} alt={selected.objectEn} className="aspect-[6/5] w-full rounded-3xl object-cover" />
            <p className="mt-2 text-sm text-muted">Appris le {formatDate(selected.createdAt)}</p>
          </div>
          <div className="flex flex-col gap-5">
            <CarteMot mot={selected} />
            <div className="flex flex-col gap-3">
              {selected.sentences.map((s, i) => (
                <Exemple key={i} phrase={s} />
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                deleteSnapFromHistory(selected.id);
                window.location.hash = "";
              }}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl font-semibold text-red-700 transition hover:bg-red-50"
            >
              <Icone nom="corbeille" className="h-5 w-5" />
              Supprimer ce mot
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-32 pt-6 lg:max-w-5xl lg:pb-12 lg:pt-8">
      <header className="flex items-end justify-between">
        <h1 className="pb-5 text-3xl font-extrabold tracking-tight">Carnet</h1>
        <SnappyMascot size={96} eclats className="relative z-10 -mb-3 mr-4" />
      </header>
      <div className="flex items-center gap-4 rounded-2xl bg-accent-soft p-4">
        <Icone nom="progres" className="h-7 w-7 text-accent" />
        <div className="flex-1">
          <p className="flex justify-between text-sm font-semibold">
            Ma progression du carnet
            <span>
              <b>{snaps.length}</b> / {MAX_STORED_SNAPS} mots
            </span>
          </p>
          <Barre valeur={snaps.length} max={MAX_STORED_SNAPS} nom="Mots dans le carnet" className="mt-2" />
        </div>
      </div>

      {snaps.length === 0 ? (
        <SnappyMessage mood="neutral" titre="Ton carnet est vide pour l'instant" className="mt-6">
          <Link href="/app" className="flex min-h-11 items-center font-bold text-accent-text">
            Prendre ta première photo
          </Link>
        </SnappyMessage>
      ) : (
        <>
          <div className="mt-5 flex gap-2">
            <label className="flex min-h-13 flex-1 items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-surface-border focus-within:ring-2 focus-within:ring-accent">
              <Icone nom="recherche" className="h-6 w-6 text-muted" />
              <span className="sr-only">Rechercher un mot</span>
              <input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Rechercher un mot..."
                className="w-full min-w-0 bg-transparent py-3 outline-none placeholder:text-muted"
              />
            </label>
            <button
              type="button"
              aria-pressed={favorisSeuls}
              aria-label="Afficher seulement les favoris"
              onClick={() => setFavorisSeuls((v) => !v)}
              className={`flex w-13 items-center justify-center rounded-2xl ring-1 transition ${favorisSeuls ? "bg-accent text-accent-foreground ring-accent" : "bg-surface text-muted ring-surface-border"}`}
            >
              <Icone nom="carnet" plein={favorisSeuls} />
            </button>
          </div>

          {visibles.length === 0 ? (
            <SnappyMessage mood="encourage" titre="Rien trouvé" className="mt-6">
              {favorisSeuls ? "Touche le signet d'un mot pour le garder en favori." : "Essaie un autre mot, en anglais ou en français."}
            </SnappyMessage>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visibles.map((snap) => (
                <li key={snap.id} className="relative overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-surface-border">
                  <a href={`#${snap.id}`} aria-label={`Ouvrir ${snap.objectEn}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={snap.imageDataUrl} alt="" className="aspect-[5/4] w-full object-cover" />
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleFavori(snap.id)}
                    aria-pressed={!!snap.favori}
                    aria-label={`${snap.favori ? "Retirer" : "Mettre"} ${snap.objectEn} ${snap.favori ? "des" : "en"} favoris`}
                    className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-card text-accent">
                      <Icone nom="carnet" plein={snap.favori} className="h-5 w-5" />
                    </span>
                  </button>
                  <div className="flex items-center justify-between gap-1 p-3">
                    <a href={`#${snap.id}`} tabIndex={-1} className="min-w-0">
                      <span className="block truncate text-lg font-bold leading-tight">{majuscule(snap.objectEn)}</span>
                      <span className="block truncate text-sm text-muted">{majuscule(snap.objectFr)}</span>
                    </a>
                    <SpeakButton text={snap.objectEn} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
