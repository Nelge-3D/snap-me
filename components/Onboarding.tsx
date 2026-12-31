"use client";

import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { jouerSon } from "@/lib/sons";
import { Icone, type NomIcone } from "@/components/Icons";
import { SnappyMascot } from "@/components/SnappyMascot";

const STORAGE_KEY = "snapme:onboarded";

const STEPS: { icon: NomIcone; text: string }[] = [
  { icon: "camera", text: "Prends une photo d'un objet autour de toi" },
  { icon: "son", text: "Découvre son nom en anglais, avec la prononciation" },
  { icon: "reviser", text: "Entraîne-toi avec des phrases et des exercices" },
];

// Pas de vrai "store" à écouter ici (c'est un indicateur one-shot) : on se
// sert de useSyncExternalStore uniquement pour lire le localStorage sans
// provoquer de décalage d'hydratation entre le rendu serveur et le client.
function subscribe() {
  return () => {};
}

function getSnapshot(): boolean {
  try {
    return !window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function Onboarding() {
  const neverOnboarded = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const [dismissed, setDismissed] = useState(false);
  const visible = neverOnboarded && !dismissed;

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Tant pis, l'écran réapparaîtra au prochain chargement.
    }
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={dismiss}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bienvenue"
            className="w-full max-w-sm rounded-3xl bg-card p-6"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center">
              <SnappyMascot mood="greet" size={116} className="mt-6" />
              <h2 id="bienvenue" className="mt-3 text-2xl font-extrabold tracking-tight">
                Salut, moi c&apos;est Snappy !
              </h2>
              <p className="mt-1 text-muted">
                On apprend l&apos;anglais avec ce qui t&apos;entoure.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-4">
              {STEPS.map((step, i) => (
                <motion.div
                  key={step.text}
                  className="flex items-center gap-3"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.1 }}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-creme text-second">
                    <Icone nom={step.icon} />
                  </span>
                  <p>{step.text}</p>
                </motion.div>
              ))}
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                void jouerSon("tap");
                dismiss();
              }}
              className="mt-6 flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-lg font-bold text-accent-foreground transition-transform active:scale-95"
            >
              C&apos;est parti !
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
