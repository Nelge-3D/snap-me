"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icone } from "@/components/Icons";
import { prechargerSnappy, SnappyMascot } from "@/components/SnappyMascot";
import { jouerSon } from "@/lib/sons";
import type { Snap } from "@/lib/types";
import "./analyse.css";

const ETAPES = ["Photo", "Recherche", "Mot anglais"];

// Une attente courte n'a pas besoin de question : elle n'apparaît que si ça dure.
const DELAI_QUESTION_MS = 3000;

/** L'attente pendant que l'IA cherche l'objet : un viseur, Snappy et un mot à se rappeler. */
export function EcranAnalyse({ photo, etape, message, snaps }: { photo: string | null; etape: 0 | 1; message: string; snaps: Snap[] }) {
  const [saute, setSaute] = useState(false);
  const [question, setQuestion] = useState<Snap | null>(null);
  const [reponse, setReponse] = useState(false);
  const snapsRef = useRef(snaps);

  useEffect(() => {
    prechargerSnappy("celebrate");
    const attente = setTimeout(() => {
      const mots = snapsRef.current;
      if (mots.length > 0) setQuestion(mots[Math.floor(Math.random() * mots.length)]);
    }, DELAI_QUESTION_MS);
    return () => clearTimeout(attente);
  }, []);

  useEffect(() => {
    if (!saute) return;
    const fin = setTimeout(() => setSaute(false), 1500);
    return () => clearTimeout(fin);
  }, [saute]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center px-5 pb-32 pt-8 lg:justify-center lg:pb-12">
      <h1 className="sr-only">Analyse de la photo</h1>

      <div className="relative w-full rounded-[2rem] bg-second-soft p-5 pb-12">
        <div className="relative aspect-[5/4] w-full overflow-hidden rounded-2xl bg-surface">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Ta photo" className="h-full w-full object-cover" />
          )}
          <span className="analyse-balayage" aria-hidden="true" />
        </div>
        <svg viewBox="0 0 100 80" className="analyse-viseur" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 14V6q0-4 4-4h8M86 2h8q4 0 4 4v8M98 66v8q0 4-4 4h-8M14 78H6q-4 0-4-4v-8" />
        </svg>
        <button
          type="button"
          aria-label="Faire sauter Snappy"
          onClick={() => {
            void jouerSon("tap");
            setSaute(true);
          }}
          className="absolute -bottom-9 right-4 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-second"
        >
          <SnappyMascot mood={saute ? "celebrate" : "thinking"} size={124} />
        </button>
      </div>

      <div role="status" className="mt-14 h-8 text-center">
        <AnimatePresence mode="wait">
          <motion.p key={message} className="text-xl font-bold" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {message}
          </motion.p>
        </AnimatePresence>
      </div>

      <ol className="mt-5 grid w-full grid-cols-3 gap-2" aria-hidden="true">
        {ETAPES.map((nom, i) => (
          <li key={nom} className={`text-center text-xs ${i === etape ? "font-bold text-second" : "text-muted"}`}>
            <span className="mb-1.5 block h-1.5 overflow-hidden rounded-full bg-track">
              <span className={`block h-full rounded-full bg-second ${i < etape ? "w-full" : i === etape ? "analyse-attente" : "w-0"}`} />
            </span>
            {nom}
          </li>
        ))}
      </ol>

      {/* Hauteur réservée : la question arrive sans rien déplacer. */}
      <div className="mt-6 min-h-16 w-full">
        {question && (
          <motion.button
            type="button"
            onClick={() => setReponse(true)}
            className="flex min-h-16 w-full items-center gap-4 rounded-2xl bg-creme px-4 py-3 text-left"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <Icone nom="reviser" className="h-6 w-6 shrink-0 text-second" />
            <span aria-live="polite">
              <span className="block font-semibold">Comment dit-on «&nbsp;{question.objectFr}&nbsp;»&nbsp;?</span>
              <span className={`block text-sm ${reponse ? "font-bold text-second" : "text-muted"}`}>{reponse ? question.objectEn : "Touche pour voir la réponse"}</span>
            </span>
          </motion.button>
        )}
      </div>
    </main>
  );
}
