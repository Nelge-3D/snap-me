"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { compressImage } from "@/lib/compressImage";
import type { DetailsResult, IdentifyResponse, Level } from "@/lib/types";
import { Barre } from "@/components/Barre";
import { CarteMot, Exemple, majuscule } from "@/components/CarteMot";
import { ExerciseCard } from "@/components/ExerciseCard";
import { Icone } from "@/components/Icons";
import { LevelSelector } from "@/components/LevelSelector";
import { Onboarding } from "@/components/Onboarding";
import { SnappyMascot, SnappyMessage, prechargerSnappy } from "@/components/SnappyMascot";
import { SpeakButton } from "@/components/SpeakButton";
import { Wordmark } from "@/components/Wordmark";
import { definirRetourAccueil, ecouterPhotos } from "@/lib/photoEnAttente";
import {
  DAILY_SNAP_QUOTA,
  addXp,
  canSnapToday,
  getLevelServerSnapshot,
  getLevelSnapshot,
  getRemainingSnapsServerSnapshot,
  getRemainingSnapsSnapshot,
  getSnapsServerSnapshot,
  getSnapsSnapshot,
  getUnlockedLevels,
  getXpServerSnapshot,
  getXpSnapshot,
  recordSnap,
  saveSnapToHistory,
  subscribeProgress,
  toggleFavori,
} from "@/lib/storage";

type Status =
  | "idle"
  | "compressing"
  | "identifying"
  | "detailing"
  | "done"
  | "error";

// Gemma 4 peut mettre plusieurs secondes à répondre : on fait tourner des
// messages plutôt que de laisser un texte figé, pour que l'attente se sente
// vivante même quand elle est réellement longue.
const THINKING_MESSAGES = [
  "Je regarde ta photo...",
  "Je cherche le mot...",
  "Encore un instant...",
  "Presque prêt...",
];

const NOM_TEMPS: Record<Level, string> = { present: "présent", past: "passé", future: "futur" };

const BOUTON_PRINCIPAL =
  "flex min-h-15 w-full items-center justify-center gap-3 rounded-2xl bg-accent px-6 text-xl font-bold text-accent-foreground shadow-lg shadow-accent/25 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

export default function Home() {
  const [status, setStatus] = useState<Status>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [identified, setIdentified] = useState<IdentifyResponse | null>(null);
  const [details, setDetails] = useState<DetailsResult | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [snapId, setSnapId] = useState<string | null>(null);
  const [debloque, setDebloque] = useState<Level | null>(null);
  const [thinkingMessageIndex, setThinkingMessageIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const exercicesRef = useRef<HTMLElement>(null);
  // Numéro de la photo en cours : une réponse en retard, pour une photo
  // précédente, ne doit pas s'afficher sur la nouvelle.
  const tourRef = useRef(0);
  const occupeRef = useRef(false);

  const xp = useSyncExternalStore(subscribeProgress, getXpSnapshot, getXpServerSnapshot);
  const remainingSnaps = useSyncExternalStore(subscribeProgress, getRemainingSnapsSnapshot, getRemainingSnapsServerSnapshot);
  const level = useSyncExternalStore(subscribeProgress, getLevelSnapshot, getLevelServerSnapshot);
  const snaps = useSyncExternalStore(subscribeProgress, getSnapsSnapshot, getSnapsServerSnapshot);

  const favori = snaps.find((s) => s.id === snapId)?.favori ?? false;

  function handleAnswer(correct: boolean) {
    if (!correct) return;
    const avant = getUnlockedLevels(xp).length;
    const ouverts = getUnlockedLevels(addXp(10).xp);
    if (ouverts.length > avant) setDebloque(ouverts[ouverts.length - 1]);
  }

  useEffect(() => prechargerSnappy("thinking"), []);

  useEffect(() => {
    if (status !== "identifying") return;
    const interval = setInterval(() => {
      setThinkingMessageIndex((i) =>
        Math.min(i + 1, THINKING_MESSAGES.length - 1)
      );
    }, 2500);
    return () => clearInterval(interval);
  }, [status]);

  async function fetchDetails(idData: IdentifyResponse, thumbnailDataUrl: string, tour: number) {
    setDetailsError(null);
    setStatus("detailing");
    try {
      const res = await fetch("/api/snap/details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objectEn: idData.objectEn,
          objectFr: idData.objectFr,
          jeton: idData.jeton,
          level,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Erreur inconnue");
      }

      const detData: DetailsResult = await res.json();
      const id = crypto.randomUUID();
      // Enregistré même si une autre photo a été prise entre-temps.
      saveSnapToHistory({
        objectEn: idData.objectEn,
        objectFr: idData.objectFr,
        ipa: idData.ipa,
        sentences: detData.sentences,
        exercises: detData.exercises,
        level,
        id,
        imageDataUrl: thumbnailDataUrl,
        createdAt: Date.now(),
      });
      if (tour !== tourRef.current) return;
      setSnapId(id);
      setDetails(detData);
      setStatus("done");
    } catch (err) {
      console.error(err);
      if (tour !== tourRef.current) return;
      // Le mot est déjà affiché : un échec ici ne doit pas tout effacer.
      setDetailsError(err instanceof Error ? err.message : "Erreur inconnue");
      setStatus("done");
    }
  }

  async function handleFile(file: File) {
    if (occupeRef.current) return;
    const tour = ++tourRef.current;
    window.scrollTo({ top: 0 });
    setIdentified(null);
    setDetails(null);
    setDetailsError(null);
    setSnapId(null);
    setDebloque(null);
    setPreview(null);
    setError(null);
    if (!canSnapToday()) {
      setError(`Tu as utilisé tes ${DAILY_SNAP_QUOTA} photos du jour. Reviens demain !`);
      setStatus("error");
      return;
    }

    setThinkingMessageIndex(0);
    setStatus("compressing");
    // Pendant l'attente, on prépare la suite.
    prechargerSnappy("discovery", "celebrate", "encourage");
    occupeRef.current = true;

    let idData: IdentifyResponse;
    let thumbnailDataUrl: string;
    try {
      const { apiImage, thumbnail } = await compressImage(file);
      thumbnailDataUrl = `data:${thumbnail.mimeType};base64,${thumbnail.base64}`;
      setPreview(thumbnailDataUrl);

      setStatus("identifying");
      const res = await fetch("/api/snap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: apiImage.base64,
          mimeType: apiImage.mimeType,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Erreur inconnue");
      }

      idData = await res.json();
      recordSnap();
      setIdentified(idData);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Erreur inconnue");
      setStatus("error");
      return;
    } finally {
      occupeRef.current = false;
    }
    await fetchDetails(idData, thumbnailDataUrl, tour);
  }

  function reset() {
    tourRef.current++;
    setStatus("idle");
    setPreview(null);
    setIdentified(null);
    setDetails(null);
    setDetailsError(null);
    setError(null);
    setDebloque(null);
    window.scrollTo({ top: 0 });
  }

  // Photos venues du bouton de la barre de navigation, depuis n'importe quel écran.
  const handleFileRef = useRef(handleFile);
  useEffect(() => {
    handleFileRef.current = handleFile;
    // Pendant l'analyse d'une photo, « Accueil » n'interrompt rien.
    definirRetourAccueil(() => {
      if (!occupeRef.current) reset();
    });
  });
  useEffect(() => ecouterPhotos((photo) => void handleFileRef.current(photo)), []);

  const isBusy = status === "compressing" || status === "identifying";

  const selecteurPhoto = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      capture="environment"
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) handleFile(file);
      }}
    />
  );

  if (isBusy) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-5 pb-32 pt-8">
        <h1 className="sr-only">Analyse de la photo</h1>
        <div className="relative w-full">
          <div className="aspect-square w-full overflow-hidden rounded-3xl bg-surface">
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Ta photo" className="h-full w-full object-cover" />
            )}
          </div>
          <SnappyMascot mood="thinking" size={128} className="!absolute -bottom-9 right-3" />
        </div>
        <div role="status" className="mt-4 h-16 text-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={status === "compressing" ? "photo" : thinkingMessageIndex}
              className="text-xl font-bold"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
            >
              {status === "compressing" ? "Je prépare ta photo..." : THINKING_MESSAGES[thinkingMessageIndex]}
            </motion.p>
          </AnimatePresence>
          <p className="mt-1 text-sm text-muted">Je cherche l&apos;objet principal.</p>
        </div>
      </main>
    );
  }

  if (identified) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-32 pt-4 lg:max-w-5xl lg:pb-12 lg:pt-8">
        {selecteurPhoto}
        <header className="flex items-center justify-between">
          <button type="button" onClick={reset} aria-label="Retour à l'accueil" className="-ml-3 flex h-12 w-12 items-center justify-center rounded-full hover:bg-surface">
            <Icone nom="retour" />
          </button>
          <h1 className="text-lg font-bold">Résultat</h1>
          <button
            type="button"
            disabled={!snapId}
            onClick={() => snapId && toggleFavori(snapId)}
            aria-pressed={favori}
            aria-label={favori ? "Retirer des favoris" : "Ajouter aux favoris"}
            className="-mr-3 flex h-12 w-12 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30"
          >
            <Icone nom="coeur" plein={favori} className={`h-7 w-7 ${favori ? "text-accent" : ""}`} />
          </button>
        </header>

        <div className="mt-2 grid gap-6 lg:grid-cols-2 lg:gap-10">
          <div className="lg:sticky lg:top-8 lg:self-start">
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt={identified.objectEn} className="aspect-[6/5] w-full rounded-3xl object-cover" />
            )}
            <p className="mt-2 text-xs text-muted">
              {identified.modele?.startsWith("gemma") ? "Reconnu par Gemma 4" : "Reconnu par Gemini Flash-Lite, en secours de Gemma 4"}
            </p>
          </div>

          <div className="flex flex-col gap-5">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              <CarteMot mot={identified} />
            </motion.div>

            {debloque ? (
              <SnappyMessage mood="levelup" titre={`Bravo, le ${NOM_TEMPS[debloque]} est débloqué\u00A0!`}>
                Tes prochaines phrases seront au {NOM_TEMPS[debloque]}.
              </SnappyMessage>
            ) : status === "detailing" ? (
              <SnappyMessage mood="discovery" titre="Trouvé !">
                J&apos;écris tes phrases, tu peux déjà écouter le mot.
              </SnappyMessage>
            ) : detailsError ? (
              <SnappyMessage mood="encourage" titre="Les phrases ne sont pas arrivées">
                <p>{detailsError}</p>
                <button
                  type="button"
                  onClick={() => preview && fetchDetails(identified, preview, tourRef.current)}
                  className="mt-1 min-h-11 font-bold text-accent-text"
                >
                  Réessayer
                </button>
              </SnappyMessage>
            ) : null}

            {status === "detailing" && (
              <div className="flex flex-col gap-3" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[4.75rem] animate-pulse rounded-2xl bg-surface" />
                ))}
              </div>
            )}

            {details && (
              <>
                {details.sentences.length > 0 && (
                  <section aria-label="Exemples" className="flex flex-col gap-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                      <Icone nom="exemple" className="h-5 w-5" />
                      Exemples
                    </p>
                    {details.sentences.map((s, i) => (
                      <Exemple key={i} phrase={s} />
                    ))}
                  </section>
                )}

                {details.exercises.length > 0 && (
                  <>
                    <button type="button" onClick={() => exercicesRef.current?.scrollIntoView({ block: "start" })} className={BOUTON_PRINCIPAL}>
                      Pratiquer ce mot
                    </button>
                    <section ref={exercicesRef} aria-label="Exercices" className="flex scroll-mt-4 flex-col gap-4">
                      {details.exercises.map((exercise, i) => (
                        <ExerciseCard
                          key={`${snapId}-${i}`}
                          exercise={exercise}
                          numero={i + 1}
                          total={details.exercises.length}
                          gain="+10 XP"
                          onAnswer={handleAnswer}
                        />
                      ))}
                    </section>
                  </>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex min-h-13 items-center justify-center gap-2 rounded-2xl border-2 border-accent font-bold text-accent-text transition hover:bg-accent-soft active:scale-[0.98]"
            >
              <Icone nom="camera" />
              Reprendre une photo
            </button>
          </div>
        </div>
      </main>
    );
  }

  const utilisees = DAILY_SNAP_QUOTA - remainingSnaps;

  return (
    <main className="mx-auto w-full max-w-md flex-1 pb-32 lg:max-w-5xl lg:px-5 lg:pb-12 lg:pt-8">
      <Onboarding />
      {selecteurPhoto}

      <header className="flex items-center justify-between px-5 pb-3 pt-6 lg:hidden">
        <Wordmark className="text-3xl" />
        <Xp xp={xp} />
      </header>

      <div className="relative overflow-x-clip bg-accent-soft px-5 lg:rounded-3xl lg:px-10">
        <svg viewBox="0 0 390 180" preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-background lg:hidden" fill="currentColor" aria-hidden="true">
          <path d="M0 0h390v14C340 30 300 2 240 10S120 34 0 8Z" />
          <path d="M0 180h390v-10c-70 14-120-10-200-2S60 182 0 164Z" />
        </svg>
        <div className="relative flex min-h-44 items-center justify-between gap-2 lg:min-h-64">
          <div className="py-6">
            <h1 className="text-balance text-[1.7rem] font-extrabold leading-tight tracking-tight lg:text-5xl">Apprends avec ce que tu vois</h1>
            <div className="mt-4 hidden lg:block">
              <Xp xp={xp} />
            </div>
          </div>
          <SnappyMascot mood={remainingSnaps === 0 ? "sleep" : status === "error" ? "encourage" : "greet"} size={136} eclats={remainingSnaps > 0} className="mr-1 lg:mr-14 lg:scale-125" />
        </div>
      </div>

      <div className="grid gap-7 px-5 pt-5 lg:grid-cols-2 lg:gap-10 lg:px-0 lg:pt-8">
        <div className="flex flex-col gap-4">
          {status === "error" && error && (
            <p role="alert" className="rounded-2xl border-2 border-accent bg-card p-4 font-semibold">
              {error}
            </p>
          )}
          <div>
            <button type="button" disabled={remainingSnaps === 0} onClick={() => inputRef.current?.click()} className={BOUTON_PRINCIPAL}>
              <Icone nom="camera" className="h-8 w-8" />
              Prendre une photo
            </button>
            <p className="mt-2.5 text-center text-xs text-muted">
              Ta photo est envoyée à Google pour être reconnue. Évite les visages et les papiers personnels.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-accent-soft p-4">
            <Icone nom="cible" className="h-8 w-8 text-accent" />
            <div className="flex-1">
              <p className="flex justify-between font-semibold">
                <span>{remainingSnaps > 0 ? "Photos du jour" : "Quota atteint, à demain\u00A0!"}</span>
                <span className="whitespace-nowrap font-bold">
                  {utilisees} / {DAILY_SNAP_QUOTA}
                </span>
              </p>
              <Barre valeur={utilisees} max={DAILY_SNAP_QUOTA} nom="Photos utilisées aujourd'hui" className="mt-2" />
            </div>
          </div>

          <section aria-labelledby="grammaire">
            <TitreSection id="grammaire" titre="Grammaire" href="/app/progres" />
            <LevelSelector current={level} xp={xp} />
          </section>
        </div>

        <section aria-labelledby="recents">
          <TitreSection id="recents" titre="Mots récents" href="/app/carnet" />
          {snaps.length === 0 ? (
            <p className="rounded-2xl bg-surface p-5 text-muted">Ton premier mot apparaîtra ici. Commence par un objet près de toi.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {snaps.slice(0, 4).map((snap) => (
                <li key={snap.id} className="flex items-center gap-4 rounded-2xl bg-surface pr-4">
                  <Link href={`/app/carnet#${snap.id}`} className="flex min-w-0 flex-1 items-center gap-4 rounded-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={snap.imageDataUrl} alt="" className="h-16 w-20 rounded-2xl object-cover" />
                    <span className="min-w-0">
                      <span className="block truncate text-lg font-bold">{majuscule(snap.objectEn)}</span>
                      <span className="block truncate text-sm text-muted">{majuscule(snap.objectFr)}</span>
                    </span>
                  </Link>
                  <SpeakButton text={snap.objectEn} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function Xp({ xp }: { xp: number }) {
  return (
    <motion.span
      key={xp}
      initial={{ scale: 1.2 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 15 }}
      className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft-strong px-4 py-2 font-bold"
    >
      <Icone nom="eclair" plein className="h-5 w-5 text-accent" />
      {xp} XP
    </motion.span>
  );
}

function TitreSection({ id, titre, href }: { id: string; titre: string; href: string }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 id={id} className="text-xl font-extrabold tracking-tight">{titre}</h2>
      <Link href={href} className="flex min-h-11 items-center gap-1 font-semibold text-accent-text">
        Voir tout
        <span className="sr-only"> : {titre}</span>
        <Icone nom="suite" className="h-4 w-4" />
      </Link>
    </div>
  );
}
